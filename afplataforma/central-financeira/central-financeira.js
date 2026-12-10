import { auth, db } from "/login/firebase.js";
import { isMentorIdentity } from "../firebase/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const state = {
  user:null, uid:"", view:"overview", filter:"all",
  sources:[], receipts:[], expenses:[], legacy:{entradas:"",saidas:"",fluxo:"",projecao:""}
};
const $ = id => document.getElementById(id);
const money = n => Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const safe = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sourceCol = () => collection(db,"afTools",state.uid,"tools","central-rendas","sources");
const receiptCol = () => collection(db,"afTools",state.uid,"tools","central-rendas","receipts");
const expenseCol = () => collection(db,"afTools",state.uid,"tools","gastos-fixos","expenses");
const sourceRef = id => doc(db,"afTools",state.uid,"tools","central-rendas","sources",id);
const expenseRef = id => doc(db,"afTools",state.uid,"tools","gastos-fixos","expenses",id);
const legacyRef = () => doc(db,"afFluxoDeCaixa",state.uid);

function toast(message){$("toast").textContent=message;$("toast").classList.remove("hidden");clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").classList.add("hidden"),2600)}
function monthlyIncome(x){
 const n=Number(x.expectedAmount??x.amount??0);
 return ({daily:n*30,weekly:n*52/12,quarterly:n/3,yearly:n/12,one_time:0})[x.cadence] ?? n;
}
function monthlyExpense(x){
 const n=Number(x.amount||0);
 return ({weekly:n*52/12,quarterly:n/3,yearly:n/12})[x.cadence] ?? n;
}
function cadenceLabel(v){return ({daily:"diária",weekly:"semanal",monthly:"mensal",quarterly:"trimestral",yearly:"anual",one_time:"pontual"})[v]||"mensal"}
function statusLabel(v){return ({active:"Ativa",developing:"Em desenvolvimento",planned:"Planejada",paused:"Pausada",archived:"Arquivada"})[v]||"Planejada"}
function scopeLabel(v){return v==="business"?"Empresarial":"Pessoal"}
function monthKey(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}
function currentMonthReceived(){const m=monthKey();return state.receipts.filter(r=>String(r.receivedDate||"").slice(0,7)===m).reduce((s,r)=>s+Number(r.amount||0),0)}
function activeIncome(){return state.sources.filter(x=>x.status==="active")}
function activeExpenses(){return state.expenses.filter(x=>x.status==="active")}
function totals(){
 const income=activeIncome().reduce((s,x)=>s+monthlyIncome(x),0);
 const expense=activeExpenses().reduce((s,x)=>s+monthlyExpense(x),0);
 return {income,expense,balance:income-expense,received:currentMonthReceived()};
}
async function authorize(user){
 if(isMentorIdentity(user.uid,user.email))return true;
 const [a,l]=await Promise.all([getDoc(doc(db,"afAccess",user.uid)),getDoc(doc(db,"legacyAccess",user.uid))]);
 const af=a.exists()?a.data():{},legacy=l.exists()?l.data():null;
 return af.approved===true&&af.active===true&&(legacy?legacy.phases?.phase03===true:true);
}
async function loadAll(){
 $("userLabel").textContent=state.user.displayName||state.user.email||"Conta Akasha";
 $("crumb").textContent="VISÃO GERAL";
 const [s,r,e,l]=await Promise.all([getDocs(sourceCol()),getDocs(receiptCol()),getDocs(expenseCol()),getDoc(legacyRef())]);
 state.sources=s.docs.map(d=>({id:d.id,...d.data()}));
 state.receipts=r.docs.map(d=>({id:d.id,...d.data()}));
 state.expenses=e.docs.map(d=>({id:d.id,...d.data()}));
 state.legacy=l.exists()?{entradas:"",saidas:"",fluxo:"",projecao:"",...l.data()}:{entradas:"",saidas:"",fluxo:"",projecao:""};
 render();
}
function setView(view){
 state.view=view;
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 $("crumb").textContent=({overview:"VISÃO GERAL",income:"RENDAS E RECEBIMENTOS",expenses:"GASTOS E COMPROMISSOS",calendar:"CALENDÁRIO FINANCEIRO",planning:"PLANEJAMENTO"})[view]||view.toUpperCase();
 $("sidebar").classList.remove("open");
 render();
}
function pageHead(kicker,title,desc,action=""){
 return `<div class="page-head"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p class="lead">${desc}</p></div>${action}</div>`;
}
function metric(label,value,foot,cls=""){
 return `<article class="metric ${cls}"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-foot">${foot}</div></article>`;
}
function sourceCard(x){
 const actual=state.receipts.filter(r=>r.sourceId===x.id).reduce((s,r)=>s+Number(r.amount||0),0);
 return `<article class="record"><div class="record-top"><div><h3>${safe(x.name)}</h3><div class="muted">${safe(x.description||x.category||"Fonte de renda")}</div></div><span class="status ${safe(x.status)}">${statusLabel(x.status)}</span></div><div class="amount">${money(monthlyIncome(x))}<small> / mês projetado</small></div><div class="muted">Previsto: ${money(x.expectedAmount)} · ${cadenceLabel(x.cadence)} · Recebido desde o cadastro: ${money(actual)}</div><div class="pills"><span class="pill-tag">${scopeLabel(x.scope)}</span><span class="pill-tag">${safe(x.category||"Sem categoria")}</span>${x.businessName?`<span class="pill-tag">${safe(x.businessName)}</span>`:""}</div><div class="record-actions"><button class="primary" data-action="receipt" data-id="${x.id}">＋ Recebimento</button><button class="secondary" data-action="edit-income" data-id="${x.id}">Editar</button>${x.status!=="archived"?`<button class="quiet" data-action="archive-income" data-id="${x.id}">Arquivar</button>`:""}</div></article>`;
}
function expenseCard(x){
 return `<article class="record"><div class="record-top"><div><h3>${safe(x.name)}</h3><div class="muted">${safe(x.category||"Outros")} · vencimento dia ${safe(x.dueDay||"—")}</div></div><span class="status ${safe(x.status)}">${x.status==="paused"?"Pausada":"Ativa"}</span></div><div class="amount">${money(monthlyExpense(x))}<small> / mês normalizado</small></div><div class="muted">Valor original: ${money(x.amount)} · ${cadenceLabel(x.cadence)}</div><div class="pills"><span class="pill-tag">${scopeLabel(x.scope)}</span><span class="pill-tag">${safe(x.category||"Outros")}</span></div><div class="record-actions"><button class="secondary" data-action="edit-expense" data-id="${x.id}">Editar</button><button class="quiet" data-action="toggle-expense" data-id="${x.id}">${x.status==="paused"?"Reativar":"Pausar"}</button></div></article>`;
}
function overview(){
 const t=totals(),incomeCount=activeIncome().length,expenseCount=activeExpenses().length;
 const margin=t.income?Math.round(t.balance/t.income*100):0;
 return pageHead("ALINHAMENTO FINANCEIRO · FASE 03","Sua Central <em>Financeira</em>","Uma visão integrada do dinheiro que entra, dos compromissos que saem e do saldo mensal projetado.",'<button class="primary" data-action="quick-income">＋ Nova renda</button>')+
 `<section class="metrics">
 ${metric("Renda mensal projetada",money(t.income),incomeCount+` fonte(s) ativa(s)`,"positive")}
 ${metric("Gastos fixos mensais",money(t.expense),expenseCount+` compromisso(s) ativo(s)`,"negative")}
 ${metric("Saldo mensal projetado",money(t.balance),"Rendas ativas menos gastos fixos",t.balance>=0?"positive":"negative")}
 ${metric("Recebido neste mês",money(t.received),"Entradas efetivamente registradas")}
 </section>
 <section class="panel"><div class="panel-head"><div><h2>Panorama do mês</h2><p>Projeção recorrente baseada nos registros atuais. Não é saldo bancário nem contabilidade completa.</p></div><span class="status active">Atualizado</span></div>
 <div class="muted">Renda mensal projetada</div><div class="progress-line"><span style="width:${t.income?Math.max(0,Math.min(100,t.expense/t.income*100)):0}%"></span></div>
 <div class="muted">Comprometimento dos gastos fixos: <b>${t.income?Math.round(t.expense/t.income*100):0}%</b> da renda projetada. ${t.income? "Margem projetada: "+margin+"%.":"Cadastre rendas para calcular a margem."}</div></section>
 <div class="quick-grid">
 <button class="quick-card" data-view="income"><span><b>Rendas e recebimentos</b><small>${state.sources.length} fontes cadastradas · registre entradas reais</small></span><span class="quick-icon">↗</span></button>
 <button class="quick-card" data-view="expenses"><span><b>Gastos e compromissos</b><small>${state.expenses.length} despesas cadastradas · controle vencimentos</small></span><span class="quick-icon">↘</span></button>
 </div>
 <section class="panel"><div class="panel-head"><div><h2>Próximos compromissos</h2><p>Recebimentos previstos e vencimentos mais próximos.</p></div><button class="quiet" data-view="calendar">Ver calendário →</button></div>${calendarRows().slice(0,5).join("")||'<div class="empty">Ainda não há compromissos com data definida.</div>'}</section>
 <section class="panel"><div class="panel-head"><div><h2>Planejamento de caixa</h2><p>Os campos históricos do Fluxo de Caixa OS continuam disponíveis e preservados.</p></div><button class="secondary" data-view="planning">Abrir planejamento</button></div><div class="muted">Seu fluxo estruturado é calculado automaticamente acima. As anotações anteriores podem continuar sendo editadas em Planejamento.</div></section>
 <p class="footnote">O saldo projetado considera rendas com status ativo e gastos fixos ativos. Recebimentos pontuais, despesas variáveis, impostos e outras movimentações precisam ser registrados separadamente para uma visão financeira mais completa.</p>`;
}
function incomeView(){
 const list=state.sources.filter(x=>state.filter==="all"||x.scope===state.filter);
 return pageHead("ENTRADAS","Rendas e <em>recebimentos</em>","Cadastre fontes pessoais e empresariais. A projeção fica separada do dinheiro efetivamente recebido.",'<button class="primary" data-action="quick-income">＋ Nova fonte</button>')+
 `<section class="metrics">${metric("Renda ativa projetada",money(totals().income),"Normalizada por recorrência","positive")}${metric("Recebido neste mês",money(totals().received),"Entradas realizadas")}${metric("Fontes cadastradas",String(state.sources.length),"Ativas, planejadas e pausadas")}</section>
 <div class="toolbar"><div class="filters"><button class="${state.filter==="all"?"active":""}" data-filter="all">Todas</button><button class="${state.filter==="personal"?"active":""}" data-filter="personal">Pessoais</button><button class="${state.filter==="business"?"active":""}" data-filter="business">Empresariais</button></div><span class="muted">${list.length} registro(s)</span></div>
 <div class="record-grid">${list.length?list.map(sourceCard).join(""):'<div class="empty">Nenhuma fonte cadastrada neste filtro. Comece adicionando uma renda.</div>'}</div>
 <section class="panel"><div class="panel-head"><div><h2>Recebimentos recentes</h2><p>Histórico de valores efetivamente recebidos.</p></div></div>${receiptRows()}</section>`;
}
function receiptRows(){
 const rows=[...state.receipts].sort((a,b)=>String(b.receivedDate||"").localeCompare(String(a.receivedDate||""))).slice(0,8);
 if(!rows.length)return '<div class="empty">Nenhum recebimento registrado ainda.</div>';
 return `<div class="calendar-list">${rows.map(r=>{const src=state.sources.find(s=>s.id===r.sourceId);return `<div class="calendar-row"><div class="calendar-date">${safe(r.receivedDate||"—")}</div><div><b>${safe(src?.name||"Fonte arquivada ou indisponível")}</b><div class="muted">${safe(r.note||"Recebimento registrado")}</div></div><div class="value positive-text">+${money(r.amount)}</div></div>`}).join("")}</div>`;
}
function expenseView(){
 const list=state.expenses.filter(x=>state.filter==="all"||x.scope===state.filter);
 return pageHead("SAÍDAS","Gastos e <em>compromissos</em>","Organize despesas recorrentes, diferencie o pessoal do empresarial e acompanhe o custo mensal previsto.",'<button class="primary" data-action="quick-expense">＋ Novo gasto</button>')+
 `<section class="metrics">${metric("Gastos ativos mensais",money(totals().expense),"Normalizados por recorrência","negative")}${metric("Despesas ativas",String(activeExpenses().length),"Compromissos recorrentes")}${metric("Próximo vencimento",nextDueLabel(),"Data calculada pelo vencimento")}</section>
 <div class="toolbar"><div class="filters"><button class="${state.filter==="all"?"active":""}" data-filter="all">Todas</button><button class="${state.filter==="personal"?"active":""}" data-filter="personal">Pessoais</button><button class="${state.filter==="business"?"active":""}" data-filter="business">Empresariais</button></div><span class="muted">${list.length} registro(s)</span></div>
 <div class="record-grid">${list.length?list.map(expenseCard).join(""):'<div class="empty">Nenhum gasto cadastrado neste filtro. Adicione seu primeiro compromisso recorrente.</div>'}</div>`;
}
function nextDue(x){
 const today=new Date();today.setHours(0,0,0,0);
 const day=Math.max(1,Math.min(31,Number(x.dueDay)||1));
 let y=today.getFullYear(),m=today.getMonth(),d=new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()));
 if(d<today){m++;d=new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()))}
 return d;
}
function nextDueLabel(){const x=activeExpenses().map(e=>({e,d:nextDue(e)})).sort((a,b)=>a.d-b.d)[0];return x?x.d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"}):"—"}
function calendarRows(){
 const items=[];
 for(const x of activeIncome())if(x.nextExpectedDate){const d=new Date(x.nextExpectedDate+"T12:00:00");if(!Number.isNaN(d.getTime()))items.push({date:d,name:x.name,amount:monthlyIncome(x),kind:"income",label:"Recebimento previsto"})}
 for(const x of activeExpenses())items.push({date:nextDue(x),name:x.name,amount:monthlyExpense(x),kind:"expense",label:"Vencimento"})
 return items.sort((a,b)=>a.date-b.date).map(x=>`<div class="calendar-row"><div class="calendar-date">${x.date.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})}</div><div><b>${safe(x.name)}</b><div class="muted">${x.label}</div></div><div class="value ${x.kind==="income"?"positive-text":"negative-text"}">${x.kind==="income"?"+":"−"}${money(x.amount)}</div></div>`);
}
function calendarView(){
 return pageHead("ORGANIZAÇÃO","Calendário <em>financeiro</em>","Visualize as datas previstas de recebimentos e os próximos vencimentos dos seus compromissos.",'<button class="secondary" data-view="overview">← Visão geral</button>')+
 `<section class="panel"><div class="panel-head"><div><h2>Agenda financeira</h2><p>Datas previstas e próximos vencimentos calculados a partir dos seus cadastros.</p></div></div><div class="calendar-list">${calendarRows().join("")||'<div class="empty">Cadastre uma data de recebimento ou um gasto com vencimento.</div>'}</div></section>`;
}
function planningView(){
 const fields=[["entradas","Entradas"],["saidas","Saídas"],["fluxo","Fluxo e saldo"],["projecao","Projeção"]];
 return pageHead("FLUXO DE CAIXA OS","Planejamento de <em>caixa</em>","Suas anotações históricas permanecem no documento original. O saldo calculado é alimentado pelos cadastros de rendas e gastos.",'<button class="primary" data-action="save-planning">Salvar planejamento</button>')+
 `<div class="panel"><div class="form-grid">${fields.map(([key,label])=>`<div class="field"><label for="legacy-${key}">${label}</label><textarea id="legacy-${key}" data-legacy="${key}" placeholder="Suas anotações de planejamento…">${safe(state.legacy[key]||"")}</textarea></div>`).join("")}</div><div class="form-actions"><button class="primary" data-action="save-planning">Salvar planejamento</button></div></div><p class="footnote">Os quatro campos textuais existentes são preservados no mesmo documento afFluxoDeCaixa/{uid}. Não são sobrescritos por cálculos automáticos.</p>`;
}
function render(){
 if(!state.user)return;
 const views={overview,income:incomeView,expenses:expenseView,calendar:calendarView,planning:planningView};
 $("workspace").innerHTML=(views[state.view]||overview)();
}
function openModal(html){$("modalContent").innerHTML=html;$("modal").classList.remove("hidden")}
function closeModal(){$("modal").classList.add("hidden");$("modalContent").innerHTML=""}
function incomeForm(x={}){
 const editing=Boolean(x.id);
 openModal(`<div class="eyebrow">Cadastro de renda</div><h2 id="modalTitle">${editing?"Editar fonte de renda":"Nova fonte de renda"}</h2><p class="modal-intro">Separe a previsão do recebimento real. Os valores são normalizados para comparação mensal.</p>
 <form id="incomeForm" data-id="${safe(x.id||"")}"><div class="form-grid">
 <div class="field full"><label>Nome da fonte *</label><input name="name" required maxlength="90" value="${safe(x.name||"")}" placeholder="Ex.: Salário, aluguel, serviços"></div>
 <div class="field"><label>Natureza</label><select name="scope"><option value="personal" ${x.scope!=="business"?"selected":""}>Pessoal</option><option value="business" ${x.scope==="business"?"selected":""}>Empresarial</option></select></div>
 <div class="field"><label>Categoria</label><select name="category">${["Imóveis","Emprego","Serviços digitais","Mentorias e consultas","Conteúdo e publicidade","Freelances e serviços","Trading","Investimentos","Parcerias e royalties","Outras"].map(v=>`<option ${x.category===v?"selected":""}>${v}</option>`).join("")}</select></div>
 <div class="field full"><label>Empresa ou projeto</label><input name="businessName" maxlength="100" value="${safe(x.businessName||"")}"></div>
 <div class="field"><label>Valor esperado (R$) *</label><input name="expectedAmount" type="number" min="0" step="0.01" required value="${x.expectedAmount??""}"></div>
 <div class="field"><label>Frequência</label><select name="cadence">${["daily","weekly","monthly","quarterly","yearly","one_time"].map(v=>`<option value="${v}" ${(x.cadence||"monthly")===v?"selected":""}>${cadenceLabel(v)}</option>`).join("")}</select></div>
 <div class="field"><label>Situação</label><select name="status">${["active","developing","planned","paused","archived"].map(v=>`<option value="${v}" ${(x.status||"active")===v?"selected":""}>${statusLabel(v)}</option>`).join("")}</select></div>
 <div class="field"><label>Próximo recebimento</label><input name="nextExpectedDate" type="date" value="${safe(x.nextExpectedDate||"")}"></div>
 <div class="field full"><label>Descrição e estratégia</label><textarea name="description" maxlength="1200">${safe(x.description||"")}</textarea></div>
 </div><div class="form-actions"><button type="button" class="secondary" data-close>Cancelar</button><button type="submit" class="primary">Salvar fonte</button></div></form>`);
}
function expenseForm(x={}){
 const editing=Boolean(x.id);
 openModal(`<div class="eyebrow">Compromisso recorrente</div><h2>${editing?"Editar gasto fixo":"Novo gasto fixo"}</h2><p class="modal-intro">Cadastre o valor e a frequência. A Central calcula o equivalente mensal automaticamente.</p>
 <form id="expenseForm" data-id="${safe(x.id||"")}"><div class="form-grid">
 <div class="field full"><label>Descrição *</label><input name="name" required maxlength="90" value="${safe(x.name||"")}" placeholder="Ex.: Internet, aluguel, software"></div>
 <div class="field"><label>Natureza</label><select name="scope"><option value="personal" ${x.scope!=="business"?"selected":""}>Pessoal</option><option value="business" ${x.scope==="business"?"selected":""}>Empresarial</option></select></div>
 <div class="field"><label>Categoria</label><select name="category">${["Moradia","Contas e serviços","Equipe e folha","Software e ferramentas","Marketing","Impostos","Financiamentos","Assinaturas","Outros"].map(v=>`<option ${(x.category||"Outros")===v?"selected":""}>${v}</option>`).join("")}</select></div>
 <div class="field"><label>Valor (R$) *</label><input name="amount" type="number" min="0.01" step="0.01" required value="${x.amount??""}"></div>
 <div class="field"><label>Frequência</label><select name="cadence">${["monthly","weekly","quarterly","yearly"].map(v=>`<option value="${v}" ${(x.cadence||"monthly")===v?"selected":""}>${cadenceLabel(v)}</option>`).join("")}</select></div>
 <div class="field"><label>Dia de vencimento</label><input name="dueDay" type="number" min="1" max="31" value="${x.dueDay||10}"></div>
 <div class="field"><label>Status</label><select name="status"><option value="active" ${x.status!=="paused"?"selected":""}>Ativo</option><option value="paused" ${x.status==="paused"?"selected":""}>Pausado</option></select></div>
 <div class="field full"><label>Observações</label><textarea name="notes" maxlength="500">${safe(x.notes||"")}</textarea></div>
 </div><div class="form-actions"><button type="button" class="secondary" data-close>Cancelar</button><button type="submit" class="primary">Salvar gasto</button></div></form>`);
}
function receiptForm(x){
 openModal(`<div class="eyebrow">Entrada realizada</div><h2>Registrar recebimento</h2><p class="modal-intro">Fonte: <b>${safe(x.name)}</b>. Registre apenas valores que já entraram.</p>
 <form id="receiptForm" data-source="${safe(x.id)}"><div class="form-grid"><div class="field"><label>Valor recebido *</label><input name="amount" type="number" min="0.01" step="0.01" required></div><div class="field"><label>Data *</label><input name="receivedDate" type="date" required value="${new Date().toISOString().slice(0,10)}"></div><div class="field full"><label>Observação</label><textarea name="note" maxlength="500"></textarea></div></div><div class="form-actions"><button type="button" class="secondary" data-close>Cancelar</button><button class="primary" type="submit">Registrar recebimento</button></div></form>`);
}
async function saveIncome(form){
 const d=new FormData(form),payload={ownerUid:state.uid,scope:String(d.get("scope")),name:String(d.get("name")||"").trim(),category:String(d.get("category")||""),businessName:String(d.get("businessName")||"").trim(),expectedAmount:Math.max(0,Number(d.get("expectedAmount")||0)),cadence:String(d.get("cadence")||"monthly"),status:String(d.get("status")||"active"),nextExpectedDate:String(d.get("nextExpectedDate")||""),description:String(d.get("description")||"").trim(),currency:"BRL",schemaVersion:1,updatedAt:serverTimestamp(),updatedByUid:state.uid};
 if(!payload.name||!Number.isFinite(payload.expectedAmount))throw Error("Confira o nome e o valor da fonte.");
 if(form.dataset.id)await updateDoc(sourceRef(form.dataset.id),payload);else await addDoc(sourceCol(),{...payload,createdAt:serverTimestamp(),createdByUid:state.uid});
 closeModal();await loadAll();toast("Fonte de renda salva.");
}
async function saveExpense(form){
 const d=new FormData(form),amount=Number(d.get("amount")),dueDay=Number(d.get("dueDay"));
 if(!(amount>0)||!(dueDay>=1&&dueDay<=31))throw Error("Confira o valor e o dia de vencimento.");
 const payload={ownerUid:state.uid,name:String(d.get("name")||"").trim(),scope:String(d.get("scope")),category:String(d.get("category")),amount,currency:"BRL",cadence:String(d.get("cadence")),dueDay,status:String(d.get("status")),notes:String(d.get("notes")||"").trim(),schemaVersion:1,updatedAt:serverTimestamp(),updatedByUid:state.uid};
 if(!payload.name)throw Error("Informe a descrição do gasto.");
 if(form.dataset.id)await updateDoc(expenseRef(form.dataset.id),payload);else await addDoc(expenseCol(),{...payload,createdAt:serverTimestamp(),createdByUid:state.uid});
 closeModal();await loadAll();toast("Gasto fixo salvo.");
}
async function saveReceipt(form){
 const d=new FormData(form),amount=Number(d.get("amount"));
 if(!(amount>0))throw Error("Informe um valor recebido válido.");
 await addDoc(receiptCol(),{ownerUid:state.uid,sourceId:form.dataset.source,amount,currency:"BRL",receivedDate:String(d.get("receivedDate")),note:String(d.get("note")||"").trim(),createdAt:serverTimestamp(),createdByUid:state.uid,schemaVersion:1});
 closeModal();await loadAll();toast("Recebimento registrado.");
}
async function savePlanning(){
 const payload={...state.legacy};
 document.querySelectorAll("[data-legacy]").forEach(el=>payload[el.dataset.legacy]=el.value);
 await setDoc(legacyRef(),{...payload,uid:state.uid,updatedAt:serverTimestamp()},{merge:true});
 state.legacy=payload;toast("Planejamento salvo sem alterar os demais dados.");
}
document.addEventListener("click",async event=>{
 const close=event.target.closest("[data-close]");if(close){closeModal();return}
 const nav=event.target.closest("[data-view]");if(nav){setView(nav.dataset.view);return}
 const filter=event.target.closest("[data-filter]");if(filter){state.filter=filter.dataset.filter;render();return}
 const action=event.target.closest("[data-action]");if(!action)return;
 const id=action.dataset.id;
 try{
  if(action.dataset.action==="quick-income")incomeForm();
  if(action.dataset.action==="quick-expense")expenseForm();
  if(action.dataset.action==="edit-income")incomeForm(state.sources.find(x=>x.id===id)||{});
  if(action.dataset.action==="edit-expense")expenseForm(state.expenses.find(x=>x.id===id)||{});
  if(action.dataset.action==="receipt"){const x=state.sources.find(s=>s.id===id);if(x)receiptForm(x)}
  if(action.dataset.action==="archive-income"){const x=state.sources.find(s=>s.id===id);if(x&&confirm("Arquivar esta fonte? Os recebimentos existentes serão preservados.")){await updateDoc(sourceRef(id),{status:"archived",updatedAt:serverTimestamp(),updatedByUid:state.uid});await loadAll();toast("Fonte arquivada; histórico preservado.")}}
  if(action.dataset.action==="toggle-expense"){const x=state.expenses.find(e=>e.id===id);if(x){await updateDoc(expenseRef(id),{status:x.status==="paused"?"active":"paused",updatedAt:serverTimestamp(),updatedByUid:state.uid});await loadAll();toast("Status do compromisso atualizado.")}}
  if(action.dataset.action==="save-planning")await savePlanning();
 }catch(error){console.error(error);toast(error.message||"Não foi possível concluir a ação.")}
});
document.addEventListener("submit",async event=>{
 const forms={incomeForm:saveIncome,expenseForm:saveExpense,receiptForm:saveReceipt};
 const fn=forms[event.target.id];if(!fn)return;event.preventDefault();
 const btn=event.target.querySelector('[type="submit"]');if(btn){btn.disabled=true;btn.textContent="Salvando…"}
 try{await fn(event.target)}catch(error){console.error(error);toast(error.message||"Falha ao salvar. Verifique seu acesso.");if(btn){btn.disabled=false;btn.textContent="Tentar novamente"}}
});
$("navigation").addEventListener("click",event=>{const b=event.target.closest("[data-view]");if(b)setView(b.dataset.view)});
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
const params=new URLSearchParams(location.search);
const requested=params.get("section");
if(["income","expenses","calendar","planning"].includes(requested))state.view=requested;
onAuthStateChanged(auth,async user=>{
 state.user=user||null;
 if(!user){$("notice").innerHTML='Entre na <a href="/afplataforma/">AF Plataforma</a> para acessar sua Central Financeira.';$("notice").classList.remove("hidden");$("workspace").classList.add("hidden");return}
 state.uid=user.uid;
 try{
  if(!await authorize(user)){$("notice").textContent="Esta área é restrita a perfis com acesso autorizado à Fase 03.";$("notice").classList.remove("hidden");$("workspace").classList.add("hidden");return}
  $("notice").classList.add("hidden");$("workspace").classList.remove("hidden");
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===state.view));
  await loadAll();
  if(state.view!=="overview")setView(state.view);
 }catch(error){console.error(error);$("notice").textContent="Não foi possível validar o acesso ou carregar seus dados financeiros.";$("notice").classList.remove("hidden")}
});
import { session } from "./auth.js";
import { CATALOG, DEPT_CODES } from "./catalogo-capacidades-data.js?v=20261127-catalogo-167-1";
import { db } from "../../firebase/firebase-config.js";
import {
  collection, getDocs, getDoc, addDoc, setDoc, updateDoc, deleteDoc, doc, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const CATEGORIES = [...new Set([...CATALOG.map(dept => dept.name.replace(/^\d+ · /,"")),
  "Essência e Identidade","Trajetória Pessoal e Profissional","Autoconhecimento",
  "Capacidades e Competências","Direcionamento Profissional","Estratégia Empresarial",
  "Império Digital","Alinhamento Financeiro","Expansão","Legado",
  "Planejamentos e Projetos","Conhecimentos Gerais"
])];
const STATUSES = ["Aguardando resultado","Rascunho","Em desenvolvimento","Concluído"];

function buildCatalogEntries() {
  return CATALOG.flatMap(dept => {
    let n = 0;
    return dept.groups.flatMap(([group, items]) => items.map(title => {
      n++;
      const sourcePromptId = DEPT_CODES[dept.id] + "-C" + String(n).padStart(2,"0");
      return {
        id:"cap-" + sourcePromptId, catalogPlaceholder:true,
        title, category:dept.name.replace(/^\d+ · /,""), subcategory:group,
        status:"Aguardando resultado", tags:[], sourcePromptId, sourcePromptTitle:title,
        sourcePromptType:"capability", promptText:"", originalResult:"", notes:"",
        departmentId:dept.id, departmentName:dept.name, group
      };
    }));
  });
}
const CATALOG_ENTRIES = buildCatalogEntries();

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => session?.uid || "";

function entriesRef() {
  if (!uid()) throw new Error("Entre na sua conta para acessar seu Cofre.");
  return collection(db, "promptVault", uid(), "entries");
}
function entryRef(id) { return doc(db, "promptVault", uid(), "entries", id); }
function versionsRef(id) { return collection(db, "promptVault", uid(), "entries", id, "versions"); }
function dateLabel(value) {
  const date = value?.toDate ? value.toDate() : value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("pt-BR") : "Agora";
}
function blankEntry() {
  return { title:"Novo registro", category:"Conhecimentos Gerais", subcategory:"", status:"Rascunho", tags:[], sourcePromptId:"", sourcePromptTitle:"", sourcePromptType:"manual", promptText:"", originalResult:"", notes:"", discoveries:"", decisions:"", directions:"", actionPlan:"", links:"", relatedIds:[] };
}

export function renderPromptVault() {
  return `<section class="pv-shell">
    <header class="pv-hero">
      <div class="pv-eyebrow">AF PLATAFORMA · MEMÓRIA E CONHECIMENTO</div>
      <div class="pv-hero-row"><div><h2>Meu Cofre</h2><p>Preserve resultados, desenvolva ideias e transforme análises em conhecimento que continua disponível.</p></div><div class="pv-hero-icon">✧</div></div>
      <div class="pv-stats"><div><strong id="pvTotal">—</strong><span>registros</span></div><div><strong id="pvDrafts">—</strong><span>em desenvolvimento</span></div><div><strong id="pvDone">—</strong><span>concluídos</span></div></div>
    </header>
    <nav class="pv-tabs" aria-label="Seções do Cofre"><button type="button" class="is-active" data-pv-view="all">Todos os registros</button><button type="button" data-pv-view="matrix">167 prompts da Matriz</button><button type="button" data-pv-view="notebook">Caderno manual</button><button type="button" data-pv-view="history">Histórico de evolução</button></nav>
    <div class="pv-toolbar"><input type="search" id="pvSearch" placeholder="Buscar por título, conteúdo, prompt ou tag..."><select id="pvCategory"><option value="">Todas as categorias</option>${CATEGORIES.map(x=>`<option>${esc(x)}</option>`).join("")}</select><select id="pvStatus"><option value="">Todos os status</option>${STATUSES.map(x=>`<option>${esc(x)}</option>`).join("")}</select><button type="button" class="pv-primary" data-pv-new>+ Novo registro</button></div>
    <div class="pv-layout"><div class="pv-list" id="pvList"><div class="pv-empty">Carregando seus registros...</div></div><section class="pv-editor" id="pvEditor"><div class="pv-editor-empty"><span>✧</span><h3>Seu conhecimento, preservado.</h3><p>Selecione um registro ou crie uma nova página no caderno.</p></div></section></div>
    <div class="pv-status" id="pvStatus" role="status" aria-live="polite">Seus registros são privados e vinculados à sua conta.</div>
  </section>`;
}

export function bindPromptVault(root) {
  if (!root || root.dataset.pvBound === "1") return;
  root.dataset.pvBound = "1";
  let entries = [], activeId = "", activeDraft = null, saveTimer = null, view = "all", saving = false;
  const list = root.querySelector("#pvList"), editor = root.querySelector("#pvEditor"), status = root.querySelector("#pvStatus");
  const say = message => { if(status) status.textContent = message; };
  const filtered = () => {
    const q = (root.querySelector("#pvSearch")?.value || "").trim().toLocaleLowerCase("pt-BR");
    const cat = root.querySelector("#pvCategory")?.value || "", st = root.querySelector("#pvStatus")?.value || "";
    const savedIds = new Set(entries.map(e => e.sourcePromptId).filter(Boolean));
    const catalog = CATALOG_ENTRIES.filter(e => !savedIds.has(e.sourcePromptId));
    const source = view === "matrix" ? [...entries.filter(e=>e.sourcePromptType==="capability"), ...catalog] : view === "all" ? [...entries, ...catalog] : entries;
    return source.filter(e => (!cat || e.category === cat) && (!st || e.status === st) &&
      (!q || [e.title,e.category,e.subcategory,e.sourcePromptId,e.sourcePromptTitle,e.originalResult,e.notes,e.discoveries,e.decisions,e.directions,e.actionPlan,(e.tags||[]).join(" ")].join(" ").toLocaleLowerCase("pt-BR").includes(q)) &&
      (view !== "notebook" || e.sourcePromptType === "manual") &&
      (view !== "history" || e.sourcePromptId));
  };
  const renderList = () => {
    const rows = filtered();
    list.innerHTML = rows.length ? rows.map(e => `<button type="button" class="pv-entry ${e.id===activeId?"is-active":""}" data-pv-open="${esc(e.id)}">
      <span class="pv-entry-top"><small>${esc(e.category || "Sem categoria")}</small><i>${esc(e.status || "Rascunho")}</i></span>
      <strong>${esc(e.title || "Sem título")}</strong>
      <span class="pv-entry-desc">${esc((e.originalResult || e.notes || e.discoveries || "Registro sem conteúdo adicional").slice(0,150))}</span>
      <span class="pv-entry-foot">${esc(e.sourcePromptId ? e.sourcePromptId+" · "+(e.sourcePromptTitle||"Prompt") : "Caderno manual")} · ${e.catalogPlaceholder ? "Aguardando resultado" : dateLabel(e.updatedAt || e.createdAt)}</span>
    </button>`).join("") : '<div class="pv-empty"><span>✧</span><strong>Nenhum registro encontrado</strong><p>Crie uma página ou salve o resultado de um prompt para começar seu acervo.</p></div>';
    root.querySelector("#pvTotal").textContent = entries.length;
    root.querySelector("#pvDrafts").textContent = entries.filter(e=>e.status==="Em desenvolvimento"||e.status==="Rascunho").length;
    root.querySelector("#pvDone").textContent = entries.filter(e=>e.status==="Concluído").length;
  };
  const field = (label,key,value,large=false) => `<label class="pv-field ${large?"pv-field-large":""}"><span>${label}</span>${large ? `<textarea data-pv-field="${key}" rows="5">${esc(value||"")}</textarea>` : `<input data-pv-field="${key}" value="${esc(value||"")}">`}</label>`;
  const renderEditor = e => {
    activeDraft = {...blankEntry(),...e};
    editor.innerHTML = `<div class="pv-editor-head"><div><div class="pv-eyebrow">CADERNO DE INTELIGÊNCIA</div><h3>${e.catalogPlaceholder ? "Preencher resultado da Matriz" : "Editar conhecimento"}</h3><p>${e.catalogPlaceholder ? "Esta ficha já existe no catálogo. Cole o resultado do prompt correspondente para ativar seu registro pessoal." : "As alterações são salvas automaticamente após uma breve pausa."}</p></div>${e.catalogPlaceholder ? "" : '<button type="button" class="pv-delete" data-pv-delete title="Excluir registro">Excluir</button>'}</div>
      <div class="pv-editor-grid">${field("Título","title",e.title)}<label class="pv-field"><span>Categoria</span><select data-pv-field="category">${CATEGORIES.map(x=>`<option ${e.category===x?"selected":""}>${esc(x)}</option>`).join("")}</select></label>
      ${field("Subcategoria","subcategory",e.subcategory)}<label class="pv-field"><span>Status</span><select data-pv-field="status">${STATUSES.map(x=>`<option ${e.status===x?"selected":""}>${esc(x)}</option>`).join("")}</select></label>
      ${field("Tags (separadas por vírgula)","tagsText",(e.tags||[]).join(", "))}
      </div>
      ${e.sourcePromptId ? `<div class="pv-source"><span>ORIGEM DO REGISTRO</span><strong>${esc(e.sourcePromptId)} · ${esc(e.sourcePromptTitle||"Prompt")}</strong><small>${e.catalogPlaceholder ? "Ficha pré-cadastrada a partir da Matriz de 167 capacidades. O resultado ainda não foi salvo." : "O prompt original foi preservado como referência."}</small></div>` : '<div class="pv-source"><span>ORIGEM</span><strong>Caderno manual</strong><small>Registro criado diretamente no Cofre.</small></div>'}
      <details class="pv-section" open><summary>Resultado original</summary>${field("Conteúdo integral produzido pelo prompt","originalResult",e.originalResult,true)}</details>
      <details class="pv-section" open><summary>Desenvolvimento do conhecimento</summary>
        ${field("Anotações pessoais","notes",e.notes,true)}
        ${field("Descobertas importantes","discoveries",e.discoveries,true)}
        ${field("Decisões tomadas","decisions",e.decisions,true)}
        ${field("Direcionamentos","directions",e.directions,true)}
        ${field("Planos de ação","actionPlan",e.actionPlan,true)}
        ${field("Links e referências","links",e.links,true)}
        ${field("IDs de registros relacionados (separados por vírgula)","relatedIdsText",(e.relatedIds||[]).join(", "))}
      </details>
      <details class="pv-section"><summary>Prompt completo utilizado</summary>${field("Cópia do prompt enviado","promptText",e.promptText,true)}</details>
      <div class="pv-save-row"><span data-pv-save-state>Salvamento automático ativo</span><button type="button" class="pv-primary" data-pv-save>Salvar agora</button></div>
      <div class="pv-version-area"><button type="button" class="pv-secondary" data-pv-versions>Ver histórico de versões</button><div id="pvVersions"></div></div>
      <div class="pv-meta">Criado em ${dateLabel(e.createdAt)} · Atualizado em ${dateLabel(e.updatedAt)}</div>`;
  };
  const readDraft = () => {
    const out = {...activeDraft};
    root.querySelectorAll("[data-pv-field]").forEach(el => {
      const key=el.dataset.pvField;
      if(key==="tagsText") out.tags=el.value.split(",").map(x=>x.trim()).filter(Boolean);
      else if(key==="relatedIdsText") out.relatedIds=el.value.split(",").map(x=>x.trim()).filter(Boolean);
      else out[key]=el.value;
    });
    return out;
  };
  const persist = async (manual=false) => {
    if(!activeId || !activeDraft || saving) return;
    saving=true;
    try {
      const next=readDraft(), previous=entries.find(e=>e.id===activeId);
      if(!previous && !(next.originalResult||"").trim() && !(next.notes||"").trim() && !(next.discoveries||"").trim() && !(next.decisions||"").trim() && !(next.directions||"").trim() && !(next.actionPlan||"").trim() && !(next.promptText||"").trim()) { say("Cole o resultado do prompt antes de salvar esta ficha."); saving=false; return; }
      const changed = JSON.stringify({...previous, id:undefined}) !== JSON.stringify({...next, id:undefined});
      if(!changed){say("Tudo salvo.");saving=false;return;}
      const { id: ignoredId, ...payload } = next;
      if(previous?.catalogPlaceholder || !previous){
        await setDoc(entryRef(activeId), {...payload, ownerUid:uid(), createdAt:serverTimestamp(), updatedAt:serverTimestamp()});
      } else {
        await updateDoc(entryRef(activeId), {...payload, updatedAt:serverTimestamp()});
      }
      if(previous && ((previous.originalResult||"")!==(next.originalResult||"") || (previous.notes||"")!==(next.notes||"") || (previous.discoveries||"")!==(next.discoveries||"") || (previous.decisions||"")!==(next.decisions||"") || (previous.directions||"")!==(next.directions||"") || (previous.actionPlan||"")!==(next.actionPlan||""))) {
        await addDoc(versionsRef(activeId), { snapshot: {title:previous.title, originalResult:previous.originalResult, notes:previous.notes, discoveries:previous.discoveries, decisions:previous.decisions, directions:previous.directions, actionPlan:previous.actionPlan}, createdAt:serverTimestamp() });
      }
      const local={...next,id:activeId,catalogPlaceholder:false,createdAt:previous?.createdAt||new Date(),updatedAt:new Date()};
      entries=entries.filter(e=>e.id!==activeId);entries.unshift(local);activeDraft=local;renderEditor(local);renderList();
      const state=editor.querySelector("[data-pv-save-state]");if(state)state.textContent="Salvo na nuvem · "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
      say(manual?"Registro salvo com sucesso.":"Alterações salvas automaticamente.");
    } catch(error){console.error("[Meu Cofre] Falha ao salvar:",error);say("Não foi possível salvar. Verifique sua conexão e tente novamente.");const state=editor.querySelector("[data-pv-save-state]");if(state)state.textContent="Falha no salvamento · suas alterações continuam nesta tela.";}
    saving=false;
  };
  const openEntry = id => {
    const e=entries.find(x=>x.id===id)||CATALOG_ENTRIES.find(x=>x.id===id);if(!e)return;
    if(saveTimer)clearTimeout(saveTimer);
    activeId=id;renderEditor(e);renderList();
  };
  const createEntry = async () => {
    try {
      const data=blankEntry();data.title="Novo registro";
      const ref=await addDoc(entriesRef(),{...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),ownerUid:uid()});
      const local={...data,id:ref.id,createdAt:new Date(),updatedAt:new Date(),ownerUid:uid()};
      entries.unshift(local);openEntry(ref.id);say("Novo registro criado. Escreva: o salvamento é automático.");
    } catch(error){console.error("[Meu Cofre] Falha ao criar:",error);say("Não foi possível criar o registro. Verifique sua conexão e permissões.");}
  };
  const loadVersions = async () => {
    if(!activeId)return;
    const box=editor.querySelector("#pvVersions");if(!box)return;
    box.textContent="Carregando versões...";
    try{
      const snap=await getDocs(query(versionsRef(activeId),orderBy("createdAt","desc")));
      box.innerHTML=snap.empty?'<p class="pv-muted">Ainda não existem versões anteriores.</p>':snap.docs.map((d,i)=>{const v=d.data();return `<article class="pv-version"><strong>Versão ${snap.size-i}</strong><small>${dateLabel(v.createdAt)}</small><p>${esc((v.snapshot?.originalResult||v.snapshot?.notes||"Alteração registrada").slice(0,220))}</p><button type="button" data-pv-restore="${esc(d.id)}">Restaurar esta versão</button></article>`;}).join("");
      box.dataset.loaded="1";
    }catch(error){box.textContent="Não foi possível carregar o histórico de versões.";}
  };
  const restoreVersion = async versionId => {
    try{
      const snap=await getDocs(query(versionsRef(activeId),orderBy("createdAt","desc")));
      const version=snap.docs.find(d=>d.id===versionId)?.data();if(!version?.snapshot)return;
      const current=readDraft();
      await addDoc(versionsRef(activeId),{snapshot:{title:current.title,originalResult:current.originalResult,notes:current.notes,discoveries:current.discoveries,decisions:current.decisions,directions:current.directions,actionPlan:current.actionPlan},createdAt:serverTimestamp()});
      const next={...current,...version.snapshot};
      await updateDoc(entryRef(activeId),{...next,updatedAt:serverTimestamp()});
      entries=entries.map(e=>e.id===activeId?{...next,id:activeId,updatedAt:new Date()}:e);renderEditor(entries.find(e=>e.id===activeId));renderList();say("Versão restaurada. O estado anterior foi preservado no histórico.");
    }catch(error){say("Não foi possível restaurar esta versão.");}
  };
  const deleteActive = async () => {
    if(!activeId || !confirm("Excluir este registro do Cofre? Esta ação não pode ser desfeita."))return;
    try{const versions=await getDocs(versionsRef(activeId));await Promise.all(versions.docs.map(item=>deleteDoc(item.ref)));await deleteDoc(entryRef(activeId));entries=entries.filter(e=>e.id!==activeId);activeId="";activeDraft=null;editor.innerHTML='<div class="pv-editor-empty"><span>✧</span><h3>Registro excluído</h3><p>O restante do seu Cofre permanece preservado.</p></div>';renderList();say("Registro excluído.");}
    catch(error){say("Não foi possível excluir o registro.");}
  };
  root.addEventListener("click",async event=>{
    const open=event.target.closest("[data-pv-open]");if(open){if(saveTimer)clearTimeout(saveTimer);await persist(false);openEntry(open.dataset.pvOpen);return;}
    if(event.target.closest("[data-pv-new]")){if(saveTimer)clearTimeout(saveTimer);await persist(false);await createEntry();return;}
    if(event.target.closest("[data-pv-save]")){await persist(true);return;}
    if(event.target.closest("[data-pv-delete]")){await deleteActive();return;}
    if(event.target.closest("[data-pv-versions]")){await loadVersions();return;}
    const restore=event.target.closest("[data-pv-restore]");if(restore){await restoreVersion(restore.dataset.pvRestore);return;}
    const tab=event.target.closest("[data-pv-view]");if(tab){if(saveTimer)clearTimeout(saveTimer);await persist(false);view=tab.dataset.pvView;root.querySelectorAll("[data-pv-view]").forEach(b=>b.classList.toggle("is-active",b===tab));renderList();return;}
  });
  root.addEventListener("input",event=>{
    if(event.target.matches("[data-pv-field]")){
      if(saveTimer)clearTimeout(saveTimer);
      const state=editor.querySelector("[data-pv-save-state]");if(state)state.textContent="Alterações pendentes...";
      saveTimer=setTimeout(()=>persist(false),1100);
    }
    if(event.target.matches("#pvSearch"))renderList();
  });
  root.addEventListener("change",event=>{if(event.target.matches("#pvCategory,#pvStatus,[data-pv-field]")){if(event.target.matches("#pvCategory,#pvStatus"))renderList();if(event.target.matches("[data-pv-field]")){if(saveTimer)clearTimeout(saveTimer);saveTimer=setTimeout(()=>persist(false),300);}}});
  const load=async()=>{
    try{const snap=await getDocs(query(entriesRef(),orderBy("updatedAt","desc")));entries=snap.docs.map(d=>({id:d.id,...d.data(),catalogPlaceholder:false}));renderList();say("Cofre sincronizado · "+CATALOG_ENTRIES.length+" fichas da Matriz disponíveis.");}
    catch(error){console.error("[Meu Cofre] Falha ao carregar:",error);list.innerHTML='<div class="pv-empty">Não foi possível carregar seus registros. Verifique sua conexão e as regras de acesso do Firestore.</div>';say("Falha ao conectar ao Cofre.");}
  };
  load();
}

export function bindPromptVaultCapture(root) {
  if (!root || root.dataset.pvCaptureBound === "1") return;
  root.dataset.pvCaptureBound = "1";
  root.addEventListener("click", async event => {
    const trigger=event.target.closest("[data-pv-open-capture]");
    if(!trigger)return;
    const id=trigger.dataset.promptId||"", title=trigger.dataset.promptTitle||"Resultado de prompt", type=trigger.dataset.promptType||"capability";
    const suggestedCategory=/trajetória|carreira|currículo/i.test(title)?"Trajetória Pessoal e Profissional":/essência|identidade/i.test(title)?"Essência e Identidade":"Conhecimentos Gerais";
    const promptArea=trigger.dataset.promptArea ? root.querySelector(trigger.dataset.promptArea) : null;
    const promptText=promptArea?.value||"";
    const existing=root.querySelector("#pvCaptureModal");existing?.remove();
    const modal=document.createElement("div");modal.id="pvCaptureModal";modal.className="pv-capture-modal";
    modal.innerHTML=`<div class="pv-capture-card" role="dialog" aria-modal="true" aria-labelledby="pvCaptureTitle">
      <div class="pv-capture-head"><div><span class="pv-eyebrow">PRESERVAR CONHECIMENTO</span><h3 id="pvCaptureTitle">Salvar resultado no Meu Cofre</h3></div><button type="button" data-pv-capture-close aria-label="Fechar">×</button></div>
      <label class="pv-field"><span>Título do registro</span><input id="pvCaptureName" value="${esc(title)}"></label>
      <label class="pv-field"><span>Categoria</span><select id="pvCaptureCategory">${CATEGORIES.map(x=>`<option ${x===suggestedCategory?"selected":""}>${esc(x)}</option>`).join("")}</select></label>
      <label class="pv-field"><span>Resultado integral do prompt</span><textarea id="pvCaptureResult" rows="12" placeholder="Cole aqui a resposta completa produzida pela IA. O conteúdo será preservado sem resumo."></textarea></label>
      <label class="pv-field"><span>Anotações iniciais (opcional)</span><textarea id="pvCaptureNotes" rows="3" placeholder="Observações, decisões ou próximos passos..."></textarea></label>
      <div class="pv-capture-actions"><span id="pvCaptureStatus">O prompt de origem também será preservado.</span><button type="button" class="pv-primary" data-pv-capture-save>Salvar no Cofre</button></div>
    </div>`;
    root.appendChild(modal);
    modal.addEventListener("click",e=>{if(e.target===modal||e.target.closest("[data-pv-capture-close]"))modal.remove();});
    modal.querySelector("[data-pv-capture-save]").addEventListener("click",async()=>{
      const result=modal.querySelector("#pvCaptureResult").value;
      if(!result.trim()){modal.querySelector("#pvCaptureStatus").textContent="Cole o resultado antes de salvar.";return;}
      const button=modal.querySelector("[data-pv-capture-save]");button.disabled=true;button.textContent="Salvando...";
      try{
        const data={...blankEntry(),title:modal.querySelector("#pvCaptureName").value.trim()||title,category:modal.querySelector("#pvCaptureCategory").value,sourcePromptId:id,sourcePromptTitle:title,sourcePromptType:type,promptText,originalResult:result,notes:modal.querySelector("#pvCaptureNotes").value,status:"Rascunho",ownerUid:uid(),createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
        const stableId=type==="capability" ? "cap-"+id : "";
        const created=stableId ? {id:stableId} : await addDoc(entriesRef(),data);
        if(stableId) {
          const prior=await getDoc(entryRef(stableId));
          if(prior.exists()) {
            const old=prior.data();
            await addDoc(versionsRef(stableId),{snapshot:{title:old.title,originalResult:old.originalResult,notes:old.notes,discoveries:old.discoveries,decisions:old.decisions,directions:old.directions,actionPlan:old.actionPlan},createdAt:serverTimestamp()});
            await updateDoc(entryRef(stableId),{...data,createdAt:old.createdAt||serverTimestamp(),updatedAt:serverTimestamp()});
          } else await setDoc(entryRef(stableId),data);
        }
        await addDoc(versionsRef(created.id),{snapshot:{title:data.title,originalResult:data.originalResult,notes:data.notes,discoveries:"",decisions:"",directions:"",actionPlan:""},createdAt:serverTimestamp()});
        modal.remove();
        const status=root.querySelector("#pvCaptureFeedback");if(status)status.textContent="Resultado salvo no Meu Cofre.";
        const vaultTab=root.querySelector('[data-pm-tab="vault"]');if(vaultTab){vaultTab.click();}
      }catch(error){console.error("[Meu Cofre] Falha ao capturar resultado:",error);modal.querySelector("#pvCaptureStatus").textContent="Falha ao salvar. Verifique a conexão e tente novamente.";button.disabled=false;button.textContent="Salvar no Cofre";}
    });
  });
}

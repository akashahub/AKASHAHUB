import { auth, db } from "/login/firebase.js";
import { isMentorIdentity } from "../firebase/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const TOOL_PATH = ["afTools"];
const state = { user: null, uid: "", sources: [], receipts: [], filter: "all", busy: false };
const $ = (id) => document.getElementById(id);
const money = (value) => Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const safe = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
const sourceCol = () => collection(db, ...TOOL_PATH, state.uid, "tools", "central-rendas", "sources");
const receiptCol = () => collection(db, ...TOOL_PATH, state.uid, "tools", "central-rendas", "receipts");
const sourceRef = (id) => doc(db, ...TOOL_PATH, state.uid, "tools", "central-rendas", "sources", id);

function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.remove("hidden");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.add("hidden"), 2600);
}
function monthlyValue(source) {
  const amount = Number(source.expectedAmount || 0);
  switch (source.cadence) {
    case "daily": return amount * 30;
    case "weekly": return amount * 52 / 12;
    case "quarterly": return amount / 3;
    case "yearly": return amount / 12;
    case "one_time": return 0;
    default: return amount;
  }
}
function currentMonthKey() {
  const now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
}
function cadenceLabel(value) {
  return ({ daily:"diária", weekly:"semanal", monthly:"mensal", quarterly:"trimestral", yearly:"anual", one_time:"pontual" })[value] || "mensal";
}
function statusLabel(value) {
  return ({ active:"Ativa", developing:"Em desenvolvimento", planned:"Planejada", paused:"Pausada", archived:"Arquivada" })[value] || "Planejada";
}
function scopeLabel(value) { return value === "business" ? "Empresarial" : "Pessoal"; }

async function authorize(user) {
  const mentor = isMentorIdentity(user.uid, user.email);
  if (mentor) return true;
  const [legacySnap, afSnap] = await Promise.all([
    getDoc(doc(db, "legacyAccess", user.uid)),
    getDoc(doc(db, "afAccess", user.uid))
  ]);
  const af = afSnap.exists() ? afSnap.data() : {};
  const legacy = legacySnap.exists() ? legacySnap.data() : null;
  const activeAf = af.approved === true && af.active === true;
  const phase3 = legacy ? legacy.phases?.phase03 === true : activeAf;
  return activeAf && phase3;
}
function showAccessError(message) {
  $("accessNotice").innerHTML = message;
  $("accessNotice").classList.remove("hidden");
  $("appContent").classList.add("hidden");
}
async function loadData() {
  $("syncStatus").textContent = "Sincronizando com sua conta…";
  const [sourceSnap, receiptSnap] = await Promise.all([getDocs(sourceCol()), getDocs(receiptCol())]);
  state.sources = sourceSnap.docs.map(d => ({ id:d.id, ...d.data() })).sort((a,b) => String(b.updatedAt?.toDate?.() || b.createdAt?.toDate?.() || "").localeCompare(String(a.updatedAt?.toDate?.() || a.createdAt?.toDate?.() || "")));
  state.receipts = receiptSnap.docs.map(d => ({ id:d.id, ...d.data() }));
  $("syncStatus").textContent = "Dados sincronizados com sua conta Akasha.";
  render();
}
function render() {
  const sources = state.sources.filter(s => state.filter === "all" || s.scope === state.filter);
  const active = state.sources.filter(s => s.status === "active");
  const projected = active.reduce((sum,s) => sum + monthlyValue(s),0);
  const month = currentMonthKey();
  const received = state.receipts.filter(r => String(r.receivedDate || "").slice(0,7) === month).reduce((sum,r) => sum + Number(r.amount || 0),0);
  $("monthlyProjected").textContent = money(projected);
  $("monthReceived").textContent = money(received);
  $("activeSources").textContent = String(active.length);
  $("sourceCount").textContent = state.sources.length + (state.sources.length === 1 ? " fonte cadastrada" : " fontes cadastradas");
  $("visibleCount").textContent = sources.length + (sources.length === 1 ? " fonte" : " fontes");
  $("sourcesList").innerHTML = sources.length ? sources.map(sourceCard).join("") : `
    <div class="empty-state"><strong>${state.sources.length ? "Nenhuma fonte neste filtro." : "Seu mapa de rendas começa aqui."}</strong>
    ${state.sources.length ? "Experimente visualizar todas as fontes." : "Cadastre seu emprego, aluguel, serviços, mentorias ou qualquer outra fonte que já exista ou queira desenvolver."}</div>`;
}
function sourceCard(s) {
  const total = monthlyValue(s);
  const actual = state.receipts.filter(r => r.sourceId === s.id).reduce((sum,r) => sum + Number(r.amount || 0),0);
  const details = [
    scopeLabel(s.scope),
    cadenceLabel(s.cadence),
    s.scope === "business" && s.businessName ? s.businessName : "",
    s.category || ""
  ].filter(Boolean);
  return `
    <article class="source-card">
      <div class="source-top"><div><h3>${safe(s.name)}</h3><div class="source-meta">${safe(s.description || "Fonte de renda sem descrição adicional.")}</div></div><span class="status status-${safe(s.status)}">${statusLabel(s.status)}</span></div>
      <div class="source-value"><strong>${money(total)}</strong><span>/ mês projetado</span></div>
      <div class="source-meta">Recebido desde o cadastro: <strong>${money(actual)}</strong></div>
      <div class="source-details">${details.map(d=>`<span>${safe(d)}</span>`).join("")}</div>
      <div class="source-actions">
        <button class="action-btn primary" data-action="receipt" data-id="${s.id}">＋ Registrar recebimento</button>
        <button class="action-btn" data-action="edit" data-id="${s.id}">Editar</button>
        ${s.status !== "archived" ? `<button class="action-btn" data-action="archive" data-id="${s.id}">Arquivar</button>` : ""}
      </div>
    </article>`;
}
function openModal(content) {
  $("modalBody").innerHTML = content;
  $("modal").classList.remove("hidden");
}
function closeModal() { $("modal").classList.add("hidden"); $("modalBody").innerHTML = ""; }
function sourceForm(source = {}) {
  const editing = Boolean(source.id);
  openModal(`
    <p class="eyebrow">Cadastro de renda</p><h2 id="modalTitle">${editing ? "Editar fonte de renda" : "Nova fonte de renda"}</h2>
    <p class="modal-intro">Registre uma fonte real, em desenvolvimento ou planejada. Previsões ficam separadas dos recebimentos.</p>
    <form id="sourceForm" data-id="${safe(source.id || "")}">
      <div class="form-grid">
        <div class="field full"><label for="f-name">Nome da fonte *</label><input id="f-name" name="name" required maxlength="90" value="${safe(source.name || "")}" placeholder="Ex.: Aluguel do imóvel"></div>
        <div class="field"><label for="f-scope">Natureza *</label><select id="f-scope" name="scope"><option value="personal" ${source.scope !== "business" ? "selected" : ""}>Pessoal</option><option value="business" ${source.scope === "business" ? "selected" : ""}>Empresarial</option></select></div>
        <div class="field"><label for="f-category">Categoria</label><select id="f-category" name="category">
          ${["Imóveis","Emprego","Serviços digitais","Mentorias e consultas","Conteúdo e publicidade","Freelances e serviços","Trading","Investimentos","Criptoativos","Parcerias e royalties","Outras"].map(x=>`<option ${source.category===x?"selected":""}>${x}</option>`).join("")}
        </select></div>
        <div class="field full"><label for="f-business">Empresa ou projeto (opcional)</label><input id="f-business" name="businessName" maxlength="100" value="${safe(source.businessName || "")}" placeholder="Nome da empresa, marca ou projeto"></div>
        <div class="field"><label for="f-amount">Valor esperado *</label><input id="f-amount" name="expectedAmount" type="number" min="0" step="0.01" required value="${source.expectedAmount ?? ""}" placeholder="0,00"></div>
        <div class="field"><label for="f-cadence">Frequência *</label><select id="f-cadence" name="cadence">${["daily","weekly","monthly","quarterly","yearly","one_time"].map((x)=>`<option value="${x}" ${(source.cadence||"monthly")===x?"selected":""}>${cadenceLabel(x)}</option>`).join("")}</select></div>
        <div class="field"><label for="f-status">Situação *</label><select id="f-status" name="status">${["active","developing","planned","paused","archived"].map(x=>`<option value="${x}" ${(source.status||"active")===x?"selected":""}>${statusLabel(x)}</option>`).join("")}</select></div>
        <div class="field"><label for="f-next">Próximo recebimento previsto</label><input id="f-next" name="nextExpectedDate" type="date" value="${safe(source.nextExpectedDate || "")}"></div>
        <div class="field full"><label for="f-description">Descrição e estratégia</label><textarea id="f-description" name="description" maxlength="1200" placeholder="Como essa renda funciona? O que precisa acontecer para ela crescer?">${safe(source.description || "")}</textarea></div>
      </div>
      <div class="form-actions"><button type="button" class="secondary-btn" data-close="1">Cancelar</button><button class="primary-btn" type="submit">${editing ? "Salvar alterações" : "Cadastrar fonte"}</button></div>
    </form>`);
}
function receiptForm(source) {
  openModal(`
    <p class="eyebrow">Entrada realizada</p><h2>Registrar recebimento</h2>
    <p class="modal-intro">Fonte: <strong>${safe(source.name)}</strong>. Registre somente valores efetivamente recebidos.</p>
    <form id="receiptForm" data-source="${source.id}">
      <div class="form-grid">
        <div class="field"><label for="r-amount">Valor recebido *</label><input id="r-amount" name="amount" type="number" min="0.01" step="0.01" required placeholder="0,00"></div>
        <div class="field"><label for="r-date">Data do recebimento *</label><input id="r-date" name="receivedDate" type="date" required value="${new Date().toISOString().slice(0,10)}"></div>
        <div class="field full"><label for="r-note">Observação</label><textarea id="r-note" name="note" maxlength="500" placeholder="Ex.: aluguel referente ao mês, pagamento de projeto…"></textarea></div>
      </div>
      <div class="form-actions"><button type="button" class="secondary-btn" data-close="1">Cancelar</button><button class="primary-btn" type="submit">Salvar recebimento</button></div>
    </form>`);
}
async function submitSource(form) {
  const fd = new FormData(form);
  const payload = {
    ownerUid: state.uid,
    scope: String(fd.get("scope")),
    name: String(fd.get("name") || "").trim(),
    category: String(fd.get("category") || ""),
    businessName: String(fd.get("businessName") || "").trim(),
    expectedAmount: Math.max(0, Number(fd.get("expectedAmount") || 0)),
    cadence: String(fd.get("cadence") || "monthly"),
    status: String(fd.get("status") || "active"),
    nextExpectedDate: String(fd.get("nextExpectedDate") || ""),
    description: String(fd.get("description") || "").trim(),
    currency: "BRL",
    schemaVersion: 1,
    updatedAt: serverTimestamp(),
    updatedByUid: state.user.uid
  };
  if (!payload.name || !Number.isFinite(payload.expectedAmount)) throw new Error("Confira o nome e o valor da fonte.");
  const id = form.dataset.id;
  if (id) await updateDoc(sourceRef(id), payload);
  else await addDoc(sourceCol(), { ...payload, createdAt: serverTimestamp(), createdByUid: state.user.uid });
  closeModal(); await loadData(); toast(id ? "Fonte atualizada." : "Fonte cadastrada.");
}
async function submitReceipt(form) {
  const fd = new FormData(form);
  const amount = Number(fd.get("amount"));
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Informe um valor recebido válido.");
  await addDoc(receiptCol(), {
    ownerUid: state.uid,
    sourceId: form.dataset.source,
    amount,
    currency: "BRL",
    receivedDate: String(fd.get("receivedDate")),
    note: String(fd.get("note") || "").trim(),
    createdAt: serverTimestamp(),
    createdByUid: state.user.uid,
    schemaVersion: 1
  });
  closeModal(); await loadData(); toast("Recebimento registrado.");
}
async function archiveSource(id) {
  const source = state.sources.find(s=>s.id===id);
  if (!source || !confirm("Arquivar esta fonte? Os recebimentos registrados serão preservados.")) return;
  await updateDoc(sourceRef(id), { status:"archived", updatedAt:serverTimestamp(), updatedByUid:state.user.uid });
  await loadData(); toast("Fonte arquivada. Histórico preservado.");
}
document.addEventListener("click", async (event) => {
  const close = event.target.closest("[data-close]");
  if (close) { closeModal(); return; }
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    state.filter = filter.dataset.filter;
    document.querySelectorAll(".scope-btn").forEach(b=>b.classList.toggle("active",b===filter));
    render(); return;
  }
  const action = event.target.closest("[data-action]");
  if (action) {
    const source = state.sources.find(s=>s.id===action.dataset.id);
    if (!source) return;
    try {
      if (action.dataset.action==="edit") sourceForm(source);
      if (action.dataset.action==="receipt") receiptForm(source);
      if (action.dataset.action==="archive") await archiveSource(source.id);
    } catch(e) { toast(e.message || "Não foi possível concluir a ação."); }
  }
});
document.addEventListener("submit", async (event) => {
  if (event.target.id !== "sourceForm" && event.target.id !== "receiptForm") return;
  event.preventDefault();
  const submit = event.target.querySelector('[type="submit"]');
  if (submit) { submit.disabled = true; submit.textContent = "Salvando…"; }
  try {
    if (event.target.id === "sourceForm") await submitSource(event.target);
    else await submitReceipt(event.target);
  } catch(e) {
    toast(e.message || "Não foi possível salvar. Verifique seu acesso e tente novamente.");
    if (submit) { submit.disabled = false; submit.textContent = "Tentar novamente"; }
  }
});
$("addSourceBtn").addEventListener("click",()=>sourceForm());
onAuthStateChanged(auth, async user => {
  state.user = user || null;
  if (!user) {
    showAccessError('Entre na <a href="/afplataforma/">AF Plataforma</a> para acessar e salvar suas fontes de renda.');
    return;
  }
  state.uid = user.uid;
  try {
    const allowed = await authorize(user);
    if (!allowed) {
      showAccessError('Esta ferramenta pertence à Fase 03 · Alinhamento Financeiro. Solicite a liberação dessa fase na AF Plataforma.');
      return;
    }
    $("welcome").textContent = "Olá, " + (user.displayName || user.email?.split("@")[0] || "por aqui") + ".";
    $("accessNotice").classList.add("hidden");
    $("appContent").classList.remove("hidden");
    await loadData();
  } catch(e) {
    console.error("[Central de Rendas]",e);
    showAccessError("Não foi possível validar seu acesso ou carregar os registros. Atualize a página e tente novamente.");
  }
});

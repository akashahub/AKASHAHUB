/**
 * Diário de Produção — AF Plataforma
 * Registros privados do mentor em afMentorNotes/diarioProducao/entries.
 * As regras existentes de afMentorNotes já restringem leitura e escrita ao mentor.
 */
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { db } from "../../firebase/firebase-config.js";
import { session, isMentorSession } from "./auth.js";

const CATEGORIES = [
  "Planejamento e arquitetura", "Desenvolvimento", "Design e identidade visual",
  "Banco de dados e segurança", "Integrações e automações", "Correções e melhorias",
  "Testes e homologação", "Publicação e versões", "Decisões estratégicas", "Conteúdo e documentação"
];
const STATUSES = ["Ideia", "Planejado", "Em andamento", "Em teste", "Concluído", "Publicado", "Bloqueado"];
let unsubscribe = null;
let entries = [];
let filters = { search: "", category: "Todas", status: "Todos" };

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const today = () => new Date().toISOString().slice(0, 10);
const dateLabel = (value) => {
  if (!value) return "Data não informada";
  const d = new Date(value + "T12:00:00");
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("pt-BR");
};
const options = (items, selected) => items.map((item) => `<option value="${esc(item)}" ${item === selected ? "selected" : ""}>${esc(item)}</option>`).join("");

export function renderDiarioProducao() {
  if (!isMentorSession()) return '<div class="view active"><p class="hero-line">Área restrita</p><h2 class="hero-title">Diário de produção</h2><p class="hero-sub">Este registro é privado e está disponível somente para a equipe de mentoria autorizada.</p></div>';
  return `<div class="view active diary-prod">
    <p class="hero-line">AKASHA HUB · AF PLATAFORMA</p>
    <h2 class="hero-title">Diário de produção</h2>
    <p class="hero-sub">Memória técnica e histórico de evolução: decisões, entregas, testes, correções e publicações.</p>
    <div class="diary-prod-stats" id="diaryStats">
      <article><small>REGISTROS</small><strong id="diaryTotal">—</strong></article>
      <article><small>EM ANDAMENTO</small><strong id="diaryProgress">—</strong></article>
      <article><small>CONCLUÍDOS</small><strong id="diaryDone">—</strong></article>
      <article><small>PUBLICADOS</small><strong id="diaryPublished">—</strong></article>
    </div>
    <section class="diary-prod-panel">
      <div class="diary-prod-head"><div><span class="diary-kicker">NOVO REGISTRO</span><h3>Documentar uma etapa</h3></div><span class="diary-private">● Privado · Mentor</span></div>
      <form id="diaryForm" class="diary-form">
        <div class="diary-fields diary-fields-2">
          <label>Data<input name="date" type="date" value="${today()}" required></label>
          <label>Título<input name="title" maxlength="140" placeholder="Ex.: Cadastro inteligente — classificação de contexto" required></label>
          <label>Categoria<select name="category">${options(CATEGORIES, "Desenvolvimento")}</select></label>
          <label>Status<select name="status">${options(STATUSES, "Em andamento")}</select></label>
          <label>Versão, commit ou PR<input name="reference" maxlength="180" placeholder="Ex.: PR #114 · commit abc123"></label>
          <label>Link relacionado<input name="link" type="url" maxlength="500" placeholder="https://github.com/..."></label>
        </div>
        <label class="diary-wide">O que foi produzido?<textarea name="description" rows="4" maxlength="8000" placeholder="Descreva o trabalho realizado, arquivos, funcionalidades e resultado." required></textarea></label>
        <label class="diary-wide">Decisões e observações<textarea name="decisions" rows="3" maxlength="5000" placeholder="Decisões tomadas, critérios, restrições e motivos."></textarea></label>
        <label class="diary-wide">Próximos passos<textarea name="nextSteps" rows="2" maxlength="3000" placeholder="O que ainda precisa ser feito?"></textarea></label>
        <div class="diary-form-foot"><span id="diaryFormStatus" role="status" aria-live="polite">O registro será sincronizado na nuvem.</span><button class="btn btn-inline" type="submit" id="diarySave">Salvar registro</button></div>
      </form>
    </section>
    <section class="diary-prod-history">
      <div class="diary-prod-head"><div><span class="diary-kicker">LINHA DO TEMPO</span><h3>Histórico de produção</h3></div><button class="tool-btn" type="button" id="diaryExport">Exportar CSV</button></div>
      <div class="diary-filters">
        <input id="diarySearch" type="search" placeholder="Buscar por título, descrição ou referência">
        <select id="diaryCategory"><option>Todas</option>${options(CATEGORIES, "")}</select>
        <select id="diaryStatus"><option>Todos</option>${options(STATUSES, "")}</select>
      </div>
      <div id="diaryList" class="diary-list" aria-live="polite"><p class="empty">Carregando histórico…</p></div>
    </section>
  </div>`;
}

function renderList() {
  const root = document.getElementById("diaryList");
  if (!root) return;
  const term = filters.search.toLowerCase();
  const visible = entries.filter((entry) => {
    const text = [entry.title, entry.description, entry.decisions, entry.nextSteps, entry.reference, entry.category].join(" ").toLowerCase();
    return (!term || text.includes(term)) && (filters.category === "Todas" || entry.category === filters.category) && (filters.status === "Todos" || entry.status === filters.status);
  });
  const total = entries.length;
  const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  set("diaryTotal", total);
  set("diaryProgress", entries.filter((e) => e.status === "Em andamento" || e.status === "Em teste").length);
  set("diaryDone", entries.filter((e) => e.status === "Concluído").length);
  set("diaryPublished", entries.filter((e) => e.status === "Publicado").length);
  if (!visible.length) {
    root.innerHTML = '<div class="diary-empty"><strong>Nenhum registro encontrado.</strong><span>Crie o primeiro registro ou ajuste os filtros.</span></div>';
    return;
  }
  root.innerHTML = visible.map((entry) => `
    <article class="diary-entry">
      <div class="diary-entry-rail"><span></span></div>
      <div class="diary-entry-main">
        <div class="diary-entry-meta"><time>${dateLabel(entry.date)}</time><span>${esc(entry.category || "Sem categoria")}</span><b class="diary-status" data-status="${esc(entry.status)}">${esc(entry.status)}</b></div>
        <h4>${esc(entry.title)}</h4>
        <p>${esc(entry.description)}</p>
        ${entry.decisions ? `<div class="diary-entry-note"><strong>Decisões</strong><p>${esc(entry.decisions)}</p></div>` : ""}
        ${entry.nextSteps ? `<div class="diary-entry-note"><strong>Próximos passos</strong><p>${esc(entry.nextSteps)}</p></div>` : ""}
        ${entry.reference ? `<small class="diary-reference">Referência: ${esc(entry.reference)}</small>` : ""}
        ${entry.link && /^https:\/\//i.test(entry.link) ? `<a class="diary-link" href="${esc(entry.link)}" target="_blank" rel="noopener noreferrer">Abrir referência ↗</a>` : ""}
      </div>
      <button class="diary-delete" type="button" data-delete="${esc(entry.id)}" aria-label="Excluir registro">×</button>
    </article>`).join("");
}

export function bindDiarioProducao() {
  const root = document.getElementById("content");
  const form = root?.querySelector("#diaryForm");
  if (!root || !form || form.dataset.bound === "1") return;
  if (!isMentorSession() || !session.uid) return;
  form.dataset.bound = "1";
  if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  filters = { search: "", category: "Todas", status: "Todos" };
  const status = root.querySelector("#diaryFormStatus");
  const save = root.querySelector("#diarySave");
  const listRef = collection(db, "afMentorNotes", "diarioProducao", "entries");
  unsubscribe = onSnapshot(query(listRef, orderBy("createdAt", "desc")), (snapshot) => {
    entries = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderList();
  }, (error) => {
    console.error("[Diário AF] Falha ao carregar:", error);
    const list = document.getElementById("diaryList");
    if (list) list.innerHTML = '<p class="empty">Não foi possível carregar o histórico. Verifique a conexão e as permissões da conta.</p>';
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!isMentorSession() || !session.uid) return;
    const data = new FormData(form);
    const payload = {
      date: String(data.get("date") || today()),
      title: String(data.get("title") || "").trim().slice(0, 140),
      category: CATEGORIES.includes(data.get("category")) ? data.get("category") : "Desenvolvimento",
      status: STATUSES.includes(data.get("status")) ? data.get("status") : "Ideia",
      reference: String(data.get("reference") || "").trim().slice(0, 180),
      link: String(data.get("link") || "").trim().slice(0, 500),
      description: String(data.get("description") || "").trim().slice(0, 8000),
      decisions: String(data.get("decisions") || "").trim().slice(0, 5000),
      nextSteps: String(data.get("nextSteps") || "").trim().slice(0, 3000),
      authorUid: session.uid,
      authorEmail: session.email || "",
      authorName: session.name || "",
      createdAt: serverTimestamp(),
      createdMs: Date.now()
    };
    if (!payload.title || !payload.description) {
      if (status) status.textContent = "Preencha o título e a descrição.";
      return;
    }
    save.disabled = true;
    save.textContent = "Salvando…";
    if (status) status.textContent = "Sincronizando registro…";
    try {
      await addDoc(listRef, payload);
      form.reset();
      form.elements.date.value = today();
      form.elements.category.value = "Desenvolvimento";
      form.elements.status.value = "Em andamento";
      if (status) status.textContent = "Registro salvo e sincronizado.";
    } catch (error) {
      console.error("[Diário AF] Falha ao salvar:", error);
      if (status) status.textContent = "Não foi possível salvar. Confira a conexão e as permissões.";
    } finally {
      save.disabled = false;
      save.textContent = "Salvar registro";
    }
  });

  ["diarySearch", "diaryCategory", "diaryStatus"].forEach((id) => {
    const el = root.querySelector("#" + id);
    el?.addEventListener(id === "diarySearch" ? "input" : "change", () => {
      filters.search = root.querySelector("#diarySearch")?.value || "";
      filters.category = root.querySelector("#diaryCategory")?.value || "Todas";
      filters.status = root.querySelector("#diaryStatus")?.value || "Todos";
      renderList();
    });
  });

  root.querySelector("#diaryList")?.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-delete]");
    if (!button || !isMentorSession()) return;
    const id = button.dataset.delete;
    if (!id || !window.confirm("Excluir definitivamente este registro do diário?")) return;
    button.disabled = true;
    try { await deleteDoc(doc(db, "afMentorNotes", "diarioProducao", "entries", id)); }
    catch (error) { console.error("[Diário AF] Falha ao excluir:", error); button.disabled = false; }
  });

  root.querySelector("#diaryExport")?.addEventListener("click", () => {
    const headers = ["Data", "Título", "Categoria", "Status", "Descrição", "Decisões", "Próximos passos", "Referência", "Link"];
    const rows = entries.map((e) => [e.date, e.title, e.category, e.status, e.description, e.decisions, e.nextSteps, e.reference, e.link]);
    const csv = [headers, ...rows].map((row) => row.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(";")).join("\r\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "diario-producao-afplataforma.csv"; a.click();
    URL.revokeObjectURL(url);
  });
}

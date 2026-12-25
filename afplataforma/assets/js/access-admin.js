/**
 * Gestão de acessos AF — interface.
 * Segurança real = Firestore Rules.
 */
import { session } from "./auth.js";
import { MENTOR_UID, isMentorIdentity } from "../../firebase/firebase-config.js";
import {
  listenAfAccessBoard,
  listenLegacyInvites,
  addLegacyInvite,
  removeLegacyInvite,
  updateLegacyPhaseAccess,
  updateLegacyLiveRoomAccess,
  grantFullAfAccess,
  pauseAfAccess,
  reactivateAfAccess,
  updateAfModules,
  updateAfPlan,
  updateAfFeatures,
  updateAfRoomAccess,
  updateAfDates,
  denyAfAccess,
  blockAfAccess,
  markAfRequestPending,
  fullAfModules,
  countAfModules,
  afAccessStatus
} from "../../firebase/firestore.js";
import { MODULES } from "../../data/modules.js";
import { esc } from "./navigation.js";
import {
  PLANS,
  PLAN_ORDER,
  FEATURES,
  DEFAULT_ROOMS,
  planLabel,
  normalizePlan,
  defaultOnForPlan
} from "./plans.js";

const STATUS_LABEL = {
  none: "SEM ACESSO",
  pending: "AGUARDANDO APROVAÇÃO",
  paused: "PAUSADO",
  active: "ATIVO",
  denied: "NEGADO",
  blocked: "BLOQUEADO"
};

let cache = [];
let q = "";
let busy = false;
let pendingMods = {};
let cssOn = false;
let unsub = null;
let inviteUnsub = null;
let inviteCache = [];

function toast(msg, err = false) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.className = "toast show" + (err ? " err" : "");
  clearTimeout(window._tt);
  window._tt = setTimeout(() => (el.className = "toast"), 2800);
}

function injectCss() {
  if (cssOn) return;
  cssOn = true;
  const s = document.createElement("style");
  s.textContent = `
.af-admin{margin-top:28px;padding-top:8px;border-top:1px solid var(--line)}
.af-search-row{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 8px;align-items:center}
.af-search-row input{flex:1;min-width:200px;padding:10px 12px;border:1px solid var(--line);border-radius:4px;background:#fff;color:#1a1714;font-size:13px}
.af-badge-new{display:none;font-size:10px;letter-spacing:1px;text-transform:uppercase;padding:6px 10px;border-radius:20px;border:1px solid rgba(201,162,39,.45);color:#8B6914;background:rgba(201,162,39,.12)}
.af-badge-new.show{display:inline-block}
.af-user-list{display:flex;flex-direction:column;gap:10px;margin-top:12px}
.af-user-card{border:1px solid var(--line);background:#fff;border-radius:6px;padding:14px;display:grid;gap:12px}
.af-user-card.is-pending{border-color:rgba(201,162,39,.55);box-shadow:0 0 0 1px rgba(201,162,39,.12)}
@media(min-width:720px){.af-user-card{grid-template-columns:1fr auto;align-items:center}}
.af-user-main{display:flex;gap:12px;align-items:flex-start;min-width:0}
.af-av{width:40px;height:40px;border-radius:50%;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-family:var(--font-d);color:var(--gold);flex-shrink:0;background:#f7f3eb}
.af-user-main h4{font-size:14px;font-weight:400;margin:0 0 2px}
.af-user-main p{font-size:12px;color:var(--muted);margin:0;word-break:break-all}
.af-uid{font-size:10px;color:var(--muted2);margin-top:4px;word-break:break-all}
.af-time{font-size:11px;color:var(--muted);margin-top:2px}
.af-user-meta{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.af-mods{font-size:11px;color:var(--muted)}
.af-user-actions{display:flex;flex-wrap:wrap;gap:6px}
.af-pill{display:inline-block;font-size:9px;letter-spacing:1.2px;text-transform:uppercase;padding:4px 8px;border-radius:20px;border:1px solid var(--line)}
.af-pill-active{border-color:rgba(94,201,138,.5);color:#2d6a4f;background:rgba(94,201,138,.12)}
.af-pill-paused{border-color:rgba(201,162,39,.5);color:var(--gold);background:rgba(201,162,39,.1)}
.af-pill-pending{border-color:rgba(201,162,39,.55);color:#8B6914;background:rgba(201,162,39,.12)}
.af-pill-denied,.af-pill-blocked{border-color:rgba(224,85,85,.35);color:var(--red)}
.af-pill-none{color:var(--muted)}
.af-btn-warn{border-color:rgba(224,85,85,.35)!important;color:var(--red)!important}
.af-mod-list{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.af-mod-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px;border:1px solid var(--line);border-radius:4px;font-size:13px}
.af-mod-row input{width:18px;height:18px}
.af-plan-map{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0 22px}
.af-plan-card{border:1px solid var(--line);padding:12px;border-radius:6px;background:#fff}
.af-plan-card h3{font-family:var(--font-d);font-size:1.15rem;margin:4px 0}
.af-plan-card p{font-size:12px;color:var(--muted);margin:4px 0}
.af-plan-price{font-family:var(--font-d);font-size:1.7rem;color:#8B6914;margin:2px 0 0!important;letter-spacing:.5px}
.af-plan-price-note{font-size:10px!important;letter-spacing:.8px;text-transform:uppercase}
.af-pill-plan{border-color:rgba(201,162,39,.45);color:#8B6914;background:rgba(201,162,39,.1)}
.af-mod-row select{max-width:140px;padding:6px;border:1px solid var(--line);border-radius:4px}
.af-price-box{border:1px solid var(--line);background:#fff;padding:14px 16px;border-radius:6px;margin:0 0 22px}
.af-price-box p{font-size:13px;line-height:1.55;margin:0 0 8px;color:#1a1714}
.af-price-box ul{margin:0 0 10px 18px;font-size:13px;color:#1a1714}
.af-price-box li{margin:3px 0}
.af-legacy-panel{margin:22px 0 28px;padding:20px;border:1px solid rgba(158,124,206,.28);border-radius:16px;background:linear-gradient(145deg,rgba(99,67,137,.10),rgba(255,255,255,.025))}
.af-legacy-head{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;flex-wrap:wrap}
.af-legacy-head h3{margin:4px 0;font-size:20px}
.af-legacy-form{display:flex;gap:9px;flex-wrap:wrap;margin:16px 0 10px}
.af-legacy-form input{flex:1;min-width:220px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface,#fff);color:inherit}
.af-invite-list{display:grid;gap:8px;margin-top:12px}
.af-invite-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 13px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.035);font-size:12px;flex-wrap:wrap}
.af-phase-grid{display:grid;grid-template-columns:1fr;gap:8px;margin:14px 0}
.af-phase-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border:1px solid var(--line);border-radius:10px}
.af-phase-row small{display:block;color:var(--muted);margin-top:3px}
.af-phase-row input{width:18px;height:18px;accent-color:#9872c4}
.af-phase-note{padding:11px 13px;border-radius:10px;background:rgba(201,162,39,.08);font-size:12px;line-height:1.5;color:var(--muted)}
.af-user-card{border-radius:12px;box-shadow:0 6px 22px rgba(0,0,0,.035)}
.af-user-actions .tool-btn{border-radius:9px;padding:8px 11px}
@media(min-width:900px){.af-phase-grid{grid-template-columns:1fr 1fr}}
@media(max-width:820px){.af-plan-map{grid-template-columns:1fr}}`;
  document.head.appendChild(s);
}

export function isAfAdminUi() {
  return isMentorIdentity(session.uid, session.email) || session.role === "mentor";
}

function openModal(title, body, foot) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML = body;
  document.getElementById("modalFoot").innerHTML = foot || "";
  document.getElementById("overlay")?.classList.add("open");
  document.getElementById("modalBox")?.classList.add("open");
}

function closeModal() {
  document.getElementById("overlay")?.classList.remove("open");
  document.getElementById("modalBox")?.classList.remove("open");
}

function fmtWhen(ms) {
  if (!ms) return "sem horário";
  try {
    return new Date(ms).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  } catch (e) {
    return "sem horário";
  }
}

export function renderAccessAdminPanel() {
  if (!isAfAdminUi()) return "";
  const map = PLAN_ORDER.map((id) => {
    const p = PLANS[id];
    const extras = FEATURES.filter((f) => f.min === id && f.group !== "core").map((f) => f.name);
    return `<article class="af-plan-card">
      <p class="lvl">${esc(p.label)}</p>
      <p class="af-plan-price">${esc(p.price || "")}</p>
      <p class="af-plan-price-note">${esc(p.priceNote || "ticket interno · não vai na landing")}</p>
      <h3>${esc(String(p.weeks))} semanas</h3>
      <p>${esc(p.blurb)}</p>
      <p class="af-mods">7 módulos · biblioteca ${p.libraryDays} dias</p>
      <p class="af-mods">${extras.length ? extras.join(" · ") : "Pacote-base"}</p>
    </article>`;
  }).join("");
  return `<section class="af-admin" id="afAdmin">
    <p class="hero-line">Operação administrativa</p>
    <h3 class="section-h" style="margin-top:8px">Mapa de planos · Alinhamento Financeiro / Fase 3</h3>
    <p class="hero-sub">Padrão de cada chave. No card da pessoa você sobrescreve sem mudar o plano inteiro.</p>
    <div class="af-plan-map">${map}</div>
    <h3 class="section-h">Precificação (memória do mentor)</h3>
    <p class="hero-sub">Números para não esquecer. Mentorando não vê esta área.</p>
    <div class="af-price-box">
      <p><strong>Porta pública.</strong> Sessão de Alinhamento / Ascensão: <b>R$ 350</b> · 1h30 · 1:1 · gravada · dossiê. Fecha no WhatsApp +55 71 98344-8621.</p>
      <p><strong>Bibliotheca.</strong> Pasta dos livros: <b>R$ 97</b>. Não é mentoria.</p>
      <p><strong>Desafio 7 dias Magnetismo.</strong> <b>R$ 882</b> · Hotmart W102015202.</p>
      <p><strong>Flow.</strong> 12 mulheres por ano. Preço não vai na vitrine. Sessão antiga de 3 por R$ 700 está encerrada.</p>
      <p><strong>Mentoria AF (ticket interno, nos quadros acima).</strong> Essencial R$ 3.900 · Premium R$ 6.500 · VIP R$ 13.000. A landing não imprime esses números. Fecha na sessão.</p>
      <ul>
        <li>Essencial · 8 semanas · turma · complementar leve</li>
        <li>Premium · 10 a 12 semanas · grupo menor · corpo, livros, áudio, encontros</li>
        <li>VIP · sob medida · 1:1 · tudo aberto</li>
      </ul>
      <p><strong>Meta 39k / mês (conta interna, não é preço oficial).</strong> Porta 350 não fecha a meta sozinha. Exemplos de combinação: 3 VIP a 13 mil, ou 2 VIP a 13 mil + 2 Premium a 6,5 mil, ou 1 VIP + mix de Premium e sessões. Cravar o ticket na sessão, não no Instagram.</p>
      <p><a class="tool-btn" href="interno/precificacao-af.pdf" target="_blank" rel="noopener">PDF interno (mentor)</a>
      <a class="tool-btn" href="interno/precificacao-publica.pdf" target="_blank" rel="noopener">PDF para o cliente</a></p>
    </div>
    <section class="af-legacy-panel" id="legacyAccessAdmin">
      <div class="af-legacy-head"><div><p class="hero-line">ARQUITETURA DE LEGADO · FASES 1–5</p><h3>Gestão de entrada e evolução</h3><p class="hero-sub">Autorize primeiro o e-mail. No primeiro login, a Fase 1 é liberada automaticamente. As Fases 2–5 ficam sob liberação manual por perfil.</p></div><span class="af-pill af-pill-active">Controle individual</span></div>
      <form class="af-legacy-form" id="legacyInviteForm"><input type="email" id="legacyInviteEmail" placeholder="nome@gmail.com" autocomplete="email" required><button class="tool-btn" type="submit" id="legacyInviteSubmit">＋ Autorizar e-mail</button></form>
      <p class="notes-hint" id="legacyInviteHint">Os e-mails autorizados poderão entrar com a própria conta Google.</p>
      <div id="legacyInviteList" class="af-invite-list"></div>
    </section>
    <h3 class="section-h">Gestão do Alinhamento Financeiro · Fase 3</h3>
    <p class="hero-sub">Planos Essencial, Premium e VIP, módulos 1–7, extras, salas e datas permanecem exclusivos desta fase. Quem tenta entrar aparece abaixo.</p>
    <div class="af-search-row">
      <input id="afUserSearch" type="search" placeholder="Buscar por nome ou e-mail" autocomplete="off">
      <span class="af-badge-new" id="afNewBadge"></span>
    </div>
    <p class="notes-hint" id="afAdminHint">Aguardando tentativas de login…</p>
    <div id="afUserList" class="af-user-list"></div>
  </section>`;
}

export function bindAccessAdmin() {
  if (!isAfAdminUi()) return;
  injectCss();
  const search = document.getElementById("afUserSearch");
  if (search) {
    search.value = q;
    search.addEventListener("input", () => { q = search.value || ""; paintList(); });
  }
  document.getElementById("afUserList")?.addEventListener("click", onListClick);
  document.getElementById("legacyInviteForm")?.addEventListener("submit", onInviteSubmit);
  document.getElementById("legacyInviteList")?.addEventListener("click", onInviteClick);
  if (session.mode === "local") {
    const hint = document.getElementById("afAdminHint");
    if (hint) hint.textContent = "Entre com o login Firebase do mentor para ver as tentativas reais.";
    return;
  }
  if (unsub) unsub();
  if (inviteUnsub) inviteUnsub();
  inviteUnsub = listenLegacyInvites((rows) => { inviteCache = rows || []; paintInvites(); }, (e) => toast(e?.message || "Falha ao carregar convites.", true));
  unsub = listenAfAccessBoard(
    (rows) => { cache = rows || []; paintList(); paintInvites(); },
    (e) => {
      const hint = document.getElementById("afAdminHint");
      if (hint) hint.textContent = e?.message || "Não foi possível carregar a lista.";
      toast(e?.message || "Falha ao ouvir acessos.", true);
    }
  );
}

function filtered() {
  const s = q.trim().toLowerCase();
  if (!s) return cache;
  return cache.filter((u) =>
    String(u.name || "").toLowerCase().includes(s) ||
    String(u.email || "").toLowerCase().includes(s) ||
    String(u.uid || "").toLowerCase().includes(s)
  );
}

function pendingCount() {
  return cache.filter((u) => u.status === "pending").length;
}

function paintList() {
  const hint = document.getElementById("afAdminHint");
  const list = document.getElementById("afUserList");
  const badge = document.getElementById("afNewBadge");
  if (!list) return;
  const nNew = pendingCount();
  if (badge) {
    badge.textContent = nNew === 1 ? "1 nova solicitação de acesso" : nNew + " novas solicitações de acesso";
    badge.classList.toggle("show", nNew > 0);
  }
  const rows = filtered();
  if (hint) {
    hint.textContent = rows.length
      ? rows.length + " registro(s)" + (q.trim() ? " na busca" : "")
      : q.trim()
        ? "Nenhum usuário com esse nome ou e-mail."
        : "Nenhuma tentativa ainda. Quando alguém fizer login, aparece aqui.";
  }
  list.innerHTML = rows.map((u) => {
    const st = u.status || "none";
    let actions = "";
    if (st === "active") {
      actions = `<button type="button" class="tool-btn" data-af="mods" data-uid="${esc(u.uid)}">Fase 3 · Gerenciar</button>
        <button type="button" class="tool-btn" data-af="pause" data-uid="${esc(u.uid)}">Pausar Fase 3</button>
        <button type="button" class="tool-btn af-btn-warn" data-af="block" data-uid="${esc(u.uid)}">Bloquear Fase 3</button>`;
    } else if (st === "paused") {
      actions = `<button type="button" class="tool-btn" data-af="reactivate" data-uid="${esc(u.uid)}">Reativar Fase 3</button>
        <button type="button" class="tool-btn" data-af="mods" data-uid="${esc(u.uid)}">Fase 3 · Gerenciar</button>
        <button type="button" class="tool-btn af-btn-warn" data-af="block" data-uid="${esc(u.uid)}">Bloquear Fase 3</button>`;
    } else if (st === "blocked") {
      actions = `<button type="button" class="tool-btn" data-af="pending" data-uid="${esc(u.uid)}">Deixar pendente</button>`;
    } else if (st === "denied") {
      actions = `<button type="button" class="tool-btn" data-af="grant" data-uid="${esc(u.uid)}">Liberar Fase 3</button>
        <button type="button" class="tool-btn" data-af="pending" data-uid="${esc(u.uid)}">Deixar pendente</button>
        <button type="button" class="tool-btn af-btn-warn" data-af="block" data-uid="${esc(u.uid)}">Bloquear</button>`;
    } else {
      actions = `<button type="button" class="tool-btn" data-af="grant" data-uid="${esc(u.uid)}">Liberar Fase 3</button>
        <button type="button" class="tool-btn" data-af="deny" data-uid="${esc(u.uid)}">Negar Fase 3</button>
        <button type="button" class="tool-btn" data-af="pending" data-uid="${esc(u.uid)}">Pendente</button>
        <button type="button" class="tool-btn af-btn-warn" data-af="block" data-uid="${esc(u.uid)}">Bloquear</button>`;
    }
    actions += `<button type="button" class="tool-btn" data-af="phases" data-uid="${esc(u.uid)}">Fases 1–5</button>`;
    actions += `<button type="button" class="tool-btn" data-af="live-room" data-uid="${esc(u.uid)}">Sala AL</button>`;
    return `<article class="af-user-card${st === "pending" ? " is-pending" : ""}" data-uid="${esc(u.uid)}">
      <div class="af-user-main">
        <div class="af-av">${esc((u.name || "?").charAt(0).toUpperCase())}</div>
        <div>
          <h4>${esc(u.name || u.uid)}</h4>
          <p>${esc(u.email || "sem e-mail")}</p>
          <p class="af-uid">UID ${esc(u.uid)}</p>
          <p class="af-time">Tentativa: ${esc(fmtWhen(u.lastAttemptMs))}${u.provider ? " · " + esc(u.provider) : ""}</p>
        </div>
      </div>
      <div>
        <div class="af-user-meta" style="margin-bottom:8px">
          <span class="af-pill af-pill-${st}">${STATUS_LABEL[st] || st}</span>
          <span class="af-pill af-pill-plan">${esc(planLabel(u.access?.plan))}</span>
          <span class="af-mods">${st === "active" || st === "paused" ? u.modulesOn + "/7 módulos" : "—"}</span>
        </div>
        <div class="af-user-actions">${actions}</div>
      </div>
    </article>`;
  }).join("");
}


function paintInvites() {
  const list = document.getElementById("legacyInviteList");
  if (!list) return;
  list.innerHTML = inviteCache.length ? inviteCache.map((invite) => {
    const linked = cache.find((u) => String(u.email || "").toLowerCase() === invite.email);
    return `<div class="af-invite-row"><span><strong>${esc(invite.email)}</strong><small style="display:block;color:var(--muted);margin-top:3px">${linked ? "Conta vinculada · acesso por fases" : "Aguardando primeiro login"}</small></span><button class="tool-btn af-btn-warn" type="button" data-invite-remove="${esc(invite.email)}">Revogar convite</button></div>`;
  }).join("") : '<p class="notes-hint">Nenhum e-mail autorizado ainda.</p>';
}

async function onInviteSubmit(event) {
  event.preventDefault();
  const input = document.getElementById("legacyInviteEmail");
  const button = document.getElementById("legacyInviteSubmit");
  await runAction(button, async () => {
    await addLegacyInvite(input?.value || "");
    if (input) input.value = "";
  }, "E-mail autorizado. A Fase 1 será liberada no primeiro login.");
}

function onInviteClick(event) {
  const button = event.target.closest("[data-invite-remove]");
  if (!button || busy) return;
  const email = button.dataset.inviteRemove;
  confirmAct({ name: email }, "Revogar convite", `Revogar a autorização de entrada de <strong>${esc(email)}</strong>? O acesso já vinculado de uma conta não será apagado.`, "Revogar", () => removeLegacyInvite(email), "Convite revogado.");
}


function openLiveRoomAccess(u) {
  const current = u.legacyAccess?.liveRoom || "";
  openModal("Sala ao vivo · " + (u.name || u.uid),
    `<p class="notes-hint">${esc(u.email || u.uid)}</p>
     <p class="hero-sub">Este controle pertence à Arquitetura de Legado e não altera o acesso do Alinhamento Financeiro.</p>
     <label class="af-mod-row"><span>Permissão de sala</span>
       <select id="alLiveRoomPick">
         <option value="" ${current === "" ? "selected" : ""}>Sem acesso</option>
         <option value="essential_group" ${current === "essential_group" ? "selected" : ""}>Essencial em Grupo</option>
         <option value="vip" ${current === "vip" ? "selected" : ""}>VIP</option>
       </select>
     </label>`,
    '<button class="tool-btn" type="button" id="afCancel">Cancelar</button><button class="tool-btn" type="button" id="alSaveLiveRoom">Salvar sala</button>');
  document.getElementById("afCancel").onclick = closeModal;
  document.getElementById("alSaveLiveRoom").onclick = () => runAction(document.getElementById("alSaveLiveRoom"), async () => {
    const value = document.getElementById("alLiveRoomPick")?.value || "";
    if (session.mode === "local") throw new Error("Entre com o login Firebase do mentor para salvar permissões.");
    await updateLegacyLiveRoomAccess(u.uid, value);
    closeModal();
  }, "Permissão da sala atualizada.");
}

function openPhases(u) {
  const saved = u.legacyAccess?.phases || (u.access?.approved === true && u.access?.active === true
    ? { phase01: true, phase02: false, phase03: true, phase04: false, phase05: false }
    : { phase01: true, phase02: false, phase03: false, phase04: false, phase05: false });
  const phases = [
    ["phase01","Fase 1 · Essência","Liberada automaticamente após a autorização do e-mail."],
    ["phase02","Fase 2 · Império Digital","Liberação manual conforme evolução."],
    ["phase03","Fase 3 · Alinhamento Financeiro","Também exige ativar o acesso do Alinhamento Financeiro no painel próprio."],
    ["phase04","Fase 4 · Expansão","Liberação manual conforme evolução."],
    ["phase05","Fase 5 · Legado","Liberação manual conforme evolução."]
  ];
  const rows = phases.map(([key,label,desc]) => `<label class="af-phase-row"><span><strong>${label}</strong><small>${desc}</small></span><input type="checkbox" data-phase="${key}" ${saved[key] === true ? "checked" : ""} ${key === "phase01" ? "disabled" : ""}></label>`).join("");
  openModal("Evolução · " + (u.name || u.uid), `<p class="notes-hint">${esc(u.email || u.uid)} · UID ${esc(u.uid)}</p><div class="af-phase-grid">${rows}</div><div class="af-phase-note">A Fase 1 permanece sempre liberada para este perfil. A Fase 3 mantém a estrutura antiga de planos, módulos e extras como um controle adicional.</div>`,
    '<button class="tool-btn" type="button" id="afCancel">Cancelar</button><button class="tool-btn" type="button" id="afSavePhases">Salvar fases</button>');
  document.getElementById("afCancel").onclick = closeModal;
  document.getElementById("afSavePhases").onclick = () => runAction(document.getElementById("afSavePhases"), async () => {
    const next = {};
    document.querySelectorAll("#modalBody [data-phase]").forEach((input) => { next[input.dataset.phase] = input.checked; });
    await updateLegacyPhaseAccess(u.uid, next);
    closeModal();
  }, "Permissões das fases atualizadas.");
}

function findUser(uid) { return cache.find((u) => u.uid === uid); }

async function runAction(btn, fn, okMsg) {
  if (busy) return;
  busy = true;
  const prev = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = "Salvando..."; }
  try {
    await fn();
    toast(okMsg);
  } catch (e) {
    toast(e.message || "Não foi possível concluir a operação. Tente novamente.", true);
  } finally {
    busy = false;
    if (btn) { btn.disabled = false; btn.textContent = prev; }
  }
}

function onListClick(e) {
  const btn = e.target.closest("[data-af]");
  if (!btn || busy) return;
  const u = findUser(btn.dataset.uid);
  if (!u) return toast("Usuário não encontrado.", true);
  const act = btn.dataset.af;
  if (act === "grant") confirmAct(u, "Liberar Alinhamento Financeiro · Fase 3", `Liberar o ambiente antigo do Alinhamento Financeiro para <strong>${esc(u.name)}</strong> (${esc(u.email || u.uid)})?`, "Confirmar liberação", () => grantFullAfAccess(u.uid), "Acesso à Fase 3 liberado.");
  else if (act === "deny") confirmAct(u, "Negar Fase 3", `Negar o acesso ao Alinhamento Financeiro de ${esc(u.name)}?`, "Confirmar negação", () => denyAfAccess(u.uid), "Acesso à Fase 3 negado.");
  else if (act === "block") confirmAct(u, "Bloquear Fase 3", `Bloquear o Alinhamento Financeiro de ${esc(u.name)}?`, "Confirmar bloqueio", () => blockAfAccess(u.uid), "Acesso à Fase 3 bloqueado.");
  else if (act === "pending") confirmAct(u, "Deixar pendente", `Mover ${esc(u.name)} para Aguardando aprovação?`, "Confirmar", () => markAfRequestPending(u.uid), "Marcado como pendente.");
  else if (act === "pause") confirmAct(u, "Pausar Fase 3", `Pausar o Alinhamento Financeiro de ${esc(u.name)}? Os dados permanecem.`, "Confirmar pausa", () => pauseAfAccess(u.uid), "Fase 3 pausada.");
  else if (act === "reactivate") confirmAct(u, "Reativar Fase 3", `Reativar o Alinhamento Financeiro de ${esc(u.name)}?`, "Confirmar reativação", () => reactivateAfAccess(u.uid), "Fase 3 reativada.");
  else if (act === "mods") openModules(u);
  else if (act === "phases") openPhases(u);
  else if (act === "live-room") openLiveRoomAccess(u);
}

function confirmAct(u, title, html, okLabel, fn, okMsg) {
  openModal(title, `<p>${html}</p>`,
    `<button class="tool-btn" type="button" id="afCancel">Cancelar</button>
     <button class="tool-btn" type="button" id="afOk">${okLabel}</button>`);
  document.getElementById("afCancel").onclick = closeModal;
  document.getElementById("afOk").onclick = () => {
    runAction(document.getElementById("afOk"), async () => {
      await fn();
      closeModal();
    }, okMsg);
  };
}

function openModules(u) {
  pendingMods = {};
  const acc = u.access || {};
  const mods = { ...(acc.modules || {}) };
  for (let i = 1; i <= 7; i++) pendingMods["module0" + i] = mods["module0" + i] === true;
  const planNow = normalizePlan(acc.plan);
  const feat = { ...(acc.features || {}) };
  const extraRooms = (acc.extraRooms || []).join(", ");
  const blockedRooms = (acc.roomsBlocked || []).join(", ");

  const planBtns = PLAN_ORDER.map((id) =>
    `<label class="af-mod-row"><span>${esc(PLANS[id].label)} · ${PLANS[id].weeks} sem.</span>
      <input type="radio" name="afPlanPick" value="${id}" ${planNow === id ? "checked" : ""}></label>`
  ).join("");

  const modRows = MODULES.map((m) => `<label class="af-mod-row"><span>Módulo ${esc(m.num)} · ${esc(m.title)}</span>
    <input type="checkbox" data-mod="${m.id}" ${pendingMods[m.id] ? "checked" : ""}></label>`).join("");

  const featRows = FEATURES.map((f) => {
    let state = "pack";
    if (feat[f.id] === true) state = "on";
    if (feat[f.id] === false) state = "off";
    return `<label class="af-mod-row"><span>${esc(f.name)} <em class="af-mods">pacote ${esc(planLabel(f.min))}</em></span>
      <select data-feat="${f.id}">
        <option value="pack" ${state === "pack" ? "selected" : ""}>Do plano</option>
        <option value="on" ${state === "on" ? "selected" : ""}>Liberar</option>
        <option value="off" ${state === "off" ? "selected" : ""}>Bloquear</option>
      </select></label>`;
  }).join("");

  const roomHint = DEFAULT_ROOMS.map((r) => r.id + " (" + r.name + ")").join(", ");

  openModal("Gerenciar " + (u.name || u.uid),
    `<p class="notes-hint">${esc(u.email || u.uid)}</p>
     <p class="hero-line">Plano</p>
     <div class="af-mod-list" id="afPlanList">${planBtns}</div>
     <p class="hero-line" style="margin-top:14px">Módulos 1–7</p>
     <div class="af-mod-list">${modRows}</div>
     <p class="hero-line" style="margin-top:14px">Extras (override)</p>
     <p class="notes-hint">Do plano = segue o pacote. Liberar / Bloquear = exceção só desta pessoa.</p>
     <div class="af-mod-list">${featRows}</div>
     <p class="hero-line" style="margin-top:14px">Salas extras</p>
     <p class="notes-hint">Padrão: ${esc(roomHint)}</p>
     <div class="field"><label>Salas extras (ids separados por vírgula)</label>
       <input id="afExtraRooms" value="${esc(extraRooms)}" placeholder="turma-setembro, sala-vip-2"></div>
     <div class="field"><label>Salas bloqueadas</label>
       <input id="afBlockedRooms" value="${esc(blockedRooms)}" placeholder="sala-premium"></div>
     <p class="hero-line" style="margin-top:14px">Datas</p>
     <div class="field"><label>Mentoria até</label><input id="afDateMent" type="date" value="${esc(String(acc.mentorshipEndsAt || "").slice(0, 10))}"></div>
     <div class="field"><label>Suporte até</label><input id="afDateSup" type="date" value="${esc(String(acc.supportEndsAt || "").slice(0, 10))}"></div>
     <div class="field"><label>Biblioteca até</label><input id="afDateLib" type="date" value="${esc(String(acc.contentEndsAt || "").slice(0, 10))}"></div>
     <label class="af-mod-row"><span>Biblioteca vitalícia</span>
       <input type="checkbox" id="afLifetime" ${acc.lifetime ? "checked" : ""}></label>`,
    `<button class="tool-btn" type="button" id="afAllOn">Liberar módulos</button>
     <button class="tool-btn" type="button" id="afAllOff">Travar módulos</button>
     <button class="tool-btn" type="button" id="afCancel">Cancelar</button>
     <button class="tool-btn" type="button" id="afSaveMods">Salvar</button>`);

  const body = document.getElementById("modalBody");
  body.querySelectorAll("[data-mod]").forEach((inp) => {
    inp.addEventListener("change", () => { pendingMods[inp.dataset.mod] = inp.checked; });
  });
  document.getElementById("afCancel").onclick = closeModal;
  document.getElementById("afAllOn").onclick = () => {
    pendingMods = fullAfModules();
    body.querySelectorAll("[data-mod]").forEach((inp) => { inp.checked = true; });
  };
  document.getElementById("afAllOff").onclick = () => {
    pendingMods = { module01: false, module02: false, module03: false, module04: false, module05: false, module06: false, module07: false };
    body.querySelectorAll("[data-mod]").forEach((inp) => { inp.checked = false; });
  };
  document.getElementById("afSaveMods").onclick = () => {
    runAction(document.getElementById("afSaveMods"), async () => {
      const planPick = body.querySelector("[name=afPlanPick]:checked")?.value || "essential";
      const features = {};
      body.querySelectorAll("[data-feat]").forEach((sel) => {
        if (sel.value === "on") features[sel.dataset.feat] = true;
        else if (sel.value === "off") features[sel.dataset.feat] = false;
      });
      const extra = (document.getElementById("afExtraRooms")?.value || "").split(",").map((s) => s.trim()).filter(Boolean);
      const blocked = (document.getElementById("afBlockedRooms")?.value || "").split(",").map((s) => s.trim()).filter(Boolean);
      if (session.mode === "local") {
        toast("Demo local: mudanças não gravam no Firebase.");
        return;
      }
      await updateAfPlan(u.uid, planPick);
      await updateAfModules(u.uid, pendingMods);
      await updateAfFeatures(u.uid, features);
      await updateAfRoomAccess(u.uid, extra, blocked);
      await updateAfDates(u.uid, {
        mentorshipEndsAt: document.getElementById("afDateMent")?.value || "",
        supportEndsAt: document.getElementById("afDateSup")?.value || "",
        contentEndsAt: document.getElementById("afDateLib")?.value || "",
        lifetime: !!document.getElementById("afLifetime")?.checked
      });
      closeModal();
    }, "Acesso atualizado.");
  };
}

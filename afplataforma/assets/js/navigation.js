/**
 * Navegação e shell UI
 * Sem import de call.js / teleprompter.js (isso quebrava o login).
 */
import { session, isMentorSession } from "./auth.js";
import { paintHubContext } from "./hub-context.js?v=etapa4-1";
import { MODULES } from "../../data/modules.js";
import { t } from "../../data/translations.js";
import { Store } from "./storage.js";
import { handleCoverClick } from "./covers.js";
import { handleMaterialClick } from "./materials.js";

let currentView = "dashboard";
let renderers = {};
let afterNavigateHook = null;

export function registerRenderers(map) {
  renderers = map;
}

export function onAfterNavigate(fn) {
  afterNavigateHook = fn;
}

export function getCurrentView() {
  return currentView;
}

function requiredPhase(view) {
  if (view === "fase1" || view.startsWith("fase1-")) return "phase01";
  if (view === "fase2" || view.startsWith("fase2-")) return "phase02";
  if (view === "fase3" || view.startsWith("fase3-") || fase3Aberta(view)) return "phase03";
  if (view === "fase4" || view.startsWith("fase4-")) return "phase04";
  if (view === "fase5" || view.startsWith("fase5-")) return "phase05";
  return null;
}

function fase3Aberta(view) {
  return view === "modules" || view === "tools" || view === "call" || view === "complementar"
    || view === "quitei" || view === "empresas"
    || view.startsWith("module:") || view.startsWith("comp:") || view.startsWith("criancas");
}

export function buildNav() {
  const lang = session.lang || "pt-BR";
  const mentor = isMentorSession();
  const items = [
    { id: "dashboard", label: mentor ? "Visão geral" : "Minha jornada", ico: "◇" },
    { id: "al-live-rooms", label: "Salas ao vivo", ico: "◉" },
    { id: "profile", label: mentor ? "Perfil" : "Meu perfil", ico: "○" },
    { id: "cadastro-inteligente", label: mentor ? "Cadastro inteligente" : "Meu cadastro", ico: "◎" },
    { id: "hub-dossie", label: mentor ? "Diagnóstico e dossiê" : "Meu dossiê", ico: "◇" }
  ];
  if (mentor) {
    items.push(
      { id: "mentorandos", label: "Mentorandos", ico: "★" }
    );
  }
  items.push(
    { sep: true, label: "Arquitetura de Legado" },
    { id: "fase1", label: "Fase 1 · Essência", ico: `<img src="assets/img/fases/essencia.svg" alt="">` },
    { id: "fase2", label: "Fase 2 · Império", ico: `<img src="assets/img/fases/imperio.svg" alt="">` },
    { id: "fase3", label: "Fase 3 · AF", ico: `<img src="assets/img/fases/af.svg" alt="">` },
    { id: "fase4", label: "Fase 4 · Expansão", ico: `<img src="assets/img/fases/expansao.svg" alt="">` },
    { id: "fase5", label: "Fase 5 · Legado", ico: `<img src="assets/img/fases/legado.svg" alt="">` },
    { id: "hub-prompts", label: mentor ? "Biblioteca de Prompts" : "Meu contexto do projeto", ico: "◇" },
    { id: "hub-sessoes", label: mentor ? "Sessões e acompanhamento" : "Captura e sessões", ico: "◇" }
  );
  if (mentor) items.push({ id: "hub-intel", label: "Inteligência Central", ico: "◇" });
  items.push(
    { sep: true, label: "Acervo e frentes" },
    { id: "hub-acervo", label: "Acervo e frentes", ico: "✧" },
    { id: "corpo", label: "CORPO · Vitalidade e Longevidade", ico: "✧" },
    { sep: true, label: "Práticas pessoais" },
    { id: "fortalecimento-mental", label: "Fortalecimento mental", ico: "✧" },
    { id: "hub-config", label: "Configurações", ico: "○" }
  );
  if (mentor) items.push({ id: "mentor", label: t(lang, "mentor") || "Gestão do mentor", ico: "★" });
  if (mentor) items.push({ id: "diario-producao", label: "Diário de produção", ico: "▤" });

  const visibleItems = items.filter((item) => {
    if (mentor || !item.id || !item.id.startsWith("fase")) return true;
    const key = "phase0" + item.id.slice(-1);
    return session.phases?.[key] === true;
  });

  const nav = document.getElementById("navMain");
  if (!nav) return;
  nav.innerHTML = visibleItems
    .map((i) => {
      if (i.sep) {
        return `<div style="font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--gold);padding:14px 12px 8px">${esc(i.label)}</div>`;
      }
      return `<a class="nav-item${isActive(i.id) ? " active" : ""}" href="#" data-view="${i.id}"><span class="ico">${i.ico}</span>${esc(i.label)}</a>`;
    })
    .join("");

  nav.querySelectorAll(".nav-item").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      if (el.dataset.view === "fortalecimento-mental") {
        closeSide();
        window.dispatchEvent(new CustomEvent("af:open-mental-library"));
        return;
      }
      navigate(el.dataset.view);
    });
  });
}

function isActive(id) {
  if (currentView === id) return true;
  if (id === "fase1" && currentView.startsWith("fase1")) return true;
  if (id === "fase2" && currentView.startsWith("fase2")) return true;
  if (id === "fase4" && currentView.startsWith("fase4")) return true;
  if (id === "fase5" && currentView.startsWith("fase5")) return true;
  if (id === "corpo" && (currentView === "corpo" || currentView.startsWith("corpo:"))) return true;
  if (id === "fase3" && fase3Aberta(currentView)) return true;
  if (currentView.startsWith("module:") && id === "modules") return true;
  if (currentView.startsWith("comp:") && id === "complementar") return true;
  if (currentView.startsWith("criancas") && id === "criancas") return true;
  if (currentView === "empresas" && id === "empresas") return true;
  return false;
}

function setActiveNav(view) {
  document.querySelectorAll(".nav-item").forEach((n) => {
    const id = n.dataset.view;
    n.classList.toggle(
      "active",
      id === view ||
        (id === "fase1" && view.startsWith("fase1")) ||
        (id === "fase2" && view.startsWith("fase2")) ||
        (id === "fase4" && view.startsWith("fase4")) ||
        (id === "fase5" && view.startsWith("fase5")) ||
        (id === "corpo" && (view === "corpo" || view.startsWith("corpo:"))) ||
        (id === "fase3" && fase3Aberta(view)) ||
        (view.startsWith("module:") && id === "modules") ||
        (view.startsWith("comp:") && id === "complementar") ||
        (view.startsWith("criancas") && id === "criancas") ||
        (view === "empresas" && id === "empresas")
    );
  });
}

export async function navigate(view) {
  currentView = view;
  closeSide();
  setActiveNav(view);

  const lang = session.lang || "pt-BR";
  const titles = {
    dashboard: t(lang, "dash"),
    "diario-producao": "Diário de produção",
    "vision-studio": "VISION STUDIO",
    modules: t(lang, "modules"),
    tools: t(lang, "tools"),
    call: t(lang, "call"),
    "al-live-rooms": "Salas ao vivo",
    profile: t(lang, "profile"),
    "cadastro-inteligente": "Cadastro Inteligente",
    mentor: t(lang, "mentor"),
    ascensao: "Ascensão",
    complementar: "Complementar",
    quitei: "Quitei",
    criancas: "Crianças",
    "criancas-pais": "Orientação dos pais",
    "criancas-sala": "Sala da criança",
    empresas: "Empresas",
    mentorandos: "Mentorandos",
    "hub-dossie": "Diagnóstico e dossiê",
    "hub-prompts": "Biblioteca de Prompts",
    "hub-sessoes": "Sessões e acompanhamento",
    "hub-intel": "Inteligência Central",
    "hub-acervo": "Acervo e frentes",
    "hub-config": "Configurações",
    fase1: "Fase 1 · Essência",
    "fase1-jogo": "Mesa da Essência",
    "fase1-dossie": "Dossiê vivo",
    fase2: "Fase 2 · Império",
    "fase2-oferta": "Construtor de oferta",
    "fase2-ativos": "Diagnóstico de ativos",
    fase3: "Fase 3 · AF",
    "fase3-preco": "Preço mínimo",
    fase4: "Fase 4 · Expansão",
    "fase4-divulga": "Divulgação",
    "fase4-depende": "O que depende de mim",
    fase5: "Fase 5 · Legado",
    "fase5-livro": "Livro do método",
    "legado-planos": "Planos do Legado",
    "legado-contrato": "Contrato",
    "legado-regras": "Regras",
    "legado-dossie": "Dossiê",
    "legado-oquee": "O que é a mentoria",
    "legado-direcao": "Direcionamento",
    "legado-pitch": "Pitch",
    "legado-tcc": "TCC",
    "legado-slides": "Lâminas",
    "audios-pnl": "Áudios PNL",
    "conteudos-al": "Conteúdos AL",
    corpo: "CORPO · Vitalidade e Longevidade",
    "corpo-gestao": "CORPO · Documento mestre"
  };
  const top = document.getElementById("topTitle");
  if (top) {
    top.textContent =
      titles[view] ||
      (view.startsWith("corpo:") ? (view.split(":").length > 2 ? "CORPO · Espaço interno" : "CORPO · Ambiente") : view.startsWith("module:") ? "Módulo" : view.startsWith("comp:") ? "Complementar" : "AF");
  }

  const root = document.getElementById("content");
  if (!root) return;

  const required = requiredPhase(view);
  if (!isMentorSession() && required && session.phases?.[required] !== true) {
    const phaseNumber = required.slice(-2);
    const phaseName = ({ phase02: "Império Digital", phase03: "Alinhamento Financeiro", phase04: "Expansão", phase05: "Legado" })[required] || "Essência";
    root.innerHTML = `<div class="view active"><section style="max-width:720px;margin:34px auto;padding:26px;border:1px solid var(--line);border-radius:18px;background:var(--card,rgba(255,255,255,.04))"><p class="hero-line">ACESSO POR EVOLUÇÃO</p><h2 class="hero-title">Fase ${phaseNumber} · ${esc(phaseName)}</h2><p class="hero-sub">Esta etapa ainda não foi liberada para seu perfil. A Fase 1 permanece disponível. Seu mentor libera as próximas fases conforme sua evolução no processo.</p><button class="tool-btn" type="button" data-nav="dashboard">Voltar à visão geral</button></section></div>`;
    return;
  }

  const dock = document.getElementById("callDock");
  if (dock && dock.parentElement !== document.body) document.body.appendChild(dock);

  let html = "";
  try {
    if (view.startsWith("module:")) {
      const id = view.split(":")[1];
      html = renderers.moduleDetail ? renderers.moduleDetail(id) : "";
    } else if (view.startsWith("corpo:")) {
      const parts = view.split(":");
      const id = parts[1];
      html = parts[2] && renderers.corpoSpace
        ? renderers.corpoSpace(id, parts.slice(2).join(":"))
        : (renderers.corpoArea ? renderers.corpoArea(id) : "");
    } else if (view.startsWith("comp:")) {
      const id = view.split(":")[1];
      html = renderers.compApp ? renderers.compApp(id) : "";
    } else if (renderers[view]) {
      html = renderers[view]();
    } else {
      html = `<div class="view active"><p class="empty">View não encontrada: ${esc(view)}</p></div>`;
    }

    if (html && typeof html.then === "function") {
      root.innerHTML = `<div class="view active"><p class="empty">Carregando…</p></div>`;
      html = await html;
      if (currentView !== view) return;
    }
  } catch (error) {
    console.error("[AF navigation] Falha ao renderizar a view " + view + ":", error);
    const detail = esc(error?.message || error?.name || "Erro desconhecido");
    html = `<div class="view active" role="alert">
      <section style="max-width:760px;margin:28px auto;padding:22px;border:1px solid rgba(190,120,90,.45);border-radius:16px;background:rgba(190,120,90,.08)">
        <p class="hero-line">DIAGNÓSTICO DE RENDERIZAÇÃO</p>
        <h2 class="hero-title">Esta área encontrou um erro ao abrir</h2>
        <p class="hero-sub">A navegação e as outras áreas continuam disponíveis. O erro foi isolado para evitar que o conteúdo desapareça.</p>
        <p style="padding:12px;border-radius:9px;background:rgba(0,0,0,.18);overflow-wrap:anywhere"><strong>Área:</strong> ${esc(view)}<br><strong>Detalhe:</strong> ${detail}</p>
        <button class="tool-btn" type="button" data-nav="dashboard">Voltar ao painel</button>
      </section>
    </div>`;
  }

  if (typeof html !== "string" || !html.trim()) {
    console.error("[AF navigation] A view não retornou conteúdo:", view, html);
    html = `<div class="view active" role="alert"><section style="max-width:760px;margin:28px auto;padding:22px;border:1px solid rgba(190,120,90,.45);border-radius:16px"><h2 class="hero-title">Conteúdo indisponível</h2><p class="hero-sub">A área "${esc(view)}" foi localizada, mas não retornou conteúdo para exibição.</p><button class="tool-btn" type="button" data-nav="dashboard">Voltar ao painel</button></section></div>`;
  }

  if (fase3Aberta(view)) {
    html = html.replace('<div class="view active">', '<div class="view active"><div class="back-link" data-nav="fase3">← Fase 3</div>');
  }

  root.innerHTML = html;

  root.onclick = (e) => {
    if (handleCoverClick(e)) return;
    if (handleMaterialClick(e)) return;
    const addp = e.target.closest("#btnAddProd");
    if (addp && renderers.pickProduct) {
      e.preventDefault();
      renderers.pickProduct();
      return;
    }
    const row = e.target.closest("[data-nav]");
    if (row && row.dataset.nav) {
      e.preventDefault();
      navigate(row.dataset.nav);
      return;
    }
    const locked = e.target.closest("[data-locked]");
    if (locked && renderers.showLocked) {
      renderers.showLocked();
      return;
    }
    const tool = e.target.closest("[data-tool]");
    if (tool && renderers.openTool) renderers.openTool(tool.dataset.tool);
  };

  setActiveNav(view);
  if (afterNavigateHook) {
    try {
      afterNavigateHook(view);
    } catch (error) {
      // Uma falha ao conectar controles não deve apagar a página já renderizada.
      console.error("[AF navigation] Falha ao conectar controles da view " + view + ":", error);
    }
  }
  try {
    paintHubContext();
  } catch (error) {
    console.error("[AF navigation] Falha ao mostrar o contexto:", error);
  }
}

export function openSide() {
  document.getElementById("sidebar")?.classList.add("open");
  document.getElementById("sideBackdrop")?.classList.add("open");
}

export function closeSide() {
  document.getElementById("sidebar")?.classList.remove("open");
  document.getElementById("sideBackdrop")?.classList.remove("open");
}

export function setLang(lang) {
  session.lang = lang;
  Store.setLang(lang);
  buildNav();
  navigate(currentView);
}

export function unlockedCount() {
  return MODULES.filter((m) => session.modules[m.id]).length;
}

export function nextModule() {
  return MODULES.find((m) => !session.modules[m.id]) || null;
}

export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

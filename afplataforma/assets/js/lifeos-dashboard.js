/**
 * LifeOS — painel central da pessoa, do negócio e do processo de mentoria.
 * Esta camada organiza acessos existentes; não duplica nem remove ferramentas.
 */
import { session, isMentorSession } from "./auth.js";
import { esc, unlockedCount, nextModule } from "./navigation.js";
import { MODULES } from "../../data/modules.js";
import { Store } from "./storage.js";
import { getAfTool, saveAfTool } from "../../firebase/firestore.js";

const PLAN_TOOL_ID = "lifeos-weekly-plan";

function emptyWeeklyPlan() {
  return { focus: "", tasks: [] };
}

function cleanWeeklyPlan(raw) {
  const plan = raw && typeof raw === "object" ? raw : {};
  const sourceTasks = Array.isArray(plan.tasks) ? plan.tasks : [];
  const tasks = sourceTasks.slice(0, 100).map((task) => {
    const item = task && typeof task === "object" ? task : {};
    const due = String(item.due || "");
    return {
      id: String(item.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8))),
      text: String(item.text || "").slice(0, 160),
      due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : "",
      done: item.done === true
    };
  });
  return { focus: String(plan.focus || "").slice(0, 180), tasks };
}

function storedWeeklyPlan() {
  try {
    return cleanWeeklyPlan(Store.get("lifeos_weekly_plan_" + (session.uid || "anon"), emptyWeeklyPlan()));
  } catch {
    return emptyWeeklyPlan();
  }
}

function taskRow(task, i) {
  return `<article class="lifeos-plan-task${task.done ? " is-done" : ""}" data-task-row="${esc(task.id)}">
    <label class="lifeos-plan-done" title="Marcar como concluída">
      <input data-plan-done="${esc(task.id)}" type="checkbox" ${task.done ? "checked" : ""}>
    </label>
    <div class="lifeos-plan-task-main">
      <label class="sr-only" for="lifeosTask${esc(task.id)}">Descrição da tarefa ${i + 1}</label>
      <input id="lifeosTask${esc(task.id)}" data-plan-task="${esc(task.id)}" maxlength="160" value="${esc(task.text)}" placeholder="O que precisa ser feito?">
      <div class="lifeos-plan-task-meta">
        <label for="lifeosDue${esc(task.id)}">Prazo</label>
        <input id="lifeosDue${esc(task.id)}" data-plan-due="${esc(task.id)}" type="date" value="${esc(task.due)}">
      </div>
    </div>
    <button class="lifeos-task-remove" type="button" data-task-remove="${esc(task.id)}" aria-label="Remover tarefa">×</button>
  </article>`;
}

function renderWeeklyPlan(plan) {
  return `<details class="lifeos-disclosure lifeos-plan-disclosure">
    <summary class="lifeos-disclosure-trigger"><span>Organização e execução</span><span class="lifeos-disclosure-hint">Abrir painel <span aria-hidden="true">＋</span></span></summary>
    <section class="lifeos-plan" id="lifeosPlan" aria-label="Lista de tarefas">
    <div class="lifeos-plan-head">
      <div>
        <p class="eyebrow">Organização e execução</p>
        <h3>Minhas tarefas</h3>
        <p>Adicione tarefas, defina prazos e marque o que já concluiu.</p>
      </div>
      <span class="lifeos-plan-count" id="lifeosPlanCount">0/0 concluídas</span>
    </div>
    <div class="lifeos-plan-focus">
      <label for="lifeosPlanFocus">Prioridade principal</label>
      <input id="lifeosPlanFocus" maxlength="180" value="${esc(plan.focus)}" placeholder="Qual é a prioridade mais importante agora?">
    </div>
    <div class="lifeos-plan-add">
      <input id="lifeosNewTask" maxlength="160" placeholder="Digite uma tarefa e pressione Enter">
      <button class="tool-btn primary" type="button" id="lifeosPlanAdd">+ Adicionar</button>
    </div>
    <div class="lifeos-plan-tasks" id="lifeosPlanTasks">
      ${plan.tasks.map((task, i) => taskRow(task, i)).join("") || '<p class="lifeos-plan-empty">Sua lista está vazia. Adicione a primeira tarefa acima.</p>'}
    </div>
    <div class="lifeos-plan-footer">
      <p id="lifeosPlanStatus" role="status" aria-live="polite">Suas tarefas ficam salvas nesta conta quando a sincronização está disponível.</p>
      <button class="tool-btn primary" type="button" id="lifeosPlanSave">Salvar tarefas</button>
    </div>
    </section>
  </details>`;
}

function paintWeeklyPlan(root, plan) {
  const focus = root.querySelector("#lifeosPlanFocus");
  if (focus) focus.value = plan.focus;
  const list = root.querySelector("#lifeosPlanTasks");
  if (list) list.innerHTML = plan.tasks.map((task, i) => taskRow(task, i)).join("") || '<p class="lifeos-plan-empty">Sua lista está vazia. Adicione a primeira tarefa acima.</p>';
  updateWeeklyPlanCount(root);
}

function collectWeeklyPlan(root) {
  const tasks = [...root.querySelectorAll("[data-plan-task]")].map((field) => {
    const id = field.dataset.planTask;
    return {
      id,
      text: field.value || "",
      due: root.querySelector('[data-plan-due="' + id + '"]')?.value || "",
      done: root.querySelector('[data-plan-done="' + id + '"]')?.checked === true
    };
  });
  return cleanWeeklyPlan({ focus: root.querySelector("#lifeosPlanFocus")?.value || "", tasks });
}

function updateWeeklyPlanCount(root) {
  const count = root.querySelector("#lifeosPlanCount");
  if (!count) return;
  const plan = collectWeeklyPlan(root);
  const filled = plan.tasks.filter((task) => task.text.trim()).length;
  const done = plan.tasks.filter((task) => task.text.trim() && task.done).length;
  count.textContent = done + "/" + filled + " concluídas";
  root.querySelectorAll("[data-task-row]").forEach((row) => {
    const checkbox = row.querySelector("[data-plan-done]");
    row.classList.toggle("is-done", checkbox?.checked === true);
  });
}

export function bindLifeOsDashboard() {
  const root = document.getElementById("content");
  const section = root?.querySelector("#lifeosPlan");
  if (!root || !section || section.dataset.bound === "1") return;
  section.dataset.bound = "1";
  const status = section.querySelector("#lifeosPlanStatus");
  const button = section.querySelector("#lifeosPlanSave");
  const addButton = section.querySelector("#lifeosPlanAdd");
  const newTask = section.querySelector("#lifeosNewTask");

  const persistLocal = (data) => {
    try { Store.set("lifeos_weekly_plan_" + (session.uid || "anon"), data); } catch {}
  };
  const addTask = () => {
    const text = String(newTask?.value || "").trim();
    if (!text) { newTask?.focus(); return; }
    const plan = collectWeeklyPlan(section);
    if (plan.tasks.length >= 100) {
      if (status) status.textContent = "Você chegou ao limite de 100 tarefas nesta lista.";
      return;
    }
    plan.tasks.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), text: text.slice(0, 160), due: "", done: false });
    paintWeeklyPlan(section, plan);
    if (newTask) { newTask.value = ""; newTask.focus(); }
    persistLocal(collectWeeklyPlan(section));
  };
  addButton?.addEventListener("click", addTask);
  newTask?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); addTask(); }
  });
  section.addEventListener("click", (event) => {
    const remove = event.target.closest("[data-task-remove]");
    if (!remove) return;
    remove.closest("[data-task-row]")?.remove();
    if (!section.querySelector("[data-task-row]")) {
      section.querySelector("#lifeosPlanTasks").innerHTML = '<p class="lifeos-plan-empty">Sua lista está vazia. Adicione a primeira tarefa acima.</p>';
    }
    persistLocal(collectWeeklyPlan(section));
    updateWeeklyPlanCount(section);
  });
  section.addEventListener("input", () => updateWeeklyPlanCount(section));
  section.addEventListener("change", () => {
    updateWeeklyPlanCount(section);
    persistLocal(collectWeeklyPlan(section));
  });

  button?.addEventListener("click", async () => {
    const current = collectWeeklyPlan(section);
    persistLocal(current);
    button.disabled = true;
    button.textContent = "Salvando...";
    if (status) status.textContent = "Salvando suas tarefas...";
    try {
      if (session.mode === "firebase" && session.uid) {
        await saveAfTool(session.uid, PLAN_TOOL_ID, current);
        if (status) status.textContent = "Tarefas salvas na sua conta e sincronizadas entre dispositivos.";
      } else {
        if (status) status.textContent = "Tarefas salvas neste navegador. Entre com sua conta para sincronizar entre dispositivos.";
      }
      if (status) status.dataset.state = "saved";
    } catch (error) {
      console.warn("[LifeOS] Não foi possível sincronizar as tarefas:", error?.code || error?.message || error);
      if (status) status.textContent = "Rascunho guardado neste navegador, mas a sincronização não concluiu. Tente novamente.";
      if (status) status.dataset.state = "local";
    } finally {
      button.disabled = false;
      button.textContent = "Salvar tarefas";
    }
  });

  if (session.mode === "firebase" && session.uid) {
    if (status) status.textContent = "Carregando suas tarefas...";
    getAfTool(session.uid, PLAN_TOOL_ID).then((remote) => {
      if (!root.contains(section) || !remote) {
        if (root.contains(section) && status) status.textContent = "Nenhuma tarefa sincronizada ainda. Adicione sua primeira tarefa.";
        return;
      }
      const loaded = cleanWeeklyPlan(remote);
      paintWeeklyPlan(section, loaded);
      persistLocal(loaded);
      if (status) status.textContent = "Tarefas carregadas da sua conta.";
    }).catch((error) => {
      console.warn("[LifeOS] Não foi possível carregar as tarefas:", error?.code || error?.message || error);
      if (root.contains(section) && status) status.textContent = "Não consegui carregar da nuvem agora. Você ainda pode salvar um rascunho local.";
    });
  } else if (status) {
    status.textContent = "Modo local: as tarefas ficam salvas neste navegador, sem sincronização entre dispositivos.";
  }
  updateWeeklyPlanCount(section);
}

export function renderLifeOsDashboard() {
  const nome = String(session.name || "").trim().split(/\s+/)[0];
  const abertos = unlockedCount();
  const primeiroLiberado = MODULES.find((m) => session.modules[m.id]) || null;
  const totalModulos = MODULES.length || 7;
  const acessoPercentual = Math.round((abertos / totalModulos) * 100);
  const fases = [
    ["fase1","phase01","01","Essência","Identidade, história, capacidades e direção.","violet","Capturar essência"],
    ["fase2","phase02","02","Império Digital","Posicionamento, marca, ofertas e ativos digitais.","blue","Construir ativos"],
    ["fase3","phase03","03","Alinhamento Financeiro","Fluxo, indicadores, preço e decisões.","gold","Organizar recursos"],
    ["fase4","phase04","04","Expansão","Marketing, aquisição, vendas e escala.","teal","Planejar expansão"],
    ["fase5","phase05","05","Legado","Cultura, patrimônio e continuidade.","crimson","Consolidar legado"]
  ];
  return `<div class="view active lifeos-home af20-home">
    <style>
      .af20-home{--af20-line:rgba(220,205,235,.14);color:#f5f0fa;max-width:1240px;margin:0 auto;padding-bottom:28px}
      .af20-home .af20-hero{position:relative;overflow:hidden;padding:clamp(22px,4vw,38px);border:1px solid var(--af20-line);border-radius:22px;background:radial-gradient(ellipse at 85% 0%,rgba(169,130,214,.22),transparent 42%),radial-gradient(ellipse at 0% 100%,rgba(214,180,93,.08),transparent 45%),linear-gradient(135deg,#171020,#0e0b15 72%);box-shadow:0 22px 65px #0004}
      .af20-home .af20-kicker,.af20-home .af20-eyebrow{margin:0 0 10px;color:#d6b45d;font:700 10px Inter,sans-serif;letter-spacing:.19em;text-transform:uppercase}
      .af20-home .af20-hero h2{margin:0;color:#fff;font:400 clamp(2rem,5vw,3.3rem)/1.05 'Cormorant Garamond',Georgia,serif}
      .af20-home .af20-intro{max-width:660px;margin:13px 0 0;color:#c9bfd2;font:400 13px/1.8 Inter,sans-serif}
      .af20-home .af20-meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:19px}
      .af20-home .af20-pill{padding:7px 10px;border:1px solid #ffffff24;border-radius:99px;background:#ffffff08;color:#ded5e7;font:600 10px Inter,sans-serif}
      .af20-home .af20-next{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(210px,.7fr);gap:18px;margin:18px 0 28px;padding:22px;border:1px solid rgba(169,130,214,.28);border-radius:18px;background:linear-gradient(120deg,#231930f5,#140f1df5)}
      .af20-home .af20-next h3{margin:0 0 7px;color:#fff;font:500 clamp(1.25rem,2.6vw,1.7rem)/1.2 'Cormorant Garamond',Georgia,serif}
      .af20-home .af20-next p{margin:0;color:#c5bbcf;font:12px/1.7 Inter,sans-serif}
      .af20-home .af20-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:15px}
      .af20-home .af20-primary,.af20-home .af20-secondary{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:41px;padding:0 15px;border-radius:10px;font:700 10px Inter,sans-serif;cursor:pointer}
      .af20-home .af20-primary{border:1px solid #c8a96a;background:linear-gradient(135deg,#a982d6,#725091);color:#fff}
      .af20-home .af20-secondary{border:1px solid #ffffff26;background:#ffffff09;color:#e5dced}
      .af20-home .af20-access{align-self:stretch;padding:16px;border:1px solid #d6b45d30;border-radius:14px;background:#ffffff08}
      .af20-home .af20-access-top{display:flex;justify-content:space-between;gap:10px;color:#d6ccdf;font:11px Inter,sans-serif}
      .af20-home .af20-access-top strong{color:#e5ca86}
      .af20-home .af20-track{height:5px;margin:13px 0 9px;overflow:hidden;border-radius:99px;background:#ffffff1a}
      .af20-home .af20-fill{height:100%;width:var(--access,0%);background:linear-gradient(90deg,#a982d6,#d6b45d)}
      .af20-home .af20-access small{display:block;color:#a99eb4;font:10px/1.55 Inter,sans-serif}
      .af20-home .af20-section-head{margin:30px 0 13px}
      .af20-home .af20-section-head h3{margin:0;color:#f5f0fa;font:500 1.7rem 'Cormorant Garamond',Georgia,serif}
      .af20-home .af20-section-head p{margin:4px 0 0;color:#b7adbf;font:11px/1.5 Inter,sans-serif}
      .af20-home .af20-phase-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
      .af20-home .af20-phase{display:flex;min-width:0;min-height:180px;flex-direction:column;align-items:flex-start;padding:15px;border:1px solid var(--af20-line);border-radius:15px;background:linear-gradient(160deg,#ffffff0c,#ffffff03);text-align:left;cursor:pointer;transition:transform .2s ease,border-color .2s ease}
      .af20-home .af20-phase:hover:not(:disabled){transform:translateY(-3px);border-color:var(--phase-accent)}\n      .af20-home .af20-phase:disabled{opacity:.56;cursor:not-allowed}\n      .af20-home .af20-phase-status{margin-top:7px;color:#b7adbf;font:700 8px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase}
      .af20-home .af20-phase[data-phase="violet"]{--phase-accent:#ad88db}.af20-home .af20-phase[data-phase="blue"]{--phase-accent:#65a9e9}.af20-home .af20-phase[data-phase="gold"]{--phase-accent:#d6b45d}.af20-home .af20-phase[data-phase="teal"]{--phase-accent:#54c4b0}.af20-home .af20-phase[data-phase="crimson"]{--phase-accent:#c77c91}
      .af20-home .af20-phase-num{color:var(--phase-accent);font:700 10px Inter,sans-serif;letter-spacing:.15em}
      .af20-home .af20-phase-mark{width:25px;height:25px;margin:14px 0 10px;border:1px solid color-mix(in srgb,var(--phase-accent) 55%,transparent);border-radius:9px;background:color-mix(in srgb,var(--phase-accent) 12%,transparent)}
      .af20-home .af20-phase h4{margin:0;color:#f5f0fa;font:500 1.2rem/1.1 'Cormorant Garamond',Georgia,serif}
      .af20-home .af20-phase p{margin:8px 0 13px;color:#afa5b8;font:10px/1.55 Inter,sans-serif}
      .af20-home .af20-phase-action{margin-top:auto;color:var(--phase-accent);font:700 9px Inter,sans-serif}
      .af20-home .af20-lower{display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,.65fr);gap:12px;margin-top:22px}
      .af20-home .af20-lower .lifeos-disclosure,.af20-home .af20-complementary{margin:0;border:1px solid var(--af20-line);border-radius:14px;background:#15101e}
      .af20-home .af20-lower .lifeos-disclosure-trigger{color:#e9e1ef}
      .af20-home .af20-lower .lifeos-disclosure-hint{color:#d6b45d}
      .af20-home .af20-lower .lifeos-plan{background:transparent}
      .af20-home .af20-lower .lifeos-plan input:not([type=checkbox]),.af20-home .af20-lower .lifeos-plan-add input{background:#0e0b15;color:#f5f0fa;border-color:var(--af20-line)}
      .af20-home .af20-lower .lifeos-plan label{color:#d4cbdc}
      .af20-home .af20-lower .lifeos-plan-task{background:#1b1524;border-color:var(--af20-line)}
      .af20-home .af20-lower .lifeos-plan-footer p,.af20-home .af20-lower .lifeos-plan-empty{color:#b7adbf}
      .af20-home .af20-complementary{padding:17px}
      .af20-home .af20-complementary h4{margin:0 0 7px;color:#f5f0fa;font:500 1.4rem 'Cormorant Garamond',Georgia,serif}
      .af20-home .af20-complementary p{margin:0;color:#b7adbf;font:11px/1.65 Inter,sans-serif}
      .af20-home .af20-dimensions{margin:18px 0 0;border:1px solid var(--af20-line);border-radius:14px;background:#15101e}
      .af20-home .af20-dimensions .lifeos-disclosure-trigger{color:#e9e1ef}
      .af20-home .af20-dimensions .lifeos-grid{padding:0 16px 16px}
      .af20-home button:focus-visible{outline:2px solid #d6b45d;outline-offset:3px}
      @media(max-width:1050px){.af20-home .af20-phase-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @media(max-width:680px){.af20-home .af20-next{grid-template-columns:1fr;padding:17px}.af20-home .af20-phase-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.af20-home .af20-phase{min-height:170px;padding:13px}.af20-home .af20-lower{grid-template-columns:1fr}}
      @media(max-width:390px){.af20-home .af20-phase-grid{grid-template-columns:1fr}.af20-home .af20-phase{min-height:140px}}
      @media(prefers-reduced-motion:reduce){.af20-home *{transition:none!important}}
    </style>
    <section class="af20-hero" aria-labelledby="af20Title">
      <p class="af20-kicker">AKASHA HUB · ARQUITETURA DE LEGADO</p>
      <h2 id="af20Title">Minha Jornada${nome ? ", " + esc(nome) : ""}</h2>
      <p class="af20-intro">Um processo executivo para transformar essência em direção, direção em ativos e ativos em continuidade. Aqui você acompanha seu trabalho e encontra o próximo movimento.</p>
      <div class="af20-meta"><span class="af20-pill">Processo Executivo</span><span class="af20-pill">5 fases integradas</span><span class="af20-pill">Ambiente de construção</span></div>
    </section>
    <section class="af20-next" aria-label="Próximo movimento">
      <div><p class="af20-eyebrow">Seu próximo movimento</p>
        <h3>${primeiroLiberado ? "Comece por " + esc(primeiroLiberado.title) : "Defina seu ponto de partida"}</h3>
        <p>${primeiroLiberado ? "Este módulo está liberado para sua conta. A liberação indica acesso, não conclusão." : "Sua conta ainda não tem módulos liberados. Combine com seu mentor o ponto de partida e as próximas liberações."}</p>
        <div class="af20-actions">
          <button class="af20-primary" type="button" data-nav="${primeiroLiberado ? "module:" + primeiroLiberado.id : "call"}">${primeiroLiberado ? "Continuar jornada →" : "Alinhar ponto de partida →"}</button>
          <button class="af20-secondary" type="button" data-nav="call">Preparar encontro</button>
        </div>
      </div>
      <div class="af20-access"><div class="af20-access-top"><span>Módulos com acesso liberado</span><strong>${abertos}/${totalModulos}</strong></div>
        <div class="af20-track" role="progressbar" aria-label="Percentual de módulos com acesso liberado" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${acessoPercentual}"><div class="af20-fill" style="--access:${acessoPercentual}%"></div></div>
        <small>Indicador de permissões de acesso. Não representa conclusão de atividades ou progresso total da jornada.</small>
      </div>
    </section>
    <div class="af20-section-head"><h3>As cinco fases</h3><p>Cada etapa transforma uma dimensão do seu projeto em construção concreta.</p></div>
    <section class="af20-phase-grid" aria-label="Cinco fases da Arquitetura de Legado">
      ${fases.map(([id,accessKey,num,title,desc,color,action]) => { const open = isMentorSession() || session.phases?.[accessKey] === true; return `<button class="af20-phase" type="button" data-phase="${color}" data-nav="${id}" ${open ? "" : "disabled"} aria-label="${open ? "Abrir" : "Fase aguardando liberação:"} fase ${num}: ${esc(title)}">
        <span class="af20-phase-num">${num} / FASE</span><span class="af20-phase-mark" aria-hidden="true"></span><h4>${esc(title)}</h4><p>${esc(desc)}</p><span class="af20-phase-status">${open ? "Acesso liberado" : "Aguardando liberação"}</span><span class="af20-phase-action">${open ? esc(action) + " ↗" : "Seu mentor libera esta etapa"}</span>
      </button>`; }).join("")}
    </section>
    <section class="af20-lower" aria-label="Organização e ferramentas complementares">
      ${renderWeeklyPlan(storedWeeklyPlan())}
      <article class="af20-complementary"><p class="af20-eyebrow">Apoio transversal</p><h4>Ferramentas complementares</h4>
        <p>Recursos de organização pessoal e execução que apoiam a jornada sem competir com as cinco fases principais.</p>
        <div class="af20-actions"><button class="af20-secondary" type="button" data-nav="complementar">Abrir biblioteca ↗</button><button class="af20-secondary" type="button" data-nav="tools">Todas as ferramentas</button></div>
      </article>
    </section>
    <details class="lifeos-disclosure af20-dimensions">
      <summary class="lifeos-disclosure-trigger"><span>As três dimensões do LifeOS</span><span class="lifeos-disclosure-hint">Explorar dimensões <span aria-hidden="true">＋</span></span></summary>
      <div class="lifeos-grid">
        <article class="lifeos-card"><span class="lifeos-mark">DIMENSÃO 01</span><h3>Corpo</h3><p>Energia, rotina, hábitos, sono e consistência para sustentar o que precisa ser feito.</p><div class="lifeos-actions"><button class="tool-btn" type="button" data-nav="complementar">Explorar ferramentas</button></div></article>
        <article class="lifeos-card"><span class="lifeos-mark">DIMENSÃO 02</span><h3>Mente</h3><p>Clareza, foco, aprendizagem, identidade, escolhas e preparação para agir com intenção.</p><div class="lifeos-actions"><button class="tool-btn" type="button" data-nav="fase1">Essência</button><button class="tool-btn" type="button" data-nav="modules">Módulos e materiais</button></div></article>
        <article class="lifeos-card"><span class="lifeos-mark">DIMENSÃO 03</span><h3>Campo</h3><p>Aplicação no mundo real: negócio, dinheiro, posicionamento, relações, entregas e resultados.</p><div class="lifeos-actions"><button class="tool-btn" type="button" data-nav="fase2">Estratégia</button><button class="tool-btn" type="button" data-nav="af-dashboard">Dashboard AF</button><button class="tool-btn" type="button" data-nav="empresas">Empresas</button></div></article>
      </div>
    </details>
  </div>`;
}

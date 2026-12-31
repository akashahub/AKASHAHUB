/** Áreas das cinco fases. Não cria login, não grava dossiê, não copia o roteiro. */
import { session, isMentorSession } from "./auth.js";
import { renderPhaseBriefing } from "./phase-guidance.js?v=rt46";
import { renderPhaseChecklist, bindPhaseChecklist } from "./phase-checklists.js?v=rt46";
import { renderPhasePromptAccess } from "./biblioteca-prompts.js?v=phase-prompts-contrast-20261217-1";

function lista(itens) {
  return `<div class="module-list">${itens.map((texto, i) =>
    `<div class="mod-row"><div class="mod-num">${i + 1}</div><div class="mod-body"><h3>${texto}</h3></div></div>`
  ).join("")}</div>`;
}

function pagina(numero, titulo, sigla, texto, corpo) {
  return `<div class="view active">
    <p class="hero-line">Fase ${numero}${sigla ? " · " + sigla : ""}</p>
    <h2 class="hero-title">${titulo}</h2>
    <p class="hero-sub">${texto}</p>
    ${corpo}
    ${renderPhasePromptAccess(({ "1":"AE", "2":"ID", "3":"AF", "4":"EX", "5":"LG" })[String(numero)] || "")}
    <section class="legacy-vault-phase-entry" style="margin:26px 0;padding:18px;border:1px solid rgba(205,174,94,.45);border-radius:18px;background:linear-gradient(135deg,rgba(31,22,39,.96),rgba(17,14,22,.98));color:#f7f0df">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:space-between">
        <div><p style="margin:0 0 5px;color:#d6bd7a;font-size:10px;letter-spacing:.18em;text-transform:uppercase">LEGACY VAULT · BIBLIOTECA DA FASE ${numero}</p><h3 style="margin:0 0 5px;font:600 22px Georgia,serif">Conteúdos, mídias e materiais de apoio</h3><p style="margin:0;color:#c8bfce;font-size:13px">Acesse a biblioteca desta etapa e abra os materiais hospedados no Google Drive.</p></div>
        <a href="/afplataforma/legacy-vault/?fase=${numero}" class="tool-btn" style="background:#d6bd7a;color:#211a24;border:0;text-decoration:none">Abrir Legacy Vault ↗</a>
      </div>
    </section>
  </div>`;
}

const FASE1 = [
  "Conduzir o processo de perguntas e conversas.",
  "Investigar identidade, história familiar e visão de mundo.",
  "Organizar o Dossiê de Essência.",
  "Identificar capacidades, valores, objetivos e possibilidades.",
  "Definir a direção inicial da marca.",
  "Estabelecer objetivos pessoais e empresariais.",
  "Fazer uma leitura inicial da situação financeira."
];

const FASE2 = [
  "Definir o posicionamento estratégico.",
  "Desenvolver a identidade de linguagem.",
  "Planejar a presença digital.",
  "Organizar a estrutura da marca e a comunicação.",
  "Definir os ativos digitais necessários.",
  "Estruturar a oferta de produtos e serviços.",
  "Organizar a arquitetura comercial do negócio.",
  "Planejar a aquisição e o relacionamento com clientes.",
  "Estruturar soluções B2B.",
  "Desenvolver soluções para empresas.",
  "Organizar as possibilidades de monetização.",
  "Planejar a integração dos ativos digitais ao ecossistema Akasha Hub."
];

const FASE3 = [
  "Sustentar o projeto por meio de decisões financeiras e comerciais.",
  "Organizar o fluxo de caixa.",
  "Acompanhar indicadores financeiros.",
  "Estruturar a precificação.",
  "Definir metas financeiras e comerciais.",
  "Revisar receitas, despesas e custos.",
  "Organizar o planejamento financeiro.",
  "Avaliar a sustentabilidade econômica das ofertas.",
  "Organizar as decisões comerciais da consolidação.",
  "Acompanhar os resultados e revisar a estratégia."
];

const FASE4 = [
  "Identificar o que depende diretamente do fundador.",
  "Organizar os processos operacionais.",
  "Estruturar responsabilidades e funções.",
  "Identificar o que pode ser padronizado.",
  "Documentar processos e procedimentos.",
  "Organizar fluxos de trabalho.",
  "Definir como a operação é acompanhada.",
  "Estruturar a distribuição de responsabilidades.",
  "Melhorar a previsibilidade operacional.",
  "Preparar a operação para crescer com mais organização.",
  "Definir onde o projeto aparece.",
  "Organizar o que se publica nesta semana.",
  "Separar divulgação orgânica e tráfego pago.",
  "Olhar o que foi publicado, não o que foi prometido."
];

const FASE5 = [
  "Estruturar a comunidade.",
  "Organizar a transmissão da metodologia.",
  "Sistematizar os princípios do ecossistema.",
  "Estruturar mecanismos de continuidade.",
  "Organizar o relacionamento de longo prazo.",
  "Criar uma estrutura para preservar e transmitir o que foi desenvolvido.",
  "Organizar a participação contínua no ecossistema.",
  "Planejar a evolução da comunidade.",
  "Estabelecer o acompanhamento da continuidade.",
  "Ligar a comunidade às outras fases.",
  "Escrever o que continua funcionando sem o fundador na sala.",
  "Ler o negócio como quem compra ou como quem vende.",
  "Nomear a comunidade, o movimento e a doutrina."
];

const DOSSIE = [
  "História e contexto",
  "Perguntas e respostas",
  "Narrativas importantes",
  "Padrões identificados",
  "Valores e símbolos",
  "Talentos e capacidades",
  "Ideias e possibilidades",
  "Decisões tomadas",
  "Pendências",
  "Aplicações práticas"
];

export function renderFase1() {
  const nota = isMentorSession()
    ? "O dossiê preenchido fica na gestão do mentor. O contrato também."
    : "Estrutura do dossiê. O preenchimento com o mentor vem depois. Nada aqui é gravado ainda.";
  return pagina(
    "1",
    "Arquitetura de Essência",
    "AE",
    "Identidade, história familiar, visão de mundo e a direção inicial do projeto. Constelação e registro entram como leitura, não como prova. Entrega desta fase: Dossiê de Essência e Direção Estratégica.",
    `${renderPhaseBriefing("fase1")}
    <h3 class="section-h">Trabalho principal da fase</h3>
    ${lista(FASE1)}
    <h3 class="section-h">Apps da Fase 01 — Acesso direto</h3>
    <p class="notes-hint">Cada app é independente, salva no seu UID no Firestore e tem exemplos reais da Akasha Hub + orientação gamificada em cada etapa. Comece pelo Essência OS.</p>
    <p style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">
      <a class="tool-btn" href="/afplataforma/essencia/">Essência OS</a>
      <a class="tool-btn" href="/afplataforma/identity-studio/">Identity Studio</a>
      <a class="tool-btn" href="/afplataforma/marketing-pessoal/">Marketing Pessoal OS</a>
      <a class="tool-btn" href="/afplataforma/branding-pessoal/">Branding Pessoal</a>
      <a class="tool-btn" href="/afplataforma/constelacao-familiar/">Constelação Familiar</a>
      <a class="tool-btn" href="/afplataforma/registros-akashicos/">Registros Akáshicos</a>
      <a class="tool-btn" href="/afplataforma/lideranca/">Liderança</a>
      <a class="tool-btn" href="/afplataforma/comunicacao/">Comunicação</a>
      <a class="tool-btn" href="/afplataforma/authority-leadership-os/">Authority & Leadership OS</a>
    </p>
    <h3 class="section-h">Roteiro de sessões</h3>
    <p class="notes-hint">O roteiro original continua em Sessões. A mesa ao lado segue a ordem do ano: conversa, identidade, dossiê, capacidades, marca, objetivos e a leitura de dinheiro.</p>
    <p style="display:flex;flex-wrap:wrap;gap:8px">
      <a class="tool-btn" href="/sessoes/">Abrir o roteiro em Sessões</a>
      <button class="tool-btn" type="button" data-nav="fase1-jogo">Mesa da Essência</button>
      <button class="tool-btn" type="button" data-nav="fase1-marca">Formulário de Marca / Identidade</button>
    </p>
    <h3 class="section-h">Dossiê de Essência</h3>
    <p class="notes-hint">${nota} O modelo preenchido, com relato, hipótese e decisão, fica só na gestão do mentor.</p>
    ${lista(DOSSIE)}
    <h3 class="section-h">Ferramentas desta fase</h3>
    <p style="display:flex;flex-wrap:wrap;gap:8px">
      <button class="tool-btn" type="button" data-nav="fase1-dossie">Dossiê vivo</button>
      <button class="tool-btn" type="button" data-tool="vision">Visão 1 página</button>
      <button class="tool-btn" type="button" data-tool="ideation">Ideação / Insights</button>
    </p>
    <p class="notes-hint">Visão e ideação continuam também em Ferramentas. Aqui elas servem a essência. O dossiê separa fato, hipótese e decisão.</p>
    ${renderPhaseChecklist("fase1")}`
  );
}

export function renderFase2() {
  const appsFase2 = `
    <h3 class="section-h">Apps da Fase 02 — Acesso direto</h3>
    <p class="notes-hint">Cada app é independente, salva no seu UID no Firestore e tem exemplos reais da Akasha Hub + orientação gamificada em cada etapa. Comece pelo Website Studio.</p>
    <p style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">
      <a class="tool-btn" href="/afplataforma/website-studio/">Website Studio</a>
      <a class="tool-btn" href="/afplataforma/app-builder/">App Builder</a>
      <a class="tool-btn" href="/afplataforma/funil-builder/">Funil Builder</a>
      <a class="tool-btn" href="/afplataforma/crm-inteligente/">CRM Inteligente</a>
      <a class="tool-btn" href="/afplataforma/sdr-os/">SDR OS</a>
      <a class="tool-btn" href="/afplataforma/ia-studio/">IA Studio</a>
      <a class="tool-btn" href="/afplataforma/produtos-digitais/">Produtos Digitais</a>
      <a class="tool-btn" href="/afplataforma/central-de-ativos/">Central de Ativos</a>
    </p>
  `;
  const trabalho = FASE2.map((texto, i) => `
    <div class="mod-row">
      <div class="mod-num">${i + 1}</div>
      <div class="mod-body"><h3>${texto}</h3></div>
    </div>`).join("");
  return pagina(
    "2",
    "Império Digital",
    "ID",
    "Posicionamento, linguagem e os ativos digitais do projeto.",
    `${appsFase2}
    ${renderPhaseBriefing("fase2")}
    <h3 class="section-h">Trabalho principal da fase</h3>
    <div class="module-list">${trabalho}</div>
    ${renderPhaseChecklist("fase2")}`
  );
}

export function renderFase3() {
  const appsFase3 = `
    <section class="af-capital-os-intro" aria-label="Alinhamento Financeiro Capital OS">
      <div class="af-capital-os-art">
        <img src="assets/img/banners/dash.webp" alt="Arte original do painel Alinhamento Financeiro" loading="lazy">
        <div class="af-capital-os-art-label"><span>AF · CAPITAL OS</span><strong>O universo do capital consciente</strong><small>Clareza · Estrutura · Movimento · Continuidade</small></div>
      </div>
      <div class="af-capital-os-copy">
        <span class="af-capital-os-kicker">ARQUITETURA DE LEGADO · FASE 03</span>
        <h3>Organize recursos. Desenvolva capacidade. Construa continuidade.</h3>
        <p>Uma jornada integrada em sete dimensões. Entre em cada módulo para acessar sua trilha original, materiais e ferramentas vinculadas.</p>
      </div>
    </section>
    <section class="af-capital-os-start" aria-labelledby="af-capital-os-start-title">
      <div class="af-capital-os-start-copy">
        <span class="af-capital-os-priority">PRIORIDADE PRINCIPAL · USE SEMPRE</span>
        <h3 id="af-capital-os-start-title">Comece pelo Cash-Flow</h3>
        <p>Antes de planejar crescimento, tenha clareza sobre o dinheiro real: o que entra, o que sai, o que está previsto e o que precisa de atenção.</p>
        <div class="af-capital-os-start-actions">
          <button class="af-capital-os-primary-action" type="button" data-tool="cashflow">Abrir meu Cash-Flow <span aria-hidden="true">↗</span></button>
          <span class="af-capital-os-action-note">Sua ferramenta central de acompanhamento financeiro.</span>
        </div>
      </div>
      <div class="af-capital-os-cash-image"><img src="assets/img/tools/cashflow.webp" alt="Imagem original da ferramenta Cash-Flow" loading="lazy"></div>
      <div class="af-capital-os-routine" aria-label="Como usar o Cash-Flow">
        <div><span>01</span><strong>Registre</strong><p>Cadastre entradas, saídas, valores e datas.</p></div>
        <div><span>02</span><strong>Analise</strong><p>Confira saldo, despesas, compromissos e recorrências.</p></div>
        <div><span>03</span><strong>Ajuste</strong><p>Decida o que manter, reduzir, cancelar ou acompanhar.</p></div>
      </div>
    </section>
    <section class="af-capital-os-guidance" aria-label="Orientação para começar">
      <div><span class="af-capital-os-kicker">SEU FLUXO DE TRABALHO</span><h3>O que fazer agora?</h3><p>Siga esta ordem para transformar os registros em decisões e evolução.</p></div>
      <ol>
        <li><b>Faça o diagnóstico financeiro</b><span>Atualize seu Cash-Flow e identifique a situação atual.</span></li>
        <li><b>Resolva os pontos prioritários</b><span>Organize compromissos, dívidas, despesas e previsibilidade.</span></li>
        <li><b>Desenvolva as sete dimensões</b><span>Avance pelos módulos e aplique as ferramentas de cada etapa.</span></li>
        <li><b>Revise e acompanhe</b><span>Use metas, indicadores e planejamento para manter a evolução.</span></li>
      </ol>
    </section>
    <section class="af-capital-os-map" aria-label="Mapa dos sete módulos do Alinhamento Financeiro">
      <div class="af-capital-os-stage">
        <div class="af-capital-os-stage-head"><span>01 · BASE</span><h3>Estabilizar</h3><p>Segurança e clareza sobre os recursos.</p></div>
        <div class="af-capital-os-module-grid af-capital-os-module-grid-one">
          <div class="af-capital-os-module" data-nav="module:module01" role="button" tabindex="0">
            <img src="assets/img/capas/ali-01.jpg" alt="Capa original do módulo 1" loading="lazy">
            <div><span>DIMENSÃO 01</span><h4>Fundação de Capital de Segurança</h4><p>Reserva, cash-flow e proteção financeira.</p><b>Entrar no módulo ↗</b></div>
          </div>
        </div>
      </div>
      <div class="af-capital-os-stage">
        <div class="af-capital-os-stage-head"><span>02 · DESENVOLVIMENTO</span><h3>Desenvolver</h3><p>Capacidade criativa, execução, relações e expressão de valor.</p></div>
        <div class="af-capital-os-module-grid">
          <div class="af-capital-os-module" data-nav="module:module02" role="button" tabindex="0"><img src="assets/img/capas/ali-02.jpg" alt="Capa original do módulo 2" loading="lazy"><div><span>DIMENSÃO 02</span><h4>Capital Criativo e Inovação Lucrativa</h4><p>Ideação, validação e criação de valor.</p><b>Entrar no módulo ↗</b></div></div>
          <div class="af-capital-os-module" data-nav="module:module03" role="button" tabindex="0"><img src="assets/img/capas/ali-03.jpg" alt="Capa original do módulo 3" loading="lazy"><div><span>DIMENSÃO 03</span><h4>Motor de Execução e Determinação</h4><p>Prioridades, accountability e execução.</p><b>Entrar no módulo ↗</b></div></div>
          <div class="af-capital-os-module" data-nav="module:module04" role="button" tabindex="0"><img src="assets/img/capas/ali-04.jpg" alt="Capa original do módulo 4" loading="lazy"><div><span>DIMENSÃO 04</span><h4>Capital Relacional e Reciprocidade</h4><p>Rede, conexões e entrega de valor.</p><b>Entrar no módulo ↗</b></div></div>
          <div class="af-capital-os-module" data-nav="module:module05" role="button" tabindex="0"><img src="assets/img/capas/ali-05.jpg" alt="Capa original do módulo 5" loading="lazy"><div><span>DIMENSÃO 05</span><h4>Comunicação, Negociação e Expressão de Valor</h4><p>Pitch, negociação e comunicação.</p><b>Entrar no módulo ↗</b></div></div>
        </div>
      </div>
      <div class="af-capital-os-stage">
        <div class="af-capital-os-stage-head"><span>03 · CONTINUIDADE</span><h3>Consolidar</h3><p>Visão de longo prazo, governança e legado.</p></div>
        <div class="af-capital-os-module-grid">
          <div class="af-capital-os-module" data-nav="module:module06" role="button" tabindex="0"><img src="assets/img/capas/ali-06.jpg" alt="Capa original do módulo 6" loading="lazy"><div><span>DIMENSÃO 06</span><h4>Visão Estratégica e Planejamento de Longo Prazo</h4><p>Visão, cenários e planejamento.</p><b>Entrar no módulo ↗</b></div></div>
          <div class="af-capital-os-module" data-nav="module:module07" role="button" tabindex="0"><img src="assets/img/capas/ali-07.jpg" alt="Capa original do módulo 7" loading="lazy"><div><span>DIMENSÃO 07</span><h4>Governança de Consciência e Opulência Sistêmica</h4><p>Governança, valores e legado.</p><b>Entrar no módulo ↗</b></div></div>
        </div>
      </div>
    </section>
    <p class="notes-hint af-capital-os-preservation">O núcleo original permanece intacto: sete módulos, 21 materiais e ferramentas vinculadas. Os roteiros completos de condução ficam privados no teleprompter do mentor; os materiais do mentorando permanecem separados.</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 24px">
      <button class="tool-btn" type="button" data-nav="modules">Abrir trilha e materiais</button>
      <button class="tool-btn" type="button" data-nav="call">Abrir call / encontro</button>
    </div>

    <h3 class="section-h">Ferramentas de apoio</h3>
    <p class="notes-hint">Depois de atualizar o Cash-Flow, use estas ferramentas conforme a necessidade do seu momento. Elas continuam disponíveis e mantêm seus próprios dados e funcionalidades.</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 24px">
      <button class="tool-btn" type="button" data-tool="cashflow">Cash-Flow</button>
      <button class="tool-btn" type="button" data-tool="ideation">Ideias / Ideation</button>
      <button class="tool-btn" type="button" data-tool="execution">Execução semanal</button>
      <button class="tool-btn" type="button" data-tool="network">Mapa de Rede</button>
      <button class="tool-btn" type="button" data-tool="pitch">Pitch</button>
      <button class="tool-btn" type="button" data-tool="fono">Comunicação / Fono</button>
      <button class="tool-btn" type="button" data-tool="vision">Visão 1 página</button>
      <button class="tool-btn" type="button" data-tool="legacy">Declaração de Legado</button>
      <button class="tool-btn" type="button" data-nav="quitei">QuiteI</button>
      <button class="tool-btn" type="button" data-nav="tools">Todas as ferramentas</button>
    </div>

    <h3 class="section-h">Aplicativos de gestão e aprofundamento</h3>
    <p class="notes-hint">Acesse estas áreas quando precisar aprofundar a análise, organizar uma frente específica ou acompanhar resultados.</p>
    <p class="notes-hint">Um único ambiente para organizar rendas, recebimentos, gastos fixos, compromissos, calendário e fluxo de caixa. Os registros existentes são preservados e consolidados sem duplicação.</p>
    <p style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">
      <a class="tool-btn" href="/afplataforma/central-financeira/">Abrir Central Financeira</a>
      <a class="tool-btn" href="/afplataforma/precificacao/">Precificação</a>
      <a class="tool-btn" href="/afplataforma/indicadores-financeiros/">Indicadores Financeiros</a>
      <a class="tool-btn" href="/afplataforma/metas-financeiras/">Metas Financeiras</a>
      <a class="tool-btn" href="/afplataforma/planejamento-financeiro/">Planejamento Financeiro</a>
      <a class="tool-btn" href="/afplataforma/sustentabilidade-ofertas/">Sustentabilidade das Ofertas</a>
      <a class="tool-btn" href="/afplataforma/decisoes-comerciais/">Decisões Comerciais</a>
      <a class="tool-btn" href="/afplataforma/acompanhamento-resultados/">Acompanhamento de Resultados</a>
    </p>

    <h3 class="section-h">Ambiente complementar original</h3>
    <p class="notes-hint">Corpo, rotina, hábitos, saúde, materiais e ferramentas complementares continuam em sua área própria, sem serem confundidos com os sete módulos.</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 24px">
      <button class="tool-btn" type="button" data-nav="complementar">Abrir Complementar</button>
      <button class="tool-btn" type="button" data-nav="quitei">QuiteI · gestão de dívidas</button>
      <button class="tool-btn" type="button" data-nav="call">Call com teleprompter do mentor</button>
    </div>
  `;
  return pagina(
    "3",
    "Alinhamento Financeiro",
    "AF",
    "Organização, capital, execução e sustentabilidade financeira. A plataforma original permanece integrada nesta fase.",
    `${appsFase3}
    ${renderPhaseBriefing("fase3")}
    <h3 class="section-h">Trabalho principal da fase</h3>
    ${lista(FASE3)}
    ${renderPhaseChecklist("fase3")}`
  );
}

export function renderFase4() {
  const appsFase4 = `
    <h3 class="section-h">Apps da Fase 04 — Acesso direto</h3>
    <p class="notes-hint">Cada app é independente, salva no seu UID no Firestore e tem modal de descoberta com opções clicáveis. Comece por Dependências do Fundador.</p>
    <p style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">
      <a class="tool-btn" href="/afplataforma/dependencias-fundador/">Dependências do Fundador</a>
      <a class="tool-btn" href="/afplataforma/processos-operacionais/">Processos Operacionais</a>
      <a class="tool-btn" href="/afplataforma/responsabilidades/">Responsabilidades e Funções</a>
      <a class="tool-btn" href="/afplataforma/padronizacao/">Padronização</a>
      <a class="tool-btn" href="/afplataforma/documentacao/">Documentação</a>
      <a class="tool-btn" href="/afplataforma/fluxos-trabalho/">Fluxos de Trabalho</a>
      <a class="tool-btn" href="/afplataforma/acompanhamento-operacao/">Acompanhamento da Operação</a>
      <a class="tool-btn" href="/afplataforma/divulgacao/">Divulgação e Presença</a>
    </p>
  `;
  return pagina(
    "4",
    "Expansão",
    "EX",
    "Escala e oportunidades.",
    `${appsFase4}
    ${renderPhaseBriefing("fase4")}
    <h3 class="section-h">Trabalho principal da fase</h3>
    ${lista(FASE4)}
    ${renderPhaseChecklist("fase4")}`
  );
}

export function renderFase5() {
  const appsFase5 = `
    <h3 class="section-h">Apps da Fase 05 — Acesso direto</h3>
    <p class="notes-hint">Cada app é independente, salva no seu UID no Firestore e tem modal de descoberta com opções clicáveis. Comece pela Comunidade.</p>
    <p style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">
      <a class="tool-btn" href="/afplataforma/comunidade/">Comunidade</a>
      <a class="tool-btn" href="/afplataforma/transmissao-metodologia/">Transmissão da Metodologia</a>
      <a class="tool-btn" href="/afplataforma/principios-ecossistema/">Princípios do Ecossistema</a>
      <a class="tool-btn" href="/afplataforma/continuidade/">Continuidade</a>
      <a class="tool-btn" href="/afplataforma/relacionamento-longo-prazo/">Relacionamento de Longo Prazo</a>
      <a class="tool-btn" href="/afplataforma/preservacao/">Preservação e Transmissão</a>
      <a class="tool-btn" href="/afplataforma/evolucao-comunidade/">Evolução da Comunidade</a>
      <a class="tool-btn" href="/afplataforma/legado-sem-fundador/">Legado sem o Fundador</a>
    </p>
  `;
  return pagina(
    "5",
    "Legado",
    "LG",
    "Patrimônio e continuidade.",
    `${appsFase5}
    ${renderPhaseBriefing("fase5")}
    <h3 class="section-h">Trabalho principal da fase</h3>
    ${lista(FASE5)}
    ${renderPhaseChecklist("fase5")}`
  );
}

// Ferramentas internas restauradas com conteúdo funcional (aditivo)
export function renderFase1Jogo() {
  return pagina("1", "Mesa da Essência", "", "Conversa guiada para mapear identidade e direção.", `
    <p>Use esta mesa para registrar as conversas e insights da fase de essência.</p>
    <p class="notes-hint">Os dados desta ferramenta ficam locais por enquanto. Os apps independentes (Essência OS etc.) salvam no Firestore.</p>
  `);
}
export function bindFase1Jogo() {}

export function renderFase1Marca() {
  return pagina("1", "Formulário de Marca / Identidade", "", "Defina os elementos centrais da sua marca pessoal.", `
    <p>Preencha os campos abaixo como referência. Para versão completa com salvamento, use o app <a href="/afplataforma/branding-pessoal/">Branding Pessoal</a>.</p>
  `);
}
export function bindFase1Marca() {}

export function renderFase1Dossie() {
  return pagina("1", "Dossiê vivo", "", "Síntese viva do que foi mapeado.", `
    <p>Este é o dossiê consolidado da fase. Para a versão completa com exemplos e orientações, use o <a href="/afplataforma/essencia/">Essência OS</a>.</p>
  `);
}
export function bindFase1Dossie() {}

export function renderFase2Oferta() {
  return pagina("2", "Construtor de oferta", "", "Estruture sua oferta com clareza.", `<p>Use o app <a href="/afplataforma/produtos-digitais/">Produtos Digitais</a> para a versão completa.</p>`);
}
export function bindFase2Oferta() {}

export function renderFase2Ativos() {
  return pagina("2", "Diagnóstico de ativos", "", "Mapeie seus ativos digitais.", `<p>Use o app <a href="/afplataforma/central-de-ativos/">Central de Ativos</a> para a versão completa.</p>`);
}
export function bindFase2Ativos() {}

export function renderFase3Preco() {
  return pagina("3", "Precificação", "", "Calcule custo, margem e preço mínimo.", `<p>Use o app <a href="/afplataforma/precificacao/">Precificação</a> para a versão completa.</p>`);
}
export function bindFase3Preco() {}

export function renderFase4Sdr() { return pagina("4", "SDR", "", "Prospecção e qualificação.", `<p>Use o app <a href="/afplataforma/sdr-os/">SDR OS</a> para a versão completa.</p>`); }
export function renderFase4Treinamento() { return pagina("4", "Treinamento", "", "Organização de treinamento.", `<p>Em evolução.</p>`); }
export function renderFase4Closers() { return pagina("4", "Closers", "", "Fechamento e conversão.", `<p>Em evolução.</p>`); }
export function renderFase4Depende() { return pagina("4", "O que depende do fundador", "", "Mapeie dependências.", `<p>Use o app <a href="/afplataforma/dependencias-fundador/">Dependências do Fundador</a> para a versão completa.</p>`); }
export function bindFase4Depende() {}
export function renderFase4Divulga() { return pagina("4", "Divulgação", "", "Planejamento de divulgação.", `<p>Use o app <a href="/afplataforma/divulgacao/">Divulgação e Presença</a> para a versão completa.</p>`); }
export function bindFase4Divulga() {}
export function renderFase5Livro() { return pagina("5", "Livro do método", "", "Documentação do método.", `<p>Use o app <a href="/afplataforma/transmissao-metodologia/">Transmissão da Metodologia</a> para a versão completa.</p>`); }
export function bindFase5Livro() {}

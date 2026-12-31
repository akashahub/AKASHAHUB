# AF · Capital OS — Plano de reorganização sem perdas

## Princípio

O AF · Capital OS será a camada de experiência da Fase 3, não um substituto dos aplicativos existentes. A Arquitetura de Legado continua sendo o método-mãe e o Alinhamento Financeiro continua sendo o conteúdo/metodologia da fase.

## Nova entrada proposta

Uma página central de orientação com cinco áreas:

1. **Painel de capital** — visão geral, progresso e próximos passos, sem inventar ou duplicar indicadores.
2. **Sete dimensões** — cartões visuais usando as capas já existentes dos módulos 01–07.
3. **Ferramentas de execução** — atalhos diretos para os apps e ferramentas existentes.
4. **Gestão financeira** — Central Financeira, rendas, fluxo de caixa, precificação, indicadores, metas, planejamento e acompanhamento.
5. **Biblioteca e acompanhamento** — materiais do Legacy Vault, encontros, área complementar e conteúdos liberados.

## Organização dos sete módulos

- Estabilizar: 01 Fundação de Capital de Segurança.
- Desenvolver: 02 Capital Criativo; 03 Motor de Execução; 04 Capital Relacional; 05 Comunicação e Negociação.
- Consolidar: 06 Visão Estratégica; 07 Governança e Legado.

Cada cartão preservará o ID de navegação original (`module:module01` ... `module:module07`) e o vínculo de materiais/ferramentas existente.

## Direção visual

- Base escura em violeta/índigo profundo, dourado e luz suave.
- Aproveitar capas e banners existentes; não substituir por imagens genéricas.
- Usar hierarquia visual clara, menos blocos de links sem contexto e descrições curtas.
- Layout orbital/arquitetônico no desktop, adaptado para lista/cartões verticais no mobile.
- Contraste e estados de foco acessíveis; movimento reduzido respeitado.

## Proteções técnicas

- Não tocar no schema do Firestore, Storage, regras, autenticação ou chaves de persistência.
- Não fundir aplicativos independentes nem copiar seus formulários para o dashboard.
- Não duplicar cálculos, dados ou indicadores.
- Não expor scripts do mentor, dossiês privados ou dados de outras pessoas.
- Manter todas as rotas e IDs atuais; a nova interface apenas encaminha para os destinos existentes.
- Preferir um novo módulo visual/CSS e um renderer isolado, integrados por uma mudança mínima e reversível no shell.

## Sequência de implementação

1. Inspecionar os oito apps financeiros e suas rotas, dependências, persistência e acesso.
2. Confirmar as fontes visuais atuais e mapear cada imagem para a sua função.
3. Criar a nova camada visual e o novo portal em branch separada.
4. Ligar os cartões aos IDs/rotas já existentes, sem refazer a lógica dos apps.
5. Executar validações estáticas e funcionais possíveis; documentar o que depende de teste autenticado.
6. Abrir PR em draft para revisão; não fazer merge/deploy automaticamente.

## Hierarquia de uso e prioridade operacional

A experiência deve responder imediatamente "por onde começo?" e "o que faço agora?".

1. **Cash-Flow — prioridade operacional principal:** primeiro acesso e ação mais evidente. Registrar entradas e saídas, revisar saldo e compromissos, analisar recorrências e decidir ações (manter/reduzir/cancelar). O botão abre a ferramenta original via `data-tool="cashflow"`; não recria nem duplica o fluxo de dados.
2. **Orientação de execução:** apresentar uma sequência curta e autoexplicativa: registrar → analisar → ajustar → desenvolver → revisar.
3. **Sete módulos — jornada de desenvolvimento:** manter a sequência e o conteúdo originais; as ferramentas de cada módulo são usadas no contexto correspondente.
4. **Ferramentas de apoio:** Ideation, Execução Semanal, Mapa de Rede, Pitch, Fono, Visão 1 Página e Declaração de Legado continuam disponíveis, mas com hierarquia visual secundária ao Cash-Flow.
5. **Aplicativos de gestão e aprofundamento:** Central Financeira, Precificação, Indicadores, Metas, Planejamento, Sustentabilidade das Ofertas, Decisões Comerciais, Acompanhamento de Resultados, Central de Rendas e QuiteI ficam acessíveis como áreas de aprofundamento, sem competir com a ação principal.

O Cash-Flow não substitui os sete módulos. Ele é a base recorrente de gestão financeira; os sete módulos desenvolvem as capacidades que sustentam e ampliam essa gestão.

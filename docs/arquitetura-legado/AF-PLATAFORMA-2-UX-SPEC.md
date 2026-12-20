# AF Plataforma 2.0 — UX/UI Experience Specification

**Status:** direção aprovada; especificação inicial para revisão e implementação incremental  
**Direção visual:** Hybrid Premium  
**Escopo:** experiência completa — Home, cinco salas, navegação, ferramentas, encontros e perfil  
**Branch:** `feat/af-plataforma-2-experience-spec`

---

## 1. Visão do produto

A AF Plataforma é o ambiente digital de execução e acompanhamento da Arquitetura de Legado. Não deve se comportar como um catálogo de módulos nem como um dashboard administrativo. Deve funcionar como uma jornada executiva contínua, na qual cada ferramenta ajuda a capturar, organizar, compartilhar, orientar ou materializar trabalho.

**Promessa de experiência:** a pessoa sempre entende onde está, por que aquela etapa importa, o que já foi construído e qual é o próximo movimento possível.

### Princípios inegociáveis

1. Preservar autenticação, autorização, rotas, dados, ferramentas e integrações existentes.
2. Reorganizar primeiro a superfície de navegação; não reconstruir ferramentas sem necessidade demonstrada.
3. Uma ação principal por tela; ações secundárias ficam subordinadas.
4. Não exibir progresso fictício nem declarar concluído o que não foi validado.
5. Não prometer privacidade ou sincronização além do que as regras e o armazenamento realmente garantem.
6. Toda mudança de dados deve ser aditiva, rastreável, testável e reversível.

## 2. Direção visual — Hybrid Premium

A proporção 70/20/10 é uma referência de direção, não uma restrição rígida:

- **70% produto empresarial:** hierarquia, legibilidade, números claros, navegação previsível, formulários objetivos.
- **20% atmosfera cósmica:** profundidade, luz radial, sensação de espaço, silêncio visual e identidade Akasha.
- **10% futurismo:** linhas técnicas, microinterações, estados de sistema, brilho controlado e detalhes holográficos.

### Tokens iniciais

| Token | Valor | Uso |
|---|---|---|
| `--af-bg` | `#09070F` | fundo global |
| `--af-surface` | `#15101E` | superfície principal |
| `--af-surface-raised` | `#1C1627` | cards e painéis elevados |
| `--af-text` | `#F5F0FA` | texto principal |
| `--af-muted` | `#B7ADBF` | texto secundário |
| `--af-line` | `rgba(220,205,235,.13)` | bordas discretas |
| `--af-gold` | `#D6B45D` | acento institucional |
| `--af-violet` | `#A982D6` | acento global Akasha |
| `--af-radius-card` | `18px` | cards |
| `--af-radius-control` | `12px` | botões e campos |

**Tipografia:** Cormorant Garamond para títulos editoriais; Inter para interface, campos, números e ações. Josefin Sans pode permanecer em pequenos elementos de marca quando já fizer parte do sistema existente.

**Regra visual:** atmosfera no fundo e nos títulos; objetividade nos botões, dados, instruções e formulários. Evitar glow em todos os elementos, mandalas decorativas recorrentes, excesso de bordas e cards com o mesmo peso.

## 3. Arquitetura de navegação

### Navegação principal

| Destino | Responsabilidade |
|---|---|
| Jornada | Home, fase atual, progresso confirmado e próxima ação |
| Ferramentas | Biblioteca pesquisável e agrupada por fase/trabalho |
| Encontros | Próximos encontros, preparação, registros compartilháveis |
| Perfil | Dados pessoais, negócio/projeto, preferências e acesso |

- **Desktop:** sidebar recolhível, com quatro destinos principais; fases aparecem dentro de Jornada.
- **Mobile:** bottom navigation com os mesmos quatro destinos; safe-area respeitada.
- **Ferramentas secundárias:** agrupadas em Biblioteca/Complementares, sem competir com a próxima ação.
- **Área do mentor:** permanece separada e protegida; não deve ser misturada à navegação do mentorando.
- **Apoio transversal:** continua disponível como recurso contextual, não como uma sexta fase.

Não remover o botão global Minhas ferramentas nem atalhos existentes sem confirmar equivalência funcional e atualizar os pontos de entrada.

## 4. Home — Minha Jornada

### Objetivo

Responder em poucos segundos:

1. Em qual etapa estou?
2. O que já avancei?
3. Qual é o próximo movimento?
4. Onde encontro meus encontros e materiais?

### Hierarquia da tela

1. Saudação discreta e contexto do processo.
2. Cartão principal da fase atual: número, nome, objetivo e acento visual.
3. Próxima ação recomendada, com um CTA primário: **Continuar jornada**.
4. Progresso da fase, baseado em checklist/estações persistidos e validados.
5. Visão compacta das cinco fases, mostrando estados: bloqueada, disponível, em andamento ou concluída.
6. Próximo encontro ou ação de preparação, se houver dado real.
7. Atividade recente e entregáveis recentes.
8. Acesso discreto à Biblioteca/Complementares.

### Estados

- **Primeiro acesso:** onboarding breve com explicação da fase liberada e primeira ação real.
- **Sem dados de progresso:** mostrar “Sua jornada começa aqui” e orientar a primeira ação; não mostrar 0% como se houvesse medição completa.
- **Em andamento:** exibir progresso apenas se a fonte de dados estiver identificada e sincronizada.
- **Fase bloqueada:** explicar que a liberação é feita pelo mentor; não simular disponibilidade.
- **Sem próxima call:** ocultar o cartão de encontro, sem placeholder vazio.
- **Falha de sincronização:** informar que os dados locais ainda não foram confirmados na nuvem.

### Microcopy base

- Título: **Minha Jornada**
- Apoio: “Um processo executivo para transformar direção em ativos, resultados e continuidade.”
- CTA: **Continuar jornada**
- Estado vazio: “Ainda não há registros nesta etapa. Comece pela atividade indicada.”
- Estado de sincronização: “Salvando…”, “Salvo na nuvem” ou “Não foi possível sincronizar”.

## 5. Estrutura padrão das cinco salas

Todas as salas compartilham a mesma arquitetura funcional:

1. Cabeçalho: fase, título, objetivo em linguagem simples e frase de atmosfera curta.
2. Indicador de progresso com origem explícita.
3. Estação principal: a ferramenta que conduz o trabalho central.
4. Estações complementares: ferramentas agrupadas por finalidade, com rótulos de status.
5. Resultados construídos: documentos, decisões, ativos e entregáveis relacionados.
6. Histórico: registros recentes e continuidade.
7. Ajuda contextual: orientação breve e acesso a encontros quando aplicável.

Não apresentar uma grade de dez ferramentas equivalentes no topo. O usuário entra pelo trabalho principal e aprofunda quando necessário.

## 6. Identidade e organização por fase

### Fase 1 — Arquitetura de Essência

- **Âncora:** ametista/violeta.
- **Atmosfera:** introspectiva, cósmica, silenciosa e profunda.
- **Objetivo:** compreender trajetória, identidade, valores, capacidades e direção.
- **Porta principal:** Captura de Essência.
- **Núcleo:** Mesa da Essência + Dossiê vivo.
- **Complementares:** Sessões (26 encontros), Anamnese curta, Formulário de Marca/Identidade, Visão 1 página e Ideação/Insights.
- **Fluxo orientador:** triagem → investigação → síntese fato/hipótese/decisão → identidade/direção → plano de ação.
- **Microcopy:** “Compreenda o que é essencial. Transforme descoberta em direção.”

Não confundir a Mesa da Essência com o roteiro de 26 encontros; são instrumentos diferentes e complementares.

### Fase 2 — Império Digital

- **Âncora:** azul elétrico/prata.
- **Atmosfera:** arquitetura, engenharia, precisão e construção.
- **Objetivo:** transformar direção em posicionamento, ofertas e ativos digitais.
- **Porta principal:** Construir ativos.
- **Núcleo:** diagnóstico de ativos + posicionamento/oferta.
- **Complementares:** Pitch 60 segundos, Oratória, Mapa de Rede, biblioteca de soluções, Website Studio, App Builder, IA Studio, CRM e Produtos Digitais.
- **Saídas:** identidade, proposta de valor, site, app, plataforma, automações, CRM, produtos e documentação.
- **Microcopy:** “Transforme direção em estrutura, presença e ativos.”

### Fase 3 — Alinhamento Financeiro

- **Âncora:** ouro/bronze.
- **Atmosfera:** clareza, precisão, solidez e decisão.
- **Objetivo:** organizar dinheiro, capital, fluxo, metas, preço e sustentabilidade.
- **Porta principal:** Visão financeira.
- **Núcleo:** Dashboard AF.
- **Complementares prioritários:** Fluxo de Caixa, Planejamento Financeiro, Indicadores, Precificação, Metas e Quitei, conforme disponibilidade real.
- **Regra:** conectar ferramentas existentes; não duplicar cálculos, lançamentos ou fontes financeiras.
- **Microcopy:** “Organize recursos. Tome decisões com clareza.”

### Fase 4 — Expansão

- **Âncora:** teal/esmeralda.
- **Atmosfera:** movimento, distribuição, conexão e escala.
- **Objetivo:** ampliar marketing, aquisição, vendas, processos e capacidade operacional.
- **Porta principal:** Plano de Expansão.
- **Núcleo:** Divulgação/Presença + execução semanal/processos.
- **Complementares:** CRM, Funil Builder, SDR OS, Treinamento, Closers OS, Acompanhamento de Operação e Resultados.
- **Regra de credibilidade:** cada recurso recebe status validado — Disponível, Em construção ou Planejado. A existência de uma rota não prova que o fluxo está completo.
- **Microcopy:** “Coloque sua estrutura em movimento. Cresça com consistência.”

### Fase 5 — Legado

- **Âncora:** carmim suave/ouro.
- **Atmosfera:** nobreza, permanência, cultura e continuidade.
- **Objetivo:** consolidar princípios, método, patrimônio, governança e sucessão.
- **Porta principal:** Plano de Legado.
- **Núcleo:** Declaração de Legado + Continuidade.
- **Complementares:** Livro do Método, Zen Negócios, Akasha Trading e Legacy Vault, respeitando o status funcional de cada um.
- **Microcopy:** “Consolide o que permanece. Prepare a continuidade.”

### Aplicação dos acentos

Usar variáveis CSS por fase para número, ícone, linha, progresso, halo radial e pequenos estados. Manter a mesma tipografia, espaçamento, grid, componentes e padrões de interação em todas as fases.

## 7. Ferramentas e biblioteca

A Biblioteca deve organizar ferramentas por **trabalho que resolvem**, e não apenas por nome técnico.

Categorias sugeridas:
- Capturar e diagnosticar
- Organizar e decidir
- Construir ativos
- Planejar e executar
- Medir e acompanhar
- Aprender e aprofundar

Cada item deve apresentar:
- nome simples;
- descrição de uma linha;
- fase(s) relacionada(s);
- status funcional verificado;
- origem do dado e comportamento de salvamento, quando relevante;
- ação clara para abrir.

Ferramentas transversais continuam acessíveis sem serem tratadas como uma nova fase. Catálogo de Capacidades e prompts internos permanecem restritos ao mentor.

## 8. Encontros

A área Encontros deve reunir:
- próximo encontro confirmado, quando existir;
- preparação recomendada;
- pauta/objetivo compartilhado;
- materiais que a pessoa escolheu compartilhar;
- decisões compartilhadas;
- próximos passos e responsáveis.

Não misturar notas privadas do mentor com materiais visíveis ao mentorando. Não assumir que uma sessão está sincronizada sem confirmar o caminho Firestore e suas regras.

## 9. Perfil

Organizar em duas áreas claras:
- **Pessoal:** identidade e informações do participante.
- **Negócio/Projeto:** organização, marca, oferta e contexto empresarial.

Destacar apenas campos relevantes à experiência. Manter permissões, dados de conta e controles de acesso. Evitar transformar Perfil em um segundo dashboard.

## 10. Privacidade, salvamento e confiança

A interface deve refletir a permissão real, não uma promessa genérica.

### Visibilidade

- **Meu espaço:** dados vinculados à conta do mentorando; o acesso de mentores autorizados depende das regras vigentes.
- **Compartilhado:** material que o mentorando escolheu disponibilizar para o acompanhamento.
- **Notas do mentor:** registros internos em caminho separado e inacessível ao mentorando.

A frase “só você vê” não deve ser usada em coleções que permitem leitura pelo mentor AF. Texto recomendado, sujeito à política efetiva: “Seus registros ficam vinculados à sua conta. Mentores autorizados podem acessar os dados previstos nas permissões da plataforma.”

### Estados de salvamento

- Rascunho local — ainda não enviado.
- Salvando — operação em andamento.
- Salvo na nuvem — confirmação real do Firestore.
- Offline — alterações mantidas localmente, aguardando sincronização.
- Erro — explicar que a gravação não foi confirmada e oferecer tentar novamente.

Nunca mostrar sucesso antes da confirmação. Não remover rascunhos locais após falha. Não migrar nem dual-write sem plano idempotente, verificação e rollback.

### Base técnica

A implementação deve respeitar os caminhos atuais por ferramenta. LocalStorage pode permanecer como cache/rascunho, não como fonte oficial de dados que precisam ser recuperados em outro dispositivo. Antes de unificar armazenamento, inventariar chaves, coleções, hidratação e regras; migrar por ferramenta, com testes e sem alterar formatos existentes sem necessidade.

## 11. Mobile e modo foco

- Bottom navigation com quatro destinos.
- Sidebar desktop recolhível.
- Áreas de toque confortáveis, campos legíveis e formulários em uma coluna.
- Cards empilhados; evitar tabelas largas no mobile.
- Respeitar safe-area inferior e superior.
- Modo foco opcional dentro de uma ferramenta: oculta navegação secundária, mantém contexto e botão de retorno.
- Respeitar `prefers-reduced-motion`; animações nunca podem bloquear leitura ou ação.

## 12. Sistema de componentes

Construir/normalizar componentes reutilizáveis:
- PhaseHeader
- JourneyProgress
- NextActionCard
- PhaseStation
- ToolCard
- ToolStatus
- SaveStatus
- VisibilityBadge
- RecentActivity
- DeliverableCard
- EmptyState
- MobileBottomNav
- FocusModeShell

Cada componente deve ter estados de carregamento, vazio, erro e sucesso quando aplicável. Evitar uma nova camada CSS global que concorra com as folhas atuais; primeiro mapear cascata e pontos de entrada, depois consolidar tokens de forma incremental.

## 13. Plano de implementação seguro

### Etapa 0 — Baseline e proteção
- Confirmar branch/base e capturar estado atual.
- Inventariar rotas, seletores, IDs, eventos, CSS carregados, fontes de dados e permissões.
- Criar matriz de regressão para mentorando, mentor e mobile.
- Não modificar regras Firestore nesta etapa.

### Etapa 1 — Shell e Home
- Criar Home Minha Jornada usando os dados já disponíveis.
- Preservar autenticação, acesso fase a fase e área do mentor.
- Incluir fallback honesto quando progresso/próxima ação não puderem ser determinados.
- Testar login, logout, deep links e retorno à ferramenta.

### Etapa 2 — Navegação e cinco salas
- Reorganizar as entradas sem apagar rotas ou ferramentas.
- Priorizar a estação principal de cada fase.
- Marcar status funcional real; ocultar apenas itens comprovadamente redundantes ou não destinados ao mentorando, sem excluir os módulos.

### Etapa 3 — Design system e responsividade
- Aplicar tokens globais e acentos por fase.
- Normalizar componentes.
- Implementar bottom navigation e modo foco.
- Validar contraste, teclado, foco e movimento reduzido.

### Etapa 4 — Progresso e continuidade
- Definir fonte de verdade para checklist, entregas e eventos.
- Calcular progresso apenas a partir de itens com estado persistido e validado.
- Conectar histórico por referência à origem, sem copiar dados sensíveis indiscriminadamente.

### Etapa 5 — Confiança e persistência
- Auditar hidratação e regras por ferramenta.
- Resolver falhas de leitura/gravação em pilotos pequenos.
- Testar Firebase Emulator e contas de papéis distintos.
- Planejar migração idempotente com backup e rollback.

## 14. Critérios de aceite

### UX
- [ ] Usuário entende a fase atual e a próxima ação sem abrir a sidebar.
- [ ] Existe uma ação primária clara por tela.
- [ ] As cinco fases têm identidade visual própria e componentes consistentes.
- [ ] Ferramentas secundárias não competem com o trabalho principal.
- [ ] Status de recursos incompletos é explícito.
- [ ] Navegação funciona em desktop e mobile.
- [ ] Modo foco tem retorno previsível.

### Dados e segurança
- [ ] Login, logout e liberação fase a fase continuam funcionando.
- [ ] Nenhuma rota/ferramenta existente foi removida inadvertidamente.
- [ ] Mentorando A não lê dados do mentorando B.
- [ ] Mentorando não lê notas privadas do mentor.
- [ ] Texto de privacidade corresponde às regras reais.
- [ ] Estados de salvamento refletem confirmação real.
- [ ] Dados existentes continuam recuperáveis após a mudança.
- [ ] Migração possui backup, validação e rollback.

### Qualidade
- [ ] Sem erros novos no console.
- [ ] Sem regressão de deep links e parâmetros de URL.
- [ ] Sem overflow horizontal em telas móveis comuns.
- [ ] Contraste e foco de teclado revisados.
- [ ] Testes documentados por papel, fase e dispositivo.

## 15. Fora do escopo desta especificação

- Reescrever todos os aplicativos independentes.
- Migrar todas as coleções para um novo modelo de dados em uma única entrega.
- Alterar permissões Firestore sem testes e auditoria próprios.
- Apresentar recursos planejados como prontos.
- Introduzir gamificação pesada, rankings ou pontuação artificial.
- Remover ferramentas, conteúdo ou registros existentes.

---

**Definição de sucesso:** a pessoa entra na plataforma e encontra uma jornada clara; cada ferramenta aparece no momento em que ajuda; cada registro tem estado e visibilidade compreensíveis; e o trabalho realizado em uma fase alimenta a próxima sem exigir que a pessoa reconte ou redigite tudo.

# AF · Capital OS — Inventário de preservação

Data do levantamento: 2026-12-31  
Base analisada: branch `main`, commit `0708aa16ea33e0f1d087818a9eb68d7957dc4589`  
Branch de trabalho: `feat/af-capital-os-organization`

## Objetivo e regra de segurança

Reorganizar a experiência da Fase 3 — Alinhamento Financeiro sem remover, substituir, renomear ou migrar destrutivamente qualquer imagem, ferramenta, material, dado, rota, integração ou regra de acesso existente.

Esta primeira entrega é documental e aditiva. Não altera arquivos funcionais nem dados.

## Dimensão do acervo encontrado

- 815 entradas no diretório `afplataforma/` (arquivos e diretórios).
- 693 arquivos versionados dentro de `afplataforma/`.
- 185 imagens em `afplataforma/assets/img/`.
- 7 módulos originais declarados em `afplataforma/data/modules.js`.
- 21 materiais declarados nos sete módulos (3 por módulo).
- Aplicativos independentes identificados para Central Financeira, Precificação, Indicadores Financeiros, Metas Financeiras, Planejamento Financeiro, Sustentabilidade das Ofertas, Decisões Comerciais e Acompanhamento de Resultados.
- Legacy Vault com biblioteca e referências a materiais hospedados no Google Drive.

A contagem de imagens refere-se aos arquivos versionados no caminho indicado; não inclui mídia remota, Google Drive, Cloudinary ou conteúdo armazenado em serviços externos.

## Mapa dos sete módulos originais

| Nº | Módulo | Ferramenta vinculada | Materiais |
|---|---|---|---|
| 01 | Fundação de Capital de Segurança | `cashflow` | Protocolo de Execução; Checklist de Accountability; Template de Auditoria de Cash-Flow |
| 02 | Capital Criativo e Inovação Lucrativa | `ideation` | Protocolo de Validação de Ideias; Cronograma de Ideação Forçada; Diário de Insights |
| 03 | Motor de Execução e Determinação | `execution` | Protocolo de Accountability; Matriz de Priorização; Checklist de Procrastinação |
| 04 | Capital Relacional e Reciprocidade | `network` | Template de Mapa de Rede; Guia de Reciprocidade; Checklist de Entrega de Valor |
| 05 | Comunicação, Negociação e Expressão de Valor | `pitch`, `fono` | Estruturas de Pitch; Checklist de Negociação; Guia de Liberação Vocal |
| 06 | Visão Estratégica e Planejamento de Longo Prazo | `vision` | Template de Planejamento de Longo Prazo; Matriz de Cenários; Guia de Modelos Mentais |
| 07 | Governança de Consciência e Opulência Sistêmica | `legacy` | Guia de Governança de Consciência; Modelo de Declaração de Legado; Checklist Final de Accountability |

Fonte de verdade dos títulos, materiais e vínculos: `afplataforma/data/modules.js`. Os roteiros privados do mentor são separados do conteúdo público dos módulos.

## Imagens existentes relacionadas ao Alinhamento Financeiro

### Capas dos módulos
- `afplataforma/assets/img/capas/ali-01.jpg` até `ali-07.jpg`
- `afplataforma/assets/img/capas/module01.jpg` até `module07.jpg`

### Capas de ferramentas
- `afplataforma/assets/img/capas/cashflow.jpg`
- `afplataforma/assets/img/capas/ideation.jpg`
- `afplataforma/assets/img/capas/execution.jpg`
- `afplataforma/assets/img/capas/network.jpg`
- `afplataforma/assets/img/capas/pitch.jpg`
- `afplataforma/assets/img/capas/fono.jpg`
- `afplataforma/assets/img/capas/vision.jpg`
- `afplataforma/assets/img/capas/legacy.jpg`

### Imagens de ferramentas
- `afplataforma/assets/img/tools/cashflow.webp`
- `afplataforma/assets/img/tools/ideation.webp`
- `afplataforma/assets/img/tools/execution.webp`
- `afplataforma/assets/img/tools/network.webp`
- `afplataforma/assets/img/tools/pitch.webp`
- `afplataforma/assets/img/tools/fono.webp`
- `afplataforma/assets/img/tools/vision.webp`
- `afplataforma/assets/img/tools/legacy.webp`

### Banners e identidade da fase
- `afplataforma/assets/img/banners/dash.webp`
- `afplataforma/assets/img/banners/modules.webp`
- `afplataforma/assets/img/banners/tools.webp`
- `afplataforma/assets/img/banners/call.webp`
- `afplataforma/assets/img/banners/quitei.webp`
- `afplataforma/assets/img/fases/af.svg`

Nenhuma dessas imagens foi movida, regravada ou substituída.

## Aplicativos e rotas encontrados

| Área | Rota | Arquivos principais |
|---|---|---|
| Central Financeira | `/afplataforma/central-financeira/` | index, CSS, JS |
| Precificação | `/afplataforma/precificacao/` | index, CSS, JS |
| Indicadores Financeiros | `/afplataforma/indicadores-financeiros/` | index, CSS, JS |
| Metas Financeiras | `/afplataforma/metas-financeiras/` | index, CSS, JS |
| Planejamento Financeiro | `/afplataforma/planejamento-financeiro/` | index, CSS, JS |
| Sustentabilidade das Ofertas | `/afplataforma/sustentabilidade-ofertas/` | index, CSS, JS |
| Decisões Comerciais | `/afplataforma/decisoes-comerciais/` | index, CSS, JS |
| Acompanhamento de Resultados | `/afplataforma/acompanhamento-resultados/` | index, CSS, JS |
| Central de Rendas | `/afplataforma/central-de-rendas/` | index, CSS, JS |
| QuiteI | `/afplataforma/` view `quitei` | renderer no app principal |
| Biblioteca da fase | `/afplataforma/legacy-vault/?fase=3` | index e drive-links |

A renderização da Fase 3 também mantém links para a trilha de módulos, sala/call, ferramentas, área complementar e teleprompter do mentor.

## Pontos de integração que exigem preservação

- `afplataforma/assets/js/fases.js`: renderiza a Fase 3 e seus atalhos.
- `afplataforma/assets/js/phase-launcher.js`: atalhos globais para fases, incluindo nove entradas da Fase 3.
- `afplataforma/assets/js/tools.js`: abre ferramentas em painel flutuante, persiste dados via Store/Firestore e faz cruzamento entre fases.
- `afplataforma/assets/js/navigation.js`: navegação e bloqueios por fase.
- `afplataforma/assets/js/app.js`: orquestra renderizadores, chamadas, teleprompter, materiais, mídia, perfil e permissões.
- `afplataforma/data/modules.js`: definição dos sete módulos e 21 materiais.
- `afplataforma/assets/css/phase-dashboards.css`: camada visual atual das fases.
- `afplataforma/legacy-vault/`: materiais de apoio externos e biblioteca.

### Observação de arquitetura

O mapa de ferramentas em `tools.js` contém associações cruzadas de algumas ferramentas a outras fases (por exemplo, ideation/vision com Essência, network/pitch/fono com Império, execution com Expansão e legacy com Legado), enquanto os módulos 02–07 as vinculam internamente ao Alinhamento Financeiro. Isso pode ser uma escolha intencional de ferramentas transversais. Não alterar sem validar o comportamento de navegação e as regras de liberação.

## Regras para as próximas etapas

1. Não excluir nem renomear assets, módulos, materiais, IDs, rotas ou funções.
2. Não migrar dados nem alterar chaves de persistência.
3. Não mudar regras de autenticação, autorização ou liberação de fases.
4. Não expor roteiros privados do mentor na experiência do mentorando.
5. Reorganizar por camadas aditivas: novo portal/índice visual, cartões e agrupamentos, mantendo os destinos originais.
6. Manter uma rota de retorno para a Fase 3 e para cada aplicativo.
7. Validar desktop e mobile, navegação, mídia, persistência e permissões.
8. Só promover a branch após testes e revisão do diff.

## Estado desta entrega

- [x] Branch de trabalho criada a partir de `main`.
- [x] Inventário estrutural e de assets documentado.
- [x] Sete módulos e 21 materiais mapeados.
- [x] Ferramentas e rotas independentes listadas.
- [ ] Inspeção de cada aplicativo e dependência de dados.
- [ ] Nova experiência visual implementada em camada aditiva.
- [ ] Testes funcionais, responsivos e de permissões.
- [ ] Pull request para revisão.

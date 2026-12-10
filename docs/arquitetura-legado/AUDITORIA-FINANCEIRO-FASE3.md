# Auditoria financeira da AF Plataforma — Central de Rendas

**Branch de trabalho:** `feat/af-central-rendas-integrada`  
**Base:** `main`  
**Escopo:** auditoria estática dos componentes financeiros existentes e definição de integração aditiva.  
**Limite:** não houve acesso ao Firebase Console, Emulator Suite, dados reais de usuários, nem confirmação do deploy das regras.

## Decisões confirmadas
- Central de Rendas híbrida: pessoal e empresarial, com escopos separados por registro.
- Prioridade: Central de Rendas.
- Acesso: perfis que já possuem acesso autorizado à Fase 03; não significa acesso público ou liberação automática de fase.
- Integração futura com Zen Negócios / Fase 05.
- Preservar os aplicativos e documentos existentes; sem migração destrutiva.

## Componentes existentes identificados
- Fluxo de Caixa OS: `/afplataforma/fluxo-de-caixa/`, coleção `afFluxoDeCaixa/{uid}`.
- Indicadores Financeiros: `/afplataforma/indicadores-financeiros/`, coleção `afIndicadoresFinanceiros/{uid}`.
- Precificação, Metas Financeiras, Planejamento Financeiro, Sustentabilidade das Ofertas, Decisões Comerciais e Acompanhamento de Resultados.
- Fase 03 renderizada por `afplataforma/assets/js/fases.js`.
- Zen Negócios: `/afplataforma/zen-negocios/`.
- Akasha Trading: `/afplataforma/zen-negocios/akasha-trading/`, com documentação de arquitetura, integração do Diário, segurança, migração e testes.

## Persistência e autorização observadas
- A autenticação principal é Firebase Authentication, compartilhada com a AF Plataforma.
- As ferramentas independentes utilizam coleções próprias e/ou `afTools/{uid}/tools/{toolId}`.
- A regra versionada atual de `afTools` permite acesso ao próprio UID com autorização da Fase 03 e acesso de leitura/escrita do mentor AF.
- A regra de Fase 03 exige conta AF aprovada/ativa e `legacyAccess.phases.phase03` quando há documento de legado; contas AF antigas sem documento de legado seguem a regra de compatibilidade já existente.
- A versão atual de `firestore.rules` contém regras específicas para Fluxo de Caixa e Indicadores. Documentos de auditoria anteriores apontavam ausência dessas regras, portanto estão desatualizados em relação à versão examinada.
- Os aplicativos de Fluxo de Caixa e Indicadores chamam a hidratação comum em `af-contexto.js`; o helper carrega o documento existente após autenticação. Não assumir que o inventário antigo sobre falta de hidratação descreve o estado atual.

## Direção de integração
1. Manter Fluxo de Caixa e Indicadores como aplicações existentes.
2. Criar Central de Rendas como módulo independente da Fase 03.
3. Reutilizar o caminho operacional `afTools/{uid}/tools/central-rendas`, protegido pelas regras de Fase 03 existentes.
4. Guardar fontes e recebimentos em subcoleções separadas, cada registro com UID proprietário, escopo pessoal/empresarial, versão de schema e timestamps.
5. Guardar despesas recorrentes em `afTools/{uid}/tools/gastos-fixos/expenses`, com valor, frequência, vencimento, natureza e status.
6. Calcular uma visão mensal normalizada no dashboard do Fluxo de Caixa por leitura das duas subcoleções. O cálculo é informativo e não representa saldo contábil completo.
7. Separar valores projetados de recebimentos efetivos.
8. Não criar regras amplas nem alterar autenticação.
9. Planejar futura leitura agregada pela Fase 05 sem duplicar os registros de origem.

## Riscos e validações pendentes
- Confirmar no Firebase Console se as regras publicadas correspondem ao arquivo versionado.
- Testar o CRUD de Gastos Fixos e o resumo integrado com contas reais autorizadas e verificar a leitura negada para contas sem Fase 03.
- Validar arredondamento e recorrências do resumo integrado; o saldo parcial considera apenas rendas ativas projetadas menos gastos fixos ativos.
- Testar leitura/escrita com conta autorizada à Fase 03, conta sem acesso, mentor e usuário deslogado.
- Validar persistência, retomada, filtros e isolamento pessoal/empresarial no navegador.
- Confirmar como Fluxo de Caixa e demais ferramentas representam entradas, saídas e recorrências antes de sincronizar os dados entre elas.
- Não alterar automaticamente os documentos legados nem fazer dual-write até definir mapeamento, idempotência e reconciliação.
- A documentação do Akasha Trading continua em estado de proposta; não afirmar que o produto de trading está implementado.

## Entrega inicial
A Central de Rendas e Gastos Fixos são adicionados como módulos independentes. O dashboard do Fluxo de Caixa passa a ler e consolidar os totais estruturados sem sobrescrever os quatro campos textuais históricos. Não há sincronização bidirecional nem dual-write; o resumo parcial não inclui despesas variáveis, impostos não cadastrados ou recebimentos pontuais não registrados.

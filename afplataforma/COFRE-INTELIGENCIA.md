# Cofre de Inteligência — AF Plataforma

## Objetivo
Área integrada à Biblioteca de Prompts para preservar resultados integrais, editar documentos ao longo do tempo, organizar registros e consultar versões anteriores.

## Interface
- Aba **Meu Cofre** dentro da Biblioteca de Prompts.
- Captura de resultado disponível nos detalhes de prompts operacionais e receitas especializadas.
- A captura solicita que a pessoa cole a resposta integral produzida pela IA; o app não presume acesso automático a conversas externas.\n- As 167 fichas são derivadas diretamente de `catalogo-capacidades-data.js`; não existe uma segunda lista manual para manter sincronizada.
- O formulário registra o ID/título/tipo do prompt e uma cópia do prompt usado.
- **Matriz pré-cadastrada:** as 167 capacidades do catálogo aparecem como fichas prontas no Meu Cofre, com ID, título, departamento e grupo. Cada ficha começa como “Aguardando resultado”; o usuário cola o resultado integral e salva sem precisar criar os registros manualmente.\n- O ID estável `cap-<ID da capacidade>` vincula a ficha ao mesmo item da Matriz e evita duplicação quando o resultado é salvo novamente.\n- Caderno manual permite criar registros sem executar um prompt.
- Busca textual, categoria, status, edição, salvamento automático, histórico de versões e exclusão com confirmação.

## Persistência
- Firestore: `promptVault/{uid}/entries/{entryId}`.
- Versões: `promptVault/{uid}/entries/{entryId}/versions/{versionId}`.
- Cada documento contém `ownerUid`; regras permitem acesso apenas ao UID autenticado correspondente.
- O conteúdo original permanece em `originalResult`; notas e campos de evolução são separados.
- Versões são snapshots append-only; exclusão de um registro remove também seus snapshots.

## Categorias iniciais
Essência e Identidade; Trajetória Pessoal e Profissional; Autoconhecimento; Capacidades e Competências; Direcionamento Profissional; Estratégia Empresarial; Império Digital; Alinhamento Financeiro; Expansão; Legado; Planejamentos e Projetos; Conhecimentos Gerais.

## Publicação
A implementação atualiza o arquivo-fonte `afplataforma/firestore.rules`. Como o repositório não publica automaticamente as regras Firestore, após revisão/merge é necessário publicar esse arquivo no projeto Firebase `hub-akasha` (Firebase Console ou CLI). Sem a publicação, a interface pode carregar, mas as operações do Cofre serão negadas pelas regras ativas.

## Limites
- Resultados são capturados por colagem manual, pois a execução do prompt ocorre fora da AF Plataforma.
- Anexos binários não são armazenados; links e referências podem ser registrados no campo próprio.
- O Cofre é pessoal e associado à conta autenticada que o criou; não usa o contexto de outro mentorando nem compartilha registros entre contas.

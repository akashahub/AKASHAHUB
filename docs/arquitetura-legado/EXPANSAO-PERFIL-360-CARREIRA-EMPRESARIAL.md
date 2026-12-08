# Expansão · Perfil 360°, carreira e expansão empresarial

**Status:** primeira camada implementada no repositório.  
**Fases:** captura na Fase 1 (AE); aplicação na Fase 4 (EX).  
**Princípio:** cadastrar uma vez, reutilizar com autorização e adaptar ao contexto. A Fase 4 não deve pedir novamente informações já existentes no Perfil 360°.

## 1. Decisão de arquitetura

A Expansão é uma fase transversal com duas trilhas independentes, que podem se conectar quando fizer sentido:

- **Profissional:** identidade profissional, experiências, competências, formação, idiomas, objetivos, disponibilidade, formatos de trabalho, mobilidade, portfólio, currículos por vaga, candidaturas, recolocação, freelancing, renda extra e oportunidades internacionais.
- **Empresarial:** empresa e modelo de negócio, oferta, público, diferenciais, operação, equipe, canais, prospecção, vendas, CRM, SDR, parcerias, mercados e internacionalização.

A fase 1 coleta e organiza a origem. As fases 2 e 3 qualificam posicionamento, ativos e viabilidade. A fase 4 distribui e aplica essas informações em oportunidades. A fase 5 consolida continuidade, patrimônio e legado.

## 2. Fonte de verdade e integração já existente

O cadastro central é **Cadastro Inteligente / Perfil 360°**, armazenado em `users/{uid}.afDossier`. Ele já possui:
- `personal`: dados pessoais e profissionais;
- `businesses[]`: empresas separadas, com identidade, marca, operação, finanças, digital, comercial, expansão e legado;
- `projects[]`: projetos vinculáveis a uma empresa ou independentes;
- `sharing`: preferências de compartilhamento, desativadas por padrão.

A Biblioteca de Prompts já utiliza `readHubDossieSnapshot()`, que lê o Perfil 360° e as ferramentas da jornada usando a seleção autorizada do usuário/mentor. Portanto, a integração deve reutilizar esse mecanismo, não criar um segundo cadastro nem copiar indiscriminadamente os dados para outra coleção.

O app Essência OS (`afEssencia/{uid}`) continua sendo o espaço narrativo de história, valores, crenças, posicionamento e propósito. Ele complementa o Perfil 360°; não substitui o cadastro estruturado. O Dossiê de leitura da AF já apresenta ambos como fontes distintas.

## 3. Capturas adicionadas ao Perfil 360°

### Pessoal / profissional
- Título profissional e área de atuação.
- Resumo profissional.
- Histórico de experiências com empresa, cargo, período, responsabilidades e contexto.
- Resultados e conquistas comprováveis.
- Cargos, funções e áreas desejadas.
- Setores e tipos de organização de interesse.
- Formatos de trabalho: CLT, freelancer, temporário, PJ, contrato, estágio e outros.
- Preferências de ambiente, jornada, presencial, híbrido ou remoto.
- Disponibilidade de início e horários.
- Mobilidade geográfica, mudança, viagens e atuação internacional.
- Cursos, certificações, licenças e treinamentos.
- Ferramentas, softwares e sistemas dominados.
- LinkedIn, portfólio, site e links profissionais.
- Idiomas e nível de domínio.
- Países e mercados de interesse.

Os campos são opcionais e editáveis. A experiência não deve presumir que toda atividade foi emprego formal: CLT, autônomo, freelancer, voluntariado, projetos e experiências informais podem ser registrados separadamente na matriz de experiências.

### Empresarial / expansão
Foram adicionados:
- países e regiões prioritárias;
- prontidão operacional e linguística para outros mercados;
- necessidades de localização e adaptação;
- canais de distribuição, venda e aquisição;
- empresas, segmentos e perfis de clientes que deseja alcançar.

Os campos empresariais continuam dentro do negócio selecionado, evitando misturar informações de empresas diferentes.

## 4. Fase 4 · Expansão

A página `/alplataforma/expansao/` agora organiza:

1. **Expansão profissional:** acesso ao Perfil 360°, Essência OS e Biblioteca de Prompts.
2. **Biblioteca de oportunidades:** LinkedIn Jobs, Gupy, Indeed Brasil, InfoJobs, Catho, Glassdoor, EURES, Indeed Worldwide, Wellfound e Remote OK.
3. **Expansão empresarial:** dossiê empresarial, vendas/CRM/SDR, internacionalização e Catálogo de Capacidades.
4. **Plano de execução:** perfil revisado, objetivo e mercado definidos, posicionamento ajustado, ativos preparados, canais selecionados, candidaturas/prospecção iniciadas e acompanhamento de resultados.

Os links externos abrem os próprios serviços. A Akasha não afirma possuir integração, acesso a vagas, candidatura automática ou atualização em tempo real desses provedores.

## 5. Biblioteca de Prompts

Foram adicionadas três receitas especializadas:
- **PRO-01 · Currículo Estratégico por Vaga:** adapta o Perfil 360° e a matriz de experiências a uma vaga específica.
- **PRO-02 · Matriz de Experiências e Competências:** organiza experiências formais, freelances, projetos, voluntariado e competências transferíveis.
- **PRO-03 · Apresentação Profissional Internacional:** adapta currículo e apresentação a país, idioma e convenções locais.

Regras obrigatórias dos prompts:
- Não inventar datas, cargos, empresas, qualificações, fluência, licenças, métricas ou resultados.
- Distinguir experiência comprovada, competência transferível, hipótese e informação ainda não confirmada.
- Ler a descrição da vaga e mapear requisitos obrigatórios, desejáveis e lacunas.
- Priorizar fatos verdadeiros e relevantes; não inflar títulos nem atribuir responsabilidades que a pessoa não exerceu.
- Gerar versão específica para cada vaga, mantendo uma matriz-mestre reutilizável.
- Adaptar idioma, formato e convenções ao país de destino; nunca presumir autorização de trabalho ou equivalência profissional.

## 6. Auditoria de captura e pontos de atenção

### Já existe
- Perfil pessoal com nome, contato, cidade, país, idiomas, formação, trajetória, competências e objetivos.
- Cadastro de múltiplas empresas, cada uma com identidade, posicionamento, operação, finanças, ativos digitais, comercial, expansão e legado.
- Cadastro de projetos vinculados a empresas.
- Preferências de compartilhamento privadas por padrão.
- Persistência no documento `users/{uid}`, campo `afDossier`.
- Leitura autorizada do Perfil 360° pela Biblioteca de Prompts e Dossiê de leitura.

### Melhorias implementadas nesta entrega
- Campos profissionais e de carreira adicionados ao Perfil 360°.
- Campos de prontidão internacional e alcance de mercado adicionados ao contexto empresarial.
- Página de Expansão dividida em trilha profissional e empresarial.
- Diretório inicial de plataformas de oportunidades.
- Receitas de prompts para currículo por vaga, matriz de experiências e apresentação internacional.
- Objetivo da Fase 4 na Biblioteca de Prompts alinhado à nova arquitetura.

### Limites que permanecem
- A Essência OS ainda tem campos narrativos próprios e não foi substituída pelo Perfil 360°.
- O Cadastro Inteligente é opcional e progressivo; a plataforma não deve bloquear a pessoa por falta de preenchimento.
- A página da Expansão oferece acesso às plataformas e ao fluxo de trabalho, mas não envia candidaturas automaticamente.
- O diretório de vagas é uma lista de links externos, não uma integração/API nem um agregador de vagas em tempo real.
- A etapa seguinte é construir o gerador universal de currículo com pré-visualização, priorização por vaga, versões salvas e exportação PDF/DOCX.
- A página atual da AL Plataforma mantém dados operacionais locais no navegador. Não usar esse armazenamento local para duplicar dados pessoais do Perfil 360°; a fonte oficial continua sendo o Firestore no AF.

## 7. Privacidade e governança

- Perfil e empresas permanecem privados por padrão.
- Não publicar dados automaticamente nem enviar currículos sem revisão e confirmação da pessoa.
- Ao gerar um documento, mostrar a vaga-alvo e os dados utilizados, permitir edição e exigir revisão antes da exportação.
- Separar dados pessoais, dados empresariais e dados de projetos.
- Não enviar informações financeiras privadas da empresa para currículos ou apresentações profissionais.
- Reutilizar as permissões e a seleção de mentorando já existentes; não ampliar regras do Firestore nesta etapa.
- Não armazenar documentos, currículos ou arquivos binários no Firestore. Guardar metadados e links controlados quando houver fluxo de arquivos validado.

## 8. Próxima camada de implementação

1. **Concluído:** matriz de experiências com registros individuais e operações de adicionar/arquivar no Perfil 360°.
2. Construir o gerador universal de currículo por vaga, consumindo Perfil 360° e matriz, apresentando lacunas e exigindo revisão antes da exportação.
3. Adicionar modelos por país/idioma, cartas de apresentação e exportação PDF/DOCX.
4. Criar rastreador de candidaturas com empresa, vaga, URL, data, status, contato, próxima ação e observações.
5. Criar trilha empresarial de expansão com ICP, mercados, contas-alvo, CRM/SDR, canais, parceiros, localização e plano de entrada no mercado.

A implementação futura deve ser incremental, preservando os aplicativos, coleções, regras, identificadores e dados existentes.


## 9. Complementos incluídos após a primeira revisão

- O Perfil 360° também possui o campo **Matriz de experiências**, com orientação para registrar uma experiência por bloco: vínculo, organização, cargo/função, período, atividades, entregas, resultados comprováveis e ferramentas.
- A trilha profissional inclui modelos de currículo (Europass e Canva) e plataformas de freelancing e serviços (Workana, 99Freelas, GetNinjas, Upwork e Fiverr), além dos portais de vagas.
- A trilha empresarial aponta diretamente para CRM Inteligente, SDR OS e Funil Builder, além do cadastro empresarial e Catálogo de Capacidades.
- Os prompts PRO-01, PRO-02 e PRO-03 foram classificados como contexto pessoal, vinculados às capacidades 0101-C02, C05, C07, C10 e C11 conforme sua finalidade, e receberam método próprio para carreira e recolocação.


## 10. Implementação da matriz estruturada

- `personal.experiences[]` é a estrutura canônica dos registros individuais; o campo textual legado `experienceMatrix` permanece preservado para compatibilidade e migração gradual.
- Cada registro contém `id`, `type`, `organization`, `role`, `location`, `startDate`, `endDate`, `workMode`, `responsibilities`, `deliveries`, `results`, `tools`, `skills`, `evidence` e `archivedAt`.
- A matriz está no mesmo documento `users/{uid}.afDossier`, sem nova coleção ou novo cadastro.
- A Fase 4 ganhou acesso direto à matriz dentro do Perfil 360°. O armazenamento e a sincronização continuam usando o fluxo já existente do Cadastro Inteligente.
- O gerador de currículo ainda não está implementado nesta entrega; o acesso à Biblioteca de Prompts e à receita PRO-01 continua sendo o caminho de uso assistido até a próxima camada.

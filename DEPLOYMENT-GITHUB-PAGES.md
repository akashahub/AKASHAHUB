# Publicação da AKASHAHUB sem Firebase Hosting

## Interface e arquivos estáticos
A publicação do site passa a ser feita pelo GitHub Pages, por meio de
`.github/workflows/deploy-pages.yml`. O workflow publica a raiz do repositório,
preservando o domínio personalizado definido em `CNAME`.

### Configuração única do repositório
Em GitHub → Settings → Pages:
1. Em **Build and deployment → Source**, selecione **GitHub Actions**.
2. Salve a configuração.
3. Confirme que o domínio personalizado continua como `akashahub.com.br` e que o DNS aponta para GitHub Pages.

Depois dessa configuração, cada merge/push na branch `main` publica a interface automaticamente.
Também é possível executar o workflow manualmente em Actions → Publish AKASHAHUB with GitHub Pages → Run workflow.

## Firebase mantido somente como backend
O Firebase Hosting não é mais usado para publicar a interface. Firebase Authentication e Cloud Firestore continuam como serviços de backend já integrados à aplicação.

As regras do Firestore são publicadas separadamente pelo workflow
`.github/workflows/firebase-firestore-rules.yml`, apenas quando
`afplataforma/firestore.rules` ou `firebase.json` mudarem (ou por execução manual).
Esse workflow usa o secret de repositório `FIREBASE_SERVICE_ACCOUNT` e publica o ruleset pela API `firebaserules.googleapis.com`, sem chamar o Firebase CLI nem a API Service Usage. Não publica Hosting.

A conta de serviço precisa das permissões de criação de rulesets e atualização de releases do Firebase Rules (por exemplo, papel `Firebase Rules Admin`).

## Segredos necessários
- `FIREBASE_SERVICE_ACCOUNT`: JSON de uma conta de serviço com permissão para publicar regras do Cloud Firestore no projeto `hub-akasha`.

## Migração
Os workflows antigos `firebase-hosting.yml` e
`firebase-hosting-preview.yml` foram removidos para impedir deploy automático
e preview no Firebase Hosting. O workflow de sincronização do diretório de
autenticação permanece separado e não é publicação de site.

## Limites e verificação
A primeira publicação por GitHub Actions só funcionará depois que o Source do
GitHub Pages estiver configurado como **GitHub Actions** nas configurações do
repositório. O domínio pode levar algum tempo para propagar DNS/HTTPS.

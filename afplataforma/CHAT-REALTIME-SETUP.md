# Chat em tempo real — Arquitetura de Legado

## Estrutura

- Chat coletivo VIP: `alLiveRooms/al-vip/messages`
- Chat coletivo Essencial: `alLiveRooms/al-essential-group/messages`
- Chat privado mentor/mentorando: `privateChats/mentor_<UID_DO_MENTORANDO>/messages`
- Índice privado do mentor: `privateChatsByMentor/1GO7dRdFUFg2NwYwzOwjvtWfpAS2/<UID_DO_MENTORANDO>`

A autorização de cada sala continua vindo de `legacyAccess/{uid}.liveRoom` no Cloud Firestore. O navegador não escreve em `members` nem no índice privado. O Worker provisiona esses registros com credencial administrativa depois de validar o Firebase ID token e a sala autorizada.

## Regras do Realtime Database

Copie o conteúdo integral de `REALTIME-DATABASE-RULES.json` para Firebase Console → Realtime Database → Rules e publique.

As regras preservam os caminhos antigos (`presence`, `rooms`, `matchQueue`, `privateRooms`) e adicionam os caminhos do chat da AL. Atenção: o caminho legado `privateRooms` mantém as permissões amplas que já existiam; ele não é usado pelo novo chat.

## Variáveis do Cloudflare Worker

Mantenha as variáveis já usadas pelo Worker e acrescente:

**Variables**
- `FIREBASE_DATABASE_URL` = `https://hub-akasha-default-rtdb.firebaseio.com`
- `FIREBASE_PROJECT_ID` = `hub-akasha` (já existente)
- `LIVEKIT_WS_URL` (já existente)

**Secrets**
- `LIVEKIT_API_KEY` (já existente; Secret)
- `LIVEKIT_API_SECRET` (já existente; Secret)
- `FIREBASE_CLIENT_EMAIL` = e-mail da conta de serviço Google
- `FIREBASE_PRIVATE_KEY` = chave privada PEM da conta de serviço Google

Não cole a chave privada em chats, commits, variáveis públicas ou arquivos do repositório.

## Conta de serviço Google

Crie uma conta de serviço dedicada no Google Cloud IAM para o projeto `hub-akasha` e conceda somente a função **Firebase Realtime Database Admin** (`roles/firebasedatabase.admin`). Gere uma chave JSON. No Cloudflare, use o campo `client_email` como `FIREBASE_CLIENT_EMAIL` e o campo `private_key` como Secret `FIREBASE_PRIVATE_KEY`. Se o painel exigir uma única linha, preserve os caracteres `\n` entre as linhas da chave; o Worker converte esses separadores.

Depois de salvar as variáveis e secrets, faça o deploy do Worker `akasha.yanfili-simon.workers.dev`.

## Fluxo

1. Usuário autentica no Firebase.
2. Worker valida o ID token.
3. Para mentorando, Worker consulta o próprio documento `legacyAccess/{uid}` e resolve a sala liberada.
4. Worker grava os membros do chat coletivo e do chat privado usando a conta de serviço.
5. Worker entrega o token LiveKit.
6. O cliente envia mensagens somente se estiver presente no mapa de membros provisionado pelo servidor.

Se as credenciais administrativas ainda não estiverem configuradas, a rota `/al` responde `chat_access_provision_failed` e não entrega o token da sala. Isso evita abrir a chamada sem as permissões correspondentes do chat.

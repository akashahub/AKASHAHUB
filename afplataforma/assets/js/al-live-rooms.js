/**
 * Salas ao vivo independentes da call do Alinhamento Financeiro.
 * LiveKit tokens são solicitados com Firebase ID token; sala do mentorando
 * é determinada no Worker, nunca pelo browser.
 */
import { session, isMentorSession } from "./auth.js";
import { openTeleprompter } from "./teleprompter.js";
import { auth, LIVEKIT_TOKEN_URL } from "../../firebase/firebase-config.js";
import { mountAlLiveChat, unmountAlLiveChat } from "./al-live-chat.js?v=20261225-2";
import { getLegacyLiveRoomAccess, getAlLiveNotes, saveAlLiveNotes } from "../../firebase/firestore.js";

let roomClient = null;
let sdkPromise = null;
let activeRoomId = "";
let activeRoomLabel = "";
let noteTimer = null;

const ROOMS = {
  "al-vip": { label: "VIP", access: "vip", description: "Sala individual e reservada." },
  "al-essential-group": { label: "Essencial em Grupo", access: "essential_group", description: "Encontros coletivos da mentoria." }
};
function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
export async function renderAlLiveRooms() {
  if (!session.uid) return '<div class="view active"><p class="empty">Faça login para acessar as salas.</p></div>';
  let assigned = "";
  if (!isMentorSession()) {
    try { assigned = await getLegacyLiveRoomAccess(session.uid); }
    catch { return '<div class="view active"><p class="empty">Não foi possível verificar sua permissão. Atualize a página e tente novamente.</p></div>'; }
  }
  const cards = isMentorSession()
    ? Object.entries(ROOMS).map(([id, r]) => `<button class="al-live-room-card" type="button" data-al-room="${id}"><span class="al-live-kicker">ARQUITETURA DE LEGADO</span><strong>${r.label}</strong><small>${r.description}</small><span class="al-live-enter">Entrar na sala →</span></button>`).join("")
    : Object.entries(ROOMS).filter(([, r]) => r.access === assigned).map(([id, r]) => `<button class="al-live-room-card" type="button" data-al-room="${id}"><span class="al-live-kicker">SUA SALA</span><strong>${r.label}</strong><small>${r.description}</small><span class="al-live-enter">Entrar na sala →</span></button>`).join("");
  const empty = !isMentorSession() && !cards
    ? '<div class="al-live-empty"><strong>Sua sala ainda não foi liberada.</strong><p>Quando o mentor atribuir seu acesso, ela aparecerá aqui.</p></div>' : "";
  return `<section class="view active al-live-view">
    <p class="hero-line">ARQUITETURA DE LEGADO</p><h2 class="hero-title">Salas ao vivo</h2>
    <p class="hero-sub">${isMentorSession() ? "Acesse as duas salas para conduzir os encontros." : "Sua área de encontros e acompanhamento."}</p>
    <div class="al-live-room-grid">${cards}${empty}</div>

  </section>`;
}
function injectStyles() {
  if (document.getElementById("alLiveStyles")) return;
  const style = document.createElement("style"); style.id = "alLiveStyles";
  style.textContent = `
  .al-live-view{max-width:1120px;margin:auto}.al-live-room-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px;margin-top:28px}
  .al-live-room-card{display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding:24px;border:1px solid rgba(190,158,94,.35);border-radius:18px;background:linear-gradient(145deg,rgba(95,65,125,.18),rgba(16,12,23,.92));color:inherit;text-align:left;cursor:pointer;min-height:190px}
  .al-live-room-card strong{font:500 30px 'Cormorant Garamond',Georgia,serif}.al-live-room-card small,.al-live-empty p{color:var(--muted);font-size:13px}.al-live-kicker{font-size:9px;letter-spacing:.2em;color:#c9a65a}.al-live-enter{margin-top:auto;color:#d8bd7c;font-size:12px}
  .al-live-empty{padding:24px;border:1px solid var(--line);border-radius:14px}.al-live-stage{position:fixed;inset:4vh 4vw;z-index:2147482000;overflow:auto;padding:22px;border:1px solid rgba(201,162,39,.4);border-radius:18px;background:#100d16;color:#f8f2e8;box-shadow:0 20px 80px #000b}
  .al-live-stage[hidden]{display:none}.al-live-stage-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.al-live-stage-head h3{font:500 28px 'Cormorant Garamond',Georgia,serif;margin:4px 0}.al-live-stage-head p{font-size:12px;color:#b8adbf}
  .al-live-video-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:18px 0}.al-live-tile{position:relative;min-height:180px;background:#211b2b;border:1px solid #41334d;border-radius:12px;overflow:hidden}.al-live-tile video{width:100%;height:100%;min-height:180px;object-fit:cover}.al-live-tile span{position:absolute;left:10px;bottom:8px;font-size:11px;background:#100d16bb;padding:4px 8px;border-radius:8px}
  .al-live-controls{display:flex;gap:8px;flex-wrap:wrap}.al-live-notes{display:grid;gap:8px;margin-top:20px;max-width:760px}.al-live-notes textarea{width:100%;padding:12px;border-radius:10px;border:1px solid #54445f;background:#1b1622;color:#fff;resize:vertical}.al-live-notes label{font-size:12px;color:#d8bd7c}
  #alLiveMini{position:fixed;right:18px;bottom:18px;z-index:2147482001;display:none;padding:12px 16px;border-radius:999px;background:#21172d;border:1px solid #b99650;color:#f6e8c3;box-shadow:0 8px 28px #0008;cursor:pointer}
  @media(max-width:640px){.al-live-stage{inset:0;border-radius:0;padding:14px}.al-live-video-grid{grid-template-columns:1fr}.al-live-stage-head h3{font-size:23px}}
  `;
  document.head.appendChild(style);
}
function ensureStage() {
  if (document.getElementById("alLiveStage")) return;
  const stage=document.createElement("div");
  stage.className="al-live-stage";stage.id="alLiveStage";stage.hidden=true;
  stage.innerHTML=`<div class="al-live-stage-head"><div><span class="al-live-kicker">AO VIVO</span><h3 id="alLiveRoomTitle">Sala</h3><p id="alLiveStatus">Conectando…</p></div><div class="al-live-controls"><button type="button" class="tool-btn" id="alLiveTeleprompter">Teleprompter do mentor</button><button type="button" class="tool-btn" id="alLiveMinimize">Minimizar</button></div></div>
    <div class="al-live-video-grid" id="alLiveVideoGrid"></div>
    <div class="al-live-controls"><button class="tool-btn" id="alLiveMic" type="button">Microfone</button><button class="tool-btn" id="alLiveCam" type="button">Câmera</button><button class="tool-btn" id="alLiveShare" type="button">Compartilhar tela</button><button class="tool-btn" id="alLiveLeave" type="button">Sair da sala</button></div>
    <div class="al-live-notes"><label for="alLiveNotes">Notas pessoais da sessão</label><textarea id="alLiveNotes" rows="4" placeholder="Registre seus pontos, decisões e próximos passos…"></textarea><label for="alLiveScript">Roteiro / pauta</label><textarea id="alLiveScript" rows="3" placeholder="Pauta e tópicos do encontro…"></textarea><button class="tool-btn" type="button" id="alLiveSaveNotes">Salvar notas e roteiro</button><span id="alLiveNotesStatus"></span></div><div id="alLiveChat" class="al-chat-wrap"></div>`;
  document.body.appendChild(stage);
}
async function getSdk() {
  if (!sdkPromise) sdkPromise = import("https://esm.sh/livekit-client@2.15.4");
  return sdkPromise;
}
function setStatus(message) { const el=document.getElementById("alLiveStatus"); if(el) el.textContent=message; }
function addTile(identity, name, track, local=false) {
  const grid=document.getElementById("alLiveVideoGrid"); if(!grid) return;
  let tile=document.getElementById("al-live-tile-"+identity);
  if(!tile){tile=document.createElement("div");tile.className="al-live-tile";tile.id="al-live-tile-"+identity;grid.appendChild(tile);}
  const media=track.attach(); if(media.tagName==="VIDEO"){media.autoplay=true;media.playsInline=true;if(local)media.muted=true;}
  tile.appendChild(media);
  let label=tile.querySelector("span");if(!label){label=document.createElement("span");tile.appendChild(label);}label.textContent=name||identity;
}
function removeTile(identity){document.getElementById("al-live-tile-"+identity)?.remove();}
async function connectToRoom(roomId) {
  if (roomClient) await leaveRoom();
  ensureStage();
  const stage=document.getElementById("alLiveStage"); if(!stage) return;
  const roomMeta=ROOMS[roomId]; if(!roomMeta) return;
  try {
    if(!LIVEKIT_TOKEN_URL) throw new Error("Servidor de salas não configurado.");
    const user=auth.currentUser;if(!user)throw new Error("Faça login novamente.");
    const idToken=await user.getIdToken();
    const tokenEndpoint=String(LIVEKIT_TOKEN_URL).replace(/\/+$/,"")+"/al";
    const response=await fetch(tokenEndpoint,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+idToken},body:JSON.stringify({room:roomId})});
    const payload=await response.json().catch(()=>({}));
    if(!response.ok||!payload.token)throw new Error(payload.error||"Não foi possível autorizar a sala.");
    const sdk=await getSdk(); roomClient=new sdk.Room({adaptiveStream:true,dynacast:true});
    activeRoomId=roomId;activeRoomLabel=roomMeta.label;
    document.getElementById("alLiveRoomTitle").textContent=roomMeta.label;
    document.getElementById("alLiveVideoGrid").innerHTML="";
    stage.hidden=false;
    roomClient.on(sdk.RoomEvent.TrackSubscribed,(track,_pub,participant)=>addTile(participant.identity,participant.name||participant.identity,track));
    roomClient.on(sdk.RoomEvent.TrackUnsubscribed,(track,_pub,participant)=>{track.detach().forEach?.(el=>el.remove());});
    roomClient.on(sdk.RoomEvent.ParticipantDisconnected,p=>removeTile(p.identity));
    roomClient.on(sdk.RoomEvent.Disconnected,()=>setStatus("Você saiu da sala."));
    await roomClient.connect(payload.url,payload.token);
    await roomClient.localParticipant.setMicrophoneEnabled(true);
    await roomClient.localParticipant.setCameraEnabled(true);
    roomClient.localParticipant.videoTrackPublications.forEach(pub=>{if(pub.track)addTile(user.uid,user.displayName||"Você",pub.track,true);});
    setStatus("Conectado · "+roomClient.remoteParticipants.size+" participante(s) na sala.");
    await mountAlLiveChat(roomId);
    const mini=document.getElementById("alLiveMini");if(mini)mini.style.display="block";
  } catch(e) { setStatus(e.message||"Falha ao conectar."); if(stage)stage.hidden=false; }
}
async function leaveRoom() {
  unmountAlLiveChat();
  try { if(roomClient) await roomClient.disconnect(); } catch {}
  roomClient=null;activeRoomId="";activeRoomLabel="";
  const stage=document.getElementById("alLiveStage");if(stage)stage.hidden=true;
  const mini=document.getElementById("alLiveMini");if(mini)mini.style.display="none";
}
export function bindAlLiveRooms() {
  injectStyles();
  let mini=document.getElementById("alLiveMini");
  if(!mini){mini=document.createElement("button");mini.id="alLiveMini";mini.type="button";mini.textContent="Voltar à chamada";document.body.appendChild(mini);}
  ensureStage();
  const stage=document.getElementById("alLiveStage");
  if(stage && stage.parentElement!==document.body)document.body.appendChild(stage);
  mini.onclick=()=>{const s=document.getElementById("alLiveStage");if(s)s.hidden=false;};
  document.querySelectorAll("[data-al-room]").forEach(btn=>btn.addEventListener("click",()=>connectToRoom(btn.dataset.alRoom)));
  const teleprompter=document.getElementById("alLiveTeleprompter");
  if(teleprompter){teleprompter.hidden=!isMentorSession();teleprompter.onclick=()=>openTeleprompter();}
  const minimize=document.getElementById("alLiveMinimize");if(minimize)minimize.onclick=()=>{const s=document.getElementById("alLiveStage");if(s)s.hidden=true;};
  const leave=document.getElementById("alLiveLeave");if(leave)leave.onclick=leaveRoom;
  const mic=document.getElementById("alLiveMic");if(mic)mic.onclick=async()=>{if(!roomClient)return;const enabled=!roomClient.localParticipant.isMicrophoneEnabled;await roomClient.localParticipant.setMicrophoneEnabled(enabled);};
  const cam=document.getElementById("alLiveCam");if(cam)cam.onclick=async()=>{if(!roomClient)return;const enabled=!roomClient.localParticipant.isCameraEnabled;await roomClient.localParticipant.setCameraEnabled(enabled);};
  const share=document.getElementById("alLiveShare");if(share)share.onclick=async()=>{if(!roomClient)return;const enabled=!roomClient.localParticipant.isScreenShareEnabled;await roomClient.localParticipant.setScreenShareEnabled(enabled);};
  const notes=document.getElementById("alLiveNotes"),script=document.getElementById("alLiveScript"),status=document.getElementById("alLiveNotesStatus");
  if(notes&&script){
    getAlLiveNotes(session.uid).then(data=>{if(notes)notes.value=data.notes||"";if(script)script.value=data.script||"";}).catch(()=>{});
    const save=document.getElementById("alLiveSaveNotes");if(save)save.onclick=async()=>{try{await saveAlLiveNotes(session.uid,{notes:notes.value,script:script.value});if(status)status.textContent="Salvo."; }catch(e){if(status)status.textContent=e.message||"Erro ao salvar."; }};
  }
}

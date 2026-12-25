/**
 * Chat da Arquitetura de Legado — coletivo por sala + privado mentor/mentorando.
 * Memberships são provisionadas exclusivamente pelo Cloudflare Worker.
 */
import { getDatabase, ref, query, orderByChild, limitToLast, onChildAdded, onValue, push, set } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { app, auth, MENTOR_UID } from "../../firebase/firebase-config.js";
import { session, isMentorSession } from "./auth.js";

const DATABASE_URL = "https://hub-akasha-default-rtdb.firebaseio.com";
const db = getDatabase(app, DATABASE_URL);
let stops = [];

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function stopListeners() {
  stops.forEach(stop => { try { stop(); } catch {} });
  stops = [];
}
function messageNode(message, mine) {
  const item = document.createElement("article");
  item.className = "al-chat-message" + (mine ? " mine" : "");
  const head = document.createElement("header");
  const author = document.createElement("strong");
  author.textContent = message.name || "Participante";
  const time = document.createElement("time");
  time.textContent = Number.isFinite(Number(message.ts)) ? new Date(Number(message.ts)).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}) : "";
  head.append(author,time);
  const body = document.createElement("p");
  body.textContent = message.text || "";
  item.append(head,body);
  return item;
}
function watchMessages(path, list) {
  list.innerHTML = '<p class="al-chat-muted">Carregando mensagens…</p>';
  const q = query(ref(db,path),orderByChild("ts"),limitToLast(100));
  let first = true;
  const stop = onChildAdded(q,snap => {
    if(first){list.innerHTML="";first=false;}
    const message=snap.val()||{};
    list.appendChild(messageNode(message,message.uid===session.uid));
    list.scrollTop=list.scrollHeight;
  },error=>{
    list.innerHTML='<p class="al-chat-error">Não foi possível carregar esta conversa. Verifique a autorização do Realtime Database.</p>';
    console.warn("[AL chat]",error);
  });
  stops.push(stop);
}
async function sendMessage(path,input,status,button) {
  const text=String(input.value||"").trim();
  if(!text)return;
  if(text.length>1000){status.textContent="A mensagem pode ter no máximo 1.000 caracteres.";return;}
  const user=auth.currentUser;
  if(!user){status.textContent="Sua sessão expirou. Entre novamente.";return;}
  button.disabled=true;
  try{
    const node=push(ref(db,path));
    await set(node,{uid:user.uid,name:String(session.name||user.displayName||user.email||"Participante").slice(0,80),text,ts:Date.now()});
    input.value="";
    status.textContent="";
  }catch(error){
    status.textContent="Não foi possível enviar. Confira sua conexão e o acesso à sala.";
    console.error("[AL chat send]",error);
  }finally{button.disabled=false;input.focus();}
}
function conversationPanel(title,path) {
  const panel=document.createElement("section");
  panel.className="al-chat-panel";
  const heading=document.createElement("div");heading.className="al-chat-panel-head";
  const h=document.createElement("h4");h.textContent=title;
  const hint=document.createElement("small");hint.textContent="Mensagens visíveis somente aos participantes autorizados.";
  heading.append(h,hint);
  const list=document.createElement("div");list.className="al-chat-messages";
  const form=document.createElement("form");form.className="al-chat-compose";
  const input=document.createElement("textarea");input.rows=2;input.maxLength=1000;input.placeholder="Escreva uma mensagem…";input.required=true;
  const actions=document.createElement("div");actions.className="al-chat-compose-actions";
  const status=document.createElement("span");status.className="al-chat-status";
  const button=document.createElement("button");button.type="submit";button.className="tool-btn";button.textContent="Enviar";
  actions.append(status,button);form.append(input,actions);
  form.addEventListener("submit",e=>{e.preventDefault();sendMessage(path,input,status,button);});
  panel.append(heading,list,form);
  watchMessages(path,list);
  return panel;
}
function chatStyles() {
  if(document.getElementById("alChatStyles"))return;
  const style=document.createElement("style");style.id="alChatStyles";
  style.textContent=`
  .al-chat-wrap{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin:22px 0 10px;max-width:980px}
  .al-chat-panel{border:1px solid #493a54;border-radius:14px;background:#17121f;padding:14px;min-width:0}
  .al-chat-panel-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px}
  .al-chat-panel-head h4{margin:0;font:500 22px 'Cormorant Garamond',Georgia,serif;color:#f4e8d1}
  .al-chat-panel-head small,.al-chat-muted{font-size:11px;color:#b7aabd}
  .al-chat-messages{height:230px;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:8px;border-radius:9px;background:#100d16}
  .al-chat-message{max-width:88%;align-self:flex-start;padding:8px 10px;border:1px solid #493a54;border-radius:10px;background:#211a2a;overflow-wrap:anywhere}
  .al-chat-message.mine{align-self:flex-end;background:#30243a;border-color:#80633d}
  .al-chat-message header{display:flex;gap:12px;align-items:center;justify-content:space-between}
  .al-chat-message strong{font-size:11px;color:#dfc48a}.al-chat-message time{font-size:9px;color:#a99bad}
  .al-chat-message p{margin:5px 0 0;font-size:13px;line-height:1.45;white-space:pre-wrap}
  .al-chat-compose{display:grid;gap:8px;margin-top:10px}.al-chat-compose textarea{width:100%;resize:vertical;box-sizing:border-box;background:#100d16;color:#fff;border:1px solid #594866;border-radius:9px;padding:10px;font:inherit}
  .al-chat-compose-actions{display:flex;align-items:center;justify-content:space-between;gap:10px}.al-chat-status,.al-chat-error{font-size:11px;color:#e4ad9b}
  .al-chat-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0}.al-chat-tabs button{border:1px solid #695676;background:#211a2a;color:#eee4f2;border-radius:999px;padding:8px 13px;cursor:pointer}.al-chat-tabs button[aria-selected=true]{border-color:#c9a65a;color:#f1d99d}
  .al-chat-people{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}.al-chat-people button{border:1px solid #594866;background:#211a2a;color:#f5eadb;border-radius:9px;padding:8px 10px;cursor:pointer}
  .al-chat-people button[aria-pressed=true]{border-color:#c9a65a}
  `;
  document.head.appendChild(style);
}
export async function mountAlLiveChat(roomId) {
  stopListeners();
  const host=document.getElementById("alLiveChat");
  if(!host)return;
  chatStyles();
  host.innerHTML="";
  const groupPath="alLiveRooms/"+roomId+"/messages";
  const group=conversationPanel("Chat coletivo · "+(roomId==="al-vip"?"VIP":"Essencial em Grupo"),groupPath);
  host.appendChild(group);
  const privateWrap=document.createElement("div");privateWrap.className="al-chat-wrap";
  const title=document.createElement("h4");title.textContent="Conversa privada com o mentor";title.style.cssText="font:500 22px 'Cormorant Garamond',Georgia,serif;margin:8px 0;color:#f4e8d1";
  privateWrap.appendChild(title);
  if(isMentorSession()){
    const people=document.createElement("div");people.className="al-chat-people";
    const selected=document.createElement("div");selected.className="al-chat-private-selected";
    privateWrap.append(people,selected);host.appendChild(privateWrap);
    const stop=onValue(ref(db,"privateChatsByMentor/"+MENTOR_UID),snap=>{
      const entries=Object.entries(snap.val()||{}).sort((a,b)=>String(a[1]?.name||a[0]).localeCompare(String(b[1]?.name||b[0])));
      people.innerHTML="";
      if(!entries.length){people.innerHTML='<span class="al-chat-muted">As conversas privadas aparecerão aqui quando cada mentorando acessar sua sala pela primeira vez.</span>';return;}
      entries.forEach(([uid,meta])=>{
        const btn=document.createElement("button");btn.type="button";btn.textContent=meta?.name||meta?.email||uid;
        btn.addEventListener("click",()=>{
          people.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed","false"));btn.setAttribute("aria-pressed","true");
          stopListeners();
          selected.innerHTML="";
          selected.appendChild(conversationPanel("Privado · "+(meta?.name||"Mentorando"),"privateChats/mentor_"+uid+"/messages"));
          // Keep the room's group listener active as well.
          watchMessages(groupPath,group.querySelector(".al-chat-messages"));
        });
        people.appendChild(btn);
      });
    },error=>{people.textContent="Não foi possível listar as conversas privadas.";console.warn(error);});
    stops.push(stop);
  }else{
    const uid=session.uid;
    privateWrap.appendChild(conversationPanel("Sua conversa privada com o mentor","privateChats/mentor_"+uid+"/messages"));
    host.appendChild(privateWrap);
  }
}
export function unmountAlLiveChat(){stopListeners();}

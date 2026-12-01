(function(){
  "use strict";
  if(document.getElementById("ah-concierge")) return;

  const LOGO="https://res.cloudinary.com/dcbarseus/image/upload/v1771197016/IMG_20260104_135834_828_etfko2.png";
  const WA="5571983448621";
  const CAPTURE_API="https://jsonmxbuzagmwuucruem.supabase.co/functions/v1/akasha-chat-leads";
  const CAPTURE_PUBLIC_KEY="sb_publishable_cZOBLAGhZVoJ5w8aZxfHjQ_3zZbr-II";
  const SALES_CORE=import("/al/central/shared/akasha-sales-core.js?v=20261201-sales-v2").catch(()=>null);

  const root=document.createElement("div");
  root.id="ah-concierge";
  root.innerHTML=`
    <section class="ah-panel" role="dialog" aria-modal="false" aria-label="Conversa com a Akasha Hub">
      <header class="ah-head">
        <span class="ah-avatar"><img src="${LOGO}" alt="Logo Akasha Hub"></span>
        <span class="ah-headcopy"><strong>Akasha Hub</strong><small>Vamos direto ao que você precisa.</small></span>
        <button class="ah-close" type="button" aria-label="Fechar conversa">×</button>
      </header>
      <div class="ah-progress" aria-label="Progresso da conversa"><span></span></div>
      <div class="ah-chat" aria-live="polite" aria-relevant="additions"></div>
      <div class="ah-foot">Seus dados só serão enviados após sua autorização.</div>
    </section>
    <button class="ah-launcher" type="button" aria-label="Conversar com a Akasha Hub" aria-expanded="false"><img src="${LOGO}" alt=""></button>`;
  document.body.appendChild(root);

  const chat=root.querySelector(".ah-chat");
  const progress=root.querySelector(".ah-progress span");
  const answers={goal:"",name:"",business:"",segment:"",instagram:"",stage:"",challenge:"",outcome:"",whatsapp:"",availability:""};
  let step=0,started=false,visitorToken="",conversationId="",capturePromise=null;
  let captureQueue=Promise.resolve(),selectedProblems=[],suggestedCapabilities=[];

  function ensureCapture(){
    if(!capturePromise){
      visitorToken=crypto.randomUUID();
      capturePromise=fetch(CAPTURE_API,{
        method:"POST",
        headers:{"Content-Type":"application/json","apikey":CAPTURE_PUBLIC_KEY,"Authorization":"Bearer "+CAPTURE_PUBLIC_KEY},
        body:JSON.stringify({action:"start",visitor_token:visitorToken,source_path:location.pathname,referrer:document.referrer||""})
      }).then(async response=>{
        const data=await response.json().catch(()=>({}));
        if(!response.ok||!data.id) throw new Error(data.error||"capture_start_failed");
        conversationId=data.id;
        return true;
      }).catch(error=>{
        console.debug("[Akasha Concierge] Captura indisponível:",error?.message||error);
        capturePromise=null;
        return false;
      });
    }
    return capturePromise;
  }

  function captureAnswer(key,value){
    captureQueue=captureQueue.then(async()=>{
      if(!await ensureCapture()) return;
      const response=await fetch(CAPTURE_API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"answer",id:conversationId,visitor_token:visitorToken,key,value})});
      if(!response.ok) throw new Error("answer_capture_"+response.status);
    }).catch(error=>console.debug("[Akasha Concierge] Resposta não registrada:",error?.message||error));
    return captureQueue;
  }

  function completeCapture(){
    captureQueue=captureQueue.then(async()=>{
      if(!await ensureCapture()) return;
      const response=await fetch(CAPTURE_API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"complete",id:conversationId,visitor_token:visitorToken,consent:true})});
      if(!response.ok) throw new Error("conversation_complete_"+response.status);
    }).catch(error=>console.debug("[Akasha Concierge] Conclusão não registrada:",error?.message||error));
    return captureQueue;
  }

  function open(){
    root.classList.add("ah-open");
    root.querySelector(".ah-launcher").setAttribute("aria-expanded","true");
    if(!started){started=true;welcome();}
    setTimeout(scroll,40);
  }
  function close(){
    root.classList.remove("ah-open");
    root.querySelector(".ah-launcher").setAttribute("aria-expanded","false");
  }
  root.querySelector(".ah-launcher").addEventListener("click",open);
  root.querySelector(".ah-close").addEventListener("click",close);
  function scroll(){chat.scrollTop=chat.scrollHeight;}

  function bot(message,done){
    const row=document.createElement("div");
    row.className="ah-line";
    row.innerHTML='<span class="ah-mini"><img src="'+LOGO+'" alt=""></span>';
    const bubble=document.createElement("div");
    bubble.className="ah-bubble";
    bubble.innerHTML=message;
    row.appendChild(bubble);
    chat.appendChild(row);
    scroll();
    if(done) done();
  }
  function user(value){
    const row=document.createElement("div");
    row.className="ah-line ah-user";
    const bubble=document.createElement("div");
    bubble.className="ah-bubble";
    bubble.textContent=value;
    row.appendChild(bubble);
    chat.appendChild(row);
    scroll();
  }
  function choices(items,callback){
    const wrap=document.createElement("div");
    wrap.className="ah-options";
    items.forEach(item=>{
      const b=document.createElement("button");
      b.type="button";b.className="ah-option";b.textContent=item;
      b.addEventListener("click",()=>{
        wrap.remove();user(item);callback(item);
      });
      wrap.appendChild(b);
    });
    chat.appendChild(wrap);scroll();
  }
  function input(placeholder,key,opts){
    const settings=opts||{};
    const wrap=document.createElement("div");
    wrap.className="ah-entry";
    const field=document.createElement(settings.multiline?"textarea":"input");
    if(field.tagName==="INPUT") field.type=settings.type||"text";
    field.placeholder=placeholder;field.maxLength=settings.max||500;
    field.setAttribute("aria-label",placeholder);
    const send=document.createElement("button");
    send.className="ah-send";send.type="button";send.textContent="Enviar";
    function submit(){
      const value=field.value.trim();
      if(!value){field.focus();return;}
      wrap.remove();user(value);answers[key]=value;captureAnswer(key,value);next();
    }
    send.addEventListener("click",submit);
    field.addEventListener("keydown",e=>{
      if(e.key==="Enter"&&!settings.multiline){e.preventDefault();submit();}
    });
    wrap.append(field,send);chat.appendChild(wrap);field.focus();scroll();
  }
  function optionalInput(prompt,placeholder,key){
    bot(prompt,()=>{
      choices(["Escrever uma resposta","Pular esta etapa"],choice=>{
        if(choice==="Pular esta etapa"){next();}
        else input(placeholder,key,{multiline:true,max:500});
      });
    });
  }
  function setProgress(){progress.style.width=Math.round((step/5)*100)+"%";}
  function next(){step++;setProgress();ask();}

  function welcome(){
    bot("Olá! Vamos entender rapidamente como a Akasha Hub pode ajudar. São poucas etapas e você pode pular o que não souber.",()=>{
      ask();
    });
  }

  async function problemPicker(){
    bot("Quais situações mais se aproximam do que você precisa resolver? Pode marcar mais de uma.",async()=>{
      const core=await SALES_CORE;
      const problemMap=core?.PROBLEM_MAP||[];
      if(!problemMap.length){
        optionalInput("Conte em poucas palavras o que você precisa melhorar ou construir.","Escreva aqui...","challenge");
        return;
      }
      const wrap=document.createElement("div");
      wrap.className="ah-problem-picker";
      const search=document.createElement("input");
      search.className="ah-problem-search";search.type="search";
      search.placeholder="Buscar uma situação...";
      search.setAttribute("aria-label","Buscar uma situação");
      wrap.appendChild(search);
      const list=document.createElement("div");list.className="ah-problem-list";
      const selected=new Set(selectedProblems);
      function render(){
        list.innerHTML="";
        const q=search.value.trim().toLocaleLowerCase("pt-BR");
        problemMap.forEach((category,index)=>{
          const matches=category.items.filter(item=>!q||item[0].toLocaleLowerCase("pt-BR").includes(q)||category.category.toLocaleLowerCase("pt-BR").includes(q));
          if(!matches.length)return;
          const group=document.createElement("details");
          group.className="ah-problem-group";group.open=!!q||index===0;
          const summary=document.createElement("summary");
          summary.textContent=category.category+" ("+matches.length+")";
          group.appendChild(summary);
          matches.forEach(item=>{
            const label=document.createElement("label");label.className="ah-problem-item";
            const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.checked=selected.has(item[0]);
            const text=document.createElement("span");text.textContent=item[0];
            checkbox.addEventListener("change",()=>{
              if(checkbox.checked)selected.add(item[0]);else selected.delete(item[0]);
              count.textContent=selected.size+" selecionada(s)";
              proceed.disabled=selected.size===0;
            });
            label.append(checkbox,text);group.appendChild(label);
          });
          list.appendChild(group);
        });
      }
      const footer=document.createElement("div");footer.className="ah-problem-footer";
      const count=document.createElement("span");count.textContent=selected.size+" selecionada(s)";
      const footerActions=document.createElement("div");footerActions.className="ah-problem-actions";
      const skip=document.createElement("button");skip.type="button";skip.className="ah-skip";skip.textContent="Não sei por onde começar";
      const proceed=document.createElement("button");proceed.type="button";proceed.className="ah-primary";proceed.textContent="Continuar";proceed.disabled=selected.size===0;
      proceed.addEventListener("click",()=>{
        selectedProblems=[...selected];
        answers.challenge=selectedProblems.join("; ");
        captureAnswer("challenge",answers.challenge);
        wrap.remove();
        user(selectedProblems.length+" situação(ões) selecionada(s)");
        suggestedCapabilities=core.getProblemCapabilitySuggestions(selectedProblems).slice(0,5);
        if(suggestedCapabilities.length){
          const names=suggestedCapabilities.map(cap=>cap.name);
          bot("<strong>Frentes que podemos avaliar:</strong><ul class='ah-suggestion-list'>"+names.map(name=>"<li>"+escapeHtml(name)+"</li>").join("")+"</ul><small>São possibilidades iniciais. A recomendação final depende de entender seu contexto.</small>");
        }
        next();
      });
      skip.addEventListener("click",()=>{selectedProblems=[];answers.challenge="Ainda não sei por onde começar";captureAnswer("challenge",answers.challenge);wrap.remove();user(answers.challenge);next();});
      footerActions.append(skip,proceed);footer.append(count,footerActions);wrap.append(list,footer);
      search.addEventListener("input",render);
      render();chat.appendChild(wrap);scroll();
    });
  }

  function ask(){
    switch(step){
      case 0:
        bot("O que você quer melhorar ou construir?",()=>choices([
          "Meu negócio ou empresa","Minha presença e comunicação digital",
          "Um projeto, produto ou serviço novo","Minha organização financeira",
          "Ainda estou tentando entender"
        ],value=>{answers.goal=value;captureAnswer("goal",value);next();}));
        break;
      case 1:
        problemPicker();
        break;
      case 2:
        optionalInput("Quer acrescentar algum contexto? Por exemplo: sua área, seu projeto ou o resultado que gostaria de alcançar.","Em uma ou duas frases...","outcome");
        break;
      case 3:
        bot("Como podemos chamar você?",()=>input("Seu nome","name",{max:80}));
        break;
      case 4:
        bot("Qual WhatsApp com DDD para continuarmos?",()=>input("(DDD) 9 0000-0000","whatsapp",{type:"tel",max:25}));
        break;
      default:
        finish();
    }
  }

  function finish(){
    progress.style.width="100%";
    bot("Obrigado, "+escapeHtml(answers.name)+". Já temos um ponto de partida para uma conversa objetiva.",()=>{
      const consent=document.createElement("div");
      consent.className="ah-consent";
      consent.innerHTML='<label><input type="checkbox"> <span>Autorizo a Akasha Hub a usar estas informações para entrar em contato comigo.</span></label>';
      chat.appendChild(consent);
      const actions=document.createElement("div");actions.className="ah-actions";
      const send=document.createElement("button");send.type="button";send.className="ah-primary";send.textContent="Continuar pelo WhatsApp";
      const details=document.createElement("a");details.className="ah-secondary";details.href="/leituracall/";details.textContent="Conhecer a sessão";
      send.addEventListener("click",()=>{
        if(!consent.querySelector("input").checked){
          consent.style.color="#a22";
          consent.querySelector("span").textContent="Marque a autorização para continuar.";
          return;
        }
        const msg=[
          "Olá! Quero conversar com a Akasha Hub.",
          "Nome: "+answers.name,
          "O que procuro: "+answers.goal,
          "Situações que quero resolver: "+(answers.challenge||"Não informado"),
          "Contexto: "+(answers.outcome||"Não informado"),
          "WhatsApp: "+answers.whatsapp,
          "Frentes iniciais para avaliar: "+(suggestedCapabilities.map(cap=>cap.name).join(", ")||"A definir na conversa")
        ].join("\n");
        completeCapture();
        window.open("https://wa.me/"+WA+"?text="+encodeURIComponent(msg),"_blank","noopener");
      });
      actions.append(send,details);chat.appendChild(actions);scroll();
    });
  }

  function escapeHtml(value){
    return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
})();

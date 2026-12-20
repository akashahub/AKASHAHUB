/* Link de acesso à Central Editorial Akasha TV. Preserva a biblioteca de teleprompters existente. */
(function(){
  function addEntry(){
    var nav=document.querySelector(".nav-layers")||document.querySelector(".teleprompt-nav");
    if(!nav||document.querySelector("[data-akasha-tv-entry]"))return;
    var a=document.createElement("a");
    a.href="/al/teleprompt/akasha-tv/";
    a.className="ghost";
    a.textContent="✦ Akasha TV · Central Editorial";
    a.setAttribute("data-akasha-tv-entry","true");
    a.style.cssText="background:#211b2b;border:1px solid #b99a60;color:#f5e8ce;font-weight:700";
    nav.prepend(a);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",addEntry);else addEntry();
})();
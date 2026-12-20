import { isMentorSession } from "./auth.js";

/**
 * AF Plataforma 2.0 — navegação inferior mobile.
 * Usa o mesmo evento de navegação já consumido pelo app.js.
 * Não cria rotas, não altera permissões e não substitui a sidebar desktop.
 */
const ITEMS = [
  { view: "dashboard", label: "Jornada", icon: "⌂" },
  { view: "tools", label: "Ferramentas", icon: "◈" },
  { view: "call", label: "Encontros", icon: "◎" },
  { view: "profile", label: "Perfil", icon: "○" }
];

function mount() {
  if (document.getElementById("af20MobileNav")) return;
  const style = document.createElement("style");
  style.textContent = `
    .af20-mobile-nav{display:none}.af20-mobile-nav[hidden]{display:none!important}
    @media(max-width:760px){
      #appShell.show .af20-mobile-nav{position:fixed;z-index:900;left:10px;right:10px;bottom:max(9px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:7px;border:1px solid rgba(214,180,93,.22);border-radius:17px;background:rgba(15,11,22,.94);backdrop-filter:blur(18px);box-shadow:0 12px 38px #0008}
      #appShell.show .af20-mobile-nav button{display:flex;min-width:0;min-height:51px;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:11px;background:transparent;color:#a99eb4;font:600 9px Inter,sans-serif;cursor:pointer}
      #appShell.show .af20-mobile-nav button span:first-child{font:400 19px/1 system-ui,sans-serif}
      #appShell.show .af20-mobile-nav button[aria-current="page"]{background:rgba(169,130,214,.16);color:#eadcf8}
      #appShell.show .af20-mobile-nav button:focus-visible{outline:2px solid #d6b45d;outline-offset:2px}
      html.af20-mobile-nav-visible #appShell.show .main{padding-bottom:86px}
    }
    @media(prefers-reduced-motion:reduce){.af20-mobile-nav *{transition:none!important}}
  `;
  document.head.appendChild(style);
  const nav = document.createElement("nav");
  nav.className = "af20-mobile-nav";
  nav.id = "af20MobileNav";
  nav.setAttribute("aria-label", "Navegação principal");
  nav.innerHTML = ITEMS.map((item, index) => `
    <button type="button" data-af20-view="${item.view}" ${index === 0 ? 'aria-current="page"' : ""}>
      <span aria-hidden="true">${item.icon}</span><span>${item.label}</span>
    </button>`).join("");
  document.body.appendChild(nav);
  nav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-af20-view]");
    if (!button) return;
    const view = button.dataset.af20View;
    nav.querySelectorAll("button").forEach((item) => item.removeAttribute("aria-current"));
    button.setAttribute("aria-current", "page");
    window.dispatchEvent(new CustomEvent("af:phase-navigate", { detail: { view } }));
  });

  const shell = document.getElementById("appShell");
  const syncVisibility = () => {
    const visible = !!shell?.classList.contains("show") && !isMentorSession();\n    nav.hidden = !visible;\n    document.documentElement.classList.toggle("af20-mobile-nav-visible", visible);
  };
  if (shell) new MutationObserver(syncVisibility).observe(shell, { attributes: true, attributeFilter: ["class"] });
  syncVisibility();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
else mount();

// Phones and touch screens: long menus scroll inside the window with a fade while more is below, and Save, Undo, Redo,
// the view buttons, the view-cube arrows and the status-bar controls are 44 px targets (the cube arrows sit around the
// cube without overlapping, inside the window).
const MENUS = "#menu-export, #menu-theme, #simple-more";
const CSS = `
/* A wrapping toolbar can leave Open/Export at the left edge. Its old
   right-aligned absolute popup then extended hundreds of pixels offscreen.
   Fit in the actual viewport, not in the narrow button's menu-wrap. */
:root :is(#menu-export, #menu-theme).viewport-fit {
  position: fixed; right: auto; bottom: auto; box-sizing: border-box;
  width: max-content; min-width: min(230px, var(--menu-room, 100vw));
  max-width: min(420px, var(--menu-room, calc(100vw - 16px)));
  overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;
}
:root #menu-theme.viewport-fit { min-width: min(270px, var(--menu-room, 100vw)); }
:root :is(#menu-export, #menu-theme) button { overflow-wrap: anywhere; }
:root :is(#menu-export, #menu-theme) button small { min-width: 0; overflow-wrap: anywhere; }
.menu-close-row { display: none; }
@media (max-width: 860px), (max-height: 500px) and (pointer: coarse) {
  :root :is(#menu-export, #menu-theme).viewport-fit { max-width: min(360px, var(--menu-room, calc(100vw - 16px))); }
  :root :is(#menu-export, #menu-theme) .menu-close-row { position: sticky; top: -5px; z-index: 1; display: flex; align-items: center; gap: 8px; justify-content: space-between; padding: 2px 6px; background: var(--panel); border-bottom: 1px solid var(--line); }
  :root :is(#menu-export, #menu-theme) .menu-close-row button { width: auto; min-height: 44px; padding: 8px; font-weight: 600; }
  :root :is(#menu-export, #menu-theme) > button { min-height: 44px; }
}

:is(#menu-export, #menu-theme, #simple-more).more-below::after { content: ""; display: block; position: sticky; bottom: -5px; height: 40px; margin-top: -40px; pointer-events: none; background: linear-gradient(to bottom, color-mix(in srgb, var(--panel) 0%, transparent), var(--panel)); }
#simple-more.more-below::after { bottom: -14px; }
:root #menu-theme { max-height: calc(100vh - 46px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 20px); max-height: calc(100dvh - 46px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 20px); }
/* The Partwise original's stylesheet sits in <body>, after this one: every rule starts with :root so it wins by specificity, not by order */
@media (pointer: coarse) {
 :root .topbar :is(#btn-save, #btn-projects, #btn-undo, #btn-redo) { min-height: 44px; justify-content: center; }
 /* 44 px wide as well in Simple; Original's phone bar has no room for that (Export would wrap onto a new row) */
 html[data-face="simple"] #app:is([data-mode="beginner"], [data-mode="advanced"]) .topbar :is(#btn-save, #btn-projects, #btn-undo, #btn-redo) { min-width: 44px; }
 :root .viewport { --cube: 96px; --nav-top: calc(40px + var(--cube) + 42px); }
 :root :is(.viewcube, .cube-arrows) { top: 40px; right: 40px; }
 /* the cube is drawn 96 px wide (an inline size from its renderer, which beat the Partwise original's 72 px phone rule): hold it to the size its arrows sit around, so it covers no more of the model than needed; picking measures the drawn size */
 :root .viewcube { width: var(--cube) !important; height: var(--cube) !important; }
 :root :is(.cube-arrow, .cube-roll) { width: 44px; height: 44px; box-sizing: border-box; }
 :root .cube-arrow { font-size: 13px; line-height: 44px; }
 :root .cube-roll { padding: 9px; }
 :root .cube-arrow.l { left: -36px; top: calc((var(--cube) - 44px) / 2) !important; }
 :root .cube-arrow.r { right: -36px; top: calc((var(--cube) - 44px) / 2) !important; }
 :root .cube-arrow.u { top: -36px; left: calc((var(--cube) - 44px) / 2) !important; }
 :root .cube-arrow.d { bottom: -36px; left: calc((var(--cube) - 44px) / 2) !important; }
 :root .cube-roll.ccw { left: -36px; top: -36px; }
 :root .cube-roll.cw { right: -36px; top: -36px; }
 /* the view buttons: one column under the cube; on a short screen it scrolls inside itself instead of running under the bottom edge
    (wrapping into more columns would cover the model) */
 :root .navbtns { top: var(--nav-top); gap: 2px; max-height: calc(100% - var(--nav-top) - 8px); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; scrollbar-width: none; }
 :root .navbtns button { min-width: 44px; min-height: 44px; }
}
/* status-bar controls are 44 px on a touch tablet (its bar is already 56 px tall) and in Simple on a phone, where the bar grows to fit them;
   Original keeps its compact 28 px phone bar, like its top bar (Architect's panels are laid out against it) */
@media (pointer: coarse) and (min-width: 601px) {
 :root .status :is(#unit-toggle, #snap-toggle, #snap-more, select, .busy-btn) { min-height: 44px; }
 :root .status .busy-btn { min-width: 44px; height: auto; }
}
@media (pointer: coarse) and (max-width: 600px) {
 html[data-face="simple"] #app:is([data-mode="beginner"], [data-mode="advanced"]) > .status { height: auto; min-height: 28px; }
 html[data-face="simple"] #app:is([data-mode="beginner"], [data-mode="advanced"]) > .status :is(#unit-toggle, #snap-toggle, #snap-more, select, .busy-btn) { min-height: 44px; }
 html[data-face="simple"] #app:is([data-mode="beginner"], [data-mode="advanced"]) > .status .busy-btn { min-width: 44px; height: auto; }
}
@media (pointer: coarse) and (max-width: 860px) { :root .viewport { --cube: 72px; } }
/* the one-line first-visit card on a phone stops short of the moved cube and its left arrow (40 + 72 + 36 px, plus a gap) */
@media (pointer: coarse) and (max-width: 560px) { :root .try-simple { right: 156px; } }
/* a phone's small lesson panel (left: 8 px) stops short of the cube and its arrows: 40 + 72 + 36 px from the right edge, plus gaps */
@media (pointer: coarse) and (max-width: 699px) { :root .tut-panel.mini { width: calc(100vw - 170px); } }
/* Simple on a touch tablet: the view sits between the 80 px rail and the shape panel, the lesson panel starts 10 px into it */
@media (pointer: coarse) and (min-width: 641px) and (max-width: 860px) { html[data-face="simple"]:has(#app[data-mode="beginner"]) .tut-panel.mini { max-width: calc(100vw - 236px - 90px - 148px - 8px); } }
@media (pointer: coarse) and (min-width: 861px) and (max-width: 1100px) { html[data-face="simple"]:has(#app[data-mode="beginner"]) .tut-panel.mini { max-width: calc(100vw - 236px - 90px - 172px - 8px); } }
/* Simple on a phone: keep them clear of the panel buttons at the foot of the view, and of the collapsed shape sheet under them */
@media (pointer: coarse) and (max-width: 640px) {
 html[data-face="simple"] #app[data-mode="beginner"] .navbtns { max-height: calc(100% - var(--nav-top) - 56px); }
 html[data-face="simple"]:not([data-simple-hide~="panel"]) #app[data-mode="beginner"] .work:has(> #simple-panel.has-selection:not(.expanded)) .navbtns { max-height: calc(100% - var(--nav-top) - 112px); }
}
`;

export function initPhoneFit() {
  if (document.getElementById("phonefit-css")) return;
  const style = document.createElement("style");
  style.id = "phonefit-css"; style.textContent = CSS; document.head.append(style);
  const menus = [...document.querySelectorAll(MENUS)];
  const probe = document.createElement("div");
  probe.style.cssText = "position: fixed; visibility: hidden; pointer-events: none; padding-bottom: env(safe-area-inset-bottom, 0px)";
  document.body.append(probe);
  const update = (menu) => menu.classList.toggle("more-below", menu.scrollHeight - menu.clientHeight - menu.scrollTop > 2);
  const phone = matchMedia("(max-width: 640px)");
  const topbarMenus = menus.filter(menu => menu.id !== "simple-more");
  const trigger = menu => document.getElementById(menu.id === "menu-export" ? "btn-export" : "btn-theme");
  const topbar = document.querySelector(".topbar");
  for (const menu of topbarMenus) {
    menu.classList.add("viewport-fit");
    const button = trigger(menu);
    button?.setAttribute("aria-controls", menu.id);
    const row = document.createElement("div");
    row.className = "menu-close-row";
    const title = document.createElement("strong");
    title.textContent = menu.id === "menu-export" ? "Open / Export" : "Settings";
    const close = document.createElement("button");
    close.type = "button"; close.textContent = "Close";
    close.addEventListener("click", () => { menu.hidden = true; button?.focus(); });
    row.append(title, close); menu.prepend(row);
  }
  const visibleBottom = () => (window.visualViewport ? visualViewport.height + visualViewport.offsetTop : innerHeight);
  const cap = (menu) => {
    if (!menu.getClientRects().length) return;
    if (menu.id === "simple-more") {
      if (!phone.matches) { update(menu); return; } // wider, Simple places it beside the rail with its own inline sizes
      // on a phone it is anchored at its foot above the tool strip: when a keyboard covers that foot (typing in Find a tool), lift it above the keyboard
      menu.style.bottom = ""; menu.style.maxHeight = "";
      const r = menu.getBoundingClientRect(), bottom = visibleBottom() - 4;
      if (r.bottom > bottom + 0.5) {
        const top = menu.offsetParent ? menu.offsetParent.getBoundingClientRect().top : 0;
        menu.style.bottom = `${parseFloat(getComputedStyle(menu).bottom) + r.bottom - bottom}px`;
        menu.style.maxHeight = `${Math.max(0, Math.floor(bottom - top - 8))}px`;
      }
    } else if (menu.matches("#menu-export, #menu-theme")) {
      const vv = window.visualViewport;
      const left = (vv?.offsetLeft || 0) + 8, right = (vv?.offsetLeft || 0) + (vv?.width || innerWidth) - 8;
      const top = (vv?.offsetTop || 0) + 8;
      const bottom = visibleBottom() - (parseFloat(getComputedStyle(probe).paddingBottom) || 0) - 8;
      const anchor = trigger(menu);
      const r = anchor?.getClientRects().length ? anchor.getBoundingClientRect() : topbar?.getBoundingClientRect();
      menu.style.setProperty("--menu-room", `${Math.max(0, right - left)}px`);
      const width = menu.getBoundingClientRect().width;
      const x = Math.max(left, Math.min(right - width, (r?.right ?? right) - width));
      const y = Math.max(top, Math.min(bottom - Math.min(132, bottom - top), (r?.bottom ?? top) + 6));
      menu.style.left = `${x}px`;
      menu.style.top = `${y}px`;
      menu.style.maxHeight = `${Math.max(0, bottom - y)}px`;
    }
    update(menu);
  };
  const refresh = () => requestAnimationFrame(() => menus.forEach(cap));
  // the top bar is watched too: when it wraps or unwraps, a menu below it moves without changing size
  const observer = new ResizeObserver((entries) => requestAnimationFrame(() => entries.forEach(({ target }) => (target.matches(MENUS) ? cap(target) : menus.forEach(cap)))));
  menus.forEach((menu) => observer.observe(menu));
  // a menu that opens is capped at once: its last cap may be from another window size or bar layout
  const opened = new MutationObserver((records) => records.forEach(({ target }) => {
    if (topbarMenus.includes(target)) trigger(target)?.setAttribute("aria-expanded", String(!target.hidden));
    cap(target);
  }));
  menus.forEach((menu) => opened.observe(menu, { attributes: true, attributeFilter: ["hidden"] }));
  topbarMenus.forEach(menu => trigger(menu)?.setAttribute("aria-expanded", String(!menu.hidden)));
  if (topbar) observer.observe(topbar);
  // A pointer in Chisel's nested iframe cannot bubble to the host's
  // outside-click listener. Close the host popup when that frame gains focus.
  window.addEventListener("blur", () => setTimeout(() => {
    if (document.activeElement?.tagName === "IFRAME") topbarMenus.forEach(menu => { menu.hidden = true; });
  }, 0));
  document.addEventListener("scroll", (event) => { if (event.target.matches?.(MENUS)) update(event.target); }, true);
  document.addEventListener("input", refresh, true);
  window.addEventListener("resize", refresh);
  window.visualViewport?.addEventListener("resize", refresh);
  window.visualViewport?.addEventListener("scroll", refresh);
  refresh();
}

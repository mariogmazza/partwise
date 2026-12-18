import { VERSION, BUILD } from "./version.js";

export function showSimpleAbout(app, trigger) {
  if (document.querySelector(".modal-back")) return;
  const make = (tag, text, cls) => { const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el; };
  const back = make("div", "", "modal-back"), modal = make("div", "", "modal about"), header = make("header"), body = make("div", "", "mbody");
  modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "About Partwise CAD");
  const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } };
  const close = () => { back.remove(); trigger.focus(); };
  const x = make("button", "×", "xbtn"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.onclick = close;
  header.append(make("h2", "About Partwise CAD"), x);
  body.append(make("p", `Version ${VERSION} · build ${BUILD}`), make("p", "Free 3D design in your browser, from first shapes to real CAD and 3D printing."));
  const link = (label, href) => { const a = make("a", label); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
  const footer = make("p"); footer.append("License: AGPL-3.0. Free software, with no warranty. ", link("Licenses & source", "../licenses.html"));
  body.append(footer);
  modal.append(header, body); back.append(modal); document.body.append(back);
  back.addEventListener("click", e => { if (e.target === back) close(); });
  back.addEventListener("keydown", onKey); // on its own backdrop: an Escape from elsewhere is sent here by escapekey.js
  x.focus();
}

// Signs — Channel Letters: the OpenSign3D builder (channel letters, LED neon signs and
// laser/CNC panel cutouts) as a helper page. It runs in its own window over the app;
// the design is never changed. Added by the JumpStart 3D signage version (Mario Mazza);
// the builder's own code lives in tools/signs/ and is spliced into src/signs.html by
// tools/make_signs.py, exactly like the Neon Sign Builder's page.
import { helperPage, helperLoadingNote, helperFailText } from "./helperpages.js"; // the page loads the first time it is opened, like the Floor Planner

export function initSigns(app) {
  let frame = null;
  if (!window.__JS3D_SAVE__) window.__JS3D_SAVE__ = (filename, bytes) => app.projects.saveModel(filename, bytes);
  window.__JS3D_SIGNS_CLOSE__ = () => close();
  function open() {
    close();
    frame = document.createElement("div");
    frame.className = "flexigen signs";
    const ifr = document.createElement("iframe");
    ifr.title = "Signs — Channel Letters";
    // keys go to the builder as soon as it opens
    ifr.addEventListener("load", () => { try { ifr.contentWindow.focus(); } catch (e) {} });
    // the page arrives on first use, with Loading and Close until then; a failed download closes it with a toast and is tried again next time
    const note = helperLoadingNote(() => close());
    note.style.color = "#fff";
    ifr.style.visibility = "hidden";
    const mine = frame;
    helperPage("signs").then((html) => {
      if (frame !== mine) return;
      note.done(); ifr.style.visibility = ""; ifr.srcdoc = html;
    }, (e) => {
      if (frame !== mine) return;
      note.done(); close();
      app.toast(helperFailText("the Signs builder", e), "err");
    });
    frame.append(ifr, note);
    document.body.append(frame);
  }
  function close() { if (frame) { frame.remove(); frame = null; } }
  return { open, close, get isOpen() { return !!frame; }, get frame() { return frame && frame.querySelector("iframe"); } };
}

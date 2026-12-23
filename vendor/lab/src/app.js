// App core: wiring, modes, selection, keyboard, shared UI helpers.
// first: convert mode (a hidden copy for Class Quest) must switch off storage before anything else runs
import { CONVERT, startConvertService } from "./convertmode.js"; // the very first import, so no module reads storage before convert mode isolates it
// STEP sessions are initialized before the engine starts.
import { initStepProgress } from "./stepprogress.js";
import { initProjector } from "./projector.js";
import { initMedia } from "./media.js";
import { inflate } from "./inflate.js";
import { CREDITS, LICENSE_TEXTS } from "./licenses.js";
import { initSketch3D } from "./sketch3d.js";
import { initLathe } from "./lathe.js";
import { initCarve } from "./carve.js";
import { initStainedGlass } from "./stainedglass.js";
import { initColorLitho } from "./colorlitho.js";
// keep the upstream version and community release number separate.
import { VERSION, BUILD } from "./version.js";
const BUILD_LABEL = VERSION + " · build " + BUILD;
import { initBricks } from "./bricks.js";
// Marble Run Maker (marble.js) and Scan Studio (scanstudio.js) are dynamic imports below, so they load on first open, not at startup
import { initAcademy } from "./academyprofile.js"; // the Academy's data loads at startup; its window (academy.js with qr.js) on first open
import { initBeamSend } from "./beamsend.js";
import { initVoxel } from "./voxel.js";
import { initArch } from "./arch.js";
import { initCam } from "./cam.js";
import { initTutorials } from "./tutorials.js";
import * as THREE from "three";
import { Viewport, ViewCube } from "./viewport.js";
import { KernelClient } from "./kernelClient.js";
// the extra fonts (fonts_more.js) load on first use: morefonts.js, not an import here
import { initMoreFonts } from "./morefonts.js";
import { helperAsset, helperFailText } from "./helperpages.js";
import { extraFonts, FONT_GROUPS, FONT_NAMES } from "./fonts.js";
import { SceneSync } from "./scene.js";
import { Sketcher } from "./sketcher.js";
import { store, findBody } from "./store.js";
import { setCustomTextureSource } from "./texture.js";
setCustomTextureSource(() => ({ ...(store.doc.texImages || {}), ...((store.preview && store.preview.texImages) || {}) }));
import { el, parseLength, fmt, IS_MAC, IS_IOS, IS_IPHONE, LOW_MEMORY, watchMacLabels } from "./util.js"; // shared device memory signal
const parseLengthMM = parseLength;
import { evalExpr, exprScope } from "./params.js"; // parameters
import { getUnit, setUnit, onUnit, toU, fromU, showLen, parseLen, unitName, SNAP_SIZES } from "./units.js";
import { setThemeColors, theme, sketchStyle, SKETCH_WIDTHS, SKETCH_COLORS } from "./theme.js";
import { ICON } from "./icons.js";
import { initToolPreview } from "./toolpreview.js";
import { initMechLab } from "./mechlab.js";
import { initNotebook } from "./notebook.js";
import { initBeginner } from "./beginner.js";
import { initAdvanced } from "./advanced.js";
import { initProjects } from "./projects.js";
import { initFlexiGen } from "./flexigen.js";
import { initFloorPlan } from "./floorplan.js";
import { initMeshStep } from "./meshstep.js";
import { initSigns } from "./signs.js";
import { initNeon } from "./neon.js";
import { initLayerscape } from "./layerscape.js";
import { initCosForge } from "./cosforge.js";
import { initChisel } from "./chisel.js";
import { initMeshDetail } from "./meshdetail.js";
import { initPrinterPreview } from "./printerpreview.js"; // printer plate
import { initBridge } from "./bridge.js"; // scripting bridge
import { initRunScript } from "./runscript.js"; // run script
import { initCodeCad } from "./codecad.js"; // Code CAD
import { initChat } from "./chat.js"; // chat inside the app
import { captureShare, initShareLink } from "./sharelink.js"; // share link
captureShare(); // share link. first thing: a design link's fragment goes into memory and off the address bar, before boot() or the bridge can see it
import { initLoadUI } from "./loadui.js"; // load
import { initFineTurn } from "./fineturn.js"; // fine rotation
import { initPivot } from "./pivot.js"; // pivot
import { initDirectEdit } from "./directedit.js"; // direct edit
import { initPerfPanel } from "./perfpanel.js"; // perf panel
// insert supplier parts
import { initInsertPart } from "./insertpart.js";
import { initDropImport } from "./dropimport.js"; // drop import
import { initBackupNudge } from "./backupnudge.js"; // single-file backup reminder
import { initSimpleMode } from "./simplemode.js"; // Simple | Original switch
import { initGameStudio } from "./gamestudio.js";
import { initChatBuilder } from "./chatbuilder.js";
import { initFeatureLabels } from "./featurelabels.js";
import { initXRay } from "./xray.js";
import { initToolSearch } from "./toolsearch.js";
import { openFlowers } from "./flowerui.js";

/* global __WASM_PARTS__ */
const WASM_PARTS = typeof __WASM_PARTS__ !== "undefined" ? __WASM_PARTS__ : [{ url: "occt.wasm.gz", gz: true }];

const $ = (id) => document.getElementById(id);

export const app = {
  mode: "beginner",
  sel: [],
  clipboard: null,
  snapOn: true,
  objectSnap: true,
  faceSnap: true, // face snap
  gridStep() { const v = +app.snapSize(); return app.snapOn && v > 0 ? v : 0; }, // move step. the last chosen size, even while the list shows Off · free
  snapSize() { return snapPick[getUnit()]; }, // move step
  moveStep() { return app.gridStep() || 0.01; }, // move step. free movement lands on 0.01 mm
  // Arrow keys move things the way they look on screen, whatever the camera angle: Left/Right
  // along the world axis (X or Y) closest to the screen's left-right, Up/Down along the ground
  // axis that points "up the screen" (or straight up, Z, when looking from the side), and
  // Ctrl/Cmd + Up/Down always lifts or lowers (Z). Returns a world step of length `step`.
  arrowDelta(e, step) {
    const q = app.vp.camera.quaternion;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const ground = (v) => { const ax = Math.abs(v.x) >= Math.abs(v.y) ? new THREE.Vector3(Math.sign(v.x) || 1, 0, 0) : new THREE.Vector3(0, Math.sign(v.y) || 1, 0); return ax; };
    const k = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : -1;
    // Left/Right: the ground axis closest to the screen's across direction
    const R = ground(right);
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") return R.multiplyScalar(k * step);
    if (e.ctrlKey || e.metaKey) return new THREE.Vector3(0, 0, k * step);
    // looking from the side: Up/Down go up and down
    const upG = new THREE.Vector3(up.x, up.y, 0);
    if (Math.abs(fwd.z) < 0.42 || upG.length() < 0.2) return new THREE.Vector3(0, 0, Math.sign(up.z || 1) * k * step);
    // otherwise the other ground axis (never the same one as Left/Right, even at a 45° view),
    // pointing the way "up the screen" goes
    const U = R.x ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    if (U.dot(upG) < 0) U.negate();
    return U.multiplyScalar(k * step);
  },
  isLocked(id) { const b = findBody(store.doc, id); return !!(b && b.locked); },
};

// The hosted app loads worker.js and the engine as separate files; the
// downloadable single-file version embeds both in the page instead.
function engineSources() {
  const w = document.getElementById("wp-worker-src"), b = document.getElementById("wp-occt");
  if (w && b) {
    const bin = atob(b.textContent.trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { workerType: "classic", workerUrl: URL.createObjectURL(new Blob([w.textContent], { type: "text/javascript" })), parts: [{ bytes: bytes.buffer, size: bytes.length }] };
  }
  return { parts: WASM_PARTS.map((p) => ({ ...p, url: new URL(p.url, location.href).href })), workerUrl: new URL("worker.js", location.href) };
}

function boot() {
  $("mode-beginner").onclick = () => app.switchMode("beginner");
  $("mode-advanced").onclick = () => app.switchMode("advanced");
  $("mode-chisel").onclick = () => app.switchMode("chisel");
  $("mode-arch").onclick = () => app.switchMode("arch");
  const vpEl = $("viewport");
  let vp;
  // webgl. A browser with WebGL off (or a headless one without a GPU driver) used to leave the splash up with no word; say what is wrong instead.
  try { vp = app.vp = new Viewport(vpEl); } catch (e) {
    // only when WebGL really is missing (a probe fails or the error names it); any other error is not ours to disguise
    const probe = document.createElement("canvas");
    const hasGl = !!(probe.getContext("webgl2") || probe.getContext("webgl"));
    if (hasGl && !/WebGL/i.test(String(e && e.message))) throw e;
    console.error("WebGL is unavailable:", e);
    const msg = document.getElementById("loading-msg"), bar = document.querySelector("#loading .sp-bar");
    if (msg) msg.textContent = "WebGL is unavailable in this browser, so Partwise CAD cannot draw its 3D view. Turn on hardware acceleration in the browser settings, or try another browser.";
    if (bar) bar.style.display = "none";
    return;
  }
  // a bold origin marker: where the X (red) and Y (green) axes cross
  {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0)]);
    const ring = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x18202a, size: 12, sizeAttenuation: false, depthTest: false, transparent: true }));
    const dot = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd34d, size: 7, sizeAttenuation: false, depthTest: false, transparent: true }));
    ring.renderOrder = 20; dot.renderOrder = 21;
    app.originMarker = new THREE.Group();
    app.originMarker.add(ring, dot);
    vp.overlay.add(app.originMarker);
  }
  app.cube = new ViewCube(vpEl, vp, (name) => vp.setView(name, name === "home" ? app.scene.allBox() : null));
  const load = initLoadUI(app); // load
  // stage panel lives beside the viewport status UI.
  app.stepProgress = initStepProgress(app);
  const kernel = (app.kernel = new KernelClient({
    ...engineSources(),
    onProgress: (m) => load.progress(m, WASM_PARTS.reduce((s, p) => s + (p.size || 0), 0)), // load
    // geometry progress is separate from engine download progress.
    onBuildProgress: (m) => app.stepProgress.progress(m),
    onReady: () => { load.ready(); app.status(); }, // load. no hold: the splash is already gone
    onResults: () => {
      app.scene.refresh(); app.stepProgress.reconcile(); app.status(); app.onBuilt && app.onBuilt();
      app.advanced && app.advanced.showBuildErrors();
      // frame the design once its first meshes arrive
      if (app.needFit && !app.scene.busy()) { app.needFit = false; const b = app.scene.allBox(); if (!b.isEmpty()) app.vp.fit(b); }
    },
    onFail: (msg) => { app.stepProgress.clear(); load.fail(msg); }, // load
  }));
  kernel.onBusy = () => app.status();
  kernel.onSlowFallback = () => app.toast("This device ran short of memory for a second geometry engine, so slow bodies now build one after another in the main engine. Other changes wait until they finish.");
  for (const [k, b] of extraFonts()) kernel.addAsset("font:" + k, "font", b);
  app.moreFonts = initMoreFonts(app, { helperAsset, helperFailText }); // extra fonts on first use
  kernel.start();
  const scene = (app.scene = new SceneSync(vp, kernel));
  scene.onNotes = (b, notes) => { notes = notes.filter((n) => !n.startsWith("ℹ")); if (notes.length) app.toast(`${b.name}: ${notes.join(" ")}`, "err"); };
  vp.zoomTargets = () => scene.meshes();
  app.sketcher = new Sketcher(app);
  scene.onRefresh = () => { app.onSceneRefresh && app.onSceneRefresh(); app.plateView && app.plateView.update(); }; // printer plate. overhang shading follows the shapes
  // a shape's size and position boxes need its finished geometry: show them once it arrives
  let drawnKey; // fix. redraw when a new mesh lands, not only when the position boxes are missing
  app.onSceneRefresh = () => {
    if (app.mode !== "beginner" || app.sel.length !== 1 || app.command || app.sketcher.active) return;
    const insp = $("inspector"), key = scene.views.get(app.sel[0])?.key; // fix
    if (insp && !insp.hidden && key && key !== drawnKey) { drawnKey = key; setTimeout(() => app.refreshUI("geometry"), 0); } // fix
  };

  // on small screens the side panels start tucked away (toggle from the toolbar)
  if (window.matchMedia("(max-width: 860px)").matches) { $("shapes").classList.add("collapsed"); $("browser").classList.add("collapsed"); }
  app.pivot = initPivot(app); // pivot. before the two modes: both draw and use it
  app.beginner = initBeginner(app);
  app.advanced = initAdvanced(app);
  app.directEdit = initDirectEdit(app, { vp, scene }); // direct edit. click or drag a finished sketch's shape to extrude it
  if (IS_IOS) document.documentElement.classList.add("ios");
  if (IS_MAC) document.documentElement.classList.add("mac");
  // iPhone / iPad: a pinch on the panels would zoom the whole page out of shape (the 3D view has its own pinch)
  if (IS_IOS) document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
  watchMacLabels(document.body);
  window.__JS3D_INFLATE__ = inflate; // helper tools (Mesh to STEP, FlexiGen) borrow it on older Safari
  app.media = initMedia(app);
  app.projector = initProjector(app);
  app.projects = initProjects(app);
  app.tutorials = initTutorials(app);
  app.sketch3d = initSketch3D(app);
app.lathe = initLathe(app);
app.carve = initCarve(app);
app.stainedGlass = initStainedGlass(app);
app.colorLitho = initColorLitho(app);
// match the static splash before the app loads.
{ const sv = document.getElementById("sp-ver"); if (sv) sv.textContent = "Version " + BUILD_LABEL; }
app.bricks = initBricks(app);
// load the studio on its first open, sharing one import across clicks.
let marbleLoading;
app.openMarble = async () => {
  try {
    marbleLoading ??= import("./marble.js").then(({ initMarble }) => (app.marble = initMarble(app)));
    (await marbleLoading).open();
  } catch (error) {
    marbleLoading = undefined;
    app.toast("Could not open Marble Run Maker: " + error.message, "err");
  }
};
// Scan Studio (the JumpStart original 3.0.8.6, ~67 KB gzipped) loads on its first open, the same way. app.scanStudio stays
// an object with open() so the original's call sites work; load() hands tests the studio itself (null until then: app.scanStudio.studio).
let scanLoading, scanStudio = null;
app.scanStudio = {
  load: () => (scanLoading ??= import("./scanstudio.js").then(({ initScanStudio }) => (scanStudio = initScanStudio(app)))),
  async open() {
    try { (await app.scanStudio.load()).open(); }
    catch (error) { scanLoading = undefined; app.toast("Could not open Scan Studio: " + error.message, "err"); }
  },
  close: () => scanStudio && scanStudio.close(),
  get isOpen() { return !!scanStudio && scanStudio.isOpen; },
  get studio() { return scanStudio; },
};
app.academy = initAcademy(app, { docName: () => store.doc.name }); // open(), home() and report() load the window the first time (one shared import, a toast on failure)
app.beamSend = initBeamSend(app);
app.voxel = initVoxel(app);
  // Save makes a new version (v1, v2...); the number shows next to the name
  app.onVersion = () => app.refreshUI && app.refreshUI("version");
  $("btn-save").onclick = () => app.projects.saveVersion();
  $("btn-tutorials").onclick = () => app.tutorials.open();
  $("btn-tutorials-menu").onclick = () => { $("menu-export").hidden = true; app.tutorials.open(); }; // phone entry
  $("btn-import-menu").onclick = () => { $("menu-export").hidden = true; app.insertFile("any"); }; // import in the file menu
  app.flexigen = initFlexiGen(app);
  app.floorplan = initFloorPlan(app);
  app.meshstep = initMeshStep(app);
  app.neon = initNeon(app);
  app.signs = initSigns(app);
  app.layerscape = initLayerscape(app);
  app.cosforge = initCosForge(app);
  app.flowers = { open: () => openFlowers(app) };
  app.chisel = initChisel(app);
  app.gameStudio = initGameStudio(app);
  app.toolSearch = initToolSearch(app);
  app.arch = initArch(app);
  app.labels = initFeatureLabels(app, app.vp, app.scene);
  app.xray = initXRay(app, app.vp, app.scene);
  app.chatBuilder = initChatBuilder(app);
  app.cam = initCam(app);
  app.plateView = initPrinterPreview(app); // printer plate. Printer plate… in the Settings menu, overhang shading

  store.on((kind) => {
    const doc = store.view;
    // explain pictures discarded by the shared load guard.
    if (kind === "load" && store.droppedUnsafeMedia) app.toast("Left out a picture that could not be used safely.");
    // keep the selection valid
    app.sel = app.sel.filter((id) => findBody(doc, id));
    if (app.sketcher.active && !doc.sketches.some((s) => s.id === app.sketcher.active)) app.exitSketch();
    scene.state.hideSketch = app.sketcher.active;
    app.kernel.keepAlso = store.preview ? new Set(store.doc.bodies.map((b) => b._key).filter(Boolean)) : null; // STEP parts (#173). while a preview is open, the saved bodies' meshes stay too (baseOf reads them)
    // a picked face belongs to the design as it was: after a change it's dropped
    if (app.selFace && app.selFace.doc !== store.doc) { app.selFace = null; scene.state.faces = new Map(); }
    scene.sync(doc);
    // replacement and Undo remove sessions without waiting for a poll.
    if (kind === "load") app.stepProgress.clear(); else app.stepProgress.reconcile();
    // a command can show its own picks as the selection (Combine's target)
    scene.setSelected(app.command && app.command.sceneSel ? app.command.sceneSel() : app.sel);
    if (app.sketcher.active) app.sketcher.redraw();
    app.refreshUI(kind);
    if (kind === "change") app.projects.changed(kind);
    if (kind === "load") {
      app.needFit = store.doc.bodies.length > 0; // empty designs keep the view as it is
      // a design opens in the mode it was made in
      app.setMode(store.doc.mode || "beginner", true);
      // shapes already built this session bring no build result, so frame now; left armed, the next edit would throw the camera back
      if (app.needFit && !scene.busy()) { app.needFit = false; const b = scene.allBox(); if (!b.isEmpty()) vp.fit(b); }
    }
  });

  // top bar
  $("btn-undo").onclick = () => app.undo();
  $("btn-redo").onclick = () => app.redo();
  $("docname").addEventListener("change", (e) => {
    const v = e.target.value.trim() || "Untitled";
    store.update((d) => { d.name = v; }, "Rename");
  });
  $("docname").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); e.stopPropagation(); });
  $("nav-home").onclick = () => vp.setView("home", app.mode === "arch" ? app.arch.box() : scene.allBox());
  $("nav-fit").onclick = () => app.fit();
  $("nav-ortho").onclick = (e) => { vp.useOrtho = !vp.useOrtho; e.currentTarget.setAttribute("aria-pressed", vp.useOrtho); vp.request(); };
  app.setLighting = (on, quiet) => { vp.setRealistic(on); $("nav-light").setAttribute("aria-pressed", !!on); if (!quiet) savePrefs(); };
  $("nav-light").onclick = () => app.setLighting(!vp.realistic);
  app.setAppearances = (on, quiet) => { app.scene.state.appearance = !!on; $("nav-appear").setAttribute("aria-pressed", !!on); const c = document.getElementById("ap-show"); if (c) c.checked = !!on; app.scene.refresh(); if (!quiet) savePrefs(); };
  $("nav-appear").onclick = () => app.setAppearances(app.scene.state.appearance === false);
  $("nav-sketches").onclick = (e) => {
    scene.showSketches = !scene.showSketches;
    e.currentTarget.setAttribute("aria-pressed", scene.showSketches);
    scene.syncSketches(store.view);
    if (app.command && app.command.refreshOk) app.command.refreshOk(); // why OK is off. an open tool's "why" line follows Show sketches
  };
  // move step. one list: Off · free, or a step size (picking one turns snapping on)
  $("snap").onchange = () => { const v = $("snap").value; if (+v > 0) { snapPick[getUnit()] = v; gridFromSnap(); app.setSnap(true, app.snapOn); } else app.setSnap(false); savePrefs(); };
  $("snap").setAttribute("aria-label", "Snap step"); // move step
  $("snap").title = "Snap step: how far a drag or an arrow key moves a shape. Off · free moves freely (to 0.01 mm). Shift+S turns snapping on or off."; // move step
  // mm / inch switch, always in the status bar: changes every readout and typed value
  $("unit-toggle").onclick = () => setUnit(getUnit() === "in" ? "mm" : "in");
  initFineTurn(app); // fine rotation
  initPerfPanel(app); // perf panel
  initDropImport(app); // drop import. a model file dropped anywhere on the page opens like the Import button
  // insert supplier parts
  app.insertPart = initInsertPart(app);
  // the top bar wraps to two rows on a narrow screen; Chisel and the Lathe message start below its real height
  new ResizeObserver(() => document.documentElement.style.setProperty("--topbar-h", document.querySelector(".topbar").offsetHeight + "px")).observe(document.querySelector(".topbar"));
  onUnit(() => {
    fillSnapSizes();
    $("unit-toggle").textContent = unitName();
    app.sketcher.unitChanged && app.sketcher.unitChanged();
    if (app.command && app.command.render) app.command.render();
    if (app.mode === "beginner" && app.beginner) app.beginner.refresh("units");
    if (app.mode === "advanced" && app.advanced && app.advanced.refresh) app.advanced.refresh("units");
    app.status && app.status();
    savePrefs();
    vp.request();
    app.toast(getUnit() === "in" ? "Units: inches. The design itself doesn't change." : "Units: millimetres. The design itself doesn't change.");
  });
  $("snap-toggle").onclick = () => app.setSnap(!app.snapOn);
  $("snap-toggle").title = "Grid snapping on or off (Shift+S). Snap to ▴ chooses grid and / or objects.";
  $("snap-obj").onclick = () => app.setObjectSnap(!app.objectSnap);
  // the Snap to menu: grid and / or objects & bodies
  const smenu = $("snap-menu"), smore = $("snap-more");
  const syncSnapMenu = () => { $("snap-grid-chk").checked = app.snapOn; $("snap-obj-chk").checked = app.objectSnap; $("snap-face-chk").checked = app.faceSnap; /* face snap */ };
  // Reposition an open menu when the viewport changes (rotation, resize).
  // Clamp to both edges so a former wide-screen anchor never clips controls.
  const positionSnapMenu = () => {
    if (smenu.hidden) return;
    const r = smore.getBoundingClientRect(), menu = smenu.getBoundingClientRect();
    const right = Math.max(8, Math.min(innerWidth - r.right, innerWidth - menu.width - 8));
    const bottom = Math.max(8, Math.min(innerHeight - r.top + 8, innerHeight - menu.height - 8));
    smenu.style.right = right + "px";
    smenu.style.bottom = bottom + "px";
  };
  smore.onclick = (e) => {
    e.stopPropagation(); smenu.hidden = !smenu.hidden; smore.setAttribute("aria-expanded", !smenu.hidden); syncSnapMenu();
    positionSnapMenu();
  };
  window.addEventListener("resize", positionSnapMenu);
  $("snap-grid-chk").onchange = (e) => app.setSnap(e.target.checked);
  $("snap-obj-chk").onchange = (e) => app.setObjectSnap(e.target.checked);
  $("snap-face-chk").onchange = (e) => app.setFaceSnap(e.target.checked); // face snap
  window.addEventListener("pointerdown", (e) => { if (!smenu.hidden && !smenu.contains(e.target) && !smore.contains(e.target)) { smenu.hidden = true; smore.setAttribute("aria-expanded", "false"); } });
  app.syncSnapMenu = syncSnapMenu;
  // the sketch palette's snap checkbox drives the same setting
  Object.defineProperty(app.sketcher, "snapOn", { get: () => app.snapOn, set: (v) => app.setSnap(v) });
  // theme menu
  const tmenu = $("menu-theme");
  $("btn-theme").onclick = () => { tmenu.hidden = !tmenu.hidden; if (!tmenu.hidden) app.syncMeshDetailUI(); }; // mesh detail
  // Help: tool previews (a short animation after resting on a tool for three seconds)
  app.toolPreview = initToolPreview(app);
  // the Project Notebook: beside the design in every mode
  app.notebook = initNotebook(app);
  app.mechlab = initMechLab(app);
  $("btn-notebook").addEventListener("click", () => app.notebook.toggle());
  // (the Notebook button sits at the left of the status bar, in Beginner and Advanced)
  // (older browsers without overflow: clip) the page never stays scrolled sideways
  for (const sc of [document.body, document.documentElement]) sc.addEventListener("scroll", () => { if (sc.scrollLeft || sc.scrollTop) { sc.scrollLeft = 0; sc.scrollTop = 0; } }, { passive: true });
  const tpBtn = $("tm-previews");
  const syncTp = () => tpBtn && tpBtn.setAttribute("aria-checked", app.toolPreview.on ? "true" : "false");
  syncTp();
  if (tpBtn) tpBtn.addEventListener("click", (e) => { e.stopPropagation(); app.toolPreview.set(!app.toolPreview.on); syncTp(); app.toast(app.toolPreview.on ? "Tool previews on: rest the pointer on a tool for three seconds to see what it does." : "Tool previews off."); });
  tmenu.addEventListener("click", (e) => { const b = e.target.closest("button"); const t = b?.dataset.theme, pf = b?.dataset.perf, md = b?.dataset.detail, ly = b?.dataset.layout, dv = b?.dataset.device; if (t) { app.setTheme(t); tmenu.hidden = true; } else if (md) { app.setMeshDetail(md); tmenu.hidden = true; } else if (pf) { app.setPerf(pf); tmenu.hidden = true; } else if (ly) { app.setLayout(ly); tmenu.hidden = true; } else if (dv) { app.setTabletMode(!app.tabletOn); tmenu.hidden = true; } }); // mesh detail (md)
  window.addEventListener("pointerdown", (e) => { if (!tmenu.hidden && !tmenu.contains(e.target) && !e.target.closest("#btn-theme")) tmenu.hidden = true; });
  // sketch line width and colour (the menu stays open so choices can be compared)
  const hex = (n) => "#" + n.toString(16).padStart(6, "0");
  $("sk-widths").append(...SKETCH_WIDTHS.map(([k, label, w]) => el("button", { "data-skw": k, role: "menuitemradio", title: label + " sketch lines", onclick: (e) => { e.stopPropagation(); app.setSketchStyle({ width: k }); } }, el("i", { style: { height: Math.max(1, w) + "px", opacity: w < 1 ? 0.7 : 1 } }), label.replace("Extra thick", "Extra"))));
  $("sk-colors").append(...SKETCH_COLORS.map(([k, label, c]) => el("button", { "data-skc": k, role: "menuitemradio", class: c == null ? "sk-theme" : "", title: label + (c == null ? " (follows Light, Dark or High contrast)" : ""), "aria-label": label, onclick: (e) => { e.stopPropagation(); app.setSketchStyle({ color: k }); } }, el("span", { style: c == null ? {} : { background: hex(c) } }))));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (app.themePref === "system") app.setTheme("system"); });
  $("btn-keys").onclick = () => app.showShortcuts();
  // Full screen, like a video player's. Esc stays with the tools: where the browser allows it the
  // Esc key is kept for the app (hold Esc to leave), and the highlighted button always goes back.
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsSync = () => {
    const on = !!fsEl();
    document.documentElement.classList.toggle("is-full", on);
    $("btn-full").setAttribute("aria-pressed", on);
    $("btn-full").title = on ? "Exit full screen (back to normal size)" : "Full screen";
    if (!on) { document.querySelector(".fs-tip")?.remove(); try { navigator.keyboard && navigator.keyboard.unlock(); } catch (e) {} }
  };
  // iPhone has no full screen for web pages (Add to Home Screen gives the full screen there)
  if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) $("btn-full").hidden = true;
  document.addEventListener("fullscreenchange", fsSync);
  document.addEventListener("webkitfullscreenchange", fsSync);
  app.toggleFullscreen = async () => {
    if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const root = document.documentElement;
    try {
      if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: "hide" });
      else { root.webkitRequestFullscreen(); await new Promise((r) => setTimeout(r, 250)); if (!fsEl()) throw new Error("no"); }
    } catch (e) { app.toast(IS_MAC || IS_IOS ? "Safari didn't allow full screen here. Try the downloaded Partwise CAD file, or Safari's View › Enter Full Screen." : "Your browser didn't allow full screen here. Try the downloaded Partwise CAD file, or your browser's own full-screen key (F11).", "err"); return; }
    let escKept = false;
    try { if (navigator.keyboard && navigator.keyboard.lock) { await navigator.keyboard.lock(["Escape"]); escKept = true; } } catch (e) {}
    const tip = el("div", { class: "fs-tip", role: "status" },
      el("div", { html: escKept
        ? "<b>Full screen.</b> Esc still works for your tools. To go back to normal size, click the blue <b>Exit full screen</b> button at the top, or hold Esc for a moment."
        : "<b>Full screen.</b> To go back to normal size, click the blue <b>Exit full screen</b> button at the top. In this browser, Esc also leaves full screen." }),
      el("button", { onclick: () => tip.remove() }, "Got it"));
    document.querySelector(".fs-tip")?.remove();
    document.body.append(tip);
    // point the tip at the button
    requestAnimationFrame(() => {
      const r = $("btn-full").getBoundingClientRect(), tr = tip.getBoundingClientRect();
      const right = Math.max(8, innerWidth - r.right - 8);
      tip.style.top = r.bottom + 10 + "px"; tip.style.right = right + "px";
      tip.style.setProperty("--ax", Math.max(10, Math.min(tr.width - 22, innerWidth - right - (r.left + r.width / 2) - 6)) + "px");
    });
    setTimeout(() => tip.remove(), 9000);
  };
  $("btn-full").onclick = () => app.toggleFullscreen();
  $("btn-about").onclick = () => app.showAbout();
  loadPrefs();
  app.simple = initSimpleMode(app); // Simple | Original switch (after the prefs, before the design opens)
  vp.onContext = (e) => app.contextMenu && app.contextMenu(e);
  // Tablet & Pencil mode: a two-finger tap undoes, a three-finger tap redoes
  vp.onFingerTap = (n) => { if (n === 2) app.undo(); else if (n >= 3) app.redo(); };

  document.addEventListener("keydown", onKey);
  app.escapeLayer = initEscapeKey(app); // Escape and dialogs. Escape closes the dialog or menu in front (or the 3D Print Sim) and never reaches the design behind it
  window.addEventListener("pointerdown", (e) => {
    const menu = $("menu-export");
    if (!menu.hidden && !menu.contains(e.target) && e.target.closest("#btn-export") == null) menu.hidden = true;
  });

  app.projects.start().then(() => {
    app.setMode(store.doc.mode || "beginner", true);
    vp.setView("home", scene.allBox().isEmpty() ? null : scene.allBox());
    app.refreshUI("version");
    if (CONVERT) { startConvertService(app); return; }
    window.partwiseLoaded = true;
    app.tutorials.resumeIfAny();
    app.sharelink.offer(); // share link. a design link that opened the page is offered now that the saved design is loaded
    app.backupNudge = initBackupNudge(app); // single-file backup reminder
  });
  load.hideSplash(); // load. the workspace is built: let the mouse in
}

// ------------------------------------------------------------------ modes
app.setMode = function (mode, initial) {
  if (app.mode === mode && !initial) return;
  if (app.command) app.command.cancel();
  // Chisel: sculpting in its own frame over the work area. Leaving it saves the
  // sculpts into the design as mesh bodies.
  const wasChisel = app.mode === "chisel", wasArch = app.mode === "arch";
  app.mode = mode;
  document.getElementById("app").dataset.mode = mode;
  $("mode-beginner").setAttribute("aria-pressed", mode === "beginner");
  $("mode-advanced").setAttribute("aria-pressed", mode === "advanced");
  $("mode-chisel").setAttribute("aria-pressed", mode === "chisel");
  $("mode-arch").setAttribute("aria-pressed", mode === "arch");
  if (wasArch && mode !== "arch") app.arch.leave();
  if (mode === "chisel") {
    $("inspector").hidden = true;
    document.querySelectorAll(".popover").forEach((p) => p.remove());
    app.chisel.enter();
    app.refreshUI("mode");
    return;
  }
  // Keep the UI switch synchronous, but let callers await the pending sculpt save
  // before replacing the project or exporting geometry.
  const chiselSave = wasChisel ? app.chisel.leave() : undefined;
  // Architect: its own tools and panels in the same 3D view
  if (mode === "arch") {
    document.querySelectorAll(".popover").forEach((p) => p.remove());
    app.arch.enter();
    app.refreshUI("mode");
    return chiselSave;
  }
  // panels that belong to the other mode
  $("inspector").hidden = true;
  document.querySelectorAll(".popover").forEach((p) => p.remove());
  app.vp.setGridStyle(mode === "beginner" ? "workplane" : "lines");
  app.scene.state.mode = mode;
  app.scene.showSketches = $("nav-sketches").getAttribute("aria-pressed") === "true";
  $("nav-fit").title = mode === "beginner" ? "Fit all (F)" : "Fit all (Shift+F)";
  app.scene.syncSketches(store.view);
  app.scene.refresh();
  $("browser").hidden = mode !== "advanced";
  $("shapes").hidden = mode !== "beginner";
  $("shapes-tab").hidden = mode !== "beginner";
  $("timeline").hidden = mode !== "advanced";
  app.vp.handler = app.sketcher.active ? app.sketcher.handler : mode === "beginner" ? app.beginner.handler : app.advanced.handler;
  app.refreshUI("mode");
  requestAnimationFrame(() => app.vp.resize());
  return chiselSave;
};

// The top-bar switch: change modes while working. The design remembers the
// mode it was last used in and reopens in it.
app.switchMode = function (mode) {
  if (app.mode === mode) return;
  app.setMode(mode);
  if (store.doc.mode !== mode) {
    store.doc.mode = mode;
    app.projects.changed();
  }
  if (mode !== "chisel" && mode !== "arch") app.toast(mode === "advanced" ? "Advanced mode: sketches, features and the timeline" : "Beginner mode: drag shapes, group and cut with holes");
};

// Slice (like Fusion's sketch palette option): when a sketch plane runs through a body, the part
// of the bodies between the camera and the plane is cut away (view only), so the sketch can be
// seen and drawn on. It stays on through an Extrude started from the sketch.
function planeCutsBodies(plane) {
  const P = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(...plane.n).normalize(), new THREE.Vector3(...plane.o));
  const v = new THREE.Vector3();
  for (const view of app.scene.views.values()) {
    if (!view.mesh || !view.body || view.body.hidden || view.group.visible === false) continue;
    const pos = view.mesh.geometry.attributes.position;
    if (!pos) continue;
    view.mesh.updateMatrixWorld();
    let above = false, below = false;
    const step = Math.max(1, Math.floor(pos.count / 20000));
    for (let i = 0; i < pos.count; i += step) {
      const d = P.distanceToPoint(v.fromBufferAttribute(pos, i).applyMatrix4(view.mesh.matrixWorld));
      if (d > 0.05) above = true; else if (d < -0.05) below = true;
      if (above && below) return true;
    }
  }
  return false;
}
app.sketchSlice = { on: false, auto: false, plane: null };
app.setSketchSlice = function (on) {
  const sk = app.sketcher.sketch;
  const sec = app.section;
  if (!sec) return;
  if (on && sk) {
    const only = new Map();
    for (const view of app.scene.views.values()) if (view.body) only.set(view.body.id, view.dataVer);
    app.sketchSlice = { on: true, plane: sk.plane };
    sec.set({ ref: { n: sk.plane.n, o: sk.plane.o }, d: -0.05, flip: false, hatch: false, cap: false, only, slice: true }); // just behind the plane, so the sketch draws over the cut
  } else {
    if (sec.info && sec.info.slice) sec.clear();
    app.sketchSlice = { on: false, plane: null };
  }
};
app.enterSketch = function (id) {
  app.shapeClosedTold = false; // direct edit. the "shape closed" note shows once per sketch visit
  if (app.command) app.command.cancel();
  app.select([]);
  app.sketcher.enter(id);
  app.scene.state.hideSketch = id;
  app.scene.syncSketches(store.view);
  const sk = app.sketcher.sketch;
  // turn Slice on by itself when the plane passes through a body (and no section is in use)
  if (sk && !(app.section && app.section.on && !app.section.info.slice) && planeCutsBodies(sk.plane)) app.setSketchSlice(true);
  app.refreshUI("sketch");
};
app.exitSketch = function (keepSlice = false) {
  if (!app.sketcher.active) return;
  const leaving = app.sketcher.active;
  if (!keepSlice) app.setSketchSlice(false);
  app.sketcher.exit();
  app.scene.state.hideSketch = null;
  app.scene.syncSketches(store.view);
  app.vp.handler = app.mode === "beginner" ? app.beginner.handler : app.advanced.handler;
  app.refreshUI("sketch");
  // what to do with the sketch next (Extrude it, cut it in, revolve it), one click away
  if (!keepSlice && app.mode === "advanced" && app.advanced && app.advanced.nextStep) app.advanced.nextStep(leaving);
};

// ------------------------------------------------------------------ selection
// ------------------------------------------------------------------ preferences (this browser)
// the snap sizes on offer follow the units (values stay in mm)
const snapPick = { mm: "1", in: String(25.4 / 16) };
function fillSnapSizes() {
  const sel = $("snap"), u = getUnit();
  sel.innerHTML = "";
  sel.append(el("option", { value: "0" }, "Off · free")); // move step
  for (const [v, label] of SNAP_SIZES[u]) sel.append(el("option", { value: String(v) }, label));
  snapPick[u] = [...sel.options].some((o) => o.value === snapPick[u]) ? snapPick[u] : String(SNAP_SIZES[u][u === "in" ? 2 : 3][0]);
  sel.value = app.snapOn ? snapPick[u] : "0";
  gridFromSnap();
}
function gridFromSnap() {
  const v = +app.snapSize();
  if (getUnit() === "in") { app.vp.gridUnit = "in"; app.vp.gridBase = Math.max(v, 25.4 / 64); }
  else { app.vp.gridUnit = "mm"; app.vp.gridBase = Math.max(v, 0.1) >= 1 ? 1 : 0.1; }
  app.vp.request();
}
function readPrefs() { try { return JSON.parse(localStorage.getItem("workplane.ui.v1") || "{}"); } catch (e) { return {}; } }
function savePrefs() {
  try { localStorage.setItem("workplane.ui.v1", JSON.stringify({ skw: sketchStyle.width, skc: sketchStyle.color, theme: app.themePref, layout: app.layoutPref, tablet: !!app.tabletOn, tabletPrevLayout: app.tabletPrevLayout || null, snap: app.snapOn, obj: app.objectSnap, faces: app.faceSnap, grid: snapPick.mm, gridIn: snapPick.in, lightOn: app.vp.realistic, appear: app.scene.state.appearance !== false })); } catch (e) {}
}
function loadPrefs() {
  const p = readPrefs();
  if (p.grid) snapPick.mm = p.grid;
  if (p.gridIn) snapPick.in = p.gridIn;
  fillSnapSizes();
  $("unit-toggle").textContent = unitName();
  app.objectSnap = p.obj !== false;
  app.faceSnap = p.faces !== false; // face snap
  $("snap-obj").setAttribute("aria-pressed", app.objectSnap);
  app.setSnap(p.snap !== false, true);
  app.setSketchStyle({ width: p.skw || "thin", color: p.skc || "theme" }, true);
  app.setTheme(p.theme || "system", true);
  app.setLayout(p.layout || "default", true);
  app.tabletPrevLayout = p.tabletPrevLayout || null;
  app.setTabletMode(!!p.tablet, true);
  // an iPad (or other tablet) that hasn't chosen yet: suggest Tablet & Pencil mode once
  if (p.tablet === undefined && isTablet()) setTimeout(() => app.toast("On an iPad or tablet? Turn on Tablet & Pencil mode in the Customize menu: fingers move the view, the Apple Pencil draws and picks precisely."), 4000); // Customize replaces the theme icon
  // realistic lighting starts off (faster); it stays on only for someone who turned it on themselves
  app.setLighting(p.lightOn === true, true);
  app.setAppearances(p.appear !== false, true);
  let perf = "auto"; try { perf = localStorage.getItem(PERF_KEY) || "auto"; } catch (e) {}
  app.setPerf(perf, true);
  initMeshDetail(app);
  app.vp.onSlow = onSlow;
}

app.setSnap = function (on, quiet) {
  app.snapOn = !!on;
  $("snap-toggle").setAttribute("aria-pressed", app.snapOn);
  $("snap").value = app.snapOn ? app.snapSize() : "0"; // move step. the list is never disabled; Off · free shows while snapping is off
  app.syncSnapMenu && app.syncSnapMenu();
  app.chisel && app.chisel.snapChanged && app.chisel.snapChanged();
  if (!quiet) { app.toast(app.snapOn ? "Grid snapping on" : "Grid snapping off: shapes and sketch points move freely"); savePrefs(); }
  if (app.sketcher.active) app.advanced.sketchUI("snap");
};

// snapping to other objects and bodies (corners, edge middles, centers), on its own switch
app.setObjectSnap = function (on, quiet) {
  app.objectSnap = !!on;
  $("snap-obj").setAttribute("aria-pressed", app.objectSnap);
  app.syncSnapMenu && app.syncSnapMenu();
  app.chisel && app.chisel.snapChanged && app.chisel.snapChanged();
  if (!quiet) { app.toast(app.objectSnap ? "Snapping to objects and bodies on" : "Snapping to objects and bodies off"); savePrefs(); }
};

// face snap. a dragged shape lands on the face under the pointer
app.setFaceSnap = function (on, quiet) {
  app.faceSnap = !!on;
  app.syncSnapMenu && app.syncSnapMenu();
  if (!quiet) { app.toast(app.faceSnap ? "Snapping to faces on" : "Snapping to faces off"); savePrefs(); }
};

// Performance: Normal (lightest), High or Ultra (sharpest) change only how the 3D view is drawn (pixels
// and shadow detail, the same while anything moves), never the models, tools or exports. Auto picks one for this
// computer (Chromebooks and low-memory machines start lighter) and steps down if frames come
// slowly while you work; the step is remembered on this computer.
// (saved under new names: in v1.93.6 the names ran the other way)
const PERF_KEY = "jumpstart.perfmode", PERF_AUTO_KEY = "jumpstart.perfmode.auto";
const PERF_NAMES = { normal: "Normal", high: "High", ultra: "Ultra" };
function detectPerf() {
  const ua = navigator.userAgent || "", mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  let gpu = "";
  try { const gl = app.vp.renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info"); gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) {}
  if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)) return "normal";
  // iPhone / iPad: Safari hides the memory and core count; their very sharp screens and the
  // memory limit Safari sets for a web page make the middle mode the safe start
  if (IS_IOS) return "high";
  if (mem <= 2 || cores <= 2) return "normal";
  if (/CrOS/.test(ua) || LOW_MEMORY || cores <= 4 || /Mali|PowerVR|Adreno|Intel.*(HD Graphics( [45]\d\d)?$|HD Graphics [45]\d\d|UHD Graphics 6\d\d)/i.test(gpu)) return "high"; // shared device memory signal
  return "ultra";
}
// from the sharpest to the lightest (Auto steps along this when things get slow)
const PERF_ORDER = ["ultra", "high", "normal"];
app.perfLevel = "ultra";
app.setPerf = function (pref, quiet, feedback = true) {
  if (!["auto", "normal", "high", "ultra"].includes(pref)) pref = "auto";
  app.perfPref = pref;
  let auto = null;
  try { auto = localStorage.getItem(PERF_AUTO_KEY); } catch (e) {}
  const detected = detectPerf();
  // Auto: what this computer looks like, or a lighter mode it stepped down to before
  const autoLevel = auto && PERF_ORDER.indexOf(auto) > PERF_ORDER.indexOf(detected) ? auto : detected;
  const level = pref === "auto" ? autoLevel : pref;
  app.perfLevel = level;
  app.vp.setPerf(level);
  app.chiselPerf && app.chiselPerf(level);
  app.gameStudio && app.gameStudio.setPerf && app.gameStudio.setPerf(level);
  app.labels && app.labels.refresh && app.labels.refresh();
  document.querySelectorAll("#menu-theme button[data-perf]").forEach((b) => b.setAttribute("aria-checked", b.dataset.perf === pref));
  const note = document.getElementById("perf-auto-note"); if (note) note.textContent = "now " + PERF_NAMES[autoLevel];
  if (!quiet) { try { localStorage.setItem(PERF_KEY, pref); } catch (e) {} if (feedback) app.toast(PERF_NAMES[level] + (pref === "auto" ? " (Auto)" : "") + ": " + (level === "ultra" ? "the sharpest picture, for powerful computers." : level === "high" ? "fewer pixels and lighter shadows, for most laptops and Chromebooks." : "the lightest drawing, for slower computers.")); }
};
let slowTold = false;
function onSlow() {
  const i = PERF_ORDER.indexOf(app.perfLevel);
  if (app.perfPref === "auto" && i < 2) {
    const next = PERF_ORDER[i + 1];
    try { localStorage.setItem(PERF_AUTO_KEY, next); } catch (e) {}
    app.setPerf("auto", true);
    app.toast("Switched to " + PERF_NAMES[next] + " to keep things smooth. You can change it in the Customize menu."); // Customize replaces the theme icon
  } else if (app.perfPref !== "auto" && i < 2 && !slowTold) {
    slowTold = true;
    app.toast("Things look slow on this computer. Try " + (i === 0 ? "High or Normal" : "Normal") + " in the Customize menu: " + (i === 0 ? "they draw" : "it draws") + " less, and every tool still works."); // Customize replaces the theme icon
  }
}

// Sketch lines: width and colour, everywhere sketches are drawn (Advanced, Beginner, Chisel).
app.setSketchStyle = function (patch, quiet) {
  if (patch.width && SKETCH_WIDTHS.some((x) => x[0] === patch.width)) sketchStyle.width = patch.width;
  if (patch.color && SKETCH_COLORS.some((x) => x[0] === patch.color)) sketchStyle.color = patch.color;
  document.querySelectorAll("#sk-widths button").forEach((b) => b.setAttribute("aria-checked", b.dataset.skw === sketchStyle.width));
  document.querySelectorAll("#sk-colors button").forEach((b) => b.setAttribute("aria-checked", b.dataset.skc === sketchStyle.color));
  if (app.scene) app.scene.syncSketches(store.view);
  if (app.sketcher && app.sketcher.active) app.sketcher.redraw();
  if (app.vp) app.vp.request();
  // Chisel reads the colours when its theme is (re)applied
  try { app.chiselTheme && app.chiselTheme(); } catch (e) {}
  if (!quiet) savePrefs();
};

// Layouts: where the tool bars sit. Default (top), Simplified (big labelled buttons on top), Clean
// (an icon rail on the left), Classic CAD (a labelled palette on the right) and Tablet (big tools at
// the bottom). Only CSS changes (html[data-layout]); every tool is the same in each.
const LAYOUTS = { default: "Default", simple: "Big buttons", clean: "Clean", classic: "Classic CAD", tablet: "Tablet" }; // his "Simplified" layout reads "Big buttons" beside our Simple | Original switch
app.layoutPref = "default";
app.setLayout = function (name, quiet) {
  if (!LAYOUTS[name]) name = "default";
  app.layoutPref = name;
  if (name === "default") delete document.documentElement.dataset.layout;
  else document.documentElement.dataset.layout = name;
  document.querySelectorAll("#menu-theme button[data-layout]").forEach((b) => b.setAttribute("aria-checked", b.dataset.layout === name));
  document.getElementById("ribbon-menu")?.remove();
  // the view and the panels size themselves to the new space
  requestAnimationFrame(() => { window.dispatchEvent(new Event("resize")); app.vp && app.vp.request(); });
  if (!quiet) {
    savePrefs();
    app.toast(LAYOUTS[name] + " layout: " + ({ default: "tools across the top.", simple: "bigger buttons with names.", clean: "icons down the left side (hover for names).", classic: "a tool palette down the right side.", tablet: "big tools along the bottom." })[name] + " Change it any time in the Customize menu."); // Customize replaces the theme icon
  }
};

// Tablet & Pencil mode, for iPad and other tablets (html[data-device="tablet"]): the Tablet layout
// with big touch targets, the pencil as a precise pointer and fingers for the view (viewport.js
// penMode), keys on screen (Undo, Redo, Shift, Delete, Esc, Enter, Fit), finger taps for undo and
// redo, a long press for the right-click menu, and no page zoom or text pop-ups when tapping.
function isTablet() {
  const ua = navigator.userAgent || "";
  return /iPad|Android(?!.*Mobile)|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
app.tabletOn = false;
app.setTabletMode = function (on, quiet) {
  on = !!on;
  const was = app.tabletOn;
  app.tabletOn = on;
  if (on) document.documentElement.dataset.device = "tablet";
  else delete document.documentElement.dataset.device;
  if (app.vp) { app.vp.penMode = on; if (!on) { app.vp.shiftDown = false; } }
  // the Tablet layout goes with it; turning the mode off brings back the layout from before
  if (on && !was && app.layoutPref !== "tablet") { app.tabletPrevLayout = app.layoutPref; app.setLayout("tablet", true); }
  if (!on && was && app.layoutPref === "tablet" && app.tabletPrevLayout && app.tabletPrevLayout !== "tablet") { app.setLayout(app.tabletPrevLayout, true); app.tabletPrevLayout = null; }
  const b = document.querySelector('#menu-theme button[data-device="tablet"]');
  if (b) b.setAttribute("aria-checked", on);
  tabletKeys(on);
  requestAnimationFrame(() => { window.dispatchEvent(new Event("resize")); app.vp && app.vp.request(); });
  if (!quiet) {
    savePrefs();
    app.toast(on ? "Tablet & Pencil mode: draw and pick with the Apple Pencil, move the view with your fingers (one to orbit, two to pan and zoom). Two-finger tap: undo, three-finger tap: redo, long press: menu. The keys on the left of the view stand in for a keyboard." : "Tablet & Pencil mode is off.");
  }
};
// the on-screen keys, down the left edge of the view
function tabletKeys(on) {
  let bar = document.getElementById("tabkeys");
  if (!on) { if (bar) bar.remove(); return; }
  if (bar) return;
  const vpEl = document.getElementById("viewport");
  if (!vpEl) return;
  const key = (k) => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const keys = [
    ["tk-undo", "Undo", svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'), () => app.undo()],
    ["tk-redo", "Redo", svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>'), () => app.redo()],
    ["tk-shift", "Shift: the next tap adds to the selection (tap twice to keep it on)", svg('<path d="M12 4 4 12h4v7h8v-7h4z"/>'), null],
    ["tk-del", "Delete the selection", svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'), () => key("Delete")],
    ["tk-esc", "Esc: cancel or step out", '<b>Esc</b>', () => key("Escape")],
    ["tk-ok", "Enter: OK or finish", svg('<path d="M5 12l5 5L20 7"/>'), () => { if (app.command && document.getElementById("cmd-ok")) app.submitCommand ? app.submitCommand() : document.getElementById("cmd-ok").click(); else key("Enter"); }],
    ["tk-fit", "Fit everything in the view", svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), () => app.fit()],
  ];
  bar = document.createElement("div");
  bar.id = "tabkeys"; bar.className = "tabkeys"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Keys for tablets");
  for (const [id, title, icon, fn] of keys) {
    const b = document.createElement("button");
    b.id = id; b.title = title; b.setAttribute("aria-label", title); b.innerHTML = icon;
    if (fn) b.onclick = (e) => { e.preventDefault(); fn(); };
    bar.append(b);
  }
  // Shift: one tap = for the next pick, a second tap = stays on (locked), a third = off
  const sh = bar.querySelector("#tk-shift");
  let state = 0;
  const show = () => { sh.setAttribute("aria-pressed", state > 0); sh.classList.toggle("locked", state === 2); if (app.vp) app.vp.shiftDown = state > 0; };
  sh.onclick = (e) => { e.preventDefault(); state = (state + 1) % 3; show(); };
  if (app.vp) app.vp.endShift = () => { if (state === 1) { state = 0; show(); } };
  show();
  vpEl.append(bar);
}

// Light, dark and high-contrast interface. "system" follows the device setting.
app.setTheme = function (pref, quiet) {
  app.themePref = pref;
  const name = pref === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : pref;
  document.documentElement.dataset.ui = name;
  setThemeColors(name);
  document.querySelectorAll("#menu-theme button[data-theme]").forEach((b) => b.setAttribute("aria-checked", b.dataset.theme === pref));
  if (app.vp) {
    app.vp.setGridStyle(app.mode === "beginner" ? "workplane" : "lines");
    // rebuild materials that carry theme colors
    for (const v of app.scene.views.values()) v.key = null;
    app.scene.refresh();
    app.scene.syncSketches(store.view);
    if (app.sketcher.active) app.sketcher.redraw();
  }
  if (!quiet) savePrefs();
};

// ------------------------------------------------------------------ object snapping
// While dragging, line up the moving shapes' edges and centers with other shapes.
const snapBoxCache = new Map();
const guideGroup = { g: null };
function otherBoxes(skip) {
  const out = [];
  for (const b of store.doc.bodies) {
    if (skip.has(b.id) || b.hidden) continue;
    const key = (b._key || "") + JSON.stringify(b.m);
    let c = snapBoxCache.get(b.id);
    if (!c || c.key !== key) {
      const box = app.scene.boxWithMatrix(b.id, new THREE.Matrix4().fromArray(b.m));
      c = { key, box };
      snapBoxCache.set(b.id, c);
    }
    if (c.box) out.push(c.box);
  }
  return out;
}
app.snapToObjects = function (ids, boxes, delta, axes) {
  app.clearSnapGuides();
  if (!app.objectSnap || !boxes) return { delta };
  const moving = new THREE.Box3();
  for (const id of ids) { const b = boxes.get(id); if (b) moving.union(b); }
  if (moving.isEmpty()) return { delta };
  const others = otherBoxes(new Set(ids));
  if (!others.length) return { delta };
  const mv = moving.clone().translate(delta);
  const tol = 8 * app.vp.pixelSize(mv.getCenter(new THREE.Vector3()));
  const vals = (b, k) => [b.min[k], (b.min[k] + b.max[k]) / 2, b.max[k]];
  const out = delta.clone();
  const guides = [];
  for (const k of axes) {
    let best = null;
    for (const o of others) for (const a of vals(mv, k)) for (const t of vals(o, k)) {
      const d = t - a;
      if (Math.abs(d) < tol && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, at: t, o };
    }
    if (best) { out[k] += best.d; guides.push({ k, at: best.at, o: best.o }); }
  }
  if (guides.length) {
    const fin = moving.clone().translate(out);
    const g = new THREE.Group();
    const mat = new THREE.LineDashedMaterial({ color: theme.c.hover, dashSize: 2, gapSize: 1.5, depthTest: false, transparent: true });
    for (const s of guides) {
      const both = fin.clone().union(s.o);
      let a, b;
      if (s.k === "x") { a = new THREE.Vector3(s.at, both.min.y, fin.min.z); b = new THREE.Vector3(s.at, both.max.y, fin.min.z); }
      else if (s.k === "y") { a = new THREE.Vector3(both.min.x, s.at, fin.min.z); b = new THREE.Vector3(both.max.x, s.at, fin.min.z); }
      else { const c = fin.getCenter(new THREE.Vector3()); a = new THREE.Vector3(both.min.x, c.y, s.at); b = new THREE.Vector3(both.max.x, c.y, s.at); }
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), mat);
      l.computeLineDistances();
      l.renderOrder = 30;
      g.add(l);
    }
    app.vp.overlay.add(g);
    guideGroup.g = g;
    app.vp.request();
  }
  return { delta: out };
};
app.clearSnapGuides = function () {
  if (guideGroup.g) { app.vp.overlay.remove(guideGroup.g); guideGroup.g.traverse((o) => o.geometry && o.geometry.dispose()); guideGroup.g = null; app.vp.request(); }
};

// L / R / C outside a sketch: start a sketch with that tool, as in Fusion
app.insertFile = (kind) => app.advanced.insertFile(kind);
app.startSketchTool = function (tool) {
  if (app.sketcher.active) { app.sketcher.setTool(tool); return; }
  app.advanced.createSketch({ tool });
};


// keyboard shortcuts sheet
app.showAbout = function () {
  // (an item is [bold heading, text], or a plain sentence)
  const sec = (title, items) => el("section", {}, el("h3", {}, title), el("ul", {}, ...items.map((it) => (typeof it === "string" ? el("li", {}, it) : el("li", {}, el("b", {}, it[0]), " " + it[1])))));
  const back = el("div", { class: "modal-back", onclick: (e) => { if (e.target === back) back.remove(); } });
  const logo = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16.5 12 21l9-4.5L12 12z" fill="#2d63c8"/><path d="M3 12 12 16.5 21 12 12 7.5z" fill="#6f98d8"/><path d="M3 7.5 12 12l9-4.5L12 3z" fill="#c9d3df"/></svg>';
  const modal = el("div", { class: "modal about", role: "dialog", "aria-label": "About Partwise CAD" },
    el("header", {}, el("h2", {}, "About"), el("button", { class: "xbtn", "aria-label": "Close", html: ICON.close, onclick: () => back.remove() })),
    el("div", { class: "mbody", id: "about-body" },
      // display both release numbers in About.
      el("div", { class: "ab-head", html: logo }, el("div", {}, el("b", {}, "Partwise CAD ", el("span", { class: "ab-hver" }, "Version " + BUILD_LABEL)), el("span", {}, "3D design for the browser: start simple, grow into real CAD, then 3D print it."))),
      el("div", { class: "ab-update ab-top" },
        el("button", { class: "btn", id: "ab-slow", onclick: () => app.showSlowHelp() }, "Slow bodies"),
        el("button", { class: "btn", id: "ab-tablet", title: "For iPad and other tablets: the Apple Pencil draws and picks, fingers move the view. Also in the Customize menu under Device.", onclick: (e) => { app.setTabletMode(!app.tabletOn); e.currentTarget.textContent = app.tabletOn ? "Tablet & Pencil mode: on" : "Tablet & Pencil mode: off"; } }, app.tabletOn ? "Tablet & Pencil mode: on" : "Tablet & Pencil mode: off"),
        el("a", { class: "btn", id: "ab-licenses-link", href: "../licenses.html", target: "_blank", rel: "noopener" }, "Licenses & source")),
      el("p", { class: "ab-upmsg", id: "ab-upmsg", role: "status", hidden: true }),
      sec("Four modes", [
        ["Beginner:", "drag-and-drop shapes, solids and holes, grouping, align, mirror, pattern and drop to workplane."],
        ["Advanced:", "sketch-based, parametric modeling with a feature timeline."],
        ["Chisel:", "3D sculpting with brushes, like digital clay, in Easy (big, simple tools for kids and first-timers) or Pro (30 brushes, masking, cuts and more)."],
        ["Architect:", "floor plans, walls, doors, windows and roofs for houses and buildings, a landscape with water and trees, sent to Beginner or Advanced as editable shapes (scaled to fit the build plate) or exported with the landscape."],
        ["Switch any time:", "your design carries over between modes."]]),
      sec("Beginner tools", [
        ["Shapes:", "box, cylinder, sphere, cone, pyramid, wedge, torus, tube, hemisphere, prism, text, star, heart, roof, round roof, paraboloid, gem, spring, capsule and arrow, each as a solid or a hole."],
        ["Handles:", "drag to resize, lift and rotate; press Tab to type width, depth, height and lift."],
        ["Text:", "change the font, curve it along an arc, or wrap it onto another shape's surface."],
        ["Also:", "sketch and extrude, import SVG/DXF drawings, textures, measure, lock, multi-select and the 3D Print Sim."]]),
      sec("Advanced modeling", [
        ["Sketching:", "lines, rectangles, circles, arcs, polygons, splines, text, trim, offset, dimensions and constraints (coincident, horizontal/vertical, parallel, perpendicular, tangent, concentric, equal)."],
        ["Create:", "extrude (including straight from a face), revolve, sweep, loft (any number of profiles, to a point, closed, or along a centerline), pipe, coil, mirror, primitives, construction planes."],
        ["Hole:", "simple, counterbore, countersink and tapped holes with standard screw sizes."],
        ["Threads:", "modeled ISO threads with a print offset for 3D-printed parts."],
        ["Modify:", "fillet, chamfer, offset face, shell, combine, split body, split face, pattern, move/copy, scale and align."],
        ["Decorate:", "surface textures (including your own pictures), patterns raised on or cut into flat faces, emboss or deboss text on flat and curved faces, and appearances (colors and materials)."],
        ["Inspect:", "measure distances, angles and sizes."]]),
      sec("Chisel sculpting", [
        ["Your design is there:", "bodies from Beginner and Advanced show up ready to sculpt. Sculpt, cut or move one and it becomes a sculpt; undo brings the original back. Copy sculpts a copy instead."],
        ["Brushes:", "build, clay, inflate, carve, crease, pinch, smooth, flatten, move, snakehook, twist, mask and paint, with falloff, alpha, symmetry and radial symmetry."],
        ["Stylus:", "pen pressure (Wacom, Apple Pencil, Surface Pen) changes brush size and strength; the eraser end carves."],
        ["Sketch and extrude:", "the same rectangle, circle and polygon sketch tools as Advanced, on an origin plane or a model's face, then extrude a new body, or join or cut. New bodies stay real CAD, editable in Advanced."],
        ["Move:", "exactly like Beginner: drag on the workplane with grid snapping and snap guides, size handles, lift arrow, rotation arcs, Tab to type sizes."],
        ["Cut and select:", "hole punch, lasso, box and plane cuts; window or crossing selection like the other modes. Easy mode has a simple Combine tool (join, cut away, keep the overlap)."],
        ["Files:", "sculpts show in Beginner and Advanced as meshes; export STL or OBJ (with painted colors) in millimeters."]]),
      sec("Simulate", [
        ["3D Print Sim:", "30+ printer profiles (Bambu Lab, Creality, Elegoo, Flashforge, Prusa, Snapmaker), multi-color printing with AMS-style switchers, dual nozzles and tool changers: paint faces with a filament per toolhead and watch the tool changes (changes, purge waste, prime tower), supports, layer-by-layer preview, print time, and strength maps."],
        ["Simulate:", "joints and motion, stress tests, and printed-part strength by filament and print orientation."],
        ["CosForge:", "design cosplay costumes on a mannequin built from your measurements, with themed templates you can shape, reshape with a control cage (Form), sculpt, fit, cut into printable pieces with joints, and export or add to your design."],
        ["FlexiGen:", "turn one object into a print-in-place articulated flexi model with six joint styles, then export STL or 3MF. It works on a copy, so your design is never changed."],
        ["Render:", "photo-style pictures with studio, sun, spotlight, overcast or three-point lighting, light color and direction, your own background picture, and Low to Ultra high quality, saved as PNG."]]),
      sec("Files and saving", [
        ["Export:", "STL, OBJ, 3MF and STEP: everything, or only the bodies you select. Sketches as DXF (one, or all) for laser cutters and other CAD."],
        ["Section analysis:", "in Advanced → Inspect, cut the view with a plane to see inside your design, with hatched cut faces. The design itself never changes."],
        ["Import:", "STL and 3MF meshes (repaired automatically) and STEP models in both modes, SVG and DXF drawings, and pictures to trace: drag their handles to scale, stretch and turn them, scale one from a length you know, or Auto trace a picture into outlines ready to extrude."],
        ["Drop a file:", "in Beginner or Advanced, drag an STL, 3MF, OBJ, STEP, SVG or DXF file from your computer onto the page. It opens like the Import button, and a model lands on the build plate, selected."], // drop import
        ["Mesh to STEP:", "in Advanced → Simulate, convert an STL or 3MF mesh into a STEP solid with real flat, round and curved faces, then open it in Partwise CAD to edit it with CAD tools."],
        ["Saving:", "designs are kept in this browser after every change. Save (or Ctrl+S) makes a new version each time: \"Lopez, Maria, Keychain v1\", v2, v3…, and STL and project files carry the same name and number. Optional Crash recovery keeps numbered backups (\"… autosave v1\", v2…) and offers them back if the app closes unexpectedly."]]), // the Autosave button is labelled Crash recovery
      sec("Viewing", [
        ["Lighting:", "realistic shading and shadows (sun button), light, dark or high-contrast themes, orthographic view and the view cube."],
        ["Projection & animation:", "Projector (a second window that shows your objects on black, for a projector or second screen), Media (pictures and videos on objects: facing view, wrap around, all sides or ball), and Picture to 3D model (puffs a picture's subject up into a rounded, printable solid with the picture painted on), and in Chisel: ready-made characters (people, heads, animals, aliens), textures, a History strip, and the Puppet Animator (rig, pose, keyframes up to 10 seconds, an animation library, a virtual set with your own background, MP4 export)."],
        ["Performance:", "Auto, Normal (slower computers), High (most laptops and Chromebooks) or Ultra (powerful computers, sharpest) in the Customize menu: lighter modes draw fewer pixels and simpler shadows, with every tool and export unchanged. Auto picks a mode for the computer and steps down if things get slow."], // Customize replaces the theme icon
        ["Tutorials:", "fifty-one step-by-step projects (nineteen in Beginner, twenty in Advanced, twelve in Architect, marked Easy, Proficient, Advanced or Expert, 5-15 minutes each), from a name keychain and a rocket to a chess pawn, a wall hook, a box with a drawer and a candy jar with a screw-on lid. Each step shows which tool to use, how and when, with a short animation, and ticks itself off when it's done."], // tutorials count
        ["Mesh detail:", "Normal, Fine, Extra fine or a custom level up to 32× in the Customize menu: how finely curved surfaces are divided into triangles, in the view and in STL, OBJ and 3MF exports. STEP is exact at every level. The menu shows the triangle count of your design and estimates it for other levels; above 500,000 it asks first, because building can take minutes."], // Customize replaces the theme icon
        ["Help:", "press ? for every keyboard shortcut; right-click a shape for copy, paste, duplicate and delete."]]),
      // the open-source libraries and fonts inside the app, with their licenses (they ask for this notice)
      el("section", { class: "ab-oss", id: "ab-oss" },
        el("h3", {}, "Open-source credits"),
        el("p", { class: "ab-oss-note" }, "Partwise CAD is built with these open-source libraries and fonts. Thank you to their authors."),
        el("ul", {}, ...CREDITS.map((c) => el("li", {},
          el("b", {}, c.name), c.ver ? " " + c.ver : "", ": ", c.use,
          el("div", { class: "ab-oss-meta" }, c.copy, " · License: ", c.lic, " · ", el("a", { href: c.url, target: "_blank", rel: "noopener" }, "project page")),
          c.src ? el("div", { class: "ab-oss-meta" }, c.src) : null))),
        el("details", { class: "ab-oss-texts", id: "ab-licenses" },
          el("summary", {}, "Full license texts"),
          ...[["MIT License: three.js", "mit-three"], ["MIT License: replicad", "mit-replicad"], ["MIT License: opentype.js", "mit-opentype"], ["ISC License: Flatbush", "isc"], ["GNU Lesser General Public License 2.1: Open CASCADE Technology / opencascade.js / replicad-opencascadejs", "lgpl"], ["SIL Open Font License 1.1: Poppins, Liberation, IBM Plex, Barlow", "ofl"],
            ["Apache License 2.0: Manifold", "apache-manifold"], ["Boost Software License 1.0: Clipper2 (inside Manifold)", "bsl-clipper2"]] // the two texts licenses.js adds for the mesh-boolean engine
            .map(([t, k]) => el("div", { class: "ab-lic" }, el("b", {}, t), el("pre", {}, LICENSE_TEXTS[k]))))),
      el("div", { class: "ab-update" }, el("span", { class: "ab-ver", id: "ab-ver" }, "Version " + BUILD_LABEL))));
  back.append(modal);
  document.body.append(back);
  back.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); back.remove(); } }); // closing the dialog must not change the selection or sketch tool
  modal.querySelector(".xbtn").focus();
};
app.showShortcuts = function () {
  const rows = (title, list) => el("section", { class: "keys-sec" }, el("h3", {}, title), el("dl", {}, ...list.flatMap(([k, d]) => [el("dt", {}, ...k.split(" ").map((x) => el("span", { class: "kbd" }, x))), el("dd", {}, d)])));
  const back = el("div", { class: "modal-back", onclick: (e) => { if (e.target === back) back.remove(); } });
  const modal = el("div", { class: "modal", role: "dialog", "aria-label": "Keyboard shortcuts" },
    el("header", {}, el("h2", {}, "Keyboard shortcuts"), el("button", { class: "xbtn", "aria-label": "Close", html: ICON.close, onclick: () => back.remove() })),
    el("div", { class: "mbody keys-grid" },
      rows("Sketching (both modes)", [["L", "Line"], ["R", "Rectangle (last type used; ▾ for 2-point, 3-point, center)"], ["C", "Circle"], ["A", "Arc"], ["P", "Polygon"], ["Shift T", "Text"], ["Enter / dbl-click", "Finish a spline"], ["T", "Trim"], ["D", "Dimension"], ["X", "Construction line"], ["S", "Select"], ["E", "Finish and extrude"], ["Tab", "Next typed value"], ["Esc", "Stop / finish sketch"]]),
      rows("Advanced", [["L R C", "Start a sketch with that tool"], ["Arrows", "Nudge the selection, the way it looks on screen (Ctrl ↑↓: up / down)"], ["S", "Create sketch (on the face you clicked, if any)"], ["E", "Extrude (pushes or pulls the face you clicked, if any)"], ["Press + drag a face", "In Extrude: pull it out or push it in"], ["Shift R", "Revolve"], ["Q", "Offset face (press pull)"], ["H", "Hole"], ["F", "Fillet"], ["Shift C", "Chamfer"], ["M", "Move / copy"], ["A", "Align"], ["P", "Pattern"], ["B", "Combine"], ["T", "Texture"], ["I", "Measure"], ["Shift F", "Fit all"], ["Drag right / left", "Window / crossing select"]]),
      rows("Beginner", [["L R C", "Sketch a line, rectangle or circle"], ["E", "Extrude"], ["A", "Align"], ["P", "Pattern"], ["M", "Mirror"], ["H", "Make hole"], ["S", "Make solid"], ["D", "Drop to workplane"], ["T", "Texture"], ["F", "Fit all"], ["Arrows", "Nudge by the snap step, the way it looks on screen (Shift ×10, Alt finer)"], ["Alt while dragging", "Move freely: no grid, objects or faces for a moment"], ["Ctrl ↑↓", "Lift / lower by the snap step"], [", .", "Turn 1° after a rotation arc (Shift 15°)"], ["Ctrl G", "Group (Shift: ungroup)"], ["Ctrl D", "Duplicate"], ["Tab", "Type sizes on the selected shape (Shift Tab: back)"], ["I", "Measure"]]),
      rows("Architect", [["W", "Wall (click each corner)"], ["R", "Room (drag corner to corner)"], ["E", "Raise walls"], ["D", "Door"], ["N", "Window"], ["O", "Roof"], ["G", "Floor"], ["T", "Finishes (textures, colours, patterns)"], ["L", "Landscape (ground, water, plants)"], ["S", "Simulate (weather, flood test)"], ["Arrows", "Nudge the selected roof, door or window"], ["V", "Select"], ["0-9 Enter", "While drawing a wall: type its exact length (12' 6\" or 3600)"], ["Enter", "Finish the walls you are drawing"], ["Shift", "Draw at any angle"], ["Alt", "Turn snapping off for a moment"], ["P", "Plan view / 3D"], ["X", "See-through on or off"], ["Delete", "Delete the selection"], ["Esc", "Stop drawing, back to Select"]]),
      rows("Chisel (Pro)", [["D", "Standard brush"], ["C", "Clay"], ["S", "Smooth"], ["T", "Flatten"], ["G", "Move brush"], ["N", "Snakehook"], ["Q", "Mask"], ["J", "Paint"], ["M", "Select & move"], ["[ ]", "Brush size"], ["Shift drag", "Smooth"], ["Alt drag", "Invert brush"], ["Ctrl drag", "Mask"], ["X", "Mirror X"], ["F", "Frame"], ["Drag right / left", "Window / crossing select (Select & move)"], ["Tab", "Type sizes (Select & move)"], ["R C P", "Rectangle, circle, polygon (Sketch)"], ["E", "Extrude the sketch"], ["Esc", "Cancel the shape / sketch"]]),
      ...(IS_MAC ? [rows("Mac trackpad", [["Option drag", "Orbit"], ["Option Shift drag", "Pan"], ["Pinch", "Zoom"], ["Two-finger scroll", "Zoom"], ["Control click", "Right-click menu (drag to orbit)"]])] : []),
      rows("Everywhere", [[", .", "After using a rotation arc or ring: turn 1° (Shift: 15°)"], ["Shift drag", "On a rotation arc or ring: turn by any angle (otherwise 15° steps)"], ["Turn − +", "In the status bar: turn the selected shape by the chosen step (15, 5, 1, 0.5 or 0.1°); the , and . keys use that step too"], ["Ctrl C", "Copy"], ["Ctrl V", "Paste"], ["Ctrl A", "Select all"], ["Right-click", "Copy, paste, duplicate, delete"], ["Ctrl Z", "Undo"], ["Ctrl Shift Z", "Redo"], ["Ctrl L", "Lock / unlock"], ["Ctrl S", "Save"], ["Shift S", "Snapping on / off"], ["Del", "Delete"], ["Home", "Home view"], ["?", "This list"]])));
  back.append(modal);
  document.body.append(back);
  back.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); back.remove(); } }); // closing the dialog must not change the selection or sketch tool
  modal.querySelector(".xbtn").focus();
};

// E: extrude from anywhere. From inside a sketch it finishes the sketch and
// starts the extrude with that sketch's shape picked.
app.quickExtrude = function (opts = {}) {
  const sk = app.sketcher.active;
  if (sk && app.sketcher.state) app.sketcher.done();
  if (app.command) app.command.cancel();
  if (sk) app.exitSketch(true); // keep the Slice while extruding (it ends with the command)
  app.advanced.extrude(sk ? { sketch: sk, ...opts } : {});
  if (app.sketchSlice.on && !app.command) app.setSketchSlice(false);
};
// Beginner: as soon as a sketch has a new closed shape, Extrude opens on it (already 10 mm up,
// with the big arrow); Cancel goes back to the sketch to keep drawing
app.onShapeClosed = function (skId, regionKeys) {
  // direct edit. Beginner no longer opens Extrude by itself: finish the sketch, then click the shape (or press E)
  if (app.mode === "beginner") {
    if (app.sketcher.active === skId && !app.shapeClosedTold) { app.shapeClosedTold = true; app.toast("Shape closed. Finish the sketch, then click the shape to extrude it (or press E now)."); }
    return;
  }
  if (app.mode !== "beginner" || app.sketcher.active !== skId) return;
  setTimeout(() => {
    if (app.mode !== "beginner" || app.sketcher.active !== skId) return;
    app.quickExtrude({ regionKeys, backToSketch: true });
  }, 0);
};

app.select = function (ids) {
  app.sel = [...new Set(ids)];
  app.pivot && app.pivot.selection(app.sel); // pivot. a different set of bodies starts from its middle again
  // (a face picked with the last click: forgotten when the selection changes)
  if (app.selFace) { app.selFace = null; app.scene.state.faces = new Map(); }
  app.scene.setSelected(app.sel);
  app.refreshUI("select");
};
app.selected = () => app.sel.map((id) => findBody(store.view, id)).filter(Boolean);

app.fit = function () {
  if (app.mode === "arch") { app.vp.fit(app.arch.box()); return; }
  const box = app.sel.length ? app.sel.reduce((b, id) => b.union(app.scene.bodyTightBox(id) || new THREE.Box3()), new THREE.Box3()) : app.scene.allBox();
  app.vp.fit(box.isEmpty() ? null : box);
};

app.undo = function () {
  if (app.mode === "chisel") { app.chisel.undo(); return; }
  if (app.simLock) { app.toast("Undo is off in the 3D Print Sim: it doesn't change your design."); return; }
  // one press, one step: with a tool open, Undo first closes the tool (dropping its preview);
  // the next press undoes the last step (doing both at once took two steps back)
  if (app.command) {
    const name = (document.querySelector("#cmd header h4")?.textContent || "the tool").trim();
    app.command.cancel();
    if (store.preview) store.setPreview(null);
    const top = store.undoStack[store.undoStack.length - 1];
    app.toast(`Closed ${name}.` + (top ? ` Undo again to undo ${top.label.toLowerCase()}.` : ""));
    return;
  }
  if (store.preview) { store.setPreview(null); return; }
  const l = store.undo();
  if (l) app.toast("Undid " + l.toLowerCase());
};
app.redo = function () {
  if (app.mode === "chisel") { app.chisel.redo(); return; }
  if (app.simLock) return;
  if (app.command) { app.command.cancel(); if (store.preview) store.setPreview(null); return; }
  const l = store.redo();
  if (l) app.toast("Redid " + l.toLowerCase());
};

app.refreshUI = function (kind) {
  $("btn-undo").disabled = !store.undoStack.length;
  $("btn-redo").disabled = !store.redoStack.length;
  const nameEl = $("docname");
  if (document.activeElement !== nameEl) nameEl.value = store.doc.name;
  { const v = app.projects ? app.projects.version() : 0, ve = $("docver"); ve.hidden = !v; ve.textContent = "v" + v; ve.title = v ? `Saved ${v} time${v > 1 ? "s" : ""}: the next Save makes v${v + 1}` : ""; }
  if (app.mode === "arch") app.arch.refresh(kind);
  else if (app.mode === "beginner") {
    if (app.sketcher.active) { app.advanced.sketchUI(kind); $("inspector").hidden = true; }
    else {
      // the sketch palette belongs to sketch editing only
      $("palette").hidden = true;
      app.beginner.refresh(kind);
    }
  } else app.advanced.refresh(kind);
  app.status();
};

// "Rebuilding": after a few seconds it names the body being built and how long it has taken,
// so a slow body (spiral cuts, many offset faces) shows it is still working
function busyText() {
  const k = app.kernel, b = $("busy");
  if (!b) return;
  const nameOf = (list) => list.map((it) => (store.doc.bodies.find((x) => x.id === it.id) || {}).name).filter(Boolean);
  const tm = (at) => { const s = Math.round((Date.now() - at) / 1000); return s >= 60 ? Math.floor(s / 60) + " min " + String(s % 60).padStart(2, "0") + " s" : s + " s"; };
  const parts = [];
  if (k && k.inflight && k.inflightAt && Date.now() - k.inflightAt > 4000) {
    const names = nameOf(k.inflight);
    parts.push("Building " + (names.length ? names.slice(0, 2).join(", ") + (names.length > 2 ? "…" : "") + " · " : "") + tm(k.inflightAt) + (k.queue.size ? ` · ${k.queue.size} more` : ""));
  }
  // a very slow body building in the background engine (the rest of the design is usable)
  if (k && k.slow && k.slow.inflight) {
    const names = nameOf(k.slow.inflight);
    parts.push((names.length ? names[0] : "A slow body") + " is building in the background · " + tm(k.slow.at) + (k.slow.queue.size ? ` · ${k.slow.queue.size} more` : ""));
  }
  // a hollow on a curved shape can take a minute; say so after 3 s instead of only "Rebuilding"
  if (k && k.inflight && Date.now() - (k.inflightAt || 0) >= 2900 && k.inflight.some((it) => JSON.stringify(it.node).includes('"t":"shell"'))) parts.unshift("Hollowing: on a curved shape this can take a minute");
  b.textContent = parts.length ? parts.join(" | ") : "Rebuilding";
  const slowNow = !!(k && k.slowNow && k.slowNow()) && !b.hidden;
  const st = $("busy-stop"), hp = $("busy-help");
  if (st) st.hidden = !slowNow;
  if (hp) hp.hidden = !slowNow;
  b.title = k && k.slow && k.slow.inflight ? "This body has many curved cuts or offset curved faces, so it takes several minutes the first time. It is remembered afterwards, and saved project files carry it, so it opens quickly next time." : "";
}
setInterval(() => { if (app.kernel && (app.kernel.inflight || (app.kernel.slow && app.kernel.slow.inflight))) busyText(); }, 1000);
// a very slow body: Stop, and tips for making it quicker
setTimeout(() => {
  const st = $("busy-stop"), hp = $("busy-help");
  if (st) st.onclick = () => { app.kernel.stopSlow(); app.toast("Stopped. That body isn't shown until it is built: open the design again (or change the body) to build it."); };
  if (hp) hp.onclick = () => app.showSlowHelp();
}, 0);
app.showSlowHelp = () => {
  const tips = [
    ["Why it's slow:", "every curved cut (sweep, twisted sweep, loft, revolve) and every curved face you Offset is one heavy calculation for the geometry engine, and they are done one after another. A body with 5 spiral cuts plus 24 offset spiral faces is about 30 of them."],
    ["It only happens once:", "the built body is remembered in this browser, and a project file saved after it has built carries it, so the design then opens in a few seconds, on any computer. Let it finish once, then Save."],
    ["Making clearance between moving parts:", "try Advanced Modify → Clearance before offsetting many curved faces: it cuts the other part, grown by the gap, out in one step. On very complex free-form parts (like spiral cuts) the engine may not be able to grow the part; Clearance then says so, and offsetting the faces is the way."],
    ["Fewer, simpler features:", "offset a few big faces rather than many small ones; pattern a cut rather than making each copy by hand; fillet or shell before adding spiral cuts, not after; and keep twisted sweeps to the turns you need."],
    ["Keep working meanwhile:", "a very slow body builds in a second engine, so the rest of the design can be changed while it builds. Stop ends it; opening the design again starts it again."],
  ];
  const box = document.createElement("div");
  box.className = "modal-back"; box.id = "slow-help";
  box.innerHTML = '<div class="modal" role="dialog" aria-label="Slow bodies" style="max-width:560px"><header style="display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--line-2)"><h3 style="margin:0;flex:1;font:600 16px/1 var(--f-label);letter-spacing:.08em;text-transform:uppercase">Slow bodies</h3><button class="xbtn" aria-label="Close">✕</button></header><div style="padding:12px 16px 16px;display:flex;flex-direction:column;gap:9px;font-size:13px;line-height:1.45"></div></div>';
  const body = box.querySelector(".modal > div");
  for (const [h, t] of tips) { const p = document.createElement("p"); p.style.margin = "0"; const bb = document.createElement("b"); bb.textContent = h + " "; p.append(bb, t); body.append(p); }
  const close = () => box.remove();
  box.querySelector(".xbtn").onclick = close;
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  document.body.append(box);
};

app.status = function () {
  const busy = app.scene && (app.scene.busy() || app.kernel.inflight || app.kernel.queue.size || (app.kernel.slowBusy && app.kernel.slowBusy()));
  // a STEP row already describes this active build.
  $("busy").hidden = !busy || !app.kernel.ready || app.stepProgress.represented();
  busyText();
  let hint = "";
  if (app.mode === "arch") hint = app.arch.hint();
  else if (app.sketcher.active) hint = app.sketchHint();
  else if (app.command) hint = app.command.hint ? app.command.hint() : "";
  else if (app.directEdit && app.directEdit.hint()) hint = app.directEdit.hint(); // direct edit
  else if (app.mode === "beginner" && app.beginner && app.beginner.hint && app.beginner.hint()) hint = app.beginner.hint(); // grok move. the pivot drag and Simple's Move say what a drag does
  else if (app.mode === "beginner") hint = app.vp.touchMode ? "Drag shapes onto the workplane. Drag empty space to orbit, two fingers to pan and zoom." : (IS_MAC ? "Drag shapes onto the workplane. Option-drag (or two-finger click and drag) to orbit, Option+Shift-drag to pan, pinch or scroll to zoom." : "Drag shapes onto the workplane. Right-drag to orbit, Shift+right-drag or middle-drag to pan, scroll to zoom.");
  else if (app.sel.length === 1 && !app.isLocked(app.sel[0])) hint = "Drag the white handles to scale the body. Double-click a body or timeline item to edit it.";
  else hint = app.vp.touchMode ? "Start with Sketch, or add a primitive. Drag to orbit, two fingers to pan and zoom, double-tap to edit." : (IS_MAC ? "Start with Create Sketch, or add a primitive. Drag across empty space to select (right: window, left: crossing). Option-drag orbits, Option+Shift-drag pans, pinch zooms." : "Start with Create Sketch, or add a primitive. Drag across empty space to select (right: window, left: crossing). Right-drag orbits, middle-drag pans.");
  const errs = [...app.scene.errors.entries()].filter(([id]) => findBody(store.view, id));
  if (errs.length && !app.sketcher.active) {
    const b = findBody(store.view, errs[0][0]);
    hint = `${b.name}: ${errs[0][1]}`;
    $("hint").style.color = "var(--danger)";
  } else $("hint").style.color = "";
  $("hint").textContent = hint;
  const sel = app.selected();
  if (sel.length === 1 && app.scene.views.get(sel[0].id)?.data) {
    const box = app.scene.bodyTightBox(sel[0].id);
    const s = box.getSize(new THREE.Vector3());
    $("selinfo").textContent = `${showLen(s.x)} × ${showLen(s.y)} × ${showLen(s.z)} ${getUnit()}`;
  } else $("selinfo").textContent = sel.length > 1 ? `${sel.length} selected` : "";
};
app.sketchHint = function () {
  const t = app.sketcher.tool, st = app.sketcher.state;
  const typing = " Type a number to set it exactly, Tab for the next value.";
  return {
    line: st ? "Click where the line ends (or type its length and angle)." + typing + " Then press L for the next line." : "Click to start a line.",
    rect: st ? "Click the opposite corner." + typing : "Click the first corner.",
    rectc: st ? "Click a corner." + typing : "Click the center.",
    freehand: app.vp.touchMode ? "Draw with your finger or pen. Smart shapes turns a straight stroke into a line, a round one into a circle, a rough box into a rectangle; other strokes become smooth curves you can reshape by their points. Start or stop on a point to join it." : "Drag to draw. Smart shapes turns a straight stroke into a line, a round one into a circle, a rough box into a rectangle; other strokes become smooth curves you can reshape by their points. Start or stop on a point to join it.",
    spline: st ? `Click more points (${st.fit ? st.fit.length : 1} so far). Click the first point to close it; double-click, Enter or Esc to finish.` : "Click the first point of the spline.",
    rect3: st ? (st.step === 1 ? "Click the end of the first side." + typing : "Click to set the width." + typing) : "Click the first corner.",
    circle: st ? "Click to set the size." + typing : "Click the center.",
    arc3: st ? (st.step === 1 ? "Click the end point." : "Click a point on the arc.") : "Click the start point.",
    arcc: st ? (st.step === 1 ? "Click the start point (sets the radius)." : "Click the end point, counter-clockwise.") : "Click the center.",
    polygon: st ? "Click to set the radius." + typing : "Click the center.",
    point: "Click to place a point (holes can use sketch points).",
    trim: "Click a segment to cut it back to the nearest intersections.",
    dim: "Sketch dimension: click a line, circle or arc (or two points or lines for a distance or angle), click again to place it, then type the value. Double-click a dimension to change it.",
    mirror: app.sketcher.mirrorHint(), // sketch mirror
    // Fusion-style. An empty sketch, including projected face edges, needs a drawing hint.
    select: app.sketcher.sketch && !app.sketcher.sketch.ents.some((x) => !x.proj)
      ? "Pick a tool to draw: Line (L), Rectangle (R), Circle (C), or another in the Create group."
      : "Click a line, circle or arc to type its size. Drag to move shapes, double-click a dimension to change it. Delete removes, X toggles construction. Pick a tool above to draw more.",
  }[t] || "";
};

// ------------------------------------------------------------------ shared UI helpers
app.toast = function (msg, kind = "", action) { // save failures can offer a project download
  if (kind === "err") app.lastError = String(msg); // report (the last error is carried into the report)
  const t = el("div", { class: "toast " + kind }, msg);
  if (action) t.append(el("button", { class: "btn", type: "button", style: { pointerEvents: "auto", marginLeft: "8px" }, onclick: action.run }, action.label)); // actionable toast
  $("toasts").append(t);
  setTimeout(() => t.remove(), kind === "err" ? 5200 : 2600);
};

// numeric field with expression parsing, arrows to step
// press the open dialog's OK button once the latest preview has been worked out
app.submitCommand = function () {
  const def = app.command;
  if (!def || def.noEnter || def.okLabel === "Cancel" || def.okLabel === "Done") return false;
  const ok = document.getElementById("cmd-ok");
  if (!ok) return false;
  // the preview may still be rebuilding after a change (OK is greyed out meanwhile):
  // wait for it, then press OK if the result is good
  if (ok.disabled) {
    if (!(def.valid ? def.valid() : true)) return false;
    const t0 = performance.now();
    const wait = () => {
      if (app.command !== def) return;
      const b = document.getElementById("cmd-ok");
      if (b && !b.disabled && !app.scene.busy()) { b.click(); return; }
      if (def.buildError || performance.now() - t0 > 30000) return;
      setTimeout(wait, 120);
    };
    setTimeout(wait, 120);
    return true;
  }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const b = document.getElementById("cmd-ok");
    if (app.command === def && b && !b.disabled) b.click();
  }));
  return true;
};
// fields that hold a length (shown and typed in the chosen units); the rest are angles, counts, factors…
const LEN_FIELD = /^(em-size|em-depth|ex-dist2?|ed-val2?|hole-(dia|depth|cbd|cbh|csd|p\d)|pl-d|ins-[hw]|img-w|th-len|of-d|sh-th|mv-d\d|pr-(w|d|h|tube|pos\d)|pr-x-(wall|r|c)|pt-s\d|pal-(imw|imx|imy|px|py|x|y|size|len|ax|ay|bx|by|dia|cx|cy|r)|insp-(s\d|size|h|w|d|pos\d)|pp-(size|wall)|cl-(d|h|pitch|size|o\d))$/;
app.numField = function ({ value, onCommit, step = 1, min = -Infinity, max = Infinity, id, unit = "mm", angle = false, live = false, len, expr }) {
  const isLen = !angle && (len != null ? len : !!(id && LEN_FIELD.test(id)));
  // shown in the current units; the value handed back is always mm
  const show = (v) => (isLen ? showLen(v, 3) : fmt(v, 3));
  const parseLength = (txt) => (isLen ? parseLen(txt) : parseLengthMM(txt));
  if (isLen && getUnit() === "in") step = step >= 1 ? 25.4 / 16 : 25.4 / 64;
  // parameters. Passing expr (the saved expression text, or null) lets the field hold a parameter expression:
  // onCommit(v, text) gets the trimmed text, or null for a plain number. Without expr (undefined) the field is unchanged.
  let bound = expr || null;
  const read = (txt) => {
    const v = parseLength(txt);
    if (expr === undefined || isFinite(v)) return { v, text: null };
    return { v: evalExpr(txt, exprScope(store.view), { unit: isLen ? getUnit() : "mm", angle }), text: txt.trim() };
  };
  // phone number pads in "decimal" mode have no minus key, so only use them where negatives aren't allowed
  const inp = el("input", { class: "num" + (bound ? " fx" : ""), type: "text", inputmode: min >= 0 ? "decimal" : null, value: bound || show(value), id, spellcheck: "false", autocomplete: "off" }); // parameters
  let last = value;
  const commit = () => {
    const { v, text } = read(inp.value);
    if (!isFinite(v) || v < min || v > max) { inp.classList.add("bad"); return; }
    inp.classList.remove("bad");
    delete inp.dataset.dirty; // fix. committed text is not half-typed; the inspector would put it back after its redraw and commit it again on blur
    if (Math.abs(v - last) > 1e-12 || text !== bound) { last = v; bound = text; onCommit(v, text); } // parameters
    inp.value = bound || show(v); // parameters
    inp.classList.toggle("fx", !!bound); // parameters
  };
  inp.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      commit(); inp.select();
      // Enter in a tool's dialog applies the change, like pressing OK
      if (!inp.classList.contains("bad") && inp.closest("#cmd")) app.submitCommand();
    }
    else if (e.key === "Escape") { inp.value = bound || show(last); inp.blur(); } // parameters
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const cur = parseLength(inp.value);
      const s = (e.shiftKey ? 10 : e.altKey ? 0.1 : 1) * step * (e.key === "ArrowUp" ? 1 : -1);
      inp.value = show(Math.max(min, Math.min(max, (isFinite(cur) ? cur : last) + s)));
      commit();
    }
  });
  if (live) inp.addEventListener("input", () => { const { v, text } = read(inp.value); if (isFinite(v) && v >= min && v <= max) { inp.classList.remove("bad"); inp.classList.toggle("fx", !!text); last = v; bound = text; onCommit(v, text); } }); // parameters
  inp.addEventListener("change", commit);
  inp.addEventListener("focus", () => inp.select());
  inp.setValue = (v) => { last = v; bound = null; inp.classList.remove("fx"); if (document.activeElement !== inp) inp.value = show(v); }; // parameters
  void unit; void angle;
  return inp;
};

// parameters. resolve(text) can replace the length parser; onOk also gets the typed text
app.promptValue = function ({ at, label, value, onOk, onCancel, unit = getUnit(), resolve }) {
  const vpEl = $("viewport");
  vpEl.querySelector(".prompt")?.remove();
  const inp = el("input", { class: "num", value, type: "text", inputmode: "decimal", id: "prompt-value" });
  const box = el("div", { class: "prompt", style: { left: Math.min(at[0] + 12, vpEl.clientWidth - 160) + "px", top: Math.min(at[1] + 12, vpEl.clientHeight - 50) + "px" } }, el("span", {}, label), inp);
  vpEl.append(box);
  inp.focus();
  inp.select();
  let done = false;
  const close = (ok) => { if (done) return; done = true; box.remove(); app.vp.canvas.focus(); if (!ok && onCancel) onCancel(); };
  inp.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") { const v = resolve ? resolve(inp.value) : parseLength(inp.value, unit); if (isFinite(v)) { close(true); onOk(v, inp.value); } else inp.classList.add("bad"); }
    if (e.key === "Escape") close(false);
  });
  inp.addEventListener("blur", () => setTimeout(() => box.isConnected && close(false), 150));
};

// ------------------------------------------------------------------ keyboard
import { initEscapeKey } from "./escapekey.js"; // Escape and dialogs (imported here, not at the top, so the Partwise original's import list merges cleanly)
// keyboard access. true from a mouse press until the next key press: a button focused this way still hands Tab to the size box (:focus-visible cannot tell, the browser has already seen the key)
let focusByMouse = false, keyAfterMouse = false;
document.addEventListener("pointerdown", () => { focusByMouse = true; }, true);
document.addEventListener("keydown", () => { keyAfterMouse = focusByMouse; focusByMouse = false; }, true); // keyAfterMouse: this key is the first one since the press
function onKey(e) {
  if (app.escapeLayer && app.escapeLayer(e)) return; // Escape and dialogs
  if (app.mode === "chisel") return; // Chisel has its own keys (in its frame)
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "select" || tag === "textarea") return;
  if (document.querySelector(".modal-back")) return;
  // the 3D Print Sim never changes the design: only view keys work there
  if (app.simLock) {
    if (e.key === "Home") { app.vp.setView("home", app.scene.allBox()); return; }
    if (e.key === " ") { e.preventDefault(); app.advanced.printSim && app.advanced.printSim.togglePlay(); return; }
    if (["Delete", "Backspace", "Enter"].includes(e.key) || ((e.ctrlKey || e.metaKey) && /^[zyxcvdgal]$/i.test(e.key))) e.preventDefault();
    return;
  }
  const mod = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();
  if (mod && k === "z") { e.preventDefault(); e.shiftKey ? app.redo() : app.undo(); return; }
  if (mod && k === "y") { e.preventDefault(); app.redo(); return; }
  if (mod && k === "s") { e.preventDefault(); app.projects.saveVersion(); return; }
  if (e.key === "?") { e.preventDefault(); app.showShortcuts(); return; }
  if (!mod && e.shiftKey && k === "s" && !app.sketcher.active) { e.preventDefault(); app.setSnap(!app.snapOn); return; }
  if (app.mode === "arch") { if (app.arch.key(e)) e.preventDefault(); return; }
  if (app.sketcher.active) {
    if (app.sketcher.typeKey(e)) return;
    if (/^[0-9.\-]$/.test(e.key) && !app.sketcher.input.root.hidden) return;
    if (e.key === "Escape") { if (!app.sketcher.escape()) app.exitSketch(); e.preventDefault(); return; }
    if (e.key === "Enter") { if (app.sketcher.state) app.sketcher.commitTyped(); else app.exitSketch(); return; }
    if (e.key === "Delete" || e.key === "Backspace") { app.sketcher.deleteSelection(); e.preventDefault(); return; }
    if (/^Arrow/.test(e.key) && !mod && app.sketcher.nudge(e)) { e.preventDefault(); return; }
    const map = { l: "line", r: "rect*", c: "circle", a: "arc3", p: "polygon", h: "freehand", t: "trim", d: "dim", s: "select" };
    if (!mod && (k === "e" || k === "q")) { e.preventDefault(); app.quickExtrude(); return; }
    if (!mod && e.shiftKey && k === "t") { app.sketcher.setTool("text"); return; }
    if (!mod && map[k]) { app.sketcher.setTool(map[k]); return; }
    if (!mod && k === "x") { app.sketcher.toggleConstruction(); return; }
    if (!mod && !e.shiftKey && k === "m") { app.sketcher.setTool("mirror"); return; } // sketch mirror
    if (k === "f" && e.shiftKey) { app.fit(); return; }
    return;
  }
  // typing a number while a tool is open goes straight into its main value (Extrude's distance)
  if (app.command && app.command.typeInto && !mod && /^[0-9.\-]$/.test(e.key)) {
    const inp = app.command.typeInto();
    if (inp && inp.isConnected) { inp.focus(); inp.select(); return; } // the key then lands in the field
  }
  // Enter applies the open tool (unless a dialog button has focus; Enter presses that button)
  if (e.key === "Enter" && app.command && !e.target.closest?.("#cmd button")) { e.preventDefault(); app.submitCommand(); return; }
  if (e.key === "Escape") {
    if (app.command) { app.command.cancel(); return; }
    app.select([]);
    return;
  }
  if (e.key === "Home") { app.vp.setView("home", app.scene.allBox()); return; }
  if (!mod && k === "e" && !e.shiftKey && !e.altKey) { e.preventDefault(); app.quickExtrude(); return; }
  // the open tool can use the arrow keys (Move / Copy moves with them, and turns with , and .)
  if (app.command && app.command.arrowKey && /^Arrow/.test(e.key) && app.command.arrowKey(e)) { e.preventDefault(); return; }
  if (app.command && app.command.turnKey && (e.code === "Comma" || e.code === "Period") && app.command.turnKey(e)) { e.preventDefault(); return; }
  // keyboard access. Tab (type a size on the selected shape) goes to the shape only while the view or the page has the focus, or a button the mouse just clicked; a button the keyboard reached, and anything in the import note, keeps Tab as the browser moves it
  if (e.key === "Tab" && e.target !== app.vp.canvas && e.target !== document.body && e.target !== document.documentElement && (e.target.closest?.("#toasts") || !keyAfterMouse)) return;
  const handled = app.mode === "beginner" ? app.beginner.key(e) : app.advanced.key(e);
  if (handled) e.preventDefault();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

// Our addition: the app and its document store on window, as the author's app/test/dbg.js
// exposed them for his Playwright scripts. The regression tests in test/ drive both builds through these.
window.__app = app; window.__store = store; window.__findBody = findBody;

// scripting bridge. window.JS3D, documented in BRIDGE.md; does nothing until a script calls it.
initBridge(app);
initCodeCad(app); // Code CAD. the Code CAD… menu entry and app.codeCad; nothing runs until Build or Update
initRunScript(app); // run script. the Run script… menu entry; runs a chosen .js file with JS3D in scope
initChat(app); // chat inside the app. the AI button and panel; idle until clicked
initShareLink(app); // share link. Share link… and Import shared link (Open/Export menu); the link stays in the address, nothing is uploaded

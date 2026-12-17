// Runs before app.js (import order in main.js): OpenSign3D's app.js reads the
// opentype global and the embedded default font from window at boot.
import opentype from "opentype.js";
import helvetiker from "./helvetiker_bold.typeface.json";
window.opentype = opentype;
window.__SIGNS_HELVETIKER__ = helvetiker;

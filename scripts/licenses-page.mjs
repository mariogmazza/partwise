// Builds dist/licenses.html: the one in-app page with Partwise's license,
// the copyright notices the bundled code carries, the no-warranty notice
// and the source download (GNU AGPL-3.0 sections 5(d) and 13).
import { readFileSync } from "node:fs";

const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const mitBody = (path) => {
  const text = readFileSync(path, "utf8");
  const at = text.indexOf("MIT License");
  return at >= 0 ? text.slice(at) : text;
};

export function licensesPage() {
  const agpl = readFileSync("LICENSE", "utf8");
  const mitCad = mitBody("vendor/lab/LICENSES/MIT-jumpstart-3d-original.txt");
  const mitSigns = mitBody("vendor/lab/SIGNS-LICENSE");
  const notices = [
    ["Partwise", "Copyright (C) 2026 the Partwise contributors.", "GNU AGPL-3.0-only"],
    ["Design studio", "Copyright (C) 2026 layerling contributors. Copyright (C) 2026 SketchForge contributors.", "GNU AGPL-3.0-only"],
    ["Print splitting", "Copyright (C) 2026 Michael Christopher Stone.", "GNU AGPL-3.0-or-later, used here under version 3"],
    ["CAD workshop", "Copyright (C) 2026 Max Sikorski and contributors.", "GNU AGPL-3.0-only"],
    ["CAD workshop core", "Copyright (c) JumpStart 3D contributors. Copyright (c) 2026 classyapps2026.", "MIT License (text below)"],
    ["Sign maker", "Copyright (c) 2026 Mario Mazza.", "MIT License (text below)"],
  ];
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Partwise • Licenses and source</title>
<style>body{font:16px/1.6 system-ui;color:#27374d;max-width:820px;margin:auto;padding:5vw;background:#f9fbfd}h1,h2{line-height:1.2;letter-spacing:-.03em;color:#162133}h1{font-size:clamp(30px,5vw,46px)}h2{margin-top:1.8em;border-top:1px solid #dce4ef;padding-top:1em}a{color:#165bdd;text-underline-offset:3px}table{border-collapse:collapse;font-size:14px;width:100%;background:white}td,th{border:1px solid #dce4ef;padding:10px;text-align:left;vertical-align:top}th{background:#eff4fc;color:#254f90}.btn{display:inline-block;background:#165bdd;color:white;text-decoration:none;padding:10px 16px;border-radius:10px;font-weight:650}details{margin:12px 0;background:white;border:1px solid #dce4ef;border-radius:10px;padding:10px 14px}summary{cursor:pointer;font-weight:650}pre{white-space:pre-wrap;font-size:12.5px;line-height:1.45}nav{display:flex;align-items:center;gap:12px;font-weight:650;font-size:14px}nav img{width:32px}</style>
<nav><img src="./logo.svg" alt=""><a href="./">Partwise</a></nav>
<main>
<h1>Licenses and source</h1>
<p>Partwise is free software. You can use it, study it, share it and change it under the GNU Affero General Public License, version 3 only.</p>
<p><a class="btn" href="./source.zip" download>Download the complete source</a></p>
<p>The download holds the full corresponding source of this build, every license text and the notice files (LICENSE, NOTICE.md, the licenses folder and the license folders of each bundled part).</p>
<h2>No warranty</h2>
<p>Partwise is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License below for details.</p>
<h2>Copyright notices</h2>
<table><tr><th>Part</th><th>Copyright</th><th>License</th></tr>
${notices.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join("\n")}
</table>
<p>Bundled libraries and fonts (React, three.js, three-mesh-bvh, Manifold, Open CASCADE, replicad, opentype.js, fflate, Lucide, Inter and others) keep their own licenses. Their notices and full texts are in the source download, and the CAD workshop lists them under About.</p>
<h2>License texts</h2>
<details><summary>GNU Affero General Public License, version 3</summary><pre>${esc(agpl)}</pre></details>
<details><summary>MIT License: CAD workshop core</summary><pre>${esc(mitCad)}</pre></details>
<details><summary>MIT License: sign maker</summary><pre>${esc(mitSigns)}</pre></details>
</main></html>`;
}

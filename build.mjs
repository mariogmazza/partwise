import { licensesPage } from "./scripts/licenses-page.mjs";
import { build } from "vite";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { zipSync } from "fflate";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
await import("./setup.mjs");
await build();
await import("./assemble.mjs");
const files = {};
const add = (path) => (files[path] = new Uint8Array(readFileSync(path)));
for (const path of [
  "assemble.mjs",
  "setup.mjs",
  "vendor-files.txt",
  "art.py",
  ".gitignore",
  "index.html",
  "app.html",
  "release.mjs",
  "RELEASE_NOTES.md",
  "package.json",
  "package-lock.json",
  "vite.config.js",
  "build.mjs",
  "rocket.mjs",
  "test.mjs",
  "integration.mjs",
  "LICENSE",
  "NOTICE.md",
  "README.md",
  "HANDOFF.md",
  "AGENTS.md",
  "docs/mobile-workspace-audit-20261223.md",
  "ANALYSIS.md",
  "docs/experience-guidelines.md",
  "docs/media/partwise-teaser/README.md",
  "docs/media/partwise-teaser/Partwise-Original-Motion-Source.zip",
])
  if (existsSync(path)) add(path);
for (const dir of ["src", "public", "scripts"])
  for (const f of readdirSync(dir, { recursive: true, withFileTypes: true }))
    if (f.isFile()) add(f.parentPath + "/" + f.name);
for (const pkg of [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "three",
  "three-mesh-bvh",
  "fflate",
  "manifold-3d",
  "@fontsource-variable/inter",
]) {
  files["licenses/" + pkg.replace("/", "-") + ".txt"] = new Uint8Array(
    readFileSync("node_modules/" + pkg + "/LICENSE"),
  );
}
writeFileSync("dist/source.zip", zipSync(files, { level: 5 }));
execFileSync("zip", ["-q", "-1", "dist/source.zip", "-@"], {
  input: readFileSync("vendor-files.txt"),
});
writeFileSync("dist/licenses.html", licensesPage());
const entries = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map(
    (f) =>
      "./" +
      (f.parentPath + "/" + f.name)
        .replace(/^dist\//, "")
        .replaceAll("\\", "/"),
  );
const hash = createHash("sha256");
// Large optional media is streamed only on demand, not required for installing the PWA.
const core = entries.filter((f) =>
  !f.endsWith(".mp4") && /^\.\/(assets\/|art\/|landing\/|index\.html$|app\.html$|licenses\.html$|[^/]+\.(?:svg|png|webmanifest|gz)$)/.test(
    f,
  ),
);
for (const url of entries)
  if (url !== "./source.zip")
    hash.update(url).update(readFileSync("dist/" + url));
writeFileSync(
  "dist/sw.js",
  `
const id='partwise-'+${JSON.stringify(hash.digest("hex").slice(0, 14))}
const app=${JSON.stringify(core)}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(id)
 await cache.addAll(app.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('partwise-')&&key!==id)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 const url=new URL(req.url),base=new URL(self.registration.scope)
 const name=url.pathname===base.pathname?'./index.html':'./'+url.pathname.slice(base.pathname.length)
 if(name==='./source.zip'||name.startsWith('./codex/')||name.endsWith('.mp4')||req.headers.has('range'))return
 event.respondWith((async()=>{
  const cache=await caches.open(id)
  const key=app.includes(name)?name:req
  const hit=await cache.match(key)
  if(hit)return hit
  const response=await fetch(req)
  if(response.ok&&response.status===200&&!response.redirected){
   try{await cache.put(key,response.clone())}catch{}
  }
  return response
 })())
})
`,
);

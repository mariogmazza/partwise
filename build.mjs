import { marked } from "marked";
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
  "ANALYSIS.md",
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
const report = marked.parse(readFileSync("ANALYSIS.md", "utf8"));
writeFileSync(
  "dist/analysis.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Partwise • Project analysis</title>
<style>body{font:16px/1.62 system-ui;color:#27374d;max-width:850px;margin:auto;padding:5vw;background:#f9fbfd}h1,h2,h3{line-height:1.2;letter-spacing:-.035em;color:#162133;text-wrap:balance}h1{font-size:clamp(34px,5.5vw,54px)}h2{margin-top:2em;border-top:1px solid #dce4ef;padding-top:1em}h3{margin-top:1.6em}a{color:#165bdd;text-underline-offset:3px}code,a{overflow-wrap:anywhere}table{border-collapse:collapse;font-size:14px;display:block;overflow:auto;background:white}td,th{border:1px solid #dce4ef;padding:12px;text-align:left;vertical-align:top;min-width:85px}th{background:#eff4fc;color:#254f90}li{margin:12px 0}nav{display:flex;align-items:center;gap:12px;font-weight:650;font-size:14px}nav img{width:32px}nav a:last-child{margin-left:auto}</style>
<nav><img src="./logo.svg" alt=""><a href="./">Partwise</a><a href="./source.zip" download>Download source</a></nav><main>${report}</main></html>`,
);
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
const core = entries.filter((f) =>
  /^\.\/(assets\/|art\/|landing\/|index\.html$|app\.html$|analysis\.html$|[^/]+\.(?:svg|png|webmanifest|gz)$)/.test(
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
 if(name==='./source.zip'||name.startsWith('./codex/')||req.headers.has('range'))return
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

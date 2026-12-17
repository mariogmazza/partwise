import {
  cpSync,
  readdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from "node:fs";
const design = "vendor/studio/apps/web/.next-export";
const extras = "vendor/lab/docs";
for (const name of readdirSync(design)) {
  if (
    [
      "sw.js",
      "manifest.webmanifest",
      "store.php",
      "index.html",
      "robots.txt",
      "sitemap.xml",
    ].includes(name)
  )
    continue;
  cpSync(design + "/" + name, "dist/" + name, { recursive: true });
}
for (const name of readdirSync(extras)) {
  if (["sw.js", "manifest.webmanifest"].includes(name)) continue;
  cpSync(extras + "/" + name, "dist/workshop/" + name, { recursive: true });
}
const modify = (path, transform) =>
  writeFileSync(path, transform(readFileSync(path, "utf8")));
const css =
  '<style>body{font-family:Inter,system-ui,sans-serif}button{font-family:inherit} .brand svg,.brand span{display:none!important}.brand:after{content:"CAD";font-weight:700;font-size:15px} .brand{width:auto!important}</style>';
modify("dist/workshop/index.html", (s) =>
  s
    .replace('<link rel="manifest" href="manifest.webmanifest">', "")
    .replace("</head>", css + "</head>"),
);
cpSync(design + "/index.html", "dist/studio.html");
writeFileSync("dist/.nojekyll", "");

import {
  cpSync,
  readdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from "node:fs";
const design = "vendor/studio/apps/web/.next-export";
const extras = "vendor/lab/docs";
// The studio's own user guide, logo and support pages belong to the project it
// was built from and lead to other sites, so Partwise leaves them out.
const guideDirectories = new Set(
  [
    ...readFileSync(
      "vendor/studio/apps/web/src/lib/languages.ts",
      "utf8",
    ).matchAll(/guideDir: "([^"]+)"/g),
  ].map((match) => match[1]),
);
const studioLeftOut = new Set([
  "sw.js",
  "manifest.webmanifest",
  "store.php",
  "index.html",
  "robots.txt",
  "sitemap.xml",
  "logos.html",
  "support.html",
  "embed-notice.html",
  "orca-shell.html",
  "orca-shell-marker.png",
  "favicon.ico",
]);
const studioAssetsLeftOut = new Set(["layerling", "support", "announcements"]);
for (const name of readdirSync(design)) {
  if (studioLeftOut.has(name) || guideDirectories.has(name)) continue;
  cpSync(design + "/" + name, "dist/" + name, {
    recursive: true,
    filter: (source) => {
      const parts = source.replaceAll("\\", "/").split("/");
      const at = parts.lastIndexOf("assets");
      return !(
        name === "assets" &&
        at >= 0 &&
        studioAssetsLeftOut.has(parts[at + 1])
      );
    },
  });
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
    .replace("<html", '<html data-partwise-editor="workshop"')
    .replace("</head>", css + '<link rel="stylesheet" href="../assets/partwise-theme.css" />' + "</head>"),
);
cpSync(design + "/index.html", "dist/studio.html");
modify("dist/studio.html", (s) =>
  s.replace("<html", '<html data-partwise-editor="studio"')
   .replace("</head>", '<link rel="stylesheet" href="./assets/partwise-theme.css" /></head>'),
);
writeFileSync("dist/.nojekyll", "");

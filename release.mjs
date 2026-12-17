import {
  readFileSync,
  mkdirSync,
  copyFileSync,
  statSync,
  createReadStream,
  existsSync,
} from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const { version } = JSON.parse(readFileSync("package.json"));
for (const path of [
  "dist/index.html",
  "dist/app.html",
  "dist/sw.js",
  "dist/source.zip",
  "dist/studio.html",
  "dist/workshop/index.html",
]) {
  if (!existsSync(path))
    throw Error("Run npm run build before packaging. Missing " + path);
}
mkdirSync("release", { recursive: true });
const base = "Partwise-" + version;
const pwa = resolve("release/" + base + "-pwa.zip");
if (existsSync(pwa))
  throw Error(
    "Release archive already exists. Use a fresh release directory to avoid retaining stale files.",
  );
for (const name of ["README.md", "NOTICE.md", "LICENSE", "RELEASE_NOTES.md"])
  copyFileSync(name, "dist/" + name);
execFileSync("zip", ["-q", "-r", "-1", pwa, "."], {
  cwd: "dist",
  stdio: "inherit",
});
const source = base + "-source.zip";
copyFileSync("dist/source.zip", "release/" + source);
copyFileSync("RELEASE_NOTES.md", "release/RELEASE_NOTES.md");
const files = [base + "-pwa.zip", source, "RELEASE_NOTES.md"];
const lines = [];
for (const file of files) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream("release/" + file))
    hash.update(chunk);
  lines.push(hash.digest("hex") + "  " + file);
  console.log(
    file +
      " (" +
      Math.round(statSync("release/" + file).size / 1024 / 1024) +
      " MiB)",
  );
}
const { writeFileSync } = await import("node:fs");
writeFileSync("release/SHA256SUMS.txt", lines.join("\n") + "\n");
console.log("Release " + version + " packaged with SHA-256 checksums.");

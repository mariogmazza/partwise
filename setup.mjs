import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
function compile(cwd, product, command) {
  if (existsSync(cwd + "/" + product) && !process.argv.includes("--all"))
    return;
  const opts = {
    cwd,
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_SOURCE_CODE_URL: "/source.zip",
      NEXT_TELEMETRY_DISABLED: "1",
      LAYERLING_BUILD_CPUS: "2",
      NODE_OPTIONS: "--max-old-space-size=5150",
    },
  };
  execFileSync("npm", ["ci"], opts);
  execFileSync("npm", ["run", command], opts);
}
compile("vendor/studio", "apps/web/.next-export/index.html", "export");
compile("vendor/lab", "docs/index.html", "build");

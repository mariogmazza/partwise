import { createServer } from "vite";
import Module from "manifold-3d";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { normalize } from "./src/mesh.js";
const server = await createServer({
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const { run } = await server.ssrLoadModule("/src/engine.js");
  const rt = await Module();
  rt.setup();
  let model = normalize(
    JSON.parse(gunzipSync(readFileSync("public/orbit.gz"))),
  );
  let options = {
    mode: "auto",
    fitColors: true,
    margin: 5,
    pins: true,
    diameter: 6,
    length: 20,
    clearance: 0.4,
    smart: true,
    merge: [],
    depth: 0,
    counts: [2, 1, 1],
    shift: [0, 0, 0],
  };
  model.original = model.dims;
  let data = {
    bodies: JSON.parse(gunzipSync(readFileSync("public/bodies.gz"))),
    model,
    options,
    bed: [256, 256, 256],
  };
  for (let mode of [
    "auto",
    "manual",
    ...(process.argv.includes("--color") ? ["color"] : []),
  ]) {
    options.mode = mode;
    let result = run(rt, data, console.log);
    console.log(
      result.pieces.map((m) => [m.name, m.dims, new Set(m.ids)]),
      result.warnings,
      result.pins.length,
    );
    assert(result.pieces.length > 1);
    if (mode === "color") assert(result.pieces.every((m) => m.fits));
    if (mode === "manual") assert(result.warnings.length);
    if (mode === "auto") {
      assert(result.pins.length > 0);
      assert(result.pieces.every((m) => m.fits));
    }
  }
} finally {
  await server.close();
}

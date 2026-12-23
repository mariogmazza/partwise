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
  // Tiny solids make the difference between the real polygonal drill and an
  // analytic cylinder measurable. Also verify the full XYZ size of loose pins.
  const splitBox = (dims, bed, diameter, length) => {
    const solid = rt.Manifold.cube(dims, true);
    try {
      const mesh = solid.getMesh();
      const model = normalize({ p: mesh.vertProperties, t: mesh.triVerts, palette: ["#444444"] });
      return run(rt, { model, bed, options: {
        mode: "manual", margin: 0, pins: true, diameter, length, clearance: 0.4,
        counts: [2, 1, 1], shift: [0, 0, 0], smart: false,
      } });
    } finally { solid.delete(); }
  };
  const small = splitBox([20, 12, 12], [11, 12, 15], 6, 14);
  assert.equal(small.pieces.length, 2);
  assert.equal(small.pins.length, 1);
  assert(small.pieces.every((part) => part.fits));
  assert.equal(small.warnings.length, 0);
  const narrow = splitBox([18, 40, 40], [10, 41, 41], 16, 8);
  assert(narrow.pieces.every((part) => part.fits));
  assert.equal(narrow.pins.length, 1);
  assert(narrow.warnings.some((warning) => /alignment pin.*exceed the usable build volume/.test(warning)));
  const short = splitBox([20, 12, 12], [11, 12, 12], 6, 14);
  assert(short.warnings.some((warning) => /alignment pin.*exceed the usable build volume/.test(warning)));
  console.log("Passed small-joint volume and full XYZ pin fit regressions.");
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
    if (mode === "color") {
      options.base = result.pieces[0].palette[0];
      options.shrink = 1;
      options.separateInserts = true;
      const adjusted = run(rt, data);
      const volume = (r) => r.pieces.reduce((sum, p) => sum + p.volume, 0);
      const main = (r) =>
        volume({
          pieces: r.pieces.filter((p) => p.palette[0] === options.base),
        });
      assert.ok(adjusted.pieces.length > result.pieces.length);
      assert.ok(Math.abs(main(result) - main(adjusted)) < 0.1);
      assert.ok(
        Math.abs(
          (volume(adjusted) - main(adjusted)) /
            (volume(result) - main(result)) -
            0.99 ** 3,
        ) < 1e-4,
      );
    }
    if (mode === "manual") assert(result.warnings.length);
    if (mode === "auto") {
      assert(result.pins.length > 0);
      assert(result.pieces.every((m) => m.fits));
    }
  }
} finally {
  await server.close();
}

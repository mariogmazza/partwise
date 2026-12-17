import { gunzipSync, strFromU8 } from "fflate";
export const V = [0, 1, 2],
  axes = ["X", "Y", "Z"];
export const round = (v) => Math.round(v * 100) / 100;
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export function bounds(p) {
  let min = [Infinity, Infinity, Infinity],
    max = min.map((x) => -x);
  for (let i = 0; i < p.length; i++) {
    let a = i % 3;
    min[a] = Math.min(min[a], p[i]);
    max[a] = Math.max(max[a], p[i]);
  }
  const dims = min.map((v, a) => max[a] - v),
    center = min.map((v, a) => v + dims[a] / 2);
  return { dims, min, max, center };
}
export function normalize(data) {
  const p = new Float32Array(data.p),
    t = new Uint32Array(data.t);
  let { min, center, dims } = bounds(p);
  if (!t.length || dims.some((n) => !isFinite(n) || n <= 0))
    throw Error(
      "Choose a three-dimensional solid with nonzero width, depth and height.",
    );
  for (let i = 0; i < p.length; i++)
    p[i] -= i % 3 === 2 ? min[2] : center[i % 3];
  return { ...data, p, t, dims, ids: new Uint8Array(data.ids ?? t.length / 3) };
}
export async function demo() {
  let r = await fetch("./orbit.gz");
  return normalize(
    JSON.parse(strFromU8(gunzipSync(new Uint8Array(await r.arrayBuffer())))),
  );
}
export function scaled(m, dims) {
  let s = dims.map((d, i) => d / m.dims[i]);
  return { ...m, dims, p: m.p.map((v, i) => v * s[i % 3]) };
}
export function triples(p, change = (x, y, z) => [x, y, z]) {
  return Array.from({ length: p.length / 3 }, (_, i) =>
    change(p[3 * i], p[3 * i + 1], p[3 * i + 2]),
  );
}
export const faceColors = (m) => Array.from(m.ids, (i) => m.palette[i]);
export function plan(dims, bed, opt) {
  const space = bed.map((x) => x - opt.margin);
  const grid = dims.map((v, i) =>
    opt.mode === "manual"
      ? opt.counts[i]
      : opt.mode === "color"
        ? 1
        : Math.max(1, Math.ceil((v - 1e-4) / space[i])),
  );
  let total = grid.reduce((a, b) => a * b, 1);
  if (total > 64 || space.some((n) => n <= 0))
    throw Error(
      "Reduce the scale or use a larger printer. A plan can have up to 64 cells.",
    );
  let cuts = grid.map((n, a) =>
    Array.from(
      { length: n - 1 },
      (_, i) =>
        dims[a] *
          ((i + 1) / n + (opt.mode === "manual" ? opt.shift[a] / 100 / n : 0)) -
        (a === 2 ? 0 : dims[a] / 2),
    ),
  );
  return { grid, cuts, space, total };
}

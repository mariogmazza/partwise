// Parametric example in printer coordinates. Z is height.
import Mod from "manifold-3d";
import { Shape, ExtrudeGeometry } from "three";
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
let runtime = await Mod();
runtime.setup();
let { Manifold: M, Mesh } = runtime;
const ivory = "#f6f3e9",
  red = "#ff641e",
  navy = "#293544",
  metal = "#98a6ae",
  black = "#142032",
  glass = "#246087",
  gold = "#ff9b46";
let palette = [ivory, red, navy, metal, black, glass, gold],
  map = new Map(),
  parts = [];
function part(m, c) {
  m = m.asOriginal();
  map.set(m.originalID(), palette.indexOf(c));
  parts.push(m);
}
function lathe(points, c, angle = 0, at = 0, z = 0) {
  let m = M.revolve([[0, points[0][1]], ...points, [0, points.at(-1)[1]]], 128);
  if (at) m = m.rotate([90, 0, 0]).translate([0, -at, z]).rotate([0, 0, angle]);
  part(m, c);
}
// Bell, engine rings and hull
lathe(
  [
    [44, 14],
    [45, 15],
    [45, 19],
    [43, 22],
    [38, 34],
    [35, 47],
    [36, 52],
  ],
  navy,
);
lathe(
  [
    [45.4, 16],
    [46, 17],
    [46, 19],
    [45, 20],
  ],
  metal,
);
lathe(
  [
    [40, 29],
    [41, 30],
    [41, 32],
    [40, 33],
  ],
  black,
);
lathe(
  [
    [41, 39],
    [42, 40],
    [42, 43],
    [41, 44],
  ],
  metal,
);
lathe(
  [
    [44, 44],
    [46, 46],
    [51, 60],
    [55, 78],
    [61, 103],
    [65, 127],
    [67, 146],
    [68, 170],
    [68, 186],
    [67.5, 200],
    [66, 217],
    [63, 234],
    [59, 250],
    [57, 255],
  ],
  ivory,
);
lathe(
  [
    [46, 46],
    [48, 47],
    [50, 54],
    [49, 55],
  ],
  navy,
);
lathe(
  [
    [52, 62],
    [54, 63],
    [56.5, 73],
    [55, 74],
  ],
  red,
);
lathe(
  [
    [56, 77],
    [57.5, 78],
    [58.3, 81],
    [57, 82],
  ],
  navy,
);
lathe(
  [
    [64.8, 127],
    [65.7, 127.7],
    [65.85, 129],
    [65, 129.5],
  ],
  metal,
);
lathe(
  [
    [64, 225],
    [65.8, 226],
    [65.3, 229],
    [63, 230],
  ],
  navy,
);
lathe(
  [
    [63, 231],
    [65, 232],
    [63.8, 238],
    [62, 239],
  ],
  red,
);
lathe(
  [
    [60, 243],
    [62.8, 244],
    [62.5, 246],
    [60, 248],
  ],
  metal,
);
// Nose
let nose = [
  [60, 247],
  [62, 248],
];
for (let i = 0; i <= 36; i++) {
  let t = i / 36;
  nose.push([61.8 - 25 * t - 28 * t * t, 249 + 68 * t]);
}
nose.push([7, 318.3], [4, 319.6], [2, 320]);
lathe(nose, red);
// Porthole
let angle = 10;
lathe(
  [
    [33, 0],
    [36, 3],
    [37, 15],
    [36, 18],
    [33, 21],
  ],
  navy,
  angle,
  54,
  178,
);
lathe(
  [
    [31, 0],
    [34, 2],
    [34, 5],
    [32, 7],
  ],
  metal,
  angle,
  69,
  178,
);
lathe(
  [
    [26, 0],
    [28, 2],
    [28, 5],
    [27, 6],
  ],
  black,
  angle,
  72,
  178,
);
lathe(
  [
    [23, 0],
    [24, 2],
    [23, 4],
    [20, 6],
    [15, 7.5],
    [8, 8.4],
    [3, 8.6],
  ],
  glass,
  angle,
  74,
  178,
);
for (let i = 0; i < 10; i++) {
  let a = (i * Math.PI) / 5;
  part(
    M.cylinder(1.9, 1.6, 1.3, 16)
      .rotate([90, 0, 0])
      .translate([30.5 * Math.cos(a), -75, 178 + 30.5 * Math.sin(a)])
      .rotate([0, 0, angle]),
    navy,
  );
}
// Orange landing fins with a rounded leading edge
let s = new Shape();
s.moveTo(42, 49);
s.bezierCurveTo(76, 46, 84, 33, 90, 7);
s.lineTo(112, 7);
s.bezierCurveTo(119, 58, 106, 97, 62, 116);
s.lineTo(42, 49);
let geo = new ExtrudeGeometry(s, {
  depth: 14,
  bevelEnabled: true,
  bevelSegments: 6,
  steps: 1,
  bevelSize: 6,
  bevelThickness: 6,
  curveSegments: 28,
});
function solid(g) {
  let v = g.attributes.position.array;
  let mesh = new Mesh({
    numProp: 3,
    vertProperties: v,
    triVerts: Uint32Array.from({ length: v.length / 3 }, (_, i) => i),
  });
  mesh.merge();
  return new M(mesh);
}
let fin = solid(geo).rotate([90, 0, 0]).translate([0, 7, 0]);
for (let a of [-78, 42, 162]) {
  part(fin.rotate([0, 0, a]), red);
  let foot = M.cube([35, 26, 8], true).translate([101, 0, 4]);
  part(foot.rotate([0, 0, a]), navy);
}
// Rivets and vent slots
for (let i = 0; i < 20; i++) {
  let a = 18 * i;
  part(
    M.cylinder(3, 1.75, 1.5, 12)
      .rotate([90, 0, 0])
      .translate([0, -64, 136])
      .rotate([0, 0, a]),
    metal,
  );
}
for (let a of [72, -68, 192])
  for (let k = 0; k < 3; k++) {
    let h = 166 + k * 7;
    part(
      M.cube([18, 4, 3], true).translate([0, -66.8, h]).rotate([0, 0, a]),
      navy,
    );
  }
let model = M.union(parts);
let mesh = model.getMesh(),
  { triVerts: t, vertProperties: p, runOriginalID: r, runIndex: q } = mesh;
let ids = new Uint8Array(t.length / 3);
r.forEach((key, i) => ids.fill(map.get(key), q[i] / 3, q[i + 1] / 3));
console.log(
  model.status(),
  model.boundingBox(),
  t.length / 3,
  model.decompose().length,
  new Set(ids),
);
writeFileSync(
  "public/orbit.gz",
  gzipSync(
    JSON.stringify({
      p: Array.from(p),
      t: Array.from(t),
      ids: Array.from(ids),
      palette,
    }),
  ),
);
// Precompute disjoint CAD bodies for fast color separation on phones.
let group = palette.map((c, i) =>
  parts.filter((x) => map.get(x.originalID()) === i),
);
let bodies = [],
  taken = null;
for (let i of [5, 4, 3, 2, 1, 0]) {
  let body = M.union(group[i]);
  let piece = taken ? body.subtract(taken) : body;
  taken = taken ? taken.add(body) : body;
  let { triVerts: t, vertProperties: p } = piece.getMesh();
  const box = model.boundingBox();
  console.log(i, piece.volume(), piece.status());
  bodies.push({
    i,
    t: Array.from(t),
    p: Array.from(
      p,
      (n, k) => n - (k % 3 === 2 ? 0 : (box.min[k % 3] + box.max[k % 3]) / 2),
    ),
  });
}
writeFileSync("public/bodies.gz", gzipSync(JSON.stringify(bodies)));

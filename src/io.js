import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { Vector3 } from "three";
import { zipSync, strToU8 } from "fflate";
import { weldFlatOnGrid } from "./lib/gridWeld.ts";
import { readPackage } from "./lib/threemfImport.ts";
import { exportMeshesTo3mf } from "./lib/threemfExport.ts";
import { normalize, triples, faceColors } from "./mesh";
export async function loadModel(file) {
  if (file.size > 60000000) throw Error("Use a file smaller than 60 MB.");
  const buffer = await file.arrayBuffer(),
    ext = file.name.split(".").pop().toLowerCase();
  let positions,
    colors = [],
    warning = "",
    filaments = {};
  if (ext === "3mf") {
    let data = readPackage(buffer);
    positions = data.positions;
    data.slots.forEach((color, i) => {
      if (color && i < 32) filaments[color.toUpperCase()] ??= i + 1;
    });
    colors = data.keys.map((k) => data.colors.get(k)?.color || "#ff763e");
    if (data.painted || data.heightChanges?.size)
      warning =
        "Some paint or layer changes could not be decoded. Check the colors before splitting.";
  } else if (ext === "stl") {
    positions = new STLLoader().parse(buffer).attributes.position.array;
  } else if (ext === "obj") {
    positions = [];
    new OBJLoader().parse(new TextDecoder().decode(buffer)).traverse((o) => {
      if (o.isMesh) {
        for (const v of o.geometry.attributes.position.array) positions.push(v);
      }
    });
  } else throw Error("Choose an STL, OBJ or 3MF file.");
  if (positions.length > 6750000)
    throw Error("Simplify this model to 750,000 triangles or fewer first.");
  const { ids: t, first, count } = weldFlatOnGrid(positions, 0.00001);
  const p = new Float32Array(count * 3);
  for (let i = 0; i < count; i++)
    for (let j = 0; j < 3; j++) p[i * 3 + j] = positions[first[i] * 3 + j];
  let palette = colors.length ? [...new Set(colors)] : ["#ff763e"];
  if (palette.length > 64)
    throw Error("Simplify this project to 64 colors or fewer.");
  return normalize({
    t,
    p,
    filaments,
    palette,
    ids: colors.length ? colors.map((c) => palette.indexOf(c)) : undefined,
    warning,
  });
}
export function stl({ p, t }) {
  let buffer = new ArrayBuffer(84 + (t.length / 3) * 50),
    v = new DataView(buffer),
    offset = 84;
  v.setUint32(80, t.length / 3, true);
  function vertex(x) {
    for (let n of x) {
      v.setFloat32(offset, n, true);
      offset += 4;
    }
  }
  let a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    n = new Vector3(),
    e = new Vector3();
  for (let i = 0; i < t.length; i += 3) {
    a.fromArray(p, t[i] * 3);
    b.fromArray(p, t[i + 1] * 3);
    c.fromArray(p, t[i + 2] * 3);
    vertex(n.subVectors(b, a).cross(e.subVectors(c, a)).normalize());
    vertex(a);
    vertex(b);
    vertex(c);
    offset += 2;
  }
  return new Uint8Array(buffer);
}
export function download(name, bytes) {
  let url = URL.createObjectURL(
    new Blob([bytes], { type: "application/octet-stream" }),
  );
  let a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 90000);
}
export function saveParts(name, pieces, format, summary, pins = [], filaments) {
  const safe = name.replace(/[^a-z0-9_-]+/gi, "-") || "Model";
  const all = pieces.concat(pins);
  if (format === "stl") return download(safe + ".stl", stl(pieces[0]));
  if (format === "3mf") {
    return download(safe + ".3mf", assemblyBytes(name, all, filaments));
  }
  const files = Object.fromEntries(
    all.map((m, i) => [(m.name || "Model") + ".stl", stl(m)]),
  );
  files["Assembly.txt"] = strToU8(summary);
  download(safe + "-parts.zip", zipSync(files, { level: 4 }));
}

export function assemblyBytes(name, all, filaments) {
  return exportMeshesTo3mf(
    all.map((m) => ({
      vertices: triples(m.p, (x, y, z) => [x, z, -y]),
      faces: triples(m.t),
      name: m.name || name,
      color: m.palette[0],
      faceColors: faceColors(m),
    })),
    { title: name, filaments },
  );
}

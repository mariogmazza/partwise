// Partwise browser mesh engine. Plane planning and connector logic adapted
// from bigprint (C) 2026 Michael Christopher Stone, AGPL-3.0-or-later.
import {
  V,
  axes,
  plan,
  bounds,
  triples,
  faceColors,
  normalize,
  round,
} from "./mesh.js";
import { splitSolidByColors } from "./lib/colorSplit.ts";
const unit = (a) => V.map((i) => +(a === i));
const fail = (message) => {
  throw Error(message);
};
export function run(
  runtime,
  { model, action, options: o, bed, shape, bodies },
  progress = () => {},
) {
  const { Mesh, Manifold: M } = runtime;
  const palette = model?.palette.slice() || [];
  let map = new Map();
  function tag(s, color) {
    s = s.asOriginal();
    if (!palette.includes(color)) palette.push(color);
    map.set(s.originalID(), palette.indexOf(color));
    return s;
  }
  function read(m) {
    let groups = m.palette.map(() => []);
    for (let j = 0; j < m.t.length; j += 3)
      groups[m.ids[j / 3]].push(m.t[j], m.t[j + 1], m.t[j + 2]);
    let triVerts = new Uint32Array(m.t.length),
      runIndex = [0],
      off = 0,
      runOriginalID = [];
    groups.forEach((group, i) => {
      if (!group.length) return;
      let id = M.reserveIDs(1);
      runOriginalID.push(id);
      map.set(id, i);
      triVerts.set(group, off);
      off += group.length;
      runIndex.push(off);
    });
    const mesh = new Mesh({
      numProp: 3,
      vertProperties: m.p,
      triVerts,
      runIndex: new Uint32Array(runIndex),
      runOriginalID: new Uint32Array(runOriginalID),
    });
    try {
      mesh.merge();
      let s = new M(mesh);
      if (s.status() !== "NoError" || s.volume() < 1e-6) throw Error();
      return s;
    } catch {
      fail(
        "This mesh is open, inside out or non-manifold. Repair it in your slicer, then import the closed solid.",
      );
    }
  }
  function pack(s, color) {
    if (s.isEmpty() || s.status() !== "NoError")
      fail("The result is empty or invalid. Try adjusting the cut or shape.");
    const {
      triVerts: t,
      vertProperties: p,
      runIndex: r,
      runOriginalID: k,
    } = s.getMesh();
    let ids = new Uint8Array(t.length / 3);
    if (!color)
      k.forEach((id, i) => ids.fill(map.get(id) ?? 0, r[i] / 3, r[i + 1] / 3));
    return {
      p: p.slice(),
      t: t.slice(),
      palette: color ? [color] : palette,
      ids,
      ...bounds(p),
      volume: s.volume(),
      area: s.surfaceArea(),
    };
  }
  if (action === "shape") {
    let { kind, size, pos, mode, color } = shape;
    let body =
      kind === "Box"
        ? M.cube(size, true)
        : kind === "Sphere"
          ? M.sphere(0.5, 48).scale(size)
          : M.cylinder(1, 0.5, kind === "Cone" ? 0 : 0.5, 64, true).scale(size);
    body = tag(body.translate(pos), color);
    if (mode !== "New") {
      let base = read(model);
      body = mode === "Add" ? base.add(body) : base.subtract(body);
      if (Math.abs(body.volume() - base.volume()) < 0.0001)
        fail("The shape makes no change. Move it so it crosses the surface.");
    }
    const result = pack(body);
    const used = Array.from(new Set(result.ids));
    result.ids = result.ids.map((id) => used.indexOf(id));
    result.palette = used.map((i) => palette[i]);
    return normalize(result);
  }
  const root = read(model);
  if (action === "check") return { volume: root.volume() };
  const { cuts, space } = plan(model.dims, bed, o);
  const warnings = [],
    pins = [],
    joins = [];
  let parts = [],
    gapVolume = 0,
    socketVolume = 0;
  if (o.mode === "color") {
    progress("Tracing color boundaries…");
    let main = o.base;
    let colors = faceColors(model).map((c) =>
      o.merge.includes(c) ? o.base : c,
    );
    if (new Set(colors).size < 2)
      fail("Keep at least two distinct colors for this split.");
    if (bodies) {
      const sets = new Map();
      for (let { i, p, t } of bodies) {
        const c = palette[i],
          color = o.merge.includes(c) ? o.base : c;
        let body = read({
          palette: [c],
          p: new Float32Array(
            p.map((v, j) => (v * model.dims[j % 3]) / model.original[j % 3]),
          ),
          t: new Uint32Array(t),
          ids: new Uint8Array(t.length / 3),
        });
        if (!sets.has(color)) sets.set(color, []);
        sets.get(color).push(body);
      }
      parts = Array.from(sets, ([color, solids]) => ({
        color,
        solid: M.union(solids),
      }));
    } else {
      const split = splitSolidByColors(
        runtime,
        { vertices: triples(model.p), faces: triples(model.t), colors },
        { depth: o.depth, main: o.base },
        [],
      );
      if (split.error || split.pieces.length < 2)
        fail(
          "Could not separate these colors. Check the mesh or increase the depth.",
        );
      if (split.fine.length)
        warnings.push(
          "Some fine details stayed on the main body. Check the assembly before printing.",
        );
      main = split.base;
      parts = split.pieces.map(({ solid, color }) => ({ solid, color }));
    }
    if (o.shrink || o.separateInserts) {
      const scale = 1 - (o.shrink ?? 0) / 100;
      if (!(scale >= 0.95 && scale <= 1))
        fail("Choose an insert shrink between 0% and 5%.");
      if (!parts.some((p) => p.color === main))
        fail("Select a main color for the insert fit.");
      progress("Checking individual inserts…");
      parts = parts.flatMap(({ solid, color }) => {
        if (color === main) return [{ solid, color }];
        const shells = solid.decompose();
        // Negative shells describe cavities. Their surrounding material must stay attached.
        if (shells.some((s) => s.volume() <= 0)) {
          warnings.push(
            "A hollow group stayed together at its original size. Check its fit.",
          );
          return [{ solid, color }];
        }
        if (shells.length > 512)
          fail(
            "Too many small islands. Merge details or turn off insert adjustments.",
          );
        const inserts = shells.map((s) => {
          if (scale === 1) return s;
          const { min, max } = s.boundingBox();
          const center = V.map((i) => (min[i] + max[i]) / 2);
          const adjusted = s
            .translate(center.map((v) => -v))
            .scale(scale)
            .translate(center);
          gapVolume += s.volume() * (1 - scale ** 3);
          return adjusted;
        });
        return o.separateInserts
          ? inserts.map((s) => ({ solid: s, color }))
          : [{ solid: M.compose(inserts), color }];
      });
      if (parts.length > 128)
        fail("Over 128 pieces. Keep inserts grouped or merge small details.");
      if (gapVolume > 0)
        warnings.push(
          "Inserts scaled to " +
            round(100 * scale) +
            "% around their own centers. Check irregular edges and test the fit.",
        );
    }
    if (o.fitColors) {
      // Split oversized color bodies in place and preserve assembly coordinates.
      for (const axis of V) {
        parts = parts.flatMap(({ solid, color }) => {
          const { min, max } = solid.boundingBox(),
            length = max[axis] - min[axis];
          const n = Math.ceil((length - 1e-5) / space[axis]);
          if (n > 64) fail("Reduce the scale before splitting these colors.");
          const list = [];
          for (let i = 1; i < n; i++) {
            const [top, bottom] = solid.splitByPlane(
              unit(axis),
              min[axis] + (length * i) / n,
            );
            if (!bottom.isEmpty()) list.push({ solid: bottom, color });
            solid = top;
          }
          if (!solid.isEmpty()) list.push({ solid, color });
          return list;
        });
        if (parts.length > 128)
          fail("More than 128 parts. Reduce the scale or merge some colors.");
      }
    }
  } else {
    parts = [{ solid: root, cell: [] }];
    for (let a of V) {
      if (cuts[a].length && o.mode === "auto" && o.smart) {
        progress("Looking for smaller cut faces…");
        const rotated =
          a === 0
            ? root.rotate([0, -90, 0])
            : a === 1
              ? root.rotate([90, 0, 0])
              : root;
        let dim = model.dims[a],
          lo = a === 2 ? 0 : -dim / 2,
          hi = lo + dim,
          step = dim / (cuts[a].length + 1);
        for (let i = 0; i < cuts[a].length; i++) {
          let left = cuts[a][i - 1] ?? lo,
            right = cuts[a][i + 1] ?? hi;
          let best = Infinity,
            winner = cuts[a][i];
          for (let k = -6; k <= 6; k++) {
            let h = cuts[a][i] + k * step * 0.045;
            if (
              h - left > space[a] ||
              right - h > space[a] ||
              Math.min(h - left, right - h) < step * 0.45
            )
              continue;
            let slice = rotated.slice(h),
              area = slice.area();
            slice.delete();
            let score = area * (1 + k * k * 0.003) + Math.abs(k) * 0.001;
            if (score < best) {
              winner = h;
              best = score;
            }
          }
          cuts[a][i] = winner;
        }
      }
      parts = parts.flatMap(({ solid, cell }) => {
        let here = [];
        cuts[a].forEach((c, i) => {
          let [above, below] = solid.splitByPlane(unit(a), c);
          if (!below.isEmpty()) here.push({ solid: below, cell: [...cell, i] });
          solid = above;
        });
        if (!solid.isEmpty())
          here.push({ solid, cell: [...cell, cuts[a].length] });
        return here;
      });
    }
    if (o.pins && parts.length > 1) {
      progress("Checking material around each pin…");
      let radius = o.diameter / 2,
        depth = o.length / 2,
        clear = o.clearance / 2;
      for (let a of V)
        for (let p of parts) {
          let q = parts.find((x) =>
            x.cell.every((n, i) => n === p.cell[i] + +(i === a)),
          );
          if (!q) continue;
          let plane = cuts[a][p.cell[a]],
            A = p.solid.boundingBox(),
            B = q.solid.boundingBox();
          let start = V.map((i) => Math.max(A.min[i], B.min[i])),
            end = V.map((i) => Math.min(A.max[i], B.max[i]));
          const tool = (xyz, r, h) =>
            M.cylinder(h * 2, r, r, 32, true)
              .rotate(a === 0 ? [0, 90, 0] : a === 1 ? [-90, 0, 0] : [0, 0, 0])
              .translate(xyz);
          let made = 0;
          for (let [u, v] of [
            [0.35, 0.5],
            [0.65, 0.5],
            [0.5, 0.35],
            [0.5, 0.65],
            [0.5, 0.5],
            [0.25, 0.25],
            [0.75, 0.75],
            [0.25, 0.75],
            [0.75, 0.25],
          ]) {
            let xyz = start.map((n, i) =>
              i === a ? plane : n + (end[i] - n) * (i === (a + 1) % 3 ? u : v),
            );
            if (
              joins.some(
                (j) =>
                  Math.hypot(...xyz.map((n, i) => n - j.xyz[i])) <
                  Math.max(o.length + 4, o.diameter * 2),
              )
            )
              continue;
            let probe = tool(xyz, radius + clear + 1.6, depth + 2);
            if (
              [p, q].some(
                (x) =>
                  x.solid.intersect(probe).volume() < probe.volume() * 0.4999,
              )
            )
              continue;
            let drill = tool(xyz, radius + clear, depth + 0.5);
            // The drill is a 32-sided mesh, not an analytic cylinder.
            // The probe above establishes that both halves contain it.
            socketVolume += drill.volume();
            p.solid = p.solid.subtract(drill);
            q.solid = q.solid.subtract(drill);
            let pin = pack(
              M.cylinder(o.length, radius, radius, 32).translate([
                model.dims[0] / 2 + 10 + pins.length * (o.diameter + 3),
                0,
                0,
              ]),
              "#8899aa",
            );
            pins.push({ ...pin, name: "Pin-" + (pins.length + 1) });
            joins.push({
              between: [parts.indexOf(p) + 1, parts.indexOf(q) + 1],
              axis: axes[a],
              xyz: xyz.map(round),
            });
            if (++made === 2) break;
          }
          if (!made)
            warnings.push(
              "No safe pin location between parts " +
                (parts.indexOf(p) + 1) +
                " and " +
                (parts.indexOf(q) + 1) +
                ". Use glue.",
            );
        }
    }
  }
  progress("Validating printable solids…");
  let vol = 0,
    oversize = 0,
    islands = 0;
  let pieces = parts.map(({ solid, color }, i) => {
    let mesh = pack(solid, color);
    if (!(mesh.volume > 0))
      fail("A cut made an invalid part. Adjust the split position.");
    vol += mesh.volume;
    if (solid.decompose().length > 1) islands++;
    mesh.fits = mesh.dims.every((d, j) => d <= space[j] + 0.001);
    if (!mesh.fits) oversize++;
    return {
      ...mesh,
      cell: parts[i].cell,
      name: "Part-" + String(i + 1).padStart(2, "0"),
    };
  });
  if (
    !pieces.length ||
    Math.abs(
      root.volume() -
        gapVolume -
        vol -
        socketVolume,
    ) > Math.max(0.01, root.volume() * 0.001)
  )
    fail("Volume check failed. Change the split settings or repair the mesh.");
  if (oversize)
    warnings.push(
      oversize + " oversized part(s). Resize or split again before slicing.",
    );
  if (islands)
    warnings.push(
      islands +
        " part(s) contain separate shells. Check the layout in your slicer.",
    );
  const oversizedPins = pins.filter((pin) =>
    pin.dims.some((d, j) => d > space[j] + 0.001),
  ).length;
  if (oversizedPins)
    warnings.push(
      oversizedPins + " alignment pin(s) exceed the usable build volume in their upright orientation. Resize the pins or reorient them in your slicer before printing.",
    );
  return { pieces, pins, joins, cuts, warnings };
}

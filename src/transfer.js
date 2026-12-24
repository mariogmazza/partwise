import { exampleData } from "./example.js";
import { exportMeshesTo3mf } from "./lib/threemfExport";
const delay = (ms) => new Promise((ok) => setTimeout(ok, ms));
export async function until(get, limit = 90000) {
  let start = performance.now();
  while (performance.now() - start < limit) {
    let value = get();
    if (value) return value;
    await delay(90);
  }
  throw Error(
    "The editor is still starting. Return Home and reopen it, or reload Partwise if it stays stuck. Saved projects remain on this device.",
  );
}
function base64(bytes) {
  let str = "";
  for (let i = 0; i < bytes.length; i += 8192)
    str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(str);
}
export function asFile(obj) {
  const binary = atob(obj.base64),
    data = new Uint8Array(binary.length);
  for (let i = 0; i < data.length; i++) data[i] = binary.charCodeAt(i);
  return new File([data], obj.fileName);
}
export async function asInput(f) {
  return {
    fileName: f.name,
    base64: base64(new Uint8Array(await f.arrayBuffer())),
  };
}
export async function sampleFile(id) {
  const meshes = await exampleData("./art/" + id + ".json.gz");
  const name = {
    pip: "Pip",
    bracket: "Mounting bracket",
    house: "Cottage",
    bunny: "Little rabbit",
  }[id];
  return new File(
    [
      exportMeshesTo3mf(
        meshes.map((m) => ({
          name: m.name,
          color: m.color,
          vertices: m.pts.map(([x, y, z]) => [x, z, -y]),
          faces: m.tris,
        })),
        { title: name },
      ),
    ],
    name + ".3mf",
  );
}
export function localStudio() {
  try {
    return JSON.parse(localStorage.getItem("layerling.projects") || "[]");
  } catch {
    return [];
  }
}
export function localLab() {
  return new Promise((resolve) => {
    const fallback = () => {
      try {
        resolve(JSON.parse(localStorage.getItem("workplane.index.v1") || "[]"));
      } catch {
        resolve([]);
      }
    };
    try {
      let request = indexedDB.open("jumpstart3d-projects");
      request.onupgradeneeded = () => {
        request.transaction.abort();
      };
      request.onerror = fallback;
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("entries")) {
          db.close();
          return fallback();
        }
        let list = db.transaction("entries").objectStore("entries").getAll();
        list.onsuccess = () => resolve(list.result);
        list.onerror = fallback;
        db.close();
      };
    } catch {
      fallback();
    }
  });
}
export const editors = {
  studio: "Design studio",
  lab: "CAD workshop",
  print: "Print prep",
};
export async function activateLab(win, tool) {
  let app = win.__app;
  if (
    tool === "chisel" ||
    tool === "arch" ||
    tool === "beginner" ||
    tool === "advanced"
  ) {
    if (tool === "chisel" && win.JS3D.list().length === 0) {
      win.JS3D.add("sphere", { name: "Practice sphere" });
      await win.JS3D.ready();
      win.JS3D.fit();
    }
    // Use the same persisted mode switch as the editor toolbar. A direct
    // setMode only redraws the UI and made Architecture/Chisel projects
    // re-open as Advanced, despite being created from those workspaces.
    await app.switchMode(tool);
    return;
  }
  if (tool === "projects") {
    win.document.getElementById("btn-projects").click();
    return;
  }
  if (tool === "marble") {
    await app.openMarble();
    return;
  }
  if (tool === "tutorials") {
    app.tutorials.open();
    return;
  }
  if (tool === "gear") {
    win.JS3D.gear({ module: 2, teeth: 20, bore: 8, width: 7 });
    win.JS3D.gear({ module: 2, teeth: 12, bore: 6, width: 7, at: [32, 0, 0] });
    await win.JS3D.ready();
    win.JS3D.fit();
    return;
  }
  if (tool === "nameplate") {
    win.JS3D.namePlate({ text: "Partwise", holes: "none" });
    await win.JS3D.ready();
    win.JS3D.fit();
    return;
  }
  // These tools operate on existing geometry. Their Home catalogue entries
  // create a fresh practice design, rather than dropping the user back into
  // an empty CAD canvas with a fleeting error. Never alter an existing body.
  if (["cam", "bricks", "voxel"].includes(tool) && win.JS3D.list().length === 0) {
    win.JS3D.add("box", { name: "Practice block", size: [40, 32, 18] });
    await win.JS3D.ready();
    win.JS3D.fit();
  }
  if (tool) {
    if (!app[tool]?.open) throw Error("Choose this tool in the CAD workshop.");
    await app[tool].open();
  }
}

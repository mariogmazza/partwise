import Module from "manifold-3d";
import wasm from "manifold-3d/manifold.wasm?url";
import { run } from "./engine";
self.onmessage = async ({ data }) => {
  try {
    const runtime = await Module({ locateFile: () => wasm });
    runtime.setup();
    const result = run(runtime, data, (progress) => postMessage({ progress }));
    postMessage({ result });
  } catch (e) {
    postMessage({ error: e.message || "Unable to process this model." });
  }
};

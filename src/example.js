import { gunzipSync, strFromU8 } from "fflate";

// Static hosts differ in whether they set Content-Encoding for .gz files.
export async function exampleData(path) {
  const response = await fetch(path);
  if (!response.ok)
    throw Error("Example unavailable. Reconnect and open it again.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  const gzip = bytes[0] === 0x1f && bytes[1] === 0x8b;
  return JSON.parse(strFromU8(gzip ? gunzipSync(bytes) : bytes));
}

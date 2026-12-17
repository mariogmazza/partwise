function db() {
  return new Promise((resolve, reject) => {
    let r = indexedDB.open("partwise", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("projects");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function store(doc) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction("projects", doc ? "readwrite" : "readonly"),
      s = tx.objectStore("projects");
    let req = doc ? s.put(doc, "current") : s.get("current");
    tx.oncomplete = () => {
      d.close();
      resolve(req.result);
    };
    tx.onabort = () => reject(tx.error);
  });
}

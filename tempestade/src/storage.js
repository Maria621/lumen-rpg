import { validate } from "./game.js";
let connection;
export async function openDB() {
  connection = await new Promise((resolve, reject) => {
    const req = indexedDB.open("maria621-lumen-tempestade", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("adventures");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const save = await transact("readonly");
  return save ? validate(save) : null;
}
function transact(mode, state) {
  return new Promise((resolve, reject) => {
    const tx = connection.transaction("adventures", mode);
    const table = tx.objectStore("adventures");
    const request = state ? table.put(state, "current") : table.get("current");
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}
export function store(state) {
  return transact("readwrite", validate(state));
}

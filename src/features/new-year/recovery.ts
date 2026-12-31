import type { Wish } from "./model";

export type Row = Wish & { key: string; dirty?: boolean };

let opening: Promise<IDBDatabase> | undefined;
function database() {
  return opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("ode-new-year-recovery", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("changes");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Only write rows edited in this tab. An empty dashboard must not erase another tab's work.
export async function checkpoint(owner: string, previous: Row[], next: Row[]) {
  const before = new Map(previous.map(row => [row.key, row]));
  const after = new Map(next.map(row => [row.key, row]));
  const put = next.filter(row => row.dirty && before.get(row.key) !== row);
  const remove = previous.filter(row => row.dirty && !after.get(row.key)?.dirty);
  if (!put.length && !remove.length) return;
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("changes", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    const store = tx.objectStore("changes");
    for (const row of put) store.put(row, [owner, row.key]);
    for (const row of remove) store.delete([owner, row.key]);
  });
}

export async function recover(owner: string): Promise<Row[]> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const store = db.transaction("changes").objectStore("changes");
    const read = store.getAll(IDBKeyRange.bound([owner], [owner, []]));
    read.onsuccess = () => resolve(read.result);
    read.onerror = () => reject(read.error);
  });
}

export function mergeDrafts(saved: Wish[], pending: Row[]): Row[] {
  const edits = new Map(pending.filter(row => row.id).map(row => [row.id, row]));
  const ids = new Set(saved.map(row => row.id));
  return [
    ...pending.filter(row => !row.id || !ids.has(row.id)),
    ...saved.map(row => {
      const edit = edits.get(row.id);
      return edit ? { ...edit, token: row.token, published: row.published } : { ...row, key: row.id! };
    }),
  ];
}

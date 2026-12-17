/** Unsaved "new property" form, kept in this browser. IndexedDB (not localStorage) so picked images survive too. */
export type Draft<T> = { form: T; files: File[] };

const KEY = "new-property";

function run<R>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<R | undefined> {
  return new Promise<R | undefined>((resolve) => {
    try {
      const open = indexedDB.open("amovilla-admin", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("drafts");
      open.onerror = () => resolve(undefined);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction("drafts", mode);
        const request = action(tx.objectStore("drafts"));
        tx.oncomplete = () => { resolve(request.result as R); db.close(); };
        tx.onabort = () => { resolve(undefined); db.close(); };
      };
    } catch { resolve(undefined); } // private mode / storage disabled: the form still works without drafts
  });
}

export const loadDraft = <T>() => run<Draft<T>>("readonly", (s) => s.get(KEY));
export const saveDraft = <T>(draft: Draft<T>) => run("readwrite", (s) => s.put(draft, KEY));
export const clearDraft = () => run("readwrite", (s) => s.delete(KEY));

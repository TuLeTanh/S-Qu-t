/** Ảnh chứng từ nằm trong IndexedDB, tách khỏi sổ để không đầy bộ nhớ nhỏ. */
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('soquyt-files', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('f');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const run = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open();
  return new Promise<T>((ok, no) => { const q = fn(db.transaction('f', mode).objectStore('f')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
};
export const putFile = (id: string, b: Blob) => run('readwrite', (s) => s.put(b, id));
export const getFile = (id: string) => run<Blob | undefined>('readonly', (s) => s.get(id));
export async function shrink(f: File): Promise<Blob> {
  const img = await createImageBitmap(f), k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Không đọc được ảnh'))), 'image/jpeg', 0.8));
}
export function download(data: BlobPart, name: string, type: string) {
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type }));
  a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}

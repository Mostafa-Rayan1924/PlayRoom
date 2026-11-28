/**
 * IndexedDB: مخزن "songs" للكتالوج و"audio" لملفات الصوت و"covers" مش مستخدم.
 * ملفات الصوت ما بتتحفظش في localStorage أبداً.
 */
const DB_NAME = 'playroom-reverse-song';
const DB_VERSION = 1;

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB مش متاح في المتصفح ده'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('songs')) db.createObjectStore('songs', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio', { keyPath: 'songId' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function run(store, mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const os = tx.objectStore(store);
        const result = fn(os);
        tx.oncomplete = () => resolve(result?.result !== undefined ? result.result : undefined);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export const getAllSongs = () => run('songs', 'readonly', (s) => s.getAll());
export const putSong = (song) => run('songs', 'readwrite', (s) => s.put(song));
export const putSongs = (songs) =>
  run('songs', 'readwrite', (s) => {
    songs.forEach((x) => s.put(x));
  });
export const deleteSong = (id) =>
  openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(['songs', 'audio'], 'readwrite');
        tx.objectStore('songs').delete(id);
        tx.objectStore('audio').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }),
  );
export const getAudio = (songId) => run('audio', 'readonly', (s) => s.get(songId));
export const putAudio = (songId, blob, name) =>
  run('audio', 'readwrite', (s) =>
    s.put({ songId, blob, name, type: blob.type, size: blob.size, addedAt: Date.now() }),
  );
export const deleteAudio = (songId) => run('audio', 'readwrite', (s) => s.delete(songId));
export const getAudioKeys = () => run('audio', 'readonly', (s) => s.getAllKeys());

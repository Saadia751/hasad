// Local storage layer: everything lives in the user's browser (IndexedDB).
// No server, no accounts. Falls back to in-memory if IndexedDB is unavailable.
window.Hasad = window.Hasad || {};

Hasad.db = (() => {
  const NAME = 'hasad',
    VERSION = 2;
  let dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no-idb'));
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        if (!db.objectStoreNames.contains('items')) db.createObjectStore('items', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos'); // item id -> photo Blob
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => db.close(); // let a newer version in another tab upgrade
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('blocked')); // an older tab holds the db open: run without storage, not hang
    });
    return dbp;
  }

  const done = (tx) =>
    new Promise((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = tx.onabort = () => rej(tx.error);
    });

  async function load() {
    const db = await open();
    const tx = db.transaction(['kv', 'items', 'photos'], 'readonly');
    const profileReq = tx.objectStore('kv').get('profile');
    const itemsReq = tx.objectStore('items').getAll();
    const photoKeys = tx.objectStore('photos').getAllKeys();
    const photoVals = tx.objectStore('photos').getAll(); // same key order as getAllKeys
    await done(tx);
    const photos = new Map(photoKeys.result.map((k, i) => [k, photoVals.result[i]]));
    const items = (itemsReq.result || [])
      .sort((a, b) => a.order - b.order)
      .map((it) => ({ ...it, img: photos.get(it.id) || null }));
    return { profile: profileReq.result || null, items };
  }

  // Writes profile and item text in one transaction (max 10 small records).
  // Photos are written only by putPhoto, so typing never rewrites them.
  async function save(state) {
    const db = await open();
    const tx = db.transaction(['kv', 'items', 'photos'], 'readwrite');
    tx.objectStore('kv').put({ name: state.name, year: state.year, theme: state.theme, note: state.note }, 'profile');
    const store = tx.objectStore('items');
    store.clear();
    state.items.forEach((it, i) => store.put({ id: it.id, title: it.title, month: it.month, order: i }));
    // drop photos of deleted items
    const ids = new Set(state.items.map((it) => it.id));
    const photos = tx.objectStore('photos');
    photos.getAllKeys().onsuccess = (e) => e.target.result.forEach((k) => ids.has(k) || photos.delete(k));
    return done(tx);
  }

  async function putPhoto(id, blob) {
    const db = await open();
    const tx = db.transaction('photos', 'readwrite');
    tx.objectStore('photos').put(blob, id);
    return done(tx);
  }

  async function wipe() {
    const db = await open();
    const tx = db.transaction(['kv', 'items', 'photos'], 'readwrite');
    ['kv', 'items', 'photos'].forEach((s) => tx.objectStore(s).clear());
    return done(tx);
  }

  return { load, save, putPhoto, wipe };
})();

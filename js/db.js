/* ============================================================
   db.js — تخزين محلي بسيط (IndexedDB) للمشاريع + السجل + الرصيد
   Tiny IndexedDB wrapper: projects, logs, ledger, settings.
   Why IndexedDB and not localStorage: project thumbnails are
   images, and localStorage caps out around 5 MB.
   ============================================================ */
const DB_NAME = 'i3lan-studio';
const DB_VER = 1;
let _db = null;

function openDB(){
  return new Promise((resolve, reject) => {
    if (_db) return resolve(_db);
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => { _db = req.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

async function dbPut(store, value, key){
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    const r = key === undefined ? os.put(value) : os.put(value, key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function dbGet(store, key){
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const r = db.transaction(store, 'readonly').objectStore(store).get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function dbAll(store){
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const r = db.transaction(store, 'readonly').objectStore(store).getAll();
    r.onsuccess = () => resolve(r.result || []);
    r.onerror = () => reject(r.error);
  });
}

async function dbDel(store, key){
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const r = db.transaction(store, 'readwrite').objectStore(store).delete(key);
    r.onsuccess = () => resolve(true);
    r.onerror = () => reject(r.error);
  });
}

async function dbClear(store){
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const r = db.transaction(store, 'readwrite').objectStore(store).clear();
    r.onsuccess = () => resolve(true);
    r.onerror = () => reject(r.error);
  });
}

/* ---- settings (plain object in kv) ---- */
async function getSettings(){
  const s = await dbGet('kv', 'settings');
  return Object.assign({ lang: 'ar', endpoint: '', model: '', plan: 'free' }, s || {});
}
async function setSettings(patch){
  const s = await getSettings();
  const next = Object.assign(s, patch);
  await dbPut('kv', next, 'settings');
  return next;
}

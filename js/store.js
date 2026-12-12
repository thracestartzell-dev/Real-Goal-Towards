/* GOAL TOWARDS — storage.
   Your notebook used to live in the browser's small "localStorage" (about 5 MB — a few dozen photos).
   It now lives in IndexedDB, the browser's real database (hundreds of MB, and on iPhone it's kept
   with the Home Screen app). The rest of the app doesn't need to know: reads and writes of the
   notebook key are redirected here. Old data moves over automatically the first time.
   This file also loads the rest of the app, in order, once your data is ready. */
(function () {
  'use strict';
  const KEY = 'fieldnotes_v1', DB = 'goal-towards', STORE = 'notebook';
  const me = document.currentScript, files = (me.dataset.load || '').split(/\s+/).filter(Boolean), VERSION = me.dataset.version || '';
  window.GT_VERSION = VERSION;
  const proto = Storage.prototype, getItem = proto.getItem, setItem = proto.setItem, removeItem = proto.removeItem;
  let current = null, db = null, writing = Promise.resolve(), failedOnce = false;

  function open() {
    return new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(Error('no indexedDB'));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  const tx = (mode, fn) => new Promise((res, rej) => {
    const t = db.transaction(STORE, mode), s = t.objectStore(STORE), q = fn(s);
    t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
  function write(json) {
    writing = writing.then(() => tx('readwrite', s => s.put(json, KEY))).catch(err => {
      if (!failedOnce) { failedOnce = true; alert('Your notebook couldn\'t be saved (' + (err && err.name || 'storage error') + '). Export a backup from the back pages now.'); }
    });
    return writing;
  }

  function loadApp() {
    let i = 0;
    (function next() {
      if (i >= files.length) return;
      const s = document.createElement('script');
      s.src = 'js/' + files[i++] + (VERSION ? '?v=' + VERSION : ''); s.onload = next;
      s.onerror = () => { console.error('Could not load ' + s.src); next(); };
      document.body.appendChild(s);
    })();
  }

  (async function boot() {
    try {
      db = await open();
      const legacy = getItem.call(localStorage, KEY);
      const stored = await tx('readonly', s => s.get(KEY));
      // localStorage copy exists only if it's newer (we remove it after moving it over)
      current = legacy != null ? legacy : (stored ?? null);
      if (legacy != null) { await tx('readwrite', s => s.put(legacy, KEY)); removeItem.call(localStorage, KEY); }
      proto.getItem = function (k) { return this === localStorage && k === KEY ? current : getItem.call(this, k); };
      proto.setItem = function (k, v) { if (this === localStorage && k === KEY) { current = String(v); write(current); return; } return setItem.call(this, k, v); };
      proto.removeItem = function (k) { if (this === localStorage && k === KEY) { current = null; writing = writing.then(() => tx('readwrite', s => s.delete(KEY))); return; } return removeItem.call(this, k); };
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      window.GTStore = { flush: () => writing, kind: 'indexeddb' };
    } catch (e) {
      // no database available: carry on with the old storage
      window.GTStore = { flush: () => Promise.resolve(), kind: 'localStorage' };
    }
    loadApp();
  })();
})();

/* GOAL TOWARDS — symbol bank.
   Keep a set of symbols in the notebook itself, so swapping one is a single tap:
   no hunting through the camera roll. Your own images live in state.symbolBank
   (saved with backups); the notebook's own doodles are always there too. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const BUILTIN = ['crown', 'star5', 'bolt', 'flame', 'heart', 'eye', 'spiral', 'sun', 'arrowup', 'mask', 'earth', 'fire', 'air', 'water', 'cube', 'crane', 'ball', 'knot', 'notes', 'juggle'];
  const INKS = { crown: '#b8861a', heart: '#a8261d', fire: '#8f1d16', flame: '#8f1d16', water: '#22408f', air: '#5b6f80', earth: '#4d5a2a', sun: '#c9921f', bolt: '#1c1b20' };
  const bank = () => { if (!Array.isArray(state.symbolBank)) state.symbolBank = []; return state.symbolBank; };
  const persist = () => { try { save(); return true; } catch (e) { alert('This device\'s storage is full. Remove some symbols or photos, or export a backup.'); return false; } };
  const builtinSrc = name => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    Sticker.doodle(name, 'bank', 120, INKS[name] || '#1c1b20', 3.4).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));

  /* shrink, keeping transparency */
  function load(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => { const img = new Image(); img.onload = () => {
        const k = Math.min(1, 800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/png'));
      }; img.onerror = rej; img.src = fr.result; };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }
  async function addFiles(files) {
    for (const f of files) {
      try { bank().push({ id: 'b' + Date.now() + Math.random().toString(36).slice(2, 6), name: f.name.replace(/\.[^.]+$/, ''), src: await load(f) }); }
      catch (e) { /* skip unreadable files */ }
    }
    persist(); paintAll();
  }

  /* ---------- the chooser (opens when you swap a symbol) ---------- */
  let target = null;
  function grid(clickable) {
    const mine = bank().map(b => `<button class="bk-item" data-bank="${b.id}" title="${esc(b.name)}"><img src="${b.src}" alt="${esc(b.name)}"></button>`).join('');
    const built = BUILTIN.map(n => `<button class="bk-item built" data-built="${n}" title="${n}"><img src="${builtinSrc(n)}" alt="${n}"></button>`).join('');
    return `<div class="bk-label pencil">my bank ${bank().length ? '' : '— nothing yet'}</div><div class="bk-grid">${mine}</div>
            <div class="bk-label pencil">the notebook's own</div><div class="bk-grid">${built}</div>`;
  }
  function choose(id) {
    target = id;
    $('bankGrid').innerHTML = grid(true);
    $('bankModal').classList.remove('hidden');
  }
  function use(src, isBuilt, name) {
    const id = target; if (!id) return;
    if (!state.tapes) state.tapes = {};
    const old = state.tapes[id] || {};
    const symbolSpot = /^(sym-|cov-|free-)/.test(id);
    const style = isBuilt ? 'plain' : (old.style && old.style !== 'plain' ? old.style : (symbolSpot ? 'symbol' : 'plain'));
    state.tapes[id] = Object.assign({ size: symbolSpot || /^art-/.test(id) ? 100 : 70, tilt: 0 }, old, { src, style, alt: name });
    if (!persist()) return;
    $('bankModal').classList.add('hidden');
    Promise.resolve(window.GTTapes.paintSlot(id)).then(() => { if (!symbolSpot) window.GTTapes.edit(id); });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#bankGrid .bk-item'); if (!b) return;
    if (b.dataset.built) use(builtinSrc(b.dataset.built), true, b.dataset.built);
    else { const it = bank().find(x => x.id === b.dataset.bank); if (it) use(it.src, false, it.name); }
  });
  window.bankClose = () => { $('bankModal').classList.add('hidden'); target = null; };
  window.bankUpload = () => { const id = target; bankClose(); window.GTTapes.pick(id); };
  window.bankEdit = () => { const id = target; bankClose(); if (state.tapes && state.tapes[id]) window.GTTapes.edit(id); };
  window.bankAddFiles = input => { addFiles([...input.files]).then(() => { if (target) $('bankGrid').innerHTML = grid(true); }); input.value = ''; };

  /* ---------- the bank on the back pages ---------- */
  function paintAll() {
    const host = $('bankHost'); if (!host) return;
    host.innerHTML = bank().length
      ? bank().map(b => `<span class="bk-item"><img src="${b.src}" alt="${esc(b.name)}"><button class="bk-x" aria-label="Remove ${esc(b.name)}" onclick="bankRemove('${b.id}')">×</button></span>`).join('')
      : '<p class="tiny">No symbols yet. Add a few drawings, icons or cut-outs and they\'ll be one tap away whenever you swap a symbol.</p>';
  }
  window.bankRemove = id => { if (!confirm('Remove this from your symbol bank? (Anything already on a page stays.)')) return; state.symbolBank = bank().filter(b => b.id !== id); persist(); paintAll(); };

  window.bankSaveCurrent = function () {
    const id = window.__tapeEditing, t = id && state.tapes && state.tapes[id]; if (!t) return;
    if (bank().some(x => x.src === t.src)) { alert('Already in your bank.'); return; }
    bank().push({ id: 'b' + Date.now(), name: t.alt || 'saved', src: t.src }); persist(); paintAll();
    alert('Saved to your bank.');
  };
  window.GTBank = { choose };
  const base = window.render;
  window.render = function () { base(); paintAll(); };
  paintAll();
})();

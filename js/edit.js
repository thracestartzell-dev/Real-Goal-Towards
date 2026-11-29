/* GOAL TOWARDS — arrange mode.
   Lets you lay out any page (and the cover) yourself:
     drag anything decorative to move it · rotate · resize · hide / show
     swap its image · add your own pictures anywhere · reset.
   Saved in state.layout and state.free, so it's part of your backups. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const DECOR = ['.swap-art', '.tape-in.filled', '.free-item', '.ticket', '.note-scrap', '.coffee', '.washi', '.sil', '.sk-deco',
    '.ligne-side', '.eye-arrow', '.eye-note', '.scape-note', '.tag-slot', '.ill-slot', '.mdoodle', '.elem', '.hdr-heart',
    '.cv', '.intro-cover .label', '.intro-cover .ttl', '.intro-cover .tag1', '.intro-cover .tag2', '#coverDoodles > span', '.cover-bg', '[data-text-key]'].join(',');
  let root = null, sel = null, drag = null;
  const X = () => { if (!state.texts || typeof state.texts !== 'object') state.texts = {}; return state.texts; };
  function applyTexts() {
    document.querySelectorAll('[data-text-key]').forEach(el => {
      if (el.dataset.orig == null) el.dataset.orig = el.dataset.hwSrc || el.textContent;
      if (el.classList.contains('swapped')) return;
      const want = X()[el.dataset.textKey] ?? el.dataset.orig;
      if (el.dataset.hwSrc !== want) { el.textContent = want; Hand.write(el); }
      el.classList.toggle('e-empty', !want.trim());
    });
  }

  const L = () => { if (!state.layout || typeof state.layout !== 'object') state.layout = {}; return state.layout; };
  const F = () => { if (!state.free || typeof state.free !== 'object') state.free = {}; return state.free; };
  const persist = () => { try { save(); } catch (e) { alert('This device\'s storage is full. Export a backup and remove some images.'); } };

  /* every decorative piece gets a stable key */
  function keyAll(scope) {
    const counts = {};
    scope.querySelectorAll(DECOR).forEach(el => {
      if (el.dataset.ekey) return;
      if (el.parentElement && el.parentElement.closest('[data-ekey]') && !el.matches('.free-item')) {
        // nested decor (e.g. a tape-in inside a row) still gets its own key
      }
      const page = el.closest('.page, .intro-cover, .top');
      const base = el.dataset.slot || el.id || ((page ? (page.id || page.className.split(' ')[0]) : 'x') + ':' + (el.className.baseVal ?? el.className).split(' ')[0]);
      counts[base] = (counts[base] || 0) + 1;
      el.dataset.ekey = counts[base] > 1 ? base + ':' + counts[base] : base;
    });
  }
  function applyOne(el) {
    const v = L()[el.dataset.ekey];
    el.style.translate = v && (v.dx || v.dy) ? `${v.dx || 0}px ${v.dy || 0}px` : '';
    el.style.rotate = v && v.rot ? v.rot + 'deg' : '';
    el.style.scale = v && v.sc && v.sc !== 1 ? String(v.sc) : '';
    el.classList.toggle('e-hidden', !!(v && v.hide));
  }
  function applyAll() {
    paintFree(); paintCoverBg(); applyTexts();
    keyAll(document);
    document.querySelectorAll('[data-ekey]').forEach(applyOne);
  }

  /* ---------- your own pictures, anywhere ---------- */
  function paintFree() {
    const free = F();
    document.querySelectorAll('.page, .intro-cover').forEach(pg => {
      const pid = pg.id || 'cover';
      let layer = pg.querySelector(':scope > .free-layer');
      const ids = free[pid] || [];
      if (!layer && !ids.length) return;
      if (!layer) { layer = document.createElement('div'); layer.className = 'free-layer'; pg.appendChild(layer); }
      layer.querySelectorAll('.free-item').forEach(n => { if (!ids.find(f => f.id === n.dataset.slot)) n.remove(); });
      ids.forEach(f => {
        let n = layer.querySelector(`[data-slot="${f.id}"]`);
        if (f.text != null) {
          if (!n) { n = document.createElement('div'); n.className = 'free-item free-text'; n.dataset.slot = f.id; n.dataset.ekey = f.id; n.style.left = f.x + 'px'; n.style.top = f.y + 'px'; layer.appendChild(n); }
          n.className = 'free-item free-text ink-' + (f.ink || 'pen');
          if (n.dataset.hwSrc !== f.text) { n.textContent = f.text; Hand.write(n, 1); }
          return;
        }
        if (!n) {
          n = document.createElement('div'); n.className = 'free-item swap-art'; n.dataset.slot = f.id; n.dataset.ekey = f.id;
          n.style.left = f.x + 'px'; n.style.top = f.y + 'px'; n.style.width = (f.w || 150) + 'px';
          layer.appendChild(n);
          if (window.GTTapes) window.GTTapes.paintSlot(f.id);
        }
      });
    });
  }
  function paintCoverBg() {
    const cov = document.querySelector('.intro-cover'); if (!cov) return;
    let bg = cov.querySelector(':scope > .cover-bg');
    if (!bg) { bg = document.createElement('div'); bg.className = 'cover-bg swap-art'; bg.dataset.slot = 'cover-bg'; bg.dataset.ekey = 'cover-bg'; cov.insertBefore(bg, cov.children[1] || null); }
    if (window.GTTapes) window.GTTapes.paintSlot('cover-bg');
  }
  window.arrangeAddPicture = function () {
    if (!root) return;
    const pid = root.id || 'cover', id = 'free-' + Date.now();
    const r = root.getBoundingClientRect();
    const y = Math.max(20, Math.min(r.height - 160, window.innerHeight / 2 - r.top - 80));
    F()[pid] = F()[pid] || []; F()[pid].push({ id, x: Math.max(10, r.width / 2 - 75), y, w: 150 });
    persist(); paintFree();
    window.GTTapes.open(id);
  };

  window.arrangeAddText = function () {
    if (!root) return;
    const t = prompt('What should it say?'); if (!t || !t.trim()) return;
    const pid = root.id || 'cover', r = root.getBoundingClientRect();
    const y = Math.max(20, Math.min(r.height - 60, window.innerHeight / 2 - r.top));
    F()[pid] = F()[pid] || []; F()[pid].push({ id: 'note-' + Date.now(), text: t.trim(), x: Math.max(10, r.width / 2 - 80), y, ink: 'pen' });
    persist(); paintFree(); keyAll(document);
  };
  const freeOf = el => { const pid = (el.closest('.page, .intro-cover') || {}).id || 'cover'; return (F()[pid] || []).find(f => f.id === el.dataset.slot); };

  /* ---------- arrange mode ---------- */
  function bar() {
    let b = $('arrangeBar'); if (b) return b;
    b = document.createElement('div'); b.id = 'arrangeBar'; b.className = 'arrange-bar';
    b.innerHTML = `<div class="ab-row ab-hint">arrange mode — tap something, then drag it, or use the buttons</div>
      <div class="ab-row">
        <button data-a="rotL" aria-label="Rotate left">⟲</button><button data-a="rotR" aria-label="Rotate right">⟳</button>
        <button data-a="smaller" aria-label="Smaller">−</button><button data-a="bigger" aria-label="Bigger">+</button>
        <button data-a="hide">hide</button><button data-a="text">edit text</button><button data-a="ink">ink</button><button data-a="swap">swap image</button><button data-a="reset">reset</button>
      </div>
      <div class="ab-row"><button data-a="add">+ add a picture</button><button data-a="addtext">+ add text</button><button data-a="showall">show hidden</button><button data-a="done" class="ab-done">done</button></div>`;
    b.addEventListener('click', e => { const a = e.target.closest('button'); if (a) act(a.dataset.a); });
    document.body.appendChild(b); return b;
  }
  function selectEl(el) {
    if (sel) sel.classList.remove('e-sel');
    sel = el; if (el) el.classList.add('e-sel');
    const b = bar(), on = !!el;
    b.querySelectorAll('[data-a=rotL],[data-a=rotR],[data-a=smaller],[data-a=bigger],[data-a=hide],[data-a=reset]').forEach(x => x.disabled = !on);
    const isFreeText = !!(el && el.classList.contains('free-text'));
    const sw = b.querySelector('[data-a=swap]'); sw.disabled = !(el && el.dataset.slot) || isFreeText;
    b.querySelector('[data-a=text]').disabled = !(el && (el.dataset.textKey || isFreeText));
    b.querySelector('[data-a=ink]').disabled = !isFreeText;
    b.querySelector('[data-a=hide]').textContent = el && el.classList.contains('e-hidden') ? 'show' : (el && el.classList.contains('free-item') ? 'remove' : 'hide');
  }
  function upd(fn) {
    if (!sel) return; const k = sel.dataset.ekey, v = L()[k] = L()[k] || {};
    fn(v); if (!v.dx && !v.dy && !v.rot && (!v.sc || v.sc === 1) && !v.hide) delete L()[k];
    applyOne(sel); persist();
  }
  function act(a) {
    if (a === 'done') return window.arrangeOff();
    if (a === 'add') return window.arrangeAddPicture();
    if (a === 'addtext') return window.arrangeAddText();
    if (a === 'text' && sel) {
      if (sel.classList.contains('free-text')) { const f = freeOf(sel); const t = prompt('Edit the text:', f.text); if (t == null) return; f.text = t; persist(); paintFree(); return; }
      const k = sel.dataset.textKey, cur = X()[k] ?? sel.dataset.orig;
      const t = prompt('Edit the text (leave empty to clear it):', cur); if (t == null) return;
      if (t === sel.dataset.orig) delete X()[k]; else X()[k] = t;
      persist(); applyTexts(); return;
    }
    if (a === 'ink' && sel && sel.classList.contains('free-text')) { const f = freeOf(sel), order = ['pen', 'pencil', 'red', 'blue', 'marker']; f.ink = order[(order.indexOf(f.ink || 'pen') + 1) % order.length]; persist(); paintFree(); return; }
    if (a === 'showall') { Object.keys(L()).forEach(k => { if (L()[k].hide) { delete L()[k].hide; } }); persist(); applyAll(); return; }
    if (!sel) return;
    if (a === 'rotL') upd(v => v.rot = (v.rot || 0) - 5);
    if (a === 'rotR') upd(v => v.rot = (v.rot || 0) + 5);
    if (a === 'smaller') upd(v => v.sc = Math.max(.3, Math.round(((v.sc || 1) - .1) * 10) / 10));
    if (a === 'bigger') upd(v => v.sc = Math.min(3, Math.round(((v.sc || 1) + .1) * 10) / 10));
    if (a === 'reset') { if (sel.dataset.textKey) { delete X()[sel.dataset.textKey]; applyTexts(); } upd(v => { delete v.dx; delete v.dy; delete v.rot; delete v.sc; delete v.hide; }); }
    if (a === 'swap' && sel.dataset.slot) window.GTTapes.open(sel.dataset.slot);
    if (a === 'hide') {
      if (sel.classList.contains('free-item')) {
        if (!confirm(sel.classList.contains('free-text') ? 'Remove this text from the page?' : 'Remove this picture from the page?')) return;
        const id = sel.dataset.slot, pid = (sel.closest('.page, .intro-cover').id || 'cover');
        F()[pid] = (F()[pid] || []).filter(f => f.id !== id); delete L()[id]; if (state.tapes) delete state.tapes[id];
        sel.remove(); selectEl(null); persist(); return;
      }
      upd(v => v.hide = !v.hide); selectEl(sel);
    }
  }

  function onDown(e) {
    if (!root) return;
    if (e.target.closest('#arrangeBar, .modal')) return;
    // pick the smallest piece under the finger (so a note inside a scrap, or a picture under text, can be reached)
    let el = null, best = Infinity;
    document.querySelectorAll('.arrange-root [data-ekey]').forEach(n => {
      const r = n.getBoundingClientRect();
      if (!r.width || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      const a = r.width * r.height; if (a < best) { best = a; el = n; }
    });
    if (e.target.closest('.nav')) el = null;
    if (!el || !el.closest('.arrange-root')) { if (!e.target.closest('.nav')) selectEl(null); return; }
    e.preventDefault(); e.stopPropagation();
    selectEl(el);
    const v = L()[el.dataset.ekey] || {};
    drag = { el, x: e.clientX, y: e.clientY, dx: v.dx || 0, dy: v.dy || 0, moved: false };
    el.setPointerCapture && el.setPointerCapture(e.pointerId);
  }
  function onMove(e) {
    if (!drag) return;
    const mx = e.clientX - drag.x, my = e.clientY - drag.y;
    if (Math.abs(mx) + Math.abs(my) > 3) drag.moved = true;
    drag.el.style.translate = `${drag.dx + mx}px ${drag.dy + my}px`;
  }
  function onUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) { const mx = e.clientX - d.x, my = e.clientY - d.y; const prev = sel; sel = d.el; upd(v => { v.dx = Math.round(d.dx + mx); v.dy = Math.round(d.dy + my); }); sel = prev; }
  }
  const block = e => { if (!root || e.target.closest('#arrangeBar, .modal, .nav')) return; if (e.target.closest('.arrange-root')) { e.preventDefault(); e.stopPropagation(); } };

  window.arrangeOn = function (scope) {
    root = scope || document.querySelector('.page.active');
    if (!root) return;
    applyAll();
    document.body.classList.add('arranging');
    root.classList.add('arrange-root');
    if (root.matches('.intro-cover')) document.querySelector('.top').classList.add('no-arrange');
    else document.querySelector('.top').classList.add('arrange-root');
    bar().hidden = false; selectEl(null);
  };
  window.arrangeOff = function () {
    document.body.classList.remove('arranging');
    document.querySelectorAll('.arrange-root').forEach(x => x.classList.remove('arrange-root'));
    if (sel) sel.classList.remove('e-sel'); sel = null;
    const b = $('arrangeBar'); if (b) b.hidden = true;
    if (root && root.matches('.intro-cover')) closeCoverEdit();
    root = null;
  };

  /* ---------- the cover ---------- */
  function closeCoverEdit() {
    const bi = $('bookIntro'); bi.classList.remove('cover-edit'); bi.classList.add('is-gone');
  }
  window.editCover = function () {
    const bi = $('bookIntro'); if (!bi) return;
    bi.classList.remove('is-gone'); bi.classList.add('cover-edit');
    window.arrangeOn(bi.querySelector('.intro-cover'));
  };
  window.previewCover = function () {
    const bi = $('bookIntro'); if (!bi) return;
    bi.classList.remove('is-gone', 'cover-edit');
    const cov = bi.querySelector('.intro-cover'); cov.style.animation = 'none'; void cov.offsetWidth; cov.style.animation = '';
    setTimeout(() => bi.classList.add('is-gone'), 3300);
  };
  window.coverReset = function () {
    if (!confirm('Put the cover back to how it started? (Your pictures on it are removed.)')) return;
    Object.keys(L()).forEach(k => { const el = document.querySelector(`.intro-cover [data-ekey="${CSS.escape(k)}"]`); if (el) delete L()[k]; });
    (F().cover || []).forEach(f => { if (state.tapes) delete state.tapes[f.id]; }); delete F().cover;
    if (state.tapes) delete state.tapes['cover-bg'];
    persist(); document.querySelectorAll('.intro-cover .free-item').forEach(n => n.remove()); applyAll();
  };

  document.addEventListener('pointerdown', onDown, true);
  document.addEventListener('pointermove', onMove, true);
  document.addEventListener('pointerup', onUp, true);
  document.addEventListener('click', block, true);
  document.addEventListener('dblclick', block, true);

  const base = window.render;
  window.render = function () { base(); applyAll(); };
  applyAll();
  // while arranging, follow page changes
  const baseShow = window.showPage;
  window.showPage = function (id) { const was = !!root && !root.matches('.intro-cover'); if (was) window.arrangeOff(); baseShow(id); if (was) window.arrangeOn(); };
})();

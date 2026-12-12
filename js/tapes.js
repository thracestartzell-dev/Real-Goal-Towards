/* GOAL TOWARDS — "tape something in"
   A few spots across the notebook where you can drop in any image.
   The picture is processed on your device so it sits on the paper:
     ink     – redrawn as a pen sketch (the eagle look)
     print   – a photo print, taped on
     xerox   – a gritty black-and-white photocopy, stapled
     sticker – cut out from its white background, with a white die-cut edge
   Saved in your normal data (state.tapes), so backups include them. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const STYLES = [['symbol', 'transparent symbol'], ['plain', 'as is'], ['ink', 'pen sketch'], ['print', 'photo print'], ['xerox', 'photocopy'], ['sticker', 'cut-out sticker']];
  const cache = {};
  let editing = null;

  const ensure = () => { if (!state.tapes || typeof state.tapes !== 'object') state.tapes = {}; };
  const persist = () => { try { save(); return true; } catch (e) { alert('This device\'s storage is full. Remove a taped-in image or a journal photo, or export a backup.'); return false; } };

  /* ---------- load + shrink the original ---------- */
  function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  function shrink(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = async () => {
        try {
          const img = await loadImage(fr.result), max = 900;
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.86));
        } catch (e) { rej(e); }
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }

  /* ---------- processing ---------- */
  function lumArray(ctx, w, h) {
    const d = ctx.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) L[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    return L;
  }
  function blurred(img, w, h, factor) {          // cheap big blur: shrink then stretch
    const s = document.createElement('canvas'); s.width = Math.max(2, Math.round(w / factor)); s.height = Math.max(2, Math.round(h / factor));
    s.getContext('2d').drawImage(img, 0, 0, s.width, s.height);
    const b = document.createElement('canvas'); b.width = w; b.height = h;
    const bx = b.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(s, 0, 0, w, h);
    return lumArray(bx, w, h);
  }
  function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  async function render(t) {
    const key = t.src.length + ':' + t.src.slice(-40) + ':' + t.style;
    if (cache[key]) return cache[key];
    const img = await loadImage(t.src);
    const w = img.width, h = img.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    let url;
    if (t.style === 'print' || t.style === 'plain') {
      url = t.src;
    } else if (t.style === 'xerox') {
      const L = lumArray(x, w, h), out = x.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        const px = i % w, py = (i / w) | 0, n = hash(px, py);
        let v = (L[i] - 0.5) * 2.3 + 0.55 + (n - 0.5) * 0.18;
        v = v < 0.42 ? 0.08 : v < 0.6 ? 0.45 + (n > 0.5 ? 0.2 : -0.1) : 0.96;
        const g = Math.round(v * 255); out.data.set([g, g * 0.985, g * 0.96, 255], i * 4);
      }
      x.putImageData(out, 0, 0); url = c.toDataURL('image/jpeg', 0.85);
    } else if (t.style === 'sticker' || t.style === 'symbol') {
      const d = x.getImageData(0, 0, w, h), p = d.data;
      // estimate the background from the image's edges
      let br = 0, bg = 0, bb = 0, n = 0;
      const sample = (px, py) => { const i = (py * w + px) * 4; br += p[i]; bg += p[i + 1]; bb += p[i + 2]; n++; };
      for (let px = 0; px < w; px += 3) { sample(px, 0); sample(px, h - 1); }
      for (let py = 0; py < h; py += 3) { sample(0, py); sample(w - 1, py); }
      br /= n; bg /= n; bb /= n;
      for (let i = 0; i < w * h; i++) {
        const r = p[i * 4], g = p[i * 4 + 1], b = p[i * 4 + 2];
        const dist = Math.hypot(r - br, g - bg, b - bb);
        const a = Math.max(0, Math.min(1, (dist - 18) / 70));
        p[i * 4 + 3] = Math.round(a * 255);
        if (a > 0.02) {
          p[i * 4] = Math.max(0, Math.min(255, (r - br * (1 - a)) / a));
          p[i * 4 + 1] = Math.max(0, Math.min(255, (g - bg * (1 - a)) / a));
          p[i * 4 + 2] = Math.max(0, Math.min(255, (b - bb * (1 - a)) / a));
        }
      }
      x.putImageData(d, 0, 0); url = c.toDataURL('image/png');
    } else { // ink — the eagle look
      const L = lumArray(x, w, h), B = blurred(img, w, h, 24);
      const S = blurred(img, w, h, 1.6);   // slight smoothing for edges
      const out = x.createImageData(w, h);
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const i = py * w + px;
        const v = Math.min(1, L[i] / Math.max(0.04, B[i]) * 0.86);
        // pen edges from the smoothed image
        let e = 0;
        if (px > 0 && py > 0 && px < w - 1 && py < h - 1) {
          const gx = S[i + 1] - S[i - 1], gy = S[i + w] - S[i - w];
          e = Math.hypot(gx, gy) > 0.12 ? 0.9 : 0;
        }
        const d1 = (px + py) % 5, d2 = ((px - py) % 6 + 6) % 6, d3 = (px + py) % 7;
        let ink = 0;
        if (v < 0.28) ink = 1;
        else if (v < 0.5) ink = (d1 < 1.2 || d2 < 1.2) ? 1 : 0;
        else if (v < 0.68) ink = d3 < 1.1 ? 0.8 : 0;
        ink = Math.max(ink, e) * (0.75 + hash(px, py) * 0.4);
        const fx = Math.min(px / (w * 0.08), 1, (w - px) / (w * 0.08)), fy = Math.min(py / (h * 0.08), 1, (h - py) / (h * 0.1));
        ink *= Math.max(0, Math.min(fx, fy));
        out.data.set([28, 27, 32, Math.round(Math.min(1, ink) * 255)], i * 4);
      }
      x.putImageData(out, 0, 0); url = c.toDataURL('image/png');
    }
    cache[key] = url;
    return url;
  }

  /* ---------- paint the spots ---------- */
  async function paint(el) {
    ensure();
    const id = el.dataset.slot, t = state.tapes[id];
    if (!t) {
      el.className = 'tape-in empty';
      el.innerHTML = `<button class="tape-add pencil" type="button" aria-label="Tape an image into this spot"><span data-hand>+ tape something in</span></button>`;
      el.querySelector('button').onclick = () => (window.GTBank ? window.GTBank.choose(id) : pick(id));
      Hand.scan(el);
      return;
    }
    el.className = 'tape-in filled';
    const url = await render(t);
    el.innerHTML = `<button class="taped style-${t.style}" type="button" aria-label="Change this taped-in image" style="width:${t.size || 70}%;transform:rotate(${t.tilt || 0}deg)">
      ${t.style === 'print' ? '<span class="tape tp-a"></span><span class="tape tp-b"></span>' : ''}${t.style === 'xerox' ? '<span class="staple"></span>' : ''}
      <img src="${url}" alt="${t.alt ? esc(t.alt) : 'An image I taped into my notebook'}"></button>`;
    el.querySelector('button').onclick = () => openEditor(id);
  }
  function slotEl(id) { return document.querySelector(`[data-slot="${id}"]`); }
  window.GTTapes = { paintSlot: id => paintSlot(id), pick: id => pick(id), open: id => openArt(id), edit: id => openEditor(id) };
  async function paintArt(el) {
    ensure();
    const id = el.dataset.slot, t = state.tapes[id];
    let box = el.querySelector(':scope > .swap-img');
    if (!t) { el.classList.remove('swapped'); if (box) box.remove(); return; }
    const url = await render(t);
    if (!box) { box = document.createElement('span'); box.className = 'swap-img'; el.appendChild(box); }
    box.innerHTML = `<span class="taped style-${t.style}" style="width:${t.size || 100}%;transform:rotate(${t.tilt || 0}deg)">${t.style === 'print' ? '<span class="tape tp-a"></span><span class="tape tp-b"></span>' : ''}${t.style === 'xerox' ? '<span class="staple"></span>' : ''}<img src="${url}" alt="${t.alt ? esc(t.alt) : 'My own image'}"></span>`;
    el.classList.add('swapped');
  }
  function paintSlot(id) { const el = slotEl(id); if (!el) return; return el.classList.contains('swap-art') ? paintArt(el) : paint(el); }
  function paintAll() {
    document.querySelectorAll('.tape-in[data-slot]').forEach(paint);
    document.querySelectorAll('.swap-art[data-slot]').forEach(paintArt);
  }
  /* double-click, or press and hold, any drawing to swap it */
  function openArt(id) { ensure(); if (state.tapes[id]) openEditor(id); else if (window.GTBank) window.GTBank.choose(id); else pick(id); }
  // delegated, so pictures added later work too
  const artOf = e => {
    if (document.body.classList.contains('arranging') || !e.target.closest) return null;
    if (e.target.closest('button, input, textarea, select, label, a, .modal, .nav')) { const own = e.target.closest('.swap-art[data-slot]'); return own && own.contains(e.target) && !e.target.closest('.check, .tape-add') ? own : null; }
    let el = e.target.closest('.swap-art[data-slot]');
    if (el) return el;
    // text can sit on top of a picture (e.g. the dancers in the effort box): find the picture under the finger
    let best = null, area = Infinity;
    document.querySelectorAll('.page.active .swap-art[data-slot], .top .swap-art[data-slot]').forEach(n => {
      const r = n.getBoundingClientRect();
      if (!r.width || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      if (r.width * r.height < area) { area = r.width * r.height; best = n; }
    });
    return best;
  };
  document.addEventListener('dblclick', e => { const el = artOf(e); if (!el) return; e.preventDefault(); try { window.getSelection().removeAllRanges(); } catch (x) {} openArt(el.dataset.slot); });
  document.addEventListener('mousedown', e => { if (e.detail > 1 && artOf(e)) e.preventDefault(); });
  let lp = null;
  document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; const el = artOf(e); if (!el) return; const sx = e.clientX, sy = e.clientY; lp = { t: setTimeout(() => { lp = null; lpFired = Date.now(); openArt(el.dataset.slot); }, 600), sx, sy }; });
  // lifting the finger after a long press must not also tap whatever just opened under it
  let lpFired = 0;
  document.addEventListener('click', e => { if (Date.now() - lpFired < 800) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('touchend', e => { if (Date.now() - lpFired < 800) e.preventDefault(); }, { passive: false, capture: true });
  const cancelLp = e => { if (!lp) return; if (e.type === 'pointermove' && Math.hypot(e.clientX - lp.sx, e.clientY - lp.sy) < 10) return; clearTimeout(lp.t); lp = null; };
  // iPhone: a hold on text (e.g. over the dancers) can fire pointercancel for text selection,
  // so only a real finger move or lift ends the hold
  ['pointerup', 'pointermove'].forEach(ev => document.addEventListener(ev, cancelLp));
  document.addEventListener('touchmove', e => { const t = e.touches[0]; if (lp && t && Math.hypot(t.clientX - lp.sx, t.clientY - lp.sy) >= 10) { clearTimeout(lp.t); lp = null; } }, { passive: true });
  document.addEventListener('touchend', () => { if (lp) { clearTimeout(lp.t); lp = null; } }, { passive: true });
  // no text selection or callout popping up while holding a picture that has text over it
  document.addEventListener('selectstart', e => { if (lp) e.preventDefault(); });
  try {
    if (!localStorage.getItem('gt_swaphint')) {
      const tip = document.createElement('div'); tip.className = 'swap-hint';
      tip.textContent = 'tip: double-click (or press and hold) any drawing to swap in your own image';
      document.body.appendChild(tip);
      setTimeout(() => tip.classList.add('on'), 4200); setTimeout(() => tip.classList.remove('on'), 10500); setTimeout(() => tip.remove(), 11200);
      localStorage.setItem('gt_swaphint', '1');
    }
  } catch (e) {}

  /* ---------- choosing + editing ---------- */
  function pick(id) {
    const f = $('tapeFile'); f.value = ''; f.dataset.slot = id; f.click();
  }
  $('tapeFile').addEventListener('change', async e => {
    const file = e.target.files[0], id = e.target.dataset.slot; if (!file || !id) return;
    try {
      ensure();
      const src = await shrink(file), old = state.tapes[id];
      state.tapes[id] = Object.assign({ style: id.startsWith('sym-') ? 'symbol' : id === 'cover-bg' ? 'print' : id.startsWith('free-') ? 'sticker' : 'ink', size: (/^(art-|sym-|free-|cov-)/.test(id) || id === 'cover-bg') ? 100 : 70, tilt: id === 'cover-bg' || id.startsWith('free-') ? 0 : Math.round((Math.random() - 0.5) * 8), _t: 0 }, old || {}, { src, alt: file.name.replace(/\.[^.]+$/, '') });
      if (!persist()) { if (old) state.tapes[id] = old; else delete state.tapes[id]; return; }
      await paintSlot(id);
      openEditor(id);
    } catch (err) { alert('That image could not be opened. Try a JPG or PNG.'); }
  });

  async function openEditor(id) {
    ensure(); editing = id; window.__tapeEditing = id; const t = state.tapes[id]; if (!t) return;
    if (t.size == null) t.size = (id.startsWith('art-') || id.startsWith('sym-')) ? 100 : 70;
    $('tapeStyles').innerHTML = STYLES.map(([k, label]) => `<button type="button" class="chip ${t.style === k ? 'selected' : ''}" data-style="${k}">${label}</button>`).join('');
    $('tapeStyles').querySelectorAll('button').forEach(b => b.onclick = async () => { t.style = b.dataset.style; persist(); await refresh(); openEditor(id); });
    $('tapeSize').value = t.size || 70; $('tapeTilt').value = t.tilt || 0;
    $('tapePreview').innerHTML = `<img src="${await render(t)}" alt="">`;
    $('tapePreview').className = 'tape-preview style-' + t.style;
    $('tapeRemove').textContent = /^(art-|sym-|cov-)/.test(id) || id === 'cover-bg' ? 'bring back the original' : 'peel it off';
    $('tapeSize').min = id.startsWith('art-') || id.startsWith('sym-') ? 40 : 30;
    $('tapeSize').max = /^(sym-|cov-|art-|free-)/.test(id) ? 300 : 100;
    $('tapeModal').classList.remove('hidden');
  }
  async function refresh() { if (editing) await paintSlot(editing); }
  $('tapeSize').addEventListener('input', e => { const t = state.tapes[editing]; if (!t) return; t.size = +e.target.value; refresh(); });
  $('tapeTilt').addEventListener('input', e => { const t = state.tapes[editing]; if (!t) return; t.tilt = +e.target.value; refresh(); });
  $('tapeSize').addEventListener('change', persist); $('tapeTilt').addEventListener('change', persist);
  window.closeTape = () => { $('tapeModal').classList.add('hidden'); editing = null; };
  window.replaceTape = () => { const id = editing; closeTape(); pick(id); };
  window.removeTape = () => { if (!editing) return; const art = /^(art-|sym-|cov-)/.test(editing) || editing === 'cover-bg'; if (!confirm(art ? 'Put the original drawing back?' : 'Peel this image off the page?')) return; delete state.tapes[editing]; persist(); const id = editing; closeTape(); paintSlot(id); };

  /* repaint after data changes (import, etc.) */
  const baseRender = window.render;
  window.render = function () { baseRender(); paintAll(); };
  paintAll();
})();

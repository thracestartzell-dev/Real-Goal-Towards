/* GOAL TOWARDS V9 — "the hand"
   ------------------------------------------------------------------
   Two small engines that make the screen look written, not typeset.

   1. Hand.write(el)  — takes the text inside an element and re-lays it
      out glyph by glyph. Every letter gets its own slant, baseline
      wobble, size, pen pressure and spacing; words drift up and down
      the line like a real hand does; a few letters get a second pen
      pass. The variation is SEEDED from the text itself, so the same
      sentence always looks the same (it doesn't "wiggle" when the app
      re-renders) while two copies of the letter "e" never match.
      The text stays real text: selectable, searchable, readable.

   2. Sketch.*  — draws pen marks as tapered ink strokes (thick in the
      middle, lifting off at the ends, never perfectly straight):
      check boxes, ticks, strike-throughs, underlines, loops, arrows,
      tally marks, hatched progress bars, asterisks.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  /* ---------- seeded randomness ---------- */
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = typeof seed === 'number' ? seed >>> 0 : hash(String(seed));
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const between = (r, a, b) => a + (b - a) * r();
  const f = n => Math.round(n * 100) / 100;

  /* ================================================================
     1. HANDWRITING
     ================================================================ */
  const Hand = {};

  /* intensity: 1 = normal ballpoint, ~1.6 = fast marker, ~.6 = careful small notes */
  Hand.write = function (el, intensity) {
    if (!el) return;
    const k = Number(intensity ?? el.dataset.hand) || 1;
    const text = el.textContent;
    if (el.dataset.hwSrc === text && el.querySelector('.g')) return; // already written
    el.dataset.hwSrc = text;
    if (!text.trim()) { el.textContent = text; return; }

    const r = rng(text + '|' + (el.id || el.className || ''));
    const frag = document.createDocumentFragment();
    const tokens = text.split(/(\s+)/);
    let drift = between(r, -1, 1) * 0.02;          // baseline random walk (em)
    let pressure = between(r, 0.86, 1);            // pen pressure, changes slowly
    let prevChar = '';

    for (const tok of tokens) {
      if (!tok) continue;
      if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); continue; }

      const w = document.createElement('span');
      w.className = 'w';
      drift = Math.max(-0.06, Math.min(0.06, drift + between(r, -0.025, 0.025) * k));
      const wordTilt = between(r, -1.2, 1.2) * k;
      w.style.cssText =
        `--wy:${f(drift * 100) / 100}em;--wr:${f(wordTilt)}deg;margin-left:${f(between(r, -0.03, 0.09) * k)}em`;

      for (const ch of Array.from(tok)) {
        const g = document.createElement('span');
        g.className = 'g';
        pressure = Math.max(0.72, Math.min(1, pressure + between(r, -0.07, 0.07)));
        let rot = between(r, -3.2, 3.2) * k;
        let sc = between(r, 0.93, 1.06);
        // the same letter twice in a row is where fonts give themselves away
        if (ch === prevChar) { rot = -rot + (rot >= 0 ? -1.4 : 1.4) * k; sc = 2 - sc + between(r, -0.03, 0.03); }
        if (/[A-Z0-9]/.test(ch)) sc *= between(r, 1, 1.07);
        const y = between(r, -0.045, 0.045) * k;
        const sp = between(r, -0.025, 0.035) * k;
        g.style.cssText = `--r:${f(rot)}deg;--y:${f(y * 100) / 100}em;--s:${f(sc)};--o:${f(pressure)};margin-right:${f(sp * 100) / 100}em`;
        if (r() < 0.05 * k && /[a-zA-Z]/.test(ch)) g.classList.add('o2'); // second pen pass
        g.textContent = ch;
        w.appendChild(g);
        prevChar = ch;
      }
      frag.appendChild(w);
    }
    el.textContent = '';
    el.appendChild(frag);
  };

  Hand.scan = function (root) {
    (root || document).querySelectorAll('[data-hand]').forEach(el => Hand.write(el));
  };

  /* ================================================================
     2. PEN MARKS
     ================================================================ */
  const Sketch = {};

  /* turn a centre-line into a filled, tapered ink stroke */
  function inkPath(pts, w, taper = 0.75) {
    const n = pts.length;
    if (n < 2) return '';
    const L = [], Rt = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      const t = i / (n - 1);
      const prof = (1 - taper) + taper * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.45);
      const hw = Math.max(0.18, (w * prof) / 2);
      L.push([pts[i][0] - ty * hw, pts[i][1] + tx * hw]);
      Rt.push([pts[i][0] + ty * hw, pts[i][1] - tx * hw]);
    }
    let d = `M${f(L[0][0])} ${f(L[0][1])}`;
    for (let i = 1; i < n; i++) d += `L${f(L[i][0])} ${f(L[i][1])}`;
    for (let i = n - 1; i >= 0; i--) d += `L${f(Rt[i][0])} ${f(Rt[i][1])}`;
    return d + 'Z';
  }

  /* a line from a to b that bows and trembles a little, like a hand */
  function wobble(r, a, b, amp, steps) {
    const n = steps || Math.max(8, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const b1 = between(r, -amp, amp), b2 = between(r, -amp, amp) * 0.5, ph = between(r, 0, 6.28);
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const off = b1 * Math.sin(Math.PI * t) + b2 * Math.sin(2 * Math.PI * t + ph) + between(r, -0.12, 0.12);
      out.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
    }
    return out;
  }

  function quad(r, a, c, b, n, jit) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0] + between(r, -jit, jit),
                u * u * a[1] + 2 * u * t * c[1] + t * t * b[1] + between(r, -jit, jit)]);
    }
    return out;
  }

  function svg(w, h, body, cls, extra) {
    return `<svg class="sk ${cls || ''}" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${f(w)} ${f(h)}" aria-hidden="true" focusable="false" ${extra || ''}>${body}</svg>`;
  }
  const fill = (d, color, op) => `<path d="${d}" fill="${color}"${op != null ? ` opacity="${op}"` : ''}/>`;

  /* hand-drawn check box: four separate strokes, corners overshoot */
  Sketch.box = function (seed, size = 26, color = 'var(--ink)') {
    const r = rng('box' + seed), p = 4, s = size;
    const ov = () => between(r, -1, 3.2), j = () => between(r, -1.3, 1.3);
    const sides = [
      [[p - ov(), p + j()], [s - p + ov(), p + j()]],
      [[s - p + j(), p - ov()], [s - p + j(), s - p + ov()]],
      [[s - p + ov(), s - p + j()], [p - ov(), s - p + j()]],
      [[p + j(), s - p + ov()], [p + j(), p - ov()]]
    ];
    let body = '';
    sides.forEach(([a, b]) => { body += fill(inkPath(wobble(r, a, b, 0.9), between(r, 1.25, 1.75), 0.55), color, between(r, 0.82, 0.98)); });
    return svg(s + 2, s + 2, `<g transform="rotate(${f(between(r, -4, 4))} ${s / 2} ${s / 2})">${body}</g>`, 'sk-box');
  };

  /* a fast tick that overshoots the box */
  Sketch.tick = function (seed, size = 26, color = 'var(--ink)') {
    const r = rng('tick' + seed), s = size;
    const a = [s * between(r, 0.12, 0.22), s * between(r, 0.48, 0.58)];
    const m = [s * between(r, 0.38, 0.46), s * between(r, 0.8, 0.9)];
    const b = [s * between(r, 1.05, 1.25), s * between(r, -0.3, -0.1)];
    const pts = quad(r, a, [a[0] + s * 0.1, m[1] - s * 0.05], m, 7, 0.2)
      .concat(quad(r, m, [s * 0.62, s * 0.3], b, 14, 0.25).slice(1));
    return svg(s * 1.35, s * 1.35, `<g transform="translate(0 ${s * 0.3})">${fill(inkPath(pts, between(r, 2.6, 3.3), 0.8), color)}</g>`, 'sk-tick', 'style="overflow:visible"');
  };

  /* strike-through that stretches to whatever it's laid over */
  Sketch.strike = function (seed, color = 'var(--ink)') {
    const r = rng('strike' + seed), W = 200, H = 20;
    const pts = wobble(r, [between(r, -4, 4), H / 2 + between(r, 0, 3)], [W + between(r, 0, 8), H / 2 - between(r, 1, 4)], 2.2, 40);
    return `<svg class="sk sk-strike" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${fill(inkPath(pts, 2.1, 0.6), color, 0.85)}</svg>`;
  };

  /* underline; passes=2 gives the hasty double underline */
  Sketch.underline = function (seed, passes = 1, color = 'var(--ink)', weight = 2.2) {
    const r = rng('ul' + seed), W = 200, H = 16;
    let body = '';
    for (let i = 0; i < passes; i++) {
      const y = 5 + i * 5;
      const pts = wobble(r, [between(r, -3, 8), y + between(r, 0, 2)], [W - between(r, 0, 20) * i, y - between(r, 0, 2.5)], 2.4, 40);
      body += fill(inkPath(pts, weight * (i ? 0.8 : 1), 0.85), color, i ? 0.8 : 0.92);
    }
    return `<svg class="sk sk-ul" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;
  };

  /* a loop drawn around something — never quite closes */
  Sketch.loop = function (seed, w = 80, h = 50, color = 'var(--red)', weight = 2.3) {
    const r = rng('loop' + seed), cx = w / 2, cy = h / 2;
    const turns = between(r, 1.08, 1.22), start = between(r, -2.6, -1.8), n = 70;
    const h1 = between(r, 0.03, 0.07), p1 = between(r, 0, 6.28), h2 = between(r, 0.02, 0.05), p2 = between(r, 0, 6.28);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, ang = start + t * turns * Math.PI * 2;
      const grow = 1 + (t - 0.5) * 0.09;
      const wob = 1 + h1 * Math.sin(ang * 2 + p1) + h2 * Math.sin(ang * 3 + p2);
      pts.push([cx + Math.cos(ang) * (w / 2 - 4) * grow * wob, cy + Math.sin(ang) * (h / 2 - 4) * grow * wob]);
    }
    const tilt = between(r, -7, 7);
    return svg(w, h, `<g transform="rotate(${f(tilt)} ${cx} ${cy})">${fill(inkPath(pts, weight, 0.7), color, 0.9)}</g>`, 'sk-loop', 'style="overflow:visible"');
  };

  /* curved arrow; dir = 1 points right, -1 left */
  Sketch.arrow = function (seed, w = 60, h = 30, color = 'var(--ink)', dir = 1, weight = 1.9) {
    const r = rng('arr' + seed);
    const a = [4, h * between(r, 0.6, 0.85)], b = [w - 6, h * between(r, 0.25, 0.45)];
    const c = [w * between(r, 0.4, 0.6), h * between(r, -0.1, 0.25)];
    const shaft = quad(r, a, c, b, 22, 0.25);
    const end = shaft[shaft.length - 1], prev = shaft[shaft.length - 4];
    const ang = Math.atan2(end[1] - prev[1], end[0] - prev[0]);
    const hl = between(r, 7, 10);
    const h1 = [end[0] - Math.cos(ang - 0.5) * hl, end[1] - Math.sin(ang - 0.5) * hl];
    const h2 = [end[0] - Math.cos(ang + 0.55) * hl, end[1] - Math.sin(ang + 0.55) * hl];
    const body = fill(inkPath(shaft, weight, 0.7), color) +
      fill(inkPath(wobble(r, h1, end, 0.4, 6), weight * 0.95, 0.5), color) +
      fill(inkPath(wobble(r, end, h2, 0.4, 6), weight * 0.95, 0.5), color);
    const flip = dir < 0 ? ` transform="translate(${w} 0) scale(-1 1)"` : '';
    return svg(w, h, `<g${flip}>${body}</g>`, 'sk-arrow', 'style="overflow:visible"');
  };

  /* tally marks: |||| with a slash through every five */
  Sketch.tally = function (seed, count, color = 'var(--ink)', cap = 40) {
    const r = rng('tally' + seed), shown = Math.min(count, cap);
    const groups = Math.ceil(shown / 5), H = 34, gap = 9, gw = 34;
    let body = '', x = 4;
    for (let g = 0; g < groups; g++) {
      const inG = Math.min(5, shown - g * 5), sticks = Math.min(4, inG);
      const gx = x;
      for (let i = 0; i < sticks; i++) {
        const sx = gx + 4 + i * 7 + between(r, -1, 1);
        const top = [sx + between(r, -1, 2), 4 + between(r, -1, 2)], bot = [sx + between(r, -2, 1), H - 4 + between(r, -2, 1)];
        body += fill(inkPath(wobble(r, top, bot, 0.8, 10), between(r, 1.6, 2.1), 0.6), color, between(r, 0.8, 0.97));
      }
      if (inG === 5) {
        const a = [gx - 1, H - 9 + between(r, -2, 2)], b = [gx + 4 + 3 * 7 + 7, 9 + between(r, -2, 2)];
        body += fill(inkPath(wobble(r, a, b, 1.2, 14), 1.9, 0.7), color, 0.9);
      }
      x += gw + gap;
    }
    return svg(Math.max(10, x), H, body, 'sk-tally', 'style="overflow:visible"');
  };

  /* progress bar drawn as a pen outline with hatching inside */
  Sketch.hatchBar = function (seed, pct, color = 'var(--ink)', fillColor = 'var(--red)') {
    const r = rng('bar' + seed), W = 300, H = 22, p = Math.max(0, Math.min(1, pct));
    let body = '';
    const edges = [[[2, 3], [W - 2, 4]], [[W - 3, 2], [W - 2, H - 2]], [[W - 1, H - 3], [3, H - 2]], [[3, H - 1], [2, 2]]];
    edges.forEach(([a, b]) => { body += fill(inkPath(wobble(r, a, b, 1.1, 30), 1.6, 0.5), color, 0.9); });
    const fx = 4 + (W - 8) * p;
    for (let x = 0; x < fx + 6; x += between(r, 5, 7)) {
      const a = [Math.min(fx, x), H - 4 + between(r, -1, 1)], b = [Math.min(fx, x + 7), 4 + between(r, -1, 1)];
      if (a[0] >= fx) break;
      body += fill(inkPath(wobble(r, a, b, 0.5, 6), between(r, 1.1, 1.7), 0.5), fillColor, between(r, 0.6, 0.85));
    }
    if (p > 0.02) body += fill(inkPath(wobble(r, [fx, 3], [fx + between(r, -1, 1), H - 3], 0.6, 8), 1.8, 0.5), fillColor, 0.9);
    return `<svg class="sk sk-bar" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;
  };

  /* a scribbled asterisk / star doodle */
  Sketch.star = function (seed, s = 26, color = 'var(--ink)') {
    const r = rng('star' + seed), c = s / 2;
    let body = '';
    const n = 3 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI + between(r, -0.2, 0.2), L = c - between(r, 1, 3);
      const a = [c + Math.cos(ang) * L, c + Math.sin(ang) * L], b = [c - Math.cos(ang) * L, c - Math.sin(ang) * L];
      body += fill(inkPath(wobble(r, a, b, 0.7, 10), between(r, 1.6, 2.2), 0.7), color, 0.92);
    }
    return svg(s, s, body, 'sk-star');
  };

  /* dense pen scribble, for filling a tracker square */
  Sketch.scribble = function (seed, s = 22, color = 'var(--ink)') {
    const r = rng('scr' + seed);
    const pts = [];
    const rows = 5 + Math.floor(r() * 3);
    for (let i = 0; i <= rows; i++) {
      const y = 3 + (i / rows) * (s - 6);
      pts.push([between(r, 1, 4), y + between(r, -1, 1)], [s - between(r, 1, 4), y + between(r, 1, 3)]);
    }
    return svg(s, s, `<g transform="rotate(${f(between(r, -12, 12))} ${s / 2} ${s / 2})">${fill(inkPath(pts, 1.5, 0.2), color, 0.88)}</g>`, 'sk-scribble');
  };

  window.Hand = Hand;
  window.Sketch = Sketch;
  window.HandRandom = { rng, hash };
})();

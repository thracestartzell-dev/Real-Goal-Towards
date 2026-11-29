/* GOAL TOWARDS — the sketchbook drawings.
   A small pen-and-ink renderer: every drawing is described as
     guides  – faint pencil construction lines
     shade   – regions filled with cross-hatching (tone 1 light … 4 near-black)
     radial  – strokes fanning out from a centre (iris, flame)
     fill    – solid ink
     wash    – a loose wet wash of colour (dried-blood red, amber)
     lines   – outlines, drawn as tapered pen strokes, gone over 1–3 times
   Outlines are re-traced from the path with low-frequency tremor, so no
   two drawings (or passes) are mechanically identical. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const { rng } = window.HandRandom;
  const between = (r, a, b) => a + (b - a) * r();
  const f = n => Math.round(n * 100) / 100;
  let uid = 0, meas = null;

  function measurer() {
    if (!meas) {
      meas = document.createElementNS(NS, 'svg');
      meas.setAttribute('width', '1'); meas.setAttribute('height', '1');
      meas.style.cssText = 'position:absolute;left:-9999px;top:0;overflow:hidden';
      document.body.appendChild(meas);
    }
    return meas;
  }
  function subpaths(d) { return d.split(/(?=M)/).map(s => s.trim()).filter(Boolean); }
  function sample(d, step) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d); measurer().appendChild(p);
    const L = p.getTotalLength(), n = Math.max(3, Math.ceil(L / step)), pts = [];
    for (let i = 0; i <= n; i++) { const q = p.getPointAtLength((L * i) / n); pts.push([q.x, q.y]); }
    p.remove();
    return pts;
  }
  function bbox(d) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d); measurer().appendChild(p);
    const b = p.getBBox(); p.remove(); return b;
  }
  function ink(pts, w, taper) {
    const n = pts.length; if (n < 2) return '';
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      const t = i / (n - 1);
      const hw = Math.max(0.12, (w * ((1 - taper) + taper * Math.pow(Math.sin(Math.PI * t), 0.5))) / 2);
      L.push([pts[i][0] - ty * hw, pts[i][1] + tx * hw]); R.push([pts[i][0] + ty * hw, pts[i][1] - tx * hw]);
    }
    let d = 'M' + f(L[0][0]) + ' ' + f(L[0][1]);
    for (let i = 1; i < n; i++) d += 'L' + f(L[i][0]) + ' ' + f(L[i][1]);
    for (let i = n - 1; i >= 0; i--) d += 'L' + f(R[i][0]) + ' ' + f(R[i][1]);
    return d + 'Z';
  }
  /* tremble a sampled line: slow wander + tiny jitter, optional overshoot/undershoot */
  function tremble(r, pts, amp, closed) {
    const n = pts.length, ph1 = between(r, 0, 6.3), ph2 = between(r, 0, 6.3), f1 = between(r, 1.5, 3), f2 = between(r, 5, 9);
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      const t = i / (n - 1);
      const off = amp * (0.7 * Math.sin(t * f1 * Math.PI + ph1) + 0.3 * Math.sin(t * f2 * Math.PI + ph2)) + between(r, -0.08, 0.08);
      out.push([pts[i][0] - ty * off, pts[i][1] + tx * off]);
    }
    if (!closed && out.length > 4) {             // a sketcher rarely starts/stops exactly on the mark
      const cut = Math.floor(between(r, 0, 2));
      return out.slice(cut, out.length - Math.floor(between(r, 0, 2)));
    }
    return out;
  }

  function hatchLayer(r, region, b, angle, gap, w) {
    const a = (angle * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, D = Math.hypot(b.width, b.height) / 2 + 4;
    let d = '';
    for (let s = -D; s <= D; s += gap * between(r, 0.8, 1.2)) {
      let t = -D - between(r, 0, 6);
      while (t < D) {
        const seg = between(r, 7, 22), t2 = Math.min(D, t + seg);
        const p0 = [cx + vx * s + ux * t, cy + vy * s + uy * t], p1 = [cx + vx * s + ux * t2, cy + vy * s + uy * t2];
        const tilt = between(r, -0.35, 0.35);
        const pts = [];
        for (let k = 0; k <= 4; k++) {
          const q = k / 4;
          pts.push([p0[0] + (p1[0] - p0[0]) * q + vx * tilt * q * 2, p0[1] + (p1[1] - p0[1]) * q + vy * tilt * q * 2]);
        }
        d += ink(pts, w * between(r, 0.75, 1.15), 0.7);
        t = t2 + between(r, 0.3, 2.4);
      }
    }
    return d;
  }
  const TONES = {
    1: [[0, 4.4]],
    2: [[0, 3.1]],
    3: [[0, 2.6], [72, 3.5]],
    4: [[0, 1.9], [72, 2.3], [-38, 2.9]]
  };

  function render(spec, seed, cls) {
    const r = rng('sk' + seed);
    const id = 'il' + (++uid);
    const [vx, vy, vw, vh] = spec.vb;
    const color = spec.ink || '#1c1b20';
    let defs = '', body = '';

    (spec.wash || []).forEach((w, i) => {
      body += `<path d="${w.d}" fill="${w.color}" opacity="${w.op || 0.55}" filter="url(#wash)" style="mix-blend-mode:multiply"/>`;
    });
    (spec.guides || []).forEach(g => {
      subpaths(g).forEach(sp => {
        body += `<path d="${ink(tremble(r, sample(sp, 3), 0.6, false), 0.55, 0.6)}" fill="#6a696e" opacity=".38"/>`;
      });
    });
    (spec.shade || []).forEach((s, i) => {
      const cid = id + 'c' + i, b = bbox(s.d);
      defs += `<clipPath id="${cid}"><path d="${s.d}" clip-rule="${s.rule || 'nonzero'}"/></clipPath>`;
      let d = '';
      (TONES[s.tone] || TONES[2]).forEach(([da, gap]) => { d += hatchLayer(r, s.d, b, (s.angle ?? 35) + da, gap * (s.scale || 1), s.w || 0.62); });
      body += `<g clip-path="url(#${cid})"><path d="${d}" fill="${s.color || color}" opacity="${s.op || 0.9}"/></g>`;
    });
    (spec.radial || []).forEach(rd => {
      let d = '';
      for (let i = 0; i < rd.n; i++) {
        const a = (i / rd.n) * Math.PI * 2 + between(r, -0.05, 0.05);
        const r1 = rd.r1 * between(r, 0.9, 1.15), r2 = rd.r2 * between(r, 0.75, 1);
        const pts = [];
        for (let k = 0; k <= 5; k++) { const q = r1 + (r2 - r1) * (k / 5); pts.push([rd.cx + Math.cos(a) * q, rd.cy + Math.sin(a) * q]); }
        d += ink(tremble(r, pts, 0.25, false), rd.w || 0.6, 0.6);
      }
      body += `<path d="${d}" fill="${rd.color || color}" opacity="${rd.op || 0.9}"/>`;
    });
    (spec.fill || []).forEach(fl => {
      body += `<path d="${fl.d}" fill="${fl.color || color}" opacity="${fl.op || 0.95}" filter="url(#ink)"/>`;
    });
    (spec.lines || []).forEach(l => {
      const passes = l.passes || (l.w >= 1.2 ? 2 : 1);
      subpaths(l.d).forEach(sp => {
        const base = sample(sp, l.step || 1.6);
        for (let p = 0; p < passes; p++) {
          const pts = tremble(r, base, (l.jit ?? 0.45) * (p ? 1.6 : 1), false);
          body += `<path d="${ink(pts, (l.w || 1.3) * 0.82 * (p ? 0.65 : 1), l.taper ?? 0.55)}" fill="${l.color || color}" opacity="${p ? 0.6 : 0.95}"/>`;
        }
      });
    });
    (spec.light || []).forEach(lt => { body += `<path d="${lt.d}" fill="${lt.color || '#fffefa'}" opacity="${lt.op || 1}"/>`; });

    return `<svg class="ill ${cls || ''}" viewBox="${vx} ${vy} ${vw} ${vh}" aria-hidden="true" focusable="false" style="overflow:visible"><defs>${defs}</defs>${body}</svg>`;
  }

  /* ===================== the drawings ===================== */
  const RED = '#8f1d16', AMBER = '#d8892e';
  const S = {};

  S.skull = {
    vb: [0, -30, 120, 178],
    guides: ['M60 -24 L60 146', 'M6 64 L114 64', 'M10 116 L110 116', 'M60 2 C28 2 10 26 10 52 C10 78 32 98 60 98 C88 98 110 78 110 52 C110 26 92 2 60 2'],
    wash: [{ d: 'M28 6 L31 -18 L45 -2 L60 -26 L75 -2 L89 -18 L92 6 C80 2 40 2 28 6Z', color: RED, op: .7 }],
    shade: [
      { d: 'M13 50 C12 64 16 72 20 78 C24 70 24 60 22 52 C21 40 26 28 34 18 C22 24 14 36 13 50Z', tone: 2, angle: 65 },
      { d: 'M107 50 C108 64 104 72 100 78 C96 70 95 60 97 50 C99 36 92 22 80 12 C96 18 106 32 107 50Z', tone: 3, angle: 58 },
      { d: 'M23 96 C28 99 33 100 36 101 C38 106 40 110 41 116 L38 118 C36 112 34 106 30 102 C27 100 24 98 23 96Z M97 96 C92 99 87 100 84 101 C82 106 80 110 79 116 L82 118 C84 112 86 106 90 102 C93 100 96 98 97 96Z', tone: 4, angle: 35 },
      { d: 'M27 58 C30 50 40 48 50 52 C54 54 55 60 53 66 C51 74 44 78 36 77 C29 76 26 70 26 64 C26 62 26 60 27 58Z M93 58 C90 50 80 48 70 52 C66 54 65 60 67 66 C69 74 76 78 84 77 C91 76 94 70 94 64 C94 62 94 60 93 58Z', tone: 4, angle: 25 },
      { d: 'M24 54 C34 44 50 46 57 52 L56 56 C48 50 36 49 26 58Z M96 54 C86 44 70 46 63 52 L64 56 C72 50 84 49 94 58Z', tone: 2, angle: 8 },
      { d: 'M38 118 C38 128 42 138 50 142 C56 144 64 144 70 142 C78 138 82 128 82 118 C80 130 72 138 60 138 C48 138 40 130 38 118Z', tone: 3, angle: 15 },
      { d: 'M20 80 C26 82 32 82 38 80 C36 88 30 94 23 96 C20 92 19 86 20 80Z', tone: 1, angle: -20 },
      { d: 'M100 80 C94 82 88 82 82 80 C84 88 90 94 97 96 C100 92 101 86 100 80Z', tone: 3, angle: -20 },
      { d: 'M41 108 C50 106 70 106 79 108 L79 116 L41 116Z M41 118 L79 118 L78 125 L42 125Z', tone: 1, angle: 90, scale: 1.2 },
      { d: 'M30 8 L33 -15 L45 0 L60 -22 L75 0 L87 -15 L90 8 C80 4 40 4 30 8Z', tone: 1, angle: -30, color: '#3a0d0a' }
    ],
    fill: [
      { d: 'M33 63 C33 57 40 55 45 58 C49 61 48 68 44 71 C39 74 33 70 33 63Z M87 63 C87 57 80 55 75 58 C71 61 72 68 76 71 C81 74 87 70 87 63Z' },
      { d: 'M60 76 C56 82 53 88 55 93 C57 95 59 94 60 91 C61 94 63 95 65 93 C67 88 64 82 60 76Z' },
      { d: 'M41 116 L79 116 L79 118 L41 118Z', op: .8 }
    ],
    lines: [
      { d: 'M60 4 C34 4 14 22 13 50 C12 64 16 72 20 78 C20 86 18 92 23 96 C28 99 33 100 36 101 C38 106 40 110 41 116 M79 116 C80 110 82 106 84 101 C87 100 92 99 97 96 C102 92 100 86 100 78 C104 72 108 64 107 50 C106 22 86 4 60 4', w: 1.5, passes: 2 },
      { d: 'M38 118 C38 128 42 138 50 142 C56 144 64 144 70 142 C78 138 82 128 82 118 M38 118 C36 112 34 106 33 102 M82 118 C84 112 86 106 87 102', w: 1.4, passes: 2 },
      { d: 'M27 58 C30 50 40 48 50 52 C54 54 55 60 53 66 C51 74 44 78 36 77 C29 76 26 70 26 64 C26 62 26 60 27 58', w: 1.4, passes: 2 },
      { d: 'M93 58 C90 50 80 48 70 52 C66 54 65 60 67 66 C69 74 76 78 84 77 C91 76 94 70 94 64 C94 62 94 60 93 58', w: 1.4, passes: 2 },
      { d: 'M24 54 C34 44 50 46 57 52 M96 54 C86 44 70 46 63 52', w: 1.2 },
      { d: 'M20 80 C26 82 32 82 38 80 M100 80 C94 82 88 82 82 80', w: 1 },
      { d: 'M60 76 C55 80 52 88 54 94 C56 96 58 95 60 92 C62 95 64 96 66 94 C68 88 65 80 60 76', w: 1.1 },
      { d: 'M41 108 C50 106 70 106 79 108', w: 1 },
      { d: 'M45 107 L45 116 M49.5 106.6 L49.5 116 M54 106.3 L54 116 M58 106.2 L58 116 M62 106.2 L62 116 M66 106.3 L66 116 M70.5 106.6 L70.5 116 M75 107 L75 116', w: .75, jit: .2 },
      { d: 'M44 118 L44 124 M48.5 118 L48.5 125 M53 118 L53 125.5 M57.5 118 L57.5 126 M62.5 118 L62.5 126 M67 118 L67 125.5 M71.5 118 L71.5 125 M76 118 L76 124 M42 125 C52 127 68 127 78 125', w: .75, jit: .2 },
      { d: 'M27 19 L30 22 L32 19 L35 22 L37 18 L40 21 L42 17 L45 20 L47 16 L50 19 L52 15 L55 18 L57 14 L60 17', w: .7, jit: .3 },
      { d: 'M60 4 L59 10 L61 15 L59 22 L60 30', w: .7, jit: .3 },
      { d: 'M76 14 L72 24 L77 30 L73 40', w: .8 },
      { d: 'M30 8 L33 -15 L45 0 L60 -22 L75 0 L87 -15 L90 8 C80 4 40 4 30 8', w: 1.7, passes: 2, color: '#2a0b08' },
      { d: 'M33 -15 L33 -19 M60 -22 L60 -27 M87 -15 L87 -19', w: 2.2, taper: .2, color: '#2a0b08' }
    ]
  };

  S.eye = {
    vb: [0, 0, 160, 92],
    guides: ['M4 52 L156 52', 'M80 10 L80 86', 'M80 28 C92 28 100 38 100 48 C100 60 92 68 80 68 C68 68 60 60 60 48 C60 38 68 28 80 28'],
    shade: [
      { d: 'M14 24 C40 6 100 2 146 18 C150 20 150 24 146 24 C110 16 60 14 18 32 C12 34 10 28 14 24Z', tone: 3, angle: -18, scale: 0.9 },
      { d: 'M10 52 C34 28 70 22 100 26 C120 30 138 40 150 52 C130 44 110 37 80 36 C50 36 30 42 10 52Z', tone: 2, angle: -10 },
      { d: 'M80 28 C92 28 100 38 100 48 C100 60 92 68 80 68 C68 68 60 60 60 48 C60 38 68 28 80 28Z', tone: 2, angle: 50, scale: 1.2 },
      { d: 'M10 52 C40 70 110 74 150 52 C124 82 40 84 10 52Z', tone: 1, angle: 15 },
      { d: 'M22 40 C46 20 100 16 140 36 C138 32 100 12 46 18 C34 22 26 30 22 40Z', tone: 2, angle: -5 }
    ],
    wash: [{ d: 'M80 28.5 C91 28.5 99.5 37 99.5 48 C99.5 59 91 67.5 80 67.5 C69 67.5 60.5 59 60.5 48 C60.5 37 69 28.5 80 28.5Z', color: '#6ec6d8', op: .75 }, { d: 'M80 37 C86 37 91 42 91 48 C91 54 86 59 80 59 C74 59 69 54 69 48 C69 42 74 37 80 37Z', color: '#8fd19a', op: .75 }],
    radial: [{ cx: 80, cy: 48, r1: 9, r2: 19.5, n: 46, w: 0.55, op: .8 }],
    fill: [{ d: 'M80 39.5 C85 39.5 88.5 43 88.5 48 C88.5 53 85 56.5 80 56.5 C75 56.5 71.5 53 71.5 48 C71.5 43 75 39.5 80 39.5Z' }],
    light: [{ d: 'M86 40 C88 40 89.5 41.5 89.5 43.5 C89.5 45.5 88 47 86 47 C84 47 82.5 45.5 82.5 43.5 C82.5 41.5 84 40 86 40Z' }],
    lines: [
      { d: 'M10 52 C34 28 70 22 100 26 C120 30 138 40 150 52', w: 2.8, passes: 3, jit: 0.35 },
      { d: 'M10 52 C40 70 110 74 150 52', w: 1.3, passes: 2 },
      { d: 'M22 40 C46 20 100 16 140 36', w: 1.1 },
      { d: 'M80 28 C92 28 100 38 100 48 C100 60 92 68 80 68 C68 68 60 60 60 48 C60 38 68 28 80 28', w: 1.4, passes: 2 },
      { d: 'M10 52 C12 56 16 57 20 56', w: 1.2 },
      { d: 'M30 36 L24 26 M40 31 L36 20 M52 27 L50 15 M64 25 L64 13 M76 24 L78 12 M88 24 L92 13 M100 26 L106 15 M112 29 L120 19 M124 34 L133 26 M136 41 L145 35', w: 1.1, taper: 0.9, jit: 0.4 },
      { d: 'M30 64 L27 70 M48 69 L47 76 M70 72 L70 79 M94 71 L96 78 M118 66 L121 72', w: 0.8, taper: 0.9 }
    ]
  };



  S.lighter = {
    vb: [0, -4, 62, 136],
    wash: [{ d: 'M28 42 C14 30 20 14 29 -2 C32 12 42 20 38 32 C36 38 32 42 28 42Z', color: AMBER, op: .6 },
           { d: 'M28 40 C22 34 24 26 28 18 C30 26 35 30 32 36 C31 39 29 40 28 40Z', color: RED, op: .5 }],
    shade: [
      { d: 'M38 60 L48 60 L48 124 C48 127 46 128 44 128 L38 128Z', tone: 4, angle: 85, scale: 0.8 },
      { d: 'M12 60 L16 60 L16 128 C14 128 12 127 12 124Z', tone: 2, angle: 85 },
      { d: 'M18 42 L38 42 L38 60 L18 60Z', tone: 2, angle: 0 },
      { d: 'M39 48 C39 45 41 43 44 43 C47 43 49 45 49 48 C49 51 47 53 44 53 C41 53 39 51 39 48Z', tone: 4, angle: 90 }
    ],
    lines: [
      { d: 'M12 60 L48 60 L48 124 C48 127 46 128 44 128 L16 128 C14 128 12 127 12 124Z', w: 1.6, passes: 2 },
      { d: 'M12 70 L48 70', w: 1 },
      { d: 'M18 42 L38 42 L38 60 L18 60Z', w: 1.2 },
      { d: 'M22 47 a1.6 1.6 0 1 0 0.1 0 M28 47 a1.6 1.6 0 1 0 0.1 0 M34 47 a1.6 1.6 0 1 0 0.1 0 M22 54 a1.6 1.6 0 1 0 0.1 0 M28 54 a1.6 1.6 0 1 0 0.1 0 M34 54 a1.6 1.6 0 1 0 0.1 0', w: 0.8 },
      { d: 'M39 48 C39 45 41 43 44 43 C47 43 49 45 49 48 C49 51 47 53 44 53 C41 53 39 51 39 48', w: 1.1 },
      { d: 'M48 60 L58 40 L54 38 L46 56', w: 1.1 },
      { d: 'M28 42 C14 30 20 14 29 -2 C32 12 42 20 38 32 C36 38 32 42 28 42', w: 1.2, passes: 2, color: '#3a1a08' },
      { d: 'M28 40 C22 34 24 26 28 18 C30 26 35 30 32 36 C31 39 29 40 28 40', w: 0.8, color: '#3a1a08' },
      { d: 'M20 80 L20 118', w: 1.4, color: '#fffefa', taper: 0.9 }
    ]
  };



  /* red leather jacket hanging on a nail — the vibe, no one wearing it */
  S.jacket = {
    vb: [-4, -8, 104, 166],
    wash: [
      { d: 'M48 12 C42 14 36 16 32 18 L14 26 C8 30 6 38 6 46 L4 104 L15 106 L17 64 L19 122 C32 127 64 127 77 122 L79 64 L81 106 L92 104 L90 46 C90 38 88 30 82 26 L64 18 C60 16 54 14 48 12Z', color: '#9e2418', op: .82 },
      { d: 'M48 14 L41 22 L44 64 L48 70 L52 64 L55 22Z', color: '#e8b04a', op: .7 },
      { d: 'M43 30 a3 3 0 1 0 .1 0Z M51 42 a3 3 0 1 0 .1 0Z M44 54 a2.6 2.6 0 1 0 .1 0Z', color: '#2f6f5a', op: .8 },
      { d: 'M50 26 l3 2 l-3 2Z M46 46 l3 2 l-3 2Z', color: '#8f1d16', op: .7 },
      { d: 'M24 138 L72 138 L70 152 L26 152Z', color: '#ee8fb0', op: .85 }
    ],
    shade: [
      { d: 'M64 18 L82 26 C88 30 90 38 90 46 L92 104 L81 106 L79 64 L77 122 C70 125 66 125 62 125 L60 42Z', tone: 3, angle: 75, color: '#2a0806', op: .7 },
      { d: 'M14 26 C8 30 6 38 6 46 L4 104 L10 105 L12 48 C13 38 15 32 20 28Z', tone: 2, angle: 70, color: '#2a0806', op: .55 },
      { d: 'M26 152 L70 152 L72 138 L74 146 L72 156 L28 156Z', tone: 2, angle: 0, color: '#7a2a40', op: .6 }
    ],
    lines: [
      { d: 'M48 12 C42 14 36 16 32 18 L14 26 C8 30 6 38 6 46 L4 104 L15 106 L17 64 L19 122 C32 127 64 127 77 122 L79 64 L81 106 L92 104 L90 46 C90 38 88 30 82 26 L64 18 C60 16 54 14 48 12', w: 1.5, passes: 2, color: '#24100c' },
      { d: 'M48 13 L30 20 L22 50 L38 40 L44 66 M48 13 L66 20 L74 50 L58 40 L52 66', w: 1.4, passes: 2, color: '#24100c' },
      { d: 'M32 22 L26 48 M64 22 L70 48', w: .7, color: '#24100c' },
      { d: 'M44 66 L44 124 M52 66 L52 124', w: 1, color: '#24100c' },
      { d: 'M24 76 L38 76 L38 82 L24 82Z M58 76 L72 76 L72 82 L58 82Z', w: 1, color: '#24100c' },
      { d: 'M12 60 C13 80 12 96 13 104 M84 60 C83 80 84 96 83 104 M22 90 C26 98 24 108 26 118 M70 90 C66 98 68 108 66 118', w: .7, color: '#24100c', jit: .3 },
      { d: 'M20 112 L76 112', w: .6, color: '#24100c' },
      { d: 'M24 34 C26 50 24 66 26 82 M72 34 C74 46 72 60 74 74 M10 52 C11 62 10 72 11 80', w: 1.8, color: '#ffeee0', taper: .9 },
      { d: 'M48 12 L48 2', w: 1.2 }, { d: 'M48 -2 a2.6 2.6 0 1 0 .1 0', w: 1.5 },
      { d: 'M24 138 L72 138 L70 152 L26 152 L24 138 M30 142 C38 140 58 140 66 142', w: 1.2, passes: 2, color: '#5a1a2a' },
      { d: 'M8 158 C30 155 70 158 92 156', w: 1, color: '#24100c' }
    ]
  };

  /* footbag: a player mid-kick, sack in the air */
  S.kicker = {
    vb: [0, 0, 118, 124],
    wash: [{ d: 'M101 40 a6 6 0 1 0 .1 0Z', color: '#c9921f', op: .8 }],
    guides: ['M4 116 L112 116', 'M50 4 L46 116'],
    fill: [{ d: 'M52 6 C57 6 61 10 61 15 C61 20 57 24 52 24 C47 24 43 20 43 15 C43 10 47 6 52 6Z' }],
    lines: [
      { d: 'M52 26 C50 38 49 50 48 60', w: 3.2, passes: 2, taper: .3 },
      { d: 'M51 32 C42 30 34 30 26 26 C20 23 16 20 12 16', w: 2.4, passes: 2, taper: .4 },
      { d: 'M52 32 C60 38 68 42 76 40 C80 39 84 36 86 33', w: 2.4, passes: 2, taper: .4 },
      { d: 'M48 60 C47 72 46 84 46 96 C46 104 45 108 44 112 L34 114', w: 3, passes: 2, taper: .3 },
      { d: 'M48 60 C58 66 66 70 74 68 C80 66 86 62 90 58 L96 55', w: 3, passes: 2, taper: .3 },
      { d: 'M101 40 a6 6 0 1 0 .1 0 M97 38 L105 44 M96 43 L104 37', w: 1, color: '#5a3a10' },
      { d: 'M84 70 C92 66 98 58 100 50 M80 76 C90 74 98 66 104 58', w: .8, color: '#646368' },
      { d: 'M106 30 l4 -4 M110 38 l6 -1 M94 30 l-1 -6', w: 1, color: '#8f1d16' },
      { d: 'M8 117 C40 115 80 118 112 116', w: 1 }
    ]
  };

  /* a small angel with a gold halo */
  S.angel = {
    vb: [0, -6, 76, 92],
    wash: [{ d: 'M26 0 C26 -4 50 -4 50 0 C50 4 26 4 26 0Z', color: '#d8a326', op: .9 }],
    lines: [
      { d: 'M26 0 C26 -4 50 -4 50 0 C50 4 26 4 26 0', w: 1.3, color: '#8a6312' },
      { d: 'M38 6 C43 6 46 10 46 15 C46 20 43 24 38 24 C33 24 30 20 30 15 C30 10 33 6 38 6', w: 1.3 },
      { d: 'M34 14 l2 0 M40 14 l2 0 M35 19 C37 20.5 39 20.5 41 19', w: .9 },
      { d: 'M33 26 C28 46 24 64 22 82 L54 82 C52 64 48 46 43 26', w: 1.4, passes: 2 },
      { d: 'M33 36 C36 42 40 42 43 36 M38 42 L38 50', w: 1 },
      { d: 'M31 32 C20 22 8 24 4 34 C2 44 8 58 18 62 C14 54 14 46 20 40 C22 48 26 52 29 50', w: 1.2, passes: 2 },
      { d: 'M45 32 C56 22 68 24 72 34 C74 44 68 58 58 62 C62 54 62 46 56 40 C54 48 50 52 47 50', w: 1.2, passes: 2 },
      { d: 'M8 38 C12 40 14 44 14 48 M12 32 C16 34 20 38 20 42 M68 38 C64 40 62 44 62 48 M64 32 C60 34 56 38 56 42', w: .7 },
      { d: 'M30 82 L30 88 L26 90 M46 82 L46 88 L50 90', w: 1.3, color: '#8f1d16' }
    ]
  };


  /* the Flatirons, seen from the CU campus: Green Mountain, five slabs, forest, red-tile roofs */
  S.flatirons = {
    vb: [0, 10, 400, 152],
    wash: [
      { d: 'M66 112 L104 40 L118 30 L130 36 L180 112Z M150 112 L178 54 L190 46 L198 52 L226 112Z M206 112 L232 52 L240 36 L246 40 L250 50 L276 112Z M262 112 L284 74 L296 64 L304 72 L320 112Z M306 112 L326 84 L334 76 L340 84 L354 112Z', color: '#c98b6a', op: .32 },
      { d: 'M6 142 L20 132 L56 132 L68 142Z M74 140 L90 128 L128 128 L144 140Z M166 142 L180 132 L226 132 L240 142Z M246 140 L262 130 L290 130 L304 140Z M314 142 L330 132 L378 132 L396 142Z M184 108 L194 92 L204 108Z', color: '#b5452a', op: .8 },
      { d: 'M0 119 L400 119 L400 130 L0 130Z', color: '#7c8a46', op: .25 }
    ],
    guides: ['M0 112 L400 112'],
    shade: [
      { d: 'M0 70 C30 60 60 50 96 44 L110 46 C140 30 170 22 200 20 C240 18 280 26 320 38 C350 46 380 52 400 56 L400 119 L0 119Z M66 112 L104 40 L118 30 L130 36 L180 112Z M150 112 L178 54 L190 46 L198 52 L226 112Z M206 112 L232 52 L240 36 L246 40 L250 50 L276 112Z M262 112 L284 74 L296 64 L304 72 L320 112Z M306 112 L326 84 L334 76 L340 84 L354 112Z', rule: 'evenodd', tone: 2, angle: 78, op: .7 },
      { d: 'M130 36 L180 112 L158 112 L124 50Z M198 52 L226 112 L210 112 L192 62Z M246 40 L276 112 L260 112 L242 56Z M304 72 L320 112 L308 112 L298 80Z M340 84 L354 112 L346 112 L336 92Z', tone: 3, angle: 60 }
    ],
    lines: [
      { d: 'M0 70 C30 60 60 50 96 44 L110 46 C140 30 170 22 200 20 C240 18 280 26 320 38 C350 46 380 52 400 56', w: 1.3, passes: 2 },
      { d: 'M66 112 L104 40 L118 30 L130 36 L180 112 M150 112 L178 54 L190 46 L198 52 L226 112 M206 112 L232 52 L240 36 L246 40 L250 50 L276 112 M262 112 L284 74 L296 64 L304 72 L320 112 M306 112 L326 84 L334 76 L340 84 L354 112', w: 1.6, passes: 2 },
      { d: 'M88 112 L123 44 M104 112 L127 52 M122 112 L131 64 M140 110 L134 76 M164 112 L190 58 M180 112 L193 68 M198 110 L195 80 M222 112 L241 54 M238 112 L244 62 M254 110 L247 74 M276 112 L294 78 M290 112 L297 86 M318 112 L332 88 M330 112 L336 94', w: .7, passes: 1, jit: .3 },
      { d: 'M0.0 119 L3.0 111.1 L6.0 119 M5.0 119 L8.0 109.1 L11.0 119 M9.8 119 L12.8 109.8 L15.8 119 M15.6 119 L18.6 112.7 L21.6 119 M21.8 119 L24.8 112.8 L27.8 119 M27.9 119 L30.9 112.6 L33.9 119 M32.7 119 L35.7 110.5 L38.7 119 M40.1 119 L43.1 112.3 L46.1 119 M45.3 119 L48.3 109.2 L51.3 119 M53.2 119 L56.2 109.5 L59.2 119 M59.1 119 L62.1 107.1 L65.1 119 M63.7 119 L66.7 107.8 L69.7 119 M69.2 119 L72.2 112.1 L75.2 119 M74.1 119 L77.1 111.1 L80.1 119 M81.5 119 L84.5 111.9 L87.5 119 M88.0 119 L91.0 109.2 L94.0 119 M93.8 119 L96.8 109.7 L99.8 119 M98.6 119 L101.6 112.6 L104.6 119 M103.8 119 L106.8 108.9 L109.8 119 M109.8 119 L112.8 111.1 L115.8 119 M116.3 119 L119.3 110.3 L122.3 119 M121.9 119 L124.9 108.2 L127.9 119 M128.8 119 L131.8 111.5 L134.8 119 M135.3 119 L138.3 109.8 L141.3 119 M142.9 119 L145.9 108.6 L148.9 119 M148.4 119 L151.4 107.1 L154.4 119 M153.3 119 L156.3 110.5 L159.3 119 M160.5 119 L163.5 112.1 L166.5 119 M166.7 119 L169.7 112.8 L172.7 119 M173.5 119 L176.5 108.4 L179.5 119 M180.0 119 L183.0 107.7 L186.0 119 M185.6 119 L188.6 108.8 L191.6 119 M192.2 119 L195.2 109.5 L198.2 119 M198.3 119 L201.3 108.0 L204.3 119 M206.1 119 L209.1 110.2 L212.1 119 M212.9 119 L215.9 112.6 L218.9 119 M219.9 119 L222.9 109.1 L225.9 119 M227.9 119 L230.9 108.1 L233.9 119 M233.4 119 L236.4 110.7 L239.4 119 M240.2 119 L243.2 112.9 L246.2 119 M246.3 119 L249.3 112.0 L252.3 119 M251.2 119 L254.2 112.6 L257.2 119 M258.4 119 L261.4 112.2 L264.4 119 M263.8 119 L266.8 110.7 L269.8 119 M271.3 119 L274.3 112.5 L277.3 119 M277.4 119 L280.4 109.7 L283.4 119 M285.0 119 L288.0 108.1 L291.0 119 M292.5 119 L295.5 111.3 L298.5 119 M298.5 119 L301.5 110.8 L304.5 119 M306.1 119 L309.1 107.3 L312.1 119 M311.1 119 L314.1 111.9 L317.1 119 M316.4 119 L319.4 111.6 L322.4 119 M322.6 119 L325.6 109.5 L328.6 119 M328.0 119 L331.0 113.0 L334.0 119 M334.0 119 L337.0 110.8 L340.0 119 M340.5 119 L343.5 107.3 L346.5 119 M347.4 119 L350.4 109.9 L353.4 119 M354.0 119 L357.0 108.9 L360.0 119 M358.7 119 L361.7 107.6 L364.7 119 M366.0 119 L369.0 107.8 L372.0 119 M373.3 119 L376.3 110.6 L379.3 119 M379.2 119 L382.2 112.4 L385.2 119 M385.9 119 L388.9 112.6 L391.9 119 M390.6 119 L393.6 111.7 L396.6 119 M395.7 119 L398.7 111.0 L401.7 119', w: .7, passes: 1, jit: .2 },
      { d: 'M0 124 C80 121 160 126 240 123 C300 121 360 125 400 123', w: .8, passes: 1 },
      { d: 'M6 142 L20 132 L56 132 L68 142 M10 142 L10 160 M64 142 L64 160 M74 140 L90 128 L128 128 L144 140 M78 140 L78 160 M140 140 L140 160 M166 142 L180 132 L226 132 L240 142 M170 142 L170 160 M236 142 L236 160 M246 140 L262 130 L290 130 L304 140 M250 140 L250 160 M300 140 L300 160 M314 142 L330 132 L378 132 L396 142 M318 142 L318 160 M392 142 L392 160', w: 1.1, passes: 2 },
      { d: 'M186 160 L186 108 L202 108 L202 160 M184 108 L194 92 L204 108 M194 92 L194 84 M190 116 L198 116 L198 124 L190 124Z', w: 1.1, passes: 2 },
      { d: 'M29 136 C27 126 34 120 36 121 C41 119 46 126 43 136 M36 136 L36 142 M85 136 C83 126 90 120 92 121 C97 119 102 126 99 136 M92 136 L92 142 M111 136 C109 126 116 120 118 121 C123 119 128 126 125 136 M118 136 L118 142 M191 136 C189 126 196 120 198 121 C203 119 208 126 205 136 M198 136 L198 142 M219 136 C217 126 224 120 226 121 C231 119 236 126 233 136 M226 136 L226 142 M255 136 C253 126 260 120 262 121 C267 119 272 126 269 136 M262 136 L262 142 M323 136 C321 126 328 120 330 121 C335 119 340 126 337 136 M330 136 L330 142 M365 136 C363 126 370 120 372 121 C377 119 382 126 379 136 M372 136 L372 142', w: .9, passes: 1 },
      { d: 'M15 147 L15 152 M22 147 L22 152 M29 147 L29 152 M36 147 L36 152 M43 147 L43 152 M50 147 L50 152 M57 147 L57 152 M83 145 L83 150 M90 145 L90 150 M97 145 L97 150 M104 145 L104 150 M111 145 L111 150 M118 145 L118 150 M125 145 L125 150 M132 145 L132 150 M175 147 L175 152 M182 147 L182 152 M189 147 L189 152 M196 147 L196 152 M203 147 L203 152 M210 147 L210 152 M217 147 L217 152 M224 147 L224 152 M231 147 L231 152 M255 145 L255 150 M262 145 L262 150 M269 145 L269 150 M276 145 L276 150 M283 145 L283 150 M290 145 L290 150 M323 147 L323 152 M330 147 L330 152 M337 147 L337 152 M344 147 L344 152 M351 147 L351 152 M358 147 L358 152 M365 147 L365 152 M372 147 L372 152 M379 147 L379 152 M386 147 L386 152', w: .7, passes: 1, jit: .15 }
    ]
  };

  /* Chicago at a pink sunset from the river: Marina City, Willis Tower, the Wrigley Building, the Hancock */
  S.chicagoRiver = {
    vb: [0, 0, 240, 212],
    wash: [
      { d: 'M8 10 C60 0 180 6 232 2 C240 40 236 90 240 124 L0 124 C4 90 0 40 8 10Z', color: '#e8457f', op: .42 },
      { d: 'M0 100 C60 96 180 104 240 98 L240 186 L0 186Z', color: '#f7a07a', op: .4 },
      { d: 'M60 128 a24 24 0 1 0 .1 0Z', color: '#ffd18a', op: .85 },
      { d: 'M0 186 L240 186 L240 212 L0 212Z', color: '#e8457f', op: .32 },
      { d: 'M46 192 L74 192 L70 197 L50 197Z M52 202 L68 202 L66 206 L54 206Z', color: '#ffd18a', op: .9 }
    ],
    shade: [
      { d: 'M80 186 L80 120 L96 120 L96 186Z M204 186 L204 96 L222 96 L222 110 L232 110 L232 186Z', tone: 2, angle: 90, op: .7 }
    ],
    fill: [
      { d: 'M98 176 L98 60 L104 60 L104 40 L112 40 L112 22 L126 22 L126 40 L132 40 L132 66 L138 66 L138 176Z', color: '#1e1a22' },
      { d: 'M170 176 L174 40 L196 40 L200 176Z', color: '#1e1a22' }
    ],
    lines: [
      { d: 'M114 22 L114 2 M124 22 L124 6 M179 40 L179 12 M191 40 L191 14', w: 1, passes: 1 },
      { d: 'M175 50 L195 90 M195 50 L175 90 M176 90 L197 130 M196 90 L175 130 M175 130 L199 170 M198 130 L174 170', w: .6, passes: 1, color: '#e6d6c8' },
      { d: 'M104 70 L104 170 M110 50 L110 170 M118 32 L118 170 M126 50 L126 170 M132 76 L132 170', w: .4, passes: 1, color: '#6b5a70' },
      { d: 'M18 186 L18 84 C18 76 44 76 44 84 L44 186 M52 186 L52 84 C52 76 78 76 78 84 L78 186', w: 1.3, passes: 2 },
      { d: 'M18 92 C22 96 27 96 31 92 C35 96 40 96 44 92 M18 99 C22 103 27 103 31 99 C35 103 40 103 44 99 M18 106 C22 110 27 110 31 106 C35 110 40 110 44 106 M18 113 C22 117 27 117 31 113 C35 117 40 117 44 113 M18 120 C22 124 27 124 31 120 C35 124 40 124 44 120 M18 127 C22 131 27 131 31 127 C35 131 40 131 44 127 M18 134 C22 138 27 138 31 134 C35 138 40 138 44 134 M18 141 C22 145 27 145 31 141 C35 145 40 145 44 141 M18 148 C22 152 27 152 31 148 C35 152 40 152 44 148 M18 155 C22 159 27 159 31 155 C35 159 40 159 44 155 M18 162 C22 166 27 166 31 162 C35 166 40 166 44 162 M18 169 C22 173 27 173 31 169 C35 173 40 173 44 169 M18 176 C22 180 27 180 31 176 C35 180 40 180 44 176 M52 92 C56 96 61 96 65 92 C69 96 74 96 78 92 M52 99 C56 103 61 103 65 99 C69 103 74 103 78 99 M52 106 C56 110 61 110 65 106 C69 110 74 110 78 106 M52 113 C56 117 61 117 65 113 C69 117 74 117 78 113 M52 120 C56 124 61 124 65 120 C69 124 74 124 78 120 M52 127 C56 131 61 131 65 127 C69 131 74 131 78 127 M52 134 C56 138 61 138 65 134 C69 138 74 138 78 134 M52 141 C56 145 61 145 65 141 C69 145 74 145 78 141 M52 148 C56 152 61 152 65 148 C69 152 74 152 78 148 M52 155 C56 159 61 159 65 155 C69 159 74 159 78 155 M52 162 C56 166 61 166 65 162 C69 166 74 166 78 162 M52 169 C56 173 61 173 65 169 C69 173 74 173 78 169 M52 176 C56 180 61 180 65 176 C69 180 74 180 78 176', w: .7, passes: 1, jit: .15 },
      { d: 'M140 186 L140 118 L166 118 L166 186 M147 118 L147 84 L159 84 L159 118 M145 84 L153 70 L161 84 M153 70 L153 64', w: 1.2, passes: 2 },
      { d: 'M153 92 a4 4 0 1 0 .1 0 M153 96 L153 93.5 M153 96 L155 96', w: .8, passes: 1 },
      { d: 'M144 126 L144 182 M150 126 L150 182 M156 126 L156 182 M162 126 L162 182', w: .5, passes: 1 },
      { d: 'M0 184 L240 184 M0 184 L5 177 L10 184 M10 184 L15 177 L20 184 M20 184 L25 177 L30 184 M30 184 L35 177 L40 184 M40 184 L45 177 L50 184 M50 184 L55 177 L60 184 M60 184 L65 177 L70 184 M70 184 L75 177 L80 184 M80 184 L85 177 L90 184 M90 184 L95 177 L100 184 M100 184 L105 177 L110 184 M110 184 L115 177 L120 184 M120 184 L125 177 L130 184 M130 184 L135 177 L140 184 M140 184 L145 177 L150 184 M150 184 L155 177 L160 184 M160 184 L165 177 L170 184 M170 184 L175 177 L180 184 M180 184 L185 177 L190 184 M190 184 L195 177 L200 184 M200 184 L205 177 L210 184 M210 184 L215 177 L220 184 M220 184 L225 177 L230 184 M230 184 L235 177 L240 184', w: .9, passes: 1 },
      { d: 'M10 194 L40 194 M90 196 L130 196 M160 192 L200 192 M120 204 L170 204 M20 206 L44 206', w: .6, passes: 1, color: '#8f1d16' }
    ]
  };

  /* ===================== continuous-line landscapes =====================
     One wandering pen line, gone over 2–3 times with little loops,
     flecked with colour — the same language as "la ligne". */
  const FLECK = ['#8f1d16', '#22408f', '#c9921f', '#2f6f5a', '#8f1d16'];
  function addLoops(r, pts, count) {
    const out = pts.slice();
    for (let k = 0; k < count; k++) {
      const i = 4 + Math.floor(r() * (out.length - 8)); if (i < 2 || i > out.length - 3) continue;
      const a = out[i - 1], b = out[i + 1];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
      const rad = between(r, 1.6, 3.6), cx = out[i][0] - ty * rad, cy = out[i][1] + tx * rad, loop = [];
      const a0 = Math.atan2(out[i][1] - cy, out[i][0] - cx);
      for (let q = 1; q <= 9; q++) { const ang = a0 + (q / 9) * Math.PI * 2; loop.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]); }
      out.splice(i + 1, 0, ...loop);
    }
    return out;
  }
  function tangled(paths, seed, vb, extra) {
    const r = rng('tg' + seed);
    let body = '';
    paths.forEach(p => {
      subpaths(p.d).forEach(sp => {
        const base = sample(sp, p.step || 2);
        const passes = p.passes ?? 2;
        for (let k = 0; k < passes; k++) {
          const pts = tremble(r, addLoops(r, base, k === 0 ? (p.loops || 0) : 0), (p.jit ?? 0.5) * (1 + k * 0.9), false);
          body += `<path d="${ink(pts, (p.w || 1) * (k ? 0.6 : 1), 0.5)}" fill="${p.color || '#1c1b20'}" opacity="${k ? 0.55 : 0.92}"/>`;
        }
        const fl = p.flecks || 0;
        for (let k = 0; k < fl && base.length > 12; k++) {
          const i = Math.floor(r() * (base.length - 10)), seg = base.slice(i, i + 4 + Math.floor(r() * 8));
          const off = between(r, -1.8, 1.8);
          const pts = seg.map(([x, y], j) => [x + off + between(r, -.3, .3), y - off + between(r, -.3, .3)]);
          body += `<path d="${ink(pts, between(r, .8, 1.3), .7)}" fill="${FLECK[Math.floor(r() * FLECK.length)]}" opacity=".8"/>`;
        }
      });
    });
    return `<svg class="scape" viewBox="${vb}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" style="overflow:visible">${extra && extra.under || ''}${body}${extra && extra.over || ''}</svg>`;
  }
  const crownAt = (x, y, s, rot) => `<g transform="translate(${x} ${y}) rotate(${rot || -8}) scale(${s})"><path d="M0 14 L2 0 L9 8 L15 -4 L21 8 L28 0 L30 14Z" fill="#e0b52c" opacity=".85" filter="url(#wash)"/><path d="M0 14 L2 0 L9 8 L15 -4 L21 8 L28 0 L30 14Z" fill="none" stroke="#b8861a" stroke-width=".9" stroke-linejoin="round"/></g>`;

  const SCAPES = {
    chicago(seed) {
      const r = rng('chi' + seed);
      const B = [[0,18,30],[18,14,44],[32,22,36],[54,16,58],[70,26,40],[96,14,52],[110,30,88,'twin'],[140,18,62,'step'],[158,24,48],[182,12,70,'spire'],[194,30,56],[224,20,80,'taper'],[244,22,42],[266,16,60],[282,28,38],[310,20,66,'step'],[330,26,46],[356,18,54],[374,26,34]];
      const base = 94; let d = `M0 ${base}`, win = '', ant = '';
      B.forEach(([x, w, h, t]) => {
        const top = base - h;
        if (t === 'taper') d += ` L${x} ${top + 4} L${x + 3} ${top} L${x + w - 3} ${top} L${x + w} ${top + 4}`;
        else if (t === 'step') d += ` L${x} ${top + 10} L${x + 4} ${top + 10} L${x + 4} ${top} L${x + w - 4} ${top} L${x + w - 4} ${top + 10} L${x + w} ${top + 10}`;
        else if (t === 'spire') d += ` L${x} ${top} L${x + w / 2} ${top - 12} L${x + w} ${top}`;
        else d += ` L${x} ${top} L${x + w} ${top}`;
        if (t === 'twin') ant += `M${x + 9} ${top} L${x + 9} ${top - 15} M${x + 21} ${top} L${x + 21} ${top - 12} `;
        if (t === 'taper') ant += `M${x + 6} ${top} L${x + 6} ${top - 10} M${x + 14} ${top} L${x + 14} ${top - 10} `;
        for (let k = 0; k < Math.floor(h / 9); k++) {
          if (r() < .45) { const yy = top + 6 + k * 8 + between(r, -1, 1), xx = x + 3 + between(r, 0, w - 9); win += `M${f(xx)} ${f(yy)} l${f(between(r, 2, 5))} 0 `; }
        }
      });
      d += ` L400 ${base}`;
      return tangled([
        { d, w: 1.6, passes: 3, loops: 6, flecks: 18, step: 2.2 },
        { d: ant, w: .8, passes: 1 },
        { d: win, w: .7, passes: 1, jit: .15 },
        { d: 'M0 97 C60 95 120 99 200 96 C260 94 330 98 400 96 M20 100 C90 98 170 102 260 99 C320 98 360 101 392 100', w: .75, passes: 1, color: '#22408f' }
      ], seed, '0 0 400 104', { over: crownAt(108, -2, .9, -12) });
    },
    fan(seed) {
      const bolt = 'M71 24 L55 62 L66 62 L51 102 L86 52 L73 52 L84 24Z';
      const under = `<path d="${bolt}" fill="#d6312a" opacity=".82" filter="url(#wash)"/>
<path d="M67 26 L52 62 L55 62 L70 26Z M63 64 L49 100 L52 100 L66 64Z" fill="#2a7fc0" opacity=".85" filter="url(#wash)"/>`;
      return tangled([
        { d: 'M28 44 C30 20 56 6 80 12 C100 18 108 38 103 58 C101 66 97 72 95 78', w: 1.1, passes: 2, loops: 3, flecks: 6 },
        { d: 'M30 40 C24 52 26 64 34 72 M40 22 C52 15 68 14 80 21 M36 31 C48 24 62 22 74 27 M84 16 C94 22 100 32 101 44', w: .8, passes: 1, loops: 2, flecks: 4 },
        { d: 'M44 44 C46 54 48 60 50 64 C52 70 50 76 46 82 C50 84 54 84 56 82 C54 88 52 92 56 96 C60 100 64 98 66 96 C62 104 64 110 70 112 C78 114 88 108 94 98 C98 90 100 80 100 70', w: 1.15, passes: 2, loops: 2, flecks: 5 },
        { d: 'M49 60 C53 62.5 58 62.5 62 60 M74 58 C78 60.5 84 60.5 88 57', w: 1.1, passes: 1 },
        { d: 'M50 61 l-2 3 M54 62.5 l-1 3.5 M58 62.3 l0 3.5 M76 59.5 l-1 3.4 M80 60.5 l0 3.6 M84 60 l1 3.4', w: .7, passes: 1 },
        { d: 'M47 53 C53 49 60 49 64 52 M72 49 C78 46 86 47 90 51', w: 1.2, passes: 1 },
        { d: 'M67 58 C67 69 63 77 60 82 C63 84.5 67 84.5 70 82', w: 1, passes: 1 },
        { d: 'M60 92 C64 89.5 68 89.5 73 92 C68 96.5 64 96.5 60 92', w: 1.1, passes: 2, color: '#8f1d16' },
        { d: 'M58 112 C58 122 54 132 46 144 M86 108 C86 120 90 130 100 144', w: 1.1, passes: 2, loops: 2, flecks: 4 },
        { d: 'M38 144 C52 138 92 138 108 146', w: .9, passes: 1 }
      ], seed, '20 0 96 150', { under });
    },
  };



  const cache = {};
  window.Ill = {
    draw(name, seed) {
      const k = name + '|' + (seed || '');
      if (!cache[k]) cache[k] = render(S[name], k, 'ill-' + name);
      return cache[k];
    },
    names: Object.keys(S),
    scape(name, seed) { const k = 'sc' + name + (seed || ''); if (!cache[k]) cache[k] = SCAPES[name](seed || 'a'); return cache[k]; }
  };
})();

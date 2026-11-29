/* GOAL TOWARDS V10 — sticker sheet + spray tags + pen doodles.
   All artwork here is original. Every sticker returns an SVG string. */
(function () {
  'use strict';
  const { rng } = window.HandRandom;
  const between = (r, a, b) => a + (b - a) * r();
  const f = n => Math.round(n * 10) / 10;
  let uid = 0;
  const Sticker = {};

  function burst(cx, cy, rx, ry, spikes, inner, r) {
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const k = i % 2 ? inner : 1;
      const j = r ? between(r, 0.92, 1.08) : 1;
      pts.push(f(cx + Math.cos(a) * rx * k * j) + ',' + f(cy + Math.sin(a) * ry * k * j));
    }
    return pts.join(' ');
  }
  const halftone = (id, color, op) =>
    `<pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3.5" cy="3.5" r="1.7" fill="${color}" opacity="${op}"/></pattern>`;

  /* ---------- spray-paint tag with drips ---------- */
  Sticker.tag = function (text, color = '#c4372d', seed = '') {
    const id = 't' + (++uid), r = rng('tag' + text + seed);
    const W = Math.max(120, text.length * 44), H = 120;
    let drips = '';
    const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const x = between(r, 18, W - 18), y = between(r, 66, 74), len = between(r, 12, 42);
      drips += `<path d="M${f(x)} ${f(y)} v${f(len)}" stroke="${color}" stroke-width="${f(between(r, 2.2, 3.6))}" stroke-linecap="round"/><circle cx="${f(x)}" cy="${f(y + len + 1)}" r="${f(between(r, 2.2, 3.2))}" fill="${color}"/>`;
    }
    return `<svg class="stk-tag" viewBox="0 0 ${W} ${H}" aria-hidden="true">
<defs><filter id="${id}" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="${uid}"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".6"/></filter></defs>
<g filter="url(#${id})">
<text x="13" y="74" font-family="'Permanent Marker', sans-serif" font-size="64" textLength="${W - 26}" lengthAdjust="spacingAndGlyphs" fill="#111" opacity=".85">${text}</text>
<text x="8" y="69" font-family="'Permanent Marker', sans-serif" font-size="64" textLength="${W - 26}" lengthAdjust="spacingAndGlyphs" fill="${color}">${text}</text>
${drips}</g></svg>`;
  };


  /* ---------- the duel: first-person, across the field at high noon (original) ---------- */
  Sticker.duel = function () {
    const id = 'd' + (++uid);
    return `<svg class="stk-duel" viewBox="0 0 300 180" aria-label="Film still: your hand hovers over your holster while a stranger stares you down across a dusty field at high noon" role="img">
<defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16233d"/><stop offset=".35" stop-color="#6e2430"/><stop offset=".58" stop-color="#d9672f"/><stop offset=".66" stop-color="#f2b14e"/></linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4a2a"/><stop offset="1" stop-color="#2a140c"/></linearGradient>
<radialGradient id="${id}sun"><stop offset="0" stop-color="#fff1c4"/><stop offset=".45" stop-color="#f7c867"/><stop offset="1" stop-color="#f2b14e" stop-opacity="0"/></radialGradient>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="17"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .92 0 0 0 0 .8 .9 0 0 0 -.4"/></filter>
<filter id="${id}b"><feGaussianBlur stdDeviation="1.1"/></filter>
</defs>
<rect width="300" height="180" fill="url(#${id}s)"/>
<circle cx="205" cy="104" r="34" fill="url(#${id}sun)"/>
<circle cx="205" cy="104" r="15" fill="#fff0c2" opacity=".9"/>
<path d="M0 120 L40 120 L48 106 L84 106 L92 120 L150 120 L160 110 L176 110 L182 120 L300 120 L300 180 L0 180Z" fill="#4a1a22" opacity=".9"/>
<path d="M0 124 C80 120 200 126 300 122 L300 180 L0 180Z" fill="url(#${id}g)"/>
<g stroke="#f7c867" stroke-width=".7" fill="none" opacity=".35"><path d="M150 126 q6 -2 12 0 t12 0 t12 0"/><path d="M220 129 q6 -2 12 0 t12 0"/><path d="M120 131 q5 -2 10 0 t10 0"/></g>
<g fill="#0d0607">
<path d="M197 128 L118 168 L134 169 L213 128Z" opacity=".5"/>
<ellipse cx="205" cy="88" rx="11" ry="2.3"/><path d="M199 88 C199 81 201 79 205 80 C209 79 211 81 211 88Z"/>
<circle cx="205" cy="92" r="3.3"/>
<path d="M198.5 96 L211.5 96 L219 121 L214.5 120 L211.5 110 L208.5 124 L201.5 124 L198.5 110 L195.5 120 L191 121Z"/>
<path d="M201 119 L198 129 L201.2 129 L203.6 119Z M206.4 119 L208.8 129 L212 129 L209 119Z"/>
<path d="M212 98 L216.5 111 L214.4 112 L210 102Z"/>
</g>
<g fill="none" stroke="#3a2416" stroke-width="1.1" opacity=".8"><circle cx="252" cy="150" r="6"/><path d="M247 147 q5 6 10 0 M248 153 q4 -6 8 0 M250 145 l4 10"/></g>
<g fill="#f3d9a8" opacity=".55"><circle cx="230" cy="140" r=".8"/><circle cx="170" cy="150" r=".7"/><circle cx="268" cy="132" r=".9"/><circle cx="140" cy="138" r=".6"/></g>
<g filter="url(#${id}b)">
<path d="M-5 180 L-5 68 C22 64 50 78 62 96 C68 110 72 140 78 180Z" fill="#0b0708"/>
<path d="M-5 126 C25 122 55 124 76 130 L78 143 C55 137 25 135 -5 139Z" fill="#2c1a10"/>
<g fill="#c79a4a"><rect x="4" y="126" width="3" height="9" rx="1"/><rect x="12" y="125.5" width="3" height="9" rx="1"/><rect x="20" y="125" width="3" height="9" rx="1"/><rect x="28" y="125" width="3" height="9" rx="1"/><rect x="36" y="125.3" width="3" height="9" rx="1"/></g>
<path d="M50 131 L73 129 L86 178 L61 180Z" fill="#3a2214"/>
<path d="M55 131 C51 115 57 103 67 101 C75 100 79 107 77 117 L73 131Z" fill="#1a120d"/>
<path d="M66 101 l3 -5 l4 1 l-2 5z" fill="#1a120d"/>
</g>
<path d="M46 58 C58 50 82 54 89 64 C93 72 88 81 79 83 L54 84 C45 80 42 67 46 58Z" fill="#2b1d17"/>
<g stroke="#2b1d17" stroke-width="6.5" stroke-linecap="round"><path d="M55 81 L53 95"/><path d="M62.5 83 L61.5 98"/><path d="M70 83 L70.5 97"/><path d="M77 81 L80 93"/><path d="M86 70 L97 80"/></g>
<path d="M88 64 C92 70 90 78 82 82" stroke="#f0b44e" stroke-width="1.1" fill="none" opacity=".6"/>
<rect width="300" height="180" filter="url(#${id}n)" opacity=".32"/>
<rect width="300" height="15" fill="#050505"/><rect y="165" width="300" height="15" fill="#050505"/>
<text x="150" y="176" text-anchor="middle" font-family="'Special Elite', 'Courier New', monospace" font-size="10" letter-spacing="2.5" fill="#f3e7cf">HIGH NOON — WHO BLINKS FIRST?</text>
<text x="8" y="11" font-family="'Special Elite', 'Courier New', monospace" font-size="8" letter-spacing="2" fill="#f2b14e">THE DUEL · REEL 01</text>
</svg>`;
  };


  /* ---------- two dancers: original bold-outline street figures ---------- */
  Sticker.dancers = function () {
    const figs = [
      { c: '#d6312a', head: [40, 24], limbs: ['M40 38 L43 72', 'M40 44 L22 32 L15 12', 'M41 44 L60 34 L72 16', 'M43 72 L30 96 L22 120', 'M43 72 L60 92 L74 108'] },
      { c: '#2a7fc0', head: [113, 32], limbs: ['M112 46 L104 80', 'M110 52 L128 58 L140 42', 'M110 52 L94 62 L88 80', 'M104 80 L116 104 L128 128', 'M104 80 L90 102 L94 128'] },
      { c: '#f2c230', head: [176, 70], limbs: ['M176 82 L172 104', 'M175 88 L188 80 L196 68', 'M175 88 L162 82 L154 70', 'M172 104 L182 118 L178 132', 'M172 104 L162 116 L164 132'] }
    ];
    const ticks = 'M8 20 l-7 -3 M10 8 l-6 -7 M24 4 l1 -8 M78 12 l7 -5 M80 24 l8 0 M62 6 l2 -8 M146 56 l8 2 M146 36 l7 -4 M130 20 l2 -8 M14 128 l-8 2 M86 132 l-4 6 M134 132 l6 4 M62 118 l-4 8 M84 44 l8 -2 M196 56 l6 -4 M204 74 l7 0 M150 58 l-6 -4 M188 136 l6 4';
    let g = '';
    figs.forEach(F => {
      const L = F.limbs.join(' ');
      g += `<path d="${L}" stroke="#141316" stroke-width="18"/><circle cx="${F.head[0]}" cy="${F.head[1]}" r="12" fill="#141316"/>`;
      g += `<path d="${L}" stroke="${F.c}" stroke-width="10.5"/><circle cx="${F.head[0]}" cy="${F.head[1]}" r="8.2" fill="${F.c}"/>`;
    });
    return `<svg class="stk-dance" viewBox="-10 -12 224 152" style="overflow:visible"><g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#ink)">${g}<path d="${ticks}" stroke="#141316" stroke-width="3.2"/></g></svg>`;
  };

  /* ---------- original psychedelic poster woman: three-quarter face, eyes closed, hair rising ---------- */
  Sticker.psyche = function () {
    const id = 'ps' + (++uid), r = rng('psyche2');
    const cols = ['#3fc1c0', '#ff4f9a', '#f5873a', '#f7c548', '#e8457f', '#3fc1c0', '#f5873a', '#ff4f9a', '#f7c548', '#3fc1c0'];
    let hair = '';
    const N = 10;
    for (let k = 0; k < N; k++) {
      const u = k / (N - 1);                                   // 0 = far left strand, 1 = far right
      const sx = 74 + u * 50, sy = 112 - Math.sin(u * Math.PI) * 18;
      const ang = (-160 + u * 140) * Math.PI / 180;           // fan from left-up to right-up
      const L = 104 + Math.sin(u * Math.PI) * 34, wTop = 22 + (k % 3) * 4, ph = k * 1.3, amp = 13 + (k % 2) * 4;
      const top = [], bot = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 30, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
        const wig = Math.sin(t * 7 + ph) * amp * t;
        const x = sx + ux * L * t + nx * wig, y = sy + uy * L * t + ny * wig;
        const w = wTop * (1 - t * 0.35) * (0.85 + 0.3 * Math.sin(t * 6 + k));
        top.push([x + nx * w / 2, y + ny * w / 2]); bot.push([x - nx * w / 2, y - ny * w / 2]);
      }
      const d = 'M' + top.map(p => f(p[0]) + ' ' + f(p[1])).join(' L') + ' L' + bot.reverse().map(p => f(p[0]) + ' ' + f(p[1])).join(' L') + 'Z';
      hair += `<path d="${d}" fill="${cols[k]}" stroke="#4a1036" stroke-width="1.5" stroke-linejoin="round"/>`;
    }
    let dots = '';
    [[20, 210, 7, '#3fc1c0'], [38, 226, 5, '#f7c548'], [182, 214, 7, '#3fc1c0'], [166, 230, 5, '#ff4f9a'], [14, 182, 4, '#f5873a'], [188, 186, 4, '#f7c548']].forEach(([x, y, rr, c]) => {
      dots += `<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${rr * 1.5}" transform="rotate(${f(between(r, -30, 30))} ${x} ${y})" fill="${c}" stroke="#4a1036" stroke-width="1.3"/>`;
    });
    return `<svg class="stk stk-psyche" viewBox="-8 -8 216 256" role="img" aria-label="Sticker: an original psychedelic poster of a woman, eyes closed, head tilted, hair rising in waves of pink, orange, yellow and teal">
<defs>
<clipPath id="${id}c"><rect x="0" y="0" width="200" height="240" rx="6"/></clipPath>
<radialGradient id="${id}bg" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#ffcf6b"/><stop offset=".35" stop-color="#ff6aa8"/><stop offset="1" stop-color="#7a1452"/></radialGradient>
<filter id="${id}g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .95 0 0 0 0 .9 .7 0 0 0 -.3"/><feComposite in2="SourceGraphic" operator="in"/></filter>
</defs>
<rect x="-6" y="-6" width="212" height="252" rx="10" fill="#fbf8ef"/>
<g clip-path="url(#${id}c)">
<rect width="200" height="240" fill="url(#${id}bg)"/>
${[0,1,2,3,4].map(i => `<circle cx="100" cy="118" r="${40 + i * 26}" fill="none" stroke="${i % 2 ? '#3fc1c0' : '#ffe08a'}" stroke-width="5" opacity=".45" stroke-dasharray="${i % 2 ? '3 9' : 'none'}" stroke-linecap="round"/>`).join('')}
${hair}
<path d="M96 152 C96 166 90 176 72 184 C46 194 24 206 12 250 L196 250 C186 210 160 194 136 186 C120 180 114 170 114 156Z" fill="#3fc1c0" stroke="#4a1036" stroke-width="2" stroke-linejoin="round"/>
<path d="M60 200 C80 192 120 192 142 200 M52 214 C78 206 124 206 152 214" fill="none" stroke="#f7c548" stroke-width="3" stroke-linecap="round"/>
<circle cx="100" cy="226" r="6" fill="#ff4f9a" stroke="#4a1036" stroke-width="1.5"/>
<g transform="translate(98 122) scale(1.22) translate(-98 -122)"><path d="M98 90 C112 90 122 100 122 116 C122 132 116 146 106 154 C100 158 92 158 86 152 C78 144 74 132 74 120 C74 102 84 90 98 90Z" fill="#f5873a" stroke="#4a1036" stroke-width="2" stroke-linejoin="round" transform="rotate(-10 98 122)"/>
<g transform="rotate(-10 98 122)" fill="none" stroke-linecap="round">
<path d="M82 116 C86 119 91 119 95 116 M104 114 C108 117 113 117 117 114" stroke="#4a1036" stroke-width="1.9"/>
<path d="M84 118 l-1.5 3.5 M88 119 l-.5 3.6 M92 118.6 l.6 3.4 M106 116 l-1 3.5 M110 117 l0 3.6 M114 116.4 l1 3.3" stroke="#4a1036" stroke-width="1.1"/>
<path d="M80 109 C85 105 92 105 96 108 M103 107 C108 104 115 104 119 108" stroke="#c2186b" stroke-width="2.2"/>
<path d="M99 118 C98 126 96 132 95 135 C97 137 100 137 102 135" stroke="#c2186b" stroke-width="1.5"/>
<path d="M92 143 C96 141 101 141 105 143 C101 147 96 147 92 143Z" fill="#c2186b" stroke="#4a1036" stroke-width="1.1"/>
<path d="M78 128 C80 130 82 130 84 128 M112 127 C114 129 116 129 118 127" stroke="#ff4f9a" stroke-width="2" opacity=".7"/>
</g>
</g>
${dots}
<rect width="200" height="240" filter="url(#${id}g)" opacity=".3"/>
</g>
<rect x="0" y="0" width="200" height="240" rx="6" fill="none" stroke="#4a1036" stroke-width="2.5"/>
</svg>`;
  };

  /* ---------- a red-and-blue lightning bolt ---------- */
  Sticker.bolt = function () {
    return `<svg class="stk stk-bolt" viewBox="-8 -8 96 156" role="img" aria-label="Sticker: red and blue lightning bolt">
<path d="M46 0 L8 76 L36 76 L22 140 L80 48 L50 48 L66 0Z" fill="#fbf8ef" stroke="#fbf8ef" stroke-width="14" stroke-linejoin="round"/>
<path d="M46 0 L8 76 L36 76 L22 140 L80 48 L50 48 L66 0Z" fill="#d6312a" stroke="#1c1b20" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M40 4 L4 74 L10 74 L44 6Z M30 80 L16 136 L20 132 L34 80Z" fill="#2a7fc0" stroke="#1c1b20" stroke-width="1.6" stroke-linejoin="round"/>
</svg>`;
  };


  /* ---------- gym cut-outs: solid silhouettes with a paper edge ---------- */
  Sticker.silhouette = function (name, size) {
    const W = { lifter: [100, 124], dumbbell: [110, 50], shaker: [56, 110], runner: [100, 116], kettlebell: [80, 90] }[name] || [100, 100];
    let g = '';
    const K = '#151418';
    if (name === 'lifter') g = `<g stroke="${K}" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M4 14 L96 14" stroke-width="4"/><rect x="4" y="2" width="9" height="24" rx="2" fill="${K}"/><rect x="14" y="5" width="6" height="18" rx="2" fill="${K}"/>
      <rect x="87" y="2" width="9" height="24" rx="2" fill="${K}"/><rect x="80" y="5" width="6" height="18" rx="2" fill="${K}"/>
      <path d="M38 46 L30 16 M62 46 L70 16" stroke-width="9"/><path d="M42 76 L34 118 M58 76 L66 118" stroke-width="11"/>
      <path d="M30 120 L40 120 M60 120 L72 120" stroke-width="6"/></g>
      <path d="M34 42 L66 42 L60 80 L40 80Z" fill="${K}"/><circle cx="50" cy="32" r="8.5" fill="${K}"/>`;
    if (name === 'dumbbell') g = `<g fill="${K}"><rect x="30" y="21" width="50" height="8" rx="3"/><rect x="8" y="4" width="12" height="42" rx="3"/><rect x="20" y="10" width="10" height="30" rx="3"/>
      <rect x="90" y="4" width="12" height="42" rx="3"/><rect x="80" y="10" width="10" height="30" rx="3"/></g>`;
    if (name === 'shaker') g = `<g fill="${K}"><rect x="8" y="30" width="40" height="76" rx="6"/><rect x="12" y="16" width="32" height="14" rx="3"/><rect x="22" y="4" width="12" height="12" rx="3"/></g>
      <rect x="8" y="52" width="40" height="22" fill="#fffefa" opacity=".92"/><text x="28" y="67" text-anchor="middle" font-family="'Special Elite','Courier New',monospace" font-size="9" fill="${K}">PROTEIN</text>`;
    if (name === 'runner') g = `<g stroke="${K}" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M52 30 L44 64" stroke-width="13"/><path d="M50 36 L66 50 L80 42 M48 38 L32 50 L22 44" stroke-width="8"/>
      <path d="M44 64 L62 82 L58 108 M44 64 L30 86 L10 92" stroke-width="10"/><path d="M58 110 L70 112" stroke-width="6"/></g>
      <circle cx="58" cy="16" r="9" fill="${K}"/>`;
    if (name === 'kettlebell') g = `<path d="M24 40 C14 14 66 14 56 40" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/>
      <path d="M40 34 C62 34 76 52 74 68 C72 82 60 88 40 88 C20 88 8 82 6 68 C4 52 18 34 40 34Z" fill="${K}"/>`;
    const sz = size ? ` width="${size}" height="${Math.round(size * W[1] / W[0])}"` : '';
    return `<svg class="stk-sil" viewBox="-4 -4 ${W[0] + 8} ${W[1] + 8}"${sz} aria-hidden="true" style="overflow:visible">${g}</svg>`;
  };

  /* ---------- the user's own heart mark ---------- */
  Sticker.heart = () => `<img class="stk stk-heart" src="img/heart-sticker.png" alt="Sticker: my heart mark">`;

  /* ================= pen doodles ================= */
  const pathPts = {
    bolt: [[[56, 2], [24, 56], [48, 56], [34, 98], [80, 38], [55, 38], [72, 2], [56, 2]]],
    crown: [[[10, 82], [14, 30], [34, 56], [50, 18], [66, 56], [86, 30], [90, 82], [10, 82]], [[14, 92], [88, 92]]],
    star5: [[[50, 4], [62, 38], [98, 38], [69, 60], [80, 96], [50, 74], [20, 96], [31, 60], [2, 38], [38, 38], [50, 4]]],
    flame: [[[50, 98], [24, 78], [26, 48], [42, 58], [40, 22], [58, 40], [66, 6], [82, 50], [78, 82], [50, 98]], [[50, 90], [40, 78], [46, 62], [56, 72], [60, 62], [64, 80], [50, 90]]],
    cactus: [[[44, 96], [44, 18], [50, 8], [56, 18], [56, 96]], [[44, 62], [30, 62], [24, 54], [24, 34], [29, 30], [34, 34], [34, 52], [44, 52]], [[56, 54], [70, 54], [70, 30], [75, 26], [80, 30], [80, 58], [74, 64], [56, 64]], [[10, 96], [90, 97]]],
    mask: [[[4, 44], [20, 30], [40, 34], [50, 42], [60, 34], [80, 30], [96, 44], [88, 64], [66, 66], [50, 56], [34, 66], [12, 64], [4, 44]], [[22, 48], [32, 42], [40, 50], [30, 54], [22, 48]], [[78, 48], [68, 42], [60, 50], [70, 54], [78, 48]]],
    arrowup: [[[50, 96], [50, 8]], [[24, 34], [50, 6], [76, 34]]]
  };
  const linear = { bolt: 1, crown: 1, star5: 1, cactus: 0, mask: 0, flame: 0, arrowup: 1 };

  function circlePts(cx, cy, rad, n, turns = 1.08, a0 = -1.6) {
    const out = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI * 2 * turns; out.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); }
    return out;
  }
  function catmull(pts, per) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      for (let s = 0; s < per; s++) {
        const t = s / per, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(k => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function linearPts(pts, per) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < per; s++) {
      const t = s / per; out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function strokesFor(name) {
    if (name === 'eye') return [{ p: [[4, 50], [28, 26], [72, 26], [96, 50]] }, { p: [[4, 50], [28, 72], [72, 72], [96, 50]] }, { p: circlePts(50, 49, 15, 18), c: 1 }, { p: circlePts(50, 49, 5, 10, 2.2), c: 1, w: 2.4 }, { p: [[30, 26], [24, 12]], l: 1 }, { p: [[50, 22], [50, 7]], l: 1 }, { p: [[70, 26], [77, 12]], l: 1 }];
    if (name === 'spiral') { const p = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 7, rr = 3 + i * 0.75; p.push([50 + Math.cos(a) * rr, 50 + Math.sin(a) * rr]); } return [{ p, c: 1 }]; }
    if (name === 'sun') { const s = [{ p: circlePts(50, 50, 20, 20), c: 1 }]; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; s.push({ p: [[50 + Math.cos(a) * 28, 50 + Math.sin(a) * 28], [50 + Math.cos(a) * (40 + (i % 2) * 7), 50 + Math.sin(a) * (40 + (i % 2) * 7)]], l: 1 }); } return s; }
    if (name === 'cube') { // a 3×3 puzzle cube, isometric
      const T = [50, 8], R = [90, 30], B = [50, 96], L = [10, 30], C = [50, 52], RB = [90, 74], LB = [10, 74];
      const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const st = [{ p: [T, R, RB, B, LB, L, T], l: 1 }, { p: [L, C, R], l: 1 }, { p: [C, B], l: 1 }];
      [1 / 3, 2 / 3].forEach(t => {
        st.push({ p: [lerp(L, T, t), lerp(C, R, t)], l: 1, w: 2 }, { p: [lerp(T, R, t), lerp(L, C, t)], l: 1, w: 2 });
        st.push({ p: [lerp(L, C, t), lerp(LB, B, t)], l: 1, w: 2 }, { p: [lerp(L, LB, t), lerp(C, B, t)], l: 1, w: 2 });
        st.push({ p: [lerp(C, R, t), lerp(B, RB, t)], l: 1, w: 2 }, { p: [lerp(C, B, t), lerp(R, RB, t)], l: 1, w: 2 });
      });
      return st;
    }
    if (name === 'crane') return [ // origami crane
      { p: [[14, 62], [50, 52], [86, 62], [50, 70], [14, 62]], l: 1 },
      { p: [[50, 54], [22, 10], [44, 50]], l: 1 }, { p: [[54, 50], [82, 6], [52, 54]], l: 1 },
      { p: [[28, 64], [8, 36], [4, 40]], l: 1 }, { p: [[72, 64], [96, 40]], l: 1 },
      { p: [[50, 52], [50, 70]], l: 1, w: 1.8 }, { p: [[10, 88], [90, 88]], l: 1, w: 1.6 }];
    if (name === 'ball') return [ // basketball
      { p: circlePts(50, 50, 40, 26), c: 1 }, { p: [[50, 10], [44, 50], [50, 90]] }, { p: [[10, 50], [50, 44], [90, 50]] },
      { p: [[22, 20], [34, 50], [22, 80]] }, { p: [[78, 20], [66, 50], [78, 80]] }];
    if (name === 'knot') return [ // a figure-eight knot in a rope
      { p: [[4, 70], [24, 66], [40, 54], [52, 34], [66, 22], [80, 30], [78, 48], [62, 56], [44, 50], [36, 34], [44, 20], [60, 24], [64, 44], [58, 62], [66, 76], [80, 80], [96, 78]] },
      { p: [[4, 76], [22, 72]], w: 2 }, { p: [[84, 86], [96, 84]], w: 2 }];
    if (name === 'notes') return [ // two beamed notes — whistling, music
      { p: circlePts(28, 78, 9, 14), c: 1, w: 3.6 }, { p: circlePts(72, 70, 9, 14), c: 1, w: 3.6 },
      { p: [[36, 76], [36, 22]], l: 1 }, { p: [[80, 68], [80, 14]], l: 1 }, { p: [[36, 22], [80, 14]], l: 1, w: 4.4 }, { p: [[36, 32], [80, 24]], l: 1, w: 3.6 }];
    if (name === 'juggle') return [
      { p: circlePts(26, 70, 9, 14), c: 1 }, { p: circlePts(50, 30, 9, 14), c: 1 }, { p: circlePts(74, 66, 9, 14), c: 1 },
      { p: [[26, 58], [36, 40], [44, 34]] }, { p: [[58, 34], [68, 44], [74, 54]] }];
    if (name === 'earth') return [ // a cairn of stacked stones, grass and pebbles at its foot
      { p: [[20, 90], [18, 78], [30, 68], [62, 66], [82, 74], [82, 88], [60, 94], [20, 90]] },
      { p: [[30, 66], [28, 54], [40, 44], [62, 44], [72, 54], [66, 66]] },
      { p: [[38, 44], [40, 32], [50, 25], [62, 31], [60, 44]] },
      { p: [[44, 25], [48, 17], [56, 18], [58, 25]] },
      { p: [[30, 82], [44, 85], [60, 80]] }, { p: [[66, 78], [72, 84]], l: 1 }, { p: [[40, 56], [52, 58], [60, 54]] }, { p: [[46, 34], [52, 36]], l: 1 },
      { p: [[70, 60], [68, 64], [66, 66]], w: 2.6 }, { p: [[78, 82], [80, 86], [76, 90]], w: 2.6 }, { p: [[58, 40], [60, 42], [59, 44]], w: 2.4 },
      { p: [[4, 97], [96, 96]], l: 1 },
      { p: [[8, 96], [10, 88], [12, 96]], l: 1, w: 2.2 }, { p: [[14, 96], [17, 86], [19, 96]], l: 1, w: 2.2 }, { p: [[86, 96], [88, 89], [91, 96]], l: 1, w: 2.2 },
      { p: circlePts(92, 92, 2.4, 8), c: 1, w: 2 }, { p: circlePts(7, 91, 1.8, 8), c: 1, w: 2 }];
    if (name === 'fire') return [ // a campfire: three tongues, a hot core, crossed logs, sparks
      { p: [[50, 84], [30, 74], [24, 56], [32, 40], [36, 54], [40, 34], [50, 8], [56, 30], [62, 22], [66, 40], [72, 32], [78, 52], [74, 72], [50, 84]] },
      { p: [[50, 78], [40, 70], [40, 56], [48, 46], [50, 58], [56, 50], [62, 60], [60, 72], [50, 78]] },
      { p: [[50, 72], [46, 66], [50, 60], [54, 66], [50, 72]], w: 2.6 },
      { p: [[16, 96], [84, 82]], l: 1, w: 4.2 }, { p: [[16, 82], [84, 96]], l: 1, w: 4.2 },
      { p: circlePts(84, 24, 2.6, 8), c: 1, w: 2.4 }, { p: circlePts(20, 30, 2, 8), c: 1, w: 2.2 }, { p: circlePts(74, 10, 1.6, 8), c: 1, w: 2 },
      { p: [[28, 18], [24, 12]], l: 1, w: 1.8 }, { p: [[90, 40], [96, 36]], l: 1, w: 1.8 }];
    if (name === 'air') return [ // gusts carrying a leaf
      { p: [[4, 30], [34, 30], [56, 28], [70, 22], [72, 12], [64, 8], [58, 14], [62, 20]] },
      { p: [[12, 50], [50, 50], [78, 48], [92, 40], [90, 30], [82, 28], [78, 34]] },
      { p: [[4, 70], [32, 70], [56, 72], [68, 80], [66, 90], [58, 90], [56, 84]] },
      { p: [[40, 40], [62, 40]], l: 1, w: 1.6 }, { p: [[20, 60], [44, 60]], l: 1, w: 1.6 }, { p: [[70, 64], [86, 64]], l: 1, w: 1.6 },
      { p: [[80, 80], [88, 72], [98, 74], [94, 84], [84, 86], [80, 80]] }, { p: [[80, 80], [94, 76]], l: 1, w: 1.6 }, { p: [[78, 82], [74, 86]], l: 1, w: 1.8 },
      { p: [[2, 40], [8, 40]], l: 1, w: 1.6 }, { p: [[96, 58], [100, 58]], l: 1, w: 1.6 }];
    if (name === 'water') return [ // a drop and its ripples
      { p: [[50, 6], [38, 30], [30, 46], [32, 58], [42, 66], [58, 66], [68, 58], [70, 46], [62, 30], [50, 6]] },
      { p: [[40, 50], [44, 58], [52, 60]] },
      { p: [[18, 82], [34, 76], [66, 76], [82, 82], [66, 88], [34, 88], [18, 82]] },
      { p: [[4, 84], [20, 94], [80, 94], [96, 84]] }];
    if (name === 'heart') return [{ p: [[50, 92], [16, 58], [10, 30], [28, 14], [48, 26], [50, 34], [54, 24], [74, 12], [92, 30], [86, 58], [50, 92]] }];
    return (pathPts[name] || pathPts.star5).map(p => ({ p, l: linear[name] }));
  }

  /* a doodle drawn in pen; size in px */
  Sticker.doodle = function (name, seed, size = 40, color = 'var(--ink)', weight = 3.2) {
    const r = rng('dd' + name + seed);
    const k = size / 100;
    let body = '';
    for (const s of strokesFor(name)) {
      const jit = s.p.map(([x, y]) => [x + between(r, -2.2, 2.2), y + between(r, -2.2, 2.2)]);
      const dense = (s.l ? linearPts(jit, 6) : catmull(jit, s.c ? 2 : 8)).map(([x, y]) => [x * k, y * k]);
      body += `<path d="${inkOutline(dense, (s.w || weight) * k * 2.2 / 2.2)}" fill="${color}" opacity="${f(between(r, .85, .97))}"/>`;
    }
    return `<svg class="sk sk-doodle" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="overflow:visible"><g transform="rotate(${f(between(r, -10, 10))} ${size / 2} ${size / 2})">${body}</g></svg>`;
  };
  function inkOutline(pts, w) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      const t = i / (n - 1), hw = Math.max(0.25, w * (0.45 + 0.55 * Math.pow(Math.sin(Math.PI * t), 0.4)) / 2);
      L.push([pts[i][0] - ty * hw, pts[i][1] + tx * hw]); R.push([pts[i][0] + ty * hw, pts[i][1] - tx * hw]);
    }
    let d = 'M' + L.map(p => f(p[0]) + ' ' + f(p[1])).join('L');
    d += 'L' + R.reverse().map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z';
    return d;
  }

  window.Sticker = Sticker;
})();

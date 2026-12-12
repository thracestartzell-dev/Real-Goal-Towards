/* GOAL TOWARDS — looking after you and your data.
   1. Perfect day: when every habit on Today is done, a gold crown is painted in the middle
      of the screen, stroke by stroke, with drips. Once per day.
   2. Backups: export saves "goal-towards-backup-<date>.json" (Downloads on a computer; the share
      sheet → Save to Files on iPhone). The app remembers when you last did it and nudges after 30 days. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);

  /* ---------------- perfect day ---------------- */
  function todaysHabits() {
    const t = today();
    let s0 = null; try { s0 = window.trainingToday && window.trainingToday(); } catch (e) {}
    const linked = state.training && state.training.habitId;
    return state.habits.filter(h => scheduled(h, t) || (h.id === linked && s0 && !s0.rest));
  }
  function isPerfect() {
    const hs = todaysHabits(), done = logsFor(today());
    return hs.length > 0 && hs.every(h => done[h.id]);
  }
  const CROWN = 'M60 150 L48 46 L98 104 L130 26 L162 104 L212 46 L200 150 Z';
  function crownOverlay() {
    const o = document.createElement('div');
    o.className = 'perfect';
    o.setAttribute('role', 'status');
    o.innerHTML = `<div class="perfect-in">
      <svg viewBox="0 0 260 230" aria-hidden="true">
        <path class="pc-fill" d="${CROWN}" fill="#e0b52c" filter="url(#wash)"/>
        <path class="pc-line" d="${CROWN}" fill="none" stroke="#141316" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
        <path class="pc-gold" d="${CROWN}" fill="none" stroke="#f2c230" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" transform="translate(3 -3)"/>
        <g class="pc-drips" stroke="#e0b52c" stroke-width="5" stroke-linecap="round">
          <path d="M84 150 v26"/><path d="M118 150 v40"/><path d="M152 150 v18"/><path d="M186 150 v32"/>
        </g>
        <g class="pc-drops" fill="#e0b52c"><circle cx="84" cy="180" r="4.5"/><circle cx="118" cy="194" r="5"/><circle cx="152" cy="172" r="4"/><circle cx="186" cy="186" r="4.6"/></g>
        <g class="pc-spark" stroke="#141316" stroke-width="3" stroke-linecap="round"><path d="M30 30 l-14 -10 M28 60 l-18 2 M232 30 l14 -10 M234 60 l18 2 M130 8 v-6"/></g>
      </svg>
      <div class="pc-word">PERFECT DAY.</div>
      <div class="pc-sub">every habit done. that's the man you're becoming.</div>
    </div>`;
    const close = () => { o.classList.add('out'); setTimeout(() => o.remove(), 600); };
    o.addEventListener('click', close);
    document.body.appendChild(o);
    setTimeout(close, 4200);
  }
  window.showPerfectDay = crownOverlay;   // handy for trying it out
  let wasPerfect = null;
  function checkPerfect() {
    const p = isPerfect();
    if (p && wasPerfect === false) crownOverlay();   // every time the day turns perfect
    wasPerfect = p;
  }

  /* ---------------- backups ---------------- */
  const daysSince = iso => iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 864e5) : null;
  window.exportData = async function () {
    const name = 'goal-towards-backup-' + today() + '.json';
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    let done = false;
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'GOAL TOWARDS backup' }); done = true;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    if (!done) {
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
    state.lastBackup = new Date().toISOString();
    try { save(); } catch (e) {}
    render();
  };
  function paintBackup() {
    const n = daysSince(state.lastBackup);
    const line = $('backupLine');
    if (line) line.textContent = n == null ? 'no backup yet. export one now — it saves a file to your Downloads folder (on iPhone: Save to Files).'
      : n === 0 ? 'last backup: today. nice.' : `last backup: ${n} day${n === 1 ? '' : 's'} ago.`;
    const nudge = $('backupNudge');
    if (nudge) {
      const due = n == null ? Object.keys(state.logs || {}).length > 7 : n >= 30;
      nudge.hidden = !due;
      if (due) nudge.innerHTML = `<span data-hand>${n == null ? 'you\'ve never backed this notebook up.' : `last backup ${n} days ago.`}</span> <button class="link" onclick="exportData()">save a copy now</button>`;
    }
  }

  /* ---------------- start the count over ---------------- */
  window.resetProgress = async function () {
    if (!confirm('Reset your progress?\n\nThis clears every ticked habit, all effort points (back to level 1), your streak, training check-offs and skill minutes.\n\nYour habits, training plan, journal, reflections, quotes, pictures and layout stay.')) return;
    if (confirm('Save a backup of your current progress first? (Recommended)')) await window.exportData();
    if (!confirm('Last check: reset everything to zero now?')) return;
    state.logs = {};
    if (state.training) state.training.log = {};
    if (state.skills && state.skills.months) Object.values(state.skills.months).forEach(M => { M.minutes = {}; M.notes = {}; delete M.rating; });
    state.direction = {};
    try { localStorage.removeItem('gt_perfect'); } catch (e) {}
    save(); render();
    alert('Done. Day one, level 1.');
  };

  window.forceUpdate = async function () {
    try {
      if (window.GTStore) await window.GTStore.flush();
      if ('serviceWorker' in navigator) { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.update().catch(() => {}))); }
      if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.startsWith('goal-towards')).map(k => caches.delete(k))); }
    } catch (e) {}
    location.replace(location.pathname + '?fresh=' + Date.now());
  };
  const paintVersion = () => { const v = document.getElementById('appVersion'); if (v) v.textContent = window.GT_VERSION || '?'; };

  const base = window.render;
  window.render = function () { base(); paintBackup(); checkPerfect(); paintVersion(); };
  window.render();
})();

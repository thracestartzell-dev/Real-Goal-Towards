/* GOAL TOWARDS — Training tab + Skill of the Month.
   Data lives in the same saved state as everything else:
     state.training = { plan:{weeks:[[7 days]]}, start:'YYYY-MM-DD', log:{date:{done:[i..]}}, habitId }
     state.skills   = { months:{'YYYY-MM':{name, minutes:{date:n}, notes:{date:text}, rating, reflection}}, wishlist:[] } */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const persist = () => { try { save(); } catch (e) { alert('This device\'s storage is full. Export a backup from the back pages.'); } };
  const keyOf = d => d.toLocaleDateString('en-CA');
  const noon = s => { const d = new Date(s + 'T12:00:00'); return d; };
  const sundayOf = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - x.getDay()); return x; };

  /* ================= TRAINING ================= */
  function starterPlan() {
    const w = (k) => {                       // k: 0,1,2 build; 3 = easy week
      const lift = ['start light — leave 2 reps in the tank', '+5 lb if every rep was clean last week', '+5 lb again if it felt solid', 'easy week: 3 sets, ~70% of last week'][k];
      const sets = k === 3 ? 3 : 4;
      const reps400 = [6, 8, 10, 4][k], longRun = [7, 8, 9, 5][k], bike = [45, 50, 60, 35][k], swim = [1500, 1800, 2000, 1200][k], longBike = [90, 105, 120, 60][k], longSwim = [2500, 2800, 3000, 1800][k];
      return [
        { title: 'Rest', items: [{ n: 'Walk + mobility', d: '20–30 min, easy. Sleep well.' }] },
        { title: 'Upper A — chest & biceps', note: lift, items: [
          { n: 'Bench press', d: `${sets}×8` }, { n: 'Incline dumbbell press', d: '3×10' }, { n: 'Cable fly', d: '3×12' },
          { n: 'Barbell curl', d: '3×10' }, { n: 'Hammer curl', d: '3×12' }, { n: 'Plank', d: '3×45 sec' }] },
        { title: 'Track run', items: [
          { n: 'Warm-up', d: '1.5 mi easy + drills' }, { n: `${reps400}×400 m`, d: '5K effort, 90 sec jog between' },
          { n: 'Strides', d: '4×20 sec, relaxed and fast' }, { n: 'Cool-down', d: '1 mi easy' }] },
        { title: 'Upper B — back & triceps', note: lift, items: [
          { n: 'Pull-ups', d: `${sets}×max` }, { n: 'Bent-over row', d: `${sets}×8` }, { n: 'Lat pulldown', d: '3×10' },
          { n: 'Dips', d: '3×10' }, { n: 'Overhead triceps extension', d: '3×12' }, { n: 'Face pulls', d: '3×15' }] },
        { title: 'Aerobic — bike or swim', items: [
          { n: 'Bike, zone 2', d: `${bike} min, conversational pace` }, { n: 'or swim', d: `${swim} m in sets of 100–200, easy-moderate` },
          { n: 'Core', d: '10 min: dead bugs, side planks, hollow holds' }] },
        { title: 'Legs', note: lift, items: [
          { n: 'Back squat', d: `${sets}×6` }, { n: 'Romanian deadlift', d: '3×8' }, { n: 'Walking lunges', d: '3×12 each leg' },
          { n: 'Calf raises', d: '4×15' }, { n: 'Hanging leg raise', d: '3×12' }] },
        { title: 'Long aerobic', items: [
          { n: 'Pick one', d: `long run ${longRun} mi easy · or ride ${longBike} min · or swim ${longSwim} m` },
          { n: 'Fuel + stretch', d: 'eat within an hour, 10 min stretch' }] }
      ];
    };
    return { name: 'Starter block — build toward endurance', weeks: [w(0), w(1), w(2), w(3)] };
  }

  function ensureTraining() {
    if (!state.training || typeof state.training !== 'object') state.training = {};
    const T = state.training;
    if (!T.plan || !Array.isArray(T.plan.weeks) || !T.plan.weeks.length) T.plan = starterPlan();
    if (!T.start) T.start = keyOf(sundayOf(new Date()));
    if (!T.log) T.log = {};
    if (T.habitId && !state.habits.find(h => h.id === T.habitId)) T.habitId = null;
    if (!T.habitId) { const h = state.habits.find(h => /work\s*out|training|exercise|gym|lift|fitness/i.test(h.name)); if (h) T.habitId = h.id; }
    return T;
  }
  function weekIndex(T, date) {
    const days = Math.floor((sundayOf(date) - noon(T.start)) / 864e5);
    const n = T.plan.weeks.length;
    return ((Math.floor(days / 7) % n) + n) % n;
  }
  function isRest(day) { return !day || /^rest/i.test(day.title || ''); }

  function setWorkoutHabit(dateKey, on) {
    const T = state.training, h = state.habits.find(x => x.id === T.habitId);
    if (!h) return;
    state.logs[dateKey] = state.logs[dateKey] || {};
    if (on) { if (!state.logs[dateKey][h.id]) state.logs[dateKey][h.id] = pts[h.effort]; }
    else { delete state.logs[dateKey][h.id]; if (!Object.keys(state.logs[dateKey]).length) delete state.logs[dateKey]; }
  }

  window.trainTick = function (dateKey, wd, i) {
    const T = ensureTraining(), d = noon(dateKey);
    const day = T.plan.weeks[weekIndex(T, d)][wd];
    const L = T.log[dateKey] = T.log[dateKey] || { done: [] };
    const k = L.done.indexOf(i);
    if (k >= 0) L.done.splice(k, 1); else L.done.push(i);
    const complete = day && day.items.length && day.items.every((_, j) => L.done.includes(j));
    setWorkoutHabit(dateKey, complete);
    if (!L.done.length) delete T.log[dateKey];
    persist(); render();
  };
  window.trainAll = function (dateKey, wd) {
    const T = ensureTraining(), day = T.plan.weeks[weekIndex(T, noon(dateKey))][wd];
    const L = T.log[dateKey] = T.log[dateKey] || { done: [] };
    const all = day.items.every((_, j) => L.done.includes(j));
    L.done = all ? [] : day.items.map((_, j) => j);
    setWorkoutHabit(dateKey, !all);
    if (!L.done.length) delete T.log[dateKey];
    persist(); render();
  };
  window.trainMakeHabit = function () {
    const T = ensureTraining();
    const h = { id: 'h' + Date.now(), name: 'Workout', effort: 4, days: [1, 2, 3, 4, 5, 6] };
    state.habits.push(h); T.habitId = h.id; persist(); render();
  };
  window.trainLinkHabit = function (id) { const T = ensureTraining(); T.habitId = id || null; persist(); render(); };
  window.trainRestart = function () { if (!confirm('Start the plan over at week 1, beginning this Sunday?')) return; const T = ensureTraining(); T.start = keyOf(sundayOf(new Date())); persist(); render(); };

  /* plain-text plan format, so any coach (human or AI) can write it */
  function planToText(plan) {
    let s = `PLAN | ${plan.name || 'My plan'}\n`;
    plan.weeks.forEach((wk, i) => {
      s += `\nWEEK ${i + 1}\n`;
      wk.forEach((day, d) => {
        if (!day) return;
        s += `${DAYS[d]} | ${day.title}${day.note ? ' | ' + day.note : ''}\n`;
        day.items.forEach(it => { s += `- ${it.n}${it.d ? ' | ' + it.d : ''}\n`; });
      });
    });
    return s;
  }
  function parsePlan(text) {
    const weeks = []; let cur = null, day = null, name = 'My plan';
    const newWeek = () => { cur = Array(7).fill(null); weeks.push(cur); };
    text.split(/\r?\n/).forEach(raw => {
      const line = raw.trim(); if (!line) return;
      let m;
      if ((m = line.match(/^PLAN\s*\|\s*(.+)$/i))) { name = m[1].trim(); return; }
      if (/^WEEK\b/i.test(line)) { newWeek(); day = null; return; }
      if ((m = line.match(/^(SUN|MON|TUE|WED|THU|FRI|SAT)[A-Z]*\s*[|:\-–]\s*(.+)$/i))) {
        if (!cur) newWeek();
        const parts = m[2].split('|').map(x => x.trim());
        day = { title: parts[0], note: parts[1] || '', items: [] };
        cur[DAYS.indexOf(m[1].toUpperCase().slice(0, 3))] = day; return;
      }
      if ((m = line.match(/^[-•*]\s*(.+)$/)) && day) {
        const parts = m[1].split('|').map(x => x.trim());
        day.items.push({ n: parts[0], d: parts.slice(1).join(' · ') });
      }
    });
    if (!weeks.length) throw new Error('No WEEK or day lines found.');
    weeks.forEach(wk => wk.forEach((d, i) => { if (!d) wk[i] = { title: 'Rest', items: [] }; }));
    return { name, weeks };
  }
  window.trainSavePlan = function () {
    try {
      const plan = parsePlan($('planText').value), T = ensureTraining();
      T.plan = plan; T.start = keyOf(sundayOf(new Date()));
      persist(); render();
      $('planMsg').textContent = `saved — ${plan.weeks.length} week${plan.weeks.length > 1 ? 's' : ''}, repeating from this Sunday.`;
    } catch (e) { $('planMsg').textContent = 'couldn\'t read that: ' + e.message + ' Check it follows the format.'; }
  };
  const copy = (txt, msg) => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => alert(msg)).catch(() => { prompt('Copy this:', txt); }); };
  window.trainCopyFormat = function () {
    const T = ensureTraining();
    copy(`Please write my training plan as a 4-week repeating block (weeks 1–3 build gradually, week 4 is an easier recovery week). My goal: keep getting fitter and build toward an Ironman one day. Keep my weekly shape: SUN rest, MON chest & biceps, TUE track run, WED back & triceps, THU bike or swim, FRI legs, SAT long run/ride/swim.

Reply ONLY in this exact plain-text format (one line per exercise, "|" separates name and details):

${planToText(T.plan).split('\nWEEK 2')[0]}
WEEK 2
…and so on through WEEK 4.`, 'Copied. Paste it into your coach chat, then paste the reply back into "change the plan".');
  };
  window.trainCopyLog = function () {
    const T = ensureTraining(); let out = `My training log — last 28 days (plan: ${T.plan.name})\n`;
    for (let i = 27; i >= 0; i--) {
      const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
      const k = keyOf(d), day = T.plan.weeks[weekIndex(T, d)][d.getDay()], L = T.log[k];
      if (isRest(day)) continue;
      out += `${k} ${DAYS[d.getDay()]} — ${day.title}: ${L ? L.done.length + '/' + day.items.length + ' done' : 'missed'}\n`;
    }
    copy(out, 'Copied your training log. Paste it into your coach chat.');
  };

  window.trainingToday = function () {
    const T = ensureTraining(), now = new Date(), day = T.plan.weeks[weekIndex(T, now)][now.getDay()];
    return { title: day ? day.title : 'Rest', rest: isRest(day) };
  };
  const paintNew = box => { if (window.GTTapes) box.querySelectorAll('[data-slot]').forEach(n => window.GTTapes.paintSlot(n.dataset.slot)); if (window.GTEdit && GTEdit.apply) try { GTEdit.apply(); } catch (e) {} };
  const SIL = ['lifter', 'dumbbell', 'shaker', 'runner', 'kettlebell'];
  function renderTraining() {
    const host = $('trainHost'); if (!host) return;
    const T = ensureTraining(), now = new Date(), wi = weekIndex(T, now), wk = T.plan.weeks[wi];
    (function sync() {
      const k = keyOf(now), day = wk[now.getDay()], h = state.habits.find(x => x.id === T.habitId);
      if (!h || isRest(day) || !day.items.length) return;
      const ticked = !!(state.logs[k] && state.logs[k][h.id]), L = T.log[k] || { done: [] };
      const complete = day.items.every((_, j) => L.done.includes(j));
      if (ticked && !complete) T.log[k] = { done: day.items.map((_, j) => j) };
      if (!ticked && complete) delete T.log[k];
    })();
    const sun = sundayOf(now), habit = state.habits.find(h => h.id === T.habitId);
    let html = `<p class="train-sub pencil" data-hand>${esc(T.plan.name)} · week ${wi + 1} of ${T.plan.weeks.length} · repeats until I paste a new plan</p>`;
    html += `<div class="train-link pencil">${habit
      ? `finishing a day ticks off <select onchange="trainLinkHabit(this.value)" aria-label="Habit this plan counts toward">${state.habits.map(h => `<option value="${h.id}" ${h.id === habit.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select>`
      : `no workout habit linked yet — <button class="link" onclick="trainMakeHabit()">create a "Workout" habit</button>${state.habits.length ? ` or link one: <select onchange="trainLinkHabit(this.value)"><option value="">choose…</option>${state.habits.map(h => `<option value="${h.id}">${esc(h.name)}</option>`).join('')}</select>` : ''}`}</div>`;
    wk.forEach((day, wd) => {
      const d = new Date(sun); d.setDate(sun.getDate() + wd);
      const k = keyOf(d), isToday = k === keyOf(now), L = T.log[k] || { done: [] };
      const rest = isRest(day), complete = !rest && day.items.length && day.items.every((_, j) => L.done.includes(j));
      html += `<div class="tday ${isToday ? 'today' : ''} ${complete ? 'complete' : ''} ${rest ? 'rest' : ''}">
        <div class="tday-h"><span class="tday-d marker" data-hand="1.2">${FULL[wd]}</span>${isToday ? `<span class="slot tday-loop">${Sketch.loop('td' + k, 150, 46, 'var(--red)', 2.2)}</span>` : ''}
          <span class="tday-t" data-hand>${esc(day.title)}</span>${complete ? `<span class="tday-done red" data-hand>done ✓</span>` : ''}</div>
        ${day.note ? `<div class="tday-note pencil" data-hand>${esc(day.note)}</div>` : ''}
        ${day.items.map((it, j) => {
          const on = L.done.includes(j);
          return rest ? `<div class="titem rest-item"><span class="pencil" data-hand>${esc(it.n)}${it.d ? ' — ' + esc(it.d) : ''}</span></div>`
            : `<div class="titem ${on ? 'on' : ''}"><button class="check" aria-pressed="${on}" aria-label="${on ? 'Untick' : 'Tick'} ${esc(it.n)}" onclick="trainTick('${k}',${wd},${j})">${Sketch.box('t' + k + j, 24)}${on ? Sketch.tick('t' + k + j, 24) : ''}</button>
               <span class="tn" data-hand>${esc(it.n)}</span><span class="td pencil" data-hand>${esc(it.d || '')}</span></div>`;
        }).join('')}
        ${!rest && day.items.length > 1 ? `<button class="pencil-link tday-all" onclick="trainAll('${k}',${wd})"><span data-hand>${complete ? 'untick the whole day' : 'did the whole session ✓'}</span></button>` : ''}
      </div>`;
    });
    html += `<details class="plan-edit"><summary class="hd"><span data-hand>change the plan</span></summary>
      <p class="tiny">Paste a plan from your coach in this format. It repeats week by week until you paste a new one. <button class="link" onclick="trainCopyFormat()">copy the format + request for my coach</button> · <button class="link" onclick="trainCopyLog()">copy my training log</button> · <button class="link" onclick="trainRestart()">restart at week 1</button></p>
      <textarea id="planText" class="plan-text" spellcheck="false"></textarea>
      <button class="action" onclick="trainSavePlan()">save this plan</button> <span class="tiny" id="planMsg"></span></details>`;
    const prev = host.querySelector('.plan-edit'), wasOpen = prev && prev.open, draft = wasOpen ? $('planText').value : null, msg = wasOpen ? $('planMsg').textContent : '';
    host.innerHTML = html;
    $('planText').value = draft != null ? draft : planToText(T.plan);
    if (wasOpen) { host.querySelector('.plan-edit').open = true; $('planMsg').textContent = msg; }
    const sil = $('trainSil');
    if (sil && !sil.children.length) { sil.innerHTML = SIL.map((n, i) => `<span class="sil sil-${n} swap-art sym" data-slot="sym-train-${n}" data-ekey="training:sil${i ? ':' + (i + 1) : ''}">${Sticker.silhouette(n)}</span>`).join(''); paintNew(sil); }
  }

  /* ================= SKILL OF THE MONTH ================= */
  const monthKey = d => d.toLocaleDateString('en-CA').slice(0, 7);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function ensureSkills() {
    if (!state.skills || typeof state.skills !== 'object') state.skills = {};
    const S = state.skills; if (!S.months) S.months = {}; if (!Array.isArray(S.wishlist)) S.wishlist = ['Rubik\'s cube', 'Origami', 'Shooting threes', 'Tying knots', 'Whistling', 'Juggling'];
    return S;
  }
  function symbolFor(name) {
    const n = (name || '').toLowerCase();
    if (/rubik|cube|puzzle/.test(n)) return 'cube';
    if (/origami|crane|paper|fold/.test(n)) return 'crane';
    if (/basket|three|hoop|shoot|free ?throw/.test(n)) return 'ball';
    if (/knot|rope|tie/.test(n)) return 'knot';
    if (/whistl|sing|music|guitar|piano|song|uke|drum/.test(n)) return 'notes';
    if (/juggl/.test(n)) return 'juggle';
    return 'star5';
  }
  const skillPts = m => Math.round(Math.min(45, m) / 1.5);
  function setSkillMinutes(k, mins) {
    const S = ensureSkills(), M = S.months[k.slice(0, 7)]; if (!M) return;
    M.minutes = M.minutes || {};
    if (mins > 0) M.minutes[k] = mins; else delete M.minutes[k];
    state.logs[k] = state.logs[k] || {};
    if (mins > 0) state.logs[k].skill = skillPts(mins); else { delete state.logs[k].skill; if (!Object.keys(state.logs[k]).length) delete state.logs[k]; }
  }
  window.skillLog = function (mins) {
    const k = today(); let m = mins;
    if (m === 'custom') { const v = prompt('How many minutes today?', '20'); if (v === null) return; m = Math.max(0, parseInt(v, 10) || 0); }
    setSkillMinutes(k, m); persist(); render();
  };
  window.skillStart = function (nameArg) {
    const S = ensureSkills(), name = (nameArg ?? $('skillName').value).trim(); if (!name) return;
    const mk = monthKey(new Date());
    S.months[mk] = Object.assign({ minutes: {}, notes: {} }, S.months[mk] || {}, { name });
    S.wishlist = S.wishlist.filter(w => w.toLowerCase() !== name.toLowerCase());
    persist(); render();
  };
  window.skillClear = function () {
    const S = ensureSkills(), mk = monthKey(new Date()), M = S.months[mk]; if (!M) return;
    if (!confirm(`Clear "${M.name}" as this month's skill? Its logged minutes and points for this month go too.`)) return;
    Object.keys(M.minutes || {}).forEach(k => { if (state.logs[k]) { delete state.logs[k].skill; if (!Object.keys(state.logs[k]).length) delete state.logs[k]; } });
    delete S.months[mk];
    if (state.tapes) { delete state.tapes['skill-' + mk + '-a']; delete state.tapes['skill-' + mk + '-b']; }
    persist(); render();
  };
  window.skillRename = function () { const S = ensureSkills(), M = S.months[monthKey(new Date())]; const v = prompt('Rename this month\'s skill:', M.name); if (!v) return; M.name = v.trim(); persist(); render(); };
  window.skillNote = function (v) { const S = ensureSkills(), M = S.months[monthKey(new Date())]; if (!M) return; M.notes = M.notes || {}; if (v.trim()) M.notes[today()] = v; else delete M.notes[today()]; persist(); };
  window.skillRate = function (n) { const S = ensureSkills(), M = S.months[monthKey(new Date())]; if (!M) return; M.rating = M.rating === n ? 0 : n; persist(); render(); };
  window.skillReflect = function (v) { const S = ensureSkills(), M = S.months[monthKey(new Date())]; if (!M) return; M.reflection = v; persist(); };
  window.skillWish = function () { const S = ensureSkills(), v = $('wishIn').value.trim(); if (!v) return; S.wishlist.push(v); $('wishIn').value = ''; persist(); render(); };
  window.skillUnwish = function (i) { const S = ensureSkills(); S.wishlist.splice(i, 1); persist(); render(); };

  function starsSVG(n, seed, clickable) {
    return [1, 2, 3, 4, 5].map(i => {
      const svg = Sticker.doodle('star5', seed + i, 26, i <= n ? 'var(--red)' : '#b8b7bb', i <= n ? 3.6 : 2.4);
      return clickable ? `<button class="star" aria-label="${i} of 5" aria-pressed="${i <= n}" onclick="skillRate(${i})">${svg}</button>` : `<span class="star">${svg}</span>`;
    }).join('');
  }
  function renderSkills() {
    const host = $('skillHost'); if (!host) return;
    const S = ensureSkills(), now = new Date(), mk = monthKey(now), M = S.months[mk], k = today();
    let html = '';
    if (!M) {
      html += `<p class="page-intro inked" data-hand>15–30 minutes a day, every day, for one month. See how good I can get.</p>
        <div class="skill-pick"><label for="skillName" class="pencil" data-hand>this month I'm learning —</label>
        <input id="skillName" placeholder="e.g. Rubik's cube" onkeydown="if(event.key==='Enter')skillStart()"><button class="action" onclick="skillStart()">start it</button></div>
        ${S.wishlist.length ? `<div class="pencil tiny" style="margin-top:8px">or pick from my list:</div><div class="chips">${S.wishlist.map(w => `<button class="chip" onclick="skillStart(${JSON.stringify(w).replace(/"/g, '&quot;')})">${esc(w)}</button>`).join('')}</div>` : ''}`;
    } else {
      const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), todayN = now.getDate();
      const mins = M.minutes || {}, logged = Object.keys(mins).length, total = Object.values(mins).reduce((a, b) => a + b, 0);
      const full = Object.values(mins).filter(v => v >= 15).length, tm = mins[k] || 0;
      html += `<div class="skill-head"><span class="skill-sym">${Sticker.doodle(symbolFor(M.name), 'h' + M.name, 64, 'var(--ink)', 3.2)}</span>
          <div><div class="pencil tiny" data-hand>${MONTHS[now.getMonth()]}'s skill</div><button class="skill-name marker" onclick="skillRename()" data-hand="1.3">${esc(M.name)}</button>
          <div class="skill-edit"><button class="link" onclick="skillRename()">rename</button> · <button class="link" onclick="skillClear()">clear this month's skill</button></div></div></div>
        <div class="skill-stats inked"><span data-hand>${full} of ${todayN} days</span> · <span data-hand>${total} minutes so far</span></div>
        <div class="skill-grid" role="img" aria-label="${full} of ${days} days practiced this month">${Array.from({ length: days }, (_, i) => {
          const dk = `${mk}-${String(i + 1).padStart(2, '0')}`, v = mins[dk] || 0;
          return `<span class="sg ${i + 1 === todayN ? 'is-today' : ''} ${i + 1 > todayN ? 'future' : ''}">${Sketch.box('sg' + dk, 22, i + 1 > todayN ? '#b8b7bb' : 'var(--ink)')}${v >= 15 ? Sketch.scribble('sc' + dk, 18) : v > 0 ? '<span class="sg-dot"></span>' : ''}<span class="sg-n">${i + 1}</span></span>`;
        }).join('')}</div>
        <h2 class="hd inked"><span data-hand>today —</span></h2>
        <div class="skill-today">${[15, 20, 30].map(m => `<button class="chip ${tm === m ? 'selected' : ''}" onclick="skillLog(${tm === m ? 0 : m})">${m} min</button>`).join('')}<button class="chip ${tm && ![15, 20, 30].includes(tm) ? 'selected' : ''}" onclick="skillLog('custom')">${tm && ![15, 20, 30].includes(tm) ? tm + ' min' : 'other'}</button>
          ${tm ? `<span class="red pencil-red" data-hand>+${skillPts(tm)} pts</span>` : ''}</div>
        <input class="skill-note" id="skillNote" placeholder="one line: what clicked today?" value="${esc((M.notes || {})[k] || '')}" onchange="skillNote(this.value)">
        <h2 class="hd inked"><span data-hand>day 1 vs. day ${days}</span></h2>
        <div class="before-after"><div><div class="pencil tiny" data-hand>day 1</div><div class="tape-in" data-slot="skill-${mk}-a"></div></div><div><div class="pencil tiny" data-hand>day ${days}</div><div class="tape-in" data-slot="skill-${mk}-b"></div></div></div>
        <h2 class="hd inked"><span data-hand>how good did I get?</span></h2>
        <div class="stars">${starsSVG(M.rating || 0, mk, true)}</div>
        <textarea class="skill-reflect" placeholder="by the end of the month I could…" onchange="skillReflect(this.value)">${esc(M.reflection || '')}</textarea>`;
    }
    // the year shelf
    const yr = now.getFullYear();
    html += `<h2 class="hd inked"><span data-hand>skills collected — ${yr}</span></h2><div class="shelf">${MONTHS.map((mn, i) => {
      const key = `${yr}-${String(i + 1).padStart(2, '0')}`, X = S.months[key];
      return `<div class="badge ${X ? 'got' : ''}">${X ? Sticker.doodle(symbolFor(X.name), 'b' + key, 34, 'var(--ink)', 3) : ''}<span class="b-m">${mn.slice(0, 3)}</span>${X ? `<span class="b-n">${esc(X.name)}</span>${X.rating ? `<span class="b-s">${'★'.repeat(X.rating)}</span>` : ''}` : ''}</div>`;
    }).join('')}</div>`;
    html += `<h2 class="hd inked"><span data-hand>skills I want to learn</span></h2>
      <ul class="wish">${S.wishlist.map((w, i) => `<li><span data-hand>${esc(w)}</span> <button class="x" aria-label="Remove ${esc(w)}" onclick="skillUnwish(${i})">×</button></li>`).join('')}</ul>
      <div class="row"><input id="wishIn" class="wish-in" placeholder="add one…" onkeydown="if(event.key==='Enter')skillWish()"><button class="outline" onclick="skillWish()">add</button></div>`;
    host.innerHTML = html;
    const ws = $('skillDeco'); if (ws && !ws.children.length) { ws.innerHTML = ['cube', 'crane', 'ball', 'knot', 'notes'].map((n, i) => `<span class="sk-deco d${i} swap-art sym" data-slot="sym-skill-${n}" data-ekey="skills:sk-deco${i ? ':' + (i + 1) : ''}">${Sticker.doodle(n, 'deco' + i, 46, ['#8f1d16', 'var(--ink)', '#c9621f', '#5b6f80', '#22408f'][i], 3.2)}</span>`).join(''); paintNew(ws); }
  }

  /* ================= TODAY: show both ================= */
  function renderTodayExtras() {
    const box = $('todayExtras'); if (!box) return;
    const T = ensureTraining(), now = new Date(), day = T.plan.weeks[weekIndex(T, now)][now.getDay()], k = today(), L = T.log[k] || { done: [] };
    const S = ensureSkills(), M = S.months[monthKey(now)], tm = M && (M.minutes || {})[k];
    let html = '';
    if (!state.habits.find(h => h.id === T.habitId)) html += `<button class="extra" onclick="showPage('training')">${Sticker.silhouette(isRest(day) ? 'runner' : 'lifter', 22)}<span data-hand>training: ${isRest(day) ? 'rest day' : esc(day.title)} →</span></button>`;
    if (M) html += `<button class="extra" onclick="showPage('skills')">${Sticker.doodle(symbolFor(M.name), 'tx' + M.name, 26, 'var(--ink)', 3)}<span data-hand>skill: ${esc(M.name)} — ${tm ? tm + ' min logged ✓' : '15–30 min today →'}</span></button>`;
    else html += `<button class="extra" onclick="showPage('skills')">${Sticker.doodle('star5', 'tx', 22, 'var(--graphite)', 2.6)}<span class="pencil" data-hand>pick this month's skill →</span></button>`;
    box.innerHTML = html;
  }

  const base = window.render;
  window.render = function () { base(); renderTraining(); renderSkills(); renderTodayExtras(); Hand.scan(document); };
  ensureTraining(); ensureSkills();
  window.render();
})();

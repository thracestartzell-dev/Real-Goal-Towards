/* GOAL TOWARDS V9 — Home + Today, written into the notebook.
   Uses the same saved data as V1–V8 (localStorage key "fieldnotes_v1").
   One new, optional field: state.direction[date] = 'closer' | 'between' | 'further'. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const safeSave = () => { try { save(); } catch (e) { alert('This device\'s storage is full. Export a backup from the back pages.'); } };
  const ensure = () => { if (!state.tapes || typeof state.tapes !== 'object') state.tapes = {}; if (!state.direction || typeof state.direction !== 'object') state.direction = {}; if (!state.reflections) state.reflections = {}; };
  ensure();
  const DAILY = [
    { text: 'Today I consider myself the luckiest man on the face of the earth.', author: 'Lou Gehrig', source: 'Farewell speech, Yankee Stadium, 1939' },
    { text: 'People will never forget how you made them feel.', author: 'Maya Angelou (popular attribution)', source: 'Widely attributed; earliest version credited to Carl W. Buehner' },
    { text: 'Waste no more time arguing what a good man should be. Be one.', author: 'Marcus Aurelius', source: 'Meditations, Book 10' },
    { text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', author: 'Will Durant', source: 'The Story of Philosophy (1926), summarizing Aristotle' },
    { text: 'Make each day your masterpiece.', author: 'John Wooden', source: 'From the creed his father gave him' },
    { text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt', source: 'Autobiography (1913), quoting Squire Bill Widener' },
    { text: 'The journey of a thousand miles begins with a single step.', author: 'Lao Tzu', source: 'Tao Te Ching, ch. 64' },
    { text: 'No man is free who is not master of himself.', author: 'Epictetus', source: 'Fragments' },
    { text: 'To give anything less than your best is to sacrifice the gift.', author: 'Steve Prefontaine (popular attribution)', source: 'Widely attributed' },
    { text: 'Well done is better than well said.', author: 'Benjamin Franklin', source: 'Poor Richard’s Almanack (1737)' }
  ];
  if ((state.quotesSeed || 0) < 2) {
    const have = new Set(state.quotes.map(q => q.text));
    DAILY.forEach(q => { if (!have.has(q.text)) state.quotes.push(q); });
    state.quotesSeed = 2; safeSave();
  }

  /* ---------- marks that are drawn once ---------- */
  function staticMarks() {
    const ul = (id, seed, passes, color, w) => { const el = $(id); if (el) el.innerHTML = Sketch.underline(seed, passes, color, w); };
    ul('brandUl', 'brand', 1, 'var(--red)', 2.8);
    ul('ulCloser', 'closer', 2, 'var(--blue)', 2);
    ul('ulGoals', 'goals', 1, 'var(--ink)', 1.8);
    ul('ulWeek', 'week', 1, 'var(--ink)', 1.8);
    ul('ulContents', 'contents', 2, 'var(--ink)', 1.7);
    ul('ulToday', 'todaywill', 1, 'var(--ink)', 1.8);
    ul('ulEffort', 'effort', 1, 'var(--ink)', 1.8);
    ul('ulDate', 'date', 1, 'var(--red)', 2.2);
    document.querySelectorAll('.nav button').forEach((b, i) => {
      if (b.querySelector('.nav-loop')) return;
      const s = document.createElement('span'); s.className = 'nav-loop';
      s.innerHTML = Sketch.loop('nav' + i, 96, 44, 'var(--red)', 2.1);
      b.appendChild(s);
    });
    const fillOnce = (id, html) => { const el = $(id); if (el && !el.children.length) el.innerHTML = html; };
    fillOnce('cvTag', Sticker.tag('GT', '#e9e2d0', 'cover'));
    fillOnce('cvTitle', Sticker.tag('GOAL', '#ece5d3', 't1') + Sticker.tag('TOWARDS', '#ece5d3', 't2'));
    fillOnce('cvCrown', Sticker.doodle('crown', 'cover', 120, '#ece5d3', 5));
    fillOnce('cvHeart', Sticker.heart());
    fillOnce('cvDuel', Sticker.duel());
    fillOnce('hdrHeart', Sticker.heart());
    fillOnce('dancers', Sticker.dancers());
    fillOnce('psycheSlot', Sticker.psyche());
    fillOnce('psycheMini', Sticker.psyche());
    fillOnce('boltSlot', Sticker.bolt());
    fillOnce('todayTag', Sticker.tag('TODAY.', '#7d1a15', 'today'));
    fillOnce('dowCrown', Sticker.doodle('crown', 'dow', 46, 'var(--ink)', 3.6));
    const ELC = { earth: '#4d5a2a', fire: '#8f1d16', air: '#5b6f80', water: '#22408f' };
    document.querySelectorAll('.elem[data-doodle-el]').forEach((el, i) => { if (!el.children.length) el.innerHTML = Sticker.doodle(el.dataset.doodleEl, 'el' + i, 40, ELC[el.dataset.doodleEl], 3.4); });
    document.querySelectorAll('.scape-slot[data-scape]').forEach(el => { if (!el.children.length) el.innerHTML = Ill.scape(el.dataset.scape); });
    fillOnce('eyeArrow', Sketch.arrow('eyear', 110, 54, 'var(--ink)', -1, 1.7));
    document.querySelectorAll('.ill-slot[data-ill]').forEach(el => { if (!el.children.length) el.innerHTML = Ill.draw(el.dataset.ill, 'p'); });
    document.querySelectorAll('.xslot').forEach((el, i) => { if (!el.children.length) el.innerHTML = Sketch.strike('x' + i, i % 2 ? 'var(--red)' : 'currentColor'); });
    document.querySelectorAll('.mdoodle[data-doodle]').forEach((el, i) => {
      if (!el.children.length) el.innerHTML = Sticker.doodle(el.dataset.doodle, i, 40, 'currentColor', 3.4);
    });
    const cd = $('coverDoodles');
    if (cd && !cd.children.length) {
      cd.innerHTML =
        `<span style="position:absolute;right:16%;top:22%;transform:scale(1.6)">${Sketch.star('c1', 30, '#f3e7cf')}</span>` +
                `<span style="position:absolute;left:26%;bottom:26%;transform:rotate(-14deg) scale(1.5)">${Sketch.arrow('c3', 70, 34, '#f3e7cf', 1, 2.4)}</span>`;
    }
  }

  /* ---------- helpers ---------- */
  function daysText(days) {
    const s = [...days].sort();
    if (s.length === 7) return 'every day';
    if (s.join() === '1,2,3,4,5') return 'weekdays';
    if (s.join() === '0,6') return 'weekends';
    return s.map(d => D[d].toLowerCase()).join(' ');
  }
  function streak() {
    const d = new Date(); d.setHours(12, 0, 0, 0);
    if (!Object.keys(logsFor(dateKey(d))).length) d.setDate(d.getDate() - 1);
    let n = 0;
    while (n < 3650 && Object.keys(logsFor(dateKey(d))).length) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  const loopFor = (seed, chars, size, color, weight) =>
    Sketch.loop(seed, 30 + chars * size, size * 2.1, color, weight);

  /* ================= HOME ================= */
  function paintHome() {
    const now = new Date(), p = total(), lv = level(), into = p % 100;
    $('todayDate').textContent = now.toLocaleDateString('en-US', { weekday: 'short' }) + '. ' + now.getDate() + ' ' +
      now.toLocaleDateString('en-US', { month: 'short' }) + '. ' + now.getFullYear();

    $('homeLevel').textContent = String(lv);
    const digits = String(lv).length;
    const slot = $('levelLoop');
    const lw = 44 + digits * 24, lh = 66;
    slot.style.cssText = `left:${-8}px;top:50%;margin-top:${-lh / 2}px`;
    slot.innerHTML = Sketch.loop('lvl' + lv, lw, lh, 'var(--red)', 2.6);

    $('homePoints').textContent = String(p);
    $('homeBar').innerHTML = Sketch.hatchBar('home' + lv, into / 100);
    $('homeNext').textContent = (100 - into) + ' more to level ' + (lv + 1) + ' →';

    // what I'm working on
    const goals = $('homeGoals');
    goals.innerHTML = state.habits.length ? state.habits.map(h =>
      `<li><span class="dash">${Sketch.arrow('g' + h.id, 22, 14, 'var(--ink)', 1, 1.5)}</span>` +
      `<span class="nm" data-hand>${esc(h.name)}</span><span class="days pencil" data-hand>${esc(daysText(h.days))}</span></li>`
    ).join('') : `<li><span class="nm pencil" data-hand>nothing written down yet.</span></li>`;

    // this week, honestly
    const w = weekly(), st = streak();
    const rated = w.byHabit.filter(x => x.expected);
    const best = [...rated].sort((a, b) => b.done / b.expected - a.done / a.expected)[0];
    const weak = [...rated].sort((a, b) => a.done / a.expected - b.done / b.expected)[0];
    let lines = [];
    if (!w.scheduledCount) lines.push(`<div class="hl"><span data-hand>a fresh week. nothing to judge yet.</span></div>`);
    else {
      lines.push(`<div class="hl"><span data-hand>${w.completed} of ${w.scheduledCount} done — ${w.rate}%</span></div>`);
      lines.push(`<div class="hl"><span data-hand>${w.points} effort pts in 7 days</span></div>`);
      if (best && best.done) lines.push(`<div class="hl"><span data-hand>best: ${esc(best.name)} (${best.done}/${best.expected})</span></div>`);
      if (weak && weak.done < weak.expected && weak !== best)
        lines.push(`<div class="hl need"><span class="arrow-slot">${Sketch.arrow('wk', 34, 18, 'var(--red)', 1, 1.8)}</span><span data-hand>needs love: ${esc(weak.name)} (${weak.done}/${weak.expected})</span></div>`);
    }
    $('homeWeek').innerHTML = lines.join('');
    $('ticketNum').textContent = String(st);
    $('ticketTxt').textContent = st === 1 ? 'day in a row' : 'days in a row';
    $('ticketNo').textContent = 'no. ' + String(Object.keys(state.logs).filter(k => Object.keys(state.logs[k]).length).length).padStart(4, '0');

    // contents
    const toc = [['today', 'today', '2'], ['tracker', 'the tracker', '3'], ['training', 'training', '4'], ['skills', 'skill of the month', '5'], ['progress', 'progress', '6'], ['journal', 'journal', '7'],
      ['inspiration', 'quote bank', '8'], ['coach', 'weekly review', '9'], ['settings', 'back pages', '—']];
    const tocEl = $('toc');
    if (!tocEl.children.length) {
      tocEl.innerHTML = toc.map(([id, name, pg]) =>
        `<li><button onclick="showPage('${id}')"><span class="nm" data-hand>${name}</span><span class="lead pencil" data-hand="0.7">${'. '.repeat(40)}</span><span class="pg pencil" data-hand>${pg}</span></button></li>`).join('');
    }
  }

  /* ================= TODAY ================= */
  function sessionLabel(h) {
    try { const s = window.trainingToday && window.trainingToday(); if (s && state.training && h.id === state.training.habitId) return s.rest ? 'Rest day — walk + stretch' : s.title; } catch (e) {}
    return h.name;
  }
  window.renderToday = function () {
    ensure();
    const t = today(), now = new Date();
    const s0 = (() => { try { return window.trainingToday && window.trainingToday(); } catch (e) { return null; } })();
    const linked = state.training && state.training.habitId;
    const habits = state.habits.filter(h => scheduled(h, t) || (h.id === linked && s0 && !s0.rest)), done = logsFor(t);
    const doneCount = habits.filter(h => done[h.id]).length;

    $('tDow').textContent = now.toLocaleDateString('en-US', { weekday: 'long' });
    $('tDate').textContent = now.getDate() + ' ' + now.toLocaleDateString('en-US', { month: 'long' }) + ' ' + now.getFullYear();
    $('dayCompletion').textContent = habits.length ? doneCount + ' of ' + habits.length + ' done' : '';
    $('dayTitle').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    $('taskList').innerHTML = habits.length ? habits.map(h => {
      const d = done[h.id];
      return `<div class="task ${d ? 'done' : ''}">` +
        `<button class="check" aria-pressed="${!!d}" aria-label="${d ? 'Untick' : 'Tick off'} ${esc(h.name)}" onclick="toggleHabit('${h.id}')">${Sketch.box(h.id, 30)}${d ? Sketch.tick(h.id + t, 30) : ''}</button>` +
        `<span class="label" onclick="toggleHabit('${h.id}')"><span class="lt" data-hand>${esc(sessionLabel(h))}</span>${sessionLabel(h) !== h.name ? `<span class="lt-sub pencil" data-hand>${esc(h.name)}</span>` : ''}${d ? Sketch.strike(h.id + t) : ''}</span>` +
        `<span class="points ${d ? 'earned' : 'base'}" data-hand>${d ? '+' + d : '(' + pts[h.effort] + ')'}</span></div>`;
    }).join('') : `<p class="empty-note pencil" data-hand>nothing scheduled today — write one in ↓</p>`;

    // sticky note: the hardest thing still undone
    const todo = habits.filter(h => !done[h.id]).sort((a, b) => b.effort - a.effort)[0];
    $('stickyBody').innerHTML = todo
      ? `<div data-hand>${esc(todo.name)}</div><div class="st-p" data-hand>worth ${pts[todo.effort]} pts. go.</div>`
      : habits.length ? `<div data-hand>all done.</div><div class="st-p" data-hand>proud of you. rest.</div>`
      : `<div data-hand>write a habit in.</div>`;

    // effort summary
    const earned = Object.values(done).reduce((a, v) => a + (Number(v) || 0), 0);
    const possible = habits.reduce((a, h) => a + pts[h.effort], 0);
    const p = total(), lv = level();
    const numStr = String(earned);
    $('effortSummary').innerHTML =
      `<div class="ln"><span class="lbl" data-hand>done:</span>${doneCount ? Sketch.tally('t' + t, doneCount) : ''}<span class="of" data-hand>${doneCount ? doneCount + ' of ' + habits.length : 'nothing yet — still time.'}</span></div>` +
      `<div class="ln"><span class="lbl" data-hand>points:</span><span class="num"><span data-hand>${numStr}</span>` +
      (earned ? `<span class="slot" style="left:-8px;top:50%;margin-top:-26px">${loopFor('e' + t + earned, numStr.length, 17, 'var(--red)', 2.4)}</span>` : '') +
      `</span><span class="of" data-hand>of ${possible} possible</span></div>` +
      `<div class="ln pencil" style="font-size:.78em;line-height:1.3"><span data-hand>→ level ${lv} · ${100 - (p % 100)} more to level ${lv + 1}</span></div>`;

    // closer / further
    const dir = state.direction[t] || '';
    const opts = [['closer', 'closer'], ['between', 'somewhere between'], ['further', 'further']];
    $('compass').innerHTML = opts.map(([k, label], i) =>
      (i ? '<span class="sep" aria-hidden="true">/</span>' : '') +
      `<button class="opt" aria-pressed="${dir === k}" onclick="setDirection('${k}')"><span data-hand>${label}</span>` +
      `<span class="slot">${Sketch.loop('dir' + k + t, label.length * 11 + 22, 46, 'var(--red)', 2.2)}</span></button>`
    ).join('');

    // reflection
    const area = $('dailyReflection');
    if (document.activeElement !== area) area.value = state.reflections[t] || '';
    paintReflection();
    Hand.scan($('today'));
  };

  window.setDirection = function (k) {
    ensure();
    const t = today();
    if (state.direction[t] === k) delete state.direction[t]; else state.direction[t] = k;
    safeSave();
    renderToday();
  };

  /* V8 bug fix: saveReflection used an undefined variable, so reflections were never kept. */
  window.saveReflection = function () {
    ensure();
    const t = today(), v = $('dailyReflection').value;
    if (v) state.reflections[t] = v; else delete state.reflections[t];
    safeSave();
    grow();
  };

  function grow() {
    const a = $('dailyReflection');
    a.style.height = 'auto';
    a.style.height = Math.max(a.scrollHeight, 170) + 'px';
  }
  function paintReflection() {
    const a = $('dailyReflection'), ink = $('reflInk'), wrap = $('reflWrap');
    grow();
    const focused = document.activeElement === a;
    if (!focused && a.value.trim()) {
      ink.textContent = a.value;
      Hand.write(ink, 1);
      wrap.classList.add('inked-on');
    } else wrap.classList.remove('inked-on');
  }
  $('dailyReflection').addEventListener('focus', () => $('reflWrap').classList.remove('inked-on'));
  $('dailyReflection').addEventListener('blur', paintReflection);

  /* ---------- tracker: pen scribbles instead of CSS stripes ---------- */
  const baseTracker = window.renderTracker;
  window.renderTracker = function () {
    baseTracker();
    document.querySelectorAll('.habitgrid td.mark').forEach((td, i) => {
      td.innerHTML = Sketch.scribble('m' + i + (td.getAttribute('onclick') || ''), 22, i % 7 === 3 ? 'var(--blue)' : 'var(--ink)');
    });
    const mn = $('monthName'); if (mn) { mn.setAttribute('data-hand', '1'); Hand.write(mn); }
  };

  /* ---------- pen picker (back pages) ---------- */
  function syncPen() {
    const cur = document.documentElement.dataset.pen || 'felt';
    document.querySelectorAll('#penPicker button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pen === cur)));
  }
  document.querySelectorAll('#penPicker button').forEach(b => b.addEventListener('click', () => {
    const p = b.dataset.pen;
    if (p === 'felt') { delete document.documentElement.dataset.pen; try { localStorage.removeItem('gt_pen'); } catch (e) {} }
    else { document.documentElement.dataset.pen = p; try { localStorage.setItem('gt_pen', p); } catch (e) {} }
    syncPen(); paintReflection();
  }));

  /* ---------- tie it together ---------- */
  const baseRender = window.render;
  window.render = function () {
    ensure();
    baseRender();
    paintHome();
    const q = quoteOfDay();
    $('todayQuote').textContent = q.text;
    $('todayAuthor').textContent = '— ' + q.author;
    Hand.scan(document);
  };

  (function moveTicket() { const t = $('ticket'), s = $('ticketSlot'); if (t && s && t.parentNode !== s) s.appendChild(t); })();
  /* ---------- quotes ---------- */
  const baseQuote = window.quoteOfDay;
  window.quoteOfDay = function () {
    const pin = state.quotePin;
    if (pin && pin.date === today() && pin.text) return pin;
    return baseQuote();
  };
  window.openQuoteAdd = function () { $('newQuote').value = ''; $('newAuthor').value = ''; $('newQuoteToday').checked = false; $('quoteModal').classList.remove('hidden'); setTimeout(() => $('newQuote').focus(), 50); };
  window.closeQuoteAdd = function () { $('quoteModal').classList.add('hidden'); };
  window.saveQuoteAdd = function () {
    const text = $('newQuote').value.trim(); if (!text) { $('newQuote').focus(); return; }
    const q = { text, author: $('newAuthor').value.trim() || 'note to self' };
    state.quotes.push(q);
    if ($('newQuoteToday').checked) state.quotePin = Object.assign({ date: today() }, q);
    safeSave(); closeQuoteAdd(); render();
  };
  window.useQuoteToday = function (i) { const q = state.quotes[i]; if (!q) return; state.quotePin = Object.assign({ date: today() }, q); safeSave(); render(); };
  window.renderQuotes = function () {
    const cur = quoteOfDay();
    $('quotesList').innerHTML = state.quotes.map((q, i) => ({ q, i })).reverse().map(({ q, i }) =>
      `<div class="qcard ${q.text === cur.text ? 'is-today' : ''}"><p class="qc-t" data-hand>“${esc(q.text)}”</p><p class="qc-a pencil" data-hand>— ${esc(q.author)}</p>
        <div class="qc-actions">${q.text === cur.text ? '<span class="red tiny">today\'s quote</span>' : `<button class="link" onclick="useQuoteToday(${i})">use today</button>`} · <button class="link" onclick="if(confirm('Remove this quote?'))deleteQuote(${i})">remove</button></div></div>`).join('');
    const c = $('quoteCount'); if (c) c.textContent = state.quotes.length + ' quotes';
  };
  /* a new day while the app is still open (phones keep apps running): refresh the date and quote */
  let lastDay = today();
  const dayCheck = () => { if (today() !== lastDay) { lastDay = today(); render(); } };
  setInterval(dayCheck, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) dayCheck(); });
  window.addEventListener('pageshow', dayCheck);

  staticMarks();
  syncPen();
  window.render();
  // re-measure once the handwriting font has arrived
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => paintReflection());
})();

/* GOAL TOWARDS — the Progress page, laid out as a notebook spread. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  window.renderProgress = function () {
    const logs = state.logs || {};
    const habitsDone = Object.values(logs).reduce((a, v) => a + Object.keys(v).length, 0);
    const days = Object.values(logs).filter(x => Object.keys(x).length).length;
    const lv = level(), p = total();
    $('metrics').innerHTML = [[lv, 'level'], [p, 'effort points'], [habitsDone, 'habits done'], [days, 'days showed up']]
      .map(([n, l]) => `<div class="metric"><strong data-hand="1.2">${n}</strong><span class="pencil" data-hand>${l}</span></div>`).join('');

    // last 8 weeks of effort, hatched bars
    const weeks = [];
    for (let w = 7; w >= 0; w--) {
      let sum = 0;
      for (let d = 0; d < 7; d++) { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - w * 7 - d); const l = logs[dateKey(x)]; if (l) sum += Object.values(l).reduce((a, v) => a + (Number(v) || 0), 0); }
      weeks.push(sum);
    }
    const max = Math.max(50, ...weeks);
    $('pgChart').innerHTML = `<div class="bars">${weeks.map((v, i) => `<div class="bar"><span class="bv pencil">${v || ''}</span><div class="bh" style="height:${Math.round(v / max * 100)}%">${v ? Sketch.hatchBar('wk' + i + v, 1, 'var(--ink)', i === 7 ? 'var(--red)' : 'var(--ink)') : ''}</div><span class="bl pencil">${i === 7 ? 'this wk' : (7 - i) + 'w'}</span></div>`).join('')}</div>`;

    // levels as stamps: earned ones inked, the next one dashed
    let s = '';
    for (let n = 1; n <= lv + 1; n++) {
      const got = n <= lv;
      s += `<span class="stamp-lv ${got ? 'got' : 'next'}" title="${got ? 'Level ' + n + ' — ' + (n - 1) * 100 + ' pts' : 'next: ' + (100 - p % 100) + ' pts to go'}">${got ? `<span class="slot">${Sketch.loop('lv' + n, 44, 40, n === lv ? 'var(--red)' : 'var(--ink)', 1.8)}</span>` : ''}<b data-hand>${n}</b></span>`;
    }
    $('milestones').innerHTML = `<div class="stamps">${s}</div><p class="pencil lv-note" data-hand>${100 - p % 100} points to level ${lv + 1}.</p>`;
  };
})();

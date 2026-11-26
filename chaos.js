// Training → Chaos: losowe cele (single / double / treble / checkout), liczenie zużytych lotek.
const CH_TYPES = { S: 'Singles', D: 'Doubles', T: 'Trebles', C: 'Checkouts' };
let CHS = { types: ['S', 'D', 'T', 'C'], all: true, n: 20, rounds: 3 }; // wybór przed startem
let CH = null; // trwająca sesja

function chaosSetup() {
  needProfile(() => {
    const t = k => `<button class="tile ${!CHS.all && CHS.types.includes(k) ? 'on' : ''}" onclick="chToggle('${k}')">${CH_TYPES[k]}</button>`;
    const opt = (key, vals) => vals.map(v => `<button class="chip-btn ${CHS[key] === v ? 'on' : ''}" onclick="CHS.${key}=${v};chaosSetup()">${v || '∞'}</button>`).join('');
    show(topbar('Chaos', 'trainingMenu()') + `<h2>Chaos</h2><p class="mut center">Pick what to train (one or more)</p>
    <div class="tiles c1"><button class="tile ${CHS.all ? 'on' : ''}" onclick="chToggle('all')">All</button></div>
    <div class="tiles">${t('S')}${t('D')}${t('T')}${t('C')}</div>
    <h3>Targets</h3><div class="chips2">${opt('n', [10, 20, 30, 50, 0])}</div>
    <h3>Rounds per target</h3><p class="mut" style="margin-top:-4px">After that many missed rounds you get the next target.</p><div class="chips2">${opt('rounds', [1, 2, 3, 5, 0])}</div>
    <button class="btn g" onclick="chaosStart()">Start ▶</button>`);
  });
}
function chToggle(k) {
  if (k === 'all') { CHS.all = true; CHS.types = ['S', 'D', 'T', 'C']; }
  else {
    if (CHS.all) { CHS.all = false; CHS.types = []; }
    CHS.types = CHS.types.includes(k) ? CHS.types.filter(x => x !== k) : [...CHS.types, k];
    if (!CHS.types.length) { CHS.all = true; CHS.types = ['S', 'D', 'T', 'C']; }
  }
  chaosSetup();
}
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function chTarget(types) {
  const type = types[rnd(0, types.length - 1)];
  if (type === 'C') { let r; do r = rnd(2, 170); while (!canFinish(r)); return { type, label: String(r), name: 'Checkout', val: r }; }
  if (type === 'T') { const n = rnd(1, 20); return { type, label: 'T' + n, name: 'Treble ' + n }; }
  const n = rnd(1, 21);
  if (type === 'D') return n === 21 ? { type, label: 'BULL', name: 'Double bull (50)' } : { type, label: 'D' + n, name: 'Double ' + n };
  return n === 21 ? { type, label: '25', name: 'Single bull' } : { type, label: 'S' + n, name: 'Single ' + n };
}
function chaosStart() {
  const p = Store.defaultProfile();
  CH = { id: Store.uid(), pid: p.id, name: p.name, types: CHS.types.slice(), n: CHS.n, rounds: CHS.rounds, date: Date.now(), targets: [], log: [] };
  wakeOn(); chaosRender();
}
// stan sesji odtwarzany z logu (cofanie = usunięcie ostatniego wpisu)
function chState() {
  let idx = 0, round = 1; const res = [];
  const tgt = i => { while (CH.targets.length <= i) CH.targets.push(chTarget(CH.types)); return CH.targets[i]; };
  CH.log.forEach(e => {
    const t = tgt(idx);
    if (e.hit) { res.push({ type: t.type, label: t.label, hit: true, darts: (round - 1) * 3 + e.darts }); idx++; round = 1; }
    else if (CH.rounds && round >= CH.rounds) { res.push({ type: t.type, label: t.label, hit: false, darts: round * 3 }); idx++; round = 1; }
    else round++;
  });
  return { idx, round, res, target: tgt(idx), done: CH.n > 0 && idx >= CH.n };
}
function chaosRender() {
  const st = chState(); if (st.done) return chaosFinish();
  const t = st.target, hits = st.res.filter(x => x.hit).length;
  const darts = st.res.reduce((a, x) => a + x.darts, 0) + (st.round - 1) * 3;
  const hint = t.type === 'C' && Store.settings().hints ? coHint(t.val) : null;
  pendingBack = 'chaosEnd()';
  show(`<div class="top"><button class="btn back" onclick="chaosEnd()">‹ End</button><div class="ttl">Chaos</div><div class="sp"></div></div>
  <p class="center mut">Target ${st.idx + 1}/${CH.n || '∞'} · Round ${st.round}/${CH.rounds || '∞'}</p>
  <div class="target"><small>${t.name}</small><b>${t.label}</b>${hint ? `<div class="chips">${hint.map(h => `<span class="${chipCls(h)}">${h}</span>`).join('')}</div>` : ''}</div>
  <p class="center">Hits <b>${hits}</b> · Darts <b>${darts}</b></p>
  <div class="big2"><button class="btn r" onclick="chMiss()">MISS</button><button class="btn g" onclick="chHit()">HIT</button></div>
  <button class="btn sm" onclick="chUndo()">Undo</button>`);
}
function chHit() {
  const t = chState().target, min = t.type === 'C' ? minDarts(t.val) : 1; // od najmniejszej możliwej liczby lotek
  _cb = d => { CH.log.push({ hit: true, darts: d }); vib(30); chaosRender(); };
  overlay(`<div class="gs">HIT!</div><h2>How many darts this round?</h2><div class="tiles ${['', 'c1', '', 'c3'][4 - min]}">${[1, 2, 3].filter(i => i >= min).map(i => `<button class="tile" onclick="closeOv();_cb(${i})">${i}</button>`).join('')}</div><button class="btn sm" onclick="closeOv()">Cancel</button>`); }
function chMiss() { CH.log.push({ hit: false }); vib(30); chaosRender(); }
function chUndo() { CH.log.pop(); chaosRender(); }
function chaosEnd() { confirmBox('End this session?', 'End', chaosFinish); }
function chaosFinish() {
  wakeOff();
  const st = chState();
  if (!st.res.length) return trainingMenu();
  const rec = { id: CH.id, kind: 'chaos', mode: 'training', date: CH.date, pid: CH.pid, name: CH.name, types: CH.types, n: CH.n, rounds: CH.rounds, results: st.res };
  Store.addHistory(rec);
  show(`<div class="top"><div class="ttl">Chaos summary</div></div>` + chaosSummaryHTML(rec) +
    `<div class="row"><button class="btn g" onclick="chaosStart()">Again</button><button class="btn" onclick="menu()">Menu</button></div>`);
}
function chaosSummaryHTML(r) {
  const T = {}, all = { n: 0, hits: 0, darts: 0 };
  r.results.forEach(x => { const t = T[x.type] = T[x.type] || { n: 0, hits: 0, darts: 0 }; [t, all].forEach(o => { o.n++; o.hits += x.hit ? 1 : 0; o.darts += x.darts; }); });
  const line = (nm, t) => `<tr><td>${nm}</td><td>${t.n}</td><td>${t.hits}</td><td>${f2(t.hits / t.n * 100)}%</td><td>${t.darts}</td><td>${t.hits ? f2(t.darts / t.hits) : '–'}</td></tr>`;
  return `<div class="gs">CHAOS</div><p class="center">${esc(r.name)} · ${fmtDate(r.date)}</p>
  <div style="overflow-x:auto"><table class="tbl"><tr><th></th><th>Targets</th><th>Hits</th><th>Hit %</th><th>Darts</th><th>Darts/hit</th></tr>
  ${Object.entries(T).map(([k, t]) => line(CH_TYPES[k], t)).join('')}<tr class="sep"><td colspan="6"></td></tr>${line('<b>Total</b>', all)}</table></div>
  <h3>Targets</h3><p class="mut">${r.results.map(x => `${x.label}${x.hit ? ` ✓${x.darts}` : ' ✗'}`).join(' · ')}</p>`;
}

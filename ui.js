// Wspólne narzędzia UI + ekran główny, profile, historia, ustawienia.
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FOOT = '<div class="ft">© 2026 BigFish · Created by Adam Baker</div>';
const f2 = x => (Math.round(x * 100) / 100).toFixed(2);
const pct = (h, a) => a ? `${h}/${a} (${f2(h / a * 100)}%)` : '–';
const MODES = { training: 'Training', multi: 'Multiplayer', tournament: 'Tournament', doubles: 'Doubles' };

// Strzałka/gest „wstecz” w telefonie działa jak przycisk Back na ekranie (curBack = kod akcji Back bieżącego ekranu;
// null = ekran główny → wyjście z aplikacji).
// Każde przejście na NOWY ekran (po dotknięciu) dodaje własny wpis historii – Chrome pomija wpisy dodane bez dotknięcia,
// więc nie wystarcza jeden wpis dokładany po każdym „wstecz” (drugie naciśnięcie z rzędu zamykało aplikację).
let curBack = null, pendingBack = null, navDepth = 0, navKey = null, navFromPop = false, navSkip = 0;
function show(html, full) {
  closeOv(); const a = $('app'); a.className = full ? 'full' : ''; a.innerHTML = html + FOOT; window.scrollTo(0, 0);
  const k = pendingBack || 'menu()'; curBack = k === '#menu' ? null : k; pendingBack = null;
  navSync();
}
function navSync() {
  if (navFromPop) { navKey = curBack; return; }
  if (curBack === null) { if (navDepth > 0) { navSkip++; history.go(-navDepth); navDepth = 0; } } // menu: zwiń historię
  else if (curBack !== navKey) { try { history.pushState({ bf: navDepth + 1 }, ''); navDepth++; } catch (e) { } } // nowy ekran
  navKey = curBack;
}
const topbar = (title, back = 'menu()') => { pendingBack = back; return `<div class="top"><button class="btn back" onclick="${back}">‹ Back</button><div class="ttl">${title}</div><div class="sp"></div></div>`; };
window.addEventListener('popstate', () => {
  if (navSkip) { navSkip--; return; } // to nasze zwijanie historii
  navDepth = Math.max(0, navDepth - 1);
  if (curBack === null) { if (navDepth > 0) { navSkip++; history.go(-navDepth); navDepth = 0; } else history.back(); return; }
  const ov = $('ov');
  navFromPop = true;
  try {
    if (ov) { // okno: „Cancel”, jeśli jest; okna końca lega nie zamykamy
      const c = [...ov.querySelectorAll('button')].find(b => b.textContent.trim() === 'Cancel');
      if (c) c.click(); else if (!ov.dataset.keep) closeOv();
    } else new Function(curBack)();
  } catch (e) { }
  navFromPop = false;
  if (curBack === null) { if (navDepth > 0) { navSkip++; history.go(-navDepth); navDepth = 0; } }
  else if (navDepth === 0 || ov) { try { history.pushState({ bf: navDepth + 1 }, ''); navDepth++; } catch (e) { } } // zapas: zostajemy na ekranie
});

function overlay(html, keep) { closeOv(); const d = document.createElement('div'); d.className = 'ov'; d.id = 'ov'; if (keep) d.dataset.keep = 1; d.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(d); }
function closeOv() { const o = $('ov'); if (o) o.remove(); }
let _ok = null;
function confirmBox(text, okLabel, fn) {
  _ok = fn;
  overlay(`<h2>${text}</h2><div class="row"><button class="btn" onclick="closeOv()">Cancel</button><button class="btn r" onclick="closeOv();_ok()">${okLabel}</button></div>`);
}
function banner(text, cls = '') { const b = document.createElement('div'); b.className = 'ban ' + cls; b.textContent = text; document.body.appendChild(b); setTimeout(() => b.remove(), 1700); }
function vib(p) { if (Store.settings().vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } }

let _wake = null;
async function wakeOn() { if (!Store.settings().wake || !navigator.wakeLock) return; try { _wake = await navigator.wakeLock.request('screen'); } catch (e) { } }
function wakeOff() { if (_wake) { _wake.release().catch(() => { }); _wake = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && _wake) wakeOn(); });

// nazwy graczy
const pname = (pl, short) => pl.bot != null ? `${short ? pl.last : pl.first + ' ' + pl.last} (${pl.bot + 1})` : pl.name;
const nameHTML = (pl, short) => flag(pl.country) + esc(pname(pl, short));
const fmtDate = t => { const d = new Date(t); return d.toLocaleDateString('en-GB') + ' ' + d.toTimeString().slice(0, 5); };
const countryOptions = sel => `<option value="">– no flag –</option>` + Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v}</option>`).join('');

/* ---------- LOGO ---------- */
const LOGO = (() => {
  const R = '#e10600', G = '#00843d', T = '#f5deb3', B = '#151515', K = '#000';
  const P = (a, r) => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r];
  const seg = (r1, r2, a1, a2, f) => { const [a, b] = P(a1, r2), [c, d] = P(a2, r2), [e, g] = P(a2, r1), [h, k] = P(a1, r1); return `<path d="M${a},${b}A${r2},${r2} 0 0 1 ${c},${d}L${e},${g}A${r1},${r1} 0 0 0 ${h},${k}Z" fill="${f}"/>`; };
  let board = `<g transform="translate(100,100)"><circle r="94.6" fill="#000"/>`;
  for (let i = 0; i < 20; i++) { const a1 = -99 + i * 18, a2 = a1 + 18, o = i % 2, r = 86; board += seg(r * .92, r, a1, a2, o ? G : R) + seg(r * .62, r * .92, a1, a2, o ? T : B) + seg(r * .55, r * .62, a1, a2, o ? G : R) + seg(r * .1, r * .55, a1, a2, o ? T : B); }
  board += `<circle r="8.6" fill="${G}"/><circle r="3.9" fill="${R}"/></g><circle cx="100" cy="100" r="95" fill="#000" opacity=".1"/>`;
  const fish = `<g transform="translate(122,118) rotate(72) scale(1.55)"><path d="M-30,0 Q-10,-19 16,-6 L34,-17 L29,0 L34,17 L16,6 Q-10,19 -30,0Z" fill="${G}" stroke="#000" stroke-width="3"/><path d="M-8,-12 L3,-21 L7,-10Z" fill="${R}" stroke="#000" stroke-width="2"/><circle cx="-19" cy="-3" r="3.4" fill="${T}" stroke="#000" stroke-width="1"/><circle cx="-19.5" cy="-3" r="1.6" fill="#000"/></g>`;
  const rp = 'M30,178 Q70,60 172,26';
  const rod = `<path d="${rp}" fill="none" stroke="#000" stroke-width="10" stroke-linecap="round"/><path d="${rp}" fill="none" stroke="${T}" stroke-width="6" stroke-linecap="round"/><circle cx="42" cy="152" r="11" fill="${R}" stroke="#000" stroke-width="3"/><line x1="172" y1="26" x2="128" y2="84" stroke="#000" stroke-width="4"/><line x1="172" y1="26" x2="128" y2="84" stroke="${T}" stroke-width="2"/>`;
  const dart = (x, y, rot) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(1.15)"><path d="M0,0 L16,-2.6 L16,2.6Z" fill="#cfcfcf" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><rect x="15" y="-5.5" width="28" height="11" rx="4" fill="${T}" stroke="${K}" stroke-width="2.5"/>${[22, 29, 36].map(v => `<line x1="${v}" y1="-5" x2="${v}" y2="5" stroke="${K}" stroke-width="2.5"/>`).join('')}<rect x="43" y="-2.8" width="16" height="5.6" fill="#555" stroke="${K}" stroke-width="2"/><path d="M54,0 L72,-16 Q78,-17 80,-12 L70,0Z" fill="${R}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><path d="M54,0 L72,16 Q78,17 80,12 L70,0Z" fill="${G}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><line x1="57" y1="0" x2="78" y2="0" stroke="${K}" stroke-width="2"/></g>`;
  const fan = (x, y, t) => [-18, 0, 18].map(a => dart(x, y, -90 + t + a)).join('');
  return `<svg class="logo" viewBox="0 0 340 160">${fan(56, 140, -14)}${fan(284, 140, 14)}<svg x="95" y="5" width="150" height="150" viewBox="0 0 200 200">${board}${rod}${fish}</svg></svg>`;
})();

/* ---------- MENU ---------- */
function menu() {
  wakeOff();
  const cur = Store.current();
  pendingBack = '#menu'; // ekran główny: wstecz = wyjście z aplikacji
  show(`${LOGO}<div class="brand">Big<span>Fish</span></div>
  ${cur ? `<button class="btn g" onclick="resumeMatch()">▶ Resume</button>` : ''}
  <button class="btn" onclick="trainingMenu()">Training</button>
  <button class="btn" onclick="mpStart()">Multiplayer</button>
  <button class="btn" onclick="tournamentMenu()">Tournament</button>
  <button class="btn" onclick="dbStart()">Doubles</button>
  <button class="btn" onclick="profilesScreen()">Profiles</button>
  <button class="btn" onclick="historyScreen()">History</button>
  <button class="btn" onclick="settingsScreen()">Settings</button>`);
}

/* ---------- STATYSTYKI PROFILU ---------- */
function profileStats(pid, mode) {
  const p = Store.profile(pid); const from = p ? p.resetAt || 0 : 0;
  const recs = Store.history().filter(r => r.kind === 'match' && r.date >= from && (mode === 'all' || r.mode === mode));
  const A = { matches: 0, won: 0, pts: 0, darts: 0, f9pts: 0, f9darts: 0, bestAvg: 0, hi: 0, b: [0, 0, 0, 0, 0, 0], coAttR: 0, coAttD: 0, coHit: 0,
    co: {}, bestLeg: 0, legsWon: 0, legsLost: 0, last10: [0, 0], recent: [] };
  let n = 0;
  recs.forEach(r => r.players.forEach((pl, i) => {
    if (pl.pid !== pid) return;
    if (r.finished) { A.matches++; const side = r.sides.findIndex(s => s.includes(i)); if (side === r.winner) A.won++; }
    A.pts += pl.pts; A.darts += pl.darts; A.f9pts += pl.f9pts; A.f9darts += pl.f9darts;
    if (n < 10) { A.last10[0] += pl.pts; A.last10[1] += pl.darts; } n++;
    if (pl.darts >= 9) A.bestAvg = Math.max(A.bestAvg, avg3(pl.pts, pl.darts));
    A.hi = Math.max(A.hi, pl.hi); pl.b.forEach((x, k) => A.b[k] += x);
    A.coAttR += pl.coAttR; A.coAttD += pl.coAttD; A.coHit += pl.coHit;
    pl.coList.forEach(c => A.co[c] = (A.co[c] || 0) + 1);
    if (pl.bestLeg && (!A.bestLeg || pl.bestLeg < A.bestLeg)) A.bestLeg = pl.bestLeg;
    A.legsWon += pl.legsWon; A.legsLost += pl.legsLost;
    if (A.recent.length < 5) A.recent.push(r);
  }));
  return A;
}

// liczniki „na zawsze” z profilu (niezależne od historii); Reset stats je zeruje (resetAt)
function lifeStats(p, mode) {
  const L = { b: [0, 0, 0, 0, 0, 0], n170: 0, n9: 0 };
  Object.values(p.life || {}).forEach(e => {
    if (e.d < (p.resetAt || 0) || (mode !== 'all' && e.mode !== mode)) return;
    e.b.forEach((x, k) => L.b[k] += x); L.n170 += e.n170; L.n9 += e.n9;
  });
  return L;
}
function chaosStats(pid) {
  const p = Store.profile(pid); const from = p ? p.resetAt || 0 : 0;
  const T = {};
  Store.history().filter(r => r.kind === 'chaos' && r.pid === pid && r.date >= from).forEach(r => r.results.forEach(x => {
    const t = T[x.type] = T[x.type] || { n: 0, hits: 0, darts: 0 }; t.n++; if (x.hit) t.hits++; t.darts += x.darts;
  }));
  return T;
}

/* ---------- PROFILE ---------- */
function profilesScreen() {
  const def = Store.settings().defaultPid;
  const list = Store.profiles();
  show(topbar('Profiles') + `<h3>Add profile</h3>
  <input id="pn" placeholder="Name" maxlength="20"><select id="pc">${countryOptions('')}</select>
  <button class="btn g" onclick="addProfileClick()">Add profile</button>
  <h3>Players</h3><div class="list">${list.length ? list.map(p => `<div class="it" onclick="profileView('${p.id}','all')">
    <div class="grow">${flag(p.country)}<b>${esc(p.name)}</b></div>${p.id === def ? '<span class="tag g">default</span>' : ''}</div>`).join('') : '<p class="mut center">No profiles yet.</p>'}</div>`);
}
function addProfileClick() {
  const name = $('pn').value.trim(); if (!name) return;
  if (Store.profileByName(name)) { banner('Name taken', ''); return; }
  Store.addProfile(name, $('pc').value); profilesScreen();
}

function profileView(pid, mode) {
  Store.ensureLife();
  const p = Store.profile(pid); if (!p) return profilesScreen();
  const isDef = Store.settings().defaultPid === pid;
  const chips = [['all', 'All'], ['training', 'Training'], ['multi', 'Multiplayer'], ['tournament', 'Tournament'], ['doubles', 'Doubles'], ['chaos', 'Chaos']]
    .map(([k, v]) => `<button class="chip-btn ${k === mode ? 'on' : ''}" onclick="profileView('${pid}','${k}')">${v}</button>`).join('');
  let body = '';
  if (mode === 'chaos') {
    const T = chaosStats(pid); const names = { S: 'Singles', D: 'Doubles', T: 'Trebles', C: 'Checkouts' };
    body = Object.keys(T).length ? `<table class="tbl"><tr><th>Type</th><th>Targets</th><th>Hits</th><th>Hit %</th><th>Darts/hit</th></tr>
      ${Object.entries(T).map(([k, t]) => `<tr><td>${names[k]}</td><td>${t.n}</td><td>${t.hits}</td><td>${f2(t.hits / t.n * 100)}%</td><td>${t.hits ? f2(t.darts / t.hits) : '–'}</td></tr>`).join('')}</table>`
      : '<p class="mut center">No Chaos sessions yet.</p>';
  } else {
    const A = profileStats(pid, mode), s = Store.settings(), LF = lifeStats(p, mode);
    const coA = s.coMethod === 'darts' ? A.coAttD : A.coAttR;
    const cos = Object.entries(A.co).map(([v, c]) => [+v, c]).sort((a, b) => b[0] - a[0]);
    body = `<div class="kpi">
      <div><b>${f2(avg3(A.pts, A.darts))}</b><span>Average</span></div>
      <div><b>${f2(avg3(A.last10[0], A.last10[1]))}</b><span>Last 10 matches avg</span></div>
      <div><b>${f2(avg3(A.f9pts, A.f9darts))}</b><span>First 9 avg</span></div>
      <div><b>${A.won}/${A.matches}</b><span>Matches won ${A.matches ? '(' + f2(A.won / A.matches * 100) + '%)' : ''}</span></div>
      <div><b>${A.legsWon}:${A.legsLost}</b><span>Legs won : lost</span></div>
      <div><b style="font-size:17px">${pct(A.coHit, coA)}</b><span>Checkout</span></div></div>
    <h3>Records</h3><table class="tbl">
      <tr><td>Best match average</td><td>${f2(A.bestAvg)}</td></tr>
      <tr><td>Highest checkout</td><td>${cos.length ? cos[0][0] : '–'}</td></tr>
      <tr><td>Best leg</td><td>${A.bestLeg ? A.bestLeg + ' darts' : '–'}</td></tr>
      <tr><td>Highest score</td><td>${A.hi || '–'}</td></tr>
      <tr><td>Tournaments won</td><td>${Store.history().filter(r => r.kind === 'tournament' && r.pid === pid && r.won && r.date >= (p.resetAt || 0)).length}</td></tr></table>
    <h3>Big scores</h3><p class="mut" style="margin-top:-4px">All-time counters: deleting a match from History doesn't lower them.</p>
    <table class="tbl">${BUCKETS.map((b, k) => `<tr><td>${b[2]}</td><td>${LF.b[k]}</td></tr>`).join('')}
      <tr class="sep"><td colspan="2"></td></tr>
      <tr><td>170 checkouts (Big Fish)</td><td>${LF.n170}</td></tr><tr><td>Nine-darters</td><td>${LF.n9}</td></tr></table>
    <h3>Highest checkouts</h3>${cos.length ? `<table class="tbl" id="cot">${cos.map(([v, c], i) => `<tr ${i >= 10 ? 'class="more" style="display:none"' : ''}><td>${v}</td><td>×${c}</td></tr>`).join('')}</table>
      ${cos.length > 10 ? `<button class="btn sm" onclick="document.querySelectorAll('#cot .more').forEach(e=>e.style.display='');this.remove()">Show all</button>` : ''}` : '<p class="mut">No checkouts yet.</p>'}
    <h3>Recent matches</h3><div class="list">${A.recent.map(histItem).join('') || '<p class="mut">No matches yet.</p>'}</div>`;
  }
  show(topbar('Profile', 'profilesScreen()') + `<h2>${flag(p.country)}${esc(p.name)}</h2>
  <div class="row">${isDef ? '<button class="btn sm" disabled>★ Default player</button>' : `<button class="btn sm" onclick="Store.setSetting('defaultPid','${pid}');profileView('${pid}','${mode}')">Set as default</button>`}
  <button class="btn sm" onclick="editProfile('${pid}')">Edit</button></div>
  <div class="chips2">${chips}</div>${body}
  <h3>Manage</h3><div class="row"><button class="btn sm r" onclick="confirmBox('Reset all stats of this player?','Reset',()=>{Store.updateProfile('${pid}',{resetAt:Date.now()});profileView('${pid}','all')})">Reset stats</button>
  <button class="btn sm r" onclick="confirmBox('Delete this profile?','Delete',()=>{Store.deleteProfile('${pid}');profilesScreen()})">Delete profile</button></div>`);
}
function editProfile(pid) {
  const p = Store.profile(pid);
  overlay(`<h2>Edit profile</h2><input id="en" value="${esc(p.name)}" maxlength="20"><select id="ec">${countryOptions(p.country)}</select>
  <div class="row"><button class="btn" onclick="closeOv()">Cancel</button><button class="btn g" onclick="saveEdit('${pid}')">Save</button></div>`);
}
function saveEdit(pid) {
  const name = $('en').value.trim(); if (!name) return;
  const o = Store.profileByName(name); if (o && o.id !== pid) { banner('Name taken'); return; }
  Store.updateProfile(pid, { name, country: $('ec').value }); profileView(pid, 'all');
}

/* ---------- HISTORIA ---------- */
function historyScreen() {
  show(topbar('History') + `<h2>History</h2><div class="tiles c1">
  ${Object.entries(MODES).map(([k, v]) => `<button class="tile" onclick="historyList('${k}')">${v}<small>${entries(Store.history().filter(r => r.mode === k).length)}</small></button>`).join('')}</div>`);
}
function histItem(r) {
  if (r.kind === 'tournament')
    return `<div class="it" onclick="historyDetail('${r.id}')"><div class="grow"><b>${r.won ? '🏆 ' : ''}Tournament · ${r.place}</b><small>${fmtDate(r.date)} · ${esc(r.name)} · ${money(r.prize)}</small></div></div>`;
  if (r.kind === 'chaos') {
    const hits = r.results.filter(x => x.hit).length;
    return `<div class="it" onclick="historyDetail('${r.id}')"><div class="grow"><b>Chaos</b> · ${esc(r.name)}<small>${fmtDate(r.date)} · ${hits}/${r.results.length} hits</small></div></div>`;
  }
  const names = r.sides.map(s => s.map(i => pname(r.players[i], true)).join(' & ')).join(' v ');
  const res = r.sides.map((s, k) => r.sets ? r.setsWon[k] : r.legsWon[k]).join(' : ');
  return `<div class="it" onclick="historyDetail('${r.id}')"><div class="grow"><b>${esc(names)}</b><small>${fmtDate(r.date)} · ${r.game} · ${res}</small></div>
    <span class="tag ${r.finished ? 'g' : ''}">${r.finished ? 'finished' : 'unfinished'}</span></div>`;
}
const subOf = r => r.kind === 'chaos' ? 'chaos' : String(r.game);
const SUBS = { chaos: 'Chaos', 501: '501', 301: '301' }, SUB_ORDER = ['chaos', '501', '301'];
const entries = n => n + (n === 1 ? ' entry' : ' entries');
function historyList(mode, sub) {
  if (mode === 'training' && !sub) {
    const h = Store.history().filter(r => r.mode === 'training');
    return show(topbar('Training', 'historyScreen()') + `<h2>Training</h2><div class="tiles c1">${SUB_ORDER.map(k =>
      `<button class="tile" onclick="historyList('training','${k}')">${SUBS[k]}<small>${entries(h.filter(r => subOf(r) === k).length)}</small></button>`).join('')}</div>`);
  }
  const list = Store.history().filter(r => r.mode === mode && (!sub || subOf(r) === sub));
  const title = sub ? 'Training · ' + SUBS[sub] : MODES[mode];
  show(topbar(title, sub ? `historyList('training')` : 'historyScreen()') + `<h2>${title}</h2><div class="list">${list.map(histItem).join('') || '<p class="mut center">Nothing here yet.</p>'}</div>`);
}
function historyDetail(id) {
  const r = Store.history().find(x => x.id === id); if (!r) return historyScreen();
  const back = r.mode === 'training' ? `historyList('training','${subOf(r)}')` : `historyList('${r.mode}')`;
  const body = r.kind === 'chaos' ? chaosSummaryHTML(r) : r.kind === 'tournament'
    ? `<div class="gs">${r.place.toUpperCase()}</div><p class="center">${esc(r.name)} · ${money(r.prize)} · ${fmtDate(r.date)}</p>` + tourHTML(r.tour) : summaryHTML(r);
  const canResume = r.kind === 'match' && !r.finished && r.m;
  show(topbar('Details', back) + (canResume ? `<button class="btn g" onclick="resumeFromHistory('${id}')">▶ Resume</button>` : '') + body +
    `<button class="btn r" onclick="confirmBox('Delete this entry?','Delete',()=>{Store.deleteHistory('${id}');${back}})">Delete</button>`);
}

function resumeFromHistory(id) {
  const r = Store.history().find(x => x.id === id); if (!r || !r.m) return;
  const cur = Store.current(); if (cur && cur.visits.length && cur.id !== r.m.id) Store.addHistory(matchRecord(cur, false));
  Store.deleteHistory(id); Store.saveCurrent(r.m); gameScreen(r.m);
}

/* ---------- USTAWIENIA (po polsku) ---------- */
function settingsScreen() {
  const s = Store.settings();
  const sw = (key) => `<div class="sw ${s[key] ? 'on' : ''}" onclick="Store.setSetting('${key}',${!s[key]});settingsScreen()"></div>`;
  const sel = (key, opts) => `<select onchange="Store.setSetting('${key}',isNaN(this.value)?this.value:+this.value)">${opts.map(([v, l]) => `<option value="${v}" ${v == s[key] ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  show(topbar('Ustawienia') + `<h2>Ustawienia</h2>
  <h3>Gra</h3>
  <div class="set"><span>Domyślna gra</span>${sel('game', [[501, '501'], [301, '301']])}</div>
  <div class="set"><span>Domyślne sety (do wygrania)</span>${sel('sets', [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => [n, n ? n : 'bez setów']))}</div>
  <div class="set"><span>Domyślne legi (best of)</span>${sel('legs', [1, 3, 5, 7, 9, 11, 13, 15].map(n => [n, n]))}</div>
  <div class="set"><span>Podpowiedź zamknięcia</span>${sw('hints')}</div>
  <label class="f">Szybkie wyniki (lewa kolumna: 3 pierwsze, prawa: 3 ostatnie)</label>
  <div class="row">${s.quick.map((q, i) => `<input type="number" min="0" max="180" value="${q}" onchange="setQuick(${i},this.value)" style="padding:8px 4px;text-align:center">`).join('')}</div>
  <h3>Statystyki</h3>
  <div class="set"><span>Procent zamknięć</span>${sel('coMethod', [['rounds', 'na rundy'], ['darts', 'lotki w double']])}</div>
  <h3>Bot</h3>
  <div class="set"><span>Pauza przed wynikiem bota</span>${sel('botDelay', [0.5, 1, 1.5, 2, 3].map(n => [n, n + ' s']))}</div>
  <h3>Wygląd</h3>
  <div class="set"><span>Animacje (180, 170 i inne)</span>${sw('fx')}</div>
  <h3>Telefon</h3>
  <div class="set"><span>Wibracje</span>${sw('vibrate')}</div>
  <div class="set"><span>Ekran nie gaśnie w trakcie gry</span>${sw('wake')}</div>
  <h3>Dźwięk</h3>
  <div class="set"><span>Dźwięki</span>${sw('sound')}</div>
  <div class="set"><span>Hymn Ally Pally po zamknięciu lega</span>${sw('anthem')}</div>
  <div class="set"><span>Głośność</span><input type="range" min="0" max="100" value="${s.volume}" onchange="Store.setSetting('volume',+this.value)"></div>
  <h3>Dane</h3>
  <button class="btn sm r" onclick="confirmBox('Wyczyścić całą historię?','Wyczyść',()=>{Store.clearHistory();settingsScreen()})">Wyczyść historię</button>
  <button class="btn sm r" onclick="confirmBox('Usunąć WSZYSTKIE dane (profile, historię, ustawienia)?','Dalej',()=>confirmBox('Na pewno? Tego nie da się cofnąć.','Usuń wszystko',()=>{Store.wipeAll();menu()}))">Usuń wszystkie dane</button>`);
}
function setQuick(i, v) {
  const n = +v; if (!Number.isInteger(n) || n < 0 || n > 180 || IMPOSSIBLE.has(n)) { banner('Zły wynik'); return settingsScreen(); }
  const s = Store.settings(); s.quick[i] = n; Store.saveSettings(s);
}

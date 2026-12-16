// Tournament: 1 człowiek + 15 botów, pucharowy, nagrody jak PDC World Series (Nordic Darts Masters 2025), Order of Merit.
const PRIZE = [1750, 5000, 10000, 16000, 30000]; // odpadnięcie w: Last 16, QF, SF, przegrany finał, zwycięzca
const ROUND_NAMES = ['Last 16', 'Quarter-Finals', 'Semi-Finals', 'Final'];
const money = n => '£' + n.toLocaleString('en-GB');
const Tour = {
  get: () => { try { return JSON.parse(localStorage.getItem('bf_tour')); } catch (e) { return null; } },
  save: t => { try { localStorage.setItem('bf_tour', JSON.stringify(t)); } catch (e) { } },
  oom: () => { try { return JSON.parse(localStorage.getItem('bf_oom')) || {}; } catch (e) { return {}; } },
  saveOom: o => { try { localStorage.setItem('bf_oom', JSON.stringify(o)); } catch (e) { } }
};
let TS = null; // ustawienia nowego turnieju

function tournamentMenu() {
  const T = Tour.get();
  if (T && !T.done) return tourBracket();
  show(topbar('Tournament') + `<h2>Tournament</h2>
  ${T && T.done ? `<p class="center">Last champion: ${nameHTML(T.entrants[T.champion])}</p><button class="btn" onclick="tourBracket()">Last tournament</button>` : ''}
  <button class="btn g" onclick="tourNew()">New tournament</button><button class="btn" onclick="oomScreen()">Order of Merit</button>
  <h3>Prize money</h3><table class="tbl">${['Winner', 'Runner-up', 'Semi-Finals', 'Quarter-Finals', 'Last 16'].map((n, i) => `<tr><td>${n}</td><td>${money(PRIZE[4 - i])}</td></tr>`).join('')}</table>`);
}
function tourNew() {
  needProfile(p => {
    TS = { human: humanPl(p) };
    show(topbar('Tournament', 'tournamentMenu()') + `<h2>Bot level</h2><p class="mut center">All 15 opponents play at this level</p><div class="tiles c1">
    <button class="tile" onclick="TS.level='mixed';tourFmt(0)">Mixed<small>3 bots from each level</small></button>
    ${BOT_AVG.map((a, i) => `<button class="tile" onclick="TS.level=${i};tourFmt(0)">Level ${i + 1}<small>average ~${a}</small></button>`).join('')}</div>`);
  });
}
// format w 4 krokach: 0 sety meczów, 1 legi meczów, 2 sety finału, 3 legi finału (sety 0 = same legi)
function tourFmt(step) {
  const fin = step >= 2, setsStep = step % 2 === 0, curSets = fin ? TS.fsets : TS.sets;
  const key = setsStep ? (fin ? 'fsets' : 'sets') : (fin ? 'final' : 'legs');
  const opts = setsStep ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : curSets ? [1, 3, 5, 7] : fin ? [5, 7, 9, 11, 13] : [3, 5, 7, 9, 11];
  const def = setsStep ? 0 : curSets ? 3 : fin ? 7 : 5;
  const next = step < 3 ? `tourFmt(${step + 1})` : 'tourCreate()';
  show(topbar('Format', step ? `tourFmt(${step - 1})` : 'tourNew()') + `<h2>${fin ? 'Final · ' : ''}${setsStep ? 'Sets' : curSets ? 'Legs per set' : 'Legs'}</h2>
  <p class="mut center">${fin ? 'Final' : 'Last 16 – Semi-Finals'} · ${setsStep ? 'first to · “No sets” = legs only' : 'best of'}</p><div class="tiles c3">
  ${opts.map(n => `<button class="tile ${n === def ? 'on' : ''}" onclick="TS.${key}=${n};${next}">${setsStep && !n ? 'No sets' : n}</button>`).join('')}</div>`);
}
function tourCreate() {
  const levels = TS.level === 'mixed' ? shuffle([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4]) : Array(15).fill(TS.level);
  const entrants = [TS.human, ...randomBots(levels)];
  const draw = shuffle([...Array(16).keys()]);
  const T = { id: Store.uid(), date: Date.now(), level: TS.level, sets: TS.sets, legs: TS.legs, fsets: TS.fsets, final: TS.final, entrants, done: false, champion: -1,
    rounds: [Array.from({ length: 8 }, (_, i) => ({ a: draw[2 * i], b: draw[2 * i + 1], w: -1, sa: 0, sb: 0 }))] };
  Tour.save(T); tourBracket();
}
const humanAlive = T => !T.done && T.rounds[T.rounds.length - 1].some(m => (m.a === 0 || m.b === 0) && (m.w < 0 || m.w === 0));
const roundFmt = (T, r) => r === 3 ? { sets: T.fsets || 0, legs: T.final } : { sets: T.sets || 0, legs: T.legs };
const fmtLabel = f => f.sets ? `first to ${f.sets} sets · legs best of ${f.legs}` : `best of ${f.legs}`;

// mecz bot vs bot (pełna symulacja rund)
function simTourMatch(T, r, m) {
  const f = roundFmt(T, r);
  const M = { game: 501, sets: f.sets, legs: f.legs, players: [T.entrants[m.a], T.entrants[m.b]], visits: [], sides: Math.random() < .5 ? [[0], [1]] : [[1], [0]] };
  let S = replay(M), g = 0;
  while (!S.done && g++ < 20000) { const p = M.players[M.sides[S.turn][0]]; M.visits.push(BOT.visit(S.rem[S.turn], p.bot)); S = replay(M); }
  const ia = M.sides.findIndex(s => s[0] === 0), ib = 1 - ia, sc = f.sets ? S.sets : S.legs;
  m.sa = sc[ia]; m.sb = sc[ib]; m.w = S.winner === ia ? m.a : m.b;
  m.avA = avg3(S.ps[0].pts, S.ps[0].darts); m.avB = avg3(S.ps[1].pts, S.ps[1].darts);
}
// rozgrywa mecze botów w bieżącej rundzie (poza meczem człowieka) i tworzy następną rundę
function tourStep(T) {
  const r = T.rounds.length - 1, R = T.rounds[r];
  if (R.some(m => m.w < 0 && (m.a === 0 || m.b === 0))) return; // czeka na mecz człowieka
  R.forEach(m => { if (m.w < 0) simTourMatch(T, r, m); });
  if (r === 3) return finishTour(T);
  const W = R.map(m => m.w);
  T.rounds.push(Array.from({ length: W.length / 2 }, (_, i) => ({ a: W[2 * i], b: W[2 * i + 1], w: -1, sa: 0, sb: 0 })));
}
function finishTour(T) {
  T.done = true; T.champion = T.rounds[3][0].w;
  const place = {}; // indeks zawodnika → indeks nagrody
  T.rounds.forEach((R, r) => R.forEach(m => { place[m.w === m.a ? m.b : m.a] = r; }));
  place[T.champion] = 4;
  const oom = Tour.oom();
  T.entrants.forEach((e, i) => {
    const key = e.pid ? 'p:' + e.pid : 'b:' + e.first + ' ' + e.last;
    const o = oom[key] = oom[key] || { name: e.pid ? e.name : e.first + ' ' + e.last, country: e.country, pid: e.pid || null, money: 0, titles: 0 };
    if (e.pid) { o.name = e.name; o.country = e.country; }
    o.money += PRIZE[place[i]]; if (place[i] === 4) o.titles++;
  });
  Tour.saveOom(oom);
  const hp = place[0], PLACES = ['Last 16', 'Quarter-Finals', 'Semi-Finals', 'Runner-up', 'Winner'];
  Store.addHistory({ id: T.id, kind: 'tournament', mode: 'tournament', date: T.date, finished: true, pid: T.entrants[0].pid, name: T.entrants[0].name,
    place: PLACES[hp], won: hp === 4, prize: PRIZE[hp], tour: T });
}
function tourPlay() {
  const T = Tour.get(), r = T.rounds.length - 1, i = T.rounds[r].findIndex(m => m.w < 0 && (m.a === 0 || m.b === 0));
  if (i < 0) return tourBracket();
  const m = T.rounds[r][i], opp = T.entrants[m.a === 0 ? m.b : m.a];
  const f = roundFmt(T, r);
  SU = { mode: 'tournament', game: 501, sets: f.sets, legs: f.legs, players: [T.entrants[0], opp], sides: [[0], [1]], tour: { id: T.id, r, i } };
  bullupStart();
}
// wywoływane po zakończeniu meczu człowieka (play.js → finishMatch)
function tourMatchDone(M) {
  const T = Tour.get(); if (!T || T.id !== M.tour.id) return;
  const S = replay(M), m = T.rounds[M.tour.r][M.tour.i];
  const hs = M.sides.findIndex(s => s.includes(0)), os = 1 - hs, humanIsA = m.a === 0, sc = M.sets ? S.sets : S.legs;
  m.sa = humanIsA ? sc[hs] : sc[os]; m.sb = humanIsA ? sc[os] : sc[hs];
  m.w = S.winner === hs ? 0 : (humanIsA ? m.b : m.a);
  m.avA = avg3(S.ps[humanIsA ? 0 : 1].pts, S.ps[humanIsA ? 0 : 1].darts); m.avB = avg3(S.ps[humanIsA ? 1 : 0].pts, S.ps[humanIsA ? 1 : 0].darts);
  tourStep(T); Tour.save(T);
  // animacje turnieju: awans / odpadnięcie (małe) albo zwycięstwo (cały ekran)
  if (!Store.settings().fx) return;
  const r = M.tour.r, me = T.entrants[0], op = T.entrants[humanIsA ? m.b : m.a], score = `${sc[hs]} – ${sc[os]}`;
  if (m.w === 0 && r === 3) FX.champion({ name: me.name, country: me.country, title: 'TOURNAMENT WINNER', prize: money(PRIZE[4]) });
  else if (m.w === 0) FX.tourRound(ROUND_NAMES[r + 1].replace(/s$/, ''), `beat ${op.last || op.name} ${score}`);
  else FX.tourOut(r === 3 ? 'Runner-up' : 'in the ' + ROUND_NAMES[r], money(PRIZE[r]));
}
function tourSimNext() { const T = Tour.get(); tourStep(T); Tour.save(T); tourBracket(); }
function tourHTML(T) {
  const nm = i => i === 0 ? `<b style="color:#fff">${nameHTML(T.entrants[i], true)}</b>` : nameHTML(T.entrants[i], true);
  return T.rounds.map((R, r) => `<h3>${ROUND_NAMES[r]} · ${fmtLabel(roundFmt(T, r))}</h3>${R.map(m => `<div class="slot" style="padding:6px 10px">
    <div class="row" style="align-items:center"><div style="flex:3;${m.w >= 0 && m.w !== m.a ? 'opacity:.5' : ''}">${nm(m.a)}</div>
    <div style="flex:0 0 56px;text-align:center;font-weight:700">${m.w >= 0 ? `${m.sa} – ${m.sb}` : 'v'}</div>
    <div style="flex:3;text-align:right;${m.w >= 0 && m.w !== m.b ? 'opacity:.5' : ''}">${nm(m.b)}</div></div></div>`).join('')}`).join('');
}
function tourBracket() {
  const T = Tour.get(); if (!T) return tournamentMenu();
  let action = '';
  if (T.done) action = `<div class="gs">CHAMPION</div><h2>${nameHTML(T.entrants[T.champion])}</h2><button class="btn g" onclick="tourNew()">New tournament</button>`;
  else if (humanAlive(T)) {
    const r = T.rounds.length - 1, m = T.rounds[r].find(x => x.a === 0 || x.b === 0);
    action = `<button class="btn g" onclick="tourPlay()">▶ Play ${ROUND_NAMES[r]} vs ${nameHTML(T.entrants[m.a === 0 ? m.b : m.a])}</button>`;
  } else action = `<p class="center mut">You're out. Watch the rest:</p><button class="btn g" onclick="tourSimNext()">Simulate ${ROUND_NAMES[T.rounds.length - 1]} ▶</button>`;
  show(topbar('Tournament', T.done ? 'tournamentMenu()' : 'menu()') + action + tourHTML(T) +
    `<button class="btn sm" onclick="oomScreen()">Order of Merit</button>` +
    (T.done ? '' : `<button class="btn sm r" onclick="confirmBox('Abandon this tournament?','Abandon',()=>{localStorage.removeItem('bf_tour');tournamentMenu()})">Abandon tournament</button>`));
}
function oomScreen() {
  const list = Object.values(Tour.oom()).sort((a, b) => b.money - a.money);
  show(topbar('Order of Merit', 'tournamentMenu()') + `<h2>Order of Merit</h2>${list.length ? `<table class="tbl"><tr><th>#</th><th style="text-align:left">Player</th><th>Titles</th><th>Prize money</th></tr>
  ${list.map((o, i) => `<tr ${o.pid ? 'style="color:#fff;font-weight:700"' : ''}><td>${i + 1}</td><td style="text-align:left">${flag(o.country)}${esc(o.name)}</td><td>${o.titles}</td><td>${money(o.money)}</td></tr>`).join('')}</table>`
    : '<p class="mut center">Play a tournament to start the ranking.</p>'}`);
}

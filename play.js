// Ustawianie meczu (Training / Multiplayer / Doubles), rzut o kolejność, ekran gry, podsumowanie.
let SU = null; // ustawienia nowego meczu
let G = null;  // trwająca gra
let BU = null; // rzut o kolejność
let _next = null, _cb = null;

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function randomBots(levels) {
  const pool = shuffle(PRO_PLAYERS);
  return levels.map((lv, i) => { const [first, last, country] = pool[i]; return { name: first + ' ' + last, first, last, country, bot: lv, pid: null }; });
}
const humanPl = p => ({ name: p.name, pid: p.id, bot: null, country: p.country });
const profileList = () => `<datalist id="pl">${Store.profiles().map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>`;

/* ---------- TRAINING ---------- */
function trainingMenu() {
  show(topbar('Training') + `<h2>Training</h2><div class="tiles c1">
  <button class="tile mid" onclick="chaosSetup()">Chaos</button>
  <button class="tile mid" onclick="trainingX01(501)">501</button>
  <button class="tile mid" onclick="trainingX01(301)">301</button></div>`);
}
function needProfile(next) {
  const p = Store.defaultProfile(); if (p) return next(p);
  _next = next;
  overlay(`<h2>Who is playing?</h2><p class="mut center">Create your profile first.</p>
  <input id="np" placeholder="Your name" maxlength="20"><select id="nc">${countryOptions('POL')}</select>
  <div class="row"><button class="btn" onclick="closeOv()">Cancel</button><button class="btn g" onclick="createFirstProfile()">Save</button></div>`);
}
function createFirstProfile() {
  const n = $('np').value.trim(); if (!n) return;
  const p = Store.profileByName(n) || Store.addProfile(n, $('nc').value);
  Store.setSetting('defaultPid', p.id); closeOv(); _next(p);
}
function trainingX01(game) { needProfile(p => { SU = { mode: 'training', game, human: humanPl(p) }; pickLevel(); }); }
function pickLevel() {
  show(topbar('Bot level', 'trainingMenu()') + `<h2>Bot level</h2><p class="mut center">Playing as ${nameHTML(SU.human)}</p><div class="tiles c1">
  ${BOT_AVG.map((a, i) => `<button class="tile" onclick="SU.level=${i};pickSets()">Level ${i + 1}<small>average ~${a}</small></button>`).join('')}</div>`);
}

/* ---------- FORMAT ---------- */
function pickGame(next) {
  show(topbar('Game') + `<h2>Game</h2><div class="tiles c1"><button class="tile" onclick="SU.game=501;${next}">501</button><button class="tile" onclick="SU.game=301;${next}">301</button></div>`);
}
function pickSets() {
  const d = Store.settings().sets;
  const back = { training: 'pickLevel()', multi: 'mpPlayers()', doubles: 'dbPlayers()' }[SU.mode] || 'menu()';
  show(topbar('Format', back) + `<h2>Sets</h2><p class="mut center">First to · “No sets” = legs only</p><div class="tiles c3">
  ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button class="tile ${n === d ? 'on' : ''}" onclick="SU.sets=${n};pickLegs()">${n || 'No sets'}</button>`).join('')}</div>`);
}
function pickLegs() {
  const ft = SU.mode === 'multi'; // Multiplayer: legi „first to”
  const d = Store.settings().legs, opts = ft ? (SU.sets ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7, 8, 9]) : SU.sets ? [1, 3, 5, 7] : [1, 3, 5, 7, 9, 11, 13, 15];
  show(topbar('Format', 'pickSets()') + `<h2>${SU.sets ? 'Legs per set' : 'Legs'}</h2><p class="mut center">${ft ? 'First to' : 'Best of'}</p><div class="tiles c3">
  ${opts.map(n => `<button class="tile ${n === d ? 'on' : ''}" onclick="SU.legs=${n};afterFormat()">${n}</button>`).join('')}</div>`);
}
function afterFormat() {
  if (SU.mode === 'training') { SU.players = [SU.human, randomBots([SU.level])[0]]; SU.sides = [[0], [1]]; }
  bullupStart();
}

/* ---------- MULTIPLAYER ---------- */
function mpStart() { const p = Store.defaultProfile(); SU = { mode: 'multi', slots: [{ t: 'h', name: p ? p.name : '' }, { t: 'h', name: '' }] }; pickGame('mpPlayers()'); }
const levelSelect = (cur, onch, label) => `<select onchange="${onch}">${BOT_AVG.map((a, l) => `<option value="${l}" ${l === cur ? 'selected' : ''}>${label}Level ${l + 1} (~${a})</option>`).join('')}</select>`;
function mpPlayers() {
  show(topbar('Players', `pickGame('mpPlayers()')`) + `<h2>Players</h2>${profileList()}
  ${SU.slots.map((s, i) => `<div class="slot"><div class="row">${s.t === 'h'
    ? `<input list="pl" placeholder="Player ${i + 1} name" value="${esc(s.name)}" oninput="SU.slots[${i}].name=this.value" maxlength="20">`
    : levelSelect(s.level, `SU.slots[${i}].level=+this.value`, 'Bot · ')}
    ${SU.slots.length > 2 ? `<button class="btn x" onclick="SU.slots.splice(${i},1);mpPlayers()">×</button>` : ''}</div></div>`).join('')}
  ${SU.slots.length < 4 ? `<div class="row"><button class="btn sm" onclick="SU.slots.push({t:'h',name:''});mpPlayers()">+ Player</button><button class="btn sm" onclick="SU.slots.push({t:'b',level:2});mpPlayers()">+ Bot</button></div>` : ''}
  <div class="err" id="perr"></div><button class="btn g" onclick="mpNext()">Next ›</button>`);
}
function slotsError(slots) {
  const h = slots.filter(s => s.t === 'h'); if (!h.length) return 'At least one human player';
  if (h.some(s => !s.name.trim())) return 'Enter all names';
  const n = h.map(s => s.name.trim().toLowerCase()); if (new Set(n).size !== n.length) return 'Names must be different';
  return null;
}
function buildPlayers(slots) {
  const bots = randomBots(slots.filter(s => s.t === 'b').map(s => s.level)); let bi = 0;
  return slots.map(s => s.t === 'h' ? humanPl(Store.getOrCreate(s.name.trim())) : bots[bi++]);
}
function mpNext() {
  const err = slotsError(SU.slots); if (err) { $('perr').textContent = err; return; }
  SU.players = buildPlayers(SU.slots); SU.sides = SU.players.map((_, i) => [i]); pickSets();
}

/* ---------- DOUBLES ---------- */
// 4 miejsca: [0,1] = Team 1, [2,3] = Team 2. Każde: najpierw Player / Bot, potem który profil (albo nowy) / jaki poziom.
function dbStart() {
  const p = Store.defaultProfile();
  SU = { mode: 'doubles', slots: [{ t: 'h', name: p ? p.name : '', isNew: !p }, { t: 'h', name: '', isNew: false }, { t: 'b', level: 2 }, { t: 'b', level: 2 }] };
  pickGame('dbPlayers()');
}
function dbType(i, t) { SU.slots[i] = t === 'b' ? { t: 'b', level: 2 } : { t: 'h', name: '', isNew: !Store.profiles().length }; dbPlayers(); }
function dbPick(i, v) { const s = SU.slots[i]; if (v === '__new') { s.isNew = true; s.name = ''; } else { s.isNew = false; s.name = v; } dbPlayers(); }
function dbSlot(i) {
  const s = SU.slots[i], profs = Store.profiles();
  const type = `<select style="flex:0 0 105px" onchange="dbType(${i},this.value)"><option value="h" ${s.t === 'h' ? 'selected' : ''}>Player</option><option value="b" ${s.t === 'b' ? 'selected' : ''}>Bot</option></select>`;
  let pick;
  if (s.t === 'b') pick = levelSelect(s.level, `SU.slots[${i}].level=+this.value`, '');
  else {
    const sel = `<select onchange="dbPick(${i},this.value)"><option value="" ${!s.name && !s.isNew ? 'selected' : ''} disabled>Choose player…</option>
      ${profs.map(p => `<option value="${esc(p.name)}" ${!s.isNew && s.name === p.name ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
      <option value="__new" ${s.isNew ? 'selected' : ''}>+ New player</option></select>`;
    pick = sel + (s.isNew ? `</div><div class="row" style="margin-top:6px"><input placeholder="New player name" value="${esc(s.name)}" oninput="SU.slots[${i}].name=this.value" maxlength="20">` : '');
  }
  return `<div class="slot"><div class="row">${type}${pick}</div></div>`;
}
function dbPlayers() {
  show(topbar('Teams', `pickGame('dbPlayers()')`) + `<h2>Doubles</h2>
  <h3>Team 1</h3>${dbSlot(0)}${dbSlot(1)}<h3>Team 2</h3>${dbSlot(2)}${dbSlot(3)}
  <div class="err" id="perr"></div><button class="btn g" onclick="dbNext()">Next ›</button>`);
}
function dbNext() {
  const slots = SU.slots;
  const err = slotsError(slots); if (err) { $('perr').textContent = err; return; }
  SU.players = buildPlayers(slots); SU.sides = [[0, 1], [2, 3]]; pickSets();
}

/* ---------- RZUT O KOLEJNOŚĆ ---------- */
const sideLabel = (k, short) => SU.sides[k].map(i => nameHTML(SU.players[i], short)).join(' & ');
const buThrower = k => SU.players[SU.sides[k][0]];
const cmpArr = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] == null ? -1 : a[i], y = b[i] == null ? -1 : b[i]; if (x !== y) return y - x; } return 0; };
function bullupStart() {
  const n = SU.sides.length;
  BU = { val: Array.from({ length: n }, () => []), queue: [...Array(n).keys()], input: '', msg: 'Everyone throws 3 darts. Highest total starts.', order: null, tok: 0 };
  renderBullup();
}
// Back z rzutu o kolejność: turniej → drabinka; ustawianie meczu → wybór legów; rewanż → menu
const buBack = () => SU.tour ? 'tourBracket()' : (SU.slots || SU.level != null) ? 'pickLegs()' : 'menu()';
function renderBullup() {
  if (BU.order) {
    show(topbar('Order', buBack()) + `<h2>Throwing order</h2><table class="tbl">${BU.order.map((k, i) => `<tr><td>${i + 1}. ${sideLabel(k)}</td><td>${BU.val[k].join(' / ')}</td></tr>`).join('')}</table>
    <button class="btn g" onclick="startMatch()">Game on! ▶</button>`); return;
  }
  const cur = BU.queue[0], pl = buThrower(cur), isBot = pl.bot != null;
  const rows = SU.sides.map((s, k) => `<tr ${k === cur ? 'style="color:#fff;font-weight:700"' : ''}><td>${k === cur ? '▶ ' : ''}${nameHTML(buThrower(k))}</td><td>${BU.val[k].length ? BU.val[k].join(' / ') : '–'}</td></tr>`).join('');
  show(topbar('Bull-up', buBack()) + `<h2>Who starts?</h2><p class="center mut">${BU.msg}</p><table class="tbl big">${rows}</table>
  <div class="inp">${isBot ? `<small>${esc(pname(pl))} is throwing…</small>` : (BU.input || '<small>3-dart total</small>')}</div><div class="err" id="buerr"></div>
  ${isBot ? '' : `<div class="kp k3 bu">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<div onclick="buKey(${d})">${d}</div>`).join('')}<div class="cf" onclick="BU.input='';renderBullup()">CLEAR</div><div onclick="buKey(0)">0</div><div class="ok" onclick="buOk()">OK</div></div>`}`);
  if (isBot) { const tok = ++BU.tok; setTimeout(() => { if (BU && BU.tok === tok && $('buerr')) buSet(BOT.bullup(pl.bot)); }, Store.settings().botDelay * 1000); }
}
function buKey(d) { if (BU.input.length < 3) BU.input += d; renderBullup(); }
function buOk() {
  const s = +BU.input;
  if (BU.input === '' || s > 180 || IMPOSSIBLE.has(s)) { $('buerr').textContent = 'Enter a valid 3-dart total (0–180)'; vib([60, 40, 60]); BU.input = ''; return; }
  buSet(s);
}
function buSet(s) {
  const k = BU.queue.shift(); BU.val[k].push(s); BU.input = ''; vib(30);
  if (!BU.queue.length) {
    const groups = {}; BU.val.forEach((v, i) => (groups[v.join(',')] = groups[v.join(',')] || []).push(i));
    const tied = Object.values(groups).filter(g => g.length > 1).flat();
    if (tied.length) { BU.queue = tied; BU.msg = 'Tie! Throw again: ' + tied.map(i => esc(pname(buThrower(i)))).join(', '); }
    else BU.order = [...BU.val.keys()].sort((a, b) => cmpArr(BU.val[a], BU.val[b]));
  }
  renderBullup();
}
function startMatch() {
  const old = Store.current(); if (old && old.visits.length) Store.addHistory(matchRecord(old, false));
  const M = { id: Store.uid(), mode: SU.mode, game: SU.game, sets: SU.sets, legs: SU.legs, players: SU.players,
    sides: BU.order.map(k => SU.sides[k]), visits: [], created: Date.now(), ack: 0, tour: SU.tour || null };
  Store.saveCurrent(M); gameScreen(M);
}
function resumeMatch() { const M = Store.current(); if (M) gameScreen(M); }

/* ---------- GRA ---------- */
function gameScreen(M) {
  if (G && G.timer) clearTimeout(G.timer);
  G = { M, input: '', err: '', timer: null, flash: '' }; wakeOn();
  initPB();
  if (!M.visits.length) gameOn(); // pierwszy leg meczu
  renderGame(); scheduleBot();
}
function gameOn() { Sound.play('game_on'); if (Store.settings().fx) FX.gameOn(); }
// rekordy graczy z profilem (historia + to, co już padło w tym meczu) → animacja „NEW PERSONAL BEST!”
function initPB() {
  const S = replay(G.M); G.pb = {};
  G.M.players.forEach((pl, i) => {
    if (!pl.pid || pl.bot != null) return;
    const A = profileStats(pl.pid, 'all'), st = S.ps[i], cos = Object.keys(A.co).map(Number).concat(st.coList || []);
    G.pb[i] = { co: Math.max(0, ...cos), leg: Math.min(...[A.bestLeg, st.bestLeg].filter(x => x > 0), 999), avg: A.bestAvg };
  });
}
const curPlayer = S => G.M.players[G.M.sides[S.turn][S.ptr[S.turn]]];
const isBlocked = S => G.hold || S.done || pendingLegEnd(G.M, S) || curPlayer(S).bot != null;
const chipCls = h => h === 'BULL' || h[0] === 'D' ? 'd' : h[0] === 'T' ? '' : 's';

function renderGame() {
  G.rt = (G.rt || 0) + 1;
  // G.hold: po zamknięciu lega przez chwilę pokazujemy stan sprzed resetu (wynik odlicza do 0), potem okno GAME SHOT
  const M = G.M, S = G.hold ? G.hold.S : replay(M), set = Store.settings(), n = M.sides.length, pend = G.hold ? null : pendingLegEnd(M, S);
  const short = n > 2 || M.mode === 'doubles';
  const cards = M.sides.map((side, k) => {
    const pi = side[S.ptr[k]], pl = M.players[pi], st = S.ps[pi], on = k === S.turn && !S.done && !pend;
    const nm = side.length > 1 ? side.map(i => i === pi ? `<b>${nameHTML(M.players[i], true)}</b>` : nameHTML(M.players[i], true)).join('<br>') : `<b>${nameHTML(pl, short)}</b>`;
    const hint = set.hints ? coHint(S.rem[k]) : null;
    // Multiplayer: mały numer kolejności w rogu (karty idą w kolejności z losowania: 1 lewa góra, 2 prawa góra, 3, 4)
    return `<div class="card ${on ? 'on' : ''} ${n === 3 && k === 2 ? 'c3' : ''}">${M.mode === 'multi' ? `<span class="ord">${k + 1}</span>` : ''}<div class="nm">${k === S.starter ? '<span class="dot"></span>' : ''}${nm}</div>
    <div class="sl">${M.sets ? `Sets ${S.sets[k]} · ` : ''}Legs ${S.legs[k]}</div><div class="sc" id="sc${k}">${S.rem[k]}</div>
    <div class="av"><span>Leg <b>${f2(avg3(st.legPts, st.legDarts))}</b></span> <span>Match <b>${f2(avg3(st.pts, st.darts))}</b></span></div>
    <div class="dt">Darts ${st.legDarts}${st.last != null ? ' · Last ' + st.last : ''}</div>
    <div class="chips">${hint ? hint.map(h => `<span class="${chipCls(h)}">${h}</span>`).join('') : ''}</div></div>`;
  }).join('');
  const cp = curPlayer(S), botTurn = cp.bot != null && !S.done && !pend, q = set.quick;
  // górny pasek: format meczu (np. „First to 5 legs”) + bieżący set/leg
  // linia 1: format (sety tylko gdy wybrane; legi „first to” w Multiplayer, „best of” w innych trybach)
  // linia 2: gra · set · leg
  const lg = `${legsFirstTo(M) ? 'First to' : 'Best of'} ${M.legs} legs`;
  const title = `${M.sets ? `First to ${M.sets} sets · ` : ''}${lg}<br>${M.game}${M.sets ? ` · Set ${S.setNo + 1}` : ''} · Leg ${S.legInSet + 1}`;
  const disp = G.hold ? `<small>${esc(G.hold.msg)}<br><span style="font-size:12px;opacity:.7">tap here to skip</span></small>` : botTurn ? `<small>${esc(pname(cp, true))} is throwing…</small>` : G.input !== '' ? G.input : G.flash ? `<small>${esc(G.flash)}</small>` : `<small>${esc(pname(cp, true))} to throw</small>`;
  const k = d => `<div onclick="gKey(${d})">${d}</div>`, qb = i => `<div class="q" onclick="gQuick(${i})">${q[i]}</div>`;
  pendingBack = 'exitGame()';
  show(`<div class="top"><button class="btn back" onclick="exitGame()">‹ Menu</button><div class="ttl gt">${title}</div></div>
  <div class="cards ${n >= 3 ? 'n4' : 'n2'}">${cards}</div>
  <div class="inp ${G.err ? 'bad' : ''}" ${G.hold ? 'onclick="skipHold()"' : ''}>${disp}</div><div class="err">${esc(G.err)}</div>
  <div class="kp" id="gkp">${qb(0)}${k(1)}${k(2)}${k(3)}${qb(3)}${qb(1)}${k(4)}${k(5)}${k(6)}${qb(4)}${qb(2)}${k(7)}${k(8)}${k(9)}${qb(5)}
  <div class="cf" onclick="gUndo()">UNDO</div>${k(0)}<div class="ok" onclick="gOk()">OK</div></div>`, true);
  if (pend) legOverlay(pend);
}
function gKey(d) { if (isBlocked(replay(G.M))) return; if (G.input.length < 3) G.input += d; G.err = ''; G.flash = ''; renderGame(); }
function gOk() { if (G.input !== '') submitScore(+G.input); }
function gQuick(i) { G.input = ''; submitScore(Store.settings().quick[i]); }
function submitScore(s) {
  const S = replay(G.M); if (isBlocked(S)) return;
  const r = S.rem[S.turn];
  // wynik większy niż reszta (poprawna suma 3 lotek) = BUST: tylko animacja, runda się NIE zapisuje,
  // kolejka zostaje; gracz wpisuje poprawny wynik albo 0 (No score). Lektor milczy.
  if ((s > r || r - s === 1) && s <= 180 && !IMPOSSIBLE.has(s)) { // za dużo albo zostaje 1
    G.err = 'Bust! Enter 0 or the correct score'; G.input = ''; vib([60, 40, 60]); renderGame();
    if (Store.settings().fx) FX.bust(); else banner('BUST!');
    return;
  }
  const e = validateScore(r, s);
  if (e) { G.err = e; G.input = ''; vib([60, 40, 60]); renderGame(); return; }
  G.err = ''; G.input = '';
  const byDarts = Store.settings().coMethod === 'darts';
  // zamknięcie: dźwięki ruszają OD RAZU (Game shot → zaraz hymn), równolegle z pytaniem o lotki
  if (s === r) startCheckoutAudio(callFor(s));
  // opcje lotek od najmniejszej możliwej liczby (81 → 2/3, 170 → 3)
  if (s === r) byDarts ? askCheckout(s) : askNum('Checkout!', 'How many darts?', minDarts(r), 3, d => commit({ pts: s, darts: d, dd: 0 }));
  else if (byDarts && canFinish(r)) askNum('', 'Darts at double?', 0, 3, dd => commit({ pts: s, darts: 3, dd }));
  else commit({ pts: s, darts: 3, dd: 0 });
}
function askNum(head, q, min, max, cb) {
  _cb = cb; const opts = []; for (let i = min; i <= max; i++) opts.push(i);
  overlay(`${head ? `<div class="gs">${head}</div>` : ''}<h2>${q}</h2><div class="tiles ${['', 'c1', '', 'c3', ''][opts.length]}">${opts.map(i => `<button class="tile" onclick="closeOv();_cb(${i})">${i}</button>`).join('')}</div>
  <button class="btn sm" onclick="closeOv();cancelCheckoutAudio();renderGame()">Cancel</button>`);
}
// zamknięcie: jedno okno z dwoma pytaniami (lotki w double + wszystkie lotki)
let CK = null;
// d = wszystkie lotki (od najmniejszej możliwej liczby), dd = lotki w double (1–3, nie więcej niż d)
function askCheckout(s) { const k = minDarts(s); CK = { s, k, d: k === 3 ? 3 : 0, dd: 0 }; ckRender(); }
function ckSet(key, i) {
  CK[key] = i;
  if (key === 'd' && CK.dd > i) CK.dd = i;
  if (key === 'dd' && CK.d && CK.d < i) CK.d = i;
  ckRender();
}
function ckRender() {
  const b = (key, i) => `<button class="tile ${CK[key] === i ? 'on' : ''}" onclick="ckSet('${key}',${i})">${i}</button>`;
  const rng = (a, z) => { const o = []; for (let i = a; i <= z; i++) o.push(i); return o; };
  const ddO = rng(1, 3), dO = rng(CK.k, 3), cls = n => ['', 'c1', '', 'c3'][n];
  overlay(`<div class="gs">Checkout!</div><h2>Darts at double</h2><div class="tiles ${cls(ddO.length)}">${ddO.map(i => b('dd', i)).join('')}</div>
  <h2>Darts used</h2><div class="tiles ${cls(dO.length)}">${dO.map(i => b('d', i)).join('')}</div>
  <div class="row"><button class="btn" onclick="closeOv();cancelCheckoutAudio();renderGame()">Cancel</button>
  <button class="btn g" ${CK.d && CK.dd ? '' : 'disabled'} onclick="closeOv();commit({pts:CK.s,darts:CK.d,dd:CK.dd})">OK</button></div>`);
}
function commit(v) {
  const S0 = replay(G.M), k = S0.turn, from = S0.rem[k];
  G.M.visits.push(v); Store.saveCurrent(G.M); vib(30);
  const L = pendingLegEnd(G.M, replay(G.M));
  if (L) {
    const fx = Store.settings().fx, nine = L.darts === 9 && G.M.game === 501;
    if (!fx) { if (nine) banner('NINE-DARTER!', 'y'); else if (L.checkout === 170) banner('THE BIG FISH!', 'y'); }
    // odliczanie do 0; dźwięki już grają (człowiek: od wpisania wyniku; bot: startują teraz);
    // okno końca lega/seta/meczu dopiero po hymnie i animacjach
    const c = CO || startCheckoutAudio(L.matchWon ? 'game_shot_match' : L.setWon ? 'game_shot_set' : 'game_shot');
    CO = null;
    const h = G.hold = { S: S0, c, msg: `${pname(G.M.players[v.who], true)} checks out ${from}!` };
    renderGame(); animScore(k, from, 0, v.pts); S0.rem[k] = 0;
    const fxDone = fx ? legFx(L, nine, c, h) : null;
    Promise.all([c.done, wait(animDur(v.pts) + 300), fxDone]).then(() => releaseHold(h));
    return;
  }
  renderGame();
  if (v.pts > 0) animScore(k, from, from - v.pts, v.pts);
  // lektor czyta wynik rundy (nagrania 0–29; nigdy przy zamknięciu), 180 = animacja
  Sound.play('s' + v.pts);
  announceRequire();
  if (Store.settings().fx) { // 180 = duża animacja; 100–179 = mała (BUST w submitScore)
    if (v.pts === 180) FX.s180(); else if (v.pts >= 100) FX.ton(v.pts);
  }
  scheduleBot();
}
// „You require …” przed rundą gracza-człowieka (botom nie czytamy), gdy reszta ≤170 i da się ją zamknąć 3 lotkami.
// Głos czeka w kolejce za odczytem wyniku poprzedniej rundy.
function announceRequire() {
  const S = replay(G.M); if (S.done || pendingLegEnd(G.M, S) || curPlayer(S).bot != null) return;
  const r = S.rem[S.turn];
  if (canFinish(r)) { Sound.play('you_require'); Sound.play('r' + r); }
}
// Animacje końca lega: (nine-darter / 170) → wygrany leg albo mecz (zawsze zwycięzca, także rywal) → scena hymnu, dopóki gra hymn.
// Zwraca obietnicę końca animacji lega/meczu (okno Next leg czeka na nią i na koniec hymnu).
function legFx(L, nine, c, h) {
  const M = G.M, S = replay(M), pl = M.players[L.player], st = S.ps[L.player];
  const head = { name: pl.name, country: pl.country, darts: L.darts, avg: L.legAvg[L.player], title: L.setWon && !L.matchWon ? 'SET WON!' : 'LEG WON!' };
  const sc = (M.sets ? S.sets : S.legs).join(' – ');
  // nowe rekordy: zamknięcie i najkrótszy leg zwycięzcy lega; po meczu najwyższa średnia każdego gracza z profilem
  const rec = [], pb = G.pb || {}, many = Object.keys(pb).length > 1, who = i => many ? M.players[i].name + ': ' : '';
  const b = pb[L.player];
  if (b) {
    if (b.co > 0 && L.checkout > b.co) rec.push(`${who(L.player)}HIGHEST CHECKOUT · ${L.checkout}`);
    if (b.leg < 999 && L.darts < b.leg) rec.push(`${who(L.player)}BEST LEG · ${L.darts} DARTS`);
    b.co = Math.max(b.co, L.checkout); b.leg = Math.min(b.leg, L.darts);
  }
  if (L.matchWon) Object.keys(pb).forEach(i => { const s = S.ps[i], a = avg3(s.pts, s.darts);
    if (pb[i].avg > 0 && s.darts >= 9 && a > pb[i].avg) rec.push(`${who(i)}HIGHEST AVERAGE · ${f2(a)}`); });
  return new Promise(res => FX.run([
    ...(nine ? [() => FX.s9()] : L.checkout === 170 ? [() => FX.s170()] : []),
    L.matchWon ? () => FX.match({ name: pl.name, country: pl.country, score: sc, darts: st.darts, avg: avg3(st.pts, st.darts) }) : () => FX.leg(head),
    () => { res(); if (rec.length) FX.record(rec); if (G.hold === h && c.music && !c.fin && !c.cancelled) FX.anthem(L.matchWon ? { name: pl.name, country: pl.country, darts: st.darts, avg: avg3(st.pts, st.darts), title: 'MATCH WON!' } : head, 600000, skipHold); }
  ]));
}
const LEG_PAUSE = 1800; // ms przerwy, gdy hymnu nie ma albo dźwięk wyłączony
const animDur = pts => Math.min(1400, 450 + pts * 5);
const wait = ms => new Promise(r => setTimeout(r, ms));
// Komunikat dla zamknięcia s: sprawdza na próbę, czy kończy leg, set czy mecz
function callFor(s) {
  const M = G.M; M.visits.push({ pts: s, darts: 3, dd: 0 });
  const L = pendingLegEnd(M, replay(M)); M.visits.pop(); replay(M);
  return L && L.matchWon ? 'game_shot_match' : L && L.setWon ? 'game_shot_set' : 'game_shot';
}
// Sekwencja dźwięków zamknięcia: komunikat → zaraz po nim hymn. c.done = koniec hymnu.
let CO = null;
function startCheckoutAudio(call) {
  const c = { cancelled: false };
  c.done = (async () => {
    const d = await Sound.play(call);
    await wait(d * 1000);
    if (c.cancelled) return;
    const a = Store.settings().anthem ? await Sound.play('anthem') : 0; // hymn można wyłączyć w Ustawieniach
    if (c.cancelled) { Sound.stopMusic(); return; } // anulowano w trakcie wczytywania
    c.music = a > 0; // scena hymnu tylko, gdy hymn naprawdę gra
    await wait(a ? a * 1000 : LEG_PAUSE);
    c.fin = true;
  })();
  CO = c; return c;
}
// zatrzymuje hymn i anuluje ten, który dopiero ma wejść (Cancel, UNDO, skip, wyjście z meczu)
function cancelCheckoutAudio() {
  if (CO) { CO.cancelled = true; CO = null; }
  if (G && G.hold && G.hold.c) G.hold.c.cancelled = true;
  Sound.stopMusic(); FX.stop();
}
function releaseHold(h) { if (G.hold === h && $('gkp')) { G.hold = null; FX.stop(); renderGame(); scheduleBot(); } }
function skipHold() { if (G.hold) { const h = G.hold; cancelCheckoutAudio(); releaseHold(h); } }
// Odliczanie wyniku: szybko na początku, wolno pod koniec; im wyższa runda, tym bardziej liczba rośnie i dłużej liczy.
function animScore(k, from, to, pts) {
  const el0 = $('sc' + k); if (!el0) return;
  const tok = G.rt; // każde nowe rysowanie ekranu (UNDO, wpis) przerywa animację
  const dur = animDur(pts), peak = 1 + Math.min(pts, 180) / 180 * 0.7, t0 = performance.now();
  el0.textContent = from;
  if (el0.animate) el0.animate([{ transform: 'scale(1)' }, { transform: `scale(${peak})`, offset: .2 }, { transform: 'scale(1)' }], { duration: dur, easing: 'ease-out' });
  setTimeout(() => { const el = $('sc' + k); if (el && G.rt === tok) el.textContent = to; }, dur + 30); // pewny koniec
  const step = () => {
    const el = $('sc' + k); if (!el || G.rt !== tok) return;
    const t = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - t, 3); // ease-out: szybko → wolno
    el.textContent = Math.round(from - (from - to) * e);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function scheduleBot() {
  if (G.timer) return;
  const S = replay(G.M); if (S.done || pendingLegEnd(G.M, S) || curPlayer(S).bot == null) return;
  const M = G.M;
  G.timer = setTimeout(() => {
    G.timer = null; if (!G || G.M !== M || !$('gkp')) return;
    if ($('ov')) { scheduleBot(); return; }
    const S2 = replay(M); if (S2.done || pendingLegEnd(M, S2)) return;
    const p = curPlayer(S2); if (p.bot == null) return;
    const v = BOT.visit(S2.rem[S2.turn], p.bot);
    G.flash = `${pname(p, true)}: ${v.pts}`; commit(v);
  }, Store.settings().botDelay * 1000);
}
function legOverlay(L) {
  const M = G.M, w = M.sides[L.side].map(i => nameHTML(M.players[i])).join(' & ');
  const head = L.matchWon ? 'GAME SHOT AND THE MATCH!' : L.setWon ? 'GAME SHOT AND THE SET!' : 'GAME SHOT!';
  overlay(`<div class="gs">${head}</div><h2>${w}</h2><p class="center">Checkout <b>${L.checkout}</b> · ${L.darts} darts</p>
  <table class="tbl"><tr><th>Leg average</th><th></th></tr>${M.players.map((p, i) => `<tr><td>${nameHTML(p, true)}</td><td>${f2(L.legAvg[i])}</td></tr>`).join('')}</table>
  <div class="row"><button class="btn r" onclick="gUndo()">Undo</button><button class="btn g" onclick="${L.matchWon ? 'finishMatch()' : 'nextLeg()'}">${L.matchWon ? 'Summary ▶' : L.setWon ? 'Next set ▶' : 'Next leg ▶'}</button></div>`, true);
}
function nextLeg() { G.M.ack = G.M.visits.length; Store.saveCurrent(G.M); G.flash = ''; gameOn(); renderGame(); scheduleBot(); }
function finishMatch() {
  const rec = matchRecord(G.M, true); Store.addHistory(rec); Store.clearCurrent(); wakeOff();
  if (G.M.tour) tourMatchDone(G.M);
  summaryScreen(rec);
}
function gUndo() {
  if (G.input !== '') { G.input = ''; G.err = ''; renderGame(); return; }
  if (G.hold) { cancelCheckoutAudio(); G.hold = null; }
  if (G.timer) { clearTimeout(G.timer); G.timer = null; }
  const M = G.M; if (!M.visits.length) return;
  replay(M); // ustawia v.who
  let v; do { v = M.visits.pop(); } while (M.visits.length && M.players[v.who].bot != null);
  G.err = ''; G.flash = ''; Store.saveCurrent(M); renderGame(); scheduleBot();
}
function exitGame() {
  if (G.timer) { clearTimeout(G.timer); G.timer = null; }
  if (G.hold) { cancelCheckoutAudio(); G.hold = null; }
  overlay(`<h2>Leave match?</h2><button class="btn g" onclick="wakeOff();menu()">Save &amp; exit</button>
  <button class="btn r" onclick="abandonMatch()">Abandon match</button><button class="btn" onclick="closeOv();scheduleBot()">Cancel</button>`);
}
function abandonMatch() {
  confirmBox('Abandon this match? It stays in History as unfinished.', 'Abandon', () => {
    if (G.M.visits.length) Store.addHistory(matchRecord(G.M, false)); Store.clearCurrent(); menu();
  });
}

/* ---------- PODSUMOWANIE ---------- */
function summaryScreen(rec) {
  show(`<div class="top"><div class="ttl">Match summary</div></div>` + summaryHTML(rec) +
    (rec.mode === 'tournament' ? `<button class="btn g" onclick="tourBracket()">Tournament ▶</button>`
      : `<div class="row"><button class="btn g" onclick="rematch('${rec.id}')">Rematch</button><button class="btn" onclick="menu()">Menu</button></div>`));
}
function summaryHTML(r) {
  const P = r.players, many = P.length > 2, byDarts = Store.settings().coMethod === 'darts';
  const sideNm = k => r.sides[k].map(i => nameHTML(P[i], many)).join(' & ');
  const score = k => r.sets ? r.setsWon[k] : r.legsWon[k];
  const res = r.sides.length === 2
    ? `<div class="center" style="font-size:17px;margin-bottom:4px">${sideNm(0)} <b style="font-size:30px;color:#fff;margin:0 8px">${score(0)} : ${score(1)}</b> ${sideNm(1)}</div>`
    : `<table class="tbl">${r.sides.map((s, k) => `<tr><td>${k === r.winner ? '🏆 ' : ''}${sideNm(k)}</td><td><b>${score(k)}</b></td></tr>`).join('')}</table>`;
  const sub = `${r.game} · ${(() => { const lg = legsFirstTo(r) ? `first to ${r.legs}` : `best of ${r.legs}`;
    return r.sets ? `First to ${r.sets} sets, legs ${lg}` : `Legs ${lg}`; })()} · ${fmtDate(r.date)}`;
  const row = (label, f) => `<tr><td>${label}</td>${P.map(p => `<td>${f(p)}</td>`).join('')}</tr>`;
  return `<div class="gs">${r.finished ? 'MATCH OVER' : 'UNFINISHED MATCH'}</div>${res}<p class="center mut">${sub}</p>
  <div style="overflow-x:auto"><table class="tbl"><tr><th></th>${P.map(p => `<th>${nameHTML(p, true)}</th>`).join('')}</tr>
  ${row('Average', p => f2(avg3(p.pts, p.darts)))}${row('First 9 avg', p => f2(avg3(p.f9pts, p.f9darts)))}
  ${row('Legs won', p => p.legsWon)}${row('Best leg', p => p.bestLeg ? p.bestLeg + ' darts' : '–')}
  ${row('Highest score', p => p.hi || '–')}${row('Highest checkout', p => p.coList.length ? Math.max(...p.coList) : '–')}
  ${row('Checkout', p => pct(p.coHit, byDarts ? p.coAttD : p.coAttR))}${row('Darts thrown', p => p.darts)}
  <tr class="sep"><td colspan="${P.length + 1}"></td></tr>
  ${BUCKETS.map((b, k) => row(b[2], p => p.b[k])).join('')}</table></div>`;
}
function rematch(id) {
  const r = Store.history().find(x => x.id === id); if (!r) return menu();
  SU = { mode: r.mode, game: r.game, sets: r.sets, legs: r.legs, sides: r.sides,
    players: r.players.map(p => ({ name: p.name, pid: p.pid, bot: p.bot, country: p.country, first: p.first, last: p.last })) };
  bullupStart();
}

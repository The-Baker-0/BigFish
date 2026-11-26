// Logika meczu X01 (501/301, double out).
// Stan meczu jest zawsze odtwarzany z listy rund (visits) → cofanie = usunięcie ostatniej rundy.

const IMPOSSIBLE = new Set([163, 166, 169, 172, 173, 175, 176, 178, 179]);
const BUCKETS = [[180, 180, '180'], [170, 179, '170–179'], [160, 169, '160–169'], [140, 159, '140–159'], [120, 139, '120–139'], [100, 119, '100–119']];
const toWin = n => Math.floor(n / 2) + 1;
// Multiplayer: legi „first to” (5 → kto pierwszy ma 5, reszta np. 4/3/3); pozostałe tryby: „best of”
const legsFirstTo = M => M.mode === 'multi';
const legTarget = M => legsFirstTo(M) ? M.legs : toWin(M.legs);

// Sprawdza wpis s przy reszcie r. Zwraca komunikat błędu albo null.
function validateScore(r, s) {
  if (!Number.isInteger(s) || s < 0) return 'Enter a score';
  if (s > 180) return 'Max 180';
  if (IMPOSSIBLE.has(s)) return s + ' is not possible with 3 darts';
  if (s > r) return 'Too much. Bust? Enter 0';
  if (r - s === 1) return "Can't leave 1. Bust? Enter 0";
  if (s === r && !canFinish(r)) return r + " can't be checked out";
  return null;
}

function newPlayerStats() {
  return { pts: 0, darts: 0, f9pts: 0, f9darts: 0, hi: 0, b: [0, 0, 0, 0, 0, 0], coAttR: 0, coAttD: 0, coHit: 0, coList: [],
    bestLeg: 0, legsWon: 0, legsLost: 0, n9: 0, last: null, legPts: 0, legDarts: 0, legVisits: 0 };
}

// M: { mode, game, sets, legs, players:[{name,pid,bot,country,first,last}], sides:[[playerIdx,...],...], visits:[{pts,darts,dd}] }
function replay(M) {
  const nS = M.sides.length;
  const S = {
    rem: Array(nS).fill(M.game), legs: Array(nS).fill(0), sets: Array(nS).fill(0),
    legNo: 0, setNo: 0, legInSet: 0, turn: 0, ptr: Array(nS).fill(0), legDarts: Array(nS).fill(0),
    ps: M.players.map(newPlayerStats), done: false, winner: -1, lastLegEnd: null, starter: 0
  };
  M.visits.forEach((v, i) => {
    const s = S.turn, p = M.sides[s][S.ptr[s]], st = S.ps[p], r = S.rem[s];
    v.who = p;
    if (canFinish(r)) { st.coAttR++; st.coAttD += v.dd || 0; }
    st.pts += v.pts; st.darts += v.darts; st.last = v.pts;
    st.legPts += v.pts; st.legDarts += v.darts; st.legVisits++;
    if (st.legVisits <= 3) { st.f9pts += v.pts; st.f9darts += v.darts; }
    if (v.pts > st.hi) st.hi = v.pts;
    BUCKETS.forEach((b, k) => { if (v.pts >= b[0] && v.pts <= b[1]) st.b[k]++; });
    S.legDarts[s] += v.darts;
    S.rem[s] = r - v.pts;
    S.ptr[s] = (S.ptr[s] + 1) % M.sides[s].length;
    if (S.rem[s] !== 0) { S.turn = (s + 1) % nS; return; }
    // leg wygrany
    st.coHit++; st.coList.push(r);
    const darts = S.legDarts[s];
    if (darts === 9 && M.game === 501) st.n9++; // nine-darter (zaliczany zamykającemu)
    M.sides.forEach((side, k) => side.forEach(pi => {
      if (k === s) { S.ps[pi].legsWon++; if (!S.ps[pi].bestLeg || darts < S.ps[pi].bestLeg) S.ps[pi].bestLeg = darts; }
      else S.ps[pi].legsLost++;
    }));
    S.legs[s]++;
    let setWon = false, matchWon = false;
    if (M.sets > 0) {
      // sety: first to (5 → do 5 wygranych); legi: best of (bo5 → do 3), w Multiplayer first to
      if (S.legs[s] >= legTarget(M)) { S.sets[s]++; setWon = true; if (S.sets[s] >= M.sets) matchWon = true; }
    } else if (S.legs[s] >= legTarget(M)) matchWon = true;
    S.lastLegEnd = {
      side: s, player: p, checkout: r, darts, setWon, matchWon, visit: i,
      legAvg: S.ps.map(x => x.legDarts ? x.legPts / x.legDarts * 3 : 0)
    };
    if (matchWon) { S.done = true; S.winner = s; return; }
    if (setWon) { S.legs.fill(0); S.setNo++; S.legInSet = 0; } else S.legInSet++;
    S.legNo++;
    S.rem.fill(M.game); S.legDarts.fill(0);
    S.ps.forEach(x => { x.legPts = 0; x.legDarts = 0; x.legVisits = 0; });
    S.starter = S.legNo % nS; S.turn = S.starter;
  });
  return S;
}

// Czy po ostatniej rundzie czeka okno końca lega (jeszcze niepotwierdzone)?
function pendingLegEnd(M, S) {
  return S.lastLegEnd && S.lastLegEnd.visit === M.visits.length - 1 && M.ack !== M.visits.length ? S.lastLegEnd : null;
}

const avg3 = (pts, darts) => darts ? pts / darts * 3 : 0;

// Zapis do historii po meczu (albo przerwanego).
function matchRecord(M, finished) {
  const S = replay(M);
  return {
    id: M.id, kind: 'match', mode: M.mode, game: M.game, sets: M.sets, legs: M.legs, date: M.created,
    m: finished ? undefined : JSON.parse(JSON.stringify(M)), // pełny stan meczu → Resume z historii
    finished, winner: finished ? S.winner : -1, setsWon: S.sets, legsWon: S.legs, sides: M.sides,
    players: M.players.map((pl, i) => {
      const st = S.ps[i];
      return { name: pl.name, pid: pl.pid || null, bot: pl.bot, country: pl.country, first: pl.first, last: pl.last,
        pts: st.pts, darts: st.darts, f9pts: st.f9pts, f9darts: st.f9darts, hi: st.hi, b: st.b,
        coAttR: st.coAttR, coAttD: st.coAttD, coHit: st.coHit, coList: st.coList, bestLeg: st.bestLeg,
        legsWon: st.legsWon, legsLost: st.legsLost, n9: st.n9 };
    })
  };
}

if (typeof module !== 'undefined') module.exports = { validateScore, replay, pendingLegEnd, matchRecord, toWin, legsFirstTo, BUCKETS, avg3 };

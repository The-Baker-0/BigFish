// Silnik bota przeniesiony z tarcza-501 (skalibrowany).
// Bot celuje w pole tarczy, lotka ląduje z losowym rozrzutem (sigma w mm), więc zdarzają się też słabe rundy.
const BOT = (() => {
  const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const RB = { bull: 6.35, outer: 15.9, tIn: 99, tOut: 107, dIn: 162, dOut: 170 };
  // poziomy 1–5 → średnia z całego lega (z kończeniem na double) ok. 32 / 43 / 59 / 79 / 102 (skalibrowane w Node)
  const SIGMA = [24.4, 18, 13.4, 9.3, 6.2];
  const sc = d => d.m * d.n;

  function hitAt(x, y) {
    const r = Math.hypot(x, y);
    if (r <= RB.bull) return { m: 2, n: 25 };
    if (r <= RB.outer) return { m: 1, n: 25 };
    if (r > RB.dOut) return { m: 0, n: 0 };
    let a = Math.atan2(x, y) * 180 / Math.PI; a = (a + 360 + 9) % 360;
    const n = ORDER[Math.floor(a / 18) % 20];
    if (r >= RB.tIn && r <= RB.tOut) return { m: 3, n };
    if (r >= RB.dIn) return { m: 2, n };
    return { m: 1, n };
  }
  function aimPoint(d) {
    if (d.n === 25 || d.m === 0) return { x: 0, y: 0 };
    const a = ORDER.indexOf(d.n) * 18 * Math.PI / 180;
    const r = d.m === 3 ? 103 : d.m === 2 ? 166 : 134;
    return { x: r * Math.sin(a), y: r * Math.cos(a) };
  }
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function throwAt(aim, sigma) { const p = aimPoint(aim); return hitAt(p.x + gauss() * sigma, p.y + gauss() * sigma); }

  const ALL = []; for (let n = 20; n >= 1; n--) ALL.push({ m: 3, n }, { m: 1, n }, { m: 2, n }); ALL.push({ m: 1, n: 25 }, { m: 2, n: 25 });
  function dartCost(d) { if (d.n === 25) return d.m === 2 ? 3 : 2.5; if (d.m === 3) return d.n >= 19 ? 1.5 : d.n >= 15 ? 2 : 2.6; if (d.m === 2) return 3; return d.n >= 10 ? 1 : 1.3; }
  const FIN_PREF = { 20: 0, 16: 0, 18: .4, 10: .4, 8: .5, 12: .5, 14: .7, 6: .8, 4: .9, 2: 1 };
  function finCost(d) { if (d.n === 25) return 2.5; if (d.n in FIN_PREF) return FIN_PREF[d.n]; return d.n === 1 ? 3 : 1.5; }
  const BY_D = {}; for (const d of ALL) { const s = sc(d); if (d.m === 2) (BY_D[s] = BY_D[s] || []).push(d); }
  const memo = new Map();
  function checkout(r, darts) {
    if (r <= 0 || darts <= 0 || r > 170) return null;
    const key = r * 10 + darts; if (memo.has(key)) return memo.get(key);
    const P = 1.2; let best = null, bc = Infinity;
    const tryFin = (rest, pre, base) => { const l = BY_D[rest]; if (!l) return; for (const f of l) { const c = base + finCost(f); if (c < bc) { bc = c; best = [...pre, f]; } } };
    tryFin(r, [], P);
    if (darts >= 2) for (const a of ALL) {
      const ra = r - sc(a); if (ra < 1) continue; tryFin(ra, [a], dartCost(a) + 2 * P);
      if (darts >= 3) for (const b of ALL) { const rb = ra - sc(b); if (rb < 1) continue; tryFin(rb, [a, b], dartCost(a) + dartCost(b) + 3 * P); }
    }
    memo.set(key, best); return best;
  }
  function aim(r, left) {
    const co = checkout(r, left); if (co) return co[0];
    if (r >= 100) return { m: 3, n: 20 };
    let best = { m: 3, n: 20 }, bc = Infinity;
    for (const a of ALL) {
      const rest = r - sc(a); if (rest < 2) continue;
      const q = checkout(rest, 1) ? 0 : checkout(rest, 2) ? 3 : checkout(rest, 3) ? 6 : 10;
      const c = q + dartCost(a); if (c < bc) { bc = c; best = a; }
    }
    return best;
  }
  const onDouble = r => (r <= 40 && r % 2 === 0) || r === 50;

  // Jedna runda bota (double out). Zwraca { pts, darts, dd } jak wpis człowieka.
  function visit(rem, level) {
    let r = rem, dd = 0;
    for (let i = 0; i < 3; i++) {
      if (onDouble(r)) dd++;
      const d = throwAt(aim(r, 3 - i), SIGMA[level]);
      const nr = r - sc(d);
      if (nr < 0 || nr === 1 || (nr === 0 && d.m !== 2)) return { pts: 0, darts: 3, dd }; // bust
      if (nr === 0) return { pts: rem, darts: i + 1, dd };
      r = nr;
    }
    return { pts: rem - r, darts: 3, dd };
  }
  // Rzut o kolejność: suma 3 lotek w T20
  function bullup(level) { let s = 0; for (let i = 0; i < 3; i++) s += sc(throwAt({ m: 3, n: 20 }, SIGMA[level])); return s; }

  return { visit, bullup, SIGMA };
})();

if (typeof module !== 'undefined') module.exports = { BOT };

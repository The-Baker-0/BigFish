// Animacje na cały ekran (180, 170 „The Big Fish”). Bez własnego okna: przyciemniony ekran gry + scena SVG.
// Wszystko z czarnymi obwódkami. Zamykane dotknięciem albo same. Podgląd: kolory/animacje.html.
const FX = (() => {
  const R = '#e10600', G = '#00843d', T = '#f5deb3', B = '#151515', K = '#000', GOLD = '#e8c66a', W = '#f2f0eb';
  const css = `
  .fx{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.6);overflow:hidden;cursor:pointer;animation:fxIn .2s ease-out}
  .fx.out{animation:fxOut .35s ease-in forwards}
  .fx canvas,.fx svg.sc{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  .fx svg.sc{overflow:visible}
  @keyframes fxIn{from{opacity:0}to{opacity:1}} @keyframes fxOut{to{opacity:0}}
  :is(.fx,.fxs) text{font-family:system-ui,Arial,sans-serif;font-weight:900;paint-order:stroke fill;stroke:#000;stroke-linejoin:round}
  :is(.fx,.fxs) .pop{transform-box:fill-box;transform-origin:center;animation:fxPop .8s cubic-bezier(.2,1.6,.4,1) both}
  :is(.fx,.fxs) .rise{transform-box:fill-box;transform-origin:center;animation:fxRise .5s ease-out both}
  @keyframes fxPop{0%{transform:scale(.1) rotate(-12deg);opacity:0}55%{transform:scale(1.25) rotate(3deg);opacity:1}
    75%{transform:scale(.95)}100%{transform:scale(1)}}
  @keyframes fxRise{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
  :is(.fx,.fxs) .board{transform-box:fill-box;transform-origin:center;animation:fxIn .3s ease-out both}
  :is(.fx,.fxs) .dart{animation:fxFly .32s cubic-bezier(.3,.7,.4,1) both}
  @keyframes fxFly{from{transform:translate(var(--fx),var(--fy));opacity:0}15%{opacity:1}to{transform:none;opacity:1}}
  :is(.fx,.fxs) .wave1{animation:fxWave 2.4s ease-in-out infinite alternate}:is(.fx,.fxs) .wave2{animation:fxWave 1.9s ease-in-out infinite alternate-reverse}
  @keyframes fxWave{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
  :is(.fx,.fxs) .pull{animation:fxPull 1.5s cubic-bezier(.3,.9,.35,1) both}
  @keyframes fxPull{from{transform:translateY(420px)}to{transform:none}}
  :is(.fx,.fxs) .swing{transform-box:view-box;transform-origin:150px 118px;animation:fxSwing 1.6s 1.3s ease-in-out infinite alternate}
  @keyframes fxSwing{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
  .fx.dark{background:rgba(0,0,0,.85)}
  :is(.fx,.fxs) .unroll{transform-box:fill-box;transform-origin:center;animation:fxUnroll .45s cubic-bezier(.2,1.4,.4,1) both}
  @keyframes fxUnroll{from{transform:scaleX(0)}to{transform:none}}
  :is(.fx,.fxs) .up{animation:fxUp 1.1s cubic-bezier(.2,1.25,.4,1) both} @keyframes fxUp{from{transform:translateY(520px)}to{transform:none}}
  :is(.fx,.fxs) .spin{transform-box:fill-box;transform-origin:center;animation:fxSpin 12s linear infinite} @keyframes fxSpin{to{transform:rotate(360deg)}}
  :is(.fx,.fxs) .beam{transform-box:view-box;animation:fxBeam ease-in-out infinite alternate}
  @keyframes fxBeam{from{transform:rotate(-26deg)}to{transform:rotate(26deg)}}
  :is(.fx,.fxs) .sway{transform-box:fill-box;transform-origin:50% 100%;animation:fxSway .94s ease-in-out infinite alternate}
  @keyframes fxSway{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}
  :is(.fx,.fxs) .eq{transform-box:fill-box;transform-origin:50% 100%;animation:fxEq ease-in-out infinite alternate}
  @keyframes fxEq{from{transform:scaleY(.12)}to{transform:scaleY(1)}}
  :is(.fx,.fxs) .chase{animation:fxChase ease-in-out infinite both} @keyframes fxChase{0%,100%{opacity:.3}50%{opacity:1}}
  :is(.fx,.fxs) .glow{animation:fxGlow .47s ease-in-out infinite alternate} @keyframes fxGlow{from{opacity:.08}to{opacity:.3}}
  :is(.fx,.fxs) .note{animation:fxNote linear infinite both}
  @keyframes fxNote{0%{transform:translate(0,0);opacity:0}15%{opacity:1}50%{transform:translate(14px,-190px)}80%{opacity:1}100%{transform:translate(-6px,-380px);opacity:0}}
  :is(.fx,.fxs) .blink{animation:fxBlink 1.6s ease-out infinite both} @keyframes fxBlink{0%,70%,100%{opacity:0}75%{opacity:1}}
  .fxs{position:fixed;left:50%;top:44%;width:min(100vw,460px);transform:translate(-50%,-50%);z-index:45;pointer-events:none;animation:fxIn .15s}
  .fxs.out{animation:fxOut .3s ease-in forwards} .fxs svg{display:block;width:100%;height:auto;overflow:visible}
  :is(.fx,.fxs) .jit{transform-box:fill-box;transform-origin:center;animation:fxJit .5s .25s both}
  @keyframes fxJit{0%{transform:scale(1.6);opacity:0}30%{transform:scale(1);opacity:1}45%,75%{transform:translateX(-6px) rotate(-2deg)}60%,90%{transform:translateX(6px) rotate(2deg)}100%{transform:none}}
  :is(.fx,.fxs) .crack{stroke-dasharray:400;stroke-dashoffset:400;animation:fxCrack .25s .3s ease-out forwards} @keyframes fxCrack{to{stroke-dashoffset:0}}
  .shake{animation:shake .45s}
  @keyframes shake{10%,50%,90%{transform:translate(-7px,3px)}30%,70%{transform:translate(7px,-3px)}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* --- elementy rysunku --- */
  const P = (a, r) => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r];
  const seg = (r1, r2, a1, a2, f) => { const [a, b] = P(a1, r2), [c, d] = P(a2, r2), [e, g] = P(a2, r1), [h, k] = P(a1, r1);
    return `<path d="M${a},${b}A${r2},${r2} 0 0 1 ${c},${d}L${e},${g}A${r1},${r1} 0 0 0 ${h},${k}Z" fill="${f}" stroke="#000" stroke-width=".6"/>`; };
  function board(r) { // tarcza o promieniu r, środek w (0,0)
    let s = `<circle r="${r * 1.12}" fill="#000"/>`;
    for (let i = 0; i < 20; i++) { const a1 = -99 + i * 18, a2 = a1 + 18, o = i % 2;
      s += seg(r * .92, r, a1, a2, o ? G : R) + seg(r * .62, r * .92, a1, a2, o ? T : B) + seg(r * .55, r * .62, a1, a2, o ? G : R) + seg(r * .1, r * .55, a1, a2, o ? T : B); }
    return s + `<circle r="${r * .1}" fill="${G}" stroke="#000"/><circle r="${r * .045}" fill="${R}" stroke="#000"/>`;
  }
  const dart = (x, y, rot, s) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">
    <path d="M0,0 L16,-2.6 L16,2.6Z" fill="#cfcfcf" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="15" y="-5.5" width="28" height="11" rx="4" fill="${T}" stroke="${K}" stroke-width="2.5"/>
    ${[22, 29, 36].map(v => `<line x1="${v}" y1="-5" x2="${v}" y2="5" stroke="${K}" stroke-width="2.5"/>`).join('')}
    <rect x="43" y="-2.8" width="16" height="5.6" fill="#555" stroke="${K}" stroke-width="2"/>
    <path d="M54,0 L72,-16 Q78,-17 80,-12 L70,0Z" fill="${R}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M54,0 L72,16 Q78,17 80,12 L70,0Z" fill="${G}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/></g>`;
  const fish = (txt) => `<path d="M-30,0 Q-10,-19 16,-6 L34,-17 L29,0 L34,17 L16,6 Q-10,19 -30,0Z" fill="${G}" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-8,-12 L3,-21 L7,-10Z" fill="${R}" stroke="#000" stroke-width="2"/><circle cx="-19" cy="-3" r="3.4" fill="${W}" stroke="#000"/>
    <circle cx="-19.5" cy="-3" r="1.6" fill="#000"/>${txt ? `<text x="2" y="4.5" font-size="11" fill="${W}" stroke-width="2.4" text-anchor="middle">${txt}</text>` : ''}`;

  /* --- warstwa, zamykanie, iskry --- */
  let layer = null, timer = null, raf = 0, queue = [];
  function clear() { if (layer) { layer.remove(); layer = null; } clearTimeout(timer); cancelAnimationFrame(raf); }
  // koniec animacji (czas minął albo dotknięcie) → następna z kolejki
  function close() { clear(); const n = queue.shift(); if (n) n(); }
  // kolejka animacji jedna po drugiej: run([() => FX.s170(), () => FX.leg(info), …])
  function run(list) { clear(); queue = list.slice(1); if (list[0]) list[0](); }
  function stop() { queue = []; clear(); }
  function base(ms, svg) {
    clear();
    layer = document.createElement('div'); layer.className = 'fx'; layer.onclick = close;
    layer.innerHTML = `<svg class="sc" viewBox="0 0 400 700" preserveAspectRatio="xMidYMid meet">${svg}</svg>`;
    document.body.appendChild(layer);
    const me = layer;
    timer = setTimeout(() => { if (layer === me) { me.classList.add('out'); setTimeout(() => { if (layer === me) close(); }, 350); } }, ms);
    return layer;
  }
  // punkt sceny (400×700) → piksele ekranu
  function pt(x, y) { const s = Math.min(innerWidth / 400, innerHeight / 700); return [(innerWidth - 400 * s) / 2 + x * s, (innerHeight - 700 * s) / 2 + y * s, s]; }
  // bursts: [{x,y (scena), n, colors, speed, up, delay}] – kolorowe kulki z czarną obwódką
  function particles(L, bursts, ms) {
    const cv = document.createElement('canvas'); L.appendChild(cv);
    const Wd = cv.width = innerWidth, Hd = cv.height = innerHeight, c = cv.getContext('2d'), Ps = [];
    bursts.forEach(b => { const [x, y, s] = pt(b.x, b.y);
      for (let i = 0; i < b.n; i++) {
        const a = b.up ? -Math.PI / 2 + (Math.random() - .5) * 1.5 : Math.random() * Math.PI * 2, v = b.speed * s * (.35 + Math.random() * .9);
        Ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (2.5 + Math.random() * 3.5) * Math.max(s, .8), col: b.colors[i % b.colors.length], d: b.delay || 0 });
      } });
    const t0 = performance.now();
    const step = () => {
      const t = performance.now() - t0; if (!layer || t > ms) { cv.remove(); return; }
      c.clearRect(0, 0, Wd, Hd); c.lineWidth = 1.5; c.strokeStyle = '#000';
      Ps.forEach(p => { if (t < p.d) return;
        p.vy += .25; p.vx *= .985; p.x += p.vx; p.y += p.vy;
        c.globalAlpha = Math.max(0, 1 - (t - p.d) / (ms - p.d)); c.fillStyle = p.col;
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); c.stroke(); });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function shake() { const a = document.getElementById('app'); if (!a) return; a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); }

  /* --- 180: tarcza, 3 lotki po kolei w T20, potem „180” --- */
  function s180() {
    const cx = 200, cy = 212, r = 145, t20y = cy - r * .585; // środek pola T20 (piórka lotek mieszczą się nad tarczą)
    const hit = [0, .38, .76]; // kiedy wbija się każda lotka (s)
    // lotki: grot w dół (wbity w T20), piórka u góry; lewa odchylona w lewo, środkowa pionowo, prawa w prawo; lecą z góry wzdłuż osi
    const darts = [[-13, -112], [0, -90], [13, -68]].map(([dx, rot], i) => {
      const a = rot * Math.PI / 180, fx = Math.round(Math.cos(a) * 650), fy = Math.round(Math.sin(a) * 650);
      return `<g class="dart" style="animation-delay:${hit[i]}s;--fx:${fx}px;--fy:${fy}px">${dart(cx + dx, t20y, rot, 1.2)}</g>`;
    }).join('');
    const L = base(3800, `<g class="board" transform="translate(${cx},${cy})">${board(r)}</g>${darts}
      <text class="pop" style="animation-delay:1.15s" x="200" y="510" font-size="150" fill="${W}" stroke-width="10" text-anchor="middle">180</text>
      <text class="pop" style="animation-delay:1.45s" x="200" y="563" font-size="24" fill="${GOLD}" stroke-width="7" text-anchor="middle" letter-spacing="2">ONE HUNDRED AND EIGHTY!</text>`);
    particles(L, [
      ...hit.map(h => ({ x: cx, y: t20y, n: 18, colors: [R, G, W], speed: 7, delay: h * 1000 + 300 })), // trafienia
      { x: 200, y: 455, n: 120, colors: [R, G, W, GOLD], speed: 15, delay: 1250 }                         // wybuch przy „180”
    ], 3600);
    setTimeout(shake, 1300);
  }

  /* --- 170: wędka odchyla się w prawo, zarzuca w lewo, przyciąga rybę spoza ekranu (wyskakuje z wody) --- */
  function s170() {
    const BX = 392, BY = 690, TX0 = 150, TY0 = 118, FS = 2.6; // podstawa i czubek wędki, skala ryby
    const svg = `
      <g id="fxRod"><path d="M${BX},${BY} Q370,330 ${TX0},${TY0}" fill="none" stroke="#000" stroke-width="13" stroke-linecap="round"/>
      <path d="M${BX},${BY} Q370,330 ${TX0},${TY0}" fill="none" stroke="${T}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="378" cy="560" r="17" fill="${R}" stroke="#000" stroke-width="4"/><circle cx="378" cy="560" r="5" fill="#000"/></g>
      <line id="fxL1" stroke="#000" stroke-width="4" stroke-linecap="round"/><line id="fxL2" stroke="${W}" stroke-width="1.8" stroke-linecap="round"/>
      <g id="fxFish">${fish('170')}</g>
      <g class="wave2"><path d="M-40,575 q25,-16 50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 V720 H-40Z" fill="#2f7fc4" stroke="#000" stroke-width="4"/></g>
      <g class="wave1"><path d="M-40,605 q25,-14 50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 V720 H-40Z" fill="#1d5a96" stroke="#000" stroke-width="4"/></g>
      <text class="pop" style="animation-delay:1.45s" x="200" y="455" font-size="52" fill="${GOLD}" stroke-width="8" text-anchor="middle">THE BIG FISH!</text>
      <text class="pop" style="animation-delay:1.75s" x="200" y="500" font-size="24" fill="${W}" stroke-width="7" text-anchor="middle" letter-spacing="2">170 CHECKOUT</text>`;
    const L = base(4200, svg);
    const $ = id => L.querySelector('#' + id), rod = $('fxRod'), l1 = $('fxL1'), l2 = $('fxL2'), fsh = $('fxFish');
    const ease = t => 1 - Math.pow(1 - t, 3), lerp = (a, b, t) => a + (b - a) * t, cl = t => Math.max(0, Math.min(1, t));
    // kąt wędki (stopnie, + = w prawo) w czasie
    // oś czasu (ms): 0–350 odchylenie w prawo, 350–600 zarzut w lewo, 600–750 haczyk leci w wodę,
    // 750–1450 mocne przyciągnięcie ryby wysokim łukiem, potem ryba wisi i się kołysze
    const rodAng = t => t < 350 ? lerp(0, 20, ease(t / 350)) : t < 600 ? lerp(20, -18, ease((t - 350) / 250))
      : t < 800 ? lerp(-18, -4, ease((t - 600) / 200)) : t < 1450 ? lerp(-4, 9, ease((t - 800) / 650)) // wędka szarpie przy przyciąganiu
      : t < 2300 ? 9 * (1 - ease((t - 1450) / 850)) + Math.sin((t - 1450) / 110) * 3 * (1 - (t - 1450) / 850) : 0;
    const tipAt = a => { const r = a * Math.PI / 180, dx = TX0 - BX, dy = TY0 - BY;
      return [BX + dx * Math.cos(r) - dy * Math.sin(r), BY + dx * Math.sin(r) + dy * Math.cos(r)]; };
    // gdzie jest haczyk (pysk ryby): przy czubku → wyrzucony w lewo poza ekran → w wodzie → przyciągany pod czubek
    const hook = (t, tip) => {
      if (t < 600) return [tip[0], tip[1] + 30];
      if (t < 750) { const k = ease((t - 600) / 150); return [lerp(tip[0], -140, k), lerp(tip[1] + 30, 640, k)]; }
      const hang = [tip[0] + Math.sin(t / 240) * 12 * cl((t - 1450) / 300), tip[1] + 105]; // krótka żyłka: ryba wisi nad napisem
      const k = ease(cl((t - 750) / 700));
      // wysoki, mocny łuk: z wody (lewo, poza ekranem) w górę i do czubka
      return [lerp(-140, hang[0], k), lerp(640, hang[1], k) - Math.sin(k * Math.PI) * 300];
    };
    let splashed = false;
    const t0 = performance.now();
    const frame = () => {
      if (!layer || layer !== L) return;
      const t = performance.now() - t0, a = rodAng(t), tip = tipAt(a), h = hook(t, tip);
      rod.setAttribute('transform', `rotate(${a} ${BX} ${BY})`);
      [l1, l2].forEach(l => { l.setAttribute('x1', tip[0]); l.setAttribute('y1', tip[1]); l.setAttribute('x2', h[0]); l.setAttribute('y2', h[1]); });
      // ryba głową (pyskiem) w stronę czubka wędki; widoczna od momentu przyciągania
      const ang = Math.atan2(tip[1] - h[1], tip[0] - h[0]) * 180 / Math.PI + 180, rr = ang * Math.PI / 180;
      const fx = h[0] + 30 * FS * Math.cos(rr), fy = h[1] + 30 * FS * Math.sin(rr);
      fsh.setAttribute('transform', `translate(${fx},${fy}) rotate(${ang}) scale(${FS})`);
      fsh.style.opacity = t < 750 ? 0 : 1;
      if (!splashed && t > 820) { splashed = true; particles(L, [{ x: 40, y: 585, n: 70, colors: ['#ffffff', '#9fd0ff', '#2f7fc4'], speed: 16, up: true }], 1800); }
      if (t < 4200) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    particles(L, [{ x: 200, y: 430, n: 90, colors: [GOLD, W, G, R], speed: 13, delay: 1450 }], 4000); // błysk przy napisie
    setTimeout(shake, 1450);
  }

  // napis w 3 kolorach: czerwony i zielony cień przesunięty po skosie + kolor główny, wszystko z czarną obwódką
  const txt3 = (x, y, size, text, fill, delay, sw, off) => `<g class="pop" style="animation-delay:${delay}s">
    <text x="${x + off}" y="${y + off}" font-size="${size}" fill="${R}" stroke-width="${sw}" text-anchor="middle">${text}</text>
    <text x="${x - off}" y="${y - off}" font-size="${size}" fill="${G}" stroke-width="${sw}" text-anchor="middle">${text}</text>
    <text x="${x}" y="${y}" font-size="${size}" fill="${fill}" stroke-width="${sw}" text-anchor="middle">${text}</text></g>`;

  /* --- Nine-darter: tarcza z 3 lotkami u góry, wielka „9”, napisy, fajerwerki --- */
  function s9() {
    const cx = 200, cy = 150, r = 82, t20y = cy - r * .585;
    const darts = [[-8, -112], [0, -90], [8, -68]].map(([dx, rot], i) => {
      const a = rot * Math.PI / 180;
      return `<g class="dart" style="animation-delay:${.15 + i * .2}s;--fx:${Math.round(Math.cos(a) * 500)}px;--fy:${Math.round(Math.sin(a) * 500)}px">${dart(cx + dx, t20y, rot, .75)}</g>`;
    }).join('');
    const L = base(5200, `<g class="board" transform="translate(${cx},${cy})">${board(r)}</g>${darts}
      ${txt3(200, 430, 230, '9', GOLD, .8, 12, 7)}
      ${txt3(200, 505, 44, 'NINE-DARTER!', W, 1.3, 7, 3)}
      ${txt3(200, 548, 22, 'THE PERFECT LEG', GOLD, 1.7, 4, 1.5)}`);
    const cols = [GOLD, W, R, G];
    particles(L, [
      { x: 200, y: 360, n: 140, colors: cols, speed: 16, delay: 850 },
      { x: 70, y: 150, n: 70, colors: cols, speed: 11, delay: 1300 }, { x: 330, y: 170, n: 70, colors: cols, speed: 11, delay: 1700 },
      { x: 90, y: 600, n: 70, colors: cols, speed: 11, delay: 2100 }, { x: 310, y: 590, n: 70, colors: cols, speed: 11, delay: 2500 },
      { x: 200, y: 470, n: 120, colors: cols, speed: 15, delay: 3000 }
    ], 5000);
    setTimeout(shake, 900); setTimeout(shake, 3050);
  }
  /* --- wspólne: zwycięzca (flaga + imię), kafelki statystyk, konfetti --- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const f2 = v => v == null || isNaN(v) ? '–' : Number(v).toFixed(2);
  const nsz = (n, max) => Math.min(max, Math.floor(350 / (.6 * Math.max(1, String(n).length))));
  const flagG = (code, x, y, sc) => typeof FLAG_SVG !== 'undefined' && FLAG_SVG[code] ? `<g transform="translate(${x},${y}) scale(${sc})">
    <svg width="30" height="20" viewBox="0 0 30 20">${FLAG_SVG[code]}</svg><rect width="30" height="20" fill="none" stroke="#000" stroke-width="${3 / sc}"/></g>` : '';
  const box = (x, y, w, label, val, col, d) => `<g class="pop" style="animation-delay:${d}s">
    <rect x="${x}" y="${y}" width="${w}" height="96" rx="16" fill="#262626" stroke="#000" stroke-width="4"/>
    <text x="${x + w / 2}" y="${y + 30}" font-size="16" fill="#aaa" stroke-width="0" text-anchor="middle" letter-spacing="2">${label}</text>
    <text x="${x + w / 2}" y="${y + 78}" font-size="44" fill="${col}" stroke-width="9" text-anchor="middle">${val}</text></g>`;
  // spadające kolorowe paski z czarną obwódką
  function confetti(L, ms, delay) {
    const cv = document.createElement('canvas'); L.appendChild(cv);
    const Wd = cv.width = innerWidth, Hd = cv.height = innerHeight, c = cv.getContext('2d'), s = pt(0, 0)[2], cols = [R, G, GOLD, W];
    const Ps = Array.from({ length: 90 }, (_, i) => ({ x: Math.random() * Wd, y: -Math.random() * Hd, vy: (1.6 + Math.random() * 2.4) * s,
      vx: (Math.random() - .5) * s, r: Math.random() * 6, vr: (Math.random() - .5) * .2, w: (7 + Math.random() * 5) * s, h: 4.5 * s, col: cols[i % 4] }));
    const t0 = performance.now();
    const step = () => {
      const t = performance.now() - t0; if (layer !== L || t > ms) return;
      c.clearRect(0, 0, Wd, Hd);
      if (t > delay) { c.lineWidth = 1.5; c.strokeStyle = '#000'; c.globalAlpha = Math.min(1, (ms - t) / 600);
        Ps.forEach(p => { p.y += p.vy; p.x += p.vx + Math.sin((t + p.r * 300) / 300) * .8 * s; p.r += p.vr;
          if (p.y > Hd + 20 && t < ms - 1500) p.y = -20;
          c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore(); }); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* --- Wygrany leg (pokazuje się zawsze, także gdy wygra rywal): wstęga, flaga, imię, lotki, średnia lega ---
     info = { name, country, darts, avg, title } (title np. 'LEG WON!' / 'SET WON!') */
  function leg(info) {
    const i = info || {}, n = esc(i.name);
    const L = base(3800, `
      <g class="unroll" style="animation-delay:.05s"><path d="M30,112 H370 L350,148 L370,184 H30 L50,148Z" fill="${G}" stroke="#000" stroke-width="5" stroke-linejoin="round"/>
        <text x="200" y="164" font-size="44" fill="${GOLD}" stroke-width="7" text-anchor="middle" letter-spacing="2">${esc(i.title || 'LEG WON!')}</text></g>
      <g class="pop" style="animation-delay:.35s">${flagG(i.country, 164, 222, 2.4)}</g>
      <text class="rise" style="animation-delay:.5s" x="200" y="330" font-size="${nsz(n, 42)}" fill="${W}" stroke-width="7" text-anchor="middle">${n}</text>
      ${box(40, 368, 150, 'DARTS', i.darts == null ? '–' : i.darts, W, .75)}
      ${box(210, 368, 150, 'AVERAGE', f2(i.avg), GOLD, .95)}`);
    particles(L, [{ x: 200, y: 148, n: 70, colors: [G, GOLD, W, R], speed: 12, delay: 250 },
      { x: 200, y: 416, n: 50, colors: [GOLD, W], speed: 10, delay: 1000 }], 3600);
  }

  const rays = Array.from({ length: 16 }, (_, k) => { const [a, b] = P(k * 22.5 - 5, 330), [c, d] = P(k * 22.5 + 5, 330);
    return `<path d="M0,0 L${a},${b} L${c},${d}Z" fill="${k % 2 ? GOLD : W}" opacity="${k % 2 ? .22 : .12}"/>`; }).join('');
  const handle = sx => `<path d="M${55 * sx},-58 Q${100 * sx},-52 ${84 * sx},-12 Q${72 * sx},12 ${38 * sx},14" fill="none" stroke="#000" stroke-width="13" stroke-linecap="round"/>
    <path d="M${55 * sx},-58 Q${100 * sx},-52 ${84 * sx},-12 Q${72 * sx},12 ${38 * sx},14" fill="none" stroke="${GOLD}" stroke-width="6" stroke-linecap="round"/>`;
  const trophy = `${handle(-1)}${handle(1)}
    <path d="M-58,-78 H58 Q58,14 0,34 Q-58,14 -58,-78Z" fill="${GOLD}" stroke="#000" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-42,-68 Q-44,0 -12,22" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>
    <rect x="-11" y="32" width="22" height="30" fill="${GOLD}" stroke="#000" stroke-width="4"/>
    <rect x="-40" y="60" width="80" height="16" rx="3" fill="${GOLD}" stroke="#000" stroke-width="4"/>
    <rect x="-54" y="75" width="108" height="24" rx="4" fill="${G}" stroke="#000" stroke-width="4"/>
    <g transform="translate(2,-30) scale(1.05)">${fish('')}</g>`;

  /* --- Wygrany mecz: puchar z rybą wjeżdża z dołu, promienie, WINNER!, wynik, lotki i średnia meczu, konfetti ---
     info = { name, country, score (np. '3 – 1'), darts, avg } */
  function match(info) {
    const i = info || {}, n = esc(i.name);
    const L = base(4000, `<g transform="translate(200,175)"><g class="spin">${rays}</g></g>
      <g class="up" style="animation-duration:.8s"><g transform="translate(200,175)">${trophy}</g></g>
      ${txt3(200, 358, 58, 'WINNER!', GOLD, .6, 9, 4)}
      <g class="pop" style="animation-delay:.85s">${flagG(i.country, 177.5, 380, 1.5)}</g>
      <text class="rise" style="animation-delay:.95s" x="200" y="456" font-size="${nsz(n, 38)}" fill="${W}" stroke-width="7" text-anchor="middle">${n}</text>
      ${i.score ? `<text class="pop" style="animation-delay:1.1s" x="200" y="502" font-size="36" fill="${W}" stroke-width="9" text-anchor="middle">${esc(i.score)}</text>` : ''}
      ${box(40, 524, 150, 'DARTS', i.darts == null ? '–' : i.darts, W, 1.25)}
      ${box(210, 524, 150, 'MATCH AVG', f2(i.avg), GOLD, 1.4)}`);
    particles(L, [{ x: 200, y: 175, n: 130, colors: [GOLD, W, R, G], speed: 16, delay: 600 }], 3000);
    confetti(L, 4000, 500);
    setTimeout(shake, 600);
  }

  /* --- Hymn (Ally Pally): reflektory, tańczący tłum z szalikami i tabliczkami 180, nuty, korektor, flesze ---
     info (opcjonalnie) = { name, country, darts, avg, title } – mała karta zwycięzcy u góry; ms = długość hymnu */
  function anthem(info, ms, onTap) {
    ms = ms || 15000;
    let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const beams = [[40, 2.8], [150, 3.4], [250, 3.1], [360, 2.6]].map(([x, d], k) =>
      `<polygon class="beam" style="transform-origin:${x}px 720px;animation-duration:${d}s;animation-delay:-${k * .9}s"
        points="${x - 10},720 ${x + 10},720 ${x + 120},-60 ${x - 120},-60" fill="url(#fxBeamG)"/>`).join('');
    const arm = (x1, y1, x2, y2, f) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="12" stroke-linecap="round"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${f}" stroke-width="6" stroke-linecap="round"/>`;
    const person = (x, yb, s, f, k, force) => {
      const ty = force != null ? force : rnd(); let up = '';
      if (ty < .4) up = arm(-16, -55, -34, -112, f) + arm(16, -55, 34, -112, f);
      else if (ty < .6) up = [0, 1, 2, 3].map(j => `<rect x="${-46 + j * 23}" y="-130" width="23" height="16" fill="${j % 2 ? G : R}" stroke="#000" stroke-width="3"/>`).join('')
        + arm(-16, -55, -40, -118, f) + arm(16, -55, 40, -118, f);
      else if (ty < .75) up = `<rect x="-38" y="-152" width="76" height="46" rx="4" fill="${W}" stroke="#000" stroke-width="4"/>
        <text x="0" y="-119" font-size="28" fill="${R}" stroke-width="2" text-anchor="middle">180</text>` + arm(-16, -55, -26, -108, f) + arm(16, -55, 26, -108, f);
      return `<g transform="translate(${x},${yb}) scale(${s})"><g class="sway" style="animation-delay:-${k % 2 ? .47 : 0}s">${up}
        <path d="M-30,12 V-30 Q-30,-58 0,-58 Q30,-58 30,-30 V12Z" fill="${f}" stroke="#000" stroke-width="4"/>
        <circle cy="-76" r="17" fill="${f}" stroke="#000" stroke-width="4"/></g></g>`;
    };
    let crowd = '';
    for (let k = 0; k < 12; k++) crowd += person(14 + k * 34 + rnd() * 8, 640, .75, '#2b2b2b', k);
    for (let k = 0; k < 8; k++) crowd += person(25 + k * 50 + rnd() * 8, 712, 1, '#3d3d3d', k + 1, [.1, .7, .5, .9, .1, .7, .5, .1][k]); // z przodu: ręce, tabliczka 180, szalik
    const flashes = Array.from({ length: 9 }, (_, k) => `<circle class="blink" style="animation-delay:${(rnd() * 1.6).toFixed(2)}s" cx="${20 + rnd() * 360}" cy="${520 + rnd() * 120}" r="4" fill="#fff"/>`).join('');
    const notes = Array.from({ length: 10 }, (_, k) => `<text class="note" style="animation-duration:${(3 + rnd() * 1.5).toFixed(2)}s;animation-delay:${(k * .45).toFixed(2)}s"
      x="${25 + rnd() * 350}" y="560" font-size="${34 + Math.round(rnd() * 14)}" fill="${[GOLD, R, G, W][k % 4]}" stroke-width="4" text-anchor="middle">${k % 3 ? '♪' : '♫'}</text>`).join('');
    // scena: tarcza na stojaku w świetle reflektorów, pulsująca poświata w rytm, lotki wpadają po kolei
    // scena jak w Ally Pally: kratownica ze światłami, ściana z ekranami, podest z listwą LED, tarcza na środku
    const BX0 = 200, BY0 = 360, BR = 64;
    const lamps = Array.from({ length: 7 }, (_, k) => `<circle class="chase" style="animation-duration:.94s;animation-delay:${(k * .134).toFixed(2)}s"
      cx="${35 + k * 55}" cy="222" r="9" fill="${[GOLD, R, G, W][k % 4]}" stroke="#000" stroke-width="3"/>`).join('');
    const leds = Array.from({ length: 20 }, (_, k) => `<rect class="chase" style="animation-duration:1.88s;animation-delay:${(k * .094).toFixed(2)}s"
      x="${k * 20 + 2}" y="503" width="16" height="9" rx="2" fill="${[R, G, GOLD][k % 3]}"/>`).join('');
    const screen = (x, inner) => `<rect x="${x}" y="262" width="104" height="72" rx="6" fill="#0d2742" stroke="#000" stroke-width="5"/>
      <rect x="${x + 6}" y="268" width="92" height="60" rx="3" fill="none" stroke="#2f7fc4" stroke-width="2" opacity=".6"/>${inner}`;
    const eq = `<rect x="-20" y="212" width="440" height="270" fill="#1d1d1d" stroke="#000" stroke-width="4"/>
      ${Array.from({ length: 9 }, (_, k) => `<line x1="${k * 50}" y1="236" x2="${k * 50}" y2="482" stroke="#000" stroke-width="2" opacity=".5"/>`).join('')}
      ${screen(14, `<g transform="translate(66,298) scale(1.3)">${fish('')}</g>`)}
      ${screen(282, `<text class="chase" style="animation-duration:.94s" x="334" y="314" font-size="40" fill="${GOLD}" stroke-width="5" text-anchor="middle">180</text>`)}
      <circle class="glow" cx="${BX0}" cy="${BY0}" r="${BR * 1.6}" fill="${GOLD}"/>
      <rect x="${BX0 - 8}" y="${BY0}" width="16" height="120" fill="#333" stroke="#000" stroke-width="4"/>
      <rect x="${BX0 - 52}" y="${BY0 - BR * 1.12 - 13}" width="104" height="15" rx="4" fill="#262626" stroke="#000" stroke-width="4"/>
      <g transform="translate(${BX0},${BY0})">${board(BR)}</g><g id="fxDarts"></g>
      <path d="M-20,212 H420 V236 H-20Z" fill="#3a3a3a" stroke="#000" stroke-width="4"/>
      ${Array.from({ length: 22 }, (_, k) => `<path d="M${k * 20 - 20},214 L${k * 20 - 10},234 L${k * 20},214" fill="none" stroke="#000" stroke-width="2.5"/>`).join('')}${lamps}
      <polygon points="-20,520 420,520 420,478 -20,478" fill="#2a2a2a" stroke="#000" stroke-width="4"/>
      <line x1="150" y1="490" x2="250" y2="490" stroke="${W}" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <rect x="-20" y="500" width="440" height="15" fill="#111" stroke="#000" stroke-width="3"/>${leds}`;
    const i = info || {}, n = esc(i.name);
    const card = info ? `<g class="pop"><rect x="30" y="8" width="340" height="182" rx="18" fill="#262626" stroke="#000" stroke-width="4"/>
      <text x="200" y="44" font-size="22" fill="${GOLD}" stroke-width="6" text-anchor="middle" letter-spacing="2">${esc(i.title || 'LEG WON!')}</text>
      ${flagG(i.country, 177.5, 60, 1.5)}
      <text x="200" y="132" font-size="${nsz(n, 32)}" fill="${W}" stroke-width="6" text-anchor="middle">${n}</text>
      <text x="200" y="170" font-size="20" fill="#e6e6e6" stroke-width="7" text-anchor="middle">${i.darts == null ? '–' : i.darts} DARTS · ${f2(i.avg)} AVG</text></g>` : '';
    const L = base(ms, `<defs><linearGradient id="fxBeamG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".5"/>
      <stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></linearGradient></defs>${eq}${beams}${card}${notes}${crowd}${flashes}
      <text x="200" y="692" font-size="15" fill="#d0d0d0" stroke-width="4" text-anchor="middle" letter-spacing="3">TAP TO SKIP</text>`);
    L.classList.add('dark');
    if (onTap) L.onclick = onTap; // w grze: dotknięcie = pominięcie hymnu
    // co takt wpada lotka (T20, T19, T18, bull…); po 3 lotkach tarcza się czyści
    const spots = [[-90, .585], [108, .585], [-54, .585], [0, 0], [-90, .585], [-90, .585]], dg = L.querySelector('#fxDarts');
    let nThrow = 0;
    const iv = setInterval(() => {
      if (layer !== L) return clearInterval(iv);
      if (nThrow % 4 === 3) { dg.innerHTML = ''; nThrow++; return; }
      const [ang, rr] = spots[Math.floor(Math.random() * spots.length)], [px, py] = P(ang + (Math.random() - .5) * 6, BR * rr);
      const rot = -90 + (Math.random() - .5) * 30, a = rot * Math.PI / 180;
      dg.insertAdjacentHTML('beforeend', `<g class="dart" style="--fx:${Math.round(Math.cos(a) * 500)}px;--fy:${Math.round(Math.sin(a) * 500)}px">${dart(BX0 + px, BY0 + py, rot, .62)}</g>`);
      particles(L, [{ x: BX0 + px, y: BY0 + py, n: 10, colors: [GOLD, W], speed: 5, delay: 300 }], 900);
      nThrow++;
    }, 940);
  }
  /* ===== Krótkie animacje (nie na cały ekran, nie blokują klawiatury) ===== */
  let tl = null, tt = 0;
  function toast(ms, h, svg) {
    if (tl) tl.remove(); clearTimeout(tt);
    const me = tl = document.createElement('div'); me.className = 'fxs';
    me.innerHTML = `<svg viewBox="0 0 400 ${h}">${svg}</svg>`; document.body.appendChild(me);
    tt = setTimeout(() => { me.classList.add('out'); setTimeout(() => { me.remove(); if (tl === me) tl = null; }, 300); }, ms);
  }
  const star = (cx, cy, r1, r2, n, f, op) => `<polygon points="${Array.from({ length: n * 2 }, (_, k) => P(k * 180 / n - 90, k % 2 ? r2 : r1).map((v, j) => (v + (j ? cy : cx)).toFixed(1)).join(',')).join(' ')}"
    fill="${f}" stroke="#000" stroke-width="4" stroke-linejoin="round" opacity="${op || 1}"/>`;

  // Game on – na początku każdego lega
  function gameOn() {
    toast(1500, 210, `<g class="board" transform="translate(200,52)">${board(34)}</g>
      <g class="dart" style="--fx:260px;--fy:-260px">${dart(200, 52, -45, .55)}</g>
      ${txt3(200, 160, 60, 'GAME ON!', W, .2, 9, 3)}`);
  }
  // Bust – runda za 0 z zamykalnej reszty
  function bust() {
    toast(1300, 200, `<g class="jit"><text x="200" y="135" font-size="96" fill="${R}" stroke-width="10" text-anchor="middle">BUST!</text></g>
      <path class="crack" d="M95,70 L150,105 L135,120 L205,140 L190,155 L250,172" fill="none" stroke="#000" stroke-width="7" stroke-linejoin="round"/>
      <path class="crack" d="M95,70 L150,105 L135,120 L205,140 L190,155 L250,172" fill="none" stroke="${W}" stroke-width="2.5" stroke-linejoin="round"/>`);
  }
  // Wysokie wyniki 100–179 (180 = duża animacja; przy zamknięciu nie)
  function ton(pts) {
    const tier = pts >= 160 ? [R, GOLD, 'MASSIVE!'] : pts >= 140 ? [GOLD, W, 'TON-FORTY!'] : [G, W, pts >= 120 ? 'TON-TWENTY!' : 'TON!'];
    toast(1500, 220, `<g class="pop"><g transform="translate(200,100)"><g class="spin" style="animation-duration:4s">${star(0, 0, 98, 62, 12, tier[0], .9)}</g></g></g>
      <text class="pop" style="animation-delay:.08s" x="200" y="128" font-size="84" fill="${tier[1]}" stroke-width="10" text-anchor="middle">${pts}</text>
      <text class="pop" style="animation-delay:.25s" x="200" y="200" font-size="30" fill="${GOLD}" stroke-width="8" text-anchor="middle" letter-spacing="2">${tier[2]}</text>`);
  }
  // Nowy rekord w profilu: lines = ['HIGHEST AVERAGE · 85.40', 'BEST LEG · 12 DARTS', …]
  function record(lines) {
    lines = [].concat(lines).slice(0, 3); const h = 120 + lines.length * 36;
    toast(2400, h, `<g class="pop"><rect x="22" y="14" width="356" height="${h - 28}" rx="18" fill="#262626" stroke="#000" stroke-width="4"/>
      ${star(48, 54, 18, 8, 5, GOLD)}${star(352, 54, 18, 8, 5, GOLD)}
      <text x="200" y="62" font-size="23" fill="${GOLD}" stroke-width="7" text-anchor="middle">NEW PERSONAL BEST!</text></g>
      ${lines.map((l, k) => `<text class="rise" style="animation-delay:${.35 + k * .2}s" x="200" y="${110 + k * 36}" font-size="22" fill="${W}" stroke-width="8" text-anchor="middle">${esc(l)}</text>`).join('')}`);
  }
  // Turniej: awans do rundy / odpadnięcie (krótkie karty) i zwycięstwo (cały ekran)
  function tourRound(round, sub) {
    toast(2600, 230, `<g class="unroll"><path d="M14,40 H386 L366,92 L386,144 H14 L34,92Z" fill="${G}" stroke="#000" stroke-width="5" stroke-linejoin="round"/>
      <text x="200" y="74" font-size="20" fill="${W}" stroke-width="6" text-anchor="middle" letter-spacing="3">THROUGH TO THE</text>
      <text x="200" y="124" font-size="${nsz(round, 44)}" fill="${GOLD}" stroke-width="7" text-anchor="middle">${esc(round.toUpperCase())}</text></g>
      ${sub ? `<text class="rise" style="animation-delay:.4s" x="200" y="186" font-size="24" fill="${W}" stroke-width="9" text-anchor="middle">${esc(sub)}</text>` : ''}`);
  }
  function tourOut(round, prize) {
    toast(2800, 230, `<g class="jit"><text x="200" y="92" font-size="58" fill="${R}" stroke-width="9" text-anchor="middle">ELIMINATED</text></g>
      <text class="rise" style="animation-delay:.5s" x="200" y="140" font-size="24" fill="${W}" stroke-width="8" text-anchor="middle">${esc(round || '')}</text>
      ${prize ? `<text class="pop" style="animation-delay:.8s" x="200" y="196" font-size="36" fill="${GOLD}" stroke-width="9" text-anchor="middle">${esc(prize)}</text>` : ''}`);
  }
  function champion(info) {
    const i = info || {}, n = esc(i.name);
    const L = base(5000, `<g transform="translate(200,175)"><g class="spin">${rays}</g></g>
      <g class="up" style="animation-duration:.8s"><g transform="translate(200,175)">${trophy}</g></g>
      ${txt3(200, 360, 54, 'CHAMPION!', GOLD, .6, 9, 4)}
      <g class="pop" style="animation-delay:.85s">${flagG(i.country, 177.5, 382, 1.5)}</g>
      <text class="rise" style="animation-delay:.95s" x="200" y="458" font-size="${nsz(n, 38)}" fill="${W}" stroke-width="7" text-anchor="middle">${n}</text>
      ${i.title ? `<text class="rise" style="animation-delay:1.05s" x="200" y="494" font-size="20" fill="#e6e6e6" stroke-width="7" text-anchor="middle" letter-spacing="2">${esc(i.title)}</text>` : ''}
      ${i.prize ? txt3(200, 570, 64, esc(i.prize), GOLD, 1.3, 9, 3) : ''}`);
    particles(L, [{ x: 200, y: 175, n: 130, colors: [GOLD, W, R, G], speed: 16, delay: 600 }, { x: 200, y: 550, n: 90, colors: [GOLD, W], speed: 13, delay: 1400 }], 4000);
    confetti(L, 5000, 500);
    setTimeout(shake, 600);
  }
  return { s180, s170, s9, leg, match, anthem, close, run, stop, gameOn, bust, ton, record, tourRound, tourOut, champion };
})();

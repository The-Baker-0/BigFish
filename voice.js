// Dźwięki: Web Audio API (gra razem ze Spotify, bez pauzowania). Pliki w dart/sounds/.
// Brakujący plik = cisza (aplikacja działa dalej). Na file:// (podgląd na laptopie) fetch nie działa → zapasowo <audio>.
const Sound = (() => {
  const FILES = {
    game_on: 'sounds/game_on.mp3',                 // początek każdego lega
    game_shot: 'sounds/game_shot.mp3',             // zamknięcie lega
    game_shot_set: 'sounds/game_shot_set.mp3',     // zamknięcie seta (zamiast game_shot)
    game_shot_match: 'sounds/game_shot_match.mp3', // zamknięcie meczu (zamiast game_shot)
    anthem: 'sounds/anthem.mp3'                    // hymn Ally Pally po zamknięciu (23 s)
  };
  // wyniki rund 0–180 (s0 = „No score”; bez niemożliwych), czytane po wpisaniu rundy – NIE przy zamknięciu
  for (let i = 0; i <= 180; i++) if (![163, 166, 169, 172, 173, 175, 176, 178, 179].includes(i)) FILES['s' + i] = `sounds/wyniki/s${i}.mp3`;
  // „You require” + reszta (r2..r170 w sounds/require/) – dopisać numery do REQ, gdy pliki będą w aplikacji
  FILES.you_require = 'sounds/you_require.mp3';
  const REQ = Array.from({ length: 169 }, (_, i) => i + 2).filter(n => ![169, 168, 166, 165, 163, 162, 159].includes(n)); // 162 pliki
  REQ.forEach(n => FILES['r' + n] = `sounds/require/r${n}.mp3`);
  let ctx = null, music = null, chain = Promise.resolve(); // chain = kolejka głosu lektora
  const GAP = 500; // ms przerwy po komunikacie lektora, zanim zacznie się następny
  const buf = {};
  function ensure() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  async function load(name) {
    if (name in buf) return buf[name];
    buf[name] = null;
    try { const r = await fetch(FILES[name]); if (r.ok) buf[name] = await ensure().decodeAudioData(await r.arrayBuffer()); } catch (e) { }
    return buf[name];
  }
  // <audio> jako zapas (np. podgląd z pliku na laptopie)
  function playTag(name, vol, isMusic) {
    return new Promise(res => {
      const a = new Audio(FILES[name]); a.volume = vol;
      a.onloadedmetadata = () => res(a.duration || 0); a.onerror = () => res(0);
      a.play().catch(() => res(0));
      if (isMusic) music = { stop: () => a.pause() };
    });
  }
  async function start(name, vol, isMusic) {
    const b = await load(name);
    if (!b) return playTag(name, vol, isMusic);
    const src = ctx.createBufferSource(), g = ctx.createGain();
    g.gain.value = vol; src.buffer = b; src.connect(g).connect(ctx.destination); src.start();
    if (isMusic) music = { stop: () => { try { src.stop(); } catch (e) { } } };
    return b.duration;
  }
  // Odtwarza dźwięk, zwraca jego długość w sekundach (0 = brak pliku / dźwięk wyłączony).
  // Głos lektora (wyniki, Game on, Game shot) NIE przerywa poprzedniego: czeka w kolejce, aż poprzedni się skończy;
  // obietnica rozwiązuje się w chwili startu. Hymn gra od razu.
  async function play(name) {
    const s = Store.settings(); if (!s.sound || !FILES[name] || !ensure()) return 0;
    const vol = s.volume / 100, isMusic = name === 'anthem';
    if (isMusic) return start(name, vol, true);
    let started; const p = new Promise(r => started = r);
    const gap = name === 'you_require' ? 0 : GAP; // „You require” łączy się z liczbą bez przerwy
    chain = chain.then(async () => { const d = await start(name, vol, false); started(d); await new Promise(r => setTimeout(r, d * 1000 + gap)); })
      .catch(() => started(0));
    return p;
  }
  function stopMusic() { if (music) { music.stop(); music = null; } }
  // przeglądarka pozwala na dźwięk dopiero po pierwszym dotknięciu ekranu
  document.addEventListener('click', ensure, { once: true });
  return { play, stopMusic };
})();

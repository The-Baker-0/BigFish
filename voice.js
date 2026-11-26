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
  let ctx = null, music = null;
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
  // Odtwarza dźwięk, zwraca jego długość w sekundach (0 = brak pliku / dźwięk wyłączony)
  async function play(name) {
    const s = Store.settings(); if (!s.sound || !FILES[name] || !ensure()) return 0;
    const vol = s.volume / 100, isMusic = name === 'anthem';
    const b = await load(name);
    if (!b) return playTag(name, vol, isMusic);
    const src = ctx.createBufferSource(), g = ctx.createGain();
    g.gain.value = vol; src.buffer = b; src.connect(g).connect(ctx.destination); src.start();
    if (isMusic) music = { stop: () => { try { src.stop(); } catch (e) { } } };
    return b.duration;
  }
  function stopMusic() { if (music) { music.stop(); music = null; } }
  // przeglądarka pozwala na dźwięk dopiero po pierwszym dotknięciu ekranu
  document.addEventListener('click', ensure, { once: true });
  return { play, stopMusic };
})();

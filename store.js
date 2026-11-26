// Zapis w pamięci telefonu (localStorage): ustawienia, profile, historia, bieżący mecz.
const Store = (() => {
  const K = { set: 'bf_settings', prof: 'bf_profiles', hist: 'bf_history', cur: 'bf_current', oom: 'bf_oom' };
  const read = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const DEF = { v: 2, quick: [26, 41, 45, 60, 85, 100], hints: true, coMethod: 'darts', botDelay: 1.5, vibrate: true, wake: true,
    sound: true, volume: 80, anthem: true, fx: true, game: 501, sets: 0, legs: 5, defaultPid: null };
  const settings = () => {
    const raw = read(K.set, {});
    if (!raw.v || raw.v < 2) { raw.v = 2; raw.coMethod = 'darts'; write(K.set, raw); } // nowa wartość domyślna
    return Object.assign({}, DEF, raw);
  };
  const saveSettings = s => write(K.set, s);
  const setSetting = (key, val) => { const s = settings(); s[key] = val; saveSettings(s); };

  const profiles = () => read(K.prof, []);
  const saveProfiles = p => write(K.prof, p);
  const profile = id => profiles().find(p => p.id === id) || null;
  const profileByName = name => profiles().find(p => p.name.toLowerCase() === name.trim().toLowerCase()) || null;
  function addProfile(name, country) {
    const list = profiles(); const p = { id: uid(), name: name.trim(), country: country || '', resetAt: 0, life: {}, lifeInit: 1 };
    list.push(p); saveProfiles(list);
    if (!settings().defaultPid) setSetting('defaultPid', p.id);
    return p;
  }
  const getOrCreate = name => profileByName(name) || addProfile(name, '');
  function updateProfile(id, data) { const list = profiles(); const p = list.find(x => x.id === id); if (p) Object.assign(p, data); saveProfiles(list); }
  function deleteProfile(id) {
    saveProfiles(profiles().filter(p => p.id !== id));
    if (settings().defaultPid === id) setSetting('defaultPid', (profiles()[0] || {}).id || null);
  }
  const defaultProfile = () => profile(settings().defaultPid) || profiles()[0] || null;

  const history = () => read(K.hist, []);
  const addHistory = rec => { const h = history().filter(x => x.id !== rec.id); h.unshift(rec); write(K.hist, h); countLife(rec); };

  // Liczniki „na zawsze” w profilu (180-tki, przedziały wyników, 170, nine-dartery): usunięcie meczu z historii
  // ich NIE zmniejsza. Jeden wpis na mecz (id), więc ponowny zapis tego samego meczu nie liczy się podwójnie.
  const lifeEntry = (rec, pl) => ({ d: rec.date, mode: rec.mode, b: pl.b.slice(), n170: pl.coList.filter(c => c === 170).length, n9: pl.n9 || 0 });
  function countLife(rec) {
    if (rec.kind !== 'match') return;
    const list = profiles(); let ch = false;
    rec.players.forEach(pl => { const p = pl.pid && list.find(x => x.id === pl.pid); if (!p) return; (p.life = p.life || {})[rec.id] = lifeEntry(rec, pl); ch = true; });
    if (ch) saveProfiles(list);
  }
  // jednorazowo: profile sprzed tej zmiany dostają liczniki z istniejącej historii
  function ensureLife() {
    const list = profiles(); if (list.every(p => p.lifeInit)) return;
    const h = history().filter(r => r.kind === 'match');
    list.forEach(p => { if (p.lifeInit) return; p.life = p.life || {};
      h.forEach(rec => rec.players.forEach(pl => { if (pl.pid === p.id && !p.life[rec.id]) p.life[rec.id] = lifeEntry(rec, pl); })); p.lifeInit = 1; });
    saveProfiles(list);
  }
  const deleteHistory = id => write(K.hist, history().filter(x => x.id !== id));
  const clearHistory = () => write(K.hist, []);

  const current = () => read(K.cur, null);
  const saveCurrent = m => write(K.cur, m);
  const clearCurrent = () => { try { localStorage.removeItem(K.cur); } catch (e) { } };

  function wipeAll() { Object.values(K).forEach(k => { try { localStorage.removeItem(k); } catch (e) { } }); }

  return { uid, settings, saveSettings, setSetting, profiles, profile, profileByName, addProfile, getOrCreate, updateProfile,
    deleteProfile, defaultProfile, history, ensureLife, addHistory, deleteHistory, clearHistory, current, saveCurrent, clearCurrent, wipeAll };
})();

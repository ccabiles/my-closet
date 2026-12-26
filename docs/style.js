// Her own style: wall, rail and hangers, plus the soft click when hangers meet.
const WALLS = [['sky', 'Sky', '#b4d3ee', '#14233f'], ['cream', 'Cream', '#f1e7d8', '#2b2119'], ['blush', 'Blush', '#f3cfd1', '#351a24'], ['sage', 'Sage', '#c3d3bb', '#1a2a21'], ['lilac', 'Lilac', '#d9cfec', '#261f3a'], ['white', 'White', '#f6f5f2', '#1b1b1e'], ['butter', 'Butter', '#f6dd8d', '#30270f'], ['clay', 'Clay', '#e2a88f', '#38190f']];
const RAILS = [['brass', 'Brass', '#b98a34', '#d3aa58'], ['wine', 'Wine', '#6a1730', '#a8475f'], ['black', 'Black', '#1d1c20', '#8d8a94'], ['steel', 'Steel', '#7d858f', '#b9c0c9'], ['white', 'White', '#ffffff', '#f1efe9'], ['oak', 'Oak', '#a56d3d', '#c99464']];
let look0 = { wall: 'sky', rail: 'brass', hang: 'oak', sound: true };
const applyStyle = () => {
  const w = WALLS.find(x => x[0] === look0.wall) || WALLS[0], r = RAILS.find(x => x[0] === look0.rail) || RAILS[0], h = RAILS.find(x => x[0] === look0.hang) || RAILS[0], s = document.documentElement.style;
  s.setProperty('--wall', `light-dark(${w[2]},${w[3]})`); s.setProperty('--panel', `light-dark(#fff,color-mix(in srgb,${w[3]} 84%,#fff))`); s.setProperty('--rail', `light-dark(${r[2]},${r[3]})`); s.setProperty('--hanger', `light-dark(${h[2]},${h[3]})`); document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => m.content = w[2 + i]);
};
const swatch = (l, on, k) => l.map(([id, n, a]) => `<button class="dot" data-set="${k}" data-v="${id}" aria-label="${n}" aria-pressed="${on === id}"><i style="--c:${a}"></i></button>`).join('');
const drawStyle = () => { $('sWall').innerHTML = swatch(WALLS, look0.wall, 'wall'); $('sRail').innerHTML = swatch(RAILS, look0.rail, 'rail'); $('sHang').innerHTML = swatch(RAILS, look0.hang, 'hang'); $('sSound').setAttribute('aria-pressed', look0.sound); };
for (const id of ['sWall', 'sRail', 'sHang']) $(id).onclick = guard(async e => { const b = e.target.closest('button'); if (!b) return; look0[b.dataset.set] = b.dataset.v; applyStyle(); drawStyle(); await kv('style', look0); });
$('sSound').onclick = guard(async () => { look0.sound = !look0.sound; drawStyle(); if (look0.sound) { wakeAudio(); sound('done'); } await kv('style', look0); });

/* ---------- sound: short, quiet and made on the phone, so there are no files to load ---------- */
let audio = null, quiet = 0;
// 'ambient' mixes with music that is already playing and follows the iPhone's silent switch.
const wakeAudio = () => { if (!look0.sound) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume().catch(() => {}); } catch { audio = null; } };
addEventListener('pointerup', wakeAudio);
const fade = (c, t, v, up, len) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * 1.6, t + up); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(c.destination); return g; };
const tone = (c, t, f, v, len, type = 'sine', to) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(fade(c, t, v, .004, len)); o.start(t); o.stop(t + len + .02); };
// Cloth: soft noise through a filter that sweeps as the fabric moves.
const cloth = (c, t, v, len, from, to) => { const n = c.createBufferSource(), b = c.createBuffer(1, Math.ceil(c.sampleRate * (len + .02)), c.sampleRate), d = b.getChannelData(0), f = c.createBiquadFilter(); let y = 0; for (let i = 0; i < d.length; i++) { y = y * .55 + (Math.random() * 2 - 1) * .45; d[i] = y; } n.buffer = b; f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); n.connect(f).connect(fade(c, t, v, len * .35, len)); n.start(t); };
const SOUNDS = {
  tick: (c, t, k) => { tone(c, t, 1500 + Math.random() * 500, .05 * k, .035, 'triangle'); tone(c, t, 3900 + Math.random() * 700, .017 * k, .02, 'triangle'); },
  turn: (c, t, k) => cloth(c, t, .11 * k, .3, 700, 2300),
  off: (c, t) => cloth(c, t, .08, .2, 1800, 600),
  land: (c, t) => { tone(c, t, 340, .075, .12, 'sine', 170); cloth(c, t, .08, .13, 1300, 480); },
  mix: (c, t) => { for (let i = 0; i < 4; i++) { cloth(c, t + i * .075, .07, .12, 900 + i * 260, 1700 + i * 300); tone(c, t + i * .075, 1300 + i * 170, .018, .03, 'triangle'); } },
  ready: (c, t) => { tone(c, t, 1046.5, .045, .5); tone(c, t, 2093, .012, .28); },
  done: (c, t) => { tone(c, t, 659.3, .045, .34); tone(c, t + .1, 987.8, .045, .55); tone(c, t + .1, 1975.5, .01, .3); },
};
const last0 = {};
const sound = (name, k = 1, gap = 90) => {
  if (!look0.sound || !audio) return; const now = performance.now(); if (now - (last0[name] || -1e4) < gap) return; last0[name] = now; const go = () => SOUNDS[name](audio, audio.currentTime + .005, k);
  // The very first tap also starts the audio, which takes a moment; a sound that would come late is dropped.
  if (audio.state === 'running') go(); else audio.resume().then(() => performance.now() - now < 250 && go()).catch(() => {});
};
const click = force => sound('tick', Math.min(1, force), 55);

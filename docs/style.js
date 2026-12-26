// Her own style: wall, rail and hangers, plus the soft click when hangers meet.
const WALLS = [['sky', 'Sky', '#a9cdf0', '#14233f'], ['cream', 'Cream', '#f1e7d8', '#2b2119'], ['blush', 'Blush', '#f3cfd1', '#351a24'], ['sage', 'Sage', '#c3d3bb', '#1a2a21'], ['lilac', 'Lilac', '#d9cfec', '#261f3a'], ['white', 'White', '#f6f5f2', '#1b1b1e'], ['butter', 'Butter', '#f6dd8d', '#30270f'], ['clay', 'Clay', '#e2a88f', '#38190f']];
const RAILS = [['wine', 'Wine', '#430d20', '#d99a86'], ['brass', 'Brass', '#a97a22', '#dcb45c'], ['black', 'Black', '#1d1c20', '#8d8a94'], ['steel', 'Steel', '#7d858f', '#b9c0c9'], ['white', 'White', '#ffffff', '#f1efe9'], ['oak', 'Oak', '#a56d3d', '#c99464']];
let look0 = { wall: 'sky', rail: 'wine', hang: 'wine', sound: true };
const applyStyle = () => {
  const w = WALLS.find(x => x[0] === look0.wall) || WALLS[0], r = RAILS.find(x => x[0] === look0.rail) || RAILS[0], h = RAILS.find(x => x[0] === look0.hang) || RAILS[0], s = document.documentElement.style;
  s.setProperty('--wall', `light-dark(${w[2]},${w[3]})`); s.setProperty('--panel', `light-dark(#fffaf3,color-mix(in srgb,${w[3]} 86%,#fff))`); s.setProperty('--rail', `light-dark(${r[2]},${r[3]})`); s.setProperty('--hanger', `light-dark(${h[2]},${h[3]})`); document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => m.content = w[2 + i]);
};
const swatch = (l, on, k) => l.map(([id, n, a]) => `<button class="dot" data-set="${k}" data-v="${id}" aria-label="${n}" aria-pressed="${on === id}"><i style="--c:${a}"></i></button>`).join('');
const drawStyle = () => { $('sWall').innerHTML = swatch(WALLS, look0.wall, 'wall'); $('sRail').innerHTML = swatch(RAILS, look0.rail, 'rail'); $('sHang').innerHTML = swatch(RAILS, look0.hang, 'hang'); $('sSound').setAttribute('aria-pressed', look0.sound); };
for (const id of ['sWall', 'sRail', 'sHang']) $(id).onclick = guard(async e => { const b = e.target.closest('button'); if (!b) return; look0[b.dataset.set] = b.dataset.v; applyStyle(); drawStyle(); await kv('style', look0); });
$('sSound').onclick = guard(async () => { look0.sound = !look0.sound; drawStyle(); if (look0.sound) { wakeAudio(); click(1); } await kv('style', look0); });

let audio = null, quiet = 0; const wakeAudio = () => { if (!look0.sound) return; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch { audio = null; } };
addEventListener('pointerup', wakeAudio);
// A short wooden tick: two quickly fading tones, a little different each time.
const click = force => {
  const now = performance.now(); if (!audio || audio.state !== 'running' || !look0.sound || now < quiet) return; quiet = now + 55; const t = audio.currentTime, v = Math.min(1, force) * .05;
  for (const [f, g, d] of [[1500 + Math.random() * 500, 1, .035], [3900 + Math.random() * 700, .35, .02]]) { const o = audio.createOscillator(), a = audio.createGain(); o.type = 'triangle'; o.frequency.value = f; a.gain.setValueAtTime(v * g, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(audio.destination); o.start(t); o.stop(t + d + .01); }
};

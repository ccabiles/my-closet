// Her own style: wall, rail and hangers, plus the soft click when hangers meet.
const WALLS = [['sky', 'Sky', '#b4d3ee', '#14233f'], ['cream', 'Cream', '#f1e7d8', '#2b2119'], ['blush', 'Blush', '#f3cfd1', '#351a24'], ['sage', 'Sage', '#c3d3bb', '#1a2a21'], ['lilac', 'Lilac', '#d9cfec', '#261f3a'], ['white', 'White', '#f6f5f2', '#1b1b1e'], ['butter', 'Butter', '#f6dd8d', '#30270f'], ['clay', 'Clay', '#e2a88f', '#38190f']];
const RAILS = [['brass', 'Brass', '#b98a34', '#d3aa58'], ['wine', 'Wine', '#6a1730', '#a8475f'], ['black', 'Black', '#1d1c20', '#8d8a94'], ['steel', 'Steel', '#7d858f', '#b9c0c9'], ['white', 'White', '#ffffff', '#f1efe9'], ['oak', 'Oak', '#a56d3d', '#c99464'], ['walnut', 'Walnut', '#5d3a22', '#a0714c'], ['rose', 'Rose gold', '#c98a76', '#e0aa98'], ['blush', 'Blush', '#e9b3bd', '#f0c6cd'], ['navy', 'Navy', '#22335f', '#7d92c9'], ['sage', 'Sage', '#7f9877', '#a9c0a0']];
// rail and hang are colours, barS and hangS are styles. by holds what a single rail does differently.
let look0 = { wall: 'sky', rail: 'brass', barS: 'round', hang: 'black', hangS: 'wire', shelf: 'oak', by: {}, wishShow: true, wishFit: false, group: 'type', sound: true };
const isTint = v => RAILS.some(r => r[0] === v), FITKEYS = { rail: isTint, hang: isTint, barS: v => Object.hasOwn(BARS, v), hangS: v => Object.hasOwn(HANGERS, v) };
const tidyHang = h => { const o = {}; if (FITKEYS.hangS(h?.s)) o.s = h.s; if (isTint(h?.c)) o.c = h.c; return o.s || o.c ? o : undefined; };
// Reads styles saved by any version. Older ones had one hanger shape, and oak was the default rather than a choice.
const tidyStyle = (d, now) => {
  const o = { ...now, by: { ...now.by } }, take = (to, from) => { for (const [k, ok] of Object.entries(FITKEYS)) if (ok(from[k])) to[k] = from[k]; return to; };
  if (WALLS.some(w => w[0] === d.wall)) o.wall = d.wall; if (typeof d.sound === 'boolean') o.sound = d.sound; if (isTint(d.shelf)) o.shelf = d.shelf; for (const k of ['wishShow', 'wishFit', 'move']) if (typeof d[k] === 'boolean') o[k] = d[k]; if (d.group === 'sec' || d.group === 'type') o.group = d.group;
  if (d.hangS) { take(o, d); o.by = {}; for (const [k, v] of Object.entries(d.by || {})) if (v && (cat(k).hang || isSec(k))) o.by[k] = take({}, v); }
  else { if (isTint(d.rail)) o.rail = d.rail; if (isTint(d.hang) && d.hang !== 'oak') { o.hang = o.shelf = d.hang; o.hangS = 'wood'; } }
  return o;
};
const applyStyle = () => {
  const w = WALLS.find(x => x[0] === look0.wall) || WALLS[0], s = document.documentElement.style;
  s.setProperty('--wall', `light-dark(${w[2]},${w[3]})`); s.setProperty('--panel', `light-dark(#fff,color-mix(in srgb,${w[3]} 84%,#fff))`); s.setProperty('--shelf', tint(look0.shelf)); document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => m.content = w[2 + i]);
};
const swatch = (l, on, k) => l.map(([id, n, a]) => `<button class="dot" data-set="${k}" data-v="${id}" aria-label="${n}" aria-pressed="${on === id}"><i style="--c:${a}"></i></button>`).join('');
const drawStyle = () => { $('sWall').innerHTML = swatch(WALLS, look0.wall, 'wall'); $('sSound').setAttribute('aria-pressed', look0.sound); $('sWish').setAttribute('aria-pressed', look0.wishShow); $('sWishFit').setAttribute('aria-pressed', look0.wishFit); };
$('sWish').onclick = guard(async () => { look0.wishShow = !look0.wishShow; drawStyle(); await kv('style', look0); if (view === 'closet') drawCloset(); });
$('sWishFit').onclick = guard(async () => { look0.wishFit = !look0.wishFit; drawStyle(); await kv('style', look0); picks = null; if (!look0.wishFit) { fit = without(fit, id => byId(id)?.wish); sel = null; await saveFit(); } if (view !== 'closet') show(view); });
$('sWall').onclick = guard(async e => { const b = e.target.closest('button'); if (!b) return; look0.wall = b.dataset.v; applyStyle(); drawStyle(); await kv('style', look0); });

/* ---------- choosing hangers and bars: for everything, one rail, or one piece ---------- */
// Changes the rails on screen in place, so they keep their scroll position and swing.
const redress = () => {
  for (const r of document.querySelectorAll('[data-rail]')) { const b = r.querySelector('.bar'); if (b) b.outerHTML = bar(barOf(r.dataset.rail)); }
  for (const p of document.querySelectorAll('.peg')) { const it = byId(p.dataset.id), h = p.querySelector('.hang'); if (it && h) h.outerHTML = hanger(cat(it.cat).hang, hangOf(it, p.closest('[data-rail]')?.dataset.rail)); }
  if ($('detail').open) { const it = byId(cur), h = $('spin').querySelector('.hang'); if (it && h) h.outerHTML = hanger(cat(it.cat).hang, hangOf(it)); }
};
const openFit = scope => {
  const inSc = i => secOf(scope) ? inSec(secOf(scope), i) && cat(i.cat).hang : i.cat === c;
  const d = $('sheet'), piece = $('detail').open ? byId(cur) : null, hung = CATS.filter(c => c.hang), y = d.open ? d.scrollTop : 0, x = d.open ? $('fitFor')?.scrollLeft || 0 : 0, one = scope === 'piece', all = scope === 'all', shelf = scope === 'shelf', c = one ? piece.cat : scope, kind = cat(c).hang || 'arm';
  const h = one ? hangOf(piece) : all || shelf ? [look0.hangS, look0.hang] : hangOf({ cat: c }), b = all || shelf ? [look0.barS, look0.rail] : barOf(c), own = one ? piece.hang : look0.by[c] && Object.keys(look0.by[c]).length;
  const pics = one ? [piece] : all ? hung.map(k => items.find(i => i.cat === k.id)).filter(Boolean).slice(0, 4) : items.filter(i => seenIn(i) && inSc(i)).slice(0, 4), differ = Object.values(look0.by).some(g => Object.keys(g).length) || items.some(i => i.hang), group = cat(c).name.toLowerCase();
  $('shTitle').textContent = 'Hangers and bars';
  const opts = (list, on, k, art) => `<div class="opts" role="group" aria-label="${k === 'hangS' ? 'Hanger style' : 'Bar style'}">${list.map(([id, n]) => `<button class="opt" data-set="${k}" data-v="${id}" aria-pressed="${on === id}">${art(id)}<span>${n}</span></button>`).join('')}</div>`;
  $('shBody').innerHTML = `<div class="row" id="fitFor">${chips([...(piece ? [['piece', 'Just this piece']] : []), ['all', 'Everything'], ...sections.map(s => [s.id, esc(s.name)]), ...hung.map(k => [k.id, k.name]), ['shelf', 'Shelves']], k => k === scope)}</div>`
    + (shelf ? `<h3>Shelf colour</h3><div class="wrap">${swatch(RAILS, look0.shelf, 'shelf')}</div>` : `<div class="pv">${bar(b)}${(pics.length ? pics : [null]).map(i => `<span>${hanger(i ? cat(i.cat).hang : kind, i && !one ? hangOf(i, secOf(scope) && scope) : h)}${i ? `<img src="${src(i)}" alt="" style="aspect-ratio:${i.ratio || 1}">` : ''}</span>`).join('')}</div>
    <h3>Hanger style</h3>${opts(Object.entries(HANGERS).map(([id, v]) => [id, v.name]), h[0], 'hangS', id => hanger(kind, [id, h[1]]))}<h3>Hanger colour</h3><div class="wrap">${swatch(RAILS, h[1], 'hang')}</div>`
    + (one ? '' : `<h3>Bar style</h3>${opts(Object.entries(BARS), b[0], 'barS', id => bar([id, b[1]]))}<h3>Bar colour</h3><div class="wrap">${swatch(RAILS, b[1], 'rail')}</div>`)
    + (all ? differ ? '<button class="wide" data-do="same">Use this on every rail and piece</button><p class="credit">Some rails or pieces have a style of their own.</p>' : '' : own ? `<button class="wide" data-do="clear">${one ? `Match the other ${group}` : 'Match the rest of the closet'}</button>` : ''));
  $('shBody').onclick = guard(async e => {
    const t = e.target.closest('button'); if (!t) return; if (t.dataset.k) return openFit(t.dataset.k); const { set, v } = t.dataset, act = t.dataset.do;
    if (act === 'same') { look0.by = {}; for (const i of items.filter(i => i.hang)) { delete i.hang; await put('items', i); } }
    else if (act === 'clear') { if (one) { delete piece.hang; await put('items', piece); } else delete look0.by[c]; }
    else if (one) { piece.hang = { ...piece.hang, [set === 'hangS' ? 's' : 'c']: v }; await put('items', piece); }
    else if (all || shelf) look0[set] = v; else look0.by[c] = { ...look0.by[c], [set]: v };
    applyStyle(); redress(); sound('tick', 1); await kv('style', look0); openFit(scope);
  });
  d.onclose = null; if (!d.open) d.showModal(); d.scrollTop = y; $('fitFor').scrollLeft = x;
  if (!y && !x) $('fitFor').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
};
$('sFit').onclick = () => { $('more').close(); openFit('all'); };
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

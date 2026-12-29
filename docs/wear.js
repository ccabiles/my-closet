// Outfits: what goes with what, how pieces sit on the figure, and the Outfit and Looks screens.
// An outfit is { jacket, layer, top, dress, bottom, shoes, bag: id, extra: [ids], shut: [slots worn closed], tuck: true }.
const SLOTS = [
  { id: 'top', name: 'Tops' }, { id: 'bottom', name: 'Bottoms' }, { id: 'dress', name: 'Dresses' }, { id: 'layer', name: 'Over the top', from: 'top' },
  { id: 'jacket', name: 'Jackets' }, { id: 'shoes', name: 'Shoes' }, { id: 'bag', name: 'Bags' }, { id: 'extra', name: 'Extras', many: 3 },
];
const SEASONS = [['warm', 'Warm days'], ['mild', 'Mild days'], ['cold', 'Cold days']], OCCS = [['everyday', 'Everyday'], ['work', 'Work'], ['dressy', 'Dressy'], ['active', 'Active']];
const idsOf = f => SLOTS.flatMap(s => f?.[s.id] || []), has = (f, id) => idsOf(f).includes(id);
// Reads outfits saved by any version, including ones with a single extra stored as text.
const tidyFit = f => {
  const o = {}; for (const s of SLOTS) { const v = [].concat(f?.[s.id] || []).map(String).filter(Boolean); if (v.length) o[s.id] = s.many ? v.slice(0, s.many) : v[0]; }
  if (Array.isArray(f?.shut) && f.shut.length) o.shut = f.shut.filter(x => x === 'jacket' || x === 'layer'); if (f?.tuck) o.tuck = true; if (f?.who === 'm' || f?.who === 'w') o.who = f.who; return o;
};
const without = (f, gone) => { const o = tidyFit(f); for (const s of SLOTS) { const v = [].concat(o[s.id] || []).filter(id => !gone(id)); if (!v.length) delete o[s.id]; else o[s.id] = s.many ? v : v[0]; } return o; };

/* ---------- the figure, in centimetres on a 110 x 176 board ---------- */
// kind: 'w' or 'm' always shows that figure, 'auto' follows the clothes. sh, wa and hi are hers, him holds his.
let shape = { on: true, sh: 18, wa: 13, hi: 16.5, him: { sh: 21.5, wa: 15.5, hi: 16.5 } };
const dims = who => who === 'm' ? shape.him : shape;
const whoIn = f => { if (shape.kind === 'w' || shape.kind === 'm') return shape.kind; let n = 0; for (const i of idsOf(f).map(byId)) if (i) n += i.who === 'm' ? 1 : i.who === 'w' || i.cat === 'dress' ? -1 : 0; return n > 0 ? 'm' : n < 0 ? 'w' : f?.who || 'w'; };
const BW = 110, BH = 176, CX = 55;
// The outline of each half. feet moves each lower leg sideways, so that it comes out of its own trouser leg.
const figurePaths = (who, feet = [0, 0]) => {
  const { sh, wa, hi } = dims(who), nk = who === 'm' ? 1.3 : 1, half = s => [[3.4 * nk, 21], [3.5 * nk, 25, 3.6 * nk, 27, 5 * nk, 28.5], [9, 30.5, sh - 3, 30, sh - .5, 33.5], [sh + .6, 36, sh - 1.5, 41, sh - 2.5, 45], [sh - 2.5, 53, wa + .6, 57, wa, 64], [wa + .4, 71, hi - 1, 73, hi, 84], [hi, 97, hi * .5 + 4.2, 112, hi * .4 + 4.4, 122], [hi * .4 + 5, 134, 9, 148, 8, 160], [8.5, 165, 11, 168, 10, 170], [4, 170], [3, 166, 4, 160, 3.6, 154], [3, 140, 2.6, 126, 1.8, 114], [1.2, 104, .6, 96, 0, 91]].map(p => p.map((v, i) => i % 2 ? v : (CX + s * (v + (s < 0 ? feet[0] : feet[1]) * lim((p[i + 1] - 91) / 70, 0, 1))).toFixed(2)).join(' ')).map((p, i) => (i ? p.split(' ').length > 2 ? 'C' : 'L' : `M${CX} 21L`) + p).join('') + `L${CX} 21Z`;
  return { head: `M${CX - 7.3} 13.5a7.3 9.8 0 1 0 14.6 0a7.3 9.8 0 1 0 -14.6 0Z`, face: `M${CX} 3.7A7.3 9.8 0 0 1 ${CX} 23.3Z`, left: half(-1), right: half(1) };
};
const figure = (who, feet) => { const p = figurePaths(who, feet), me = headFor(who), skin = skinOf(who); return `<svg class="figure" viewBox="0 0 ${BW} ${BH}" aria-hidden="true"><path d="${me ? '' : p.head}${p.left}${p.right}" class="f1"${skin ? ` style="fill:${skin}"` : ''}/><path d="${me ? '' : p.face}${p.right}" class="f2"/></svg>${headImg(who)}`; };
const EXTRA = [['hat', /\b(hat|cap|beanie|beret|fedora|visor)\b/i], ['eyes', /glasses|shades|sunnies/i], ['tie', /\b(neck|bow)?tie\b(?!-)/i], ['neck', /scarf|necklace|pendant|collar/i], ['waist', /\bbelt\b/i]];
const kindOf = it => EXTRA.find(([, r]) => r.test(`${it.name} ${it.note || ''}`))?.[0];
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
// True-to-life size of a piece in centimetres, judged from its type and proportions.
const cm = it => {
  const r = it.ratio || 1; let w, h;
  if (it.cat === 'jacket' || it.cat === 'top') { if (r < .72) h = 58; else if (r > 1.5) h = 60; else h = lim((it.cat === 'jacket' ? 65 : 62) / r, 44, it.cat === 'jacket' ? 112 : 80); }
  else if (it.cat === 'dress') h = r > .95 ? 82 : 93;
  else if (it.cat === 'bottom') h = lim(27.5 / lim(it.waist || .62, .3, 1) / r, 26, 106);
  else if (it.cat === 'shoes') h = Math.min(32, 36 / r);
  else if (it.cat === 'bag') h = Math.min(36, 32 / r);
  else { const k = kindOf(it); h = k === 'hat' ? 30 / r : k === 'eyes' ? 14 / r : k === 'neck' ? 40 : k === 'tie' ? (r > 1 ? 11 / r : 46) : k === 'waist' ? 27 / r : Math.min(18, 18 / r); }
  h *= lim(+it.k || 1, .5, 2); return { w: h * r, h };
};
const place = (it, slot, n, who) => {
  let { w, h } = cm(it), x = CX, y = 27.5, z = 20; const d = dims(who), a = d.sh / (who === 'm' ? 19.5 : 18), b = (d.hi / 16.5 + d.wa / (who === 'm' ? 14 : 13)) / 2, wide = shape.on && { top: a, layer: a, jacket: a, bottom: b, dress: (d.sh / 18 + d.hi / 16.5) / 2 }[slot]; if (wide) w *= wide;
  if (who === 'm' && shape.on && (slot === 'top' || slot === 'layer' || slot === 'jacket')) h *= 1.07;
  if (slot === 'bottom') { y = 61; z = 15; } else if (slot === 'layer') { y = 27; z = 30; } else if (slot === 'jacket') { y = 26.5; z = 40; }
  else if (slot === 'shoes') { y = 173 - h; z = 12; } else if (slot === 'bag') { x = CX + 35; y = 78; z = 45; }
  else if (slot === 'extra') { const k = kindOf(it); z = 50; if (k === 'hat') y = Math.max(0, 12 - h); else if (k === 'eyes') y = 13 - h / 2; else if (k === 'neck') y = 25; else if (k === 'tie') { y = 30; z = 27; } else if (k === 'waist') y = 62; else { x = 12; y = 26 + n * 26; } }
  return { x: x - w / 2 + (+it.dx || 0), y: y + (+it.dy || 0), w, h, z };
};
const ANKLE = 5.8; // how far each ankle of the figure is from the middle
// Where every piece goes. Shoes come last because they follow the legs of the trousers.
const layout = f => {
  const who = whoIn(f), out = []; let feet = [ANKLE, ANKLE], shoes = null;
  for (const s of SLOTS) [].concat(f[s.id] || []).map(byId).filter(Boolean).forEach((it, n) => {
    const p = place(it, s.id, n, who), { legs, crotch } = s.id === 'bottom' && fits.get(it.front) || {}; if (s.id === 'bottom' && f.tuck) p.z = 25; Object.assign(p, { it, slot: s.id });
    // Trousers are about 28 cm from waist to crotch, which gives their true length even when a photo shows the legs apart.
    if (legs) { const long = 28 / Math.max(crotch, .2); if (!it.sample && !it.k && long > p.h) p.h = Math.min(long > 84 ? 102 : long, p.h * 1.5); if (p.y + p.h > 146 && p.y + p.h < 163 && !it.k && !it.dy) p.h = 163 - p.y; if (p.y + p.h > 125) feet = [CX - p.x - legs[0] * p.w, p.x + legs[1] * p.w - CX].map(v => lim(v, 4.5, 19)); }
    p.open = (s.id === 'jacket' || s.id === 'layer') && !!(f.top || f.dress || s.id === 'jacket' && f.layer) && !f.shut?.includes(s.id); if (s.id === 'shoes') shoes = p; out.push(p);
  });
  const m = shoes && fits.get(shoes.it.front);
  if (m) {
    const it = shoes.it, k = lim(+it.k || 1, .5, 2), w = (m.side ? 17 : 10.5) * k, h = (m.side ? Math.min(26 / m.ratio, /boot|wellie/i.test(it.name) ? 40 : 16) : Math.min(10.5 / m.ratio, 15)) * k, out = m.side ? feet[0] + feet[1] < 13 ? 3.4 : 2.2 : 0, dx = +it.dx || 0, y = 173 - h + (+it.dy || 0), xl = CX - feet[0] - out - w / 2 + dx, xr = CX + feet[1] + out - w / 2 + dx;
    // Side-on shoes point outwards, one each way. Shoes seen from the front keep their own left and right.
    Object.assign(shoes, { x: xl, y, w: xr + w - xl, h, pair: [{ u: m.l, x: xl, w, flip: m.one && m.right }, { u: m.r, x: xr, w, flip: m.one && !m.right }] });
  }
  return { who, feet: feet.map(v => v - ANKLE), list: out };
};
const board = (f, tag = 'span', bare, seen = layout(f), back) => {
  const { who, feet, list } = seen, pc = v => `${(v * 100).toFixed(2)}%`;
  return `<div class="board${back ? ' behind' : ''}"${back ? ' aria-hidden="true"' : ''}>${shape.on && !bare ? back ? figureBack(who, feet) : figure(who, feet) : ''}${list.map(p => {
    const { it, open } = p, u = p.src ? src({ front: p.src }) : src(it), alt = tag === 'button' ? '' : esc(it.name), pic = p.pair ? p.pair.map((s, i) => `<i class="foot" style="left:${pc((s.x - p.x) / p.w)};width:${pc(s.w / p.w)}"><img src="${s.u}" alt="${i ? '' : alt}" draggable="false"${s.flip ? ' class="flip"' : ''}></i>`).join('') : `<img src="${u}" alt="${alt}" draggable="false"${p.flip ? ' class="flip"' : ''}>`, st = (z, m) => `style="left:${pc(p.x / BW)};top:${pc(p.y / BH)};width:${pc(p.w / BW)};height:${pc(p.h / BH)};z-index:${z}${m ? `;${m}` : ''}"`, { css, mark } = under(p, list);
    // Worn open: the two halves swing apart, with the dark inside of the back behind everything.
    return `${open ? `<span class="piece lining" ${st(8)} aria-hidden="true"><img src="${u}" alt=""></span>` : ''}<${tag} class="piece${it.wish ? ' wish' : ''}${open ? ' open' : ''}" data-slot="${p.slot}" data-id="${esc(it.id)}" ${st(p.z, css)} ${mark} ${tag === 'button' ? `aria-label="Adjust ${esc(it.name)}"` : ''}>${open ? `<i class="ol">${pic}</i>` + ['il', 'ir', 'or'].map(c => `<i class="${c}"><img src="${u}" alt="" draggable="false"></i>`).join('') : pic}${it.wish ? HEART : ''}</${tag}>`;
  }).join('')}</div>`;
};

/* ---------- choosing what goes together ---------- */
const CALMCOL = ['Black', 'White', 'Grey', 'Beige', 'Navy', 'Brown'], KNIT = /cardigan|sweater|knit|hoodie|jumper|vest|pullover|fleece/i;
const seasonNow = () => { const m = new Date().getMonth(); return m >= 5 && m <= 8 ? 'warm' : m >= 2 && m <= 10 ? 'mild' : 'cold'; };
let going = '';
const SHIRT = /oxford|\b(?<!t-|t |polo |sweat)shirt/i; // tops that take a tie
// Wishlist pieces only join outfits when that is switched on in settings.
const usable = own => items.filter(i => !i.wish || look0.wishFit && !own);
const bothKinds = () => items.some(i => i.who === 'm') && items.some(i => i.who === 'w');
const lastWorn = i => i.worn?.length ? ago(i.worn[i.worn.length - 1]) : 999;
// Tries many outfits and keeps the best: right for the weather and occasion, colours that sit together, not worn lately.
const suggest = ({ temp = seasonNow(), wet = false, occ = going, skip = [], who = '', own = false } = {}) => {
  const items = usable(own);
  who = shape.kind === 'w' || shape.kind === 'm' ? shape.kind : who || bothKinds() && (Math.random() < .5 ? 'm' : 'w');
  const okFor = i => !who || !i.who || i.who === who, sort = l => Object.fromEntries(CATS.map(c => [c.id, l.filter(i => i.cat === c.id)])); let by = sort(items.filter(okFor)); if (!by.dress.length && !(by.top.length && by.bottom.length)) by = sort(items);
  const rnd = a => a[Math.random() * a.length | 0], chance = p => Math.random() < p;
  const misfit = i => (i.seasons?.length && !i.seasons.includes(temp) ? 9 : 0) + (occ && i.occ?.length && !i.occ.includes(occ) ? 7 : 0) + (occ && !i.occ?.length ? 1 : 0);
  const good = c => { const l = by[c].filter(i => misfit(i) < 5); return l.length ? l : by[c]; }, pool = Object.fromEntries(CATS.map(c => [c.id, good(c.id)]));
  const base = pool.top.filter(i => !KNIT.test(i.name)), knits = by.top.filter(i => KNIT.test(i.name) && misfit(i) < 5); let best = null, high = -1e9;
  for (let t = 0; t < 90; t++) {
    const f = {}, add = (s, l) => { const i = rnd(l); if (i) f[s] = i.id; }, parts = pool.top.length && pool.bottom.length;
    if (pool.dress.length && (!parts || chance(.3))) add('dress', pool.dress); else { add('top', pool.top); add('bottom', pool.bottom); }
    if (knits.length && temp !== 'warm' && (f.dress || base.some(i => i.id === f.top)) && chance(temp === 'cold' ? .45 : .2)) add('layer', knits);
    add('shoes', pool.shoes); const coats = by.jacket.filter(i => misfit(i) < 5); if (coats.length && chance(temp === 'cold' ? 1 : wet ? .9 : temp === 'mild' ? .55 : .04)) add('jacket', coats);
    if (chance(.75)) add('bag', pool.bag); const ex = by.extra.filter(i => misfit(i) < 5 && (kindOf(i) !== 'tie' || SHIRT.test(byId(f.top)?.name || ''))); if (ex.length && chance(.35)) f.extra = [rnd(ex).id];
    const p = idsOf(f).map(byId), loud = new Set(p.filter(i => kindOf(i) !== 'tie').map(i => i.color).filter(c => !CALMCOL.includes(c))); if (!p.length || f.top && f.top === f.layer) continue;
    const s = -p.reduce((a, i) => a + misfit(i) + (lastWorn(i) < 3 ? 5 : lastWorn(i) < 8 ? 2.5 : lastWorn(i) > 30 ? -.3 : 0), 0) - Math.max(0, loud.size - 1) * 3 - (loud.size ? 0 : 1) + Math.random() * 3
      - skip.reduce((a, k) => a + ['top', 'bottom', 'dress', 'shoes', 'jacket'].reduce((b, c) => b + (f[c] && f[c] === k[c] ? { shoes: 1, jacket: 1.5 }[c] || 5 : 0), 0), 0);
    if (s > high) { high = s; best = f; }
  }
  if (best && who) best.who = who;
  return best;
};
// In a closet with clothes for both, the next pick is for the other figure.
const other = f => f?.who && bothKinds() ? f.who === 'm' ? 'w' : 'm' : '';
const setWorn = async (f, day, on) => { for (const it of idsOf(f).map(byId).filter(i => i && !i.wish)) { it.worn = on ? [...new Set([...(it.worn || []), day])].sort() : (it.worn || []).filter(x => x !== day); await put('items', it); } };

/* ---------- Outfit screen ---------- */
let slot = 'top', sel = null;
const wear = (it, s = it.cat) => {
  if (s === 'top' && fit.dress) s = 'layer'; const many = SLOTS.find(x => x.id === s).many;
  if (many) fit[s] = [...(fit[s] || []).filter(x => x !== it.id), it.id].slice(-many); else fit[s] = it.id;
  if (s === 'dress') { delete fit.top; delete fit.bottom; } if (s === 'bottom') delete fit.dress; if (s === 'top' && fit.layer === it.id) delete fit.layer; if (s === 'layer' && fit.top === it.id) delete fit.top; return s;
};
const takeOff = id => { fit = without(fit, x => x === id); };
const drawCount = () => { const n = idsOf(fit).filter(byId).length; $('count').hidden = !n; $('count').textContent = n; };
const saveFit = async (count = true) => { if (count) drawCount(); await kv('fit', fit); };
const chips = (l, on) => l.map(([id, n]) => `<button type="button" class="chip" data-k="${id}" aria-pressed="${on(id)}">${n}</button>`).join('');
const settle = (el, delay = 0) => el.animate([{ transform: 'translateY(-26px) rotate(-5deg)', opacity: 0 }, { transform: 'translateY(5px) rotate(2deg)', opacity: 1, offset: .55 }, { transform: 'none' }], { duration: 440, delay, easing: 'ease-out', fill: 'backwards' });
const drawOutfit = drop => {
  if (sel && !has(fit, sel)) sel = null; const any = idsOf(fit).some(byId);
  $('stage').innerHTML = board(fit, 'button') + (any ? TURN(fit) : '') + (any || shape.on ? '' : '<div class="hint"><h2>What are we wearing?</h2><p>Pick pieces below, or tap Surprise me.</p></div>');
  if (sel) $('stage').querySelector(`button[data-id="${CSS.escape(sel)}"]`)?.classList.add('sel');
  if (drop === true && !calm) $('stage').querySelectorAll('button.piece').forEach((p, i) => settle(p, i * 70));
  const it = sel && byId(sel), s = it && SLOTS.find(x => [].concat(fit[x.id] || []).includes(sel))?.id; $('fitActs').hidden = !!it; $('tweak').hidden = !it;
  if (it) { const o = s === 'jacket' || s === 'layer' ? `<button data-t="shut">${fit.shut?.includes(s) ? 'Wear open' : 'Close it'}</button>` : s === 'top' && fit.bottom ? `<button data-t="tuck">${fit.tuck ? 'Untuck' : 'Tuck in'}</button>` : '';
    $('tweak').innerHTML = `<button data-t="less">Smaller</button><button data-t="more">Bigger</button>${o}${it.k || it.dx || it.dy ? '<button data-t="reset">Reset</button>' : ''}<button data-t="off">Take off</button><button class="main" data-t="done">Done</button>`; $('tweak').dataset.slot = s; }
  $('going').innerHTML = `<button class="chip ai" data-ask>${SPARK}Ask AI</button>` + chips([['', 'Anything'], ...OCCS], k => going === k);
  $('slots').innerHTML = SLOTS.map(c => `<button data-cat="${c.id}" class="${fit[c.id]?.length ? 'has' : ''}" aria-pressed="${slot === c.id}">${c.name}</button>`).join('');
  const c = SLOTS.find(x => x.id === slot), fits = i => (!going || !i.occ?.length || i.occ.includes(going)), list = items.filter(i => i.cat === (c.from || c.id) && (fits(i) && (!i.wish || look0.wishFit) || has(fit, i.id)));
  $('tray').innerHTML = list.length ? list.map(i => `<button data-id="${esc(i.id)}" aria-label="${esc(i.name)}" aria-pressed="${[].concat(fit[slot] || []).includes(i.id)}"><img src="${src(i)}" alt="">${i.wish ? HEART : ''}</button>`).join('') : `<p>${items.some(i => i.cat === (c.from || c.id)) ? 'Nothing here is tagged for this. Try Anything.' : 'Nothing here yet. Add some from the Closet.'}</p>`;
  $('saveLook').disabled = $('clear').disabled = !any;
};
const keepScroll = f => { const a = $('tray').scrollLeft, b = $('slots').scrollLeft, c = $('going').scrollLeft; f(); $('tray').scrollLeft = a; $('slots').scrollLeft = b; $('going').scrollLeft = c; };
$('going').onclick = e => { const b = e.target.closest('button'); if (b && 'ask' in b.dataset) return openAsk(); if (b) { going = b.dataset.k; keepScroll(() => drawOutfit()); $('tray').scrollLeft = 0; } };
$('slots').onclick = e => { const b = e.target.closest('button'); if (b) { slot = b.dataset.cat; sel = null; keepScroll(() => drawOutfit()); $('tray').scrollLeft = 0; } };
$('tray').onclick = guard(async e => {
  const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id, on = [].concat(fit[slot] || []).includes(id), from = b.querySelector('img').getBoundingClientRect(); sel = null;
  if (on) { takeOff(id); sound('off'); } else slot = wear(byId(id), slot); keepScroll(() => drawOutfit()); if (!on) flyOn(id, from); await saveFit();
});
// A picked piece flies from the tray to its place on the figure.
const flyOn = (id, a) => {
  const p = $('stage').querySelector(`button[data-id="${CSS.escape(id)}"]`); if (!p) return; if (calm) return sound('land'); setTimeout(() => sound('land'), 380); const b = p.getBoundingClientRect(), k = Math.min(a.width / b.width, a.height / b.height), x = a.x + a.width / 2 - b.x - b.width / 2, y = a.y + a.height / 2 - b.y - b.height / 2;
  p.style.zIndex = 90; p.animate([{ transform: `translate(${x}px,${y}px) scale(${k})` }, { transform: `translate(${x * .25}px,${y * .2 - 30}px) scale(${(1 + k) / 2}) rotate(-7deg)`, offset: .5 }, { transform: 'translateY(4px) rotate(2deg)', offset: .85 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }).finished.catch(() => {}).then(() => { if (p.isConnected) keepScroll(() => drawOutfit()); });
};
$('tweak').onclick = guard(async e => {
  const t = e.target.closest('button')?.dataset.t, it = byId(sel), s = $('tweak').dataset.slot; if (!t || !it) return;
  if (t === 'done') sel = null; else if (t === 'off') { sound('off'); takeOff(sel); sel = null; } else if (t === 'tuck') fit.tuck = !fit.tuck; else if (t === 'shut') fit.shut = fit.shut?.includes(s) ? fit.shut.filter(x => x !== s) : [...(fit.shut || []), s];
  else { if (t === 'reset') { delete it.k; delete it.dx; delete it.dy; } else it.k = +lim((it.k || 1) * (t === 'more' ? 1.06 : .943), .5, 2).toFixed(3); await put('items', it); }
  drawOutfit(); await saveFit();
});
{ let d = null; const st = $('stage');
  st.addEventListener('pointerdown', e => { const p = e.target.closest('button.piece'); d = p && { p, id: p.dataset.id, x: e.clientX, y: e.clientY, live: p.dataset.id === sel }; if (d?.live) { p.setPointerCapture(e.pointerId); const it = byId(sel), b = p.parentNode.getBoundingClientRect(); Object.assign(d, { it, k: BW / b.width, dx: +it.dx || 0, dy: +it.dy || 0 }); } });
  st.addEventListener('pointermove', e => { if (!d?.live) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (Math.hypot(x, y) > 4) d.moved = true; if (d.moved) d.p.style.transform = `translate(${x}px,${y}px)`; });
  st.addEventListener('pointerup', guard(async e => { const o = d; d = null; if (!o?.moved) return; o.it.dx = +lim(o.dx + (e.clientX - o.x) * o.k, -60, 60).toFixed(1); o.it.dy = +lim(o.dy + (e.clientY - o.y) * o.k, -120, 120).toFixed(1); drawOutfit(); await put('items', o.it); }));
  st.addEventListener('pointercancel', () => { d = null; });
  st.onclick = e => { const p = e.target.closest('button.piece'); if (p) { if (p.dataset.id !== sel) { sel = p.dataset.id; slot = p.dataset.slot; keepScroll(() => drawOutfit()); $('slots').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'center' }); } } else if (sel) { sel = null; keepScroll(() => drawOutfit()); } }; }
$('shareFit').onclick = () => idsOf(fit).some(byId) ? shareFit(fit) : toast('Pick some clothes first');
$('clear').onclick = guard(async () => { fit = {}; drawOutfit(); await saveFit(); });
$('surprise').onclick = guard(async () => { const f = suggest({ skip: [fit], who: other(fit) }); if (!f) return toast('Add some clothes first'); sound('mix'); fit = f; sel = null; drawOutfit(true); await saveFit(); });
$('saveLook').onclick = guard(async () => { const n = await ask('Name this look', '', `Look ${looks.length + 1}`, 'Save'); if (!n) return; const l = { id: uid(), name: n, fit: tidyFit(fit), worn: [], made: Date.now() }; await put('looks', l); looks.unshift(l); sound('done'); toast(`${n} is saved in Looks`); });

/* ---------- Looks screen ---------- */
let look = null;
const drawLooks = () => $('lookGrid').innerHTML = looks.map(l => `<button class="look" data-id="${esc(l.id)}"><div class="stage">${board(l.fit)}</div><strong>${esc(l.name)}</strong><small>${wornText(l.worn)}</small></button>`).join('') || '<div class="empty"><h2>No saved looks yet</h2><p>Put an outfit together and tap Save look to keep it here.</p><button class="main" id="goFit">Make an outfit</button></div>';
$('lookGrid').onclick = e => { if (e.target.id === 'goFit') return show('outfit'); const b = e.target.closest('.look'); if (!b) return; look = looks.find(l => l.id === b.dataset.id); drawLook(); $('lookBox').showModal(); };
const drawLook = () => { $('lName').textContent = look.name; $('lStage').innerHTML = board(look.fit) + TURN(look.fit); $('lSub').textContent = wornText(look.worn); $('lWear').textContent = look.worn.includes(today()) ? 'Not wearing it after all' : 'Wearing this today'; };
$('lWear').onclick = guard(async () => { const d = today(), off = look.worn.includes(d); look.worn = off ? look.worn.filter(x => x !== d) : [...look.worn, d].sort(); await put('looks', look); await setWorn(look.fit, d, !off); if (!off) sound('done'); drawLook(); drawLooks(); });
$('lLoad').onclick = guard(async () => { fit = without(look.fit, id => !byId(id)); await saveFit(); $('lookBox').close(); show('outfit'); });
$('lShare').onclick = () => shareFit(look.fit, look.name);
$('lDel').onclick = guard(async () => { if (!await ask('Delete this look?', 'The clothes stay in the closet.', null, 'Delete')) return; await del('looks', look.id); looks = looks.filter(l => l !== look); $('lookBox').close(); drawLooks(); });
$('lClose').onclick = () => $('lookBox').close();

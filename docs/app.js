const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const framed = (() => { try { return window.top !== window; } catch { return true; } })();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// h: height on the rail in px. hang: shoulder hanger, clip hanger, or none (sits on a shelf).
const CATS = [
  { id: 'jacket', name: 'Jackets', one: 'jacket', h: 180, hang: 'arm' },
  { id: 'top', name: 'Tops', one: 'top', h: 146, hang: 'arm' },
  { id: 'dress', name: 'Dresses', one: 'dress', h: 208, hang: 'arm' },
  { id: 'bottom', name: 'Bottoms', one: 'bottom', h: 200, hang: 'clip' },
  { id: 'shoes', name: 'Shoes', one: 'pair of shoes', h: 74 },
  { id: 'bag', name: 'Bags', one: 'bag', h: 118 },
  { id: 'hat', name: 'Hats', one: 'hat', h: 78 },
  { id: 'jewel', name: 'Jewelry', one: 'piece of jewelry', h: 66 },
  { id: 'extra', name: 'Extras', one: 'extra', h: 74 },
];
const cat = id => CATS.find(c => c.id === id) || CATS.find(c => c.id === 'extra');
const COLS = [['Black', '#26262b'], ['Grey', '#92929a'], ['White', '#f6f4ef'], ['Beige', '#d9c09a'], ['Brown', '#8d5a34'], ['Red', '#cc2436'], ['Pink', '#ee94b2'], ['Orange', '#ec8436'], ['Yellow', '#f4c93c'], ['Green', '#38785a'], ['Blue', '#4d7ab8'], ['Navy', '#22335f'], ['Purple', '#8a5fa8']];
const SAMPLES = [
  ['jacket', 'trench', 'Camel trench', 'Beige'], ['jacket', 'bomber', 'Olive bomber', 'Green'], ['jacket', 'denimjacket', 'Denim jacket', 'Blue'], ['jacket', 'suit', 'Navy suit jacket', 'Navy'], ['jacket', 'puffer', 'Pink puffer', 'Pink'], ['jacket', 'blazer', 'Black blazer', 'Black'],
  ['top', 'breton', 'Striped long sleeve', 'White'], ['top', 'oxford', 'Oxford shirt', 'Blue'], ['top', 'blouse', 'Floral blouse', 'Pink'], ['top', 'polo', 'Green polo', 'Green'], ['top', 'sweater', 'Red knit', 'Red'], ['top', 'hoodie', 'Grey hoodie', 'Grey'], ['top', 'cami', 'Black cami', 'Black'], ['top', 'navytee', 'Navy tee', 'Navy'], ['top', 'tee', 'White tee', 'White'],
  ['dress', 'wrap', 'Polka dot wrap', 'Green'], ['dress', 'sundress', 'Garden sundress', 'Navy'], ['dress', 'slip', 'Satin slip', 'Pink'],
  ['bottom', 'jeans', 'Straight jeans', 'Blue'], ['bottom', 'skirt', 'Pleated skirt', 'Blue'], ['bottom', 'chinos', 'Tan chinos', 'Beige'], ['bottom', 'trousers', 'Wide trousers', 'Black'], ['bottom', 'shorts', 'Green shorts', 'Green'], ['bottom', 'mini', 'Plaid mini', 'Red'], ['bottom', 'darkjeans', 'Dark jeans', 'Navy'],
  ['shoes', 'sneakers', 'White sneakers', 'White'], ['shoes', 'brogues', 'Brown brogues', 'Brown'], ['shoes', 'heels', 'Red mary janes', 'Red'], ['shoes', 'runners', 'Running shoes', 'Grey'], ['shoes', 'loafers', 'Tan loafers', 'Brown'], ['shoes', 'boots', 'Ankle boots', 'Black'],
  ['bag', 'tote', 'Leather tote', 'Brown'], ['bag', 'backpack', 'Backpack', 'Navy'], ['bag', 'minibag', 'Yellow mini bag', 'Yellow'], ['hat', 'hat', 'Sun hat', 'Beige'], ['hat', 'cap', 'Baseball cap', 'Navy'], ['jewel', 'watch', 'Leather watch', 'Brown'], ['jewel', 'necklace', 'Pendant necklace', 'Yellow'], ['jewel', 'hoops', 'Hoop earrings', 'Yellow'], ['jewel', 'bangle', 'Silver bracelet', 'Grey'], ['jewel', 'ring', 'Signet ring', 'Yellow'], ['extra', 'tie', 'Striped tie', 'Red'], ['extra', 'sunnies', 'Sunglasses', 'Red'],
];
// Season (w warm, m mild, c cold) and occasion (e everyday, o work, d dressy, a active) tags for the samples.
const TAGS = { trench: 'mc eod', denimjacket: 'mw e', puffer: 'c ea', blazer: 'mc od', breton: 'mc eo', sweater: 'c eo', blouse: 'wm od', tee: 'wm ea', cami: 'w ed', wrap: 'wm od', sundress: 'w ed', slip: 'wm d', jeans: 'mc e', skirt: 'wm od', trousers: 'mc od', mini: 'mc e', sneakers: 'wmc ea', heels: 'wm d', loafers: 'mc eo', boots: 'mc eod', tote: 'wmc eo', minibag: 'wm ed', hat: 'w e', sunnies: 'wm ead', oxford: 'wmc eod', polo: 'wm eo', navytee: 'wm ea', hoodie: 'mc ea', bomber: 'mc e', suit: 'wmc od', chinos: 'wmc eod', darkjeans: 'mc e', shorts: 'w ea', brogues: 'wmc od', runners: 'wmc ea', backpack: 'wmc eoa', cap: 'wm ea', tie: 'wmc od', watch: 'wmc eo', necklace: 'wmc eod', hoops: 'wmc ed', bangle: 'wmc ed', ring: 'wmc eod' };
// Samples made for one figure, so picks don't mix them up. The rest suit anyone.
const WHO = { w: ['trench', 'puffer', 'blazer', 'blouse', 'cami', 'wrap', 'sundress', 'slip', 'skirt', 'trousers', 'mini', 'heels', 'tote', 'minibag', 'hat', 'necklace', 'hoops'], m: ['oxford', 'polo', 'navytee', 'bomber', 'suit', 'chinos', 'darkjeans', 'shorts', 'brogues', 'tie'] }, whoOf = k => WHO.w.includes(k) ? 'w' : WHO.m.includes(k) ? 'm' : '';
const unTag = k => { const [a, b] = (TAGS[k] || ' ').split(' '), S = { w: 'warm', m: 'mild', c: 'cold' }, O = { e: 'everyday', o: 'work', d: 'dressy', a: 'active' }; return { seasons: [...a].map(x => S[x]), occ: [...b].map(x => O[x]) }; };
const NOBACK = ['sneakers', 'heels', 'loafers', 'boots', 'tote', 'minibag', 'hat', 'sunnies', 'brogues', 'runners', 'backpack', 'cap', 'tie', 'watch', 'necklace', 'hoops', 'bangle', 'ring'];

/* ---------- storage: everything stays in this phone's browser ---------- */
let db = null, items = [], looks = [], fit = {};
const openDb = () => new Promise((ok, no) => { const r = indexedDB.open('my-closet', 1); r.onupgradeneeded = () => { for (const s of ['items', 'looks']) r.result.createObjectStore(s, { keyPath: 'id' }); r.result.createObjectStore('kv'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = (store, mode, f) => db ? new Promise((ok, no) => { const t = db.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error('Storage is full')); }) : Promise.resolve();
const put = (s, v) => { if (!v.sample) changed(); return run(s, 'readwrite', o => o.put(v)); }, del = (s, id) => { changed(); return run(s, 'readwrite', o => o.delete(id)); };
const kv = (k, v) => v === undefined ? run('kv', 'readonly', o => o.get(k)) : run('kv', 'readwrite', o => o.put(v, k));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const byId = id => items.find(i => i.id === id);
const urls = new Map();
const src = (it, side = 'front') => { const v = it[side]; if (!v) return ''; if (typeof v === 'string') return v; if (!urls.has(v)) urls.set(v, URL.createObjectURL(v)); return urls.get(v); };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ago = s => { const [y, m, d] = s.split('-').map(Number), n = new Date(); return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(y, m - 1, d)) / 864e5); };
const when = s => { const n = ago(s); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 14 ? `${n} days ago` : new Date(s + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: n > 300 ? 'numeric' : undefined }); };
const wornText = w => !w?.length ? 'Not worn yet' : `Worn ${w.length === 1 ? 'once' : w.length + ' times'}, last ${when(w[w.length - 1])}`;

let toastT; const toast = t => { const e = $('toast'), top = [...document.querySelectorAll('dialog[open]')].pop(); (top || document.body).append(e); e.textContent = t; requestAnimationFrame(() => e.classList.add('on')); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };
const guard = f => async (...a) => { try { return await f(...a); } catch (e) { console.error(e); toast(/quota|full/i.test(e.name + e.message) ? 'This phone is out of storage, so that was not saved.' : 'That did not work. Please try again.'); } };
const ask = (title, text, val, yes) => new Promise(ok => {
  $('aTitle').textContent = title; $('aText').textContent = text; $('aText').hidden = !text; $('aIn').hidden = val === null; $('aIn').value = val ?? ''; $('aYes').textContent = yes;
  const d = $('ask'); d.returnValue = ''; d.onclose = () => ok(d.returnValue === 'yes' ? (val === null ? true : $('aIn').value.trim() || val) : null); d.showModal(); if (val !== null) $('aIn').select();
});
$('aNo').onclick = () => $('ask').close('');

/* ---------- hangers and bars ---------- */
// Each hanger comes in two forms: arm holds shoulders, clip holds waists. They take their colour from the svg.
const HOOK = 'V20C60 15 69 15 69 8A9 9 0 0 0 51 7', STEEL = 'stroke="#8b929b"', SHINE = 'stroke="#fff" stroke-opacity=".5"';
const CLIPS = (w = 12, c = 'currentColor') => [30, 78].map(x => `<path d="M${x + 6 - w / 2} 36h${w}v24h${-w}z" fill="${c}" stroke="none"/><path d="M${x + 6 - w / 2 + 1.6} 38v19" ${SHINE} stroke-width="1.2"/>`).join('');
const HANGERS = {
  wire: { name: 'Wire', w: 2.7, arm: `<path d="M60 28${HOOK}"/><path d="M60 27C58 32 54 33.500 50 35.500L11 53.500Q6 58.500 13 59.500H107Q114 58.500 109 53.500L70 35.500C66 33.500 62 32 60 27Z"/><path d="M57.500 19.500l5 2.200M57.500 23l5 2.200M57.500 26.500l5 2.200" stroke-width="2"/><path d="M53 5A7 7 0 0 1 67 6.500M48 35.500L16 50.300" ${SHINE} stroke-width=".9"/>`,
    clip: `<path d="M60 28${HOOK}"/><path d="M60 27C56 33 40 36 20 41H100C80 36 64 33 60 27Z"/><path d="M57.500 19.500l5 2.200M57.500 23l5 2.200" stroke-width="2"/><path d="M53 5A7 7 0 0 1 67 6.500" ${SHINE} stroke-width=".9"/>${CLIPS(9)}` },
  wood: { name: 'Wooden', w: 4, arm: `<path d="M60 26${HOOK}"/><path d="M60 24C52 34 22 40 10 54Q8 60 16 60H104Q112 60 110 54C98 40 68 34 60 24Z" fill="currentColor" stroke="none"/><path d="M57 29C48 37 24 44 15 53" stroke="#fff" stroke-opacity=".45" stroke-width="2.4"/><path d="M53 5A7 7 0 0 1 66 6" ${SHINE} stroke-width="1.4"/>`,
    clip: `<path d="M60 40${HOOK}"/><path d="M22 40H98" stroke-width="6"/><path d="M24 38.500H96" stroke="#fff" stroke-opacity=".45" stroke-width="1.6"/>${CLIPS()}` },
  slim: { name: 'Velvet', w: 3, arm: `<path d="M60 30${HOOK}" ${STEEL}/><path d="M60 28C50 35 27 41 13 51Q8 57.500 17 57.500H103Q112 57.500 107 51C93 41 70 35 60 28Z" stroke-width="5.500"/><path d="M29 38.500l3 5M91 38.500l-3 5" stroke-width="3"/><path d="M53 33C44 38 28 43 17 50.500" stroke="#fff" stroke-opacity=".22" stroke-width="3"/>`,
    clip: `<path d="M60 38${HOOK}" ${STEEL}/><path d="M20 40Q60 32 100 40" stroke-width="6.500"/><path d="M22 39Q60 31.500 98 39" stroke="#fff" stroke-opacity=".22" stroke-width="2.6"/>${CLIPS(10, '#8b929b')}` },
  padded: { name: 'Padded', w: 3, arm: `<path d="M60 32${HOOK}" ${STEEL}/><path d="M17 52C30 43 48 39 60 35C72 39 90 43 103 52" stroke-width="15"/><path d="M15 48C30 39 48 35 60 31C72 35 90 39 105 48" stroke="#fff" stroke-opacity=".4" stroke-width="3"/><path d="M28 39l4 13M42 34.500l3 13M92 39l-4 13M78 34.500l-3 13" stroke="#000" stroke-opacity=".2" stroke-width="1.600"/><path d="M60 26C53 20 48 22 49 26S54 31 60 26C67 20 72 22 71 26S66 31 60 26Z" fill="currentColor" stroke="#0003" stroke-width="1"/>`,
    clip: `<path d="M60 36${HOOK}" ${STEEL}/><path d="M22 39H98" stroke-width="13"/><path d="M22 35H98" stroke="#fff" stroke-opacity=".4" stroke-width="2.600"/><path d="M50 33v12M70 33v12" stroke="#000" stroke-opacity=".2" stroke-width="1.600"/>${CLIPS(9, '#8b929b')}<path d="M60 28C53 22 48 24 49 28S54 33 60 28C67 22 72 24 71 28S66 33 60 28Z" fill="currentColor" stroke="#0003" stroke-width="1"/>` },
  tube: { name: 'Tube', w: 6, arm: `<path d="M60 30${HOOK}"/><path d="M60 30C50 36 28 41 14 50.500Q8 57 18 57H102Q112 57 106 50.500C92 41 70 36 60 30Z" stroke-width="7"/><path d="M52 33C42 38 28 42 16 50M53 5A7 7 0 0 1 66 6" stroke="#fff" stroke-opacity=".6" stroke-width="1.800"/>`,
    clip: `<path d="M60 40${HOOK}"/><path d="M20 40H100" stroke-width="7.500"/><path d="M21 38H99M53 5A7 7 0 0 1 66 6" stroke="#fff" stroke-opacity=".6" stroke-width="1.800"/>${CLIPS(11)}` },
};
const BARS = { round: 'Classic', slim: 'Slim', dowel: 'Chunky', pipe: 'Pipe', rope: 'Rope' };
const tint = id => { const c = RAILS.find(x => x[0] === id) || RAILS[0]; return `light-dark(${c[2]},${c[3]})`; };
// The closest choice wins: this piece, then the section or rail it hangs on, then the whole closet.
const hangOf = (it, sec) => { const g = { ...look0.by[it.cat], ...look0.by[sec] }, o = it.hang || {}; return [o.s || g.hangS || look0.hangS, o.c || g.hang || look0.hang]; };
const barOf = c => { const g = look0.by[c] || {}; return [g.barS || look0.barS, g.rail || look0.rail]; };
const hanger = (kind, [s, c]) => { const h = HANGERS[s] || HANGERS.wire; return `<svg class="hang" viewBox="0 0 120 62" style="stroke-width:${h.w};color:${tint(c)}">${h[kind]}</svg>`; };
const bar = ([s, c]) => `<div class="bar b-${s}" style="--rail:${tint(c)}"></div>`;

/* ---------- closet rails ---------- */
let view = 'closet', only = '', q = '', col = '', stale = false, fSeason = '', fOcc = '', shown = [];
const HEART = '<i class="wb"><svg viewBox="0 0 24 24"><path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z"/></svg></i>';
const match = i => seenIn(i) && (!q || `${i.name} ${i.brand || ''} ${i.note || ''} ${i.shop || ''} ${i.color}`.toLowerCase().includes(q)) && (!col || i.color === col) && (!fSeason || !i.seasons?.length || i.seasons.includes(fSeason)) && (!fOcc || !i.occ?.length || i.occ.includes(fOcc)) && (!stale || !i.wish) && (!stale || !i.worn?.length || ago(i.worn[i.worn.length - 1]) >= 60);
const CAM = '<i class="wb cam"><svg viewBox="0 0 24 24"><path d="M4 8h4l1.500-2.500h5L16 8h4v11H4Z"/><circle cx="12" cy="13" r="3"/></svg></i>';
const peg = (it, c, max, rowH, sec) => {
  const r = it.ratio || 1, real = cm({ ...it, k: 1 }).h / { jacket: 84, top: 62, dress: 93, bottom: 92 }[c.id]; let h = c.hang ? c.h * lim(real, .5, 1.06) : c.h, w = h * r; if (w > max) { w = max; h = w / r; }
  const front = c.hang === 'arm' ? Math.max(50, Math.min(74, w * .5)) : Math.min(84, w * .8);
  return `<button class="peg${it.wish ? ' wish' : ''}" data-id="${esc(it.id)}" aria-label="${esc(it.name)}${it.wish ? ', on the wishlist' : ''}" style="--h:${rowH || (c.hang ? c.h : Math.round(h))}px;--gw:${w.toFixed(0)}px;--gh:${h.toFixed(0)}px;--hw:${front.toFixed(0)}px"><span class="sw ${c.hang || ''}">${c.hang ? hanger(c.hang, hangOf(it, sec)) : ''}<canvas class="sh" width="44" height="44"></canvas><img src="${src(it)}" alt="" draggable="false">${c.hang ? '<canvas hidden></canvas>' : ''}${it.wish ? HEART : it.stand ? CAM : ''}</span><span class="nm">${esc(it.name)}</span></button>`;
};
const filtered = () => !!(q || col || stale || fSeason || fOcc);
const unfilter = () => { q = col = fSeason = fOcc = ''; stale = false; $('q').value = ''; $('stale').setAttribute('aria-pressed', false); drawDots(); };
const seenIn = i => !i.wish || look0.wishShow;
const drawCats = () => $('cats').innerHTML = [['', 'Everything'], ...sections.map(s => [s.id, esc(s.name)]), ...CATS.filter(c => items.some(i => i.cat === c.id && seenIn(i))).map(c => [c.id, c.name]), ...(look0.wishShow ? [['wish', 'Wishlist']] : []), ['+', 'New section']].map(([id, n]) => `<button data-cat="${id}" aria-pressed="${only === id}">${n}</button>`).join('');
const PEN = '<svg viewBox="0 0 24 24"><path d="M4 7h10M4 12h7M4 17h6M14 18l.6-3L20 9.500l2 2L16.800 17Z"/></svg>', BRUSH = '<svg viewBox="0 0 24 24"><path d="M4 20c4 0 5-2 5-4a2.500 2.500 0 0 0-5 0c0 2-1 3-1 3M9 14L19 4l2 2-10 10"/></svg>';
const drawCloset = () => {
  const sec = secOf(only), wishing = only === 'wish' && look0.wishShow; if (only && !sec && !wishing && !items.some(i => i.cat === only && seenIn(i))) only = '';
  drawCats(); shown = []; $('group').hidden = !!only || filtered() || !sections.length; $('group').innerHTML = chips([['type', 'By type'], ['sec', 'My sections']], k => look0.group === k);
  const live = items.filter(match), wide = Math.min(innerWidth, 1100), filtering = filtered(), types = l => CATS.map(c => ({ id: c.id, name: c.name, list: l.filter(i => i.cat === c.id) })).filter(g => g.list.length); let html = '';
  let groups = sec ? [{ id: sec.id, name: sec.name, sec, list: live.filter(i => inSec(sec, i)) }] : wishing ? types(live.filter(i => i.wish)) : types(only ? live.filter(i => i.cat === only) : live);
  if (!only && !filtering && sections.length && look0.group === 'sec') { const rest = live.filter(i => !sections.some(s => inSec(s, i))); groups = [...sections.map(s => ({ id: s.id, name: s.name, sec: s, list: live.filter(i => inSec(s, i)) })), ...(rest.length ? [{ id: 'rest', name: 'Everything else', list: rest }] : [])]; }
  for (const g of groups) {
    const hung = g.list.filter(i => cat(i.cat).hang), flat = g.list.filter(i => !cat(i.cat).hang), sid = g.sec?.id; shown.push(...[...hung, ...flat].map(i => i.id));
    const tool = (d, label, art) => `<button class="fit" ${d} aria-label="${esc(label)}">${art}</button>`, inner = `${esc(g.name)} <span>${g.list.length}</span>`;
    const head = `<h2>${g.id === 'rest' ? `<b>${inner}</b>` : `<button data-cat="${only ? '' : g.id}">${inner}</button>`}<i class="tools">${g.sec ? tool(`data-sec="${sid}"`, `Edit ${g.name}`, PEN) : ''}${wishing || g.id === 'rest' ? '' : tool(`data-style="${hung.length ? g.id : 'shelf'}"`, hung.length ? `Hanger and bar style for ${g.name}` : 'Shelf colour', BRUSH)}</i></h2>`;
    if (!g.list.length) { html += `<section class="rail">${head}<p class="bare">${filtering ? 'Nothing here matches.' : 'Nothing here yet.'}${filtering ? '' : ` <button data-sec="${sid}">Choose pieces</button>`}</p></section>`; continue; }
    [hung, flat].filter(l => l.length).forEach((list, part) => {
      const hang = list === hung, kind = hang ? '' : ' shelf', plank = hang ? '' : '<div class="plank"></div>', rod = hang ? bar(barOf(g.id)) : '', tall = Math.max(...list.map(i => cat(i.cat).h));
      if (only || filtering) {
        const n = Math.max(3, Math.floor(wide / 170)), cell = (wide - 24) / n - 8;
        for (let k = 0; k < list.length; k += n) { const row = list.slice(k, k + n), named = !k && !part, rowH = hang ? Math.round(Math.max(...row.map(i => Math.min(cat(i.cat).h * 1.06, cell / (i.ratio || 1))))) : 0; html += `<section data-rail="${g.id}" class="rail grid${kind}${named ? ' named' : ''}" style="--n:${n}">${named ? head : ''}${rod}<div class="scroll">${row.map(i => peg(i, cat(i.cat), cell, rowH, sid)).join('')}</div>${plank}</section>`; }
      } else html += `<section data-rail="${g.id}" class="rail${kind}">${part ? '' : head}${rod}<div class="scroll" tabindex="-1">${list.map(i => peg(i, cat(i.cat), hang ? 168 : 150, hang ? tall : 0, sid)).join('')}</div>${plank}</section>`;
    });
  }
  shown = [...new Set(shown)]; const have = items.some(seenIn);
  if (!html) html = wishing && !filtering ? '<div class="empty"><h2>Nothing on the wishlist yet</h2><p>Take a photo in a shop, or save a screenshot of something you like, and hang it here.</p><button class="main" id="noteAdd">Add to the wishlist</button></div>' : have ? '<div class="empty"><h2>Nothing matches</h2><p>Try another colour or word.</p><button id="unfilter">Show everything</button></div>' : '<div class="empty"><h2>An empty rail</h2><p>Photograph the first piece and hang it up.</p><button class="main" id="noteAdd">Add clothes</button></div>';
  else if (!only && items.some(i => i.sample)) html += `<div class="note"><span>${items.every(i => i.sample) ? 'These are sample clothes, here so you can play.' : 'Some of these are sample clothes.'}</span><button id="noteAdd">Add your own</button></div>`;
  $('rails').innerHTML = html; $('rails').querySelectorAll('.peg').forEach(shade); rig();
};

/* Swinging. Each hanger is a damped pendulum pushed by changes in the rail's scroll speed. */
// A soft shadow on the wall behind each piece: its outline drawn tiny and spread, which blurs smoothly when enlarged.
const shade = p => {
  const img = p.querySelector('img'), c = p.querySelector('.sh'), go = () => { if (!img.naturalWidth) return; const x = c.getContext('2d'), t = document.createElement('canvas'); t.width = t.height = 44; const y = t.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(img, 6, 6, 32, 32); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#1d1430'; y.fillRect(0, 0, 44, 44);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const d = i * i + j * j; if (d > 10) continue; x.globalAlpha = .075 * (1 - d / 14); x.drawImage(t, i, j); } };
  img.complete ? go() : img.addEventListener('load', go, { once: true });
};
/* Fabric. While a piece moves, a canvas redraws it in thin columns whose lengths wave, so the hem ripples and folds catch light. */
const wavy = (cv, img, o) => {
  const { w, h, amp, t, seed = 0, flip } = o, k = Math.min(2, devicePixelRatio || 1), pad = Math.ceil(o.pad * k), W = Math.round(w * k), H = Math.round(h * k), n = Math.max(20, Math.min(90, Math.round(w / 3.5)));
  if (!cv.pic || cv.from !== img.src || cv.pic.width !== W || cv.pic.height !== H) { cv.pic = document.createElement('canvas'); cv.pic.width = W; cv.pic.height = H; cv.from = img.src; const p = cv.pic.getContext('2d'); p.imageSmoothingQuality = 'high'; if (flip) { p.translate(W, 0); p.scale(-1, 1); } p.drawImage(img, 0, 0, W, H); cv.width = W; cv.height = H + pad; cv.style.width = w + 'px'; cv.style.height = (h + pad / k) + 'px'; }
  const x = cv.getContext('2d'), A = amp * k; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, cv.width, cv.height);
  const cut = i => Math.round(i * W / n), wave = u => Math.sin(u * 8.5 - t * .0085 + seed) * .7 + Math.sin(u * 15 + t * .0061 + seed * 2) * .3;
  for (let i = 0; i < n; i++) { const a = cut(i), b = cut(i + 1); x.drawImage(cv.pic, a, 0, b - a, H, a, 0, b - a, H + wave((i + .5) / n) * A); }
  x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, 0, W, 0), f = Math.min(.2, amp / o.pad * .22);
  for (let i = 0; i <= 14; i++) { const v = wave(i / 14 + .05) * f; g.addColorStop(i / 14, v > 0 ? `rgba(255,255,255,${v.toFixed(3)})` : `rgba(20,5,15,${(-v * 1.3).toFixed(3)})`); }
  x.fillStyle = g; x.fillRect(0, H * .12, W, H + pad);
};
const flap = (cv, img, on) => { if (cv.hidden === on) { cv.hidden = !on; img.style.visibility = on ? 'hidden' : ''; } };
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(l => l.forEach(e => { e.target.near = e.isIntersecting; if (e.isIntersecting) wake(); }), { rootMargin: '40px' }) : null;
let rigs = [], raf = 0, last = 0, bank = 0;
const rig = () => {
  seen?.disconnect(); rigs = [...document.querySelectorAll('.rail')].filter(el => el.querySelector('.scroll')).map((el, ri) => {
    const sc = el.querySelector('.scroll'), grid = el.classList.contains('grid'), shelf = el.classList.contains('shelf');
    const r = { sc, grid, shelf, x: 0, vel: 0, pegs: [...sc.children].map((p, i) => ({ p, i, el: p.firstElementChild, img: p.querySelector('img'), cv: p.querySelector('canvas:not(.sh)'), e: 0, s: i * 1.7 + ri, a: calm ? 0 : (i % 2 ? 1 : -1) * (shelf ? 1.5 : 7 + (i * 5 + ri * 3) % 6), v: 0, k: .85 + ((i * 37 + ri * 11) % 10) / 30 })) };
    if (!grid && !shelf) sc.scrollLeft = 78 * Math.min(2, Math.floor((r.pegs.length - 1) / 2));
    r.x = sc.scrollLeft; r.w = sc.clientWidth; r.pegs.forEach(g => g.c = g.p.offsetLeft + g.p.offsetWidth / 2);
    sc.addEventListener('scroll', wake, { passive: true }); pose(r); if (seen) seen.observe(sc); else sc.near = true; return r;
  });
  wake();
};
const ripple = (r, now) => {
  for (const g of r.pegs) if (g.cv) {
    const on = g.e > .12 && r.sc.near && (r.grid || Math.abs(g.c - r.x - r.w / 2) < r.w / 2 + 70) && g.img.complete && g.img.naturalWidth;
    if (on) { g.gw ||= g.img.offsetWidth; g.gh ||= g.img.offsetHeight; wavy(g.cv, g.img, { w: g.gw, h: g.gh, amp: Math.min(8, g.e * (g.soft ??= .35 + softOf(byId(g.p.dataset.id) || {}) * 1.25)), pad: 9, t: now, seed: g.s }); }
    flap(g.cv, g.img, !!on);
  }
};
const pose = r => {
  for (const g of r.pegs) {
    if (r.grid || r.shelf) { g.el.style.transform = `rotate(${g.a.toFixed(2)}deg)`; continue; }
    const d = Math.max(-1.6, Math.min(1.6, (g.c - r.x - r.w / 2) / 78)), t = Math.max(-1, Math.min(1, d));
    // Away from the middle a piece turns edge-on, as on a real rail; the middle one faces you.
    g.el.style.transform = `translateX(${(t * 34).toFixed(1)}px) perspective(620px) rotate(${g.a.toFixed(2)}deg) rotateY(${(t * -58).toFixed(1)}deg)`;
    g.p.style.zIndex = 20 - Math.round(Math.abs(d) * 8);
  }
};
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
const tick = now => {
  raf = 0; bank = Math.min(60, bank + now - last); last = now; let busy = false; const n = Math.floor(bank / 16); bank -= n * 16;
  if (!n) busy = true;
  else for (const r of rigs) {
    const x = r.sc.scrollLeft, vel = (x - r.x) / n, push = calm ? 0 : Math.max(-60, Math.min(60, vel - r.vel)) * (r.shelf ? .03 : .17);
    let live = Math.abs(vel) > .1 || Math.abs(r.vel) > .1; r.x = x; r.vel = vel;
    for (const g of r.pegs) {
      g.v += push * g.k; for (let i = 0; i < n; i++) { g.v += -.017 * g.k * g.a - .035 * g.v; g.a += g.v; }
      if (Math.abs(g.a) > 30) { g.a = Math.sign(g.a) * 30; g.v *= -.3; }
      const L = r.pegs[g.i - 1]; if (L && !r.shelf && !r.grid && r.sc.near) { const hit = g.a - L.a < -13; if (hit && !g.hit) click(Math.abs(g.v - L.v) / 3); g.hit = hit; }
      if (Math.abs(g.a) > .06 || Math.abs(g.v) > .03) live = true; else g.a = g.v = 0;
      const want = calm || !g.cv ? 0 : Math.abs(g.v) * 3.4 + Math.abs(g.a) * .16; g.e += (want - g.e) * (want > g.e ? .3 : .045) * n; if (g.e > .12) live = true;
    }
    if (live || r.wasLive) { pose(r); ripple(r, now); } r.wasLive = live; busy ||= live;
  }
  if (busy) wake2();
};
const wake2 = () => { raf = requestAnimationFrame(tick); };
const nudge = el => { for (const r of rigs) for (const g of r.pegs) if (g.p === el && !calm) { g.v += r.shelf ? .5 : 2.4; wake(); } };

let mouse = null, dragged = false;
$('rails').addEventListener('pointerdown', e => { dragged = false; const s = e.target.closest('.scroll'); if (e.pointerType === 'mouse' && s) mouse = { s, x: e.clientX, l: s.scrollLeft }; });
addEventListener('pointermove', e => { if (!mouse) return; if (Math.abs(e.clientX - mouse.x) > 5) dragged = true; mouse.s.scrollLeft = mouse.l - (e.clientX - mouse.x); });
addEventListener('pointerup', () => mouse = null);
$('rails').addEventListener('pointerover', e => { const p = e.target.closest('.peg'); if (p && e.pointerType === 'mouse' && !p.contains(e.relatedTarget)) nudge(p); });
$('rails').onclick = e => {
  const st = e.target.closest('[data-style]'); if (st) return openFit(st.dataset.style); const se = e.target.closest('[data-sec]'); if (se) return editSection(se.dataset.sec);
  const p = e.target.closest('.peg'), c = e.target.closest('[data-cat]');
  if (p) { if (!dragged) openDetail(p.dataset.id, p.querySelector('img')); }
  else if (c) { only = c.dataset.cat; drawCloset(); scrollTo(0, 0); }
  else if (e.target.id === 'noteAdd') openEditor();
  else if (e.target.id === 'unfilter') { unfilter(); drawCloset(); }
};
$('cats').onclick = e => { const b = e.target.closest('button'); if (b?.dataset.cat === '+') return guard(async () => { const s = await newSection(); if (s) { drawCloset(); editSection(s.id); } })(); if (b) { only = b.dataset.cat; drawCloset(); $('cats').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); } };
const dot = (n, h, on) => `<button class="dot" data-col="${n}" aria-label="${n}" aria-pressed="${on}"><i style="--c:${h}"></i></button>`;
const drawDots = () => { $('fTags').innerHTML = chips(SEASONS, k => fSeason === k) + chips(OCCS, k => fOcc === k); $('dots').innerHTML = COLS.filter(c => items.some(i => i.color === c[0])).map(c => dot(...c, col === c[0])).join(''); };
$('fTags').onclick = e => { const k = e.target.closest('button')?.dataset.k, l = $('fTags').scrollLeft; if (!k) return; if (SEASONS.some(s => s[0] === k)) fSeason = fSeason === k ? '' : k; else fOcc = fOcc === k ? '' : k; drawDots(); $('fTags').scrollLeft = l; drawCloset(); };
$('findBtn').onclick = () => { const f = $('finder'); f.hidden = !f.hidden; $('findBtn').setAttribute('aria-expanded', !f.hidden); if (f.hidden) { if (filtered()) { unfilter(); drawCloset(); } } else drawDots(); };
$('q').oninput = e => { q = e.target.value.trim().toLowerCase(); drawCloset(); };
$('dots').onclick = e => { const b = e.target.closest('button'); if (b) { col = col === b.dataset.col ? '' : b.dataset.col; drawDots(); drawCloset(); } };
$('stale').onclick = e => { stale = !stale; e.target.setAttribute('aria-pressed', stale); drawCloset(); };

/* ---------- one piece, up close ---------- */
let cur = null, S = { y: 0, v: 0, to: 0, z: 0, zv: 0, e: 0, hold: false }, sraf = 0;
const spinStep = () => {
  sraf = 0; if (!$('detail').open) return;
  if (!S.hold) { S.v += (S.to - S.y) * .022 - S.v * .16; S.y += S.v; }
  S.zv += -S.z * .02 - S.zv * .05; S.z += S.zv;
  $('spin').style.transform = `rotateZ(${S.z.toFixed(2)}deg) rotateY(${S.y.toFixed(2)}deg)`;
  const swing = calm || $('spin').className ? 0 : Math.abs(S.v) * .9 + Math.abs(S.zv) * 5 + Math.abs(S.z) * .5; S.e += (swing - S.e) * (swing > S.e ? .25 : .035);
  const a = ((S.y % 360) + 360) % 360, back = a > 90 && a < 270; let moving = S.e > .2;
  $('spin').querySelectorAll('.face').forEach((f, i) => { const img = f.firstElementChild, cv = f.lastElementChild, on = moving && !!i === back && img.complete && !!img.naturalWidth;
    if (on) { const k = Math.min(img.offsetWidth / img.naturalWidth, img.offsetHeight / img.naturalHeight), w = img.naturalWidth * k; cv.style.left = img.offsetLeft + (img.offsetWidth - w) / 2 + 'px'; cv.style.top = img.offsetTop + 'px'; wavy(cv, img, { w, h: img.naturalHeight * k, amp: Math.min(16, S.e), pad: 20, t: performance.now() * .8, seed: i, flip: f.classList.contains('m') }); }
    flap(cv, img, on); });
  if (moving || S.hold || Math.abs(S.to - S.y) > .1 || Math.abs(S.v) > .05 || Math.abs(S.z) > .05 || Math.abs(S.zv) > .02) sraf = requestAnimationFrame(spinStep); else { S.y = S.to = ((S.to % 360) + 360) % 360; }
};
const spinGo = () => { if (calm) { S.y = S.to; S.v = S.z = S.zv = S.e = 0; } if (!sraf) sraf = requestAnimationFrame(spinStep); };
const drawDetail = () => {
  const it = byId(cur), c = cat(it.cat), at = shown.indexOf(cur), bk = src(it, 'back');
  $('spin').className = c.hang ? '' : 'flat'; $('dHang').hidden = !c.hang;
  $('spin').innerHTML = `${c.hang ? hanger(c.hang, hangOf(it)) : ''}<div class="face"><img src="${src(it)}" alt="${esc(it.name)}, front"><canvas hidden></canvas></div><div class="face b${bk ? '' : ' m'}"><img src="${bk || src(it)}" alt=""><canvas hidden></canvas></div>`;
  $('dName').textContent = it.name; $('dSub').textContent = [it.price, it.stand && 'stand-in picture', it.wish && !/^https?:/i.test(it.shop || '') && it.shop, it.brand, it.size && `size ${it.size}`, it.color, !it.wish && it.shop && !/^https?:/i.test(it.shop) && `from ${it.shop}`, !it.wish && it.bought && `bought ${dayName(it.bought, { day: 'numeric', month: 'short', year: 'numeric' })}`, !it.wish && perWear(it), it.note].filter(Boolean).join(', '); $('dPhoto').hidden = !it.stand;
  $('dShop').hidden = !(it.wish && /^https?:\/\//i.test(it.shop || '')); $('dShop').href = $('dShop').hidden ? '#' : it.shop; $('dWore').hidden = !!it.wish; $('dBuy').hidden = !it.wish; $('tag').firstElementChild.textContent = it.wish ? 'On the wishlist' : wornText(it.worn); $('dAdd').textContent = has(fit, cur) ? 'Take out of outfit' : 'Add to outfit';
  $('dWore').textContent = it.worn?.includes(today()) ? 'Worn today (undo)' : 'Wore it today';
  $('dPos').textContent = `${at + 1} of ${shown.length}`; document.querySelector('.step').hidden = shown.length < 2;
};
const openDetail = (id, from) => {
  cur = id; if (!shown.includes(id)) shown = items.map(i => i.id); const box = from?.getBoundingClientRect(); drawDetail(); $('detail').showModal(); $('dBack').focus({ preventScroll: true });
  document.documentElement.style.overflow = 'hidden'; sound('turn'); S = { y: -340, v: 0, to: 0, z: 0, zv: 0, e: 0, hold: false }; spinGo();
  if (box && !calm) { const m = $('mover'), t = m.getBoundingClientRect(), k = box.height / t.height; m.animate([{ transform: `translate(${box.x + box.width / 2 - t.x - t.width / 2}px,${box.y + box.height / 2 - t.y - t.height / 2}px) scale(${k})` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.9,.25,1.08)' }); }
};
$('detail').onclose = () => { document.documentElement.style.overflow = ''; if (view === 'closet') { const p = document.querySelector(`.peg[data-id="${cur}"]`); if (p) nudge(p); } };
const step = n => { const i = shown.indexOf(cur); cur = shown[(i + n + shown.length) % shown.length]; drawDetail(); sound('turn', .8); S = { y: n * -170, v: 0, to: 0, z: n * 9, zv: 0, e: 8, hold: false }; spinGo(); const t = $('tag'); t.style.animation = 'none'; t.offsetWidth; t.style.animation = ''; };
$('dPrev').onclick = () => step(-1); $('dNext').onclick = () => step(1); $('dBack').onclick = () => $('detail').close();
$('detail').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
{ let p = null; const t = $('turn');
  t.onpointerdown = e => { p = { x: e.clientX, x0: e.clientX, v: 0 }; S.hold = true; S.v = 0; t.setPointerCapture(e.pointerId); spinGo(); };
  t.onpointermove = e => { if (!p) return; const d = e.clientX - p.x; p.x = e.clientX; p.v = d; S.y += d * .8; S.zv += d * -.012; };
  const up = () => { if (!p) return; const tap = Math.abs(p.x - p.x0) < 6; S.hold = false; S.to = tap ? (Math.round(S.y / 180) + 1) * 180 : Math.round((S.y + p.v * 9) / 180) * 180; S.v = tap ? 0 : p.v * .8; if (tap) S.zv += .9; if (tap || Math.abs(p.v) > 5) sound('turn', tap ? 1 : lim(Math.abs(p.v) / 18, .4, 1)); p = null; spinGo(); };
  t.onpointerup = t.onpointercancel = up; }
$('dWore').onclick = guard(async () => { const it = byId(cur), d = today(); it.worn = it.worn?.includes(d) ? it.worn.filter(x => x !== d) : [...(it.worn || []), d].sort(); await put('items', it); drawDetail(); });
$('dSec').onclick = () => pieceSections(byId(cur));
$('dBuy').onclick = guard(async () => { const it = byId(cur); delete it.wish; it.made = Date.now(); it.worn = []; await put('items', it); items.sort((a, b) => (b.made || 0) - (a.made || 0)); sound('done'); toast(`${it.name} is in your closet now`); drawDetail(); if (view === 'closet') drawCloset(); });
$('dHang').onclick = () => openFit('piece');
$('dEdit').onclick = () => { const id = cur; $('detail').close(); openEditor(byId(id)); };
$('dAdd').onclick = guard(async () => {
  const it = byId(cur), was = has(fit, cur), img = $('spin').querySelector('.face img').getBoundingClientRect();
  if (was) { sound('off'); takeOff(cur); await saveFit(); drawDetail(); return; }
  if (it.wish && !look0.wishFit) { if (!await ask('Use wishlist clothes in outfits?', 'You can turn this off again in settings.', null, 'Use them')) return; look0.wishFit = true; picks = null; await kv('style', look0); }
  wear(it); await saveFit(false); $('detail').close(); await fly(src(it), img); drawCount(); toast(`${it.name} is in your outfit`);
});
const fly = (url, a) => {
  const b = document.querySelector('[data-view=outfit]'), r = b.getBoundingClientRect(); if (calm) return Promise.resolve();
  const i = new Image(); i.src = url; i.className = 'fly'; i.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.width}px;height:${a.height}px`; document.body.append(i);
  const x = r.x + r.width / 2 - a.x - a.width / 2, y = r.y + 16 - a.y - a.height / 2;
  return i.animate([{ transform: 'none' }, { transform: `translate(${x * .3}px,-40px) scale(.6) rotate(-10deg)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${x}px,${y}px) scale(.05) rotate(24deg)` }], { duration: 650, easing: 'ease-out' }).finished.catch(() => {}).then(() => { i.remove(); sound('land'); b.animate([{ transform: 'none' }, { transform: 'scale(1.18,.86)' }, { transform: 'scale(.94,1.08)' }, { transform: 'none' }], { duration: 380 }); });
};

/* ---------- add and edit ---------- */
let E = null; // { it, queue, total, base: photo canvas, res: cutout canvas, taps, front, back }
const openEditor = it => {
  E = { it, queue: [], total: 0, taps: [], wish: it ? !!it.wish : only === 'wish', kid: it?.kid, secs: sections.filter(s => it ? inSec(s, it) : s.id === only).map(s => s.id), cat: it?.cat || (CATS.some(c => c.id === only) ? only : 'top'), color: it?.color || '', seasons: [...(it?.seasons || [])], occ: [...(it?.occ || [])], tilt: 0, front: it?.front, back: it?.back };
  $('eTitle').textContent = it ? 'Edit' : 'Add clothes'; $('eCancel').textContent = 'Cancel'; $('batch').hidden = true; $('pick').hidden = !!it; $('edit').hidden = !it; drawBrands(); $('eSave').hidden = !it; $('eDel').hidden = !it; $('files').value = '';
  if (it) { $('eName').value = it.name; $('eNote').value = it.note || ''; $('eBrand').value = it.brand || ''; $('eSize').value = it.size || ''; $('cutTools').hidden = true; $('cutMsg').textContent = ''; showStill(src(it)); drawForm(); $('fixPhoto').hidden = false; } else $('fixPhoto').hidden = true;
  if (it) { $('ePrice').value = it.price || ''; $('eShop').value = it.shop || ''; } drawOwn(); $('editor').showModal(); if (!it && drafts.length) showBatch();
};
const drawOwn = () => { $('eOwn').innerHTML = chips([['', 'In my closet'], ['wish', 'On my wishlist']], k => (E.wish ? 'wish' : '') === k); $('eWish').hidden = !E.wish; $('ownTips').hidden = $('pickDemo').hidden = E.wish; $('pick').querySelector('h3').textContent = E.wish ? 'The app cuts the clothes out for you' : 'One photo can add several pieces'; $('wishTips').hidden = !E.wish; };
$('eOwn').onclick = e => { const b = e.target.closest('button'); if (b) { E.wish = !!b.dataset.k; drawOwn(); } };
$('eSecs').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { E.secs = E.secs.includes(k) ? E.secs.filter(x => x !== k) : [...E.secs, k]; drawForm(); } };
const showStill = async u => { const i = new Image(); i.src = u; await i.decode().catch(() => {}); const c = $('cut'); c.width = i.naturalWidth || 1; c.height = i.naturalHeight || 1; c.getContext('2d').drawImage(i, 0, 0); };
const formKid = () => isKid({ kid: E.kid, size: $('eSize').value, name: $('eName').value, brand: $('eBrand').value });
const drawForm = () => {
  $('eCats').innerHTML = CATS.map(c => `<button type="button" data-cat="${c.id}" aria-pressed="${E.cat === c.id}">${c.name}</button>`).join('');
  $('eCols').innerHTML = COLS.map(c => dot(...c, E.color === c[0])).join('');
  $('eSeasons').innerHTML = chips(SEASONS, k => E.seasons.includes(k)); $('eOccs').innerHTML = chips(OCCS, k => E.occ.includes(k));
  $('eKid').setAttribute('aria-pressed', formKid());
  $('eSecRow').hidden = !sections.length; $('eSecs').innerHTML = chips(sections.map(s => [s.id, esc(s.name)]), k => E.secs.includes(k));
  $('backTxt').textContent = E.back ? 'Replace photo of the back' : 'Add photo of the back'; $('eTitle').textContent = E.it ? 'Edit' : E.total > 1 ? `Photo ${E.total - E.queue.length} of ${E.total}` : 'Add clothes';
  $('eSave').textContent = E.queue.length ? 'Next' : 'Save';
};
// How wide a skirt or pair of trousers is at the waist, as a share of the picture: this sets its size on the figure.
const waistOf = async it => { if (it.cat !== 'bottom') return undefined; const i = new Image(); i.src = src(it); await i.decode(); const c = document.createElement('canvas'); c.width = 100; c.height = 40; const x = c.getContext('2d'); x.drawImage(i, 0, 0, i.naturalWidth, i.naturalHeight * .12, 0, 0, 100, 40); const d = x.getImageData(0, 14, 100, 12).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 128) n++; return +(n / 1200).toFixed(3); };
const recut = () => {
  if (E.busy) return;
  const on = $('cutOn').getAttribute('aria-pressed') === 'true'; let msg = '';
  if (on) { const r = Cutout.remove(E.base, +$('cutAmt').value, E.taps, E.mask); E.res = r.canvas; E.gone = r.gone;
    msg = r.kept < .02 ? 'Almost everything was removed. Slide to the left, or turn off Remove background.' : r.kept > .97 ? 'No background found to remove. Tap it to remove it.' : E.mask ? 'Not quite right? Tap leftover background to remove it, or tap a missing part to bring it back.' : 'Tap any leftover background to remove it.';
  } else { E.res = E.base; E.gone = null; }
  if ($('cutLight').getAttribute('aria-pressed') === 'true') E.res = Cutout.light(E.base, E.res, on ? E.mask : null); if (E.tilt) E.res = Cutout.tilt(E.res, E.tilt);
  const c = $('cut'); c.width = E.res.width; c.height = E.res.height; c.getContext('2d').drawImage(E.res, 0, 0); $('cutMsg').textContent = msg; $('cutUndo').disabled = !on || !E.taps.length; $('cutAmt').disabled = !on; $('cutMsg').dataset.kept = on;
};
// The first photo waits for the finder to download; after that it works offline. Any failure falls back to plain-background removal.
const findClothes = async () => {
  const mine = E, c = $('cut'); c.width = E.base.width; c.height = E.base.height; c.getContext('2d').drawImage(E.base, 0, 0);
  const say = t => { if (E === mine) $('cutMsg').textContent = t; }; say('Cutting it out…'); E.busy = true; $('cutWrap').classList.add('busy'); $('eSave').disabled = true;
  try { E.mask = await Cutout.find(E.base, p => say(p < 1 ? `Getting the cutout tool ready, ${Math.round(p * 100)}%. This happens once.` : 'Cutting it out…')); sound('ready'); }
  catch (e) { if (E !== mine) throw e; console.warn('cutout model', e); mine.mask = null; }
  finally { mine.busy = false; if (E === mine) { $('cutWrap').classList.remove('busy'); $('eSave').disabled = false; } }
};
const loadPhoto = async blob => {
  const c = await Cutout.load(blob); E.base = E.photo = c; E.parts = null; framing(false); E.taps = []; E.tilt = 0; $('cutTilt').value = 0; $('fixPhoto').hidden = true; const ready = Cutout.hasAlpha(c); $('cutOn').setAttribute('aria-pressed', !ready); $('cutAmt').value = 22; $('cutTools').hidden = false; E.mask = null; if (!ready) await findClothes(); recut(); drawParts();
  if (ready) $('cutMsg').textContent = E.draft?.stand && blob === E.draft.photo ? 'This is a stand-in picture. Tap Replace photo to use your own.' : 'This one is already cut out.'; return c;
};
const nextPhoto = async () => {
  const f = E.queue.shift(); $('pick').hidden = true; $('edit').hidden = false; $('eSave').hidden = false; E.back = null; for (const f of ['eName', 'eNote', 'eBrand', 'eSize', 'ePrice', 'eShop']) $(f).value = '';
  try { await loadPhoto(f); } catch (e) { if (!$('editor').open) return; console.error(e); toast('That photo could not be opened'); if (E.queue.length) return nextPhoto(); $('editor').close(); return; }
  E.color = Cutout.colour(E.res, COLS); E.occ = []; const part = await autoWorn(), g = await guessKind(E.res, part && WORN[part]); E.cat = g.cat; E.seasons = seasonsOf(g.kind); $('eName').value = g.kind ? nameOf(E.color, g.kind, g.cat) : ''; drawForm(); $('editor').scrollTop = 0;
};
const pictures = files => [...files].filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name || ''));
const take = files => { const l = pictures(files); if (!l.length) return toast('No picture found'); if (!E.wish || l.length > 1) return addPhotos(l); E.queue = l; E.total = l.length; return nextPhoto(); };
$('files').onchange = guard(e => take(e.target.files));
$('front').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { const c = E.cat; await loadPhoto(f); E.newFront = true; await autoWorn(c); } });
$('back').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; toast('Cutting out the back…'); const c = await Cutout.load(f); let m = null; if (!Cutout.hasAlpha(c)) m = await Cutout.find(c).catch(() => null); E.back = await Cutout.blob(Cutout.trim(Cutout.hasAlpha(c) ? c : Cutout.remove(c, 22, [], m).canvas)); drawForm(); toast('Back photo added'); });
$('paste').hidden = framed || !navigator.clipboard?.read;
$('paste').onclick = async () => { try { for (const c of await navigator.clipboard.read()) { const t = c.types.find(t => t.startsWith('image/')); if (t) return await take([await c.getType(t)]); } toast('Copy a picture first, then tap Paste'); } catch { toast('Copy a picture first, then tap Paste'); } };
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length && !$('pick').hidden && $('editor').open) { e.preventDefault(); guard(take)(f); } });
$('cutOn').onclick = e => { e.target.setAttribute('aria-pressed', e.target.getAttribute('aria-pressed') !== 'true'); recut(); };
$('cutAmt').onchange = recut; $('cutTilt').onchange = e => { E.tilt = +e.target.value; recut(); }; $('cutLight').onclick = e => { e.target.setAttribute('aria-pressed', e.target.getAttribute('aria-pressed') !== 'true'); recut(); };
$('fixPhoto').onclick = guard(async () => { await loadPhoto(await (await fetch(src(E.it))).blob()); E.newFront = true; }); $('cutUndo').onclick = () => { E.taps.pop(); recut(); };
$('cutTurn').onclick = () => { E.parts = null; drawParts(); const h = E.base.height; E.base = Cutout.turn(E.base); E.taps = E.taps.map(([x, y, b]) => [h - 1 - y, x, b]); if (E.mask) { const w = E.base.height, o = new Float32Array(E.mask.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[x * h + h - 1 - y] = E.mask[y * w + x]; E.mask = o; } recut(); };
$('cut').onclick = e => { if (E.framing || $('cutTools').hidden || $('cutOn').getAttribute('aria-pressed') !== 'true') return; const c = $('cut'), r = c.getBoundingClientRect(); const x = (e.clientX - r.x) / r.width * c.width, y = (e.clientY - r.y) / r.height * c.height; if (E.busy) return; const [u, v] = E.tilt ? Cutout.untilt(E.base, E.tilt, x, y) : [x, y]; if (u < 0 || v < 0 || u >= E.base.width || v >= E.base.height) return; E.taps.push([u, v, E.gone(u, v)]); recut(); };
// For screenshots and shop photos: drag a box round one piece, or lift the clothes off someone wearing them.
const PARTS = { top: 'Top', bottom: 'Bottom', dress: 'Dress' };
const drawParts = () => { $('cutParts').hidden = !E.parts; $('cutParts').innerHTML = E.parts ? chips(E.parts.map(p => [p.cat, PARTS[p.cat]]), k => E.part?.cat === k) : ''; $('cutFrame').textContent = E.base !== E.photo && !E.part ? 'Whole photo' : 'Pick one piece'; };
const framing = on => { E.framing = on; $('cutWrap').classList.toggle('framing', on); $('frame').hidden = true; };
const usePart = p => { E.part = p; E.mask = p.mask; E.base = p.photo || E.base; E.taps = []; E.cat = p.cat; $('cutOn').setAttribute('aria-pressed', true); recut(); E.color = Cutout.colour(E.res, COLS); drawForm(); drawParts(); };
const reframe = async c => { E.base = c; E.taps = []; E.tilt = 0; $('cutTilt').value = 0; E.parts = E.part = E.mask = null; framing(false); drawParts(); await findClothes(); recut(); E.color = Cutout.colour(E.res, COLS); drawForm(); drawParts(); };
$('cutFrame').onclick = guard(async () => { if (E.busy) return; if (E.framing) { framing(false); return recut(); } if (E.base !== E.photo && !E.part) return reframe(E.photo); if (E.part) { E.base = E.photo; E.part = E.parts = E.mask = null; drawParts(); } framing(true); const c = $('cut'); c.width = E.base.width; c.height = E.base.height; c.getContext('2d').drawImage(E.base, 0, 0); $('cutMsg').textContent = 'Drag a box around the piece you want.'; });
{ let a = null; const c = $('cut'), box = e => { const r = c.getBoundingClientRect(), x = lim(e.clientX, r.left, r.right), y = lim(e.clientY, r.top, r.bottom); return { r, x: Math.min(a.x, x), y: Math.min(a.y, y), w: Math.abs(x - a.x), h: Math.abs(y - a.y) }; };
  c.onpointerdown = e => { if (!E.framing) return; e.preventDefault(); a = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!a) return; const b = box(e), o = $('cutWrap').getBoundingClientRect(), f = $('frame'); f.hidden = false; f.style.cssText = `left:${b.x - o.left}px;top:${b.y - o.top}px;width:${b.w}px;height:${b.h}px`; };
  c.onpointercancel = () => { a = null; $('frame').hidden = true; };
  c.onpointerup = guard(async e => { if (!a) return; const b = box(e); a = null; if (b.w < 24 || b.h < 24) { $('frame').hidden = true; return; } const k = E.base.width / b.r.width, n = document.createElement('canvas'); n.width = Math.round(b.w * k); n.height = Math.round(b.h * k); n.getContext('2d', { willReadFrequently: true }).drawImage(E.base, -(b.x - b.r.left) * k, -(b.y - b.r.top) * k); await reframe(n); }); }
// Without being asked: if someone is wearing the clothes in this photo, lift them off. Gives the part that was used.
const autoWorn = async want => {
  if (!E.mask || E.busy) return ''; const mine = E; mine.busy = true; $('eSave').disabled = true; let B = null; try { B = await Cutout.body(E.base, E.mask); } catch (e) { console.warn('body', e); } finally { mine.busy = false; if (E === mine) $('eSave').disabled = false; }
  if (E !== mine || !B?.worn) return ''; await liftWorn(want); if (B.heads && B.heads < 6) mine.kid ??= true; if (E === mine && E.part) drawForm(); return E.part?.cat || '';
};
const liftWorn = async want => {
  if (E.busy) return; const mine = E; framing(false); recut(); mine.busy = true; $('cutWrap').classList.add('busy'); $('eSave').disabled = true; const say = t => { if (E === mine) $('cutMsg').textContent = t; }; say('Finding the clothes. This can take a while…'); let parts = null;
  try { parts = await Cutout.worn(E.base, E.mask, p => say(p < 1 ? `Getting this tool ready, ${Math.round(p * 100)}%. This happens once.` : 'Finding the clothes. This can take a while…')); } catch (e) { if (E !== mine) return; console.warn('worn model', e); }
  finally { mine.busy = false; if (E === mine) { $('cutWrap').classList.remove('busy'); $('eSave').disabled = false; } }
  if (E !== mine) return; if (!parts?.length) { recut(); $('cutMsg').textContent = parts ? 'No worn clothes found. Try Pick one piece first.' : 'That tool could not start. Check the connection and try again.'; return; }
  E.parts = parts; usePart(parts.find(p => WORN[p.cat].includes(want)) || parts[0]); if (want) { E.cat = want; drawForm(); } sound('ready'); $('cutMsg').textContent = parts.length > 1 ? 'Choose which piece to keep. The others can be added after.' : 'Tap any leftover bit to remove it, or a missing part to bring it back.';
};
$('cutWorn').onclick = guard(() => liftWorn());
$('cutParts').onclick = e => { const p = E.parts?.find(p => p.cat === e.target.closest('button')?.dataset.k); if (p && !E.busy) usePart(p); };
$('eCats').onclick = e => { const b = e.target.closest('button'); if (b) { E.cat = b.dataset.cat; drawForm(); } };
$('eSeasons').onclick = $('eOccs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const key = b.parentNode.id === 'eOccs' ? 'occ' : 'seasons', k = b.dataset.k; E[key] = E[key].includes(k) ? E[key].filter(x => x !== k) : [...E[key], k]; drawForm(); };
$('eKid').onclick = () => { E.kid = !formKid(); drawForm(); }; $('eSize').addEventListener('input', () => $('eKid').setAttribute('aria-pressed', formKid()));
$('eCols').onclick = e => { const b = e.target.closest('button'); if (b) { E.color = b.dataset.col; drawForm(); } };
$('eCancel').onclick = guard(async () => { if (E.draft) { Cutout.free(); return showBatch(); } if (batchOn() && jobs && !await ask('Close now?', 'Photos still being worked on will be dropped. The finished pieces wait here.', null, 'Close')) return; $('editor').close(); });
$('editor').addEventListener('close', () => { Cutout.free(); jobs = asked = 0; $('batch').hidden = true; E = { taps: [], queue: [] }; $('eSave').disabled = false; $('cutWrap').classList.remove('busy'); });
$('eSave').onclick = guard(async () => {
  if (batchOn()) return addAll(); const b = $('eSave'); if (b.disabled) return; b.disabled = true;
  try {
    const old = E.it, it = old ? { ...old } : { id: uid(), worn: [], made: Date.now() };
    if (!old || E.newFront) { const t = Cutout.trim(E.res); it.front = await Cutout.blob(t); it.ratio = t.width / t.height; if (old) { delete it.sample; delete it.who; delete it.stand; if (E.back === old.back && typeof E.back === 'string') E.back = null; } }
    it.back = E.back || null; if (it.cat !== E.cat) delete it.kind; if (E.draft) { const d = E.draft; if (E.cat === d.cat) it.kind = d.kind; if (d.stand && !E.newFront) it.stand = true; for (const k of ['price', 'shop', 'bought']) if (d[k]) it[k] = d[k]; } if (E.kid !== undefined) it.kid = E.kid; it.cat = E.cat; it.color = E.color || 'White'; it.seasons = E.seasons; it.occ = E.occ; if (!old || E.newFront || old.cat !== it.cat) it.waist = await waistOf(it); it.note = $('eNote').value.trim(); it.brand = $('eBrand').value.trim(); it.size = $('eSize').value.trim(); if (E.wish) { it.wish = true; it.price = $('ePrice').value.trim(); it.shop = $('eShop').value.trim(); } else delete it.wish; it.name = $('eName').value.trim() || `${it.color} ${it.cat === 'shoes' ? 'shoes' : cat(it.cat).one}`;
    await measure(it); await put('items', it); if (old) { items[items.indexOf(old)] = it; if (old.cat !== it.cat && has(fit, it.id)) { takeOff(it.id); await saveFit(); } } else items.unshift(it);
    const batch = !!E.draft; if (batch) { await dropDraft(E.draft); }
    navigator.storage?.persist?.().catch(() => {});
    if (sections.some(s => inSec(s, it) !== E.secs.includes(s.id))) { for (const s of sections) if (inSec(s, it) !== E.secs.includes(s.id)) setSec(s, it, E.secs.includes(s.id)); await saveSections(); }
    const where = it.wish ? 'wishlist' : 'closet', more = old ? null : E.parts?.find(p => p !== E.part && !p.done); if (E.part) E.part.done = true;
    sound('land');
    if (more && await ask(`Add the ${PARTS[more.cat].toLowerCase()} from this photo too?`, '', null, 'Add it')) { for (const f of ['eName', 'eNote', 'eBrand', 'eSize', 'ePrice']) $(f).value = ''; E.back = null; usePart(more); $('editor').scrollTop = 0; }
    else if (batch && drafts.length) { showBatch(); toast(`${it.name} added to the ${where}`); }
    else if (E.queue.length) { toast(`${it.name} added to the ${where}`); await nextPhoto(); } else { $('editor').close(); toast(old ? 'Saved' : `${it.name} added to the ${where}`); }
    if (it.wish && !look0.wishShow) toast('Saved. The wishlist is hidden, and you can show it in settings.'); if (CATS.some(c => c.id === only)) only = it.cat; else if (only === 'wish' && !it.wish) only = ''; if (view === 'closet') drawCloset(); else show(view);
  } finally { b.disabled = false; }
});
const drop = async list => {
  const gone = new Set(list.map(i => i.id)); for (const id of gone) await del('items', id); items = items.filter(i => !gone.has(i.id)); fit = without(fit, id => gone.has(id));
  for (const l of [...looks]) { if (!idsOf(l.fit).some(id => gone.has(id))) continue; l.fit = without(l.fit, id => gone.has(id)); if (idsOf(l.fit).length) await put('looks', l); else { await del('looks', l.id); looks = looks.filter(x => x !== l); } }
  let moved = false; for (const [k, p] of Object.entries(plan)) if (idsOf(p.fit).some(id => gone.has(id))) { moved = true; p.fit = without(p.fit, id => gone.has(id)); if (!idsOf(p.fit).length) delete plan[k]; } if (moved) await savePlan();
  if (sections.some(s => [...s.ids, ...s.out].some(id => gone.has(id)))) { for (const s of sections) { s.ids = s.ids.filter(id => !gone.has(id)); s.out = s.out.filter(id => !gone.has(id)); } await saveSections(); }
  await saveFit(); show(view);
};
$('eDel').onclick = guard(async () => { const it = E.it; if (!await ask(`Delete ${it.name}?`, 'It also comes out of any saved looks.', null, 'Delete')) return; $('editor').close(); await drop([it]); toast('Deleted'); });

/* ---------- settings and backup ---------- */
$('moreBtn').onclick = () => {
  const own = items.filter(i => !i.sample && !i.wish).length; $('mSamples').hidden = !items.some(i => i.sample); $('mBackup').hidden = framed || !db;
  $('mInfo').textContent = !db ? 'This browser is not letting the closet save, so changes last only until you close it.' : framed ? `${own} of your own pieces. This is the preview, so treat it as a place to play.` : `${own} of your own pieces, stored only on this device. Save a backup file now and then, in Files or iCloud Drive.`; drawFig(); drawStyle(); $('more').showModal();
};
const drawFig = () => { $('figMove').setAttribute('aria-pressed', moves()); $('figOn').setAttribute('aria-pressed', shape.on); $('figKind').hidden = !shape.on; $('figKind').innerHTML = chips([['auto', 'Match the clothes'], ['w', 'Woman'], ['m', 'Man'], ['c', 'Child']], k => shape.kind === k); $('figSet').hidden = !shape.on || shape.kind === 'auto'; drawHeadRow(); const d = dims(shape.kind); $('figSh').value = d.sh; $('figWa').value = d.wa; $('figHi').value = d.hi; $('figAgeRow').hidden = shape.kind !== 'c'; $('figAge').value = shape.kid.age; };
$('figKind').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { shape.kind = k; shape.asked = true; picks = null; setFig(); } };
const setFig = guard(async () => { await kv('shape', shape); drawFig(); if (view !== 'closet') show(view); });
$('figMove').onclick = guard(async () => { look0.move = !moves(); drawFig(); await kv('style', look0); });
$('figOn').onclick = () => { shape.on = !shape.on; setFig(); }; for (const [id, k] of [['figSh', 'sh'], ['figWa', 'wa'], ['figHi', 'hi'], ['figAge', 'age']]) $(id).onchange = e => { dims(shape.kind)[k] = +e.target.value; setFig(); };
$('mClose').onclick = () => $('more').close();
$('mSamples').onclick = guard(async () => { if (!await ask('Remove the sample clothes?', 'Your own clothes stay.', null, 'Remove')) return; await drop(items.filter(i => i.sample)); $('more').close(); });
const toUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
let backup = null;
const packHeads = async () => { const o = {}; for (const [w, h] of Object.entries(heads)) o[w] = { ...h, src: await toUrl(h.src), img: await toUrl(h.img) }; return o; };
$('mExport').onclick = guard(async () => {
  const b = $('mExport');
  if (!backup) { b.textContent = 'Packing…'; const out = []; try { for (const i of items) out.push({ ...i, front: i.front instanceof Blob ? await toUrl(i.front) : i.front, back: i.back instanceof Blob ? await toUrl(i.back) : i.back }); } finally { b.textContent = 'Save a backup file'; }
    backup = new File([JSON.stringify({ app: 'my-closet', v: 1, groups: 1, items: out, looks, fit, plan, trips, sections, heads: await packHeads(), shape, style: look0 })], `my-closet-${today()}.json`, { type: 'application/json' }); }
  const f = backup;
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'NotAllowedError') { b.textContent = 'Backup ready, tap to save'; return; } if (e.name === 'AbortError') { b.textContent = 'Save a backup file'; return; } throw e; } }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); }
  backup = null; b.textContent = 'Save a backup file'; await backedUp();
});
$('mImport').onchange = guard(async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; let d; try { d = JSON.parse(await f.text()); } catch { d = null; }
  if (d?.app !== 'my-closet' || !Array.isArray(d.items)) return toast('That is not a closet backup');
  if (!await ask('Restore this backup?', `It has ${d.items.length} pieces and ${d.looks?.length || 0} looks. They join what is already here.`, null, 'Restore')) return;
  const pic = async s => typeof s !== 'string' ? null : /^data:image\/(webp|png|jpeg);base64,/.test(s) ? new Blob([Uint8Array.from(atob(s.split(',')[1]), c => c.charCodeAt(0))], { type: s.slice(5, s.indexOf(';')) }) : /^img\/[a-z-]+\.webp$/.test(s) ? s : null;
  for (const i of d.items) { const it = { ...i, id: String(i.id), front: await pic(i.front), back: await pic(i.back), worn: Array.isArray(i.worn) ? i.worn : [], ratio: +i.ratio || 1, cat: cat(i.cat).id, who: ['w', 'm'].includes(i.who) ? i.who : undefined, stand: i.stand === true || undefined, kid: typeof i.kid === 'boolean' ? i.kid : undefined, price: String(i.price || '').slice(0, 16) || undefined, shop: String(i.shop || '').slice(0, 600) || undefined, bought: /^\d{4}-\d\d-\d\d$/.test(i.bought) ? i.bought : undefined, kind: kindInfo(i.kind) ? i.kind : undefined, hang: tidyHang(i.hang), wish: i.wish === true || undefined, waist: +i.waist || undefined, k: +i.k || undefined, dx: +i.dx || undefined, dy: +i.dy || undefined, seasons: [].concat(i.seasons || []).filter(k => SEASONS.some(s => s[0] === k)), occ: [].concat(i.occ || []).filter(k => OCCS.some(s => s[0] === k)) }; if (it.front) await put('items', it); }
  for (const l of d.looks || []) if (l?.fit) await put('looks', { ...l, id: String(l.id), fit: tidyFit(l.fit), worn: Array.isArray(l.worn) ? l.worn : [] });
  for (const w of FIGS) { const v = d.heads?.[w], g = v && tidyHead({ ...v, src: await pic(v.src), img: await pic(v.img) }); if (g?.src instanceof Blob && g.img instanceof Blob) heads[w] = g; } await kv('heads', heads); const mine = tidySections(d.sections); if (!d.groups) await regroup(d.items.map(i => String(i.id)), mine); if (mine.length) await kv('sections', [...sections.filter(s => !mine.some(m => m.id === s.id)), ...mine]); await load(); await readPlans(d); if (d.style) look0 = tidyStyle(d.style, look0); if (d.style) { applyStyle(); await kv('style', look0); } for (const k of ['sh', 'wa', 'hi']) { if (+d.shape?.[k]) shape[k] = +d.shape[k]; if (+d.shape?.him?.[k]) shape.him[k] = +d.shape.him[k]; if (+d.shape?.kid?.[k]) shape.kid[k] = +d.shape.kid[k]; } if (+d.shape?.kid?.age) shape.kid.age = lim(+d.shape.kid.age, 3, 13); if (d.shape) { shape.kind = ['auto', ...FIGS].includes(d.shape.kind) ? d.shape.kind : 'w'; shape.asked = !!d.shape.asked || shape.kind !== 'auto'; } await kv('shape', shape); await backedUp(); $('more').close(); show('closet'); toast('Backup restored');
});

const RATIO = /*ratios*/{"backpack":0.5,"bangle":1.233,"blazer":1.019,"blouse":1.037,"bomber":1.055,"boots":1.393,"breton":1.031,"brogues":2.427,"cami":0.538,"cap":1.603,"chinos":0.396,"darkjeans":0.403,"denimjacket":1.076,"hat":2.105,"heels":2.018,"hoodie":1.029,"hoops":2.006,"jeans":0.415,"loafers":2.795,"mini":0.91,"minibag":0.928,"navytee":1.008,"necklace":0.52,"oxford":1.005,"polo":1.007,"puffer":1.117,"ring":0.885,"runners":2.304,"shorts":0.899,"skirt":0.714,"slip":0.395,"sneakers":2.383,"suit":0.97,"sundress":0.596,"sunnies":3.063,"sweater":1.031,"tee":1.022,"tie":0.182,"tote":0.829,"trench":0.768,"trousers":0.474,"watch":0.284,"wrap":0.745}/*end*/;

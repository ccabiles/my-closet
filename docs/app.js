{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const framed = (() => { try { return window.top !== window; } catch { return true; } })();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// h: height on the rail in px. hang: shoulder hanger, clip hanger, or none (sits on a shelf).
const CATS = [
  { id: 'jacket', name: 'Jackets', one: 'jacket', h: 158, hang: 'arm' },
  { id: 'top', name: 'Tops', one: 'top', h: 146, hang: 'arm' },
  { id: 'dress', name: 'Dresses', one: 'dress', h: 208, hang: 'arm' },
  { id: 'bottom', name: 'Bottoms', one: 'bottom', h: 186, hang: 'clip' },
  { id: 'shoes', name: 'Shoes', one: 'pair of shoes', h: 74 },
  { id: 'bag', name: 'Bags', one: 'bag', h: 118 },
  { id: 'extra', name: 'Extras', one: 'extra', h: 74 },
];
const cat = id => CATS.find(c => c.id === id) || CATS[6];
const COLS = [['Black', '#26262b'], ['Grey', '#92929a'], ['White', '#f6f4ef'], ['Beige', '#d9c09a'], ['Brown', '#8d5a34'], ['Red', '#cc2436'], ['Pink', '#ee94b2'], ['Orange', '#ec8436'], ['Yellow', '#f4c93c'], ['Green', '#38785a'], ['Blue', '#4d7ab8'], ['Navy', '#22335f'], ['Purple', '#8a5fa8']];
const SAMPLES = [
  ['jacket', 'trench', 'Camel trench', 'Beige'], ['jacket', 'denimjacket', 'Denim jacket', 'Blue'], ['jacket', 'puffer', 'Pink puffer', 'Pink'], ['jacket', 'blazer', 'Black blazer', 'Black'],
  ['top', 'breton', 'Striped long sleeve', 'White'], ['top', 'sweater', 'Red knit', 'Red'], ['top', 'blouse', 'Floral blouse', 'Pink'], ['top', 'tee', 'White tee', 'White'], ['top', 'cami', 'Black cami', 'Black'],
  ['dress', 'wrap', 'Polka dot wrap', 'Green'], ['dress', 'sundress', 'Garden sundress', 'Navy'], ['dress', 'slip', 'Satin slip', 'Pink'],
  ['bottom', 'jeans', 'Straight jeans', 'Blue'], ['bottom', 'skirt', 'Pleated skirt', 'Blue'], ['bottom', 'trousers', 'Wide trousers', 'Black'], ['bottom', 'mini', 'Plaid mini', 'Red'],
  ['shoes', 'sneakers', 'White sneakers', 'White'], ['shoes', 'heels', 'Red mary janes', 'Red'], ['shoes', 'loafers', 'Tan loafers', 'Brown'], ['shoes', 'boots', 'Ankle boots', 'Black'],
  ['bag', 'tote', 'Leather tote', 'Brown'], ['bag', 'minibag', 'Yellow mini bag', 'Yellow'], ['extra', 'hat', 'Sun hat', 'Beige'], ['extra', 'sunnies', 'Sunglasses', 'Red'],
];
const NOBACK = ['sneakers', 'heels', 'loafers', 'boots', 'tote', 'minibag', 'hat', 'sunnies'];

/* ---------- storage: everything stays in this phone's browser ---------- */
let db = null, items = [], looks = [], fit = {};
const openDb = () => new Promise((ok, no) => { const r = indexedDB.open('my-closet', 1); r.onupgradeneeded = () => { for (const s of ['items', 'looks']) r.result.createObjectStore(s, { keyPath: 'id' }); r.result.createObjectStore('kv'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = (store, mode, f) => db ? new Promise((ok, no) => { const t = db.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error('Storage is full')); }) : Promise.resolve();
const put = (s, v) => run(s, 'readwrite', o => o.put(v)), del = (s, id) => run(s, 'readwrite', o => o.delete(id));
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

const HANG = {
  arm: '<svg class="hang" viewBox="0 0 120 62" style="stroke-width:4"><path d="M60 26V20C60 15 69 15 69 8A9 9 0 0 0 51 7"/><path d="M60 24C52 34 22 40 10 54Q8 60 16 60H104Q112 60 110 54C98 40 68 34 60 24Z" fill="currentColor" stroke="none"/></svg>',
  clip: '<svg class="hang" viewBox="0 0 120 62" style="stroke-width:4"><path d="M60 40V20C60 15 69 15 69 8A9 9 0 0 0 51 7"/><path d="M22 40H98" stroke-width="6"/><path d="M30 36h12v24H30zM78 36h12v24H78z" fill="currentColor" stroke="none"/></svg>',
};

/* ---------- closet rails ---------- */
let view = 'closet', only = '', q = '', col = '', stale = false, shown = [];
const match = i => (!q || `${i.name} ${i.brand || ''} ${i.note || ''} ${i.color}`.toLowerCase().includes(q)) && (!col || i.color === col) && (!stale || !i.worn?.length || ago(i.worn[i.worn.length - 1]) >= 60);
const peg = (it, c, max, rowH) => {
  const r = it.ratio || 1; let h = c.h, w = h * r; if (w > max) { w = max; h = w / r; }
  const front = c.hang === 'arm' ? Math.max(50, Math.min(74, w * .5)) : Math.min(84, w * .8);
  return `<button class="peg" data-id="${esc(it.id)}" aria-label="${esc(it.name)}" style="--h:${rowH || (c.hang ? c.h : Math.round(h))}px;--gw:${w.toFixed(0)}px;--gh:${h.toFixed(0)}px;--hw:${front.toFixed(0)}px"><span class="sw ${c.hang || ''}">${c.hang ? HANG[c.hang] : ''}<img src="${src(it)}" alt="" draggable="false">${c.hang ? '<canvas hidden></canvas>' : ''}</span><span class="nm">${esc(it.name)}</span></button>`;
};
const drawCats = () => $('cats').innerHTML = [['', 'Everything'], ...CATS.filter(c => items.some(i => i.cat === c.id)).map(c => [c.id, c.name])].map(([id, n]) => `<button data-cat="${id}" aria-pressed="${only === id}">${n}</button>`).join('');
const drawCloset = () => {
  if (only && !items.some(i => i.cat === only)) only = '';
  drawCats(); shown = [];
  const live = items.filter(match), wide = Math.min(innerWidth, 1100), filtering = q || col || stale; let html = '';
  if (!only && items.some(i => i.sample)) html += `<div class="note"><span>These are sample clothes, here so you can play.</span><button id="noteAdd">Add your own</button></div>`;
  for (const c of CATS) {
    if (only && only !== c.id) continue;
    const list = live.filter(i => i.cat === c.id); if (!list.length) continue; shown.push(...list.map(i => i.id));
    const kind = c.hang ? '' : ' shelf', plank = c.hang ? '' : '<div class="plank"></div>';
    const head = `<h2><button data-cat="${only ? '' : c.id}">${c.name} <span>${list.length}</span></button></h2>`;
    if (only || filtering) {
      const n = Math.max(3, Math.floor(wide / 170)), cell = (wide - 24) / n - 8;
      for (let k = 0; k < list.length; k += n) { const rowH = c.hang ? Math.round(Math.max(...list.slice(k, k + n).map(i => Math.min(c.h, cell / (i.ratio || 1))))) : 0; html += `<section class="rail grid${kind}${k ? '' : ' named'}" style="--n:${n}">${k ? '' : head}${c.hang ? '<div class="bar"></div>' : ''}<div class="scroll">${list.slice(k, k + n).map(i => peg(i, c, cell, rowH)).join('')}</div>${plank}</section>`; }
    } else html += `<section class="rail${kind}">${head}${c.hang ? '<div class="bar"></div>' : ''}<div class="scroll" tabindex="-1">${list.map(i => peg(i, c, c.hang ? 168 : 150)).join('')}</div>${plank}</section>`;
  }
  if (!live.length) html = items.length ? `<div class="empty"><h2>Nothing matches</h2><p>Try another colour or word.</p><button id="unfilter">Show everything</button></div>` : `<div class="empty"><h2>An empty rail</h2><p>Photograph the first piece and hang it up.</p><button class="main" id="noteAdd">Add clothes</button></div>`;
  $('rails').innerHTML = html; rig();
};

/* Swinging. Each hanger is a damped pendulum pushed by changes in the rail's scroll speed. */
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
  seen?.disconnect(); rigs = [...document.querySelectorAll('.rail')].map((el, ri) => {
    const sc = el.querySelector('.scroll'), grid = el.classList.contains('grid'), shelf = el.classList.contains('shelf');
    const r = { sc, grid, shelf, x: 0, vel: 0, pegs: [...sc.children].map((p, i) => ({ p, el: p.firstElementChild, img: p.querySelector('img'), cv: p.querySelector('canvas'), e: 0, s: i * 1.7 + ri, a: calm ? 0 : (i % 2 ? 1 : -1) * (shelf ? 1.5 : 7 + (i * 5 + ri * 3) % 6), v: 0, k: .85 + ((i * 37 + ri * 11) % 10) / 30 })) };
    if (!grid && !shelf) sc.scrollLeft = 78 * Math.min(2, Math.floor((r.pegs.length - 1) / 2));
    r.x = sc.scrollLeft; r.w = sc.clientWidth; r.pegs.forEach(g => g.c = g.p.offsetLeft + g.p.offsetWidth / 2);
    sc.addEventListener('scroll', wake, { passive: true }); pose(r); if (seen) seen.observe(sc); else sc.near = true; return r;
  });
  wake();
};
const ripple = (r, now) => {
  for (const g of r.pegs) if (g.cv) {
    const on = g.e > .12 && r.sc.near && (r.grid || Math.abs(g.c - r.x - r.w / 2) < r.w / 2 + 70) && g.img.complete && g.img.naturalWidth;
    if (on) { g.gw ||= g.img.offsetWidth; g.gh ||= g.img.offsetHeight; wavy(g.cv, g.img, { w: g.gw, h: g.gh, amp: Math.min(7, g.e), pad: 9, t: now, seed: g.s }); }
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
  const p = e.target.closest('.peg'), c = e.target.closest('[data-cat]');
  if (p) { if (!dragged) openDetail(p.dataset.id, p.querySelector('img')); }
  else if (c) { only = c.dataset.cat; drawCloset(); scrollTo(0, 0); }
  else if (e.target.id === 'noteAdd') openEditor();
  else if (e.target.id === 'unfilter') { q = col = ''; stale = false; $('q').value = ''; $('stale').setAttribute('aria-pressed', false); drawDots(); drawCloset(); }
};
$('cats').onclick = e => { const b = e.target.closest('button'); if (b) { only = b.dataset.cat; drawCloset(); $('cats').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); } };
const dot = (n, h, on) => `<button class="dot" data-col="${n}" aria-label="${n}" aria-pressed="${on}"><i style="--c:${h}"></i></button>`;
const drawDots = () => $('dots').innerHTML = COLS.filter(c => items.some(i => i.color === c[0])).map(c => dot(...c, col === c[0])).join('');
$('findBtn').onclick = () => { const f = $('finder'); f.hidden = !f.hidden; $('findBtn').setAttribute('aria-expanded', !f.hidden); if (f.hidden) { if (q || col || stale) { q = col = ''; stale = false; $('q').value = ''; $('stale').setAttribute('aria-pressed', false); drawCloset(); } } else { drawDots(); show('closet'); } };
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
  $('spin').className = c.hang ? '' : 'flat';
  $('spin').innerHTML = `${c.hang ? HANG[c.hang] : ''}<div class="face"><img src="${src(it)}" alt="${esc(it.name)}, front"><canvas hidden></canvas></div><div class="face b${bk ? '' : ' m'}"><img src="${bk || src(it)}" alt=""><canvas hidden></canvas></div>`;
  $('dName').textContent = it.name; $('dSub').textContent = [it.brand, it.size && `size ${it.size}`, it.color, it.note].filter(Boolean).join(', ');
  $('tag').firstElementChild.textContent = wornText(it.worn); $('dAdd').textContent = fit[it.cat] === cur ? 'Take out of outfit' : 'Add to outfit';
  $('dWore').textContent = it.worn?.includes(today()) ? 'Worn today (undo)' : 'Wore it today';
  $('dPos').textContent = `${at + 1} of ${shown.length}`; document.querySelector('.step').hidden = shown.length < 2;
};
const openDetail = (id, from) => {
  cur = id; if (!shown.includes(id)) shown = items.map(i => i.id); const box = from?.getBoundingClientRect(); drawDetail(); $('detail').showModal(); $('dBack').focus({ preventScroll: true });
  document.documentElement.style.overflow = 'hidden'; S = { y: -340, v: 0, to: 0, z: 0, zv: 0, e: 0, hold: false }; spinGo();
  if (box && !calm) { const m = $('mover'), t = m.getBoundingClientRect(), k = box.height / t.height; m.animate([{ transform: `translate(${box.x + box.width / 2 - t.x - t.width / 2}px,${box.y + box.height / 2 - t.y - t.height / 2}px) scale(${k})` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.9,.25,1.08)' }); }
};
$('detail').onclose = () => { document.documentElement.style.overflow = ''; if (view === 'closet') { const p = document.querySelector(`.peg[data-id="${cur}"]`); if (p) nudge(p); } };
const step = n => { const i = shown.indexOf(cur); cur = shown[(i + n + shown.length) % shown.length]; drawDetail(); S = { y: n * -170, v: 0, to: 0, z: n * 9, zv: 0, e: 8, hold: false }; spinGo(); const t = $('tag'); t.style.animation = 'none'; t.offsetWidth; t.style.animation = ''; };
$('dPrev').onclick = () => step(-1); $('dNext').onclick = () => step(1); $('dBack').onclick = () => $('detail').close();
$('detail').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
{ let p = null; const t = $('turn');
  t.onpointerdown = e => { p = { x: e.clientX, x0: e.clientX, v: 0 }; S.hold = true; S.v = 0; t.setPointerCapture(e.pointerId); spinGo(); };
  t.onpointermove = e => { if (!p) return; const d = e.clientX - p.x; p.x = e.clientX; p.v = d; S.y += d * .8; S.zv += d * -.012; };
  const up = () => { if (!p) return; const tap = Math.abs(p.x - p.x0) < 6; S.hold = false; S.to = tap ? (Math.round(S.y / 180) + 1) * 180 : Math.round((S.y + p.v * 9) / 180) * 180; S.v = tap ? 0 : p.v * .8; if (tap) S.zv += .9; p = null; spinGo(); };
  t.onpointerup = t.onpointercancel = up; }
$('dWore').onclick = guard(async () => { const it = byId(cur), d = today(); it.worn = it.worn?.includes(d) ? it.worn.filter(x => x !== d) : [...(it.worn || []), d].sort(); await put('items', it); drawDetail(); });
$('dEdit').onclick = () => { const id = cur; $('detail').close(); openEditor(byId(id)); };
$('dAdd').onclick = guard(async () => {
  const it = byId(cur), was = fit[it.cat] === cur, img = $('spin').querySelector('.face img').getBoundingClientRect();
  if (was) { delete fit[it.cat]; await saveFit(); drawDetail(); return; }
  wear(it); await saveFit(false); $('detail').close(); await fly(src(it), img); drawCount(); toast(`${it.name} is in your outfit`);
});
const fly = (url, a) => {
  const b = document.querySelector('[data-view=outfit]'), r = b.getBoundingClientRect(); if (calm) return Promise.resolve();
  const i = new Image(); i.src = url; i.className = 'fly'; i.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.width}px;height:${a.height}px`; document.body.append(i);
  const x = r.x + r.width / 2 - a.x - a.width / 2, y = r.y + 16 - a.y - a.height / 2;
  return i.animate([{ transform: 'none' }, { transform: `translate(${x * .3}px,-40px) scale(.6) rotate(-10deg)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${x}px,${y}px) scale(.05) rotate(24deg)` }], { duration: 650, easing: 'ease-out' }).finished.catch(() => {}).then(() => { i.remove(); b.animate([{ transform: 'none' }, { transform: 'scale(1.18,.86)' }, { transform: 'scale(.94,1.08)' }, { transform: 'none' }], { duration: 380 }); });
};

/* ---------- outfit ---------- */
let slot = 'top';
const wear = it => { fit[it.cat] = it.id; if (it.cat === 'dress') { delete fit.top; delete fit.bottom; } if (it.cat === 'top' || it.cat === 'bottom') delete fit.dress; };
const drawCount = () => { const n = Object.keys(fit).length; $('count').hidden = !n; $('count').textContent = n; };
const saveFit = async (count = true) => { if (count) drawCount(); await kv('fit', fit); };
const pieces = (f, tag = 'span') => CATS.map(c => byId(f[c.id])).filter(Boolean).map(i => `<${tag} class="piece ${i.cat}" data-cat="${i.cat}" ${tag === 'button' ? `aria-label="Change ${esc(i.name)}"` : ''}><img src="${src(i)}" alt="${tag === 'button' ? '' : esc(i.name)}"></${tag}>`).join('');
const drawOutfit = drop => {
  $('stage').innerHTML = pieces(fit, 'button') || '<div class="hint"><h2>What are we wearing?</h2><p>Pick pieces below, or tap Surprise me.</p></div>';
  if (drop && !calm) [...$('stage').querySelectorAll('.piece')].forEach((p, i) => { if (drop === true || drop === p.dataset.cat) p.animate([{ transform: 'translateY(-60px) rotate(-7deg)', opacity: 0 }, { transform: 'translateY(8px) rotate(3deg)', opacity: 1, offset: .55 }, { transform: 'translateY(-3px) rotate(-1deg)', offset: .8 }, { transform: 'none' }], { duration: 520, delay: drop === true ? i * 70 : 0, easing: 'ease-out', fill: 'backwards' }); });
  $('slots').innerHTML = CATS.map(c => `<button data-cat="${c.id}" class="${fit[c.id] ? 'has' : ''}" aria-pressed="${slot === c.id}">${c.name}</button>`).join('');
  const list = items.filter(i => i.cat === slot);
  $('tray').innerHTML = list.length ? list.map(i => `<button data-id="${esc(i.id)}" aria-label="${esc(i.name)}" aria-pressed="${fit[slot] === i.id}"><img src="${src(i)}" alt=""></button>`).join('') : `<p>Nothing here yet. Add your first ${cat(slot).one} from the Closet.</p>`;
  $('saveLook').disabled = $('clear').disabled = !Object.keys(fit).length;
};
$('slots').onclick = e => { const b = e.target.closest('button'); if (b) { slot = b.dataset.cat; const l = $('slots').scrollLeft; drawOutfit(); $('slots').scrollLeft = l; $('tray').scrollLeft = 0; } };
$('tray').onclick = guard(async e => { const b = e.target.closest('button'); if (!b) return; const l = $('tray').scrollLeft, s = $('slots').scrollLeft, on = fit[slot] === b.dataset.id; if (on) delete fit[slot]; else wear(byId(b.dataset.id)); drawOutfit(on ? '' : slot); $('tray').scrollLeft = l; $('slots').scrollLeft = s; await saveFit(); });
$('stage').onclick = e => { const p = e.target.closest('.piece'); if (p) { slot = p.dataset.cat; drawOutfit(); $('slots').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'center' }); } };
$('clear').onclick = guard(async () => { fit = {}; drawOutfit(); await saveFit(); });
const CALMCOL = ['Black', 'White', 'Grey', 'Beige', 'Navy', 'Brown'];
$('surprise').onclick = guard(async () => {
  const of = c => items.filter(i => i.cat === c), rnd = a => a[Math.random() * a.length | 0], key = f => CATS.map(c => f[c.id] || '').join(), was = key(fit); let best = null, top = -1e9;
  // Try a handful of random outfits and keep the one with the least colour clash and least recently worn pieces.
  for (let t = 0; t < 14; t++) {
    const f = {}, add = c => { const i = rnd(of(c)); if (i) f[c] = i.id; };
    const sep = of('top').length && of('bottom').length; if (of('dress').length && (!sep || Math.random() < .3)) add('dress'); else { add('top'); add('bottom'); }
    add('shoes'); if (Math.random() < .6) add('jacket'); if (Math.random() < .75) add('bag'); if (Math.random() < .35) add('extra');
    const p = Object.values(f).map(byId), loud = new Set(p.map(i => i.color).filter(c => !CALMCOL.includes(c)));
    const s = -Math.max(0, loud.size - 1) * 3 - (loud.size === 0 ? 1 : 0) - p.filter(i => i.worn?.length && ago(i.worn[i.worn.length - 1]) < 7).length * 2 + Math.random() * 3 - (key(f) === was ? 50 : 0);
    if (p.length && s > top) { top = s; best = f; }
  }
  if (!best) return toast('Add some clothes first'); fit = best; drawOutfit(true); await saveFit();
});
$('saveLook').onclick = guard(async () => { const n = await ask('Name this look', '', `Look ${looks.length + 1}`, 'Save'); if (!n) return; const l = { id: uid(), name: n, fit: { ...fit }, worn: [], made: Date.now() }; await put('looks', l); looks.unshift(l); toast(`${n} is saved in Looks`); });

/* ---------- looks ---------- */
let look = null;
const drawLooks = () => $('lookGrid').innerHTML = looks.map(l => `<button class="look" data-id="${esc(l.id)}"><div class="stage">${pieces(l.fit)}</div><strong>${esc(l.name)}</strong><small>${wornText(l.worn)}</small></button>`).join('') || '<div class="empty"><h2>No saved looks yet</h2><p>Put an outfit together and tap Save look to keep it here.</p><button class="main" id="goFit">Make an outfit</button></div>';
$('lookGrid').onclick = e => { if (e.target.id === 'goFit') return show('outfit'); const b = e.target.closest('.look'); if (!b) return; look = looks.find(l => l.id === b.dataset.id); drawLook(); $('lookBox').showModal(); };
const drawLook = () => { $('lName').textContent = look.name; $('lStage').innerHTML = pieces(look.fit); $('lSub').textContent = wornText(look.worn); $('lWear').textContent = look.worn.includes(today()) ? 'Not wearing it after all' : 'Wearing this today'; };
$('lWear').onclick = guard(async () => {
  const d = today(), off = look.worn.includes(d), set = w => off ? (w || []).filter(x => x !== d) : [...new Set([...(w || []), d])].sort();
  look.worn = set(look.worn); await put('looks', look); for (const id of Object.values(look.fit)) { const i = byId(id); if (i) { i.worn = set(i.worn); await put('items', i); } } drawLook(); drawLooks();
});
$('lLoad').onclick = guard(async () => { fit = Object.fromEntries(Object.entries(look.fit).filter(([, id]) => byId(id))); await saveFit(); $('lookBox').close(); show('outfit'); });
$('lDel').onclick = guard(async () => { if (!await ask('Delete this look?', 'The clothes stay in the closet.', null, 'Delete')) return; await del('looks', look.id); looks = looks.filter(l => l !== look); $('lookBox').close(); drawLooks(); });
$('lClose').onclick = () => $('lookBox').close();

/* ---------- add and edit ---------- */
let E = null; // { it, queue, total, base: photo canvas, res: cutout canvas, taps, front, back }
const openEditor = it => {
  E = { it, queue: [], total: 0, taps: [], cat: it?.cat || only || 'top', color: it?.color || '', front: it?.front, back: it?.back };
  $('eTitle').textContent = it ? 'Edit' : 'Add clothes'; $('pick').hidden = !!it; $('edit').hidden = !it; $('eSave').hidden = !it; $('eDel').hidden = !it; $('files').value = '';
  if (it) { $('eName').value = it.name; $('eNote').value = it.note || ''; $('eBrand').value = it.brand || ''; $('eSize').value = it.size || ''; $('cutTools').hidden = true; $('cutMsg').textContent = ''; showStill(src(it)); drawForm(); }
  $('editor').showModal();
};
const showStill = async u => { const i = new Image(); i.src = u; await i.decode().catch(() => {}); const c = $('cut'); c.width = i.naturalWidth || 1; c.height = i.naturalHeight || 1; c.getContext('2d').drawImage(i, 0, 0); };
const drawForm = () => {
  $('eCats').innerHTML = CATS.map(c => `<button type="button" data-cat="${c.id}" aria-pressed="${E.cat === c.id}">${c.name}</button>`).join('');
  $('eCols').innerHTML = COLS.map(c => dot(...c, E.color === c[0])).join('');
  $('backTxt').textContent = E.back ? 'Replace photo of the back' : 'Add photo of the back'; $('eTitle').textContent = E.it ? 'Edit' : E.total > 1 ? `Photo ${E.total - E.queue.length} of ${E.total}` : 'Add clothes';
  $('eSave').textContent = E.queue.length ? 'Next' : 'Save';
};
const recut = () => {
  if (E.busy) return;
  const on = $('cutOn').getAttribute('aria-pressed') === 'true'; let msg = '';
  if (on) { const r = Cutout.remove(E.base, +$('cutAmt').value, E.taps, E.mask); E.res = r.canvas; E.gone = r.gone;
    msg = r.kept < .02 ? 'Almost everything was removed. Slide to the left, or turn off Remove background.' : r.kept > .97 ? 'No background found to remove. Tap it to remove it.' : E.mask ? 'Not quite right? Tap leftover background to remove it, or tap a missing part to bring it back.' : 'Tap any leftover background to remove it.';
  } else E.res = E.base;
  const c = $('cut'); c.width = E.res.width; c.height = E.res.height; c.getContext('2d').drawImage(E.res, 0, 0); $('cutMsg').textContent = msg; $('cutUndo').disabled = !on || !E.taps.length; $('cutAmt').disabled = !on; $('cutMsg').dataset.kept = on;
};
// The first photo waits for the finder to download; after that it works offline. Any failure falls back to plain-background removal.
const findClothes = async () => {
  const mine = E, c = $('cut'); c.width = E.base.width; c.height = E.base.height; c.getContext('2d').drawImage(E.base, 0, 0);
  const say = t => { if (E === mine) $('cutMsg').textContent = t; }; say('Cutting it out…'); E.busy = true; $('cutWrap').classList.add('busy'); $('eSave').disabled = true;
  try { E.mask = await Cutout.find(E.base, p => say(p < 1 ? `Getting the cutout tool ready, ${Math.round(p * 100)}%. This happens once.` : 'Cutting it out…')); }
  catch (e) { if (E !== mine) throw e; console.warn('cutout model', e); mine.mask = null; }
  finally { mine.busy = false; if (E === mine) { $('cutWrap').classList.remove('busy'); $('eSave').disabled = false; } }
};
const loadPhoto = async blob => {
  const c = await Cutout.load(blob); E.base = c; E.taps = []; const ready = Cutout.hasAlpha(c); $('cutOn').setAttribute('aria-pressed', !ready); $('cutAmt').value = 22; $('cutTools').hidden = false; E.mask = null; if (!ready) await findClothes(); recut();
  if (ready) $('cutMsg').textContent = 'This one is already cut out.'; return c;
};
const nextPhoto = async () => {
  const f = E.queue.shift(); $('pick').hidden = true; $('edit').hidden = false; $('eSave').hidden = false; E.back = null; for (const f of ['eName', 'eNote', 'eBrand', 'eSize']) $(f).value = '';
  try { await loadPhoto(f); } catch (e) { if (!$('editor').open) return; console.error(e); toast('That photo could not be opened'); if (E.queue.length) return nextPhoto(); $('editor').close(); return; }
  E.color = Cutout.colour(E.res, COLS); drawForm(); $('editor').scrollTop = 0;
};
const take = files => { const l = [...files].filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name || '')); if (!l.length) return toast('No picture found'); E.queue = l; E.total = l.length; return nextPhoto(); };
$('files').onchange = guard(e => take(e.target.files));
$('front').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { await loadPhoto(f); E.newFront = true; } });
$('back').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; toast('Cutting out the back…'); const c = await Cutout.load(f); let m = null; if (!Cutout.hasAlpha(c)) m = await Cutout.find(c).catch(() => null); E.back = await Cutout.blob(Cutout.trim(Cutout.hasAlpha(c) ? c : Cutout.remove(c, 22, [], m).canvas)); drawForm(); toast('Back photo added'); });
$('paste').hidden = framed || !navigator.clipboard?.read;
$('paste').onclick = async () => { try { for (const c of await navigator.clipboard.read()) { const t = c.types.find(t => t.startsWith('image/')); if (t) return await take([await c.getType(t)]); } toast('Copy a picture first, then tap Paste'); } catch { toast('Copy a picture first, then tap Paste'); } };
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length && !$('pick').hidden && $('editor').open) { e.preventDefault(); guard(take)(f); } });
$('cutOn').onclick = e => { e.target.setAttribute('aria-pressed', e.target.getAttribute('aria-pressed') !== 'true'); recut(); };
$('cutAmt').onchange = recut; $('cutUndo').onclick = () => { E.taps.pop(); recut(); };
$('cutTurn').onclick = () => { const h = E.base.height; E.base = Cutout.turn(E.base); E.taps = E.taps.map(([x, y, b]) => [h - 1 - y, x, b]); if (E.mask) { const w = E.base.height, o = new Float32Array(E.mask.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[x * h + h - 1 - y] = E.mask[y * w + x]; E.mask = o; } recut(); };
$('cut').onclick = e => { if ($('cutTools').hidden || $('cutOn').getAttribute('aria-pressed') !== 'true') return; const c = $('cut'), r = c.getBoundingClientRect(); const x = (e.clientX - r.x) / r.width * c.width, y = (e.clientY - r.y) / r.height * c.height; if (E.busy) return; E.taps.push([x, y, E.gone(x, y)]); recut(); };
$('eCats').onclick = e => { const b = e.target.closest('button'); if (b) { E.cat = b.dataset.cat; drawForm(); } };
$('eCols').onclick = e => { const b = e.target.closest('button'); if (b) { E.color = b.dataset.col; drawForm(); } };
$('eCancel').onclick = () => $('editor').close();
$('editor').addEventListener('close', () => { Cutout.free(); E = { taps: [], queue: [] }; $('eSave').disabled = false; $('cutWrap').classList.remove('busy'); });
$('eSave').onclick = guard(async () => {
  const b = $('eSave'); if (b.disabled) return; b.disabled = true;
  try {
    const old = E.it, it = old ? { ...old } : { id: uid(), worn: [], made: Date.now() };
    if (!old || E.newFront) { const t = Cutout.trim(E.res); it.front = await Cutout.blob(t); it.ratio = t.width / t.height; if (old) { delete it.sample; if (E.back === old.back && typeof E.back === 'string') E.back = null; } }
    it.back = E.back || null; it.cat = E.cat; it.color = E.color || 'White'; it.note = $('eNote').value.trim(); it.brand = $('eBrand').value.trim(); it.size = $('eSize').value.trim(); it.name = $('eName').value.trim() || `${it.color} ${it.cat === 'shoes' ? 'shoes' : cat(it.cat).one}`;
    await put('items', it); if (old) { items[items.indexOf(old)] = it; if (old.cat !== it.cat && fit[old.cat] === it.id) { delete fit[old.cat]; await saveFit(); } } else items.unshift(it);
    navigator.storage?.persist?.().catch(() => {}); 
    if (E.queue.length) { toast(`${it.name} added to the closet`); await nextPhoto(); } else { $('editor').close(); toast(old ? 'Saved' : `${it.name} added to the closet`); }
    if (only) only = it.cat; if (view === 'closet') drawCloset(); else show(view);
  } finally { b.disabled = false; }
});
const drop = async list => { for (const i of list) { await del('items', i.id); if (fit[i.cat] === i.id) delete fit[i.cat]; } const gone = new Set(list.map(i => i.id)); items = items.filter(i => !gone.has(i.id)); for (const l of [...looks]) { const f = Object.fromEntries(Object.entries(l.fit).filter(([, id]) => !gone.has(id))); if (Object.keys(f).length === Object.keys(l.fit).length) continue; l.fit = f; if (Object.keys(f).length) await put('looks', l); else { await del('looks', l.id); looks = looks.filter(x => x !== l); } } await saveFit(); show(view); };
$('eDel').onclick = guard(async () => { const it = E.it; if (!await ask(`Delete ${it.name}?`, 'It also comes out of any saved looks.', null, 'Delete')) return; $('editor').close(); await drop([it]); toast('Deleted'); });

/* ---------- settings and backup ---------- */
$('moreBtn').onclick = () => {
  const own = items.filter(i => !i.sample).length; $('mSamples').hidden = own === items.length; $('mBackup').hidden = framed || !db;
  $('mInfo').textContent = !db ? 'This browser is not letting the closet save, so changes last only until you close it.' : framed ? `${own} of your own pieces. This is the preview, so treat it as a place to play.` : `${own} of your own pieces, stored only on this device. Save a backup file now and then, in Files or iCloud Drive.`; $('more').showModal();
};
$('mClose').onclick = () => $('more').close();
$('mSamples').onclick = guard(async () => { if (!await ask('Remove the sample clothes?', 'Your own clothes stay.', null, 'Remove')) return; await drop(items.filter(i => i.sample)); $('more').close(); });
const toUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
let backup = null;
$('mExport').onclick = guard(async () => {
  const b = $('mExport');
  if (!backup) { b.textContent = 'Packing…'; const out = []; try { for (const i of items) out.push({ ...i, front: i.front instanceof Blob ? await toUrl(i.front) : i.front, back: i.back instanceof Blob ? await toUrl(i.back) : i.back }); } finally { b.textContent = 'Save a backup file'; }
    backup = new File([JSON.stringify({ app: 'my-closet', v: 1, items: out, looks, fit })], `my-closet-${today()}.json`, { type: 'application/json' }); }
  const f = backup;
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'NotAllowedError') { b.textContent = 'Backup ready, tap to save'; return; } if (e.name !== 'AbortError') throw e; } }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); }
  backup = null; b.textContent = 'Save a backup file';
});
$('mImport').onchange = guard(async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; let d; try { d = JSON.parse(await f.text()); } catch { d = null; }
  if (d?.app !== 'my-closet' || !Array.isArray(d.items)) return toast('That is not a closet backup');
  if (!await ask('Restore this backup?', `It has ${d.items.length} pieces and ${d.looks?.length || 0} looks. They join what is already here.`, null, 'Restore')) return;
  const pic = async s => typeof s !== 'string' ? null : /^data:image\/(webp|png|jpeg);base64,/.test(s) ? new Blob([Uint8Array.from(atob(s.split(',')[1]), c => c.charCodeAt(0))], { type: s.slice(5, s.indexOf(';')) }) : /^img\/[a-z-]+\.webp$/.test(s) ? s : null;
  for (const i of d.items) { const it = { ...i, id: String(i.id), front: await pic(i.front), back: await pic(i.back), worn: Array.isArray(i.worn) ? i.worn : [], ratio: +i.ratio || 1, cat: cat(i.cat).id }; if (it.front) await put('items', it); }
  for (const l of d.looks || []) if (l?.fit) await put('looks', { ...l, id: String(l.id), worn: Array.isArray(l.worn) ? l.worn : [] });
  await load(); $('more').close(); show('closet'); toast('Backup restored');
});

/* ---------- start ---------- */
const show = v => {
  view = v; for (const s of ['closet', 'outfit', 'looks']) $(s).hidden = s !== v; for (const b of $('tabs').children) b.dataset.view === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  document.querySelector('h1').textContent = { closet: 'My closet', outfit: 'Outfit', looks: 'Looks' }[v]; if (v === 'closet') drawCloset(); else if (v === 'outfit') drawOutfit(true); else drawLooks();
};
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { if (b.dataset.view === 'closet' && view === 'closet') only = ''; show(b.dataset.view); scrollTo(0, 0); } };
$('addBtn').onclick = () => openEditor();
for (const d of document.querySelectorAll('dialog.sheet')) d.addEventListener('click', e => { if (e.target === d && d.id !== 'editor' && e.clientY < d.getBoundingClientRect().top) d.close(); });
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; if (view === 'closet') drawCloset(); } });
const load = async () => { items = (await run('items', 'readonly', o => o.getAll()) || items).sort((a, b) => (b.made || 0) - (a.made || 0)); looks = (await run('looks', 'readonly', o => o.getAll()) || looks).sort((a, b) => b.made - a.made); fit = await kv('fit') || fit; };
const AI = ['ai/worker.js', 'ai/ort.js', 'ai/engine.bin', 'ai/model-0.bin', 'ai/model-1.bin'];
const RATIO = /*ratios*/{"blazer":1.019,"blouse":1.037,"boots":1.393,"breton":1.031,"cami":0.538,"denimjacket":1.076,"hat":2.105,"heels":2.018,"jeans":0.415,"loafers":2.795,"mini":0.91,"minibag":0.928,"puffer":1.117,"skirt":0.714,"slip":0.395,"sneakers":2.383,"sundress":0.596,"sunnies":3.063,"sweater":1.031,"tee":1.022,"tote":0.829,"trench":0.768,"trousers":0.474,"wrap":0.745}/*end*/;
const seed = () => SAMPLES.map(([c, k, name, color], n) => ({ id: 's-' + k, cat: c, name, color, sample: true, front: `img/${k}.webp`, back: NOBACK.includes(k) ? null : `img/${k}-back.webp`, ratio: RATIO[k], worn: [], made: -n }));
(async () => {
  try { db = await openDb(); await load(); if (!await kv('seeded')) { items = seed(); for (const i of items) await put('items', i); await kv('seeded', 1); } }
  catch (e) { console.error(e); db = null; items = seed(); }
  drawCount(); show('closet');
  if (!framed && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(async () => {
    // Keep the cutout tool on the phone too, so adding clothes works offline.
    const c = await caches.open('closet-ai-1'); for (const f of AI) if (!await c.match(f)) await c.add(f);
  }).catch(e => console.warn('offline copy', e));
})();
}

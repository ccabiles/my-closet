// Adding many clothes quickly: each photo is cut out, split into separate pieces and recognised, then all are checked on one screen.
const KINDS = [['T-shirt', 'top', 'wm'], ['Shirt', 'top', ''], ['Blouse', 'top', ''], ['Polo', 'top', 'wm'], ['Sweater', 'top', 'mc'], ['Hoodie', 'top', 'mc'], ['Long-sleeve top', 'top', 'mc'], ['Tank top', 'top', 'w'],
  ['Cardigan', 'jacket', 'mc'], ['Jacket', 'jacket', 'mc'], ['Denim jacket', 'jacket', 'm'], ['Leather jacket', 'jacket', 'mc'], ['Coat', 'jacket', 'c'], ['Puffer', 'jacket', 'c'], ['Blazer', 'jacket', ''],
  ['Dress', 'dress', ''], ['Evening dress', 'dress', ''], ['Jeans', 'bottom', ''], ['Trousers', 'bottom', ''], ['Leggings', 'bottom', ''], ['Shorts', 'bottom', 'w'], ['Skirt', 'bottom', ''],
  ['Sneakers', 'shoes', ''], ['Boots', 'shoes', 'mc'], ['Heels', 'shoes', ''], ['Sandals', 'shoes', 'w'], ['Shoes', 'shoes', ''], ['Handbag', 'bag', ''], ['Tote bag', 'bag', ''], ['Backpack', 'bag', ''],
  ['Hat', 'hat', ''], ['Cap', 'hat', ''], ['Beanie', 'hat', 'c'], ['Scarf', 'extra', 'mc'], ['Belt', 'extra', ''], ['Sunglasses', 'extra', ''], ['Tie', 'extra', ''], ['Jewellery', 'jewel', ''], ['Watch', 'jewel', ''], ['Gloves', 'extra', 'c'],
  // The recogniser doesn't know these apart, so they are only there to be picked by hand.
  ['Necklace', 'jewel', ''], ['Earrings', 'jewel', ''], ['Bracelet', 'jewel', ''], ['Ring', 'jewel', '']];
const kindInfo = n => KINDS.find(k => k[0] === n), SEAS = { w: 'warm', m: 'mild', c: 'cold' };
const seasonsOf = n => [...(kindInfo(n)?.[2] || '')].map(x => SEAS[x]);
const lowKind = n => /^T-/.test(n) ? n : n.toLowerCase(), nameOf = (color, kind, c) => `${color} ${kind ? lowKind(kind) : c === 'shoes' ? 'shoes' : cat(c).one}`;
const titleOf = d => d.name || nameOf(d.color, d.kind, d.cat);
let drafts = [], jobs = 0, asked = 0; // drafts: pieces waiting for a check, { id, from, photo, cut, cat, kind, color, seasons, sure, one }

// The best category first, then the best kind within it.
const guessKind = async (cut, cats) => {
  try { const p = [...await Cutout.kind(cut)], by = {}; if (cats) KINDS.forEach((k, i) => { if (!cats.includes(k[1])) p[i] = 0; }); KINDS.forEach((k, i) => { by[k[1]] = (by[k[1]] || 0) + (p[i] || 0); }); const c = Object.keys(by).sort((a, b) => by[b] - by[a])[0]; let n = -1; KINDS.forEach((k, i) => { if (k[1] === c && (n < 0 || p[i] > p[n])) n = i; }); return { cat: c, kind: KINDS[n][0], sure: cats ? by[c] > .3 : by[c] > .7 }; }
  catch (e) { if (e.message === 'closed') throw e; console.warn('kind model', e); return { cat: cats ? cats[0] : CATS.some(c => c.id === only) ? only : 'top', kind: '', sure: false }; }
};
const finish = (photo, mask) => { const r = Cutout.hasAlpha(photo) ? photo : Cutout.remove(photo, 22, [], mask).canvas; return { raw: r, cut: Cutout.trim(Cutout.light(photo, r, mask)) }; };
const jpeg = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', .9));
const draftOf = async (photo, mask, from, g) => { const { raw, cut } = finish(photo, mask); g ||= await guessKind(raw); return { id: uid(), from, photo: Cutout.hasAlpha(photo) ? await Cutout.blob(photo) : await jpeg(photo), cut: await Cutout.blob(cut), color: Cutout.colour(cut, COLS), seasons: seasonsOf(g.kind), ...g }; };
const WORN = { top: ['top', 'jacket'], bottom: ['bottom'], dress: ['dress', 'top', 'jacket'] };
const PAIRS = ['shoes'], pairKinds = ['Gloves', 'Jewellery', 'Earrings'];
const readPhoto = async (file, say, whole) => {
  const photo = await Cutout.load(file, 1200), from = uid(); if (Cutout.hasAlpha(photo)) return [await draftOf(photo, null, from)];
  const look = c => Cutout.find(c, say).catch(e => { if (e.message === 'closed') throw e; console.warn('cutout model', e); return null; });
  const mask = await look(photo); if (!mask) return [await draftOf(photo, null, from)];
  // Someone is wearing the clothes: lift each piece off them.
  if (!whole) try {
    const B = await Cutout.body(photo, mask, say); if (B?.worn) {
      const l = await Cutout.worn(photo, mask, say, B), out = []; for (const p of l) { const r = Cutout.remove(p.photo, 22, [], p.mask); if (r.kept < .004) continue; const raw = r.canvas, d = await draftOf(Cutout.trim(Cutout.light(p.photo, raw, p.mask)), null, from, await guessKind(raw, WORN[p.cat])); if (B.heads && B.heads < 6) d.kid = true; out.push(d); }
      if (out.length) { out[0].whole = await jpeg(photo); out[0].worn = true; return out; }
    }
  } catch (e) { if (e.message === 'closed') throw e; console.warn('worn', e); }
  const g = Cutout.pieces(mask, photo.width, photo.height); if (g.list.length < 2 || whole) return [await draftOf(photo, mask, from)];
  const kinds = async (src, mask, g) => { const o = []; for (const p of g.list) { const c = Cutout.lift(src, mask, g, p); o.push({ ...p, src, mask, grid: g, g: await guessKind(finish(c.canvas, c.mask).raw) }); } return o; };
  const l = await kinds(photo, mask, g), big = l[0].area;
  // Pale pieces beside bold ones can be missed at first, so look again with the found ones painted over.
  const seen = g.id.map(v => v ? 1 : 0);
  for (let pass = 0, was = photo, now = g; pass < 2; pass++) { was = Cutout.hide(was, now); const m = await look(was); if (!m) break; now = Cutout.pieces(m, was.width, was.height); const id = now.id, fresh = p => { let n = 0; for (let i = 0; i < id.length; i++) if (id[i] === p.ids[0] && seen[i]) n++; return n < p.area * .2; }; now.list = now.list.filter(p => p.area > big * .12 && p.area < big * 2.5 && fresh(p)); const more = (await kinds(was, m, now)).filter(p => p.g.sure); if (!more.length) break; l.push(...more); id.forEach((v, i) => { if (v) seen[i] = 1; }); }
  // Two shoes lying apart are one pair.
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], pair = p => PAIRS.includes(p.g.cat) || pairKinds.includes(p.g.kind); if (a.two || a.grid !== b.grid || !pair(a) || a.g.cat !== b.g.cat || b.area < a.area * .5) continue; const size = Math.max(a.x1 - a.x0, a.y1 - a.y0), gap = Math.max(b.x0 - a.x1, a.x0 - b.x1, b.y0 - a.y1, a.y0 - b.y1); if (gap > size * .8) continue; Object.assign(a, { two: true, ids: [...a.ids, ...b.ids], x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }); l.splice(j, 1); break; }
  if (l.length < 2) return [await draftOf(photo, mask, from, l[0].g)];
  const out = [], all = await jpeg(photo); for (const p of l) { const c = Cutout.lift(p.src, p.mask, p.grid, p), own = await look(c.canvas); if (own) for (let i = 0; i < own.length; i++) if (own[i] > c.mask[i] && c.mask[i] < .02) own[i] = Math.min(own[i], .4);
    // Seen close up, two different things that touched may come apart.
    const sg = own && Cutout.pieces(own, c.canvas.width, c.canvas.height), sub = sg?.list.length > 1 && !p.two ? await kinds(c.canvas, own, sg) : [];
    if (sub.length > 1 && sub.every(s => s.g.sure) && new Set(sub.map(s => s.g.cat)).size === sub.length) for (const s of sub) { const e = Cutout.lift(c.canvas, own, sg, s); out.push(await draftOf(e.canvas, e.mask, from, s.g)); } else out.push(await draftOf(c.canvas, own || c.mask, from, p.g)); }
  out[0].whole = all; return out;
};

const keepDrafts = () => kv('drafts', drafts)?.catch?.(e => console.warn('drafts', e));
const tidyDrafts = l => (Array.isArray(l) ? l : []).filter(d => d?.cut instanceof Blob && d.photo instanceof Blob && CATS.some(c => c.id === d.cat));
const pic = d => src({ front: d.cut });
const kindMenu = d => CATS.map(c => `<optgroup label="${c.name}">${KINDS.filter(k => k[1] === c.id).map(k => `<option value="${k[0]}"${d.kind === k[0] ? ' selected' : ''}>${k[0] === 'Jewellery' ? 'Jewelry' : k[0]}</option>`).join('')}<option value="*${c.id}"${!d.kind && d.cat === c.id ? ' selected' : ''}>Other ${c.one}</option></optgroup>`).join('');
const batchOn = () => !$('batch').hidden;
const showBatch = () => { E.draft = null; E.queue = []; E.total = 0; E.parts = E.part = null; $('pick').hidden = $('edit').hidden = true; $('batch').hidden = $('eSave').hidden = false; $('eTitle').textContent = 'Check and add'; $('eCancel').textContent = 'Close'; $('editor').scrollTop = 0; drawBatch(); };
const drawBatch = msg => {
  if (!batchOn()) return; const n = drafts.length, check = drafts.filter(d => !d.sure).length;
  $('bMsg').textContent = msg || (jobs ? `Working on photo ${asked - jobs + 1} of ${asked}. You can add more meanwhile.` : !n ? 'Nothing waiting. Add some photos.' : check ? `${check === 1 ? 'One piece is' : `${check} pieces are`} marked because the app isn't sure about the type or colour.` : 'Tap a picture to fix it or add details.');
  $('eSave').textContent = n ? `Add ${n}` : 'Add'; $('eSave').disabled = !n || jobs > 0; $('bAll').hidden = !n;
  const split = Object.entries(drafts.reduce((o, d) => { (o[d.from] ||= []).push(d); return o; }, {})).filter(([, l]) => l.some(d => d.whole && (l.length > 1 || d.worn)));
  $('bGrid').innerHTML = drafts.map(d => `<div class="tile${d.sure ? '' : ' ask'}" data-d="${d.id}"><button type="button" class="see" aria-label="Fix ${esc(titleOf(d))}"><img src="${pic(d)}" alt=""></button><button type="button" class="no" aria-label="Leave out">×</button><b>${esc(titleOf(d))}</b>${d.size || d.price ? `<small>${esc([d.size && `Size ${d.size}`, d.price].filter(Boolean).join(", "))}</small>` : ""}<select aria-label="Type">${kindMenu(d)}</select></div>`).join('') + '<div class="tile wait"></div>'.repeat(jobs);
  $('bSplit').innerHTML = split.map(([f, l]) => `<div class="line"><span>${l.some(d => d.worn) ? `Taken off the person in the photo: ${l.length === 1 ? 'one piece' : `${l.length} pieces`}.` : `One photo became ${l.length} pieces.`}</span><button type="button" data-one="${f}">Keep as one</button></div>`).join('');
  $('bOwn').innerHTML = chips([...OCCS, ['kid', 'Child’s size']], k => k === 'kid' ? E.kid : E.occ.includes(k)); $('bSecRow').hidden = !sections.length; $('bSecs').innerHTML = chips(sections.map(s => [s.id, esc(s.name)]), k => E.secs.includes(k));
};
let line = Promise.resolve();
const addPhotos = files => {
  if (!jobs) asked = 0; const mine = E; jobs += files.length; asked += files.length; if (!batchOn() && !E.draft) showBatch(); else drawBatch();
  for (const f of files) line = line.then(async () => {
    try { if (mine !== E) return; const say = p => p < 1 && drawBatch(`Getting the cutout tool ready, ${Math.round(p * 100)}%. This happens once.`), l = await readPhoto(f, say); if (mine !== E) return; drafts.push(...l); await keepDrafts(); if (l.length > 1) await endTip(); }
    catch (e) { if (mine === E && e.message !== 'closed') { console.error(e); toast('That photo could not be opened'); } }
    finally { if (mine === E) { jobs--; drawBatch(); if (!jobs && drafts.length) sound('ready'); } }
  });
  return line;
};
const editDraft = async d => {
  $('batch').hidden = true; $('edit').hidden = false; for (const f of ['eName', 'eNote', 'eBrand', 'eSize', 'ePrice', 'eShop']) $(f).value = ''; Object.assign(E, { draft: d, back: null, cat: d.cat, color: d.color, kind: d.kind, kid: d.kid, seasons: [...d.seasons] }); $('eName').value = titleOf(d); $('eSize').value = d.size || ''; $('ePrice').value = d.price || ''; $('eShop').value = d.shop || ''; E.newFront = false; drawForm(); $('eTitle').textContent = 'Fix this piece'; $('eCancel').textContent = 'Back'; $('eSave').textContent = 'Add'; $('editor').scrollTop = 0; await loadPhoto(d.photo);
};
const dropDraft = d => { drafts = drafts.filter(x => x !== d); return keepDrafts(); };
const addAll = async () => {
  const b = $('eSave'); if (b.disabled) return; b.disabled = true; let n = 0; const wish = E.wish;
  try {
    for (const d of [...drafts]) { const it = { id: uid(), worn: [], made: Date.now(), front: d.cut, back: null, cat: d.cat, kind: d.kind, color: d.color || 'White', seasons: d.seasons, occ: [...E.occ], note: '', brand: '', size: d.size || '', name: titleOf(d) }; for (const k of ['stand', 'price', 'shop', 'bought', 'kid']) if (d[k]) it[k] = d[k]; if (E.kid) it.kid = true; if (wish) it.wish = true;
      const i = new Image(); i.src = src(it); await i.decode(); it.ratio = i.naturalWidth / i.naturalHeight; it.waist = await waistOf(it); await measure(it); await put('items', it); items.unshift(it); for (const s of sections) if (inSec(s, it) !== E.secs.includes(s.id) && E.secs.includes(s.id)) setSec(s, it, true); await dropDraft(d); n++; }
    if (sections.length) await saveSections(); navigator.storage?.persist?.().catch(() => {});
  } finally { b.disabled = false; if (n) { if (CATS.some(c => c.id === only)) only = ''; view === 'closet' ? drawCloset() : show(view); } drawBatch(); }
  sound('land'); $('editor').close(); toast(wish && !look0.wishShow ? 'Saved. The wishlist is hidden, and you can show it in settings.' : `${n === 1 ? 'One piece' : `${n} pieces`} added to the ${wish ? 'wishlist' : 'closet'}`);
};
$('bGrid').onclick = guard(async e => { const t = e.target.closest('[data-d]'), d = t && drafts.find(x => x.id === t.dataset.d); if (!d) return; if (e.target.closest('.no')) { const w = d.whole; await dropDraft(d); const o = w && drafts.find(x => x.from === d.from); if (o) { o.whole = w; if (d.worn) o.worn = true; } drawBatch(); } else if (e.target.closest('.see')) { if (jobs) return toast('Wait until the photos are ready'); await editDraft(d); } });
$('bGrid').onchange = guard(async e => { const d = drafts.find(x => x.id === e.target.closest('[data-d]')?.dataset.d), v = e.target.value; if (!d) return; d.kind = v[0] === '*' ? '' : v; d.cat = v[0] === '*' ? v.slice(1) : kindInfo(v)[1]; d.seasons = seasonsOf(d.kind); d.sure = true; if (d.stand) await restand(d); await keepDrafts(); drawBatch(); });
$('bSplit').onclick = guard(async e => { const f = e.target.closest('button')?.dataset.one; if (!f || jobs) return; const w = drafts.find(d => d.from === f && d.whole).whole, at = drafts.findIndex(d => d.from === f), mine = E; jobs = asked = 1; drawBatch(); try { const l = await readPhoto(w, () => {}, true); if (mine !== E) return; drafts = drafts.filter(d => d.from !== f); drafts.splice(at, 0, ...l); await keepDrafts(); } finally { if (mine === E) { jobs = 0; drawBatch(); } } });
$('bOwn').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k === 'kid') { E.kid = !E.kid; drawBatch(); } else if (k) { E.occ = E.occ.includes(k) ? E.occ.filter(x => x !== k) : [...E.occ, k]; drawBatch(); } };
$('bSecs').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { E.secs = E.secs.includes(k) ? E.secs.filter(x => x !== k) : [...E.secs, k]; drawBatch(); } };
$('bMore').onchange = guard(async e => { const l = pictures(e.target.files); e.target.value = ''; if (l.length) await addPhotos(l); });
$('bNone').onclick = guard(async () => { if (jobs || !await ask('Throw these away?', 'The pieces on this screen have not been added yet.', null, 'Throw away')) return; drafts = []; await keepDrafts(); $('editor').close(); });
const drawBrands = () => { $('brands').innerHTML = [...new Set(items.map(i => i.brand).filter(Boolean))].map(b => `<option value="${esc(b)}">`).join(''); };

// Tells people once, on Today and in the closet, that one photo can add several pieces. The add screen always shows it.
const DEMO = ['tee', 'darkjeans', 'sneakers', 'tote'], demo = () => `<div class="snap">${DEMO.map(k => `<img src="img/${k}.webp" alt="">`).join('')}</div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg><div class="got">${DEMO.map(k => `<i><img src="img/${k}.webp" alt=""></i>`).join('')}</div>`;
let tipSeen = true;
const drawTip = () => { const on = !tipSeen && (view === 'today' || view === 'closet'); $('tip').hidden = !on; if (on && !$('tip').innerHTML) $('tip').innerHTML = `<div class="demo">${demo()}</div><p><strong>Add several pieces with one photo.</strong> Lay them out with a gap between each, and the app cuts out and names every one.</p><div class="acts"><button id="tipNo">Got it</button><button class="main" id="tipTry">Try it</button></div>`; };
const endTip = async () => { if (tipSeen) return; tipSeen = true; drawTip(); await kv('tipMulti', 1); };
$('tip').onclick = guard(async e => { const id = e.target.closest('button')?.id; if (!id) return; if (id === 'tipTry') openEditor(); await endTip(); });
$('pickDemo').innerHTML = demo();

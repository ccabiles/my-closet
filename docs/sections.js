// Sections people name themselves, like Favourites or Blue tops. A piece can be in several, or in none.
// ids are pieces added by hand, out are ones taken off by hand, and rule fills the section by itself.
let sections = [];
const isSec = id => /^sec-[a-z0-9]+$/.test(id), secOf = id => sections.find(s => s.id === id);
const fills = (s, i) => { const r = s.rule || {}; return !!(r.cat || r.color || r.occ) && (!r.cat || i.cat === r.cat) && (!r.color || i.color === r.color) && (!r.occ || !!i.occ?.includes(r.occ)); };
const inSec = (s, i) => s.ids.includes(i.id) || fills(s, i) && !s.out.includes(i.id);
const setSec = (s, i, on) => { s.ids = s.ids.filter(x => x !== i.id); s.out = s.out.filter(x => x !== i.id); if (on && !fills(s, i)) s.ids.push(i.id); if (!on && fills(s, i)) s.out.push(i.id); };
const tidySections = l => (Array.isArray(l) ? l : []).filter(s => s && isSec(s.id)).map(s => { const r = s.rule || {}, ids = a => [...new Set([].concat(a || []).map(String))]; return { id: s.id, name: String(s.name || 'Section').slice(0, 30), ids: ids(s.ids), out: ids(s.out), rule: { cat: CATS.some(c => c.id === r.cat) ? r.cat : '', color: COLS.some(c => c[0] === r.color) ? r.color : '', occ: OCCS.some(o => o[0] === r.occ) ? r.occ : '' } }; });
const saveSections = async () => { changed(); await kv('sections', sections); };
const newSection = async (name, piece) => {
  const n = await ask('Name the section', 'Favourites, fancy tops, holiday, anything you like.', name || '', 'Create'); if (!n) return null;
  const s = { id: 'sec-' + uid(), name: n.slice(0, 30), ids: piece ? [piece.id] : [], out: [], rule: { cat: '', color: '', occ: '' } }; sections.push(s); if (sections.length === 1) { look0.group = 'sec'; await kv('style', look0); } await saveSections(); return s;
};
const editSection = id => {
  const s = secOf(id), d = $('sheet'); if (!s) return; const top = d.open ? d.scrollTop : 0, at = sections.indexOf(s), pool = items.filter(seenIn), n = pool.filter(i => inSec(s, i)).length; $('shTitle').textContent = s.name;
  const pickOne = (list, k) => `<div class="row pickrow" data-rule="${k}">${chips([['', 'Any'], ...list], v => (s.rule[k] || '') === v)}</div>`;
  $('shBody').innerHTML = `<h3>Fill it for me</h3><p class="lead">Choose any of these, and matching pieces join by themselves, now and later.</p>${pickOne(CATS.map(c => [c.id, c.name]), 'cat')}${pickOne(COLS.filter(c => items.some(i => i.color === c[0]) || s.rule.color === c[0]).map(c => [c[0], c[0]]), 'color')}${pickOne(OCCS, 'occ')}
  <h3>Pieces, ${n} in this section</h3><p class="lead">Tap a piece to add it or take it out.</p><div class="picks">${pool.map(i => `<button class="opt" data-id="${esc(i.id)}" aria-label="${esc(i.name)}" aria-pressed="${inSec(s, i)}"><img src="${src(i)}" alt=""></button>`).join('')}</div>
  <div class="acts"><button data-a="name">Rename</button>${at ? '<button data-a="up">Move earlier</button>' : ''}<button class="danger" data-a="del">Delete section</button></div>`;
  $('shBody').onclick = guard(async e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, k = b.parentNode.dataset.rule;
    if (k) s.rule[k] = b.dataset.k; else if (b.dataset.id) { const i = byId(b.dataset.id); setSec(s, i, !inSec(s, i)); sound('tick', 1); }
    else if (a === 'name') { const v = await ask('Rename the section', '', s.name, 'Save'); if (!v) return; s.name = v.slice(0, 30); }
    else if (a === 'up') { sections.splice(at, 1); sections.splice(at - 1, 0, s); toast(`${s.name} moved earlier`); }
    else if (a === 'del') { if (!await ask(`Delete ${s.name}?`, 'The clothes stay in the closet.', null, 'Delete')) return; sections = sections.filter(x => x !== s); delete look0.by[id]; await kv('style', look0); if (only === id) only = ''; await saveSections(); d.close(); return; }
    const x = [...document.querySelectorAll('.pickrow')].map(r => r.scrollLeft); await saveSections(); editSection(id); document.querySelectorAll('.pickrow').forEach((r, i) => { r.scrollLeft = x[i]; });
  });
  d.onclose = () => { if (view === 'closet') drawCloset(); }; if (!d.open) d.showModal(); d.scrollTop = top;
};
// The sections of one piece, opened from its own page.
const pieceSections = it => {
  const d = $('sheet'); $('shTitle').textContent = 'Sections';
  $('shBody').innerHTML = `<p>${sections.length ? `Where should ${esc(it.name)} show up?` : 'Make sections of your own, like Favourites or Fancy tops.'}</p><div class="wrap">${chips(sections.map(s => [s.id, esc(s.name)]), k => inSec(secOf(k), it))}</div><button class="wide" data-a="new">New section</button>`;
  $('shBody').onclick = guard(async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) { if (!await newSection('', it)) return; } else { const s = secOf(b.dataset.k); setSec(s, it, !inSec(s, it)); await saveSections(); } sound('tick', 1); pieceSections(it); });
  d.onclose = () => { if (view === 'closet') drawCloset(); }; if (!d.open) d.showModal();
};
$('group').onclick = guard(async e => { const b = e.target.closest('button'); if (!b) return; look0.group = b.dataset.k; await kv('style', look0); drawCloset(); });

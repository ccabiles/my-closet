// The Today screen: weather, three picks, the week, trips with packing lists, and backup reminders.
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const dayName = (s, o = { weekday: 'long', day: 'numeric', month: 'short' }) => s === today() ? 'Today' : s === addDays(today(), 1) && !o.day ? 'Tomorrow' : new Date(s + 'T12:00').toLocaleDateString(undefined, o);

/* ---------- weather: only the chosen city's position is ever sent ---------- */
let city = null, sky = null, warmth = ''; // sky: { at, days: { date: { hi, lo, rain, code } } }
const SKY = c => c < 2 ? 'sunny' : c < 4 ? 'cloudy' : c < 50 ? 'foggy' : c < 70 || c >= 80 && c < 83 ? 'rainy' : c < 80 || c === 85 || c === 86 ? 'snowy' : 'stormy';
const net = async u => { const r = await fetch(u, { signal: AbortSignal.timeout?.(9000), referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw new Error('weather ' + r.status); return r.json(); };
const getSky = async force => {
  if (!city || framed || !force && sky && sky.city === city.name && Date.now() - sky.at < 2 * 36e5) return;
  const d = (await net(`https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&daily=weather_code,apparent_temperature_max,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=8`)).daily;
  sky = { at: Date.now(), city: city.name, days: Object.fromEntries(d.time.map((t, i) => [t, { hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i], feel: d.apparent_temperature_max[i], rain: d.precipitation_probability_max[i] || 0, code: d.weather_code[i] }])) }; await kv('sky', sky);
};
const deg = c => `${Math.round(city?.f ? c * 1.8 + 32 : c)}°`;
const skyOn = day => sky && city && sky.city === city.name && Date.now() - sky.at < 864e5 * 3 ? sky.days[day] : null;
const tempOn = day => { const w = skyOn(day); if (!w) return warmth || seasonNow(); const t = w.feel ?? w.hi; return t >= 24 ? 'warm' : t >= 14 ? 'mild' : 'cold'; };
const wetOn = day => (skyOn(day)?.rain || 0) >= 50;
const findCity = guard(async () => {
  const n = await ask('Which city?', 'Used only to look up the forecast.', city?.name || '', 'Find'); if (!n) return;
  let r; try { r = (await net(`https://geocoding-api.open-meteo.com/v1/search?count=5&format=json&name=${encodeURIComponent(n)}`)).results || []; } catch { return toast('The weather service did not answer. Try again later.'); }
  if (!r.length) return toast('No city by that name. Check the spelling.');
  const pick = await choose('Pick your city', r.map(c => [c.name, [c.admin1, c.country].filter(Boolean).join(', ')])); if (pick === null) return; const c = r[pick];
  city = { name: c.name, lat: +c.latitude.toFixed(2), lon: +c.longitude.toFixed(2), f: c.country_code === 'US' }; await kv('city', city); sky = null; picks = null; try { await getSky(true); } catch { toast('City saved. The forecast will load later.'); } drawToday();
});
const choose = (title, list) => new Promise(ok => { const d = $('sheet'); $('shTitle').textContent = title; $('shBody').innerHTML = list.map(([a, b], i) => `<button class="line" data-i="${i}"><strong>${esc(a)}</strong><span>${esc(b)}</span></button>`).join(''); let r = null; $('shBody').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { r = +b.dataset.i; d.close(); } }; d.onclose = () => ok(r); d.showModal(); });

/* ---------- three picks, the same all day until she asks for more ---------- */
let picks = null, at = 0, plan = {}, trips = [];
const makePicks = async (old = []) => {
  const list = []; for (let i = 0; i < 3; i++) { const f = suggest({ temp: tempOn(today()), wet: wetOn(today()), skip: [...old, ...list], who: other(list[list.length - 1] || old[old.length - 1]) }); if (f && !list.some(l => idsOf(l).join() === idsOf(f).join())) list.push(f); }
  picks = { day: today(), occ: going, temp: tempOn(today()), list }; at = 0; await kv('picks', picks);
};
const wearing = () => { const p = plan[today()]; return p && idsOf(p.fit).some(byId) ? p : null; };
const SHAREBTN = '<button class="ico corner" data-do="share" aria-label="Share this outfit"><svg viewBox="0 0 24 24"><path d="M12 15V3.500M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg></button>';
const mini = (f, turn) => `<div class="stage">${board(f)}${turn ? TURN(f) : ''}</div>`;
const drawToday = async () => {
  const d = today(), w = skyOn(d), now = wearing(); if (!now && (!picks || picks.day !== d || picks.occ !== going || picks.temp !== tempOn(d) || picks.list.some(f => idsOf(f).some(id => !byId(id))))) await makePicks(); if (view !== 'today') return;
  const own = items.filter(i => !i.sample).length, t = tempOn(d), line = w ? `${esc(city.name)}, ${deg(w.hi)} and ${SKY(w.code)}` : city && !framed ? `${esc(city.name)}, no forecast right now` : 'What is it like out?';
  let h = `<div class="sky"><strong>${line}</strong>${framed ? '' : `<button id="cityBtn">${city ? 'Change city' : 'Use the weather'}</button>`}</div>`;
  if (!w) h += `<div class="row" id="warm">${chips(SEASONS, k => t === k)}</div>`;
  if (shape.kind === 'auto' && !shape.asked) h += `<div class="card"><p><strong>Whose clothes are these?</strong> Outfits will be shown on a figure to match.</p><div class="row" id="whose">${chips([['w', 'Women’s'], ['m', 'Men’s'], ['c', 'A child’s'], ['auto', 'A mix']], () => false)}</div></div>`;
  if (needBackup()) h += `<div class="card nudge"><p><strong>${unsaved} change${unsaved === 1 ? '' : 's'} not backed up.</strong> Your closet lives only on this phone.</p><div class="acts"><button id="later">Later</button><button class="main" id="backNow">Back up now</button></div></div>`;
  if (now) h += `<section class="today">${SHAREBTN}<h2>${now.worn ? 'Wearing today' : 'Planned for today'}</h2>${mini(now.fit, true)}<div class="acts"><button data-do="swap">Pick something else</button><button data-do="edit">Change it</button>${now.worn ? '' : '<button class="main" data-do="wear">Wear this</button>'}</div></section>`;
  else {
    h += `<div class="row" id="occRow">${chips([['', 'Anything'], ...OCCS], k => going === k)}</div>`;
    h += picks.list.length ? `<section class="today">${SHAREBTN}<div class="deck" id="deck">${picks.list.map((f, i) => `<div class="pick" aria-label="Pick ${i + 1} of ${picks.list.length}">${mini(f, true)}</div>`).join('')}</div><div class="pips">${picks.list.map((_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')}</div><div class="acts"><button data-do="fresh">New picks</button><button data-do="edit">Change it</button><button class="main" data-do="wear">Wear this</button></div></section><div class="askrow"><button class="wide ai" id="askBtn">${SPARK}Ask AI what to wear</button></div>` : '<div class="empty"><h2>Nothing to pick from yet</h2><p>Add a few pieces and three outfits will be waiting here each morning.</p><button class="main" data-do="add">Add clothes</button></div>';
  }
  h += `<h2 class="sub">This week</h2><div class="week" id="week">${Array.from({ length: 7 }, (_, i) => { const k = addDays(d, i), p = plan[k], s = skyOn(k); return `<button data-day="${k}"><strong>${i ? dayName(k, { weekday: 'short' }) : 'Today'}</strong>${p && idsOf(p.fit).some(byId) ? mini(p.fit) : '<div class="stage none"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></div>'}<small>${s ? `${deg(s.hi)}${s.rain >= 50 ? ', wet' : ''}` : p ? 'Planned' : 'Plan it'}</small></button>`; }).join('')}</div>`;
  h += `<h2 class="sub">Trips</h2><div class="trips">${trips.map(t => { const n = packList(t), done = n.filter(x => x.on).length; return `<button class="line" data-trip="${esc(t.id)}"><strong>${esc(t.name)}</strong><span>${dayName(t.from, { day: 'numeric', month: 'short' })}, ${t.days} day${t.days > 1 ? 's' : ''}. ${done} of ${n.length} packed</span></button>`; }).join('')}<button id="newTrip">Plan a trip</button></div>`;
  if (w) h += '<p class="credit">Weather by <a href="https://open-meteo.com/" rel="noreferrer">Open-Meteo.com</a></p>';
  const y = scrollY; $('today').innerHTML = h; scrollTo(0, y); const k = $('deck'); if (k) { k.scrollLeft = at * k.clientWidth; k.onscroll = () => { const n = Math.round(k.scrollLeft / k.clientWidth); if (n !== at) { at = n; document.querySelectorAll('.pips i').forEach((e, i) => e.classList.toggle('on', i === at)); } }; }
  if (city && !framed && !(sky && sky.city === city.name && Date.now() - sky.at < 2 * 36e5) && !drawToday.busy) { drawToday.busy = true; getSky().then(() => view === 'today' && drawToday()).catch(() => {}).finally(() => setTimeout(() => { drawToday.busy = false; }, 6e4)); }
};
const savePlan = () => kv('plan', plan);
$('today').onclick = guard(async e => {
  const b = e.target.closest('button'); if (!b) return; const d = today(), now = wearing(), f = now ? now.fit : picks?.list[at];
  if (b.id === 'askBtn') return openAsk(); if (b.id === 'cityBtn') return findCity(); if (b.id === 'newTrip') return newTrip(); if (b.id === 'backNow') { $('moreBtn').click(); return $('mExport').scrollIntoView(); } if (b.id === 'later') { snooze = Date.now(); await kv('snooze', snooze); return drawToday(); }
  if (b.dataset.trip) return openTrip(b.dataset.trip); if (b.dataset.day) return planDay(b.dataset.day);
  if (b.parentNode.id === 'whose') { shape.kind = b.dataset.k; shape.asked = true; picks = null; await kv('shape', shape); return drawToday(); }
  if (b.parentNode.id === 'warm') { warmth = b.dataset.k; await kv('warmth', { day: d, k: warmth }); return drawToday(); }
  if (b.parentNode.id === 'occRow') { going = b.dataset.k; const l = $('occRow').scrollLeft; await drawToday(); $('occRow').scrollLeft = l; return; }
  const what = b.dataset.do;
  if (what === 'add') return openEditor(); if (what === 'share') return shareFit(f); if (what === 'fresh') { sound('mix'); await makePicks(picks.list); return drawToday(); }
  if (what === 'edit') { fit = tidyFit(f); await saveFit(); return show('outfit'); }
  if (what === 'swap') { if (now.worn) await markLook(now, d, false); delete plan[d]; await savePlan(); return drawToday(); }
  if (what === 'wear') { const p = { ...(now || {}), fit: tidyFit(f), worn: true }; plan[d] = p; await savePlan(); await markLook(p, d, true); sound('done'); toast('Marked as worn today'); drawToday(); }
});
const markLook = async (p, day, on) => { await setWorn(p.fit, day, on); const l = p.look && looks.find(x => x.id === p.look); if (l) { l.worn = on ? [...new Set([...l.worn, day])].sort() : l.worn.filter(x => x !== day); await put('looks', l); } };

/* ---------- planning a day ---------- */
const planDay = day => {
  const p = plan[day], s = skyOn(day), d = $('sheet'); $('shTitle').textContent = dayName(day, { weekday: 'long', day: 'numeric', month: 'short' });
  $('shBody').innerHTML = `${s ? `<p>${deg(s.lo)} to ${deg(s.hi)}, ${SKY(s.code)}</p>` : ''}${p && idsOf(p.fit).some(byId) ? mini(p.fit) : ''}<div class="acts"><button class="main" data-a="auto">${p ? 'Suggest another' : 'Suggest an outfit'}</button>${idsOf(fit).some(byId) ? '<button data-a="fit">Use my current outfit</button>' : ''}${p ? '<button class="danger" data-a="none">Clear this day</button>' : ''}</div>${looks.length ? `<h3>Or a saved look</h3><div class="week">${looks.map(l => `<button data-look="${esc(l.id)}">${mini(l.fit)}<small>${esc(l.name)}</small></button>`).join('')}</div>` : ''}`;
  $('shBody').onclick = guard(async e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, l = looks.find(x => x.id === b.dataset.look), was = plan[day]; if (was?.worn) await markLook(was, day, false);
    if (a === 'none') delete plan[day]; else { const near = Object.entries(plan).filter(([k]) => k !== day && k >= addDays(day, -3) && k <= addDays(day, 3)).map(([, v]) => v.fit), f = l ? l.fit : a === 'fit' ? fit : suggest({ temp: tempOn(day), wet: wetOn(day), skip: was ? [was.fit, ...near] : near }); if (!f) return toast('Add some clothes first'); plan[day] = { fit: tidyFit(f), ...(l ? { look: l.id } : {}) }; }
    await savePlan(); sound(a === 'auto' ? 'mix' : a === 'none' ? 'off' : 'land'); if (a === 'auto') planDay(day); else d.close(); drawToday();
  });
  d.onclose = null; if (!d.open) d.showModal();
};

/* ---------- trips: outfits for those days, and a packing list made from them ---------- */
const tripDays = t => Array.from({ length: t.days }, (_, i) => addDays(t.from, i));
const packList = t => { const ids = [...new Set([...tripDays(t).flatMap(d => idsOf((t.fits || {})[d] || plan[d]?.fit || {})), ...(t.more || [])])].map(byId).filter(i => i && !i.wish); return [...ids.map(i => ({ k: i.id, name: i.name, it: i, on: !!t.done?.[i.id] })), ...(t.notes || []).map(n => ({ k: 'n:' + n, name: n, on: !!t.done?.['n:' + n] }))]; };
const saveTrips = () => kv('trips', trips);
const newTrip = () => {
  const d = $('sheet'); $('shTitle').textContent = 'Plan a trip'; $('shBody').innerHTML = `<label for="tName">Where to?</label><input id="tName" maxlength="40" autocomplete="off"><div class="two even"><div><label for="tFrom">First day</label><input id="tFrom" type="date" min="${today()}" value="${addDays(today(), 7)}"></div><div><label for="tDays">Days</label><input id="tDays" type="number" inputmode="numeric" min="1" max="21" value="3"></div></div><h3>What will it be like?</h3><div class="wrap" id="tTemp">${chips(SEASONS, k => k === seasonNow())}</div><button class="main wide" id="tGo">Make the packing list</button>`;
  $('shBody').onclick = guard(async e => {
    const c = e.target.closest('#tTemp button'); if (c) { [...$('tTemp').children].forEach(b => b.setAttribute('aria-pressed', b === c)); return; } if (e.target.id !== 'tGo') return;
    const from = $('tFrom').value; if (!/^\d{4}-\d\d-\d\d$/.test(from)) return toast('Choose the first day'); const temp = $('tTemp').querySelector('[aria-pressed=true]')?.dataset.k || seasonNow();
    const t = { id: uid(), name: $('tName').value.trim() || 'Trip', from, days: lim(Math.round(+$('tDays').value) || 1, 1, 21), temp, fits: {}, more: [], notes: ['Underwear', 'Sleepwear', 'Toiletries', 'Phone charger'], done: {} };
    fillTrip(t); sound('done'); trips.push(t); trips.sort((a, b) => a.from < b.from ? -1 : 1); await saveTrips(); openTrip(t.id); drawToday();
  });
  d.onclose = null; d.showModal();
};
// Packs light: the same shoes, bag and jacket through the trip, with fresh tops.
const fillTrip = t => { let first = null; const used = []; for (const d of tripDays(t)) { const f = suggest({ temp: t.temp, own: true, skip: used.slice(-3), who: first?.who }); if (!f) return; if (first) for (const s of ['shoes', 'bag', 'jacket']) if (first[s]) f[s] = first[s]; else delete f[s]; first ||= f; used.push(f); t.fits[d] = tidyFit(f); } };
const openTrip = id => {
  const t = trips.find(x => x.id === id), d = $('sheet'), list = packList(t), y = d.open ? d.scrollTop : 0; $('shTitle').textContent = t.name;
  $('shBody').innerHTML = `<p>${tripDays(t).length > 1 ? `${dayName(t.from, { day: 'numeric', month: 'short' })} to ${dayName(addDays(t.from, t.days - 1), { day: 'numeric', month: 'short' })}` : dayName(t.from)}. ${list.filter(x => x.on).length} of ${list.length} packed.</p><div class="week">${tripDays(t).map(k => `<button data-swap="${k}" aria-label="Change ${dayName(k)}"><strong>${dayName(k, { weekday: 'short' })}</strong>${mini(t.fits[k] || {})}</button>`).join('')}</div><p class="credit">Tap a day to change its outfit.</p>
  <h3>Pack</h3><div class="packs">${list.map(x => `<label class="pack"><input type="checkbox" data-k="${esc(x.k)}" ${x.on ? 'checked' : ''}>${x.it ? `<img src="${src(x.it)}" alt="">` : ''}<span>${esc(x.name)}</span>${x.it ? '' : `<button data-x="${esc(x.k.slice(2))}" aria-label="Remove ${esc(x.name)}">×</button>`}</label>`).join('')}</div>
  <div class="two"><input id="packNew" placeholder="Add something else" aria-label="Add something else" maxlength="40" autocomplete="off"><button id="packAdd">Add</button></div><button class="wide danger" id="tripDel">Delete trip</button>`;
  $('shBody').onclick = guard(async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.swap) { const f = suggest({ temp: t.temp, own: true, skip: Object.values(t.fits), who: Object.values(t.fits)[0]?.who }); if (f) t.fits[b.dataset.swap] = tidyFit(f); } else if (b.dataset.x) { e.preventDefault(); t.notes = t.notes.filter(n => n !== b.dataset.x); }
    else if (b.id === 'packAdd') { const n = $('packNew').value.trim(); if (!n) return; if (!t.notes.includes(n)) t.notes.push(n); } else if (b.id === 'tripDel') { if (!await ask('Delete this trip?', 'The clothes stay in the closet.', null, 'Delete')) return; trips = trips.filter(x => x !== t); await saveTrips(); d.close(); return drawToday(); }
    await saveTrips(); openTrip(id); drawToday();
  });
  $('shBody').onchange = guard(async e => { const k = e.target.dataset.k; if (!k) return; t.done[k] = e.target.checked; sound('tick', 1); await saveTrips(); openTrip(id); drawToday(); });
  d.onclose = null; if (!d.open) d.showModal(); d.scrollTop = y;
};
$('shClose').onclick = () => $('sheet').close(); $('sheet').addEventListener('close', () => { $('shBody').onchange = null; });

/* ---------- backup reminders ---------- */
let unsaved = 0, saved = 0, snooze = 0; // changes to her own things since the last backup, when that was, when she tapped Later
const needBackup = () => !framed && db && items.some(i => !i.sample) && Date.now() - snooze > 6048e5 && (unsaved >= 10 || unsaved > 0 && saved && Date.now() - saved > 30 * 864e5);
const changed = () => { unsaved++; kv('unsaved', unsaved).catch(() => {}); };
const backedUp = async () => { sound('done'); unsaved = 0; saved = Date.now(); await kv('unsaved', 0); await kv('saved', saved); if (view === 'today') drawToday(); };
const loadToday = async () => {
  const cut = addDays(today(), -30), okDay = k => /^\d{4}-\d\d-\d\d$/.test(k); plan = Object.fromEntries(Object.entries(await kv('plan') || {}).filter(([k, v]) => okDay(k) && k >= cut && v?.fit).map(([k, v]) => [k, { ...v, fit: tidyFit(v.fit) }]));
  trips = (await kv('trips') || []).filter(t => t && okDay(t.from) && addDays(t.from, t.days) >= addDays(today(), -14)); city = await kv('city') || null; sky = await kv('sky') || null; picks = await kv('picks') || null; if (picks) picks.list = picks.list.map(tidyFit); const w = await kv('warmth'); warmth = w?.day === today() ? w.k : '';
  unsaved = await kv('unsaved') || 0; saved = await kv('saved') || 0; snooze = await kv('snooze') || 0;
};
// Trips and plans as they come from a backup file, checked field by field.
const readPlans = async d => {
  const okDay = k => /^\d{4}-\d\d-\d\d$/.test(k); for (const [k, v] of Object.entries(d.plan || {})) if (okDay(k) && v?.fit) plan[k] = { fit: tidyFit(v.fit), ...(v.look ? { look: String(v.look) } : {}), ...(v.worn ? { worn: true } : {}) }; await savePlan();
  for (const t of Array.isArray(d.trips) ? d.trips : []) if (t && okDay(t.from)) { const n = { id: String(t.id), name: String(t.name || 'Trip'), from: t.from, days: lim(Math.round(+t.days) || 1, 1, 21), temp: SEASONS.some(s => s[0] === t.temp) ? t.temp : 'mild', fits: Object.fromEntries(Object.entries(t.fits || {}).filter(([k]) => okDay(k)).map(([k, f]) => [k, tidyFit(f)])), more: [], notes: [].concat(t.notes || []).map(String), done: { ...(t.done || {}) } }; trips = [...trips.filter(x => x.id !== n.id), n]; } await saveTrips();
};

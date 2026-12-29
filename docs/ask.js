// Ask AI: writes a question with a list of the clothes for an AI app the person already uses, and turns the pasted answer into outfits.
// The app itself sends nothing. The text holds names, colours and tags, never photos, brands, notes or the city.
const SPARK = '<svg viewBox="0 0 24 24"><path d="M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM19 3v4M17 5h4"/></svg>';
const IDEAS = ['Dinner date', 'Work meeting', 'Wedding guest', 'Weekend away', 'Something I haven’t tried'];
const askList = () => { const l = usable(false), own = l.filter(i => !i.sample); return own.length >= 4 ? own : l; };
const askText = (q, l) => {
  const w = skyOn(today()), tag = i => [cat(i.cat).one, i.seasons?.length && i.seasons.length < 3 ? `for ${i.seasons.join(' or ')} days` : '', (i.occ || []).join(' or '), i.wish ? 'on my wishlist, not owned yet' : ''].filter(Boolean).join(', ');
  return `Help me choose what to wear, using only the clothes in my closet listed below.\n\nWhat it's for: ${q || 'an ordinary day'}\n${w ? `Weather today: ${SKY(w.code)}, high of ${deg(w.hi)}${city?.f ? 'F' : 'C'}\n` : ''}\nMy closet:\n${l.map((i, n) => `#${n + 1} ${i.name}${i.name.toLowerCase().includes((i.color || '').toLowerCase()) ? '' : ` in ${i.color.toLowerCase()}`} (${tag(i)})`).join('\n')}\n\nSuggest up to 3 outfits and say in one sentence why each works. Each needs a dress, or a top and a bottom, and shoes if I have some. After each one, add a line with its numbers, exactly like this:\nOUTFIT: #1, #2, #3`;
};
// Reads the numbers from an answer. ids: what each number meant when the question was written.
const readAnswer = (text, ids) => {
  const nums = s => [...s.matchAll(/#\s?(\d{1,4})\b/g)].map(m => +m[1]), lines = text.replace(/[*_`]/g, '').split(/\n/); let sets = [];
  for (let i = 0; i < lines.length; i++) { const m = lines[i].match(/\boutfit\b(?:\s*\d+)?\s*[:\-–—]\s*(.*)$/i); if (!m) continue; const s = m[1] || lines[i + 1] || '', n = nums(s); if (n.length > 1) sets.push(n); else if (/^[\d\s,;&+]+$/.test(s.trim())) sets.push((s.match(/\d+/g) || []).map(Number)); }
  if (!sets.length) sets = lines.map(nums).filter(n => n.length > 1); if (!sets.length) { const n = nums(text); if (n.length) sets = [n]; }
  const seen = new Set(); return sets.map(s => fitOf([...new Set(s)].map(n => byId(ids[n - 1])).filter(Boolean))).filter(f => { const k = idsOf(f).sort().join(); if (!k || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
};
const fitOf = l => {
  const f = {}, of = c => l.filter(i => i.cat === c).map(i => i.id), [dress] = of('dress'), tops = of('top'), coats = of('jacket');
  if (dress) { f.dress = dress; if (tops[0]) f.layer = tops[0]; } else { if (tops[0]) f.top = tops[0]; if (tops[1]) f.layer = tops[1]; const b = of('bottom')[0]; if (b) f.bottom = b; }
  if (f.top && f.layer && KNIT.test(byId(f.top).name) && !KNIT.test(byId(f.layer).name)) [f.top, f.layer] = [f.layer, f.top];
  if (coats[0]) f.jacket = coats[0]; if (of('shoes')[0]) f.shoes = of('shoes')[0]; if (of('bag')[0]) f.bag = of('bag')[0]; f.extra = [...of('hat'), ...of('jewel'), ...of('extra')]; return tidyFit(f);
};
const openAsk = () => {
  const l = askList(), d = $('sheet'), body = $('shBody'); if (l.length < 2) return toast('Add some clothes first'); let fitsIn = [];
  $('shTitle').textContent = 'Ask AI'; body.innerHTML = `<p>Get outfit ideas from an AI app you already use, such as Claude or ChatGPT. It costs nothing extra here.</p>
    <label for="aiQ">What are you dressing for?</label><textarea id="aiQ" rows="2" maxlength="300" placeholder="Dinner date, a bit chilly"></textarea><div class="wrap" id="aiIdeas">${chips(IDEAS.map(i => [i, i]), () => false)}</div>
    <button class="main wide" id="aiSend">Send to an AI app</button><div class="acts"><button id="aiCopy">Copy the question</button></div>
    <div class="wrap links"><a class="btn" data-ai href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Copy and open Claude</a><a class="btn" data-ai href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Copy and open ChatGPT</a></div>
    <details><summary>See exactly what is sent</summary><pre id="aiText"></pre></details><p class="soft">It lists the names, colours and tags of ${l.length} pieces. No photos. Nothing leaves this app until you send it, and then the AI app’s own privacy rules apply.</p>
    <h3>Got an answer?</h3><label for="aiA">Copy the whole answer and paste it here</label><textarea id="aiA" rows="3"></textarea><button class="wide" id="aiShow">Show the outfits</button><div id="aiFits"></div>`;
  const text = () => askText($('aiQ').value.trim(), l), draw = () => { $('aiText').textContent = text(); }, note = () => kv('asked', l.map(i => i.id)); draw(); $('aiSend').hidden = !navigator.share;
  // Copying has to happen inside the tap itself, so it is never waited for first.
  const copy = () => { note(); const t = text(); return navigator.clipboard?.writeText ? navigator.clipboard.writeText(t) : Promise.reject(new Error('clipboard')); };
  const bad = () => { body.querySelector('details').open = true; toast('Copying was blocked. Select the text below and copy it.'); };
  $('aiQ').oninput = draw; $('aiIdeas').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { $('aiQ').value = k; draw(); } };
  $('aiCopy').onclick = () => copy().then(() => toast('Copied. Paste it into the AI app.'), bad); for (const a of body.querySelectorAll('[data-ai]')) a.onclick = () => { copy().then(() => toast('Copied. Paste it there.'), bad); };
  $('aiSend').onclick = guard(async () => { note(); try { await navigator.share({ text: text() }); } catch (e) { if (e.name !== 'AbortError') throw e; } });
  const showFits = guard(async () => { const a = $('aiA').value.trim(); if (!a) return toast('Paste the answer first'); const ids = await kv('asked') || l.map(i => i.id); fitsIn = readAnswer(a, ids);
    $('aiFits').innerHTML = fitsIn.length ? fitsIn.map((f, i) => `<div class="card aifit">${mini(f, true)}<p>${idsOf(f).map(byId).map(x => esc(x.name)).join(', ')}</p><button class="main wide" data-f="${i}">Use this outfit</button></div>`).join('') : '<p>No numbers from your closet were found in that. Make sure the lines that start with OUTFIT are included.</p>'; if (fitsIn.length) { sound('ready'); $('aiFits').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); } });
  $('aiShow').onclick = showFits; $('aiA').onpaste = () => setTimeout(showFits, 50);
  $('aiFits').onclick = guard(async e => { const f = fitsIn[e.target.closest('button')?.dataset.f]; if (!f) return; fit = tidyFit(f); await saveFit(); d.close(); show('outfit'); scrollTo(0, 0); });
  if (!d.open) d.showModal(); d.scrollTop = 0;
};

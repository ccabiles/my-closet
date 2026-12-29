// Receipt import: finds clothes in pasted order text or in screenshots read on this phone. Every piece gets a stand-in picture until it has a photo.
const WORDS = [
  ['T-shirt', 't-?\\s?shirts?|tees?|graphic tee'], ['Polo', 'polos?(?: shirts?)?'], ['Blouse', 'blouses?'], ['Tank top', 'tank(?: tops?)?|tank tops?|camis?|camisoles?|vest tops?|crop tops?|halter tops?|bralettes?|bodysuits?'], ['Hoodie', 'hoodies?|hooded sweatshirts?|zip-?ups?'], ['Sweater', 'sweaters?|jumpers?|pullovers?|knits?|sweatshirts?|turtlenecks?|roll ?necks?|crewnecks?'], ['Long-sleeve top', 'long[- ]sleeved? (?:tops?|tees?|t-?shirts?)|henleys?'], ['Shirt', 'shirts?|button[- ]downs?|button[- ]ups?|overshirts?'], ['*top', 'tops?|tunics?'],
  ['Denim jacket', '(?:denim|jean|trucker) jackets?'], ['Leather jacket', '(?:leather|biker) jackets?'], ['Puffer', 'puffers?(?: jackets?| coats?)?|down jackets?|puffer vests?|gilets?'], ['Blazer', 'blazers?|suit jackets?|sports? coats?'], ['Coat', '(?:over|trench |pea|rain)?coats?|parkas?|trench(?:es)?'], ['Cardigan', 'cardigans?|cardis?'], ['Jacket', 'jackets?|bombers?|windbreakers?|anoraks?|shackets?|fleeces?'],
  ['Evening dress', '(?:evening |ball)?gowns?|evening dress(?:es)?'], ['Dress', 'dress(?:es)?|sundress(?:es)?|jumpsuits?|playsuits?|rompers?'],
  ['Jeans', 'jeans'], ['Leggings', 'leggings?|joggers?|sweatpants|track ?pants|yoga pants'], ['Shorts', 'shorts'], ['Skirt', 'skirts?|skorts?'], ['Trousers', 'trousers?|pants|chinos?|slacks|culottes|cargos'],
  ['Sneakers', 'sneakers?|trainers?|(?:running|tennis|gym) shoes?'], ['Boots', '(?:ankle )?boots?|booties?'], ['Heels', 'heels?|pumps?|stilettos?'], ['Sandals', 'sandals?|slides?|flip[- ]?flops?|espadrilles?'], ['Shoes', 'shoes?|loafers?|flats|ballerinas?|oxfords|brogues?|mules?|moccasins?'],
  ['Backpack', 'backpacks?|rucksacks?'], ['Tote bag', 'totes?(?: bags?)?|shoppers?'], ['Handbag', '(?:hand|shoulder |crossbody |cross-body |belt |bucket )?bags?|purses?|clutch(?:es)?|crossbody'],
  ['Beanie', 'beanies?'], ['Cap', '(?:baseball )?caps?'], ['Hat', 'hats?|fedoras?|berets?'], ['Scarf', 'scar(?:f|ves)|shawls?|pashminas?'], ['Belt', 'belts?'], ['Sunglasses', 'sunglasses|sunnies'], ['Tie', '(?:neck|bow )?ties?'], ['Watch', 'watch(?:es)?'], ['Gloves', 'gloves?|mittens?'], ['Jewellery', 'necklaces?|bracelets?|earrings?|rings?|pendants?'],
].map(([k, r]) => [k, new RegExp(`(?<![\\w-])(?:${r})(?![\\w-])`, 'gi')]);
const NOTWORN = /\b(gift ?card|perfume|fragrance|candle|socks?|bras?|briefs?|boxers?|underwear|thongs?|lingerie|tights|pyjamas?|pajamas?|mugs?|shoe ?(?:care|polish|horn|laces?|bag)|dress(?:er|ing gown)|hangers?|phone case)\b/i;
const SHADES = { Black: 'black|jet|onyx|ebony', Grey: 'gr[ae]y|charcoal|silver|slate|graphite|heather', White: 'white|ivory|cream|ecru|off-white|snow|pearl', Beige: 'beige|sand|camel|nude|oat(?:meal)?|stone|taupe|khaki|natural|champagne|gold|buff', Brown: 'brown|chocolate|cognac|tan|mocha|espresso|chestnut|walnut|coffee', Red: 'red|burgundy|maroon|wine|crimson|scarlet|cherry|bordeaux', Pink: 'pink|rose|blush|fuchsia|magenta|coral|salmon', Orange: 'orange|rust|terracotta|apricot|peach', Yellow: 'yellow|mustard|lemon|butter', Green: 'green|olive|sage|emerald|forest|mint|teal|moss', Navy: 'navy|midnight|dark blue|dark indigo|dark wash', Blue: 'blue|indigo|cobalt|sky|turquoise|denim|aqua|(?:light|mid|medium) wash', Purple: 'purple|lilac|lavender|plum|violet|mauve|aubergine' };
// In a colour field the last word decides: khaki green is green.
const fieldShade = t => { let best = '', at = -1; for (const [k, r] of Object.entries(SHADES)) for (const m of t.matchAll(new RegExp(`\\b(?:${r})\\b`, 'gi'))) { const end = m.index + m[0].length; if (end > at || k === 'Navy' && end === at) { at = end; best = k; } } return best; };
const shadeOf = t => { let best = '', at = 1e9; for (const [k, r] of Object.entries(SHADES)) { const m = t.match(new RegExp(`\\b(?:${r})\\b`, 'i')); if (m && (m.index < at || k === 'Navy' && m.index <= at)) { at = m.index; best = k; } } return best; };
const CUR = '(?:[A-Z]{0,2}[£$€¥₱₹]|\\b(?:USD|GBP|EUR|PHP|AUD|CAD|Rs\\.?))', NUM = '\\d{1,3}(?:[ ,.]\\d{3})*(?:[.,]\\d{2})?|\\d+(?:[.,]\\d{2})?';
const MONEY = new RegExp(`([-−(]\\s?)?(?:${CUR}\\s?([-−])?(${NUM})|(\\d+[.,]\\d{2})(?:\\s?(?:€|£|\\$|USD|GBP|EUR|PHP))?(?![\\d%]))`, 'g');
const amount = s => { const t = s.replace(/\s/g, ''); return +(/[.,]\d{2}$/.test(t) ? t.slice(0, -3).replace(/[.,]/g, '') + '.' + t.slice(-2) : t.replace(/[.,]/g, '')); };
const prices = t => [...t.matchAll(MONEY)].filter(m => !m[1] && !m[2]).map(m => ({ text: m[0].trim(), n: amount(m[3] || m[4]) })).filter(p => p.n > 0);
// The word that says what a thing is comes last in English: a denim shirt dress is a dress.
const whatIs = t => { const s = t.split(/\s+(?:with|in|for|by|from)\s+|[|/•·]|\s[-–—]\s|,|\(/i)[0]; for (const part of [s, t]) { let best = null; for (const [k, r] of WORDS) for (const m of part.matchAll(r)) { const end = m.index + m[0].length; if (!best || end > best.end || end === best.end && m[0].length > best.len) best = { kind: k, end, len: m[0].length }; } if (best) return best.kind; } return ''; };
const FIELD = /^\W*(?:colou?r|size|sz|qty|quantity|material|fabric|style|sku|ref|item (?:no|number|#)|art(?:icle)?|product (?:code|id)|price|fit|composition|sold by|condition|status|delivery|estimated)\b/i;
const TALK = /\b(your|you|our|we|please|order|orders|delivery|shipping|shipped|returns?|refund|free|sale|off|shop|discover|new in|view|click|track|save|subtotal|total|discount|voucher|promo|points|unsubscribe|care|guide|policy|thank|thanks)\b/i;
const ENDS = /\b(you (?:may|might) also (?:like|love)|recommended for you|recommendations|complete the look|customers also|more to love|recently viewed|wear it with)\b/i;
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const dateIn = t => { const f = (y, m, d) => { const v = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return m > 0 && m < 13 && d > 0 && d < 32 && y > 1999 && v <= addDays(today(), 1) ? v : ''; }, mon = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?'; let m; if ((m = t.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/))) return f(+m[1], +m[2], +m[3]); if ((m = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${mon},?\\s+(20\\d\\d)\\b`, 'i')))) return f(+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]); if ((m = t.match(new RegExp(`\\b${mon}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)\\b`, 'i')))) return f(+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]); return ''; };
const shopIn = t => { const m = t.match(/(?:[Tt]hank(?:s| you) for (?:shopping (?:with|at)|your (?:order|purchase) (?:from|at|with)|ordering from)|[Oo]rder (?:from|with)|[Ss]old by:?|[Ww]elcome to)\s+([A-Z][\w&'’.+-]*(?: [A-Z&][\w&'’.+-]*){0,3})/) || t.match(/\bfrom:\s*"?([^"<\n@]{2,30}?)"?\s*</i) || t.match(/\b[Yy]our ([A-Z][\w&'’.+-]*(?: [A-Z&][\w&'’.+-]*){0,2}) (?:order|receipt|purchase)\b/); return m ? m[1].replace(/[.!,]+$/, '').trim() : ''; };
const SIZE = /\b(?:size|sz)\b\s*[:\-]?\s*((?:(?:UK|US|EU|IT|FR)\s?\d{1,2}(?:\.5)?)|(?:W\s?\d{2}\s?[x/ ]?\s?L\s?\d{2})|(?:\d{2}\s?[x/]\s?\d{2})|\d{1,2}(?:\.5)?|(?:\d?X{0,3}[SL]|M)|one size|(?:extra )?(?:small|medium|large))\b/i, LONE = /(?:^|[,/|·]\s*)((?:UK|US|EU|IT|FR)\s?\d{1,2}(?:\.5)?|\d?X{0,3}[SL]|M)\s*(?=$|[,/|·])|[/|]\s*(\d{1,2}(?:\.5)?)\s*$/;
const cleanName = t => t.replace(MONEY, ' ').replace(/^\W*(?:image of|product image|item:?|\d+\s?[x×])\s*/i, '').replace(/\b(?:qty|quantity)\b.*$/i, '').replace(/\b\d+\s?[x×]\s*$|\s[x×]\s?\d+\b/gi, '').replace(/[,\-–—|\s]+(?:size|sz)\b.*$/i, '').replace(/^[^\p{L}\d]+|[\s,\-–—|:•*]+$/gu, '').replace(/\s{2,}/g, ' ').trim();
const readReceipt = raw => {
  const text = raw.replace(/\r/g, '').replace(/[\u200b-\u200f\u2060\ufeff\u034f]/g, '').replace(/\u00a0/g, ' ').replace(/\t/g, ' '), cut = text.search(ENDS), lines = (cut > 0 ? text.slice(0, cut) : text).split('\n').map(l => l.trim()).filter(Boolean), shop = shopIn(text), bought = dateIn(text), heads = [];
  lines.forEach((l, i) => { if (l.length > 110 || FIELD.test(l) || NOTWORN.test(l) || /https?:|@/.test(l)) return; const name = cleanName(l), kind = whatIs(name); if (!kind || name.length < 3) return; const paid = prices(l).length > 0; if (!paid && (TALK.test(l) || /[.!?]$/.test(l) || name.split(' ').length > 11)) return; if (TALK.test(name) && /\b(total|shipping|delivery|discount|refund|order|voucher)\b/i.test(name)) return; heads.push({ i, name, kind }); });
  const out = []; heads.forEach((h, n) => {
    const stop = Math.min(heads[n + 1]?.i ?? lines.length, h.i + 9), block = []; for (let i = h.i; i < stop; i++) { if (i > h.i && (/^\W*(sub-?total|total|order (?:total|summary)|shipping|delivery|payment|tax|vat)\b/i.test(lines[i]) || NOTWORN.test(lines[i]) && !FIELD.test(lines[i]))) break; block.push(lines[i]); }
    const all = block.join('\n'), p = prices(all), size = all.match(SIZE)?.[1] || block.slice(1).map(l => { const m = l.match(LONE); return m?.[1] || m?.[2]; }).find(Boolean) || '', qty = /\b(?:qty|quantity)\b|\b\d\s?[x×]\s|\s[x×]\s?\d\b/i.test(all); if (!p.length && !size && !qty) return; if (/\b(refunded|returned|cancelled|canceled|out of stock)\b/i.test(all)) return;
    const own = all.match(/\bcolou?rs?\b\s*[:\-]?\s*([^\n,|]+)/i)?.[1] || '', c = fieldShade(own) || shadeOf(h.name) || shadeOf(block.slice(1).filter(l => !/material|fabric|composition/i.test(l)).join(' ')), low = p.sort((a, b) => a.n - b.n)[0];
    const k = h.kind[0] === '*' ? '' : h.kind, tidy = h.name === h.name.toUpperCase() ? h.name[0] + h.name.slice(1).toLowerCase() : h.name; out.push({ name: (tidy[0].toUpperCase() + tidy.slice(1)).replace(/,\s*([\w-]+(?: [\w-]+)?)$/, (m, w) => shadeOf(w) ? '' : m).slice(0, 50), kind: k, cat: k ? kindInfo(k)[1] : h.kind.slice(1), color: c, size: size.trim().slice(0, 12), price: low?.text.slice(0, 16) || '', shop, bought });
  });
  return out;
};

// Stand-ins: the closest sample drawing, recoloured. Kinds without a drawing get a paper tag with their name.
const DRAWN = { 'T-shirt': 'tee', Shirt: 'oxford', Blouse: 'oxford', Polo: 'polo', Sweater: 'sweater', Hoodie: 'hoodie', 'Long-sleeve top': 'sweater', 'Tank top': 'cami', Cardigan: 'bomber', Jacket: 'bomber', 'Denim jacket': 'denimjacket', 'Leather jacket': 'bomber', Coat: 'trench', Puffer: 'puffer', Blazer: 'blazer', Dress: 'slip', 'Evening dress': 'slip', Jeans: 'darkjeans', Trousers: 'trousers', Leggings: 'darkjeans', Shorts: 'shorts', Skirt: 'skirt', Sneakers: 'sneakers', Boots: 'boots', Heels: 'heels', Sandals: 'loafers', Shoes: 'loafers', Handbag: 'tote', 'Tote bag': 'tote', Backpack: 'backpack', Hat: 'hat', Cap: 'cap', Beanie: 'cap', Sunglasses: 'sunnies', Tie: 'tie', Watch: 'watch', Jewellery: 'necklace', Necklace: 'necklace', Earrings: 'hoops', Bracelet: 'bangle', Ring: 'ring' }, PLAIN = { top: 'tee', jacket: 'bomber', dress: 'slip', bottom: 'trousers', shoes: 'loafers', bag: 'tote' };
const standIn = async (kind, c, color) => {
  const k = kind ? DRAWN[kind] : PLAIN[c], hex = parseInt((COLS.find(x => x[0] === color) || COLS[1])[1].slice(1), 16), to = [hex >> 16, hex >> 8 & 255, hex & 255], o = document.createElement('canvas'), x = o.getContext('2d', { willReadFrequently: true });
  if (!k) { o.width = 260; o.height = 340; x.fillStyle = '#fbf6ea'; x.strokeStyle = '#8b7a5e'; x.lineWidth = 5; x.beginPath(); x.roundRect(8, 60, 244, 272, 26); x.fill(); x.stroke(); x.beginPath(); x.arc(130, 98, 13, 0, 7); x.stroke(); x.beginPath(); x.moveTo(130, 86); x.quadraticCurveTo(118, 30, 150, 6); x.stroke(); x.fillStyle = `rgb(${to})`; x.beginPath(); x.arc(130, 180, 40, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#2b2430'; x.textAlign = 'center'; x.font = '700 34px Figtree, sans-serif'; x.fillText(kind || cat(c).one, 130, 280, 220); return o; }
  const i = new Image(); i.src = `img/${k}.webp`; await i.decode(); o.width = i.naturalWidth; o.height = i.naturalHeight; x.drawImage(i, 0, 0); const im = x.getImageData(0, 0, o.width, o.height), d = im.data; let s = 0, n = 0;
  const lum = j => .3 * d[j] + .59 * d[j + 1] + .11 * d[j + 2]; for (let j = 0; j < d.length; j += 16) if (d[j + 3] > 200) { s += lum(j); n++; } const mean = Math.max(20, s / (n || 1));
  for (let j = 0; j < d.length; j += 4) if (d[j + 3]) { const q = Math.min(1.7, .35 + .65 * lum(j) / mean); for (let c = 0; c < 3; c++) d[j + c] = Math.min(255, to[c] * q + (q > 1.05 ? (q - 1.05) * 60 : 0)); } x.putImageData(im, 0, 0); return o;
};
const restand = async d => { d.cut = d.photo = await Cutout.blob(await standIn(d.kind, d.cat, d.color)); };

/* ---------- reading screenshots on this phone ---------- */
const READER = ['tesseract.min.js', 'worker.min.js', 'core.js', 'eng.traineddata'].map(f => 'ai/read/' + f);
let reader = null;
const getReader = async say => {
  say('Getting the reader ready. This happens once.'); const at = f => new URL(f, document.baseURI).href;
  try { const c = await caches.open('closet-ai-1'); for (const f of READER) if (!await c.match(f)) await c.add(f); } catch (e) { console.warn('reader copy', e); }
  if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = READER[0]; s.onload = ok; s.onerror = () => no(new Error('reader')); document.head.append(s); });
  return Tesseract.createWorker('eng', 1, { workerPath: at(READER[1]), corePath: at(READER[2]), langPath: at('ai/read'), gzip: false, cacheMethod: 'none', workerBlobURL: false, errorHandler: e => console.warn('reader', e) });
};
const readShot = async (file, say) => {
  const c = await Cutout.load(file, 6000), k = Math.min(1, 1400 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); const x = o.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height);
  const im = x.getImageData(0, 0, o.width, o.height), d = im.data; let s = 0; for (let i = 0; i < d.length; i += 400) s += d[i]; if (s / (d.length / 400) < 110) { for (let i = 0; i < d.length; i++) if (i % 4 < 3) d[i] = 255 - d[i]; x.putImageData(im, 0, 0); } // dark mode
  reader ||= await getReader(say); return (await reader.recognize(o)).data.text;
};
const openReceipt = () => {
  const d = $('sheet'), body = $('shBody'); let busy = false; $('shTitle').textContent = 'Import a receipt';
  body.innerHTML = `<p>Open an order email or the order page in a shop’s app. Copy its text or take screenshots, then bring them here.</p>
    <label for="rText">Paste the order text</label><textarea id="rText" rows="5" placeholder="Linen shirt, white, size M, £29.99"></textarea><button class="main wide" id="rGo">Find the clothes</button>
    <label class="btn wide" for="rShots">Choose screenshots<input id="rShots" type="file" accept="image/*" multiple></label><p id="rMsg" role="status"></p>
    <p class="soft">It’s read on this phone and isn’t sent anywhere. The app keeps only the clothes you add, with their size, price, shop and date. It works best with receipts in English.</p>`;
  const say = t => { if ($('rMsg')) $('rMsg').textContent = t; };
  const use = async text => {
    const found = readReceipt(text), key = i => [i.name.toLowerCase(), i.size || '', i.bought || '', i.shop || ''].join('|'), have = new Set([...items, ...drafts].filter(i => i.name).map(key)), fresh = found.filter(i => !have.has(key(i)));
    if (!found.length) { $('rText').value ||= text.trim(); return say('No clothes found in that. You can fix the text above so each piece has its own line, such as "Linen shirt, white, size M, £29.99".'); }
    if (!fresh.length) return say('Those are already in your closet.');
    for (const i of fresh) { const n = { id: uid(), from: uid(), ...i, sure: !!i.color, color: i.color || 'Grey', seasons: seasonsOf(i.kind), stand: true }; await restand(n); drafts.push(n); } await keepDrafts(); d.close(); if (!$('editor').open) openEditor(); else showBatch(); sound('ready');
    if (found.length > fresh.length) toast(`${found.length - fresh.length} already in your closet`);
  };
  const run = f => guard(async () => { if (busy) return; busy = true; $('rGo').disabled = true; try { await f(); } finally { busy = false; if ($('rGo')) $('rGo').disabled = false; } });
  $('rGo').onclick = run(async () => { const t = $('rText').value; if (!t.trim()) return toast('Paste the order text first'); await use(t); });
  $('rShots').onchange = e => { const l = pictures(e.target.files); e.target.value = ''; if (l.length) run(async () => { let t = ''; try { for (const [i, f] of l.entries()) { say(`Reading ${l.length > 1 ? `screenshot ${i + 1} of ${l.length}` : 'the screenshot'}…`); t += await readShot(f, say) + '\n'; } } catch (e) { console.warn('reader', e); reader = null; return say('The screenshot could not be read. Check the connection and try again, or paste the text instead.'); } if (!$('rMsg')) return; say(''); await use(t); })(); };
  d.addEventListener('close', () => { reader?.terminate(); reader = null; }, { once: true }); if (!d.open) d.showModal(); d.scrollTop = 0;
};
for (const id of ['rcPick', 'rcMore']) $(id).onclick = openReceipt;
// What a piece cost each time it was worn, from its price.
const perWear = it => { const p = prices(String(it.price || ''))[0] || (/^\d+$/.test(it.price || '') ? { n: +it.price, text: it.price } : null), n = it.worn?.length; if (!p || !n || n < 2) return ''; const sign = p.text.match(/[^\d.,\s]+/)?.[0] || '', v = p.n / n; return `${sign}${v.toFixed(v < 100 ? 2 : 0)} a wear`; };
$('dFront').onchange = guard(async e => { const f = e.target.files[0], it = byId(cur); e.target.value = ''; if (!f) return; $('detail').close(); openEditor(it); await loadPhoto(f); E.newFront = true; });

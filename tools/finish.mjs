// Writes sample proportions into app.js, draws the icons, and lists every file in the offline cache.
import fs from 'fs'; import crypto from 'crypto'; import { createRequire } from 'module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), app = new URL('../docs/', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), p = await b.newPage(), R = {}, data = f => 'data:image/webp;base64,' + fs.readFileSync(app + f).toString('base64');
for (const f of fs.readdirSync(app + 'img')) if (!f.includes('-back')) R[f.replace('.webp', '')] = +(await p.evaluate(async s => { const i = new Image(); i.src = s; await i.decode(); return i.naturalWidth / i.naturalHeight; }, data('img/' + f))).toFixed(3);
fs.writeFileSync(app + 'app.js', fs.readFileSync(app + 'app.js', 'utf8').replace(/\/\*ratios\*\/.*?\/\*end\*\//, `/*ratios*/${JSON.stringify(R)}/*end*/`));
for (const s of [180, 192, 512]) { await p.setViewportSize({ width: s, height: s });
  await p.setContent(`<body style="margin:0;background:#a9cdf0;height:100vh;overflow:hidden"><svg viewBox="0 0 100 100" style="position:absolute;inset:0"><path d="M0 19H100M0 23H100" stroke="#430d20" stroke-width="1.6"/><path d="M50 36V31C50 28 55 28 55 23A5 5 0 0 0 45 22" fill="none" stroke="#430d20" stroke-width="2.6" stroke-linecap="round"/><path d="M50 33C46 38 32 41 27 48H73C68 41 54 38 50 33Z" fill="#430d20"/></svg><img src="${data('img/wrap.webp')}" style="position:absolute;top:37%;height:51%;left:50%;transform:translateX(-50%)">`); await p.waitForTimeout(150); await p.screenshot({ path: `${app}icons/icon-${s}.png` }); }
await b.close();
const files = ['index.html', 'style.css', 'cutout.js', 'app.js', 'wear.js', 'today.js', 'style.js', 'start.js', 'manifest.webmanifest', ...['fonts', 'icons', 'img'].flatMap(d => fs.readdirSync(app + d).filter(f => !f.endsWith('.txt')).map(f => `${d}/${f}`))], h = crypto.createHash('sha1'); files.forEach(f => h.update(fs.readFileSync(app + f)));
fs.writeFileSync(app + 'sw.js', `const V = 'closet-${h.digest('hex').slice(0, 10)}', FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('closet-') && !x.startsWith('closet-ai') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || caches.match(e.request)).then(r => r || fetch(e.request))); });
`);

// Turns an outfit into a picture and hands it to the phone's own share menu. Nothing is uploaded by the app.
const SIZES = { post: ['Post', 1080, 1350], story: ['Story', 1080, 1920] };
let shareAs = { size: 'post', figure: true, face: true, name: true };
const mixHex = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('');
const picture = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = u; });
const outfitPicture = async (f, name) => {
  await document.fonts?.load('800 60px Figtree').catch(() => {});
  const [, W, H] = SIZES[shareAs.size], c = document.createElement('canvas'), x = c.getContext('2d'), wall = (WALLS.find(w => w[0] === look0.wall) || WALLS[0])[2], { who, feet, list } = layout(f), title = shareAs.name && name; c.width = W; c.height = H;
  x.fillStyle = wall; x.fillRect(0, 0, W, H); let g = x.createRadialGradient(W * .25, 0, 0, W * .25, 0, H * .8); g.addColorStop(0, '#ffffffb3'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, W, H); g = x.createLinearGradient(0, H * .6, 0, H); g.addColorStop(0, '#1d192200'); g.addColorStop(1, '#1d192224'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const pad = shareAs.size === 'story' ? 230 : 60, room = H - pad * 2 - (title ? 110 : 0), k = Math.min(room / BH, W * .97 / BW), ox = (W - BW * k) / 2, oy = pad + (room - BH * k) / 2;
  x.save(); x.translate(ox + CX * k, oy + 173.5 * k); x.scale(1, .13); g = x.createRadialGradient(0, 0, 0, 0, 0, 40 * k); g.addColorStop(0, '#1d192259'); g.addColorStop(1, '#1d192200'); x.fillStyle = g; x.fillRect(-W, -40 * k, W * 2, 80 * k); x.restore();
  if (shape.on && shareAs.figure) { const p = figurePaths(who, feet), me = shareAs.face && headFor(who), skin = me && skinOf(who); x.save(); x.translate(ox, oy); x.scale(k, k); x.fillStyle = skin || mixHex(wall, '#ece7eb', .38); x.fill(new Path2D((me ? '' : p.head) + p.left + p.right)); x.fillStyle = '#1d192212'; x.fill(new Path2D((me ? '' : p.face) + p.right)); x.restore(); if (me) x.drawImage(await picture(src(me, 'img')), ox + HX * k, oy, HS * k, HS * k); }
  const draws = [];
  for (const p of list) {
    const box = [ox + p.x * k, oy + p.y * k, p.w * k, p.h * k], [bx, by, bw, bh] = box, l = document.createElement('canvas'), y = l.getContext('2d'); l.width = Math.max(1, Math.ceil(bw)); l.height = Math.max(1, Math.ceil(bh)); y.imageSmoothingQuality = 'high';
    if (p.pair) for (const s of p.pair) { const i = await picture(s.u), a = (s.x - p.x) * k, w = s.w * k; y.save(); if (s.flip) { y.translate(a * 2 + w, 0); y.scale(-1, 1); } y.drawImage(i, a, 0, w, bh); y.restore(); }
    else {
      const i = await picture(src(p.it)), iw = i.naturalWidth, ih = i.naturalHeight, strip = (a, b, to, w) => y.drawImage(i, a * iw, 0, (b - a) * iw, ih, to * bw, 0, w * bw, bh);
      if (p.open) {
        strip(.28, .5, .28, .22 * .42); strip(.5, .72, .72 - .22 * .42, .22 * .42); strip(0, .283, 0, .283); strip(.717, 1, .717, .283);
        const b = document.createElement('canvas'), z = b.getContext('2d'); b.width = l.width; b.height = l.height; z.drawImage(i, .24 * iw, 0, .52 * iw, ih, .24 * bw, 0, .52 * bw, bh); z.globalCompositeOperation = 'source-atop'; z.fillStyle = '#00000094'; z.fillRect(0, 0, b.width, b.height); draws.push([8, b, bx, by]);
      } else y.drawImage(i, 0, 0, bw, bh);
    }
    const over = overs(p, list); if (over.length && (await Promise.all([p, ...over].map(q => outlineOf(shownPic(q))))).every(Boolean)) { const m = underMask(p, over); if (m) { y.globalCompositeOperation = 'destination-in'; y.drawImage(m, 0, 0, bw, bh); } }
    draws.push([p.z, l, bx, by]);
  }
  x.shadowColor = '#1d192247'; x.shadowBlur = 14; x.shadowOffsetY = 8; for (const [, l, a, b] of draws.sort((a, b) => a[0] - b[0])) x.drawImage(l, a, b); x.shadowColor = 'transparent';
  if (title) { let s = 60; x.fillStyle = '#1d1922'; x.textAlign = 'center'; do x.font = `800 ${s}px Figtree, sans-serif`; while (x.measureText(title).width > W * .86 && (s -= 4) > 26); x.fillText(title, W / 2, H - pad - 14, W * .9); }
  return c;
};
const shareFit = (f, name = '') => {
  const d = $('sheet'); let file = null, turn = 0; f = tidyFit(f); $('shTitle').textContent = 'Share outfit';
  $('shBody').innerHTML = `<div id="shot"></div><div class="wrap" id="shOpts"></div><label for="shName">Title on the picture (optional)</label><input id="shName" maxlength="40" autocomplete="off" value="${esc(name)}"><button class="main wide" id="shGo" disabled>Share</button><button class="wide" id="shSave" disabled>Save the picture</button><p class="lead" id="shNote">The picture shows only what you see here. It goes nowhere until you choose where to send it.</p>`;
  const draw = guard(async () => {
    const me = ++turn; file = null; $('shGo').disabled = $('shSave').disabled = true; $('shOpts').innerHTML = chips(Object.entries(SIZES).map(([id, v]) => [id, v[0]]), k => shareAs.size === k) + (shape.on ? chips([['figure', 'Show the figure']], () => shareAs.figure) : '') + (shape.on && shareAs.figure && headFor(whoIn(f)) ? chips([['face', 'Show my face']], () => shareAs.face) : '');
    const c = await outfitPicture(f, $('shName').value.trim()), b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92)); if (me !== turn || !$('shot')) return;
    file = new File([b], `${($('shName').value.trim() || 'outfit').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'outfit'}.jpg`, { type: 'image/jpeg' }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'The picture to share'); $('shot').replaceChildren(c); const can = !!navigator.canShare?.({ files: [file] }); $('shGo').hidden = !can; $('shGo').disabled = $('shSave').disabled = false; $('shSave').hidden = can;
  });
  $('shBody').onclick = guard(async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { if (b.dataset.k === 'figure' || b.dataset.k === 'face') shareAs[b.dataset.k] = !shareAs[b.dataset.k]; else shareAs.size = b.dataset.k; return draw(); }
    if (!file) return; if (b.id === 'shGo') { try { await navigator.share({ files: [file] }); sound('done'); } catch (x) { if (x.name !== 'AbortError') throw x; } }
    if (b.id === 'shSave') { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); toast('Picture saved'); }
  });
  $('shName').onchange = draw; d.onclose = () => { turn++; }; if (!d.open) d.showModal(); d.scrollTop = 0; draw();
};

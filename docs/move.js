// Brings the dressed figure to life: it shifts its weight, looks around and lets its arms swing, and the clothes follow by fabric.
// The outfit is drawn as flat layers on fine grids. One set of rules bends the body and everything on it alike, so clothes stay on.
// Fabric: 0 is stiff, 1 is as light as a silk scarf.
const FABRIC = [[/silk|satin|chiffon|sheer|slip|flowy|floaty|pleat/i, .95], [/leather|suede|puffer|\bdown\b|raincoat|waxed/i, .14], [/denim|jeans?\b|canvas|cargo/i, .14], [/tweed|suit|blazer|tuxedo/i, .24], [/coat|trench|parka/i, .36], [/linen|blouse|kimono/i, .66], [/fleece|hoodie|sweat/i, .3], [/cardigan|knit|sweater|jumper|wool|cashmere/i, .42], [/legging|tights|skinny|swim/i, .05], [/chino|corduroy/i, .24], [/wide|palazzo|flare|culotte/i, .52]];
const PLAINLY = { jacket: .3, layer: .42, top: .48, dress: .74, bottom: .3 };
const softOf = (it, slot = it.cat) => {
  if (slot === 'extra' || ['extra', 'hat', 'jewel'].includes(it.cat)) return { neck: isScarf(it) ? 1 : .5, tie: .7, ears: .8 }[kindOf(it)] || 0; if (slot === 'shoes' || slot === 'bag') return 0;
  const t = `${it.name} ${it.note || ''}`, f = FABRIC.find(([r]) => r.test(t)); if (f) return f[1]; if (slot === 'bottom') return /skirt|mini|midi|maxi|sarong/i.test(t) ? .72 : /shorts/i.test(t) ? .28 : .3; return PLAINLY[slot] ?? .4;
};
// How far down each piece is held by the body before it hangs free, from 0 at the top to 1 at the hem.
const HELD = { top: .4, layer: .38, jacket: .3, dress: .36, bottom: .3 };
const ZERO = { hip: 0, sh: 0, tilt: 0, ht: 0, head: 0, turn: 0, look: 0, al: 0, ar: 0, kl: 0, kr: 0, fl: 0, fr: 0 };
// hip, sh: sideways shift in cm. tilt, ht: slope of shoulders and hips. head, look: tilt and turn. al, ar: arms outwards. k: knees, f: feet.
const POSES = [
  { hip: 3.4, sh: -1, tilt: 2.6, ht: -3, head: -3, turn: 5, look: 4, al: 3.4, ar: -.6, kl: 2.2, fl: 2.6 },
  { hip: -.6, sh: .6, tilt: -.6, head: 2, turn: -13, look: -10, al: .6, ar: 2.8, fr: 1.6 },
  { hip: -3.4, sh: 1, tilt: -2.6, ht: 3, head: 3.5, turn: -5, look: 3, al: -.6, ar: 3.4, kr: 2.2, fr: 2.6 },
  { hip: 0, sh: 0, tilt: .5, head: -2, turn: 0, look: 0, al: 3.6, ar: 3.6, fl: 2.6, fr: 2.6 },
  { hip: 1, sh: -.8, tilt: 1, head: -4, turn: 14, look: 12, al: 2.8, ar: .6, kl: 1.4 },
];
const ease = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, RAD = Math.PI / 180;
// How far from the middle of the body the arm begins, at height y.
const cutAt = (a, y) => { const v = lim(y - 40, 0, a.cut.length - 1.001), i = v | 0; return a.cut[i] + (a.cut[i + 1] - a.cut[i]) * (v - i); };
// Where a spot of the standing body goes in pose q. arms says where the arms hang.
const bend = (x, y, q, arms, o, armed = 1, part = '') => {
  const nk = arms.nk || 0, d0 = x - CX, s = d0 < 0 ? -1 : 1, a = s < 0 ? arms.l : arms.r; let ax = 99;
  if (armed && y > 30) { const t = y < a.E[1] ? (y - a.S[1]) / (a.E[1] - a.S[1]) : 1 + (y - a.E[1]) / Math.max(1, a.W[1] - a.E[1]); ax = s * ((t < 1 ? a.S[0] + (a.E[0] - a.S[0]) * t : a.E[0] + (a.W[0] - a.E[0]) * Math.min(t, 1.35) - (a.E[0] - a.E[0])) - CX); }
  let w = ax < 90 ? ease(-2.2, 2.2, s * d0 - cutAt(a, y)) : 0; if (part === 'torso') w = 0; else if (part === 'limb') w = ax < 90 ? 1 : 0; else if (part && a.gap) w += ((part === 'sleeve') - w) * ease(a.gap - 2, a.gap + 5, y);
  const arm = ax < 90 ? w * ease(31, 40, y) * ease(a.H[1] + 15, a.H[1] + 6, y) * armed : 0, Y = y + (34 - y) * arm * (y > 34 ? 1 : 0);
  if (arm > 0) { const r = (s < 0 ? q.al : -q.ar) * RAD * arm, c = Math.cos(r), n = Math.sin(r), px = x - a.S[0], py = y - a.S[1]; x = a.S[0] + px * c - py * n; y = a.S[1] + px * n + py * c; }
  const d = x - CX, up = ease(62, 36, Y), low = ease(56, 82, Y), u = lim((Y - 90) / 80, 0, 1), side = ease(-3, 3, d0), leg = Math.sin(Math.PI * Math.min(1, u * 1.02));
  let sx = q.sh * up + q.hip * low * (1 - ease(0, 1, u)) + (u > 0 ? side * (q.fr * u + q.kr * leg) - (1 - side) * (q.fl * u + q.kl * leg) : 0);
  let sy = d * Math.tan(q.tilt * RAD) * up + d * Math.tan(q.ht * RAD) * low * ease(118, 86, Y) - Math.abs(q.hip) * .16 * ease(150, 80, Y) - (q.breath || 0) * ease(70, 40, Y) * (arm ? 1 : .8);
  const hd = ease(30 + nk, 23 + nk, y), t = (q.turn + q.look * hd) * RAD, R = 8 * hd + (1 - hd) * (15 * ease(170, 95, Y) + 4), z = R * Math.max(0, 1 - (d / (R + 4)) ** 2);
  x = CX + d * Math.cos(t) + z * Math.sin(t) * .85; if (hd) { const r = q.head * RAD * hd, px = x - CX, py = y - 27 - nk; x = CX + px * Math.cos(r) - py * Math.sin(r); y = 27 + nk + px * Math.sin(r) + py * Math.cos(r); }
  o[0] = x + sx; o[1] = y + sy; return o;
};

/* ---------- drawing ---------- */
const PADX = 16, PADT = 9, PADB = 7; // room around the board, in cm, for swinging pieces
const VERT = 'attribute vec2 p;attribute vec2 t;attribute float l;uniform vec4 m;varying vec2 u;varying float s;void main(){u=t;s=l;gl_Position=vec4(p.x*m.x+m.z,p.y*m.y+m.w,0.,1.);}', FRAG = 'precision mediump float;varying vec2 u;varying float s;uniform sampler2D i;void main(){vec4 c=texture2D(i,u);gl_FragColor=vec4(clamp(c.rgb*(1.+min(s,0.))+c.a*max(s,0.),0.,c.a),c.a);}';
let film = null; // the one canvas everything moves on: { cv, gl, ... }, or false where the phone can't
const openFilm = () => {
  if (film !== null) return film; const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!gl) return film = false; cv.className = 'film'; cv.setAttribute('aria-hidden', 'true');
  const sh = (k, t) => { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); return s; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return film = false;
  gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); ['p', 't', 'l'].forEach((n, i) => { const a = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, i < 2 ? 2 : 1, gl.FLOAT, false, 20, i * 8); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stopMove(); film = false; }); return film = { cv, gl, m: gl.getUniformLocation(pr, 'm'), ib: new Map() };
};
const grid = (gl, nx, ny) => { const k = nx + 'x' + ny; if (!film.ib.has(k)) { const l = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; l.push(a, b, a + 1, a + 1, b, b + 1); } const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(l), gl.STATIC_DRAW); film.ib.set(k, { e, n: l.length }); } return film.ib.get(k); };
// Everything on one side of the figure as layers, from back to front.
const layersOf = async (seen, back, k, front) => {
  const { who, feet, arms, list } = seen, out = [], full = (z, c, kind, part) => out.push({ z, c, x: 0, y: 0, w: BW, h: BH, kind, part, soft: 0, pad: 0 });
  if (shape.on) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), p = figurePaths(who, feet), me = headFor(who), f1 = front.querySelector('.f1'), f2 = front.querySelector('.f2'); c.width = Math.round(BW * k); c.height = Math.round(BH * k); x.scale(c.width / BW, c.height / BH); x.fillStyle = '#d9d5dc'; x.fillStyle = getComputedStyle(f1).fill; const skin = x.fillStyle, dark = getComputedStyle(f2).fill; paintFigure(x, p, null, !!me, dark); full(0, c, 'body', 'torso');
    // The arms are a layer of their own, so that the hips stay put when an arm swings past them.
    if (arms && !arms.hide) { const a = document.createElement('canvas'), y = a.getContext('2d'), r = new Path2D(armPath(arms.r)); a.width = c.width; a.height = c.height; y.scale(c.width / BW, c.height / BH); y.fillStyle = skin; y.fill(new Path2D(armPath(arms.l))); y.fill(r); y.fillStyle = dark; y.fill(r); full(.2, a, 'body', 'limb'); }
    if (me) { const i = await picture(back ? await nape(who) : src(me, 'img')), h = document.createElement('canvas'), hb = headBox(who), n = Math.round(hb.w * k); h.width = h.height = n; h.getContext('2d').drawImage(i, 0, 0, n, n); out.push({ z: back ? 48 : .5, c: h, x: back ? BW - hb.x - hb.w : hb.x, y: 0, w: hb.w, h: hb.w, kind: 'body', soft: 0, pad: 0 }); }
  }
  // A sleeve with a gap beside it becomes a layer of its own, so the body of the coat stays still when the arm moves.
  const armpit = (c, p, keep) => { const x = c.getContext('2d'); x.save(); x.scale(k, k); x.translate(-p.x, -p.y); x.beginPath(); for (const [a, s] of [[arms.l, -1], [arms.r, 1]]) { if (!a.gap) continue; const top = a.gap - (keep ? 3 : 0); x.moveTo(CX + s * 90, top); for (let y = top; y < 190; y++) x.lineTo(CX + s * cutAt(a, y), y); x.lineTo(CX + s * 90, 190); x.closePath(); } x.globalCompositeOperation = keep ? 'destination-in' : 'destination-out'; x.fill(); x.restore(); return c; };
  const parts = []; for (const p of list) for (const { z, c } of await paint(p, list, k)) {
    if (!['jacket', 'layer', 'top'].includes(p.slot) || !(arms.l.gap || arms.r.gap)) { parts.push({ p, z, c }); continue; }
    const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; t.getContext('2d').drawImage(c, 0, 0); parts.push({ p, z, c: armpit(c, p), part: 'body' }, { p, z: z + .1, c: armpit(t, p, true), part: 'sleeve' });
  }
  for (const { p, z, c, part } of parts) {
    // A soft shadow is drawn into each layer, so it falls on whatever is beneath.
    const pad = 4, t = document.createElement('canvas'), x = t.getContext('2d'); t.width = c.width + 2 * pad * k; t.height = c.height + 2 * pad * k; if (part !== 'sleeve') x.shadowColor = '#1d192247'; x.shadowBlur = 1.3 * k; x.shadowOffsetY = .8 * k; x.drawImage(c, pad * k, pad * k);
    const kind = p.slot === 'extra' ? p.aside ? 'aside' : kindOf(p.it) : p.slot; out.push({ z, c: t, x: p.x - pad, y: p.y - pad, w: t.width / k, h: t.height / k, kind, part, soft: softOf(p.it, p.slot), pad, rot: (p.rot || 0) * RAD, open: p.open, box: p, held: kind === 'neck' ? .12 : kind === 'tie' ? .1 : kind === 'bottom' && softOf(p.it, 'bottom') > .5 ? .16 : HELD[kind] ?? .3 });
  }
  return out.sort((a, b) => a.z - b.z);
};
const ready = (gl, l, i) => {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, l.c); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  const small = Math.max(l.w, l.h) < 24, nx = small ? 4 : lim(Math.round(l.w / (['jacket', 'layer', 'top'].includes(l.kind) ? 1.3 : 2.6)), 8, 64), ny = small ? 4 : lim(Math.round(l.h / 3.4), 8, 52); l.c = null; return Object.assign(l, { t, nx, ny, v: new Float32Array((nx + 1) * (ny + 1) * 5), q: 0, qv: 0, e: 0, seed: i * 1.9 });
};
const O = [0, 0], O2 = [0, 0];
const shapeLayer = (l, M, q, now, amp) => {
  const { nx, ny, v } = l, b = l.box, arms = l.arms, t = now / 1000, dangle = l.kind === 'bag' || l.kind === 'ears' || l.kind === 'shoes' && b.pair, armed = l.kind !== 'bottom' && l.kind !== 'neck' && l.kind !== 'tie', wave = (l.soft * (.1 + l.e)) * amp, cr = Math.cos(l.rot || 0), sr = Math.sin(l.rot || 0), mx = l.x + l.w / 2, my = l.y + l.h / 2; let n = 0;
  const holds = dangle && (l.kind === 'bag' ? [[b.x + b.w / 2, b.y + 1.5]] : b.pair.map(s => [s.x + s.w / 2, l.kind === 'shoes' ? b.y + b.h : b.y])).map(h => { bend(h[0], h[1], q, arms, O, l.kind === 'bag'); return [...h, O[0], O[1]]; }), sw = l.kind === 'shoes' ? 0 : l.q * (l.kind === 'bag' ? .035 : .16), cs = Math.cos(sw), ss = Math.sin(sw);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, w = j / ny; let x = l.x + l.w * u, y = l.y + l.h * w, light = 0; if (l.rot) { const a = x - mx, c = y - my; x = mx + a * cr - c * sr; y = my + a * sr + c * cr; }
    if (l.kind === 'aside') { O[0] = x; O[1] = y; }
    else if (holds) { const h = holds.length > 1 && x > CX ? holds[1] : holds[0], a = x - h[0], c = y - h[1]; O[0] = h[2] + a * cs - c * ss; O[1] = h[3] + a * ss + c * cs; }
    else {
      bend(x, y, q, arms, O, l.kind === 'dress' ? b.sleeved ? ease(94, 78, y) : 0 : armed, l.part);
      if (l.soft && b) {
        const f = lim(((y - b.y) / b.h - l.held) / (1 - l.held), 0, 1.1) ** 1.5, s = x - CX;
        if (f > 0) { const p = s * .3 + l.seed, a = Math.sin(p - t * 2.6 + y * .05) * .65 + Math.sin(s * .55 + t * 1.9 + l.seed * 2) * .35, a2 = Math.sin(y * .13 - t * 3.1 + l.seed);
          O[0] += l.q * f + a2 * wave * f * .9 + (l.open ? Math.sign(s) * ease(2, 9, Math.abs(s)) * ease(24, 14, Math.abs(s)) * l.e * l.soft * 1.6 * f : 0); O[1] += a * wave * f * (l.kind === 'neck' ? .5 : 1.5) - Math.abs(l.q) * f * .1; light = lim(a * wave * f * .13 + a2 * wave * f * .05, -.2, .16); }
      }
    }
    v[n++] = O[0]; v[n++] = O[1]; v[n++] = u; v[n++] = w; v[n++] = light;
  }
};
/* ---------- moving ---------- */
let act = null, actNo = 0, stirred = performance.now(); // act: the figure that is moving now
const moves = () => look0.move ?? !calm;
const stopMove = () => { actNo++; if (!act) return; cancelAnimationFrame(act.raf); act.stage.classList.remove('live'); const gl = film?.gl; if (gl) for (const l of [...act.front, ...(act.back || [])]) gl.deleteTexture(l.t); film?.cv?.remove(); act = null; };
const startMove = async stage => {
  stopMove(); const me = ++actNo, F = openFilm(); if (!F) return; const el = stage.querySelector('.board:not(.behind)'), f = tidyFit(JSON.parse(stage.querySelector('.turnbtn').dataset.fit)), px = el.clientHeight / BH, k = px * Math.min(2, devicePixelRatio || 1), seen = layout(f), rear = behind(f);
  const [front, back] = [await layersOf(seen, false, k, el), await layersOf(rear, true, k, el)]; if (me !== actNo || !el.isConnected || stage.querySelector('.sel') || film !== F) return;
  const { cv, gl } = F, W = BW + 2 * PADX, H = BH + PADT + PADB; cv.width = Math.round(W * k); cv.height = Math.round(H * k); cv.style.cssText = `width:${W * px}px;height:${H * px}px;top:${el.offsetTop - PADT * px}px`; gl.viewport(0, 0, cv.width, cv.height); gl.uniform4f(F.m, 2 / W, -2 / H, 2 * PADX / W - 1, 1 - 2 * PADT / H);
  front.forEach((l, i) => { l.arms = seen.arms; ready(gl, l, i); }); back.forEach((l, i) => { l.arms = rear.arms; ready(gl, l, i); });
  act = { stage, el, front, back, q: { ...ZERO }, v: { ...ZERO }, to: ZERO, at: 0, next: performance.now() + 500, n: Math.random() * POSES.length | 0, amp: 0, last: 0, sx: 0, sv: 0, h: el.clientHeight, raf: 0 };
  frame(act, performance.now()); stage.prepend(cv); stage.classList.add('live'); act.raf = requestAnimationFrame(moveTick);
};
const mirrored = q => ({ ...q, hip: -q.hip, sh: -q.sh, tilt: -q.tilt, ht: -q.ht, head: -q.head, turn: -q.turn, look: -q.look, al: q.ar, ar: q.al, kl: q.kr, kr: q.kl, fl: q.fr, fr: q.fl });
const frame = (A, now) => {
  const dt = A.last ? Math.min(.05, (now - A.last) / 1000) : 0, n = Math.max(1, Math.round(dt / .008)), h = dt / n; A.last = now; const s = spins.get(A.stage), sp = s && s.front === A.el ? s : null, rear = !!sp && Math.cos(sp.a * RAD) < 0;
  const idle = now - stirred > 60000, on = !idle; A.amp += ((on ? 1 : 0) - A.amp) * Math.min(1, dt * (on ? 1.6 : 1.2));
  if (now > A.next) { A.n = (A.n + 1 + (Math.random() < .3 ? 1 : 0)) % POSES.length; A.to = { ...ZERO, ...POSES[A.n] }; A.next = now + 3000 + Math.random() * 1800; }
  // Each part of the body eases to the next pose, and settles.
  for (let i = 0; i < n; i++) for (const k in ZERO) { const w = k === 'head' || k === 'look' ? 4.2 : k[0] === 'a' ? 3.6 : 3.1; A.v[k] += (w * w * (A.to[k] - A.q[k]) - 2 * .74 * w * A.v[k]) * h; A.q[k] += A.v[k] * h; }
  const t = now / 1000, q = {}; for (const k in ZERO) q[k] = A.q[k] * A.amp; q.breath = (.35 + .35 * Math.sin(t * 1.7)) * A.amp; q.sh += Math.sin(t * .9) * .35 * A.amp; q.al += Math.sin(t * 1.15) * .8 * A.amp; q.ar += Math.sin(t * 1.15 + 1.1) * .8 * A.amp; q.head += Math.sin(t * .7) * .5 * A.amp;
  const Q = rear ? mirrored(q) : q, turned = sp ? sp.a : 0, spun = dt ? lim((turned - (A.sa ?? turned)) / dt, -500, 500) : 0; A.sa = turned;
  const { gl } = film; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0);
  for (const l of rear ? A.back : A.front) {
    // Cloth is a weight on a spring, pulled along by the part of the body it hangs from. Heavier fabric follows closely, light fabric trails and overshoots.
    if (l.soft || l.kind === 'bag') { const b = l.box, bag = l.kind === 'bag'; bend(b.x + b.w / 2, b.y + (bag ? 1 : b.h * .8), Q, l.arms, O2, bag); const at = O2[0]; if (dt) { const vel = (at - (l.at ?? at)) / dt, soft = bag ? .55 : l.soft, w = bag ? 4.6 : 9 - soft * 4.6, z = bag ? .16 : .3 - soft * .12, push = vel * (1 + 5 * soft) + spun * .055 * soft; for (let i = 0; i < n; i++) { l.qv += (-w * w * l.q - 2 * z * w * l.qv - (push - (l.push ?? push)) / dt * .42) * h; l.q += l.qv * h; } l.push = push; const m = 1 + 8 * soft; if (Math.abs(l.q) > m) { l.q = Math.sign(l.q) * m; l.qv *= .3; } const e = Math.min(1.5, Math.abs(l.qv) * .12); l.e += (e - l.e) * Math.min(1, dt * (e > l.e ? 7 : 1.5)); } l.at = at; }
    shapeLayer(l, 0, Q, now, A.amp); const g = grid(gl, l.nx, l.ny); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.e); gl.bindTexture(gl.TEXTURE_2D, l.t); gl.bufferData(gl.ARRAY_BUFFER, l.v, gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
  }
  if (sp) film.cv.style.transform = `translateX(-50%) ${A.el.style.transform}`; else film.cv.style.transform = '';
  A.quiet = idle && A.amp < .01;
};
const moveTick = now => {
  const A = act; if (!A) return; if (!A.el.isConnected || !moves() || document.hidden || A.el.clientHeight !== A.h || A.stage.querySelector('.sel')) return stopMove();
  if (now - A.last > 12) frame(A, now); if (A.quiet && !spins.get(A.stage)?.raf) { A.raf = 0; return; } A.raf = requestAnimationFrame(moveTick);
};
for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, () => { stirred = performance.now(); if (act && !act.raf) { act.last = 0; act.raf = requestAnimationFrame(moveTick); } }, { capture: true, passive: true });
// Looks for the figure in view a few times a second. Only one moves at a time, and it waits for pieces that are still landing.
const findStage = () => {
  if (document.hidden || !moves() || film === false) return; const open = [...document.querySelectorAll('dialog[open]')].pop(), mid = innerWidth / 2; let best = null, near = 1e9;
  for (const b of (open || document).querySelectorAll('.stage > .turnbtn')) { const st = b.parentNode; if (!open && st.closest('dialog')) continue; const r = st.getBoundingClientRect(); if (!r.height) continue; const y = r.y + r.height / 2, x = r.x + r.width / 2; if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) continue; const d = Math.abs(x - mid) * 2 + Math.abs(y - innerHeight * .45); if (d < near) { near = d; best = st; } }
  if (act && act.stage === best && act.el.isConnected) return; if (act) stopMove(); if (!best) { waitFor = null; return; } const el = best.querySelector('.board:not(.behind)');
  if (best.querySelector('.sel') || el.dataset.wait || best.getAnimations({ subtree: true }).length || waitFor === el) return; waitFor = el; startMove(best).catch(e => { console.warn('move', e); film = false; }).then(() => { waitFor = null; });
};
let waitFor = null; setInterval(findStage, 260);

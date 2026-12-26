// Draws the sample clothes as SVG, renders them in Chrome, and saves trimmed WebP cutouts to docs/img.
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const out = new URL('../docs/img/', import.meta.url).pathname;

const seg = s => s.length === 2 ? `L${s}` : `C${s}`;
const path = p => `M${p[0]}` + p.slice(1).map(seg).join('') + 'Z';
const flipX = p => p.map(s => s.map((v, i) => i % 2 ? v : 400 - v));
// A right-hand outline from top centre to bottom centre, closed by its own mirror image.
const sym = p => {
  const m = flipX(p), pts = [];
  for (let i = m.length - 1; i > 0; i--) {
    const end = m[i - 1].slice(-2), s = m[i];
    pts.push(s.length === 2 ? end : [s[2], s[3], s[0], s[1], ...end]);
  }
  return path([...p, ...pts]);
};
const P = (d, fill, f = 'cloth', extra = '') => `<g filter="url(#${f})"><path d="${d}" fill="${fill}" ${extra}/></g>`;
const both = (p, fill, f, x) => P(path(p), fill, f, x) + P(path(flipX(p)), fill, f, x);
const line = (d, c = '#0005', w = 1.6, dash = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
const line2 = (d, c, w, dash) => line(d, c, w, dash) + `<g transform="translate(400)scale(-1,1)">${line(d, c, w, dash)}</g>`;
const btn = (x, y, c = '#3a2a20', r = 5) => `<circle cx="${x}" cy="${y + 1.5}" r="${r}" fill="#0004"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - 1.2}" cy="${y - 1.4}" r="${r * .45}" fill="#fff5"/>`;

const longSleeve = (e = 0) => [[280, 60], [312, 74, 334, 170, 356 + e, 336], [342 + e, 346, 326 + e, 346, 314 + e, 340], [304, 262, 288, 200, 270, 150]];
const shortSleeve = [[280, 60], [312, 74, 332, 118, 350, 164], [336, 178, 318, 186, 300, 188], [290, 170, 280, 150, 268, 140]];
const body = (neck, w, len, flare = 0) => [[200, neck], [222, neck, 236, 66, 240, 46], [256, 50, 272, 54, 286, 62], [280, 100, 276, 130, 278, 160], [w, 220, w + flare, 290, w + flare, len - 6], [250, len + 6, 226, len + 6, 200, len + 4]];
const inside = (c, d = 108) => `<path d="M158 47Q200 62 242 47Q238 ${d - 4} 200 ${d}Q162 ${d - 4} 158 47Z" fill="${c}"/><path d="M158 47Q200 62 242 47Q238 ${d - 4} 200 ${d}Q162 ${d - 4} 158 47Z" fill="#0005"/>`;

const top = ({ c, neck = 84, sleeve = 'short', len = 330, w = 282, flare = 0, trim, extra = '', filter = 'cloth', back }) => {
  const s = sleeve === 'short' ? shortSleeve : sleeve === 'long' ? longSleeve() : null;
  return (back ? '' : inside(typeof trim === 'string' ? trim : c.startsWith('url') ? '#ddd' : c, neck + 14)) + (s ? both(s, c, filter) : '') + P(sym(body(back ? 60 : neck, w, len, flare)), c, filter)
    + (back ? '' : extra);
};
const knit = (n, rib) => line(`M242 47C238 ${n - 14} 222 ${n} 200 ${n}C178 ${n} 162 ${n - 14} 158 47`, rib, 9) + line(`M242 47C238 ${n - 14} 222 ${n} 200 ${n}C178 ${n} 162 ${n - 14} 158 47`, '#0003', 1);
const coat = ({ c, len, flare, lapel, filter = 'cloth', extra = '', back, open = 150, backExtra = '' }) => {
  if (back) return both(longSleeve(6), c, filter) + P(sym(body(56, 288, len, flare)), c, filter) + line(`M200 ${len - 130}V${len}`, '#0004') + backExtra;
  const L = lapel || c;
  return inside(c, open + 16) + both(longSleeve(6), c, filter) + P(sym(body(open, 288, len, flare)), c, filter)
    + line(`M200 ${open}V${len + 2}`, '#0006', 2)
    + both([[238, 44], [252, 46, 262, 52, 268, 58], [262, 84, 256, 100, 250, 108], [262, 116], [240, 140, 218, 158, 200, open + 12], [204, 120, 226, 90, 238, 44]], L, 'thin') + extra;
};
const legs = (wOut, len, wide) => { const o = wOut, h = 60;
  return [[199, h], [226, h, 246, h, 262, h], [278, 110, o - 6, 190, o, len], [o - 20, len + 8, o - wide + 20, len + 8, o - wide, len], [220, 300, 206, 220, 199, 176]]; };
const pants = ({ c, len, o, wide, extra = '', filter = 'cloth', belt }) => both(legs(o, len, wide), c, filter)
  + P(path([[136, 42], [180, 50, 220, 50, 264, 42], [265, 66], [220, 74, 180, 74, 135, 66]]), belt || c, 'thin') + extra;

const floral = (id, bg, a, b, l, s = 1) => `<pattern id="${id}" width="62" height="66" patternUnits="userSpaceOnUse" patternTransform="rotate(14)scale(${s})"><rect width="62" height="66" fill="${bg}"/>${[[15, 16, a, 0], [46, 47, b, 30], [46, 13, a, 60], [14, 50, b, 10]].map(([x, y, f, r], i) => `<g transform="translate(${x} ${y})rotate(${r})scale(${i > 1 ? .62 : 1})"><path d="M8 8Q20 8 20 18Q9 20 8 8Z" fill="${l}"/><path d="M-6 8Q-18 10 -17 19Q-6 19 -6 8Z" fill="${l}"/>${[0, 72, 144, 216, 288].map(q => `<ellipse cy="-7" rx="5.4" ry="7.4" transform="rotate(${q})" fill="${f}"/>`).join('')}<circle r="3.6" fill="#ffd873"/></g>`).join('')}</pattern>`;
const defs = `<defs>
${[['cloth', 16, 13, '.016 .0045', 34, 3], ['thin', 5, 5, '.02 .01', 8, 2], ['puff', 9, 9, '.03 .03', 14, 2]].map(([id, bl, ss, f, k, o]) => `<filter id="${id}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="${bl}" result="b"/><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="${o}" seed="4" result="n"/>
<feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.25 0 0 0 -.12" result="na"/>
<feComposite in="b" in2="na" operator="arithmetic" k1="0" k2=".6" k3="${id === "puff" ? .12 : .38}" k4="0" result="h"/>
<feDiffuseLighting in="h" surfaceScale="${k}" diffuseConstant="1.12" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
<feColorMatrix in="l" values=".78 0 0 0 .25 0 .78 0 0 .235 0 0 .74 0 .27 0 0 0 0 1" result="l2"/>
<feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" result="g"/><feColorMatrix in="g" values=".22 0 0 0 .86 .22 0 0 0 .86 .22 0 0 0 .86 0 0 0 0 1" result="g2"/>
<feBlend in="SourceGraphic" in2="l2" mode="multiply" result="m"/><feBlend in="m" in2="g2" mode="multiply" result="m2"/><feComposite in="m2" in2="SourceAlpha" operator="in" result="z"/>
<feDropShadow in="z" dx="0" dy="1.5" stdDeviation="2" flood-opacity=".28"/></filter>`).join('')}
<filter id="gloss" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="8" result="b"/>
<feDiffuseLighting in="b" surfaceScale="16" diffuseConstant="1.15" lighting-color="#fff" result="l"><feDistantLight azimuth="250" elevation="55"/></feDiffuseLighting>
<feColorMatrix in="l" values=".8 0 0 0 .2 0 .8 0 0 .2 0 0 .8 0 .22 0 0 0 0 1" result="l2"/><feBlend in="SourceGraphic" in2="l2" mode="multiply" result="m"/>
<feSpecularLighting in="b" surfaceScale="9" specularConstant=".75" specularExponent="26" lighting-color="#fff" result="s"><feDistantLight azimuth="250" elevation="52"/></feSpecularLighting>
<feComposite in="m" in2="s" operator="arithmetic" k2="1" k3=".7" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in"/></filter>
<pattern id="stripe" width="40" height="26" patternUnits="userSpaceOnUse"><rect width="40" height="26" fill="#f7f4ec"/><rect width="40" height="9" y="8" fill="#23345f"/></pattern>
<pattern id="plaid" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#b4302f"/><rect width="16" height="44" fill="#1f2c4a" opacity=".55"/><rect width="44" height="16" fill="#1f2c4a" opacity=".55"/><path d="M30 0V44M0 30H44" stroke="#f3d9a0" stroke-width="2"/></pattern>
<pattern id="rib" width="9" height="12" patternUnits="userSpaceOnUse"><rect width="9" height="12" fill="#cf3344"/><path d="M1 0L4.5 6L8 0M1 6L4.5 12L8 6" stroke="#8e1626" stroke-width="1.3" fill="none" opacity=".6"/></pattern>
<pattern id="straw" width="10" height="6" patternUnits="userSpaceOnUse"><rect width="10" height="6" fill="#e6c88c"/><path d="M0 3H5M5 0H10M5 6H10" stroke="#b98f4c" stroke-width="1.6"/></pattern>
<pattern id="dots" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#2b5f4c"/><circle cx="8" cy="8" r="3.4" fill="#f4ead6"/><circle cx="23" cy="23" r="3.4" fill="#f4ead6"/></pattern>
${floral('fl1', '#fdf3ee', '#e8788a', '#f0a35c', '#6f9a6a')}${floral('fl2', '#28406f', '#f3b6c3', '#fff1df', '#7fae98', 1.15)}
</defs>`;

const dress = ({ c, len = 470, flare = 40, strap, waist = 190, w = 254, extra = '', back, sleeve, neck = 92 }) => {
  const b = strap
    ? [[200, back ? 96 : 104], [222, 100, 236, 88, 246, 80], [256, 100, 262, 118, 268, 132], [w + 4, 160, w, 176, w, waist], [w + 24, 270, w + flare, 380, w + flare + 14, len - 8], [270, len + 8, 230, len + 8, 200, len + 5]]
    : [[200, back ? 60 : neck], [222, back ? 60 : neck, 236, 66, 240, 46], [256, 50, 272, 54, 286, 62], [276, 100, 272, 124, 270, 148], [w, 170, w, 180, w, waist], [w + 24, 270, w + flare, 380, w + flare + 14, len - 8], [270, len + 8, 230, len + 8, 200, len + 5]];
  return (strap ? line2('M246 84C244 70 240 56 238 44', c, 5) : back ? '' : inside(c.startsWith('url') ? '#24503f' : c, neck + 60)) + (sleeve ? both(sleeve, c) : '') + P(sym(b), c) + (back ? '' : extra) + line(`M${400 - w} ${waist}Q200 ${waist + 12} ${w} ${waist}`, '#0004', 2);
};
const shoePair = (one, dx = 118, dy = 40) => `<g transform="translate(${dx} 0)">${one}</g><g transform="translate(0 ${dy})">${one}</g>`;

const G = {
  trench: b => coat({ c: '#cfa671', len: 460, flare: 24, back: b, open: 160,
    extra: P(path([[106, 236], [160, 250, 240, 250, 294, 236], [297, 258], [240, 274, 160, 274, 103, 258]]), '#bd9159', 'thin') + `<rect x="184" y="240" width="34" height="32" rx="4" fill="none" stroke="#4a3018" stroke-width="5"/>` + [[172, 196], [172, 306], [172, 356], [228, 196], [228, 306], [228, 356]].map(q => btn(...q, '#5a3a1e', 6)).join('') + line2('M244 300L272 340', '#6b4720', 3),
    backExtra: P(path([[106, 236], [160, 250, 240, 250, 294, 236], [297, 258], [240, 274, 160, 274, 103, 258]]), '#bd9159', 'thin') + line('M122 110Q200 160 278 110', '#6b472099', 2) }),
  denimjacket: b => coat({ c: '#5d86b8', len: 316, flare: -6, back: b, open: 92, lapel: '#6d97c8',
    extra: line2('M212 150H276M222 150L216 300M262 150L266 300', '#e0b070', 1.6, '5 3') + P(path([[118, 292], [160, 302, 240, 302, 282, 292], [282, 318], [240, 328, 160, 328, 118, 318]]), '#5278a8', 'thin') + [128, 168, 208, 248, 288].map(y => btn(207, y, '#c98f4a', 5)).join('') + both([[222, 150], [264, 150], [264, 164], [243, 178], [222, 164]], '#547cad', 'thin'),
    backExtra: line('M124 130Q200 146 276 130M160 138L170 300M240 138L230 300', '#e0b070', 1.6, '5 3') }),
  blazer: b => coat({ c: '#33333b', len: 356, flare: 4, back: b, open: 206, lapel: '#3f3f49', extra: btn(207, 236, '#111', 7) + btn(207, 276, '#111', 7) + both([[232, 284], [276, 280], [277, 294], [233, 298]], '#3f3f49', 'thin') }),
  puffer: b => { const c = '#f08fae', rows = [62, 116, 170, 224, 278]; return (b ? '' : inside(c)) + both([[280, 60], [326, 74, 352, 140, 352, 150], [330, 176, 300, 172, 272, 150]], c, 'puff') + both([[352, 150], [366, 200, 368, 240, 366, 250], [346, 264, 326, 262, 312, 254], [308, 210, 296, 180, 290, 160]], c, 'puff') + both([[366, 250], [374, 290, 374, 316, 368, 330], [350, 340, 334, 340, 322, 332], [320, 300, 318, 280, 312, 254]], c, 'puff')
    + rows.map((y, i) => P(sym([[200, y - 4], [230, y - 4, i ? 270 : 250, y - 4, i ? 286 : 262, y - 6], [300, y + 10, 300, y + 44, 286, y + 54], [250, y + 60, 220, y + 60, 200, y + 58]]), c, 'puff')).join('') + P(sym([[200, b ? 34 : 62], [226, b ? 34 : 60, 238, 40, 246, 30], [262, 40, 266, 66, 258, 84], [240, 92, 220, 94, 200, 94]]), '#f3a0bb', 'puff') + (b ? '' : line('M200 66V336', '#fff', 5) + line('M200 66V336', '#9b3f5c', 1.6, '3 3')); },
  tee: b => top({ c: '#f8f6f1', back: b, neck: 86, extra: knit(86, '#efece4') }),
  breton: b => top({ c: 'url(#stripe)', back: b, sleeve: 'long', neck: 76, len: 326, extra: knit(76, '#f2eee4') }),
  sweater: b => top({ c: 'url(#rib)', back: b, sleeve: 'long', w: 288, len: 318, neck: 78, trim: '#b52638', extra: knit(78, '#b52638') }) + P(path([[113, 304], [160, 314, 240, 314, 287, 304], [284, 332], [240, 340, 160, 340, 116, 332]]), '#b52638', 'thin'),
  blouse: b => top({ c: 'url(#fl1)', back: b, sleeve: 'long', len: 336, flare: 8, neck: 126, extra: line('M200 128V338', '#0004', 1.6) + both([[240, 44], [258, 62, 256, 84, 236, 98], [222, 92, 212, 104, 201, 126], [204, 96, 224, 76, 240, 44]], '#fff7f1', 'thin') + [160, 200, 240, 280].map(y => btn(205, y, '#f7e4cf', 4)).join('') }),
  cami: b => line2('M242 98C242 76 238 58 236 44', '#26262c', 5) + P(sym([[200, b ? 104 : 124], [222, 116, 236, 104, 244, 94], [256, 112, 264, 126, 272, 138], [266, 200, 270, 260, 276, 312], [250, 324, 226, 324, 200, 322]]), '#2b2b32', 'cloth'),
  jeans: b => pants({ c: '#4a72a6', len: 478, o: 292, wide: 74, extra: b ? both([[214, 104], [254, 100], [258, 142], [238, 154], [218, 146]], '#446a9c', 'thin') + line('M136 78Q200 104 264 78', '#e0b070', 1.6, '5 3') : line2('M262 74C250 104 232 108 216 74', '#e0b070', 1.6, '5 3') + line('M200 74V150Q214 142 216 74', '#e0b070', 1.6, '5 3') + btn(200, 59, '#c98f4a', 6) + line2('M274 170L286 470', '#2c4a7566', 2) }),
  trousers: b => pants({ c: '#2f3037', len: 482, o: 306, wide: 98, extra: b ? '' : line2('M238 78L258 476', '#0007', 2) + btn(200, 59, '#111', 5) }),
  skirt: b => P(sym([[200, 62], [226, 62, 240, 60, 252, 56], [282, 160, 306, 260, 326, 372], [280, 392, 240, 394, 200, 394]]), '#2f56c6') + [0, 1, 2, 3].map(i => line2(`M${208 + i * 13} 74L${218 + i * 32} ${392 - i * 5}`, '#0d215f77', 3) + line2(`M${212 + i * 13} 74L${224 + i * 32} ${391 - i * 5}`, '#ffffff30', 2)).join('') + P(path([[146, 42], [180, 48, 220, 48, 254, 42], [255, 66], [220, 73, 180, 73, 145, 66]]), '#2a4db3', 'thin'),
  mini: b => P(sym([[200, 62], [226, 62, 244, 60, 258, 56], [274, 120, 286, 180, 296, 236], [260, 250, 230, 252, 200, 252]]), 'url(#plaid)') + P(path([[140, 42], [180, 48, 220, 48, 260, 42], [261, 64], [220, 71, 180, 71, 139, 64]]), 'url(#plaid)', 'thin') + (b ? '' : line('M236 72L250 246', '#0006', 2) + btn(246, 90, '#e8c27a', 5) + btn(249, 116, '#e8c27a', 5)),
  sundress: b => dress({ c: 'url(#fl2)', back: b, strap: 1, flare: 62, extra: line('M154 88Q176 108 200 104Q224 108 246 88', '#fff6', 2) }),
  slip: b => dress({ c: '#c9a3b4', back: b, strap: 1, flare: 16, w: 258, len: 480 }),
  wrap: b => dress({ c: 'url(#dots)', back: b, neck: 150, flare: 50, len: 440, sleeve: shortSleeve, extra: line('M240 46C234 100 206 150 158 188', '#0006', 2) + line('M214 200C236 280 236 360 222 444', '#0005', 2) + P(path([[166, 184], [186, 178, 204, 186, 204, 198], [188, 206, 168, 206, 160, 200]]), '#2b5f4c', 'thin') + P(path([[166, 196], [178, 220, 172, 250, 160, 270], [150, 266], [156, 240, 152, 214, 156, 198]]), '#2b5f4c', 'thin') }),
  sneakers: () => shoePair(P('M20 300C22 262 40 250 62 252C92 274 112 252 126 250C150 276 190 292 222 298C242 304 244 324 240 334H22C18 322 19 312 20 300Z', '#f7f5f0', 'thin') + `<path d="M20 326H242Q246 350 228 351H34Q18 350 20 326Z" fill="#fff"/><path d="M20 327H242M22 340H242" stroke="#bbb6aa" stroke-width="2"/><path d="M24 290Q26 262 46 256L56 292Z" fill="#e0263c"/>` + line('M122 262L142 250M136 272L156 260M150 281L170 269', '#cfcabd', 5) + line('M80 330Q92 290 122 262', '#cfcabd', 2)),
  heels: () => shoePair(P('M30 232C48 222 72 228 84 250C104 284 134 300 160 296C196 290 236 304 240 330C240 342 226 346 204 346C164 346 128 340 104 324C90 314 80 306 72 304L68 350H38C40 310 26 270 30 232Z', '#d8203a', 'gloss') + `<path d="M74 240C98 288 132 306 164 298" stroke="#7d0b1d" stroke-width="3" fill="none"/><path d="M100 268Q118 236 144 236Q158 244 156 298" stroke="#c01a32" stroke-width="10" fill="none"/>` + btn(146, 242, '#e8c27a', 5)),
  boots: () => shoePair(P('M34 168C70 178 104 176 128 168C130 220 134 262 150 280C186 296 222 300 232 320V336H34C40 280 42 220 34 168Z', '#2c2629', 'gloss') + `<path d="M34 334H234V346H96L92 340H78V352H34Z" fill="#15110f"/><path d="M84 178C82 214 86 250 98 276C112 256 116 214 112 176Z" fill="#0006"/>`, 112),
  loafers: () => shoePair(P('M22 284C40 268 60 274 82 286C104 270 130 264 150 276C190 282 240 288 242 318C242 334 230 337 210 337H24C18 316 18 300 22 284Z', '#a8622f', 'gloss') + `<path d="M22 332H240Q240 346 226 346H92V350H26Q22 342 22 332Z" fill="#3b2012"/><path d="M128 268Q122 296 138 324L160 322Q148 298 154 276Z" fill="#8a4a1e"/><path d="M128 290h22" stroke="#e8c27a" stroke-width="5" stroke-linecap="round"/><path d="M36 284Q70 300 108 282" stroke="#4b250f" stroke-width="3" fill="none"/>`),
  tote: () => `<path d="M140 190C142 60 258 60 260 190" fill="none" stroke="#7a451f" stroke-width="11"/><path d="M140 190C142 64 258 64 260 190" fill="none" stroke="#c98a52" stroke-width="4"/>` + P('M84 176H316L336 400Q336 414 320 414H80Q64 414 64 400Z', '#c07f47', 'thin') + line('M86 190H314M78 398H322', '#f0cfa0', 2, '6 4') + `<path d="M126 176h26v50q-13 12-26 0zM248 176h26v50q-13 12-26 0z" fill="#8f5527"/>` + btn(139, 214, '#e8c27a', 5) + btn(261, 214, '#e8c27a', 5),
  minibag: () => `<path d="M100 226C110 70 290 70 300 226" fill="none" stroke="#e8c27a" stroke-width="7" stroke-dasharray="11 5"/>` + P('M84 214Q200 196 316 214Q334 300 316 366Q200 384 84 366Q66 300 84 214Z', '#f2c230', 'gloss') + P('M82 212Q200 194 318 212Q322 270 292 296Q200 324 108 296Q78 270 82 212Z', '#f7cd45', 'gloss') + `<rect x="180" y="290" width="40" height="26" rx="8" fill="#fff0c4" stroke="#a87e1c" stroke-width="3"/>`,
  hat: () => P('M20 300C60 250 340 250 380 300C340 356 60 356 20 300Z', 'url(#straw)', 'thin') + P('M112 292C112 200 140 172 200 172C260 172 288 200 288 292C250 314 150 314 112 292Z', 'url(#straw)', 'cloth') + P('M111 262C150 286 250 286 289 262L290 294C250 318 150 318 110 294Z', '#7a1230', 'thin'),
  sunnies: () => `<g fill="none" stroke="#7a1230" stroke-width="13" stroke-linejoin="round"><path d="M52 226Q36 206 20 214M348 226Q364 206 380 214"/><path d="M184 246Q200 232 216 246"/></g>` + ['M50 222Q120 202 186 234Q188 312 122 318Q56 314 50 222Z', 'M350 222Q280 202 214 234Q212 312 278 318Q344 314 350 222Z'].map(d => `<path d="${d}" fill="#4a2533" stroke="#96203f" stroke-width="13"/>`).join('') + `<path d="M76 236L128 230L84 282ZM240 246L286 230L250 288Z" fill="#fff4"/>`,
};
const hasBack = ['trench', 'denimjacket', 'blazer', 'puffer', 'tee', 'breton', 'sweater', 'blouse', 'cami', 'jeans', 'trousers', 'skirt', 'mini', 'sundress', 'slip', 'wrap'];

const br = await chromium.launch({ channel: undefined, executablePath: '/usr/bin/google-chrome' }), pg = await br.newPage();
const only = process.argv[2]?.split(',');
for (const k of Object.keys(G)) for (const b of hasBack.includes(k) ? [false, true] : [false]) {
  if (only && !only.includes(k)) continue;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1040" viewBox="0 0 400 520">${defs}${G[k](b)}</svg>`;
  const url = await pg.evaluate(async s => {
    const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(s); await i.decode();
    const c = document.createElement('canvas'); c.width = 800; c.height = 1040; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, 800, 1040).data; let l = 800, r = 0, t = 1040, b = 0;
    for (let y = 0; y < 1040; y++) for (let q = 0; q < 800; q++) if (d[(y * 800 + q) * 4 + 3] > 40) { l = Math.min(l, q); r = Math.max(r, q); t = Math.min(t, y); b = Math.max(b, y); }
    const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1; o.getContext('2d').drawImage(c, -l, -t); return o.toDataURL('image/webp', .82);
  }, svg);
  fs.writeFileSync(`${out}${k}${b ? '-back' : ''}.webp`, Buffer.from(url.split(',')[1], 'base64'));
}
await br.close();

/* scene.js (V2 isométrico): escritório em pixel art de alta densidade */
(() => {
'use strict';
const O = window.OFFICE = {};
/* O time vem de time.js (window.OFFICE_TEAM), gerado pelo instalador. Sem ele, entra um time de exemplo. */
const TEAM = window.OFFICE_TEAM || { empresa: 'Sua Empresa', diretor: 'Diretor', areas: [
  { nome: 'Tecnologia', agentes: [{ tipo: 'dev-jr', nome: 'Júlia', papel: 'Dev Júnior', modelo: 'haiku' }, { tipo: 'dev-pleno', nome: 'Lucas', papel: 'Dev Pleno', modelo: 'sonnet' }, { tipo: 'qa', nome: 'Vinícius', papel: 'QA', modelo: 'sonnet' }] },
  { nome: 'Marketing', agentes: [{ tipo: 'redator', nome: 'Thiago', papel: 'Redator', modelo: 'sonnet' }, { tipo: 'designer', nome: 'Larissa', papel: 'Designer', modelo: 'sonnet' }] }] };
/* A planta se monta sozinha. Três colunas (sala lateral, sala central, sala lateral) e quantas fileiras forem precisas.
   Fileira 0: reunião, área, área. Fileira 1: diretoria, miolo (café e lounge), área. Daí em diante: área, área, área.
   Área com mais de 6 agentes vai para uma sala central (até 16 mesas); acima de 16 ela se divide em duas salas.
   TEAM.salas = { reuniao, jogos, cabines } liga ou desliga as salas de apoio. Célula que sobra vira sala de descanso. */
const PLAN = (() => {
  const PAL = ['#4f8fe8', '#e8718d', '#3fb487', '#e0a93b', '#3fb6c4', '#f08a4b', '#9a7be0', '#c9b037', '#d9577a', '#5aa0c8'];
  const opt = Object.assign({ reuniao: true, jogos: true, cabines: true }, TEAM.salas || {});
  const DIRNAME = String(TEAM.diretor || 'Diretor');
  const DEPTS = { dir: { name: 'Diretoria', color: '#8b6fd6' } };
  const ROSTER = { dir: [[DIRNAME, 'Diretor', 'opus'], [DIRNAME + ' 2', 'Diretor', 'opus', 1], [DIRNAME + ' 3', 'Diretor', 'opus', 1], [DIRNAME + ' 4', 'Diretor', 'opus', 1]] };
  const groups = [];
  (TEAM.areas || []).filter(a => a && a.nome).forEach((a, i) => {
    const ag = a.agentes || [], color = /^#[0-9a-f]{6}$/i.test(a.cor || '') ? a.cor : PAL[i % PAL.length], parts = Math.max(1, Math.ceil(ag.length / 16));
    for (let p = 0; p < parts; p++) {
      const key = 'a' + groups.length, list = ag.slice(p * 16, (p + 1) * 16);
      DEPTS[key] = { name: String(a.nome) + (parts > 1 ? ' ' + (p + 1) : ''), color };
      ROSTER[key] = list.map(g => [String(g.nome || g.tipo), String(g.papel || g.tipo), String(g.modelo || 'sonnet'), 0, String(g.tipo || '')]);
      groups.push({ key, n: list.length });
    }
  });
  groups.sort((a, b) => b.n - a.n);
  const bigs = groups.filter(g => g.n > 6), smalls = groups.filter(g => g.n <= 6);
  const extras = []; if (opt.jogos) extras.push('play'); if (opt.cabines) extras.push('booth');
  let R = 2;
  for (; R < 14; R++) { const cc = R - 1, sc = 2 * R - 2 + (opt.reuniao ? 0 : 1), prom = Math.max(0, Math.min(smalls.length, cc - bigs.length)); if (bigs.length <= cc && smalls.length - prom + extras.length <= sc) break; }
  const centers = bigs.map(g => g.key); while (centers.length < R - 1 && smalls.length) centers.push(smalls.shift().key);
  while (centers.length < R - 1) centers.push('rest');
  const nSide = 2 * R - 2 + (opt.reuniao ? 0 : 1), sides = smalls.map(g => g.key);
  while (sides.length < nSide - extras.length) sides.push('rest');
  sides.push(...extras);
  const X = { L: [0, 9], C: [10.5, 29.5], R: [31, 40] }, rows = []; let y = 0;
  for (let r = 0; r < R; r++) { const h = r === 1 ? 6 : 7; rows.push([y, y + h]); y += h + 1.5; }
  const strip = R === 2 ? 2 : 0, H = rows[R - 1][1] + strip, ROOMS = [];
  const count = k => (ROSTER[k] || []).length;
  const mk = (what, side, r) => {
    const [x0, x1] = X[side], [y0, y1] = rows[r], b = [x0, y0, x1, y1], base = { b, row: r, side };
    if (what === 'meet') return Object.assign(base, { t: 'meet', col: '#B5F03F', lbl: ['SALA DE REUNIÃO'] });
    if (what === 'hub') return Object.assign(base, { t: 'hub', col: '#2b2d33' });
    if (what === 'play') return Object.assign(base, { t: 'play', col: '#3fb6c4', lbl: ['JOGOS'] });
    if (what === 'booth') return Object.assign(base, { t: 'booth', col: '#e0a93b', lbl: ['CABINES'] });
    if (what === 'rest') return Object.assign(base, { t: 'rest', col: '#9aa0ad', lbl: ['DESCANSO'] });
    const cy = y0 + (y1 - y0 === 6 ? 2.6 : side === 'C' ? 3.3 : 3.0);
    if (what === 'dir') return Object.assign(base, { t: 'team', d: 'dir', benches: [[x0 + 4.5, cy, 2]] });
    if (side === 'C') { const n = Math.max(2, Math.min(4, Math.ceil(count(what) / 4))); return Object.assign(base, { t: 'team', d: what, benches: [[x0 + 4.5, cy, n], [x0 + 14.5, cy, n]] }); }
    return Object.assign(base, { t: 'team', d: what, benches: [[x0 + 4.5, cy, Math.max(2, Math.min(3, Math.ceil(count(what) / 2)))]] });
  };
  const sq = sides.slice(), cq = centers.slice();
  for (let r = 0; r < R; r++) {
    ROOMS.push(mk(r === 0 ? (opt.reuniao ? 'meet' : sq.shift()) : r === 1 ? 'dir' : sq.shift(), 'L', r));
    ROOMS.push(mk(r === 1 ? 'hub' : cq.shift(), 'C', r));
    ROOMS.push(mk(sq.shift(), 'R', r));
  }
  return { H, R, rows, strip, ROOMS, DEPTS, ROSTER };
})();
const W = 40, H = PLAN.H, CW = (W + H) * 16 + 64, OX = H * 16 + 32, OY = 84, CH = OY + (W + H) * 8 + 20, WALL = 64;
Object.assign(O, { W, H, CW, CH, OX, OY, WALL });
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
cv.width = CW; cv.height = CH; cv.style.filter = 'saturate(1.5) contrast(1.07)'; cv.style.width = CW + 'px'; cv.style.height = CH + 'px'; { const w = document.getElementById('world'); w.style.width = CW + 'px'; w.style.height = CH + 'px'; }
const scratch = document.createElement('canvas'); scratch.width = CW; scratch.height = CH;
const sctx = scratch.getContext('2d');
const base = document.createElement('canvas'); base.width = CW; base.height = CH;
const bctx = base.getContext('2d');
let T = ctx, BB = null;

/* ---------- primitivas ---------- */
let GX = 0, GY = 0;   /* deslocamento da sala que está sendo mobiliada */
let ZO = 0;   /* altura do piso em que se está desenhando (mezanino) */
const P = (x, y, z = 0) => { x += GX; y += GY; return [Math.round(OX + (x - y) * 16), Math.round(OY + (x + y) * 8 - z - ZO)]; };
function R(x, y, w, h, c) {
  if (w <= 0 || h <= 0) return;
  T.fillStyle = c; T.fillRect(x, y, w, h);
  if (BB) { if (x < BB[0]) BB[0] = x; if (y < BB[1]) BB[1] = y; if (x + w > BB[2]) BB[2] = x + w; if (y + h > BB[3]) BB[3] = y + h; }
}
function line(a, b, c) {
  let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy;
  for (;;) { R(x0, y0, 1, 1, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
}
function poly(pts, c) {
  let mn = 1e9, mx = -1e9; for (const p of pts) { if (p[1] < mn) mn = p[1]; if (p[1] > mx) mx = p[1]; }
  const n = pts.length;
  for (let y = mn; y < mx; y++) {
    const yc = y + .5; let lo = 1e9, hi = -1e9;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) { const x = a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); if (x < lo) lo = x; if (x > hi) hi = x; } }
    const x0 = Math.round(lo), x1 = Math.round(hi); if (x1 > x0) R(x0, y, x1 - x0, 1, c);
  }
}
function faceL(x0, x1, y, z0, z1, col) { const a = P(x0, y), b = P(x1, y), n = b[0] - a[0]; for (let i = 0; i < n; i++) R(a[0] + i, a[1] + Math.round(i / 2) - z1, 1, z1 - z0, typeof col === 'function' ? col(i, n) : col); }
function faceR(x, y0, y1, z0, z1, col) { const a = P(x, y1), b = P(x, y0), n = b[0] - a[0]; for (let i = 0; i < n; i++) R(a[0] + i, a[1] - Math.round(i / 2) - z1, 1, z1 - z0, typeof col === 'function' ? col(i, n) : col); }
const _rc = {};
const rgb = h => _rc[h] || (_rc[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const hex = (r, g, b) => '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
const rnd = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/* caixa isométrica com contorno e realce */
function box(x, y, w, d, z, h, c, o = {}) {
  const t = z + h, top = o.top || mix(c, '#ffffff', .28), Rr = o.right || mix(c, '#000000', .3), ol = o.ol || mix(c, '#000000', .62), hl = mix(top, '#ffffff', .35);
  faceL(x, x + w, y + d, z, t, c);
  faceR(x + w, y, y + d, z, t, Rr);
  poly([P(x, y, t), P(x + w, y, t), P(x + w, y + d, t), P(x, y + d, t)], top);
  const A = P(x, y, t), B = P(x + w, y, t), C = P(x + w, y + d, t), D = P(x, y + d, t), D0 = P(x, y + d, z), C0 = P(x + w, y + d, z), B0 = P(x + w, y, z);
  line(A, B, hl); line(A, D, hl);
  line(D, C, mix(top, '#000000', .3)); line(C, B, mix(top, '#000000', .3));
  line(D, D0, ol); line(C, C0, ol); line(B, B0, ol); line(D0, C0, ol); line(C0, B0, ol);
  line(A, B, ol); line(A, D, ol);
  line([A[0] + 0, A[1] + 1], [B[0], B[1] + 1], hl); line([A[0], A[1] + 1], [D[0], D[1] + 1], hl);
}
function disc(cx, cy, r, fill, ol, hl) {
  ol = ol || mix(fill, '#000000', .55);
  for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
    const d = Math.hypot(x + .5 - cx, y + .5 - cy);
    if (d > r && d <= r + 1) R(x, y, 1, 1, ol);
    else if (d <= r) {
      let c = fill;
      if (hl && Math.hypot(x + .5 - cx + r * .35, y + .5 - cy + r * .35) < r * .5) c = hl;
      else if (Math.hypot(x + .5 - cx - r * .3, y + .5 - cy - r * .4) > r * .85) c = mix(fill, '#000000', .22);
      R(x, y, 1, 1, c);
    }
  }
}

/* ---------- dados ---------- */
const { DEPTS, ROSTER, ROOMS } = PLAN;
const ZONES = ROOMS.filter(r => r.t === 'team');
Object.assign(O, { DEPTS, ZONES });
const roomColor = r => r.d ? DEPTS[r.d].color : r.col;

/* ---------- colisão e caminhos ---------- */
const blocked = Array.from({ length: H }, () => new Uint8Array(W));
function blockRect(x, y, w, d) { x += GX; y += GY; for (let j = Math.floor(y + .01); j <= Math.floor(y + d - .01); j++) for (let i = Math.floor(x + .01); i <= Math.floor(x + w - .01); i++) if (blocked[j] && i >= 0 && i < W) blocked[j][i] = 1; }
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
function findPath(sx, sy, tx, ty) {
  if (sx === tx && sy === ty) return [];
  if (blocked[ty][tx]) return null;
  const N = W * H * 4, dist = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1);
  const hc = [], hi = [];
  const push = (c, id) => { let i = hc.length; hc.push(c); hi.push(id); while (i > 0) { const p = (i - 1) >> 1; if (hc[p] <= hc[i]) break; [hc[p], hc[i]] = [hc[i], hc[p]];[hi[p], hi[i]] = [hi[i], hi[p]]; i = p; } };
  const pop = () => { const c = hc[0], id = hi[0], lc = hc.pop(), li = hi.pop(); if (hc.length) { hc[0] = lc; hi[0] = li; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < hc.length && hc[l] < hc[m]) m = l; if (r < hc.length && hc[r] < hc[m]) m = r; if (m === i) break; [hc[m], hc[i]] = [hc[i], hc[m]];[hi[m], hi[i]] = [hi[i], hi[m]]; i = m; } } return [c, id]; };
  for (let d = 0; d < 4; d++) { const id = (sy * W + sx) * 4 + d; dist[id] = 0; push(0, id); }
  let goal = -1;
  while (hc.length) {
    const [c, id] = pop(); if (c > dist[id]) continue;
    const d = id & 3, cell = id >> 2, x = cell % W, y = (cell / W) | 0;
    if (x === tx && y === ty) { goal = id; break; }
    for (let nd = 0; nd < 4; nd++) { const nx = x + DX[nd], ny = y + DY[nd]; if (nx < 0 || ny < 0 || nx >= W || ny >= H || blocked[ny][nx]) continue; const nid = (ny * W + nx) * 4 + nd, nc = c + 1 + (nd !== d ? .7 : 0); if (nc < dist[nid]) { dist[nid] = nc; prev[nid] = id; push(nc, nid); } }
  }
  if (goal < 0) return null;
  const out = []; for (let id = goal; id >= 0; id = prev[id]) { const cell = id >> 2; out.push([cell % W + .5, ((cell / W) | 0) + .5]); }
  out.reverse(); out.shift(); return out;
}

/* ---------- piso ---------- */
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const tone = (c, t) => t >= 0 ? lerp3(c, [255, 255, 255], t) : lerp3(c, [0, 0, 0], -t);
const WOOD = { a: rgb('#dcae72'), b: rgb('#d0a064'), seam: rgb('#94683a'), hi: rgb('#ecc48c') };
const OAK = { a: rgb('#ead6b2'), b: rgb('#e3cba3'), seam: rgb('#c9ad82'), hi: rgb('#f4e6cb') };
const DARKWOOD = { a: rgb('#7d5535'), b: rgb('#73492c'), seam: rgb('#46291a'), hi: rgb('#966a46') };
function woodPix(fx, fy, M) {
  const pr = Math.floor(fy * 4), v = fy * 4 - pr, sh = fx * .5 + pr * .37, jx = Math.floor(sh);
  let c = rnd(pr, jx, 3) > .5 ? M.a : M.b;
  c = tone(c, (rnd(pr, jx, 4) - .5) * .08 + (rnd(Math.floor(fx * 24), Math.floor(fy * 24), 9) - .5) * .035);
  if (v < .1) return M.seam;
  if (v < .2) c = lerp3(c, M.hi, .35);
  if (sh - jx < .014) c = lerp3(c, M.seam, .85);
  return c;
}
function carpetPix(col, fx, fy, x0, y0, x1, y1) {
  const d = Math.min(fx - x0, x1 - fx, fy - y0, y1 - fy), base = rgb(col);
  let c = base;
  if (d < .07) c = tone(base, -.42); else if (d < .13) c = tone(base, -.18);
  else if (d > .22 && d < .27) c = tone(base, .22);
  else if (((Math.floor(fx * 12) + Math.floor(fy * 12)) & 1)) c = tone(base, .045);
  return c;
}
function concretePix(fx, fy) {
  const B = rgb('#d3d0ca'), n = (rnd(Math.floor(fx * 9), Math.floor(fy * 9), 11) - .5) * .045 + (rnd(Math.floor(fx * 2.5), Math.floor(fy * 2.5), 12) - .5) * .05 + (rnd(Math.floor(fx * 40), Math.floor(fy * 40), 13) - .5) * .02;
  const u = fx / 3 - Math.floor(fx / 3), v = fy / 3 - Math.floor(fy / 3);
  if (u < .01 || v < .01) return tone(B, -.13);
  return tone(B, n);
}
function terrazzoPix(fx, fy) {
  const B = rgb('#efebe4'), k = rnd(Math.floor(fx * 15), Math.floor(fy * 15), 21);
  if (k > .94) { const pal = ['#b8b3ab', '#c9a98a', '#9fb3a2', '#8f9399', '#d8c7a3']; return rgb(pal[Math.floor(rnd(Math.floor(fx * 15), Math.floor(fy * 15), 22) * pal.length)]); }
  return tone(B, (rnd(Math.floor(fx * 30), Math.floor(fy * 30), 23) - .5) * .03);
}
function grassPix(fx, fy) {
  const B = rgb('#4f9f5c'), k = rnd(Math.floor(fx * 16), Math.floor(fy * 16), 61);
  if (Math.floor(fx * 2 + fy * 2) & 1) return tone(B, .07);
  return tone(B, (k - .5) * .14);
}
function tilePix(fx, fy) {
  const tx = Math.floor(fx / .75), ty = Math.floor(fy / .75), u = fx / .75 - tx, v = fy / .75 - ty;
  const c = tone(rgb('#aeb2b9'), (rnd(tx, ty, 71) - .5) * .06);
  return (u < .05 || v < .05) ? tone(c, -.14) : c;
}
function floorPix(fx, fy) {
  for (const r of ROOMS) {
    const [a, b, c, d] = r.b; if (fx < a || fx >= c || fy < b || fy >= d) continue;
    const col = roomColor(r);
    if (r.t === 'hub') return terrazzoPix(fx, fy);
    if (r.t === 'meet') return carpetPix('#454952', fx, fy, a, b, c, d);
    if (r.t === 'team') for (const [cx, cy, n] of r.benches) if (Math.abs(fx - cx) < n + .7 && Math.abs(fy - cy) < 2.25) return carpetPix(mix(col, '#ffffff', .58), fx, fy, cx - n - .7, cy - 2.25, cx + n + .7, cy + 2.25);
    if (r.t === 'play' && fx > a + 2 && fx < a + 7.4 && fy > b + 1.7 && fy < b + 5) return grassPix(fx, fy);
    if (r.t === 'rest' && fx > a + 1.6 && fx < c - 1.6 && fy > b + 1.6 && fy < d - 1.6) return carpetPix('#cfd3da', fx, fy, a + 1.6, b + 1.6, c - 1.6, d - 1.6);
    return woodPix(fx, fy, OAK);
  }
  return tilePix(fx, fy);
}

/* ---------- paredes ---------- */
/* placa da parede: o nome da empresa desenhado em pixels (k = preto) */
const LOGO = (() => {
  const w = 126, h = 22, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const name = String(TEAM.empresa || 'Escritório').slice(0, 26); let fs = 19;
  do { g.font = '900 ' + fs + 'px Arial, Helvetica, sans-serif'; fs--; } while (g.measureText(name).width > w - 4 && fs > 7);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(name, w / 2, h / 2 + 1);
  const d = g.getImageData(0, 0, w, h).data, rows = [];
  for (let y = 0; y < h; y++) { let r = ''; for (let x = 0; x < w; x++) r += d[(y * w + x) * 4 + 3] > 110 ? 'k' : '.'; rows.push(r); }
  return rows;
})();
const LOGO_X0 = .25, LOGO_X1 = 8.75, LOGO_Z0 = 28, LOGO_Z1 = 56;
const WINDOWS = [[11.2, 15.4], [15.9, 20.1], [20.6, 24.8], [25.3, 28.9], [31.6, 35.4], [35.9, 39.6]];
const WHITE = (u, z) => (rnd(Math.floor(u * 3), Math.floor(z / 3), 31) > .5 ? '#f3f2ee' : '#f0efea');
let GL = 0;
const mkCv = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; };
const skyM = mkCv(), cityM = mkCv();
function markGlass(x, y) { if (!GL) return; (GL === 2 ? cityM : skyM).getContext('2d').fillRect(x, y, 1, 1); if (GL === 2) skyM.getContext('2d').fillRect(x, y, 1, 1); }
function glassPix(u, z, a, b, z0, z1) {
  if (u - a < .07 || b - u < .07 || z - z0 < 1.5 || z1 - z < 1.5) return '#202227';
  const m = (u - a) / ((b - a) / 4); if (Math.abs(m - Math.round(m)) * ((b - a) / 4) < .035) return '#202227';
  if (Math.abs(z - (z0 + (z1 - z0) * .3)) < .8) return '#202227';
  const t = (z - z0) / (z1 - z0); GL = 1;
  let c = mix('#9fd0f2', '#e4f4ff', t);
  if (Math.abs(z - (z0 + (z1 - z0) * .72)) < 2 && rnd(Math.floor(u * 4), 2, 3) > .4) c = '#ffffff';
  if (t < .42) { const bh = 4 + rnd(Math.floor(u * 3), 7) * 14; if (z - z0 < bh) c = mix('#7f9fbf', '#5d7d9f', .4 + rnd(Math.floor(u * 9), Math.floor(z / 2), 5) * .3); if (z - z0 < bh && rnd(Math.floor(u * 12), Math.floor(z / 3), 8) > .7) { c = '#5d7d9f'; GL = 2; } }
  return c;
}
function wallY0(x, z) {
  if (z < 4) return z >= 3 ? '#3a3d45' : '#2b2d33';
  if (z >= WALL - 3) return z >= WALL - 1 ? '#d8d5cf' : '#e9e7e2';
  if (x >= LOGO_X0 && x < LOGO_X1 && z >= LOGO_Z0 && z < LOGO_Z1) {
    const w = (LOGO_X1 - LOGO_X0) * 16, h = LOGO_Z1 - LOGO_Z0;
    const px = Math.floor(x * 16) - LOGO_X0 * 16, pz = LOGO_Z1 - 1 - Math.floor(z);
    if (px < 1 || px >= w - 1 || pz < 1 || pz >= h - 1) return '#2b2f44';
    const lx = px - Math.floor((w - LOGO[0].length) / 2), ly = pz - Math.floor((h - LOGO.length) / 2);
    const ch = LOGO[ly] && LOGO[ly][lx];
    return ch === 'g' ? '#B5F03F' : ch === 'k' ? '#141414' : '#ffffff';
  }
  if (x < 9) return (Math.floor(x * 16) % 4 === 0) ? '#7a5636' : (Math.floor(x * 16) % 4 === 1 ? '#9c7149' : '#b4875b');
  for (const [a, b] of WINDOWS) if (x >= a && x < b && z >= 6 && z < WALL - 4) return glassPix(x, z, a, b, 6, WALL - 4);
  return WHITE(x, z);
}
function wallX0(y, z) {
  if (z < 4) return z >= 3 ? '#3a3d45' : '#2b2d33';
  if (z >= WALL - 3) return z >= WALL - 1 ? '#d8d5cf' : '#e9e7e2';
  for (const r of ROOMS) if (r.side === 'L' && y >= r.b[1] && y < r.b[3]) {
    const a = r.b[1], b = r.b[3];
    if (r.d === 'dir') {   /* jardim vertical na diretoria */
      if (y >= a + .5 && y < b - .5 && z >= 10 && z < WALL - 7) {
        if (y < a + .62 || y > b - .62 || z < 11 || z > WALL - 8.2) return '#2b2d33';
        const q = rnd(Math.floor(y * 7), Math.floor(z / 2.2), 51);
        return q > .82 ? '#74c96f' : q > .55 ? '#3f9a52' : q > .25 ? '#2f7d43' : '#21603a';
      }
    } else if (r.row > 0 && y >= a + .8 && y < b - .8 && z >= 6 && z < WALL - 4) return glassPix(y, z, a + .8, b - .8, 6, WALL - 4);   /* janelão */
  }
  return WHITE(y, z);
}
function shadowFoot(x, y, w, d, a) { poly([P(x - .05, y - .05), P(x + w + .25, y - .05 + .15), P(x + w + .25, y + d + .25), P(x - .05 + .15, y + d + .25)], 'rgba(40,24,50,' + a + ')'); }

function buildBase() {
  const img = bctx.createImageData(CW, CH), d = img.data;
  for (let py = 0; py < CH; py++) for (let px = 0; px < CW; px++) {
    const dx = (px + .5 - OX) / 16, dy = (py + .5 - OY) / 8, fx = (dx + dy) / 2, fy = (dy - dx) / 2;
    if (fx < 0 || fy < 0 || fx >= W || fy >= H) continue;
    const c = floorPix(fx, fy), o = (py * CW + px) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  bctx.putImageData(img, 0, 0);
  T = bctx;
  // luz das janelas
  // laje
  faceL(0, W, H, -12, 0, '#25262c'); faceR(W, 0, H, -12, 0, '#1b1c21');
  line(P(0, H, 0), P(W, H, 0), '#e9e7e2'); line(P(W, H, 0), P(W, 0, 0), '#e9e7e2');
  line(P(0, H, -12), P(W, H, -12), '#120e1a'); line(P(W, H, -12), P(W, 0, -12), '#120e1a');
  // paredes ao fundo, pixel a pixel
  for (let i = 0; i < W * 16; i++) { const x = (i + .5) / 16, b = OY + Math.floor((i + .5) / 2); for (let z = 0; z < WALL; z++) { GL = 0; const c = wallY0(x, z + .5); if (c) { R(OX + i, b - z - 1, 1, 1, c); markGlass(OX + i, b - z - 1); } } }
  for (let i = 0; i < H * 16; i++) { const y = (i + .5) / 16, b = OY + Math.floor((i + .5) / 2); for (let z = 0; z < WALL; z++) { GL = 0; const c = wallX0(y, z + .5); if (c) { R(OX - i - 1, b - z - 1, 1, 1, c); markGlass(OX - i - 1, b - z - 1); } } }
  line(P(0, 0, WALL), P(W, 0, WALL), '#ffffff'); line(P(0, 0, WALL), P(0, H, WALL), '#ffffff');
  line(P(0, 0, 0), P(0, 0, WALL), '#b9b6af'); line(P(W, 0, 0), P(W, 0, WALL), '#b9b6af'); line(P(0, H, 0), P(0, H, WALL), '#b9b6af');
  line(P(0, 0, WALL + 1), P(W, 0, WALL + 1), '#3a3d45'); line(P(0, 0, WALL + 1), P(0, H, WALL + 1), '#3a3d45');
  T = ctx;
}

/* ---------- peças baked ---------- */
const items = [];
function bake(fn) {
  sctx.clearRect(0, 0, CW, CH); T = sctx; BB = [1e9, 1e9, -1e9, -1e9]; fn();
  let [x0, y0, x1, y1] = BB; T = ctx; BB = null;
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(CW, x1); y1 = Math.min(CH, y1);
  if (x1 <= x0 || y1 <= y0) return null;
  const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0;
  c.getContext('2d').drawImage(scratch, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  return { c, x: x0, y: y0 };
}
function S(key, fn) { key += GX + GY; const im = bake(fn); if (im) items.push({ key, c: im.c, x: im.x, y: im.y, w: im.c.width, h: im.c.height }); }
function shadowBase(x, y, w, d, a = .2) { T = bctx; shadowFoot(x, y, w, d, a); T = ctx; }

const WOOD_D = '#b9824a';
const css = c => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
function cyl(cx, cy, r, z, h, side, top) {
  const [sx, sy] = P(cx, cy, z + h), a = Math.max(1, Math.round(r * 22.63)), b = r * 11.31;
  for (let i = -a; i <= a; i++) { const yy = Math.round(b * Math.sqrt(1 - (i / a) ** 2)); R(sx + i, sy + yy, 1, h, typeof side === 'function' ? side(i, a) : side); }
  for (let j = -Math.ceil(b); j <= Math.ceil(b); j++) {
    const t = 1 - (j / b) ** 2; if (t <= 0) continue; const hw = Math.round(a * Math.sqrt(t));
    if (typeof top === 'function') { for (let i = -hw; i < hw; i++) { const dx = (sx + i + .5 - OX) / 16, dy = (sy + j + .5 - OY + z + h + ZO) / 8; R(sx + i, sy + j, 1, 1, top((dx + dy) / 2, (dy - dx) / 2)); } }
    else R(sx - hw, sy + j, 2 * hw, 1, top);
  }
}
function makeDesk(x, y, k, col, flip) {
  shadowBase(x, y, 2, 1, .16);
  S(x + y + 1.5, () => {
    box(x + .05, y + .08, .08, .84, 0, 12, '#2a2c33'); box(x + 1.87, y + .08, .08, .84, 0, 12, '#2a2c33');
    box(x, y, 2, 1, 12, 2, '#d9d7d1', { top: '#f6f5f1', ol: '#8f8c86' });
    const v = k % 5;
    if (flip) {
      box(x + .62, y + .28, .76, .44, 14, 1, '#b9bcc4', { top: '#d7d9de', ol: '#7d828c' });
      box(x + .62, y + .72, .76, .06, 14, 8, '#9aa0aa', { top: '#c4c8cf' });
      { const [lx, ly] = P(x + 1, y + .78, 19); R(lx - 1, ly - 1, 3, 2, '#B5F03F'); }
      if (v === 0) { box(x + 1.55, y + .3, .16, .16, 14, 5, '#2b2d33', { ol: '#111' }); }
      else if (v === 2) { box(x + .2, y + .3, .2, .2, 14, 4, '#ffffff', { ol: '#8f8c86' }); disc(P(x + .3, y + .4, 22)[0], P(x + .3, y + .4, 22)[1], 3, '#3fae63', null, '#74dc90'); }
      else if (v === 4) { box(x + 1.5, y + .35, .3, .22, 14, 2, mix(col, '#ffffff', .15)); }
      return;
    }
    box(x + .98, y + .2, .1, .1, 14, 4, '#2a2c33');
    box(x + .4, y + .1, 1.2, .1, 17, 14, '#1c1e24', { top: '#2c2f37' });
    box(x + .5, y + .5, .72, .26, 14, 1, '#e7e6e1', { top: '#fafaf8', ol: '#8f8c86' });
    for (let i = 0; i < 4; i++) line(P(x + .56 + i * .16, y + .58, 15), P(x + .56 + i * .16 + .08, y + .58, 15), '#b9b7b0');
    box(x + 1.42, y + .55, .12, .16, 14, 1, '#e7e6e1', { ol: '#8f8c86' });
    if (v === 0) { box(x + 1.7, y + .5, .16, .16, 14, 5, '#2b2d33', { ol: '#111' }); line(P(x + 1.74, y + .52, 19), P(x + 1.8, y + .52, 19), '#B5F03F'); }
    else if (v === 2) { box(x + 1.66, y + .52, .2, .2, 14, 4, '#ffffff', { ol: '#8f8c86' }); disc(P(x + 1.76, y + .62, 22)[0], P(x + 1.76, y + .62, 22)[1], 3, '#3fae63', null, '#74dc90'); }
    else if (v === 3) { box(x + 1.7, y + .2, .12, .12, 14, 9, '#f4f3ef', { ol: '#8f8c86' }); }
    else if (v === 4) { box(x + 1.62, y + .5, .24, .2, 14, 3, mix(col, '#ffffff', .15)); }
  });
}
function makeChair(cx, cy, dir, col, big) {
  const kk = cx + cy, front = (dir === 'sw' || dir === 'se'), sc = '#2b2e36', st = mix(col || '#6b7399', '#2b2e36', .35);
  S(kk - .05, () => { box(cx - .05, cy - .05, .1, .1, 0, 5, '#262a40'); box(cx - .3, cy - .02, .6, .06, 1, 2, '#262a40'); box(cx - .02, cy - .3, .06, .6, 1, 2, '#262a40'); box(cx - .4, cy - .4, .8, .8, 9, 3, st, { top: mix(st, '#ffffff', .25) }); });
  const bh = big ? 20 : 12; let bx = cx - .4, by = cy - .4, bw = .8, bd = .8;
  if (dir === 'ne') { by = cy + .34; bd = .13; } else if (dir === 'sw') { by = cy - .47; bd = .13; } else if (dir === 'se') { bx = cx - .47; bw = .13; } else { bx = cx + .34; bw = .13; }
  S(front ? kk - .06 : kk + .2, () => box(bx, by, bw, bd, 12, bh, sc, { top: mix(sc, '#ffffff', .25) }));
}
function plantSprite(x, y, v) {
  const [cx, cy] = P(x + .5, y + .5, 0);
  const potC = v === 1 ? '#efeee9' : v === 2 ? '#2b2d33' : '#c98d62';
  box(x + .3, y + .3, .4, .4, 0, 10, potC); box(x + .28, y + .28, .44, .44, 10, 2, mix(potC, '#ffffff', .1));
  const dk = '#2a8a4c', md = '#3fae63', lt = '#74dc90';
  if (v === 2) { for (const [dx, dy, r] of [[0, -22, 9], [-9, -17, 6.5], [9, -17, 6.5], [-3, -29, 5.5], [5, -27, 5]]) disc(cx + dx, cy + dy, r, md, null, lt); return; }
  disc(cx, cy - 20, 12, dk); disc(cx - 8, cy - 18, 8, md, null, lt); disc(cx + 8, cy - 19, 8, md, null, lt); disc(cx, cy - 27, 8, md, null, '#9ee8b0'); disc(cx - 3, cy - 31, 4, lt);
}
function makePlant(x, y, v = 0, block = true) { if (block) blockRect(x, y, .9, .9); shadowBase(x + .2, y + .2, .6, .6, .22); S(x + y + .5, () => plantSprite(x, y, v)); }
function makeGlass(x0, y0, w, d) {
  const k = x0 + y0 + (w + d) / 2; blockRect(Math.floor(x0), Math.floor(y0), w > d ? w : 1, d > w ? d : 1);
  S(k, () => {
    box(x0, y0, w, d, 0, 4, '#202227'); box(x0, y0, w, d, 36, 3, '#2a2c33');
    if (w < d) { faceR(x0 + w, y0, y0 + d, 4, 36, 'rgba(190,225,245,0.22)'); faceR(x0 + w, y0, y0 + .06, 4, 36, '#2a2c33'); const a = P(x0 + w, y0 + d, 30), b = P(x0 + w, y0 + d * .6, 12); line(a, [a[0] + 8, a[1] - 5], 'rgba(255,255,255,.4)'); line([b[0] + 3, b[1] + 3], [b[0] + 10, b[1] - 2], 'rgba(255,255,255,.3)'); }
    else { faceL(x0, x0 + w, y0 + d, 4, 36, 'rgba(190,225,245,0.22)'); faceL(x0, x0 + .06, y0 + d, 4, 36, '#2a2c33'); const a = P(x0 + .2, y0 + d, 30); line(a, [a[0] + 9, a[1] + 5], 'rgba(255,255,255,.4)'); line([a[0] + 14, a[1] + 8], [a[0] + 19, a[1] + 11], 'rgba(255,255,255,.3)'); }
  });
}
function makeBookshelf(x, y, d, h = 48) {
  blockRect(x, y, .7, d); shadowBase(x, y, .7, d, .22);
  S(x + y + d / 2, () => {
    box(x, y, .7, d, 0, h, '#2a2c33', { top: '#3a3d45' });
    const rows = 3, step = (h - 6) / rows;
    faceR(x + .7, y, y + d, 3, h - 2, (i, n) => '#e9e7e1');
    for (let r = 0; r < rows; r++) faceR(x + .7, y, y + d, 4 + r * step, 4 + r * step + step - 3, (i, n) => { if (i < 2 || i > n - 3) return '#2a2c33'; const bk = Math.floor(i / 3), q = rnd(bk, r, Math.floor(y * 3)); if (q > .72) return '#e9e7e1'; if (q > .62) return (i % 3) ? '#3fae63' : '#2f7d43'; return ['#B5F03F', '#2b2d33', '#c98d62', '#7aa2c8', '#d6a64b', '#f4f3ef', '#5b8f6a', '#9aa0a6'][Math.floor(rnd(bk, r, 7) * 8)]; });
    line(P(x + .7, y + .02, h - 2), P(x + .7, y + d - .02, h - 2), '#4a4d55');
  });
}
const boss = { name: 'Você', role: 'Chefe', dept: 'dir', x: ROOMS.find(r => r.d === 'dir').b[0] + 4.5, y: ROOMS.find(r => r.d === 'dir').b[3] + 1.05, face: 'sw', pose: 'sit', isBoss: true, status: 'idle', engine: 'humano', path: [], key: 0, id: 'boss', look: { id: 'boss', skin: '#e8b48a', hair: '#1f1f2e', shirt: '#2b2f4a', pants: '#232638', tie: true, style: 0, glasses: true, accent: '#8b6fd6' } };
const seats = [], desks = [], agents = [];

/* divisória de sala: mureta branca, vidro e um filete na cor da sala */
function makePart(x0, y0, w, d, col) {
  blockRect(Math.floor(x0 + .01), Math.floor(y0 + .01), w > d ? w : .5, d > w ? d : .5);
  S(x0 + y0 + (w + d) / 2, () => {
    box(x0, y0, w, d, 0, 8, '#dedbd5', { top: '#f6f5f1', ol: '#a09d97' });
    if (w < d) { faceR(x0 + w, y0, y0 + d, 8, 25, 'rgba(200,230,250,0.16)'); faceR(x0 + w, y0, y0 + .08, 8, 25, '#2a2c33'); const a = P(x0 + w, y0 + d * .7, 22); line(a, [a[0] + 7, a[1] - 4], 'rgba(255,255,255,.4)'); }
    else { faceL(x0, x0 + w, y0 + d, 8, 25, 'rgba(200,230,250,0.16)'); faceL(x0, x0 + .08, y0 + d, 8, 25, '#2a2c33'); const a = P(x0 + .25, y0 + d, 22); line(a, [a[0] + 8, a[1] + 4], 'rgba(255,255,255,.4)'); }
    box(x0, y0, w, d, 25, 2, col, { top: mix(col, '#ffffff', .3) });
  });
}
function buildFurniture() {
  const SKN = ['#f6d2b0', '#e8b48a', '#c98d62', '#9a6540', '#6b4129'];
  const HRC = ['#2a1d17', '#5a3a22', '#9a6a35', '#d2a24c', '#b2412c', '#1f1f2e', '#cfcfd6', '#3d2a1e', '#b8894a'];
  const PNT = ['#2f3454', '#3d4466', '#5a4a3a', '#2b2b36'];
  let id = 0, deskId = 0; const used = {};
  /* bancadas: as mesas da frente têm monitor; as de trás, notebook, com a pessoa de rosto para a câmera */
  /* luminárias de piso nos cantos das salas e no miolo */
  for (const r of ROOMS) FLOORL.push([r.b[2] - .55, r.b[3] - (r.b[3] >= H ? .75 : .55)], [r.b[0] + .55, r.b[1] + .6]);
  for (const [lx, ly] of FLOORL) S(lx + ly + .05, () => { const [px, py] = P(lx, ly, 0); R(px - 2, py - 1, 5, 1, '#2b2d33'); R(px, py - 24, 1, 23, '#4a4d55'); R(px - 3, py - 30, 7, 6, '#ffc76a'); R(px - 2, py - 31, 5, 1, '#ffdf9c'); R(px - 2, py - 27, 5, 2, '#fff0c4'); });
  for (const r of ZONES) for (const [cx, cy, n] of r.benches) for (let i = 0; i <= n; i++) {
    const ax = cx - n + 2 * i + (i === 0 ? .22 : i === n ? -.22 : 0); ABJ.push([ax, cy]);
    S(ax + cy + 1.53, () => { const [px, py] = P(ax, cy, 14); R(px - 1, py - 1, 3, 1, '#2b2d33'); R(px, py - 4, 1, 3, '#55585f'); R(px - 2, py - 8, 5, 4, '#ffc76a'); R(px - 1, py - 9, 3, 1, '#ffdf9c'); R(px - 1, py - 6, 3, 1, '#fff0c4'); });
  }
  for (const r of ZONES) {
    const col = DEPTS[r.d].color, list = ROSTER[r.d];
    for (const [cx, cy, n] of r.benches) for (let i = 0; i < n; i++) for (const back of [false, true]) {
      const dx = cx - n + 2 * i, dy = back ? cy - 1 : cy, e = list[used[r.d] = (used[r.d] || 0)]; used[r.d]++;
      const sy = back ? dy - .45 : dy + 1.45, face = back ? 'sw' : 'ne';
      makeDesk(dx, dy, deskId++, col, back); blockRect(dx, dy, 2, 1); makeChair(dx + 1, sy, face, col);
      const dk = { x: dx, y: dy, key: dx + dy + 1.55, color: col, flip: back, z: 0 };
      if (!e) { dk.agent = { id: 0, status: 'idle', away: false, pose: 'sit' }; desks.push(dk); continue; }
      const look = { id, skin: SKN[Math.floor(rnd(id, 1) * SKN.length)], hair: HRC[Math.floor(rnd(id, 2) * HRC.length)], style: Math.floor(rnd(id, 5) * 4), glasses: rnd(id, 6) > .78, tie: false, accent: col, shirt: mix(col, rnd(id, 3) > .5 ? '#ffffff' : '#1c2036', .1 + rnd(id, 7) * .38), pants: PNT[Math.floor(rnd(id, 4) * PNT.length)] };
      const a = { id, name: e[0], type: e[4] || '', role: e[1], engine: e[2] || 'sonnet', dept: r.d, color: col, look, slot: !!e[3], z: 0, seat: { x: dx + 1, y: sy, tx: Math.floor(dx + 1), ty: Math.floor(sy), face }, x: dx + 1, y: sy, face, pose: 'sit', path: [], status: 'idle', task: null, done: 0, cb: null, away: false, key: 0 };
      agents.push(a); dk.agent = a; desks.push(dk); id++;
    }
  }
  /* divisórias: corridas na horizontal (ao longo de x) e na vertical (ao longo de y), com vão de porta */
  const hrun = (y, x0, x1, col, door) => { for (let x = x0; x < x1 - .01; x++) if (!door || x < door[0] || x >= door[1]) makePart(x, y - .1, Math.min(1, x1 - x), .2, col); };
  const vrun = (x, y0, y1, col, door) => { for (let y = y0; y < y1 - .01; y++) if (!door || y < door[0] || y >= door[1]) makePart(x - .1, y, .2, Math.min(1, y1 - y), col); };
  for (const r of ROOMS) {
    if (r.t === 'hub') continue;
    const [x0, y0, x1, y1] = r.b, col = roomColor(r), door = r.side === 'C' ? [x0 + 8, x0 + 11] : [x0 + 4, x0 + 6];
    if (y1 < H) hrun(y1, x0, x1, col, door);                       /* frente da sala, com porta */
    if (r.row > 0) hrun(y0, x0, x1, col, r.row > 1 ? door : null);   /* fundo: fechado na fileira do miolo, com porta nas de baixo */
    if (r.side !== 'L') vrun(x0, y0, y1, col);
    if (r.side !== 'R') vrun(x1, y0, y1, col);
  }
  const at = (r, ox, oy, fn) => { GX = r.b[0] - ox; GY = r.b[1] - oy; try { fn(); } finally { GX = 0; GY = 0; } };
  const only = t => ROOMS.filter(r => r.t === t);
  for (const room of only('meet')) at(room, 0, 0, () => {
  /* sala de reunião */
  blockRect(2.5, 2, 4, 2); shadowBase(2.5, 2, 4, 2, .24);
  S(2.5 + 2 + 3, () => {
    for (const [lx, ly] of [[2.65, 2.15], [6.2, 2.15], [2.65, 3.7], [6.2, 3.7]]) box(lx, ly, .12, .12, 0, 11, '#202227');
    box(2.5, 2, 4, 2, 11, 2, '#d9d7d1', { top: '#f6f5f1', ol: '#8f8c86' });
    for (const [lx, ly] of [[2.9, 2.3], [4.6, 2.3], [3.1, 3.3], [5.1, 3.35]]) box(lx, ly, .5, .32, 13, 1, '#3b4160', { top: '#7fb8ff' });
    for (const [lx, ly] of [[4.4, 2.9], [3.4, 3.0], [6.0, 2.5]]) box(lx, ly, .13, .13, 13, 4, '#ffffff', { ol: '#8a90a8' });
  });
  const ms = [[3, 1.55, 'sw'], [4, 1.55, 'sw'], [5, 1.55, 'sw'], [6, 1.55, 'sw'], [3, 4.45, 'ne'], [4, 4.45, 'ne'], [5, 4.45, 'ne'], [6, 4.45, 'ne'], [1.95, 2.5, 'se'], [1.95, 3.5, 'se'], [7.05, 2.5, 'nw'], [7.05, 3.5, 'nw']];
  for (const [x, y, f] of ms) { makeChair(x, y, f, '#B5F03F'); seats.push({ x: x + GX, y: y + GY, face: f, tx: Math.floor(x + GX), ty: Math.floor(y + GY) }); }
  makePlant(7.9, .3, 0); makePlant(.3, 5.8, 2);
  });
  for (const room of only('hub')) at(room, 10.5, 8.5, () => {
  /* área comum: café */
  { const x = 11.6, y = 9.2;
    blockRect(x, y, 3.6, .9); shadowBase(x, y, 3.6, .9, .2);
    S(x + y + 2.2, () => {
      box(x, y, 3.6, .9, 0, 17, '#c9a57a', { top: '#2b2d33', ol: '#6b4f33' });
      for (let k = 0; k < 9; k++) faceL(x + .1 + k * .4, x + .15 + k * .4, y + .9, 1, 16, '#a9845a');
      box(x + .3, y + .15, .6, .5, 17, 11, '#c9ccd3', { top: '#e4e6ea' }); box(x + .4, y + .55, .3, .1, 20, 3, '#2b2d33');
      for (const cx of [1.4, 1.7, 2.0]) box(x + cx, y + .35, .12, .12, 17, 4, '#ffffff', { ol: '#8f8c86' });
      box(x + 2.6, y + .2, .6, .4, 17, 6, '#f4f3ef', { ol: '#8f8c86' }); box(x + 2.7, y + .25, .4, .3, 23, 1, '#c98d62');
    });
    const stool = (sx, sy) => { blockRect(sx - .2, sy - .2, .4, .4); S(sx + sy, () => { box(sx - .05, sy - .05, .1, .1, 0, 11, '#2b2d33'); cyl(sx, sy, .22, 11, 2, '#b89a6d', '#e3cba3'); }); };
    for (const sx of [12.2, 13.4, 14.6]) stool(sx, 10.65);
    for (const tx of [12.3, 14.7]) {
      const ty = 12.3; blockRect(tx - .4, ty - .4, .8, .8); shadowBase(tx - .4, ty - .4, .8, .8, .18);
      S(tx + ty + .3, () => { box(tx - .06, ty - .06, .12, .12, 0, 15, '#2b2d33'); cyl(tx, ty, .48, 15, 2, '#c9c6bf', '#f6f5f1'); box(tx - .1, ty - .1, .13, .13, 17, 4, '#ffffff', { ol: '#8f8c86' }); });
      stool(tx - .75, ty + .15); stool(tx + .7, ty + .1);
    } }
  /* área comum: arquibancada */
  { const x = 17.8;
    blockRect(x, 9.1, 4.4, 3.3);
    [[9.1, 27], [10.2, 18], [11.3, 9]].forEach(([sy, h], k) => {
      shadowBase(x, sy, 4.4, 1.1, .16);
      S(x + sy + 2.2 + k * .01, () => {
        box(x, sy, 4.4, 1.1, 0, h, '#d8bc8f', { top: '#ead6b2', ol: '#8a6a44' });
        for (let i = 1; i < 4; i++) faceL(x + i * 1.1, x + i * 1.1 + .05, sy + 1.1, 0, h, '#b89a6d');
        [['#B5F03F', .4], ['#2b2d33', 1.7], ['#e8718d', 3.0]].forEach(([cc, cx], q) => { if ((k + q) % 3 !== 1) box(x + cx, sy + .2, .8, .7, h, 2, cc, { top: mix(cc, '#ffffff', .2) }); });
      });
    }); }
  /* área comum: lounge */
  { const x = 24.2, y = 9.3;
    blockRect(x, y, 2.6, .95); shadowBase(x, y, 2.6, .95, .2);
    S(x + y + 1.4, () => { box(x, y, 2.6, .35, 0, 17, '#45526b', { top: '#5d6c8c' }); box(x, y + .35, 2.6, .6, 0, 7, '#4f5d78', { top: '#66769a' }); box(x, y, .28, .95, 0, 12, '#3f4b62'); box(x + 2.32, y, .28, .95, 0, 12, '#3f4b62'); box(x + .5, y + .4, .55, .4, 7, 3, '#B5F03F'); box(x + 1.55, y + .4, .55, .4, 7, 3, '#e9e7e1'); });
    blockRect(24.9, 11, 1.2, .6); shadowBase(24.9, 11, 1.2, .6, .2);
    S(24.9 + 11 + .6, () => { box(25.25, 11.15, .5, .3, 0, 5, '#2b2d33'); box(24.9, 11, 1.2, .6, 5, 1.5, '#c9a57a', { top: '#e3cba3' }); box(25.1, 11.15, .3, .2, 6.5, 1, '#2b2d33'); box(25.7, 11.1, .14, .14, 6.5, 4, '#ffffff', { ol: '#8f8c86' }); });
    for (const [px, py, cc] of [[24.2, 12.3], [25.6, 12.6], [27, 12.2]].map((q, k) => [...q, ['#B5F03F', '#e9e7e1', '#2b2d33'][k]])) { blockRect(px - .4, py - .4, .8, .8); makePuff(px, py, cc); }
    S(27.6 + 9.5, () => { box(27.5, 9.4, .2, .2, 0, 2, '#2b2d33'); box(27.57, 9.47, .06, .06, 2, 40, '#2b2d33'); disc(P(27.6, 9.5, 46)[0], P(27.6, 9.5, 46)[1], 5, '#f4f3ef', '#8f8c86', '#ffffff'); }); }
  makePlant(16, 8.8, 2); makePlant(22.6, 8.8, 0); makePlant(28.4, 13.3, 1); makePlant(10.8, 13.3, 0);
  });
  for (const room of only('play')) at(room, 0, 16, () => {
  /* jogos */
  { const x = 3.4, y = 18.65;
    blockRect(x, y, 2.6, 1.4); shadowBase(x, y, 2.6, 1.4, .2);
    S(x + y + 2, () => {
      for (const [lx, ly] of [[x + .2, y + .15], [x + 2.35, y + .15], [x + .2, y + 1.2], [x + 2.35, y + 1.2]]) box(lx, ly, .1, .1, 0, 11, '#2b2d33');
      box(x, y, 2.6, 1.4, 11, 1.5, '#1f5f8b', { top: '#2a77ad', ol: '#123a55' });
      line(P(x + .05, y + .7, 12.5), P(x + 2.55, y + .7, 12.5), '#ffffff'); line(P(x + 1.3, y + .05, 12.5), P(x + 1.3, y + 1.35, 12.5), '#ffffff');
      box(x + 1.27, y, .06, 1.4, 12.5, 3, '#e9e7e1', { top: '#ffffff', ol: '#8f8c86' });
      box(x + .5, y + .8, .3, .2, 12.5, .8, '#d9443a'); box(x + 2.1, y + .3, .3, .2, 12.5, .8, '#d9443a');
    });
    for (const [px, py, cc] of [[1.1, 17.3, '#3fb6c4'], [8, 21.6, '#B5F03F'], [1.2, 21.7, '#e9e7e1']]) { blockRect(px - .4, py - .4, .8, .8); makePuff(px, py, cc); }
    makePlant(7.8, 16.5, 2); }
  });
  for (const room of only('booth')) at(room, 31, 16, () => {
  /* cabines acústicas */
  [['#B5F03F', 32.4], ['#e8718d', 34.8], ['#4f8fe8', 37.2]].forEach(([cc, bx]) => {
    const by = 18.4; blockRect(bx, by, 1.4, 1.5); shadowBase(bx, by, 1.4, 1.5, .24);
    S(bx + by + 1.45, () => {
      box(bx, by, 1.4, 1.5, 0, 44, '#2b2d33', { top: '#3a3d45' });
      faceL(bx + .1, bx + 1.3, by + 1.5, 3, 40, (i, n) => (i < 2 || i > n - 3) ? '#1c1e24' : (i % 9 === 0 ? 'rgba(255,255,255,.35)' : mix(cc, '#ffffff', .55)));
      faceL(bx + .1, bx + 1.3, by + 1.5, 26, 27, '#1c1e24');
      faceR(bx + 1.4, by + .12, by + 1.38, 3, 40, (i, n) => (i < 2 || i > n - 3) ? '#1c1e24' : '#33363f');
      box(bx + 1.1, by + 1.45, .05, .05, 16, 8, '#c9ccd3');
    });
  });
  makePlant(31.4, 16.5, 0); makePlant(38.8, 21.8, 2);
  });
  /* salas dos times e de descanso: plantas, estante e puffs */
  for (const r of ROOMS) {
    const [x0, y0, x1, y1] = r.b;
    if (r.t === 'team' && r.d === 'dir') { makeBookshelf(x0 + .15, y0 + .6, 2.2, 30); makePlant(x1 - 1.2, y0 + .4, 2); makePlant(x0 + .4, y1 - 1.3, 0); }
    else if (r.t === 'team' && r.side === 'C') { makePlant(x0 + 9, y0 + .45, 2); makePlant(x0 + .4, y1 - 1.2, 0); makePlant(x1 - 1.1, y0 + .45, 1); }
    else if (r.t === 'team') { makePlant(x0 + .4, y0 + .4, 2); makePlant(x1 - 1.2, y1 - 1.3, 0); }
    else if (r.t === 'rest') {
      const PC = ['#B5F03F', '#e9e7e1', '#3fb6c4', '#e8718d', '#f2c14e', '#8b6fd6'];
      const spots = r.side === 'C' ? [[3, 3], [4.6, 4], [6.2, 2.9], [9.5, 3.4], [12.6, 2.9], [14.2, 4], [15.8, 3]] : [[3, 3], [4.6, 3.9], [6, 2.8]];
      spots.forEach(([px, py], k) => { blockRect(x0 + px - .4, y0 + py - .4, .8, .8); makePuff(x0 + px, y0 + py, PC[k % PC.length]); });
      makePlant(x0 + .4, y0 + .4, 1); makePlant(x1 - 1.2, y1 - 1.3, 2); if (r.side === 'C') makePlant(x0 + 9, y0 + .45, 0);
    }
  }
  /* corredores: uma planta em cada cruzamento */
  for (let k = 0; k < PLAN.R - 1; k++) for (const gx of [9.75, 30.25]) makePlant(gx - .5, PLAN.rows[k][1] + .25, 1);
  items.sort((a, b) => a.key - b.key);
}
const loungeSpots = [];
function makePuff(x, y, col) {
  shadowBase(x - .5, y - .45, 1, .9, .26);
  S(x + y - .25, () => { const [cx, cy] = P(x, y, 0); disc(cx - 5, cy - 6, 9, col, null, mix(col, '#ffffff', .4)); disc(cx + 5, cy - 6, 9, col, null, mix(col, '#ffffff', .4)); disc(cx, cy - 9, 10, mix(col, '#ffffff', .12), null, mix(col, '#ffffff', .5)); line([cx - 2, cy - 15], [cx + 2, cy - 15], mix(col, '#000000', .3)); });
}
function buildLounge() {
  /* TV, console e armário */
  blockRect(38, 12, 4, .6); shadowBase(38.4, 12.2, 3.6, .5, .26);
  S(38.4 + 12.7 + 1.8, () => {
    box(38.4, 12.2, 3.6, .5, 0, 9, '#2b2f44', { top: '#4a5070' });
    box(38.7, 12.45, 3.1, .14, 9, 17, '#10142a', { top: '#2a2f50' });
    faceL(38.8, 41.7, 12.59, 11, 24, (i, n) => mix('#5b3df0', '#2ad0f0', i / n));
    for (let z = 11; z < 17; z++) line(P(38.8, 12.59, z), P(41.7, 12.59, z), '#27307a');
    line(P(39.2, 12.59, 21), P(40.4, 12.59, 21), '#ffffff'); line(P(40.9, 12.59, 19), P(41.4, 12.59, 19), '#ffd84f'); line(P(39.3, 12.59, 14), P(39.5, 12.59, 14), '#ff5c6c'); line(P(41.0, 12.59, 14), P(41.2, 12.59, 14), '#4ade80');
    box(41.45, 12.3, .25, .3, 9, 12, '#f5f7fb', { ol: '#8a90a8' }); box(41.5, 12.3, .08, .3, 9, 12, '#151a2e');
    box(38.55, 12.3, .25, .2, 9, 3, '#e8718d');
  });
  /* sofá, segmentos do encosto com chaves próprias */
  shadowBase(38.45, 15.1, 3.6, .85, .22);
  S(40.25 + 15.3, () => { box(38.45, 15.1, 3.6, .5, 0, 8, '#e0643c', { top: '#f0875f' }); box(38.45, 15.1, .35, .85, 0, 14, '#c9512d'); box(41.7, 15.1, .35, .85, 0, 14, '#c9512d'); });
  [0, 1, 2].forEach(k => { const x0 = 38.45 + k * 1.2; S(x0 + .6 + 15.8, () => box(x0, 15.6, 1.2, .35, 8, 12, '#e0643c', { top: '#f0875f', ol: '#7a2e14' })); });
  /* mesa de centro */
  blockRect(39.4, 16.8, 1.7, .5); shadowBase(39.4, 16.8, 1.7, .5, .22);
  S(39.4 + 16.8 + .85, () => { box(39.4, 16.8, 1.7, .5, 0, 6, '#7a5230', { top: '#a9774a' }); box(39.6, 16.9, .3, .2, 6, 1, '#222733'); box(40.1, 16.95, .3, .15, 6, 1, '#222733'); box(40.7, 16.95, .15, .15, 6, 4, '#ffffff', { ol: '#8a90a8' }); box(39.95, 17.05, .3, .22, 6, 1, '#ffd84f'); });
  const PU = [[38.9, 18.0, '#2fb5a8'], [40.4, 18.4, '#e8718d'], [41.8, 18.0, '#f2c14e'], [39.6, 19.7, '#8b6fd6'], [41.2, 19.9, '#f08a4b']];
  for (const [x, y, c] of PU) makePuff(x, y, c);
  makePlant(42, 11, 2);
  T = bctx; { const [lx, ly] = P(40.2, 14.2, 0); const gr = bctx.createRadialGradient(lx, ly, 4, lx, ly, 110); gr.addColorStop(0, 'rgba(120,140,255,.28)'); gr.addColorStop(1, 'rgba(120,140,255,0)'); bctx.fillStyle = gr; bctx.fillRect(lx - 120, ly - 120, 240, 240); } T = ctx;
  for (const [x, y] of [[39.1, 15.35], [40.25, 15.35], [41.4, 15.35]]) loungeSpots.push({ x, y, tx: Math.floor(x), ty: 15, face: 'ne', pose: 'sit', taken: null });
  for (const [x, y] of PU) loungeSpots.push({ x, y, tx: Math.floor(x), ty: Math.floor(y), face: 'ne', pose: 'sit', taken: null });
  loungeSpots.push({ x: 39.3, y: 13.7, tx: 39, ty: 13, face: 'ne', pose: 'stand', taken: null }, { x: 41.2, y: 13.7, tx: 41, ty: 13, face: 'ne', pose: 'stand', taken: null });
}
O.loungeSpots = loungeSpots;

/* ---------- personagens ---------- */
const OL = '#2e2433', SPR = new Map();
function charSprite(L, dir, fr) {
  const key = L.id + dir + fr; if (SPR.has(key)) return SPR.get(key);
  const B = Array.from({ length: 26 }, () => new Array(18).fill(null));
  const f = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const ii = i + 1, jj = j + 1; if (ii >= 0 && ii < 18 && jj >= 0 && jj < 26) B[jj][ii] = c; } };
  const sk = L.skin, skS = mix(L.skin, '#000000', .16), hr = L.hair, hrS = mix(L.hair, '#000000', .3), hrH = mix(L.hair, '#ffffff', .28);
  const sh = L.shirt, shS = mix(L.shirt, '#000000', .2), shH = mix(L.shirt, '#ffffff', .16), pn = L.pants, pnS = mix(L.pants, '#000000', .22), SH = '#262330', G = '#3b3f58';
  const sw = (fr === 1) ? 1 : (fr === 2 ? -1 : 0);
  if (fr === 0) { f(5, 18, 3, 4, pn); f(8, 18, 3, 4, pnS); f(4, 22, 4, 2, SH); f(8, 22, 4, 2, SH); }
  else if (fr === 1) { f(5, 18, 3, 3, pn); f(8, 18, 3, 4, pnS); f(4, 21, 4, 2, SH); f(8, 22, 4, 2, SH); }
  else { f(5, 18, 3, 4, pn); f(8, 18, 3, 3, pnS); f(4, 22, 4, 2, SH); f(8, 21, 4, 2, SH); }
  if (L.style === 1 && dir === 'up') f(3, 10, 10, 6, hr);
  f(5, 11, 6, 1, sh); f(4, 12, 8, 6, sh); f(4, 12, 8, 1, shH); f(11, 12, 1, 6, shS); f(4, 17, 8, 1, shS);
  f(3, 12 + (sw > 0 ? 1 : 0), 1, 5, sh); f(12, 12 + (sw < 0 ? 1 : 0), 1, 5, shS);
  f(3, 17 + (sw > 0 ? 1 : 0), 1, 1, sk); f(12, 17 + (sw < 0 ? 1 : 0), 1, 1, sk);
  if (dir === 'down') { f(7, 11, 2, 1, sk); if (L.tie) { f(7, 12, 2, 1, '#7a1f2b'); f(7, 13, 2, 4, '#a32d3d'); } else { f(7, 12, 1, 5, L.accent); f(7, 16, 2, 2, '#f6f6fa'); } }
  const face = dir === 'down';
  f(4, 2, 8, 1, face ? sk : hr); f(3, 3, 10, 7, face ? sk : hr); f(4, 10, 8, 1, face ? sk : hr);
  if (face) {
    f(4, 2, 8, 1, hr); f(3, 3, 10, 2, hr); f(3, 5, 1, 3, hr); f(12, 5, 1, 3, hr); f(4, 5, 3, 1, hr); f(9, 5, 3, 1, hr); f(5, 2, 3, 1, hrH);
    if (L.style === 1) { f(2, 5, 2, 9, hr); f(12, 5, 2, 9, hr); f(2, 12, 2, 2, hrS); f(12, 12, 2, 2, hrS); }
    if (L.style === 2) { f(6, 0, 4, 2, hr); f(7, 0, 2, 1, hrH); }
    if (L.style === 3) { f(2, 1, 12, 5, hr); f(2, 5, 2, 4, hr); f(12, 5, 2, 4, hr); f(5, 1, 4, 1, hrH); }
    f(5, 7, 1, 2, OL); f(10, 7, 1, 2, OL); f(4, 9, 1, 1, mix(sk, '#ff7a7a', .45)); f(11, 9, 1, 1, mix(sk, '#ff7a7a', .45)); f(7, 9, 2, 1, skS);
    if (L.glasses) { f(4, 6, 3, 3, G); f(9, 6, 3, 3, G); f(7, 7, 2, 1, G); f(5, 7, 1, 1, '#eaf4ff'); f(10, 7, 1, 1, '#eaf4ff'); }
  } else {
    f(5, 2, 3, 1, hrH); f(3, 9, 10, 1, hrS); f(6, 10, 4, 1, skS);
    if (L.style === 1) { f(2, 5, 2, 9, hr); f(12, 5, 2, 9, hr); f(3, 10, 10, 5, hr); f(3, 14, 10, 1, hrS); }
    if (L.style === 2) { f(6, 0, 4, 2, hr); f(7, 0, 2, 1, hrH); }
    if (L.style === 3) { f(2, 1, 12, 8, hr); f(2, 8, 2, 3, hr); f(12, 8, 2, 3, hr); }
  }
  const s = document.createElement('canvas'); s.width = 18; s.height = 26; const g = s.getContext('2d');
  for (let j = 0; j < 26; j++) for (let i = 0; i < 18; i++) if (B[j][i]) { g.fillStyle = B[j][i]; g.fillRect(i, j, 1, 1); }
  g.fillStyle = OL;
  for (let j = 0; j < 26; j++) for (let i = 0; i < 18; i++) if (!B[j][i] && ((j > 0 && B[j - 1][i]) || (j < 25 && B[j + 1][i]) || (i > 0 && B[j][i - 1]) || (i < 17 && B[j][i + 1]))) g.fillRect(i, j, 1, 1);
  SPR.set(key, s); return s;
}

/* ---------- rótulos ---------- */
function addLabel(text, color, x, y, z, side, fs) {
  const [sx, sy] = P(x, y, z), el = document.createElement('div');
  el.className = 'lbl ' + side; el.textContent = text; el.style.color = color; el.style.left = sx + 'px'; el.style.top = sy + 'px'; if (fs) el.style.fontSize = fs + 'px';
  document.getElementById('labels').appendChild(el);
}
const FT = document.createElement('canvas'); FT.width = CW; FT.height = CH;
function splitLabel(t) { if (t.length <= 13 || !t.includes(' ')) return [t.slice(0, 22)]; const w = t.split(' '); let best = 1, bd = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - t.length / 2); if (d < bd) { bd = d; best = i; } } return [w.slice(0, best).join(' ').slice(0, 18), w.slice(best).join(' ').slice(0, 18)]; }
function buildLabels() {
  const g = FT.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH);
  const L = [];
  for (const r of ROOMS) {
    if (r.t === 'hub') continue;
    const col = roomColor(r), lines = r.lbl || splitLabel(DEPTS[r.d].name.toUpperCase()), cx = (r.b[0] + r.b[2]) / 2;
    lines.forEach((t, k) => L.push([t, cx, r.b[3] - (r.b[3] >= H ? 1.25 : 1.6) - (lines.length - 1 - k) * .8, r.t === 'meet' ? '#f4f3ef' : mix(col, '#000000', .38), r.t === 'meet' ? '#2b2d33' : mix(col, '#ffffff', .7)]));
  }
  for (const r of ROOMS) if (r.t === 'hub') L.push(['CAFÉ', r.b[0] + 2.9, r.b[1] + 4.9, '#2b2d33', '#efebe4'], ['LOUNGE', r.b[0] + 15.1, r.b[1] + 4.9, '#2b2d33', '#efebe4']);
  g.save(); g.setTransform(1, .5, -1, .5, OX, OY); g.textBaseline = 'top'; g.textAlign = 'center';
  g.font = '800 11px "JetBrains Mono",monospace'; try { g.letterSpacing = '1px'; } catch (e) { }
  for (const [t, x, y, c, o] of L) {
    g.fillStyle = o; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) g.fillText(t, x * 16 + ox, y * 16 + oy);
    g.fillStyle = c; g.fillText(t, x * 16, y * 16);
  }
  g.restore();
}
if (document.fonts && document.fonts.load) document.fonts.load('800 15px "JetBrains Mono"').then(buildLabels).catch(() => { });

/* ---------- movimento ---------- */
O.walk = function (a, dest, cb) {
  const p = findPath(Math.floor(a.x), Math.floor(a.y), dest.tx, dest.ty);
  a.cb = cb || null; a.dest = dest; a.pose = 'stand'; a.away = true;
  if (!p) { arrive(a); return false; }
  a.path = p; if (!p.length) arrive(a);
  return true;
};
function arrive(a) {
  const d = a.dest; a.path = [];
  if (d) { a.x = d.x; a.y = d.y; a.face = d.face || a.face; a.pose = d.pose || 'stand'; a.away = !d.home; }
  const cb = a.cb; a.cb = null; if (cb) cb(a);
}
O.goHome = function (a, cb) { O.walk(a, { x: a.seat.x, y: a.seat.y, tx: a.seat.tx, ty: a.seat.ty, face: a.seat.face || 'ne', pose: 'sit', home: true }, cb); };
function stepAgent(a, dt) {
  if (!a.path || !a.path.length) return;
  let rem = 2.7 * dt;
  while (rem > 0 && a.path.length) {
    const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, dist = Math.hypot(dx, dy);
    if (dist > .001) { if (Math.abs(dx) > Math.abs(dy)) a.face = dx > 0 ? 'se' : 'nw'; else a.face = dy > 0 ? 'sw' : 'ne'; }
    if (dist <= rem) { a.x = tx; a.y = ty; a.path.shift(); rem -= dist; } else { a.x += dx / dist * rem; a.y += dy / dist * rem; rem = 0; }
  }
  if (!a.path.length) arrive(a);
}

/* ---------- render ---------- */
const SCOL = { idle: '#8b90b0', working: '#4ade80', blocked: '#ff5c6c', approval: '#fbbf24', meeting: '#7aa2ff' };
const GLYPH = { '?': ['XXX', '..X', '.X.', '...', '.X.'], '!': ['.X.', '.X.', '.X.', '...', '.X.'] };
const pills = new Map();
function pill(name) {
  let p = pills.get(name); if (p) return p;
  const m = document.createElement('canvas').getContext('2d'); m.font = '600 9px "JetBrains Mono",monospace';
  const w = Math.ceil(m.measureText(name).width) + 16, h = 15, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = 'rgba(18,20,38,.88)'; g.beginPath(); g.roundRect(0, 0, w, h, 5); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.beginPath(); g.roundRect(.5, .5, w - 1, h - 1, 4.5, 4.5); g.stroke();
  g.font = '600 9px "JetBrains Mono",monospace'; g.fillStyle = '#f4f5ff'; g.textBaseline = 'middle'; g.fillText(name, 13, h / 2 + 1);
  p = { c, w, h }; pills.set(name, p); return p;
}
if (document.fonts && document.fonts.load) document.fonts.load('600 9px "JetBrains Mono"').then(() => pills.clear()).catch(() => { });
function bubble(cx, y, gl, col, bob) {
  const x = cx - 8, yy = y - bob, Q = (a, b, w, h, c) => R(a, b, w, h, c);
  Q(x + 2, yy, 14, 2, OL); Q(x, yy + 2, 18, 14, OL); Q(x + 2, yy + 16, 14, 2, OL); Q(x + 6, yy + 18, 6, 2, OL); Q(x + 8, yy + 20, 2, 2, OL);
  Q(x + 2, yy + 2, 14, 14, '#ffffff'); Q(x + 4, yy + 16, 10, 2, '#ffffff'); Q(x + 8, yy + 18, 2, 2, '#ffffff');
  const G = GLYPH[gl]; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (G[j][i] === 'X') Q(x + 6 + i * 2, yy + 4 + j * 2, 2, 2, col);
}
/* balão de fala de quem está trabalhando: lâmpada acesa + nome + o que está fazendo */
const says = new Map();
const BULB = ['.XXX.', 'XYYYX', 'XYYYX', 'XYYYX', '.XYX.', '.ooo.', '.ooo.'];
function sayBubble(name, text, col, lit) {
  const key = name + '|' + text + '|' + col + '|' + lit; let b = says.get(key); if (b) return b;
  if (says.size > 300) says.clear();
  const F1 = '800 8px "JetBrains Mono",monospace', F2 = '500 9px "JetBrains Mono",monospace', MAXW = 210, MAXL = 3;
  const m = document.createElement('canvas').getContext('2d');
  /* quebra em até 3 linhas; o que sobrar vira reticências (o texto inteiro aparece ao clicar no boneco) */
  m.font = F2; const lines = []; let rest = String(text).trim();
  while (rest && lines.length < MAXL) {
    if (m.measureText(rest).width <= MAXW) { lines.push(rest); rest = ''; break; }
    let cut = rest.length; while (cut > 1 && m.measureText(rest.slice(0, cut)).width > MAXW) cut--;
    const sp = rest.lastIndexOf(' ', cut); if (sp > cut * .5) cut = sp;
    lines.push(rest.slice(0, cut).trimEnd()); rest = rest.slice(cut).trimStart();
  }
  if (rest) { let s = lines[lines.length - 1]; while (s.length > 1 && m.measureText(s + '…').width > MAXW) s = s.slice(0, -1); lines[lines.length - 1] = s.trimEnd() + '…'; }
  const tw = Math.max(...lines.map(l => m.measureText(l).width)); m.font = F1; const nw = m.measureText(name.toUpperCase()).width;
  const w = Math.ceil(Math.max(tw, nw)) + 29, h = 27 + 11 * (lines.length - 1), c = document.createElement('canvas'); c.width = w; c.height = h + 5; const g = c.getContext('2d');
  g.fillStyle = '#1b1e33'; g.beginPath(); g.roundRect(0, 0, w, h, 6); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, 5); g.fill();
  const tx = Math.round(w / 2); g.fillStyle = '#1b1e33'; g.fillRect(tx - 3, h - 1, 7, 2); g.fillRect(tx - 2, h + 1, 5, 2); g.fillRect(tx - 1, h + 3, 3, 2);
  g.fillStyle = '#ffffff'; g.fillRect(tx - 2, h - 2, 5, 2); g.fillRect(tx - 1, h, 3, 2); g.fillRect(tx, h + 2, 1, 1);
  const on = lit ? '#ffd23f' : '#ffe58a';
  if (lit) { g.fillStyle = 'rgba(255,210,63,.3)'; g.beginPath(); g.arc(11, 11, 9, 0, Math.PI * 2); g.fill(); }
  for (let j = 0; j < BULB.length; j++) for (let i = 0; i < 5; i++) { const ch = BULB[j][i]; if (ch === '.') continue; g.fillStyle = ch === 'X' ? '#b8860b' : ch === 'Y' ? on : '#8a90a8'; g.fillRect(6 + i * 2, 6 + j * 2, 2, 2); }
  g.textBaseline = 'alphabetic'; g.font = F1; g.fillStyle = col; g.fillText(name.toUpperCase(), 21, 11);
  g.font = F2; g.fillStyle = '#1b1e33'; lines.forEach((l, k) => g.fillText(l, 21, 22 + 11 * k));
  b = { c, w, h: h + 5 }; says.set(key, b); return b;
}
if (document.fonts && document.fonts.load) document.fonts.load('800 8px "JetBrains Mono"').then(() => says.clear()).catch(() => { });
O.hover = null; O.selected = null; O.showNames = false; O.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dyn = [], SIT = 6;
function foot(a) { const [sx, sy] = P(a.x, a.y, a.z || 0); return [sx, sy - (a.pose === 'sit' ? SIT : 0)]; }
function drawScreen(d, t) {
  if (d.flip) return;
  const a = d.agent, on = a.status === 'working' && !a.away && a.pose === 'sit', bl = a.status === 'blocked' && !a.away;
  const A = P(d.x + .46, d.y + .26, d.z || 0), n = P(d.x + 1.54, d.y + .26)[0] - A[0];
  for (let i = 0; i < n; i++) {
    const top = A[1] + Math.round(i / 2) - 29;
    for (let j = 0; j < 10; j++) {
      let c;
      if (on) {
        const r = rnd(j, Math.floor(t / 400) + (a.id | 0) * 3, 11), len = 3 + r * (n - 5);
        c = (j === 0) ? '#26304f' : (i > 2 + len || i < 2 ? '#0c1226' : (j % 4 === 1 ? '#f1f3ff' : (j % 3 === 0 ? mix(d.color, '#ffffff', .3) : d.color)));
        if (O.reduced) c = j % 2 ? d.color : '#0c1226';
      } else if (bl) c = (i + j) % 7 === 0 ? '#7a2434' : '#4a1822'; else c = ((i + j) % 11 === 0) ? '#1d2545' : '#10172f';
      R(A[0] + i, top + j, 1, 1, c);
    }
  }
  if (on) R(A[0] + 2, A[1] - 30 + Math.round(2 / 2), n - 4, 1, 'rgba(190,225,255,.5)');
}
function drawAgent(a, t) {
  const [sx, sy] = P(a.x, a.y, a.z || 0), walking = a.path && a.path.length > 0, sit = a.pose === 'sit' && !walking;
  const front = a.face === 'se' || a.face === 'sw', flip = a.face === 'sw' || a.face === 'nw';
  let fr = 0, bob = 0;
  if (walking) { const ph = Math.floor(t / 140) % 4; fr = ph === 1 ? 1 : (ph === 3 ? 2 : 0); bob = (ph & 1) ? -1 : 0; }
  else if (a.status === 'working' && sit && !O.reduced && (Math.floor(t / 380 + (a.id | 0)) & 1)) bob = 1;
  const hov = a === O.hover || a === O.selected;
  if (!sit) { R(sx - 7, sy - 1, 14, 3, 'rgba(30,18,40,.3)'); R(sx - 5, sy - 2, 10, 1, 'rgba(30,18,40,.2)'); if (hov) { R(sx - 12, sy - 1, 24, 1, 'rgba(169,154,240,.85)'); R(sx - 10, sy, 20, 1, 'rgba(169,154,240,.85)'); R(sx - 7, sy + 1, 14, 1, 'rgba(169,154,240,.6)'); } }
  const spr = charSprite(a.look, front ? 'down' : 'up', fr), y0 = sy - 25 - (sit ? SIT : 0) + bob, x0 = sx - 9, sh = sit ? 20 : 26;
  if (flip) { ctx.save(); ctx.translate(sx, 0); ctx.scale(-1, 1); ctx.drawImage(spr, 0, 0, 18, sh, -9, y0, 18, sh); ctx.restore(); }
  else ctx.drawImage(spr, 0, 0, 18, sh, x0, y0, 18, sh);
}
/* ---------- luz ao longo do dia ---------- */
/* hora, tom do ambiente, céu, sol (0 a 1), lâmpadas (0 a 1) */
const DAY = [
  [0, '#5a66c4', '#1b2450', 0, 1], [5, '#5a66c4', '#1b2450', 0, 1],
  [6, '#c7b3cc', '#f0a39c', .25, .7], [7.5, '#ffeccb', '#ffe0b4', .8, .15],
  [10, '#ffffff', '#ffffff', 1, 0], [15, '#ffffff', '#ffffff', 1, 0],
  [16.5, '#ffe2b4', '#ffd294', .9, .2], [17.8, '#ffc08e', '#ff8a55', .6, .6],
  [18.8, '#a893c6', '#6b5aa6', .1, .9], [20, '#5a66c4', '#1b2450', 0, 1], [24, '#5a66c4', '#1b2450', 0, 1]];
const skyCv = mkCv(), beamCv = mkCv(), ambCv = mkCv(), glowCv = mkCv(), lampCv = mkCv(), cityCv = mkCv();
const LAMPS = [];
for (const r of ROOMS) { const [x0, y0] = r.b; if (r.t === 'meet') LAMPS.push([x0 + 3.4, y0 + 3.5], [x0 + 5.6, y0 + 3.5]); else if (r.t === 'hub') LAMPS.push([x0 + 3.5, y0 + 3], [x0 + 9.5, y0 + 3], [x0 + 15.5, y0 + 3]); else if (r.t !== 'team') { LAMPS.push([x0 + 4.5, y0 + 3.5]); if (r.side === 'C') LAMPS.push([x0 + 14.5, y0 + 3.5]); } }
const CORR = PLAN.rows.slice(0, -1).map(q => q[1] + .75);
for (const r of ROOMS) if (r.benches) for (const [cx, cy, n] of r.benches) for (let i = 0; i < n; i++) LAMPS.push([cx - n + 1 + 2 * i, cy]);
const LZ = 44, ABJ = [], FLOORL = [], SPOTS = [], SCON = [], roomCv = mkCv();
let lightReady = false, lastH = -9, AMB = '#ffffff', LAMP = 0;
{ const q = new URLSearchParams(location.search).get('hora'); O.hourFix = q !== null && q !== '' && isFinite(+q) ? +q : null; }
O.setHour = h => { O.hourFix = h == null ? null : +h; lastH = -9; };
const hourNow = () => { if (O.hourFix != null) return ((O.hourFix % 24) + 24) % 24; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
function buildLamps() {
  const g = lampCv.getContext('2d'), w = glowCv.getContext('2d'), c = cityCv.getContext('2d');
  LAMPS.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  for (const [x, y] of LAMPS) {
    const [px, py] = P(x, y, LZ), [fx, fy] = P(x, y, 0);
    g.fillStyle = 'rgba(40,42,50,.55)'; g.fillRect(px, py - 26, 1, 22);
    g.fillStyle = '#2b2d33'; g.fillRect(px - 1, py - 4, 3, 1); g.fillRect(px - 2, py - 3, 5, 1); g.fillRect(px - 3, py - 2, 7, 2);
    g.fillStyle = '#ffd36b'; g.fillRect(px - 2, py, 5, 1); g.fillStyle = '#fff1b8'; g.fillRect(px - 1, py, 3, 1);
    w.save(); w.translate(fx, fy); w.scale(1, .5);
    let gr = w.createRadialGradient(0, 0, 2, 0, 0, 46); gr.addColorStop(0, 'rgba(255,190,96,.50)'); gr.addColorStop(.6, 'rgba(255,176,80,.18)'); gr.addColorStop(1, 'rgba(255,170,70,0)');
    w.fillStyle = gr; w.fillRect(-46, -46, 92, 92); w.restore();
    gr = w.createRadialGradient(px + .5, py + 1, 0, px + .5, py + 1, 10); gr.addColorStop(0, 'rgba(255,226,150,.75)'); gr.addColorStop(1, 'rgba(255,200,110,0)');
    w.fillStyle = gr; w.fillRect(px - 10, py - 9, 21, 21);
  }
  /* balizadores embutidos no piso dos corredores e arandelas nas paredes do fundo */
  for (const cx of [9.75, 30.25]) for (let y = 1.5; y < H; y += 3) SPOTS.push([cx, y]);
  for (const cy of CORR) for (let x = 1.5; x < W; x += 3) SPOTS.push([x, cy]);
  for (const x of [9.75, 15.65, 20.35, 25.05, 30.25, 35.65]) SCON.push(P(x, 0, 36));
  for (const y of CORR) SCON.push(P(0, y, 36));
  const halo = (px, py, r, a) => { const gr = w.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(255,228,150,' + a + ')'); gr.addColorStop(1, 'rgba(255,190,100,0)'); w.fillStyle = gr; w.fillRect(px - r, py - r, 2 * r, 2 * r); };
  const pool = (px, py, r, a) => { w.save(); w.translate(px, py); w.scale(1, .5); const gr = w.createRadialGradient(0, 0, 1, 0, 0, r); gr.addColorStop(0, 'rgba(255,196,104,' + a + ')'); gr.addColorStop(1, 'rgba(255,170,70,0)'); w.fillStyle = gr; w.fillRect(-r, -r, 2 * r, 2 * r); w.restore(); };
  for (const [x, y] of SPOTS) { const [px, py] = P(x, y, 0); pool(px, py, 34, .95); pool(px, py, 14, .9); w.fillStyle = '#fff6cc'; w.fillRect(px - 2, py - 1, 4, 2); }
  for (const [x, y] of FLOORL) { const [px, py] = P(x, y, 0); pool(px, py, 34, .42); halo(px + .5, py - 27, 13, .8); }
  for (const [px, py] of SCON) { g.fillStyle = '#2b2d33'; g.fillRect(px - 1, py - 1, 3, 1); g.fillStyle = '#ffd36b'; g.fillRect(px - 2, py, 5, 6); g.fillStyle = '#fff1b8'; g.fillRect(px - 1, py + 1, 3, 4); halo(px + .5, py + 3, 30, .95); halo(px + .5, py + 3, 12, 1); halo(px + .5, py + 16, 22, .5); }
  for (const [x, y] of ABJ) {
    const [px, py] = P(x, y, 14);
    w.save(); w.translate(px, py); w.scale(1, .5);
    let gr = w.createRadialGradient(0, 0, 1, 0, 0, 22); gr.addColorStop(0, 'rgba(255,196,104,.55)'); gr.addColorStop(1, 'rgba(255,170,70,0)');
    w.fillStyle = gr; w.fillRect(-22, -22, 44, 44); w.restore();
    gr = w.createRadialGradient(px + .5, py - 6, 0, px + .5, py - 6, 9); gr.addColorStop(0, 'rgba(255,232,160,.85)'); gr.addColorStop(1, 'rgba(255,200,110,0)');
    w.fillStyle = gr; w.fillRect(px - 9, py - 15, 19, 19);
  }
  /* luz quente dentro das salas: o piso de cada sala, esticado para cima até a altura das divisórias (ou da parede) */
  { const q = roomCv.getContext('2d');
    /* as duas paredes do fundo inteiras, para não sobrar recorte azul entre as salas */
    /* piso inteiro (corredores incluídos), um pouco menos quente que as salas */
    { const A = P(0, H), B = P(W, H), C = P(W, 0), D = P(0, 0); q.fillStyle = '#f2bd8c'; q.beginPath(); q.moveTo(A[0], A[1]); q.lineTo(B[0], B[1]); q.lineTo(C[0], C[1]); q.lineTo(C[0], C[1] - 27); q.lineTo(D[0], D[1] - 27); q.lineTo(A[0], A[1] - 27); q.closePath(); q.fill(); }
    q.fillStyle = '#ffd29a';
    for (const pts of [[P(0, 0, 0), P(W, 0, 0), P(W, 0, WALL + 2), P(0, 0, WALL + 2)], [P(0, 0, 0), P(0, H, 0), P(0, H, WALL + 2), P(0, 0, WALL + 2)]]) { q.beginPath(); pts.forEach((v, i) => i ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); q.closePath(); q.fill(); }
    for (const r of ROOMS) {
      const [x0, y0, x1, y1] = r.b, hh = 27;
      q.fillStyle = r.t === 'team' || r.d === 'meet' ? '#ffd29a' : '#fbc890';
      const A = P(x0, y1), B = P(x1, y1), C = P(x1, y0), D = P(x0, y0);
      q.beginPath(); q.moveTo(A[0], A[1]); q.lineTo(B[0], B[1]); q.lineTo(C[0], C[1]); q.lineTo(C[0], C[1] - hh); q.lineTo(D[0], D[1] - hh); q.lineTo(A[0], A[1] - hh); q.closePath(); q.fill();
    } }
  c.fillStyle = '#ffe9a8'; c.fillRect(0, 0, CW, CH); c.globalCompositeOperation = 'destination-in'; c.drawImage(cityM, 0, 0);
}
function updateLight() {
  const h = hourNow(); if (lightReady && Math.abs(h - lastH) < 1 / 120) return;
  if (!lightReady) { buildLamps(); lightReady = true; }
  lastH = h;
  let k = 0; while (k < DAY.length - 2 && h >= DAY[k + 1][0]) k++;
  const A = DAY[k], B = DAY[k + 1], t = Math.max(0, Math.min(1, (h - A[0]) / (B[0] - A[0])));
  AMB = mix(A[1], B[1], t); LAMP = A[4] + (B[4] - A[4]) * t;
  const sun = A[3] + (B[3] - A[3]) * t;
  let g = skyCv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, CW, CH); g.fillStyle = mix(A[2], B[2], t); g.fillRect(0, 0, CW, CH); g.globalCompositeOperation = 'destination-in'; g.drawImage(skyM, 0, 0);
  g = beamCv.getContext('2d'); g.clearRect(0, 0, CW, CH);
  if (sun > .02) {
    const cc = rgb(mix('#ffae66', '#fff7ce', sun)), col = 'rgba(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ',' + (.08 + .12 * sun).toFixed(3) + ')';
    const u = Math.max(0, Math.min(1, (h - 6) / 12.5)), sk = -4 + 10 * u, len = Math.min(12, 6.5 + 5 * Math.abs(u - .5) * 2);
    const mx = v => Math.max(0, Math.min(W, v)), my = v => Math.max(0, Math.min(H, v));
    T = g;
    for (const [a, b] of WINDOWS) for (let n = 0; n < 2; n++) { const s0 = n * (b - a) * .5, w = (b - a) * .38; poly([P(mx(a + s0), 0), P(mx(a + s0 + w), 0), P(mx(a + s0 + w + sk), len), P(mx(a + s0 + sk), len)], col); }
    for (const r of ROOMS) if (r.side === 'L' && r.row > 0 && r.d !== 'dir') for (let n = 0; n < 2; n++) { const a = r.b[1] + .8 + n * 2.7, w = 2.05, s2 = sk * .35; poly([P(0, my(a)), P(0, my(a + w)), P(len * .8, my(a + w + s2)), P(len * .8, my(a + s2))], col); }
    T = ctx;
  }
}
function lightUnder() {
  updateLight();
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(skyCv, 0, 0); ctx.globalCompositeOperation = 'source-over';
  if (LAMP > .05) { ctx.globalAlpha = LAMP; ctx.drawImage(cityCv, 0, 0); ctx.globalAlpha = 1; }
  ctx.drawImage(beamCv, 0, 0);
}
function lightOver() {
  ctx.drawImage(lampCv, 0, 0);
  if (AMB !== '#ffffff' || LAMP > .01) {
    const g = ambCv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, CW, CH); g.fillStyle = AMB; g.fillRect(0, 0, CW, CH); g.globalAlpha = LAMP; g.drawImage(roomCv, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(cv, 0, 0);
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(ambCv, 0, 0); ctx.globalCompositeOperation = 'source-over';
  }
  const a = .12 + .88 * LAMP; ctx.globalAlpha = a; ctx.globalCompositeOperation = 'screen'; ctx.drawImage(glowCv, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
O.render = function (t) {
  ctx.clearRect(0, 0, CW, CH); ctx.drawImage(base, 0, 0); lightUnder(); ctx.drawImage(FT, 0, 0);
  if (!boardCv) buildBoard();
  ctx.drawImage(boardCv, boardPos[0], boardPos[1]);
  dyn.length = 0;
  for (const it of items) dyn.push(it);
  for (const d of desks) dyn.push({ key: d.key, scr: d });
  for (const a of agents) { if (a.slot && !a.sid) continue; a.key = a.x + a.y + .001 * a.id; dyn.push({ key: a.key, ag: a }); }
  dyn.sort((p, q) => p.key - q.key);
  for (const it of dyn) { if (it.c) ctx.drawImage(it.c, it.x, it.y); else if (it.scr) drawScreen(it.scr, t); else drawAgent(it.ag, t); }
  lightOver();
  for (const a of agents) {
    if (a.slot && !a.sid) continue;
    const [sx, sy] = foot(a), hov = a === O.hover || a === O.selected; let top = sy - 33;
    if (O.showNames || hov || a.status === 'blocked' || a.status === 'approval') {
      const p = pill(a.name), x = sx - Math.round(p.w / 2), y = top - 14;
      ctx.drawImage(p.c, x, y); R(x + 5, y + 5, 5, 5, a.isBoss ? '#ffffff' : SCOL[a.status || 'idle']);
      if (hov) { ctx.strokeStyle = '#a99af0'; ctx.lineWidth = 1.5; ctx.strokeRect(x + .5, y + .5, p.w - 1, p.h - 1); }
      top = y - 3;
    }
    const bob = O.reduced ? 0 : (Math.floor(t / 400) & 1) * 2;
    if (a.status === 'blocked') bubble(sx, top - 22, '?', '#e0334a', bob);
    else if (a.status === 'approval' && !(a.path && a.path.length)) bubble(sx, top - 22, '!', '#e69a00', bob);
    else if (a.status === 'working' && a.say) talk.push({ a, sx, top });
  }
  /* balões de fala por último, de trás para a frente, para o da frente ficar por cima */
  talk.sort((p, q) => p.top - q.top);
  const lit = O.reduced || (Math.floor(t / 600) & 1) === 0;
  const placed = [];
  for (let k = talk.length - 1; k >= 0; k--) {   /* posiciona do da frente para o de trás; quem encavala sobe */
    const { a, sx, top } = talk[k];
    const b = sayBubble(a.title || a.name, a.say, a.isBoss ? '#5a3fb8' : mix(a.color, '#000000', .25), lit);
    const x = Math.max(2, Math.min(CW - b.w - 2, sx - Math.round(b.w / 2))); let y = top - b.h - 1;
    for (let moved = true, n = 0; moved && n < 8; n++) { moved = false; for (const r of placed) if (x < r.x + r.w + 2 && x + b.w + 2 > r.x && y < r.y + r.h - 3 && y + b.h - 3 > r.y) { y = r.y - b.h + 3; moved = true; } }
    placed.push({ x, y, w: b.w, h: b.h, b });
  }
  for (let k = placed.length - 1; k >= 0; k--) ctx.drawImage(placed[k].b.c, placed[k].x, placed[k].y);
  talk.length = 0;
};
const talk = [];
O.step = function (dt) { for (const a of agents) stepAgent(a, dt); };
/* ---------- quadro branco de rotinas (parede esquerda da sala de reunião) ---------- */
const BOARD = { y0: 1.3, y1: 5.3, z0: 29, z1: 53 };
const F35 = {
  A: '.X.X.XXXXX.XX.X', I: 'XXX.X..X..X.XXX', N: 'XX.X.XX.XX.XX.X', O: 'XXXX.XX.XX.XXXX', R: 'XX.X.XXX.X.XX.X', S: 'XXXX..XXX..XXXX', T: 'XXX.X..X..X..X.',
  '0': 'XXXX.XX.XX.XXXX', '1': '.X.XX..X..X.XXX', '2': 'XX...X.X.X..XXX', '3': 'XX...X.X...XXX.', '4': 'X.XX.XXXX..X..X', '5': 'XXXX..XX...XXX.', '6': '.XXX..XXXX.XXXX', '7': 'XXX..X.X..X..X.', '8': 'XXXX.XXXXX.XXXX', '9': 'XXXX.XXXX..XXX.', ':': '....X.....X....', '+': '....X.XXX.X....', '-': '......XXX......'
};
let boardTasks = [], boardCv = null, boardPos = null;
function buildBoard() {
  const TW = Math.round((BOARD.y1 - BOARD.y0) * 16), TH = BOARD.z1 - BOARD.z0;
  const tex = Array.from({ length: TH }, () => new Array(TW).fill(null));
  const put = (t, r, c) => { if (t >= 0 && t < TW && r >= 0 && r < TH) tex[r][t] = c; };
  for (let r = 0; r < TH; r++) for (let t = 0; t < TW; t++) put(t, r, (t === 0 || t === TW - 1 || r === 0 || r === TH - 1) ? '#8d96aa' : (r === TH - 2 ? '#c9cfdb' : '#f6f8fb'));
  put(5, TH - 2, '#e0334a'); put(6, TH - 2, '#e0334a'); put(9, TH - 2, '#2f6fd6'); put(10, TH - 2, '#2f6fd6');   /* canetas na bandeja */
  const txt = (s, t, r, c) => { for (const ch of s) { const g = F35[ch]; if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === 'X') put(t + i, r + j, c); t += 4; } return t; };
  txt('ROTINAS', 3, 2, '#33415f');
  const act = boardTasks.filter(x => x.enabled).sort((a, b) => (b.running - a.running) || String(a.next || '9').localeCompare(String(b.next || '9')));
  act.slice(0, 2).forEach((x, k) => {
    const r = 9 + k * 6, d = x.next ? new Date(x.next) : null;
    const col = x.running ? '#22b455' : '#2f6fd6';
    put(3, r + 1, col); put(4, r + 1, col); put(3, r + 2, col); put(4, r + 2, col);
    let t = txt(d ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '--:--', 7, r, '#33415f');
    const ink = x.running ? '#22b455' : (O.DEPTS && O.DEPTS[x.dept] ? O.DEPTS[x.dept].color : '#e8718d');
    const len = Math.min(TW - t - 3, 10 + (x.title.length % 14));
    for (let i = 0; i < len; i++) put(t + 1 + i, r + 2 + ((i * 7) % 5 === 0 ? -1 : 0), ink);
  });
  if (act.length > 2) txt('+' + (act.length - 2), TW - 12, 21, '#33415f');
  /* projeta na parede x=0, como a base faz pixel a pixel */
  const px = [];
  let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
  for (let t = 0; t < TW; t++) {
    const i = Math.round(BOARD.y1 * 16) - 1 - t, sx = OX - i - 1, b = OY + Math.floor((i + .5) / 2);
    for (let r = 0; r < TH; r++) { const z = BOARD.z1 - 1 - r, sy = b - z - 1; px.push([sx, sy, tex[r][t]]); mnx = Math.min(mnx, sx); mny = Math.min(mny, sy); mxx = Math.max(mxx, sx); mxy = Math.max(mxy, sy); }
  }
  const cv = document.createElement('canvas'); cv.width = mxx - mnx + 1; cv.height = mxy - mny + 1; const g = cv.getContext('2d');
  for (const [x, y, c] of px) if (c) { g.fillStyle = c; g.fillRect(x - mnx, y - mny, 1, 1); }
  boardCv = cv; boardPos = [mnx, mny];
}
O.setBoard = function (tasks) { boardTasks = (tasks || []).map(t => Object.assign({}, t, { dept: (agents.find(a => a.name === t.owner) || {}).dept })); buildBoard(); };
O.pickBoard = function (wx, wy) { return !!boardCv && wx >= boardPos[0] && wx < boardPos[0] + boardCv.width && wy >= boardPos[1] && wy < boardPos[1] + boardCv.height; };

O.pick = function (wx, wy) {
  let best = null;
  for (const a of agents) { if (a.slot && !a.sid) continue; const [sx, sy] = foot(a); if (wx >= sx - 10 && wx <= sx + 10 && wy >= sy - 34 && wy <= sy + 4 && (!best || a.key > best.key)) best = a; }
  return best;
};
O.project = P; O.agents = agents; O.boss = boss; O.seats = seats;
{ const r = ROOMS.find(q => q.d === 'dir'), x0 = r.b[0], ty = Math.floor(r.b[3] - .09), sp = [[x0 + 4, ty], [x0 + 5, ty]];
  sp.push(PLAN.strip ? [x0 + 6, Math.floor(r.b[3] + .9)] : [x0 + 4, Math.floor(PLAN.rows[r.row + 1][0] - .09)]);
  O.bossVisitSpots = sp.map(([tx, t2]) => ({ x: tx + .5, y: t2 + .5, tx, ty: t2 })); }

buildBase(); buildFurniture(); buildLabels();
})();

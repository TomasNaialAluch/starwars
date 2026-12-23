const $ = id => document.getElementById(id), cv = $('c'), x = cv.getContext('2d');
const POR_PARTIDA = 10, SEGUNDOS = 20, VEL_CORTE = 420, LARGO_CORTE = 42;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const azar = (a, b) => a + Math.random() * (b - a);
const mezclar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PAPEL = [['#d42a48', '#a31a37', '#fff1e6'], ['#0f8a8f', '#0a6469', '#ffd9d2'], ['#f0705a', '#c44f3e', '#fff'], ['#6c3a78', '#4c2557', '#bdf5f0']];

const G = { fase: 'inicio', i: 0, vidas: 3, pts: 0, racha: 0, bien: 0, t: 0, lista: [], regalos: [], q: null };
let W, H, D, frente, rodador, trineo, tropas = [], tiros = [], golpes = [], proximo = 0, fondo, monte, espada, L, reposo, mitades = [], chispas = [], estela = [], copos = [];
const E = { x: 0, y: 0, a: 2.9, va: 0, tx: 0, ty: 0, mano: false, gracia: 0, punta: null, vx: 0, aviso: 0 };

/* ---------- sonido, todo sintetizado ---------- */
let ac, sonido = true;
function audio() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }
function nota(f, t = 0, dur = .5, vol = .12, tipo = 'sine') {
  if (!ac || !sonido) return;
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + dur);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + dur);
}
function soplido() {
  if (!ac || !sonido) return;
  const n = ac.sampleRate * .16 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = .22; s.connect(f).connect(g).connect(ac.destination); s.start();
}
const campanas = () => [1047, 1319, 1568, 2093].forEach((f, i) => { nota(f, i * .07, .7, .09); nota(f * 2.76, i * .07, .25, .02); });
const error = () => { nota(196, 0, .3, .14, 'triangle'); nota(147, .14, .5, .14, 'triangle'); };

/* ---------- dibujos hechos una sola vez ---------- */
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); const g = c.getContext('2d'); g.scale(D, D); f(g); c.w = w; c.h = h; return c; }
function loma(g, y, alto, fase, c1, c2) {
  const d = g.createLinearGradient(0, y - alto, 0, y + alto * 3); d.addColorStop(0, c1); d.addColorStop(1, c2);
  g.fillStyle = d; g.beginPath(); g.moveTo(0, H);
  for (let i = 0; i <= W + 12; i += 12) g.lineTo(i, y + Math.sin(i / Math.max(W, 420) * 5 + fase) * alto);
  g.lineTo(W + 12, H); g.fill();
}
// Batalla en la nieve, con diseños propios: rodadores (domos sobre ruedas con púas) contra trineos a vela y un fuerte de hielo.
function montañas(g, y, alto, r, c1, c2) {
  let px = -40; while (px < W + 40) {
    const w = alto * (1.1 + r() * .9), h = alto * (.55 + r() * .45), m = px + w * (.4 + r() * .2);
    g.fillStyle = c1; g.beginPath(); g.moveTo(px - w * .25, y); g.lineTo(m, y - h); g.lineTo(px + w * 1.2, y); g.fill();
    g.fillStyle = c2; g.beginPath(); g.moveTo(m, y - h); g.lineTo(m + w * .1, y - h * .55); g.lineTo(m - w * .04, y - h * .35); g.lineTo(m + w * .12, y); g.lineTo(px - w * .25, y); g.fill();
    px += w * .8;
  }
}
function pintarRodador() {
  return lienzo(200, 170, g => {
    g.lineCap = 'round';
    g.strokeStyle = '#3d2438'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 40); g.lineTo(140, 10); g.stroke();
    g.fillStyle = '#ff8d6b'; g.beginPath(); g.arc(141, 9, 6, 0, 7); g.fill();
    g.fillStyle = '#6d4258'; g.beginPath(); g.moveTo(24, 98); g.bezierCurveTo(22, 14, 178, 14, 178, 98); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = '#4a2b42'; g.beginPath(); g.ellipse(142, 86, 74, 74, 0, 0, 7); g.fill();
    g.strokeStyle = '#8d5b70'; g.lineWidth = 3; for (const k of [58, 100, 142]) { g.beginPath(); g.moveTo(100, 20); g.quadraticCurveTo(k, 50, k + (k - 100) * .4, 100); g.stroke(); } g.restore();
    g.fillStyle = '#e9f4f8'; g.beginPath(); g.moveTo(58, 49); g.bezierCurveTo(80, 27, 124, 27, 146, 50); g.quadraticCurveTo(128, 46, 118, 54); g.quadraticCurveTo(100, 42, 84, 54); g.quadraticCurveTo(72, 46, 58, 49); g.fill();
    g.fillStyle = '#ffb08a'; for (const k of [46, 68, 90]) { g.beginPath(); g.arc(k, 76, 6.5, 0, 7); g.fill(); }
    g.strokeStyle = '#3d2438'; g.lineWidth = 9; g.beginPath(); g.moveTo(34, 92); g.lineTo(6, 84); g.stroke();
    g.fillStyle = '#2f1b2d'; g.beginPath(); g.roundRect(18, 94, 164, 16, 8); g.fill();
    for (const [cx, R] of [[54, 34], [142, 34]]) {
      g.save(); g.translate(cx, 130); g.fillStyle = '#2f1b2d'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-6, -R + 5); g.lineTo(0, -R - 5); g.lineTo(6, -R + 5); g.fill(); }
      g.beginPath(); g.arc(0, 0, R - 2, 0, 7); g.fill(); g.strokeStyle = '#8d5b70'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, R - 12, 0, 7); g.stroke(); g.fillStyle = '#ffb08a'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.restore();
    }
  });
}
function pintarTrineo() {
  return lienzo(110, 90, g => {
    g.lineCap = 'round'; g.fillStyle = '#e8566d'; g.beginPath(); g.moveTo(48, 4); g.quadraticCurveTo(96, 22, 88, 56); g.lineTo(46, 58); g.fill();
    g.fillStyle = '#fff1e6'; g.beginPath(); g.moveTo(47, 25); g.quadraticCurveTo(72, 28, 92, 37); g.lineTo(91, 47); g.quadraticCurveTo(70, 40, 46.5, 41); g.fill();
    g.strokeStyle = '#134a58'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(47, 3); g.lineTo(45, 66); g.stroke();
    g.fillStyle = '#0f8a8f'; g.beginPath(); g.moveTo(8, 62); g.lineTo(92, 62); g.quadraticCurveTo(86, 77, 70, 77); g.lineTo(24, 77); g.fill();
    g.strokeStyle = '#134a58'; g.lineWidth = 4; g.beginPath(); g.moveTo(10, 85); g.lineTo(88, 85); g.quadraticCurveTo(103, 84, 102, 72); g.stroke();
    g.fillStyle = '#134a58'; g.beginPath(); g.arc(28, 50, 7, 0, 7); g.fill(); g.fillRect(21, 54, 14, 10); g.fillStyle = '#ffd9d2'; g.fillRect(27, 48, 8, 4); g.strokeStyle = '#f0705a'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 58); g.quadraticCurveTo(18, 54, 6, 60); g.stroke();
  });
}
function pintarFondo() {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  fondo = lienzo(W, H, g => {
    const c = g.createLinearGradient(0, 0, 0, H * .74);
    c.addColorStop(0, '#a9c9e2'); c.addColorStop(.5, '#cfe1ee'); c.addColorStop(.85, '#f3e6e2'); c.addColorStop(1, '#fbe3d6');
    g.fillStyle = c; g.fillRect(0, 0, W, H);
    // sol bajo detrás de la bruma
    const sx = W * .3, sy = H * .47, sr = Math.min(W, H) * .5, sol = g.createRadialGradient(sx, sy, 0, sx, sy, sr); sol.addColorStop(0, '#fffdf6'); sol.addColorStop(.16, '#fff6e8'); sol.addColorStop(.2, '#fff1e0a0'); sol.addColorStop(1, '#fff1e000'); g.fillStyle = sol; g.fillRect(0, 0, W, H);
    montañas(g, H * .72, H * .3, r, '#b3cad9', '#cbdce6'); montañas(g, H * .74, H * .17, r, '#a3bfd0', '#e2edf3');
    // columnas de humo
    for (const [k, t] of [[.12, 1], [.55, .7], [.9, 1.15]]) {
      const y = H * .71, d = g.createLinearGradient(0, y, 0, y - 165 * t); d.addColorStop(0, '#5a4c6680'); d.addColorStop(1, '#5a4c6600'); g.fillStyle = d; g.beginPath();
      for (let i = 0; i < 9; i++) { const cx = W * k + i * 7 * t + r() * 8, cy = y - i * 17 * t, R = (8 + i * 4) * t; g.moveTo(cx + R, cy); g.arc(cx, cy, R, 0, 7); } g.fill();
    }
    loma(g, H * .71, 9, 1, '#dfeaf1', '#c3d9e5');
  });
  frente = lienzo(W, H, g => {
    const br = g.createLinearGradient(0, H * .6, 0, H * .79); br.addColorStop(0, '#eef4f800'); br.addColorStop(.75, '#eef4f8b0'); br.addColorStop(1, '#eef4f8'); g.fillStyle = br; g.fillRect(0, H * .6, W, H * .19); // bruma al pie de las máquinas
    loma(g, H * .785, 10, 3.4, '#f3f8fb', '#cadfe9');
    // fuerte de hielo de los defensores
    const f = Math.min(W * .2, 130), fy = H * .8; g.save(); g.translate(0, fy);
    for (const [px, h, c1, c2] of [[0, 1.25, '#8fc9d4', '#d5f3f5'], [f * .5, .95, '#6fb3c2', '#bfe8ec'], [f * .95, .6, '#8fc9d4', '#e2f8f9']]) { g.fillStyle = c2; g.beginPath(); g.moveTo(px - f * .34, 20); g.lineTo(px - f * .2, -f * h * .8); g.lineTo(px, -f * h); g.lineTo(px + f * .3, 20); g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(px, -f * h); g.lineTo(px + f * .06, 20); g.lineTo(px + f * .3, 20); g.fill(); }
    g.strokeStyle = '#134a58'; g.lineWidth = 3; g.beginPath(); g.moveTo(f * .5, -f * .9); g.lineTo(f * .5, -f * 1.45); g.stroke(); g.fillStyle = '#d42a48'; g.beginPath(); g.moveTo(f * .5, -f * 1.45); g.quadraticCurveTo(f * .75, -f * 1.5, f * .95, -f * 1.32); g.quadraticCurveTo(f * .7, -f * 1.28, f * .5, -f * 1.2); g.fill(); g.restore();
    // trinchera con defensores de bufanda
    const ty = H * .835; g.fillStyle = '#7fa9b8'; g.beginPath(); g.moveTo(0, ty - 4); g.quadraticCurveTo(W * .25, ty - 12, W * .5, ty + 3); g.quadraticCurveTo(W * .75, ty + 12, W, ty); g.lineTo(W, ty + 30); g.lineTo(0, ty + 30); g.fill();
    const n = Math.max(4, Math.min(12, W / 75 | 0)); for (let i = 0; i < n; i++) { const p = (i + .5) / n * W; if (Math.abs(p - W / 2) < 60) continue; const y = ty + Math.sin(p / W * 6.28 + 3.6) * 7, q = PAPEL[i % 3][0];
      g.fillStyle = '#134a58'; g.beginPath(); g.roundRect(p - 8, y - 4, 16, 26, 6); g.fill(); g.fillStyle = '#fff1e6'; g.beginPath(); g.arc(p, y - 9, 8, 0, 7); g.fill(); g.fillStyle = '#134a58'; g.fillRect(p, y - 12, 9, 5); g.fillStyle = q; g.beginPath(); g.arc(p, y - 12, 8, Math.PI, 0); g.fill(); g.beginPath(); g.arc(p, y - 21, 3, 0, 7); g.fill();
      g.strokeStyle = q; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(p + 5, y - 1); g.quadraticCurveTo(p - 8, y + 2, p - 17, y - 4); g.stroke(); g.strokeStyle = '#6b3b2b'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(p + 2, y + 5); g.lineTo(p + 22, y - 3); g.stroke(); }
    loma(g, H * .87, 9, 5, '#f8fcfe', '#c4dfe8');
  });
  const k = Math.max(.62, Math.min(1.25, H / 800)), an = Math.min(1, W / 700);
  rodador = pintarRodador(); trineo = pintarTrineo();
  tropas = [{ i: rodador, x: .8, y: .745, k: .8 * k, v: -2.5 }, { i: rodador, x: .5, y: .735, k: .62 * k, v: -2 }, { i: rodador, x: .95, y: .775, k: 1.3 * k, v: -3.5 }, { i: trineo, x: .3, y: .775, k: .55 * k, v: 16 }, { i: trineo, x: .05, y: .79, k: .75 * k, v: 24 }].filter((_, i) => i !== 1 || an > .7).map(t => ({ ...t, x: t.x * W, y: t.y * H }));
  tiros = []; golpes = []; proximo = 0;
  // montículo que tapa la hoja clavada
  monte = lienzo(220, 90, g => {
    const c = g.createLinearGradient(0, 0, 0, 90); c.addColorStop(0, '#fff'); c.addColorStop(1, '#d3e7ee');
    g.fillStyle = c; g.beginPath(); g.moveTo(0, 74); g.bezierCurveTo(50, 70, 60, 14, 112, 14); g.bezierCurveTo(160, 14, 165, 70, 220, 74); g.quadraticCurveTo(110, 100, 0, 74); g.fill();
    g.fillStyle = '#9cc4d2'; g.beginPath(); g.ellipse(110, 19, 17, 4, 0, 0, 7); g.fill();
  });
}
// Diseño propio: hoja de cristal facetada, guarda en forma de astas y empuñadura trenzada.
function pintarEspada() {
  const w = 130, h = L + 90, ox = w / 2, oy = L + 40;
  espada = lienzo(w, h, g => {
    g.translate(ox, oy);
    const hoja = k => { g.beginPath(); g.moveTo(4, -L); g.quadraticCurveTo(17 * k, -L * .62, 9 * k, -L * .4); g.quadraticCurveTo(7 * k, -L * .3, 12 * k, -26); g.lineTo(-12 * k, -26); g.quadraticCurveTo(-7 * k, -L * .3, -10 * k, -L * .45); g.quadraticCurveTo(-15 * k, -L * .68, 4, -L); g.closePath(); };
    g.save(); g.shadowColor = '#7dfff4'; g.shadowBlur = 22 * D; g.fillStyle = '#7ff5ee'; hoja(1); g.fill(); g.fill(); g.restore();
    const c = g.createLinearGradient(-12, 0, 12, 0); c.addColorStop(0, '#e9fffd'); c.addColorStop(.48, '#aef7f2'); c.addColorStop(.52, '#5fd9d8'); c.addColorStop(1, '#a4f3ee');
    g.fillStyle = c; hoja(1); g.fill();
    g.save(); hoja(1); g.clip(); g.strokeStyle = '#ffffffd0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(4, -L); g.lineTo(0, -26);
    for (let k = .25; k < .9; k += .2) { g.moveTo(-18, -L * k - 8); g.lineTo(1, -L * k + 8); g.lineTo(18, -L * k - 12); } g.stroke(); g.restore();
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, an] of [['#6b3b2b', 9], ['#e2b18b', 5.5]]) { g.strokeStyle = col; g.lineWidth = an; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -22); g.quadraticCurveTo(s * 22, -18, s * 36, -40); g.moveTo(s * 20, -23); g.lineTo(s * 21, -38); g.moveTo(s * 30, -31); g.lineTo(s * 43, -30); g.stroke(); } }
    g.fillStyle = '#7d1b33'; g.beginPath(); g.roundRect(-7, -20, 14, 50, 6); g.fill();
    g.save(); g.clip(); g.strokeStyle = '#e8566d'; g.lineWidth = 4; for (let y = -26; y < 40; y += 10) { g.beginPath(); g.moveTo(-9, y + 7); g.lineTo(9, y); g.stroke(); } g.restore();
    g.fillStyle = '#e2b18b'; g.beginPath(); g.arc(0, 34, 8, 0, 7); g.fill(); g.fillStyle = '#fff3'; g.beginPath(); g.arc(-2, 32, 4, 0, 7); g.fill();
    g.fillStyle = '#d42a48'; g.beginPath(); g.arc(0, -21, 6, 0, 7); g.fill();
  });
  espada.ox = ox; espada.oy = oy;
}
function pintarRegalo(txt, w, h, [a, b, cinta]) {
  const B = 26;
  return lienzo(w, h + B, g => {
    g.translate(0, B);
    g.fillStyle = b; g.beginPath(); g.roundRect(5, 0, w - 10, h, 10); g.fill();
    g.fillStyle = a; g.beginPath(); g.roundRect(5, 0, w - 30, h, 10); g.fill();
    g.fillStyle = '#ffffff30'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(18 + (i * 47) % (w - 36), 12 + (i * 31) % (h - 20), 3, 0, 7); g.fill(); }
    g.fillStyle = cinta; g.fillRect(w / 2 - 8, 0, 16, h);
    g.fillStyle = a; g.beginPath(); g.roundRect(0, -4, w, 18, 6); g.fill(); g.fillStyle = '#0002'; g.fillRect(5, 14, w - 10, 4);
    g.fillStyle = cinta; g.fillRect(w / 2 - 8, -4, 16, 18);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, -4); g.bezierCurveTo(w / 2 + s * 10, -30, w / 2 + s * 38, -26, w / 2 + s * 30, -10); g.quadraticCurveTo(w / 2 + s * 18, -2, w / 2, -4); g.fill(); }
    g.fillStyle = b; g.beginPath(); g.arc(w / 2, -6, 5, 0, 7); g.fill();
    const ew = w - 18, eh = h - 32; g.fillStyle = '#0003'; g.beginPath(); g.roundRect(9, 27, ew, eh, 9); g.fill(); g.fillStyle = '#fffaf4'; g.beginPath(); g.roundRect(9, 23, ew, eh, 9); g.fill();
    let t = 21, ren; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (; t > 12; t--) {
      g.font = `800 ${t}px 'Nunito Sans',system-ui,sans-serif`; ren = ['']; let ancho = false;
      for (const p of txt.split(' ')) { if (g.measureText(p).width > ew - 14) ancho = true; const u = ren.length - 1, j = (ren[u] + ' ' + p).trim(); if (g.measureText(j).width > ew - 14 && ren[u]) ren.push(p); else ren[u] = j; }
      if (!ancho && ren.length * t * 1.15 < eh - 6) break;
    }
    g.fillStyle = '#12303f'; ren.forEach((l, i) => g.fillText(l, w / 2, 23 + eh / 2 + (i - (ren.length - 1) / 2) * t * 1.15 + 1));
  });
}

/* ---------- tamaños ---------- */
function ubicar() {
  if (!G.regalos.length) return;
  const arriba = $('preg').getBoundingClientRect().bottom + 38, abajo = H - Math.max(170, L + 30), bajo = H < 520;
  const cols = bajo ? 4 : 2, filas = 4 / cols, area = Math.min(W - 24, bajo ? 860 : 560), cw = area / cols, w = Math.min(cw - 14, 220);
  const libre = Math.max(abajo - arriba, 76 * filas + 40 * (filas - 1)), h = Math.min(116, Math.max(72, (libre - 44 * (filas - 1)) / filas)), paso = Math.min(h + 90, (libre - h) / Math.max(1, filas - 1));
  const y0 = arriba + (libre - (h + paso * (filas - 1))) / 2;
  G.regalos.forEach((r, i) => {
    const c = i % cols, f = i / cols | 0;
    Object.assign(r, { w, h, bx: W / 2 - area / 2 + cw * (c + .5), by: y0 + h / 2 + (filas > 1 ? f * paso : 0) });
    r.img = pintarRegalo(r.txt, w, h, PAPEL[r.color]);
  });
}
function medir() {
  D = Math.min(devicePixelRatio || 1, 2.5); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D;
  L = Math.max(96, Math.min(150, H * .19)); reposo = { x: W / 2, y: H - 118 };
  pintarFondo(); pintarEspada(); if (!E.mano) { E.x = reposo.x; E.y = reposo.y; }
  copos = Array.from({ length: calmo ? 0 : 46 }, () => ({ x: azar(0, W), y: azar(0, H), r: azar(1, 2.8), v: azar(18, 46), f: azar(0, 6) }));
  ubicar();
}

/* ---------- partida ---------- */
function empezar() {
  audio(); const n = k => mezclar(PREGUNTAS.filter(q => q.n === k));
  Object.assign(G, { i: -1, vidas: 3, pts: 0, racha: 0, bien: 0, lista: [...n(1).slice(0, 4), ...n(2).slice(0, 4), ...n(3).slice(0, 2)].slice(0, POR_PARTIDA) });
  $('ini').hidden = $('fin').hidden = true; $('hud').hidden = $('teclas').hidden = false; document.body.classList.add('jugando'); siguiente();
}
function marcador() {
  $('num').textContent = `${G.i + 1} de ${G.lista.length}`; $('pts').textContent = G.pts;
  $('vidas').setAttribute('aria-label', `${G.vidas} vidas`);
  $('vidas').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 20 24"><path d="M10 1 18 8 10 23 2 8z" fill="${i < G.vidas ? '#0b7c84' : '#12303f38'}"/></svg>`).join('');
}
function siguiente() {
  $('dato').hidden = true;
  if (++G.i >= G.lista.length || G.vidas <= 0) return terminar();
  G.q = G.lista[G.i]; G.t = SEGUNDOS; G.fase = 'juego'; G.nace = performance.now(); $('preg').textContent = G.q.p;
  const col = mezclar([0, 1, 2, 3]);
  G.regalos = mezclar(G.q.r).map((txt, i) => ({ txt, ok: txt === G.q.r[0], color: col[i], f: azar(0, 6), dentro: 0 }));
  $('teclas').replaceChildren(...G.regalos.map(r => { const b = document.createElement('button'); b.textContent = r.txt; b.onclick = () => cortar(r, { x: r.x, y: r.y }, .3); return b; }));
  ubicar(); marcador();
}
function resolver(ok, titulo) {
  G.fase = 'dato'; G.espera = performance.now() + (ok ? 2300 : 3800);
  if (ok) { G.racha++; G.bien++; G.pts += 100 + Math.ceil(G.t) * 5 + (G.racha - 1) * 25; campanas(); navigator.vibrate?.(35); }
  else { G.racha = 0; G.vidas--; error(); navigator.vibrate?.([60, 50, 60]); }
  const b = document.createElement('b'); b.textContent = titulo; $('dato').replaceChildren(b, G.q.d); $('dato').className = ok ? '' : 'mal'; $('dato').hidden = false; marcador();
}
function cortar(r, p, ang) {
  if (G.fase !== 'juego' || r.corte) return; r.corte = true; soplido();
  for (const s of [-1, 1]) mitades.push({ img: r.img, x: r.x, y: r.y, w: r.w, h: r.h, px: p.x - r.x, py: p.y - r.y, ang, s, vx: -Math.sin(ang) * s * 130, vy: Math.cos(ang) * s * 130 - 90, g: 0, vg: s * azar(.8, 1.8), t: 0 });
  for (let i = 0; i < (calmo ? 8 : 34); i++) { const a = azar(0, 6.3), v = azar(60, 330); chispas.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, dur: azar(.5, 1.1), c: [PAPEL[r.color][0], PAPEL[r.color][2], '#9df3f0'][i % 3], r: azar(2, 5) }); }
  resolver(r.ok, r.ok ? (G.racha >= 2 ? `¡Correcto! Racha de ${G.racha + 1}` : '¡Correcto!') : `Era ${G.q.r[0]}`);
}
function terminar() {
  G.fase = 'fin'; G.regalos = []; soltar(); document.body.classList.remove('jugando'); $('hud').hidden = $('teclas').hidden = true; $('fin').hidden = false;
  let rec = 0; try { rec = +localStorage.tajo || 0; localStorage.tajo = Math.max(rec, G.pts); } catch { }
  $('rango').textContent = G.bien === G.lista.length ? 'Filo legendario' : G.bien >= 7 ? 'Gran espadachín' : G.bien >= 4 ? 'Buen pulso' : 'A practicar';
  $('total').textContent = G.pts; $('res').textContent = `${G.bien} de ${G.lista.length} correctas. ${G.pts > rec ? 'Es tu nuevo récord.' : `Tu récord es ${rec}.`}`;
}

/* ---------- espada ---------- */
const soltar = () => { E.mano = false; E.punta = null; E.suelta = 0; };
function agarrar(px, py) { E.mano = true; E.suelta = 0; E.tx = px; E.ty = py; E.gracia = performance.now() + 220; E.punta = null; }
cv.addEventListener('pointerdown', e => {
  audio();
  if (G.fase === 'dato' && performance.now() > G.espera - 1600) G.espera = 0;
  if (e.pointerType === 'mouse') return;
  // en pantalla táctil hay que agarrarla: vale toda la franja de nieve
  if (e.clientY > H - 200 || Math.hypot(e.clientX - E.x, e.clientY - E.y) < 90) { E.id = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { } agarrar(e.clientX, e.clientY); }
  else E.aviso = performance.now() + 1500;
});
cv.addEventListener('pointermove', e => {
  const m = e.pointerType === 'mouse'; cv.classList.toggle('mouse', m);
  if (m && G.fase !== 'inicio' && G.fase !== 'fin') { if (!E.mano) agarrar(e.clientX, e.clientY); E.tx = e.clientX; E.ty = e.clientY; }
  else if (E.mano && e.pointerId === E.id) { E.tx = e.clientX; E.ty = e.clientY; }
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === E.id && e.pointerType !== 'mouse') E.suelta = performance.now() + 90; });
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') soltar(); });
addEventListener('keydown', e => { const r = G.regalos[+e.key - 1]; if (r && !e.repeat) cortar(r, { x: r.x, y: r.y }, .3); });

function mover(dt, ya) {
  if (E.suelta && ya > E.suelta) soltar();
  const ox = E.x, k = E.mano ? 1 - Math.exp(-dt * 45) : 1 - Math.exp(-dt * 9), d = E.mano ? { x: E.tx, y: E.ty } : reposo;
  E.x += (d.x - E.x) * k; E.y += (d.y - E.y) * k; E.vx += ((E.x - ox) / dt - E.vx) * Math.min(1, dt * 18);
  const obj = E.mano ? Math.max(-.5, Math.min(.5, E.vx / 1600)) : Math.PI - .12 + (ya < E.aviso ? Math.sin(ya / 45) * .16 : 0);
  for (let i = 0; i < 6; i++) { E.va += ((obj - E.a) * 420 - E.va * 34) * dt / 6; E.a += E.va * dt / 6; }
  const p = { x: E.x + Math.sin(E.a) * L, y: E.y - Math.cos(E.a) * L }, q = E.punta; E.punta = E.mano ? p : null;
  if (E.mano) estela.push({ ...p, t: ya }); while (estela.length && (ya - estela[0].t > 130 || !E.mano)) estela.shift();
  if (!q || !E.mano || ya < E.gracia || G.fase !== 'juego' || ya - G.nace < 550) return;
  // corta la punta: tiene que ir rápido y atravesar el regalo, así un roce no cuenta
  const dist = Math.hypot(p.x - q.x, p.y - q.y), n = Math.ceil(dist / 5), rapido = dist / dt > VEL_CORTE;
  if (!rapido) { for (const r of G.regalos) r.dentro = 0; return; }
  for (let i = 1; i <= n; i++) {
    const u = { x: q.x + (p.x - q.x) * i / n, y: q.y + (p.y - q.y) * i / n };
    for (const r of G.regalos) {
      if (Math.abs(u.x - r.x) < r.w / 2 && Math.abs(u.y - r.y) < r.h / 2) { r.dentro += dist / n; if (r.dentro >= LARGO_CORTE) return cortar(r, u, Math.atan2(p.y - q.y, p.x - q.x)); }
      else r.dentro = 0;
    }
  }
}

/* ---------- cuadro a cuadro ---------- */
function batalla(dt, ya) {
  for (const t of tropas) {
    const w = t.i.w * t.k, h = t.i.h * t.k;
    if (!calmo) { t.x += t.v * dt; if (t.v < 0 && t.x < W * .4) t.v = -t.v * .8; else if (t.v < 0 === false && t.i === rodador && t.x > W * .98) t.v = -Math.abs(t.v) * 1.25; if (t.i === trineo && t.x > W + w) t.x = -w; }
    x.drawImage(t.i, t.x - w / 2, t.y - h + (calmo ? 0 : Math.sin(ya / 260 + t.k * 9) * 1.2), w, h);
  }
  if (!calmo && ya > proximo) {
    proximo = ya + azar(260, 800); const ida = Math.random() < .5, m = tropas.filter(t => t.i === rodador), e = m[Math.random() * m.length | 0];
    const boca = { x: e.x - e.i.w * e.k * .46, y: e.y - e.i.h * e.k * .5 }, abajo = { x: azar(0, W * .45), y: H * azar(.76, .81) }, casco = { x: e.x + azar(-20, 20), y: e.y - e.i.h * e.k * azar(.45, .7) };
    tiros.push({ a: ida ? abajo : boca, b: ida ? casco : abajo, c: ida ? '#0fa3a8' : '#f0492f', t: 0 });
  }
  x.lineCap = 'round';
  tiros = tiros.filter(t => { t.t += dt * 2.6; if (t.t >= 1) { golpes.push({ ...t.b, t: 0, c: t.c }); return false; } const f = u => [t.a.x + (t.b.x - t.a.x) * u, t.a.y + (t.b.y - t.a.y) * u]; x.strokeStyle = t.c; x.lineWidth = 3.5; x.beginPath(); x.moveTo(...f(Math.max(0, t.t - .14))); x.lineTo(...f(t.t)); x.stroke(); return true; });
  golpes = golpes.filter(g => (g.t += dt * 2) < 1);
  for (const g of golpes) { x.globalAlpha = 1 - g.t; x.fillStyle = '#fff4ea'; x.beginPath(); x.arc(g.x, g.y, 5 + g.t * 14, 0, 7); x.fill(); x.fillStyle = g.c; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(g.x + Math.cos(i * 1.05) * g.t * 26, g.y + Math.sin(i * 1.05) * g.t * 20 - g.t * 8, 3.5 * (1 - g.t) + 1, 0, 7); x.fill(); } } x.globalAlpha = 1;
}
function dibujar(dt, ya) {
  x.setTransform(D, 0, 0, D, 0, 0); x.drawImage(fondo, 0, 0, W, H); batalla(dt, ya); x.drawImage(frente, 0, 0, W, H);
  x.fillStyle = '#fff'; for (const c of copos) { c.y += c.v * dt; c.x += Math.sin(ya / 1400 + c.f) * 12 * dt; if (c.y > H) { c.y = -4; c.x = azar(0, W); } x.globalAlpha = .75; x.beginPath(); x.arc(c.x, c.y, c.r, 0, 7); x.fill(); } x.globalAlpha = 1;
  const e = Math.min(1, (ya - G.nace) / 450), sube = calmo ? 0 : Math.pow(1 - e, 3) * 60;
  for (const r of G.regalos) {
    r.x = r.bx + (calmo ? 0 : Math.sin(ya / 1300 + r.f) * 4); r.y = r.by + (calmo ? 0 : Math.sin(ya / 900 + r.f) * 6) + sube; if (r.corte) continue;
    x.save(); x.globalAlpha = G.fase === 'dato' && !r.ok ? .3 : e; x.translate(r.x, r.y); x.rotate(calmo ? 0 : Math.sin(ya / 1100 + r.f) * .025);
    if (G.fase === 'dato' && r.ok) { x.strokeStyle = '#0b7c84'; x.lineWidth = 5; x.beginPath(); x.roundRect(-r.w / 2 - 5, -r.h / 2 - 9, r.w + 10, r.h + 14, 14); x.stroke(); }
    x.drawImage(r.img, -r.w / 2, -r.h / 2 - 26, r.img.w, r.img.h); x.restore();
  }
  mitades = mitades.filter(m => (m.t += dt) < 1.6);
  for (const m of mitades) {
    m.vy += 900 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.g += m.vg * dt;
    x.save(); x.globalAlpha = Math.min(1, (1.6 - m.t) * 2); x.translate(m.x, m.y); x.rotate(m.g);
    x.save(); x.translate(m.px, m.py); x.rotate(m.ang); x.beginPath(); x.rect(-600, m.s > 0 ? 0 : -600, 1200, 600); x.restore(); x.clip();
    x.drawImage(m.img, -m.w / 2, -m.h / 2 - 26, m.img.w, m.img.h);
    if (m.t < .35) { x.translate(m.px, m.py); x.rotate(m.ang); x.fillStyle = '#c9fffb'; x.fillRect(-600, -3, 1200, 6); } x.restore();
  }
  chispas = chispas.filter(c => (c.t += dt) < c.dur);
  for (const c of chispas) { c.vy += 420 * dt; c.x += c.vx * dt; c.y += c.vy * dt; x.globalAlpha = 1 - c.t / c.dur; x.fillStyle = c.c; x.save(); x.translate(c.x, c.y); x.rotate(c.t * 9); x.fillRect(-c.r, -c.r / 2, c.r * 2, c.r); x.restore(); } x.globalAlpha = 1;
  x.lineCap = 'round'; for (let i = 1; i < estela.length; i++) { const k = i / estela.length; x.strokeStyle = `rgba(20,170,178,${k * .7})`; x.lineWidth = 12 * k; x.beginPath(); x.moveTo(estela[i - 1].x, estela[i - 1].y); x.lineTo(estela[i].x, estela[i].y); x.stroke(); }
  if (G.fase === 'fin') return;
  const y0 = G.fase === 'inicio' ? -Math.min(150, H * .17) : 0; // en el inicio deja lugar al botón
  x.save(); x.translate(E.x, E.y + y0); x.rotate(E.a);
  if (!E.mano) { x.beginPath(); x.rect(-80, -52, 160, 200); x.clip(); } x.drawImage(espada, -espada.ox, -espada.oy, espada.w, espada.h); x.restore();
  if (!E.mano) x.drawImage(monte, reposo.x - 110, reposo.y + y0 + 24, 220, 90);
  if (!E.mano && G.fase === 'juego' && (G.i === 0 || ya < E.aviso)) { x.font = "400 20px 'Lilita One',sans-serif"; x.textAlign = 'center'; x.fillStyle = '#12303f'; x.fillText('Agarrá la espada y deslizá', W / 2, H - 14); }
}
let antes = performance.now();
function cuadro(ya) {
  const dt = Math.max(.001, Math.min(.034, (ya - antes) / 1000)); antes = ya;
  if (G.fase === 'juego') { G.t -= dt; $('t').firstElementChild.style.transform = `scaleX(${Math.max(0, G.t / SEGUNDOS)})`; $('t').className = G.t < 5 ? 'poco' : ''; if (G.t <= 0) resolver(false, `Se acabó el tiempo. Era ${G.q.r[0]}`); }
  if (G.fase === 'dato' && ya > G.espera) siguiente();
  mover(dt, ya); dibujar(dt, ya); requestAnimationFrame(cuadro);
}
const nombre = REGALO.para || new URLSearchParams(location.search).get('para') || '';
$('para').textContent = nombre ? `Un regalo para ${nombre}` : 'Un regalo de tu amigo invisible';
$('msj').textContent = (nombre ? nombre + ': ' : '') + REGALO.mensaje; $('firma').textContent = REGALO.firma;
$('jugar').onclick = $('otra').onclick = empezar;
$('son').onclick = () => { sonido = !sonido; $('son').setAttribute('aria-pressed', sonido); };
addEventListener('resize', medir); medir(); document.fonts?.ready.then(ubicar); requestAnimationFrame(cuadro);

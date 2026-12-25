const $ = id => document.getElementById(id), cv = $('c'), x = cv.getContext('2d');
const SEGUNDOS = 20, VEL_CORTE = 350, LARGO_CORTE = 36, GOLPES = 3, VEL_SONIDO = 650;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const azar = (a, b) => a + Math.random() * (b - a);
const mezclar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Colores de los paneles: neón, claro, centro y borde.
const PAPEL = [['#ff9d33', '#ffe0b3', '#54442f', '#1f2023'], ['#35ecec', '#c9ffff', '#11747f', '#07333d'], ['#8d92ff', '#dadcff', '#2c4678', '#131d38'], ['#ff5656', '#ffd0d0', '#513a3f', '#211c22']];

const G = { fase: 'sable', i: 0, vidas: 3, pts: 0, racha: 0, bien: 0, t: 0, lista: [], regalos: [], q: null };
let W, H, D, fondo, monte, explosion, espada, rayo, L, reposo, mitades = [], chispas = [], estela = [], copos = [];
const E = { x: 0, y: 0, a: 2.9, va: 0, tx: 0, ty: 0, mano: false, raton: false, cx: 0, cy: 0, luz: 0, gracia: 0, punta: null, vx: 0, aviso: 0 };

/* ---------- sonido: el sable sale de sable.mp3, la música de musica.mp3 y el resto es sintetizado ---------- */
let ac, fx, gm, gv; // volúmenes de efectos, música y video
const VOL = { musica: 50, escenas: 100, efectos: 100, mudo: false }; try { Object.assign(VOL, JSON.parse(localStorage.volumen || '{}')); } catch { }
const musica = new Audio(); musica.preload = 'none'; musica.loop = true; musica.src = 'musica.mp3';
// La música se frena en las escenas y sigue desde donde quedó. Se baja entera porque, tras una pausa larga, el navegador puede volver a pedir el archivo y empezarlo de cero.
let pista, desde = 0;
fetch('musica.mp3').then(r => r.ok ? r.blob() : null).then(b => { if (b) { pista = URL.createObjectURL(b); cambiarPista(); } }).catch(() => { });
function cambiarPista() { if (pista && musica.paused) { musica.src = pista; pista = null; } }
function frenarMusica() { if (!musica.paused) { desde = desde || musica.currentTime; musica.pause(); } cambiarPista(); }
musica.addEventListener('playing', () => { if (desde && Math.abs(musica.currentTime - desde) > .5) musica.currentTime = desde; desde = 0; });
const video = $('video');
const nivel = k => VOL.mudo ? 0 : (VOL[k] / 100) ** 2; // al cuadrado, para que la barra se sienta pareja al oído
// Los navegadores solo dejan sonar después de un toque, por eso se llama desde los botones.
function audio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); fx = ac.createGain(); fx.connect(ac.destination);
      // en iPhone el volumen de un <audio> no se puede cambiar, así que la música pasa por gm (salvo abriendo el archivo suelto, que no lo permite)
      if (location.protocol !== 'file:') { gm = ac.createGain(); ac.createMediaElementSource(musica).connect(gm).connect(ac.destination); gv = ac.createGain(); ac.createMediaElementSource(video).connect(gv).connect(ac.destination); }
    }
    ac.resume();
  } catch { }
  volumen();
}
function volumen() {
  const m = nivel('musica'), e = nivel('efectos'), v = nivel('escenas');
  if (fx) fx.gain.value = e;
  if (gm) gm.gain.setTargetAtTime(m, ac.currentTime, .02); else musica.volume = m;
  if (gv) gv.gain.value = v; else video.volume = v;
  if (ac) { if (m && !document.hidden && !['intro', 'girar', 'escena', 'volver'].includes(G.fase)) musica.play().catch(() => { }); else frenarMusica(); }
  $('son').setAttribute('aria-pressed', !!(m || e || v));
  for (const k of ['musica', 'escenas', 'efectos']) { $('v-' + k).value = VOL[k]; $('n-' + k).textContent = VOL[k] + '%'; }
  $('mudo').textContent = VOL.mudo ? 'Activar sonido' : 'Silenciar todo';
  try { localStorage.volumen = JSON.stringify(VOL); } catch { }
}
// La música arranca en el menú: apenas abre si el navegador lo permite, o con el primer toque en cualquier parte.
for (const t of ['pointerup', 'keydown']) addEventListener(t, () => { if (!ac || ac.state !== 'running' || (G.fase === 'sable' && musica.paused)) audio(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && E.mano) soltar(); if (ac) volumen(); pausarVideo(document.hidden || $('ajustes').open); });
function nota(f, t = 0, dur = .5, vol = .12, tipo = 'sine') {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + dur);
  o.connect(g).connect(fx); o.start(s); o.stop(s + dur);
}
function soplido() {
  if (!ac) return;
  const n = ac.sampleRate * .16 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = .22; s.connect(f).connect(g).connect(fx); s.start();
}
// Cada clip es [inicio, duración] en segundos dentro de sable.mp3.
const CLIPS = {enciende: [[0.1, 1.054]], mueve: [[1.304, 0.5], [1.954, 0.53], [2.634, 0.6], [3.384, 0.72], [4.254, 0.65], [5.054, 0.82], [6.024, 1.17], [7.344, 0.45], [7.944, 0.45], [8.544, 0.46], [9.154, 0.56], [9.864, 0.55], [10.564, 0.64], [11.354, 0.58], [12.084, 0.56], [12.794, 0.85], [13.794, 0.54], [14.484, 0.62]], corta: [[15.254, 1.13], [16.534, 0.6], [17.285, 0.538], [17.972, 0.534], [18.657, 0.969], [19.775, 0.908]], apaga: [[20.833, 1.16]]};
let banda, vaiven, libre = 0; const ultimo = {};
fetch('sable.mp3').then(r => r.arrayBuffer()).then(b => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(b, d => { banda = d; }, () => { })).catch(() => { });
function sonar(tipo, vol) {
  if (!ac || !banda) return null;
  const l = CLIPS[tipo]; let i = Math.random() * l.length | 0; if (l.length > 1 && i === ultimo[tipo]) i = (i + 1) % l.length; ultimo[tipo] = i; // al azar, sin repetir el anterior
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = banda; g.gain.value = vol; s.connect(g).connect(fx); s.start(0, ...l[i]); return { g, dur: l[i][1] };
}
function sonarMover(vel, ya) {
  if (vel < VEL_SONIDO || ya < libre) return;
  vaiven = sonar('mueve', Math.min(.6, .2 + vel / 6000)); if (vaiven) libre = ya + vaiven.dur * 700;
}
function sonarCorte() {
  if (vaiven) { vaiven.g.gain.setTargetAtTime(0, ac.currentTime, .03); vaiven = null; }
  libre = performance.now() + 450; if (!sonar('corta', .75)) soplido();
}
const campanas = () => [1047, 1319, 1568, 2093].forEach((f, i) => { nota(f, i * .07, .7, .09); nota(f * 2.76, i * .07, .25, .02); });
const error = () => { nota(196, 0, .3, .14, 'triangle'); nota(147, .14, .5, .14, 'triangle'); };

/* ---------- dibujos hechos una sola vez ---------- */
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); const g = c.getContext('2d'); g.scale(D, D); f(g); c.w = w; c.h = h; return c; }
// Fondo: foto apaisada recortada para cubrir la pantalla. FOCO es la parte del ancho que queda centrada en celular (el caminante del medio).
const FOCO = .48, foto = new Image(); foto.onload = () => pintarFondo(); foto.src = 'fondo.jpg';
function pintarFondo() {
  let semilla = 7; const r = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  fondo = lienzo(W, H, g => {
    g.fillStyle = '#b4cbea'; g.fillRect(0, 0, W, H);
    const iw = foto.naturalWidth, ih = foto.naturalHeight; if (!iw) return; // todavía no cargó
    const k = Math.max(W / iw, H / ih), w = iw * k, h = ih * k;
    const px = Math.min(0, Math.max(W - w, W / 2 - w * FOCO)), cielo = H > W ? H * .13 : 0; // en vertical la foto baja y deja cielo libre para el texto
    g.imageSmoothingQuality = 'high'; g.drawImage(foto, px, (H - h) / 2 + cielo, w, h);
    if (cielo) { g.scale(1, -1); g.drawImage(foto, 0, 0, iw, cielo / k, px, -cielo - 1, w, cielo + 1); } // el cielo que falta es el mismo, espejado
  });
  // nieve del primer plano, de lado a lado; el sable se clava en el medio
  monte = lienzo(W, 340, g => {
    const m = W / 2, k = Math.min(1, W / 420), c = g.createLinearGradient(0, 10, 0, 170); c.addColorStop(0, '#ffffff'); c.addColorStop(.45, '#e9f1f8'); c.addColorStop(1, '#cfdeec');
    g.save(); g.shadowColor = '#6f8fae70'; g.shadowBlur = 12 * D; g.fillStyle = c; g.beginPath(); g.moveTo(-20, 96); g.bezierCurveTo(m - 190 * k, 92, m - 120 * k, 78, m - 78 * k, 46); g.bezierCurveTo(m - 46 * k, 20, m - 34 * k, 14, m, 14); g.bezierCurveTo(m + 34 * k, 14, m + 50 * k, 22, m + 84 * k, 44); g.bezierCurveTo(m + 130 * k, 74, m + 190 * k, 78, W + 20, 84); g.lineTo(W + 20, 380); g.lineTo(-20, 380); g.fill(); g.restore();
    g.strokeStyle = '#b9cee090'; g.lineWidth = 2; g.lineCap = 'round'; for (const [a, b, l] of [[-120, 98, 50], [60, 84, 40], [-50, 74, 26], [130, 108, 44], [-10, 122, 60]]) { g.beginPath(); g.moveTo(m + a * k, b); g.quadraticCurveTo(m + (a + l / 2) * k, b - 5, m + (a + l) * k, b + 2); g.stroke(); }
    g.fillStyle = '#8fb0c9'; g.beginPath(); g.ellipse(m, 19, 17, 4.5, 0, 0, 7); g.fill();
  });
  explosion = lienzo(150, 130, g => {
    const b = (px, py, R, c, a) => { const d = g.createRadialGradient(px, py, 0, px, py, R); d.addColorStop(0, c + a); d.addColorStop(1, c + '00'); g.fillStyle = d; g.beginPath(); g.arc(px, py, R, 0, 7); g.fill(); };
    for (let i = 0; i < 14; i++) b(75 + (r() - .5) * 74, 62 - r() * 42, 12 + r() * 16, '#4c4a52', '90');
    for (let i = 0; i < 16; i++) b(75 + (r() - .5) * 62, 92 - r() * 40, 8 + r() * 14, i % 3 ? '#ff8a2a' : '#d9480f', 'd0');
    for (let i = 0; i < 9; i++) b(75 + (r() - .5) * 32, 94 - r() * 26, 7 + r() * 9, '#ffd873', 'f0'); b(75, 92, 17, '#fffbe6', 'ff');
    g.strokeStyle = '#ffb45c'; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = -Math.PI * r(), q = 30 + r() * 26; g.lineWidth = .8 + r() * 1.4; g.beginPath(); g.moveTo(75 + Math.cos(a) * q, 96 + Math.sin(a) * q); g.lineTo(75 + Math.cos(a) * (q + 9), 96 + Math.sin(a) * (q + 9)); g.stroke(); }
    for (let i = 0; i < 12; i++) b(18 + r() * 114, 104 + r() * 8, 9 + r() * 9, '#eef5fb', 'd0');
  });
}
// Tres sables dibujados a mano. Las empuñaduras miden 200 de largo: 0 es el emisor y 200 el pomo.
const SABLES = [{ n: 'Anakin', c: '#1fa2ff' }, { n: 'Luke', c: '#22c02c' }, { n: 'Obi-Wan', c: '#2458ff' }];
const CROMO = ['#3d454e', '#aeb8c1', '#ffffff', '#8b959f', '#dfe6ec', '#59626c', '#262c33'], NEGRO = ['#07090b', '#2a3037', '#737d87', '#1a1e23', '#0c0e11', '#2b3138', '#050607'], ORO = ['#5b4214', '#c79a3c', '#fff0b4', '#b5852b', '#e3bd62', '#8a6420', '#46320e'], COBRE = ['#3f2a1c', '#a87a55', '#ecc9a4', '#8c6242', '#b98d66', '#5f412b', '#2c1c12'];
function empuñadura(g, i) {
  const metal = (hw, m) => { const d = g.createLinearGradient(-hw, 0, hw, 0); [0, .14, .3, .46, .64, .84, 1].forEach((p, j) => d.addColorStop(p, m[j])); return d; };
  const tubo = (y, h, hw, m = CROMO, r = 1.5) => { g.fillStyle = metal(hw, m); g.beginPath(); g.roundRect(-hw, y, hw * 2, h, r); g.fill(); };
  const linea = (y, hw, c = '#0009', a = 1.2) => { g.fillStyle = c; g.fillRect(-hw, y, hw * 2, a); };
  const estrias = (y, h, hw) => { tubo(y, h, hw, NEGRO, 2); for (const p of [-.78, -.42, 0, .42, .78]) { g.fillStyle = '#000'; g.fillRect(p * hw - 1.6, y + 3, 3.2, h - 6); g.fillStyle = p ? '#7f8a94' : '#e4ebf0'; g.fillRect(p * hw + 1.6, y + 3, p ? .8 : 1.6, h - 6); } };
  const placa = (px, y, w, h) => { g.fillStyle = '#e8edf1'; g.beginPath(); g.roundRect(px - 2, y - 2, w + 4, h + 4, 1.5); g.fill(); g.fillStyle = '#c9a75c'; g.fillRect(px, y, w, h); g.fillStyle = '#5a4115'; for (let k = 3; k < h - 2; k += 4) g.fillRect(px + 2, y + k, w - 4, 1.6); };
  const perilla = (px, y, m, w = 8, h = 10) => { g.save(); g.translate(px, y); tubo(-h / 2, h, w / 2, m, 2); g.restore(); };
  const pomo = (y, h, hw) => { tubo(y, h, hw, CROMO, 4); for (const p of [-.5, .5]) { g.fillStyle = '#39424b'; g.beginPath(); g.roundRect(p * hw - 2, y + 3, 4, h - 6, 2); g.fill(); } linea(y + 1, hw - 3, '#fffc'); };
  if (i === 0) {
    g.fillStyle = metal(6, CROMO); g.beginPath(); g.roundRect(-27, -5, 13, 15, 4); g.fill(); g.fillStyle = '#59626c'; g.fillRect(-20, 7, 8, 9); // traba
    perilla(-20, 27, CROMO, 11, 11); for (let k = -4; k < 5; k += 2.4) { g.fillStyle = '#39424b'; g.fillRect(-20 + k, 22, .8, 10); }
    g.fillStyle = metal(15, CROMO); g.beginPath(); g.moveTo(-15, -5); g.lineTo(15, 5); g.lineTo(15, 138); g.lineTo(-15, 138); g.fill(); // boca cortada en diagonal
    g.fillStyle = '#0b0d10'; g.beginPath(); g.roundRect(-14, 42, 6, 56, 3); g.fill();
    for (const y of [32, 52]) { perilla(15, y, CROMO, 6, 9); g.fillStyle = '#14181c'; g.beginPath(); g.arc(9, y, 2.6, 0, 7); g.fill(); }
    tubo(100, 20, 16.5); g.strokeStyle = '#47505a'; g.lineWidth = .7; g.beginPath(); for (let k = -15; k < 16; k += 3) { g.moveTo(k, 101); g.lineTo(k, 119); } for (let k = 103; k < 119; k += 3) { g.moveTo(-16, k); g.lineTo(16, k); } g.stroke();
    placa(-1, 98, 12, 34); linea(136, 15); perilla(-19, 166, NEGRO, 10, 12); estrias(138, 56, 17); tubo(193, 7, 15.5); linea(195, 15.5);
  } else {
    const luke = i === 1; // emisor con discos
    tubo(0, 5, 19); tubo(5, 4, 15); tubo(9, 10, 17.5); linea(12, 17.5, '#0006'); tubo(19, 3, 14); tubo(22, 5, 17.5);
    if (luke) {
      tubo(27, 14, 8, COBRE); tubo(39, 7, 14, NEGRO, 3); linea(40, 11, '#c4ced6'); tubo(46, 50, 10, NEGRO);
      for (let k = 0; k < 9; k++) { tubo(50 + k * 5, 3.2, 15.5, CROMO, 1.6); g.fillStyle = '#08090b'; g.fillRect(-14, 53.2 + k * 5, 28, 1.8); }
      tubo(95, 7, 14.5, NEGRO); tubo(102, 76, 16); placa(-19, 100, 13, 30); g.fillStyle = '#28aee4'; g.beginPath(); g.arc(3, 108, 2.4, 0, 7); g.fill(); g.fillStyle = '#d8382f'; g.beginPath(); g.arc(3, 115, 2.4, 0, 7); g.fill();
      g.fillStyle = '#14181c'; g.beginPath(); g.roundRect(-7, 133, 8, 6, 2); g.fill(); linea(143, 16); linea(166, 16);
      pomo(172, 18, 20); tubo(190, 10, 15.5); linea(196, 15.5);
      for (const [c, a] of [['#30383f', 3.6], ['#f0f5f8', 1.8]]) { g.strokeStyle = c; g.lineWidth = a; g.lineJoin = 'round'; g.beginPath(); g.moveTo(3, 156); g.lineTo(-7, 183); g.lineTo(14, 183); g.closePath(); g.stroke(); } // argolla
    } else {
      tubo(27, 6, 7, COBRE); tubo(32, 13, 13, ORO, 3); linea(36, 13, '#4a3510aa'); linea(41, 13, '#4a3510aa'); tubo(45, 11, 7, ORO);
      tubo(55, 47, 10, NEGRO); for (let k = 0; k < 7; k++) tubo(56 + k * 6.6, 4.6, 15.5, NEGRO, 2.2);
      tubo(101, 36, 15.5); linea(103, 15.5); perilla(-16, 122, CROMO, 6, 7); perilla(19, 158, NEGRO, 9, 11); estrias(135, 30, 16.5); placa(5, 106, 13, 33);
      pomo(164, 24, 19.5); tubo(188, 12, 16); linea(192, 16);
    }
  }
}
// Hoja encendida, desde y = 0 hacia arriba. El borde saturado la separa del cielo claro.
function hoja(g, largo, an, c, luz) {
  const t = a => { g.beginPath(); g.roundRect(-a / 2, -largo, a, largo + 1, [a / 2, a / 2, 0, 0]); g.fill(); };
  g.save(); g.shadowColor = c; g.shadowBlur = luz * D; g.fillStyle = c; t(an); t(an); g.shadowBlur = luz * .45 * D; t(an); g.restore();
  g.fillStyle = '#ffffff70'; t(an * .8); g.fillStyle = '#fff'; t(an * .56);
}
let sable = 0;
function pintarEspada() {
  const k = L / 320, w = 90, base = 82 * k; // la mano agarra a 82 del emisor
  espada = lienzo(w, 200 * k + 20, g => { g.translate(w / 2, 10 + base); g.scale(k, k); g.translate(0, -82); empuñadura(g, sable); });
  Object.assign(espada, { ox: w / 2, oy: 10 + base, base });
  rayo = lienzo(w, L - base + 50, g => { g.translate(w / 2, L - base + 25); hoja(g, L - base, 12, SABLES[sable].c, 20); });
}
function pintarSelector() {
  for (const [i, b] of [...$('sables').children].entries()) {
    const v = b.firstElementChild, w = v.clientWidth, h = v.clientHeight; if (!w) return;
    v.width = w * D; v.height = h * D; const g = v.getContext('2d'), k = Math.min(h * .56, w * 1.4) / 200, a = .42; g.scale(D, D);
    const mm = 7; g.save(); g.translate(mm, mm); marcoNeon(g, w - mm * 2, h - mm * 2, [SABLES[i].c, '', '#1c3243', '#0a131c']); contorno(g, 9, 9, w - mm * 2 - 18, h - mm * 2 - 18, 9, 4); g.restore(); g.clip();
    g.translate(w / 2 - Math.sin(a) * k * 100, h - 58); g.rotate(a); g.scale(k, k); g.translate(0, -200);
    g.save(); g.translate(0, 4); hoja(g, 400, 20, SABLES[i].c, 24); g.restore(); empuñadura(g, i);
  }
}
function elegir(i) {
  audio(); sable = i; pintarEspada(); G.fase = 'inicio'; $('elige').hidden = true; $('ini').hidden = false; $('jugar').focus({ preventScroll: true });
}
function cambiarSable() { G.fase = 'sable'; $('ini').hidden = $('fin').hidden = true; $('elige').hidden = false; pintarSelector(); }
// Panel de respuesta: marco metálico, borde de neón y detalles de tablero. M es el margen que ocupa el resplandor.
const M = 14;
function contorno(g, x0, y0, w, h, c, n) {
  const a = y0 + h * .3, b = y0 + h * .7, X = x0 + w, Y = y0 + h; g.beginPath();
  [[x0 + c, y0], [X - c, y0], [X, y0 + c], [X, a], [X - n, a + n], [X - n, b - n], [X, b], [X, Y - c], [X - c, Y], [x0 + c, Y], [x0, Y - c], [x0, b], [x0 + n, b - n], [x0 + n, a + n], [x0, a], [x0, y0 + c]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath();
}
function marcoNeon(g, w, h, [neon, , medio, oscuro]) {
  g.lineJoin = 'round';
  const mt = g.createLinearGradient(0, 0, w * .35, h); [[0, '#f1f5f8'], [.22, '#9aa7b2'], [.45, '#d9e1e7'], [.7, '#7c8994'], [1, '#c3ced6']].forEach(p => mt.addColorStop(...p));
  g.save(); g.shadowColor = '#0a1a2a90'; g.shadowBlur = 9 * D; g.shadowOffsetY = 3 * D; g.fillStyle = mt; contorno(g, 0, 0, w, h, 11, 4); g.fill(); g.restore();
  g.strokeStyle = '#35414c'; g.lineWidth = 1.2; contorno(g, 0, 0, w, h, 11, 4); g.stroke(); g.strokeStyle = '#ffffffb0'; g.lineWidth = 1; contorno(g, 1.6, 1.6, w - 3.2, h - 3.2, 10.5, 4); g.stroke();
  g.fillStyle = '#141b23'; contorno(g, 6, 6, w - 12, h - 12, 10, 4); g.fill();
  const f = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * .62); f.addColorStop(0, medio); f.addColorStop(1, oscuro); g.fillStyle = f; contorno(g, 9, 9, w - 18, h - 18, 9, 4); g.fill();
  g.save(); g.clip(); g.fillStyle = '#ffffff0a'; for (let y = 10; y < h; y += 3) g.fillRect(0, y, w, 1); g.restore();
  g.save(); g.shadowColor = neon; g.strokeStyle = neon; g.lineWidth = 2; for (const b of [14, 6]) { g.shadowBlur = b * D; contorno(g, 9, 9, w - 18, h - 18, 9, 4); g.stroke(); }
  g.fillStyle = neon; g.shadowBlur = 8 * D; for (const px of [5, w - 8]) { g.beginPath(); g.roundRect(px, h * .5 - h * .11, 3, h * .22, 1.5); g.fill(); } for (const py of [2.6, h - 5.2]) { g.beginPath(); g.roundRect(w / 2 - w * .1, py, w * .2, 2.6, 1.3); g.fill(); } g.restore();
  g.fillStyle = '#35414c'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const py of [2, h - 5]) g.fillRect(w / 2 + s * (w * .15 + i * 4) - 1, py, 2, 3);
}
function adornos(g, w, h, neon, i) {
  if (h < 88) return; g.save(); g.strokeStyle = g.fillStyle = neon; g.globalAlpha = .75; g.lineWidth = 1.2; g.shadowColor = neon; g.shadowBlur = 4 * D;
  const mira = (cx, cy, r) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.moveTo(cx + 2, cy); g.arc(cx, cy, 2, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(cx + a * (r - 2), cy + b * (r - 2)); g.lineTo(cx + a * (r + 3), cy + b * (r + 3)); } g.stroke(); };
  const pista = (px, py, s) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * 10, py); g.lineTo(px + s * 17, py - 7); g.stroke(); g.beginPath(); g.arc(px + s * 18, py - 8, 1.7, 0, 7); g.fill(); };
  const barras = (px, py) => [4, 7, 5, 9, 6].forEach((b, k) => g.fillRect(px + k * 4, py - b, 2.6, b)), renglones = (px, py) => [16, 11, 14].forEach((b, k) => g.fillRect(px, py + k * 3.4, b, 1.4));
  const visor = (cx, cy, r) => { g.beginPath(); for (const a of [-1, 1]) for (const b of [-1, 1]) { g.moveTo(cx + a * r, cy + b * r * .4); g.lineTo(cx + a * r, cy + b * r); g.lineTo(cx + a * r * .4, cy + b * r); } g.stroke(); g.beginPath(); g.arc(cx, cy, r * .4, 0, 7); g.stroke(); };
  const orbita = (cx, cy) => { g.beginPath(); g.arc(cx, cy, 2.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, cy, 9, 4, -.6, 0, 7); g.stroke(); };
  const R = w - 25, B = h - 24;
  [() => { mira(R, 26, 6); renglones(19, 20); pista(19, B, 1); barras(w - 40, h - 17); }, () => { orbita(R, 25); pista(19, 28, 1); visor(26, B, 6); renglones(w - 36, h - 26); },
   () => { visor(R, 26, 7); renglones(19, 20); renglones(19, h - 27); barras(w - 40, h - 17); }, () => { mira(26, B, 5); renglones(19, 20); orbita(R, 25); pista(w - 19, B, -1); }][i]();
  g.restore();
}
function pintarPanel(txt, w, h, i) {
  return lienzo(w + M * 2, h + M * 2, g => {
    g.translate(M, M); marcoNeon(g, w, h, PAPEL[i]); adornos(g, w, h, PAPEL[i][0], i);
    let t = 22, ren; const ancho = w - 38, alto = h - (h < 88 ? 26 : 50); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (; t > 12; t--) {
      g.font = `700 ${t}px Barlow,system-ui,sans-serif`; ren = ['']; let no = false;
      for (const p of txt.split(' ')) { if (g.measureText(p).width > ancho) no = true; const u = ren.length - 1, j = (ren[u] + ' ' + p).trim(); if (g.measureText(j).width > ancho && ren[u]) ren.push(p); else ren[u] = j; }
      if (!no && ren.length * t * 1.12 < alto) break;
    }
    g.shadowColor = '#000c'; g.shadowBlur = 5 * D; g.fillStyle = '#fff'; ren.forEach((l, k) => g.fillText(l, w / 2, h / 2 + (k - (ren.length - 1) / 2) * t * 1.12 + 1));
  });
}

/* ---------- tamaños ---------- */
const PROP = 1280 / 538, altoCuadro = () => H < 520 ? 0 : Math.min(W / PROP, H * (W > 700 ? .26 : H < 640 ? .13 : .2)); // la escena en pausa, arriba de la pregunta
function ubicar() {
  if (!G.regalos.length) return;
  $('hueco').style.height = altoCuadro() + 'px';
  const arriba = $('preg').getBoundingClientRect().bottom + (H < 640 ? 12 : 20), abajo = H - bajo - Math.max(170, Math.min(180, H * .19 + 30)), chata = H < 520;
  const cols = chata ? 4 : 2, filas = 4 / cols, area = Math.min(W - 24, chata ? 860 : 560), cw = area / cols, w = Math.min(cw - 16, 240), sep = H < 640 ? 10 : 20;
  const libre = Math.max(abajo - arriba, 70 * filas + sep * (filas - 1)), h = Math.min(w * .78, (libre - sep * (filas - 1)) / filas), paso = h + sep;
  const y0 = arriba + Math.min(14, (libre - h - paso * (filas - 1)) / 2);
  G.regalos.forEach((r, i) => {
    const c = i % cols, f = i / cols | 0;
    Object.assign(r, { w, h, bx: W / 2 - area / 2 + cw * (c + .5), by: y0 + h / 2 + (filas > 1 ? f * paso : 0) });
    r.img = pintarPanel(r.txt, w, h, r.color);
  });
}
let topeD = 2.5, bajo = 0; // tope de nitidez (baja solo si el celular no da abasto) y franja que ocupa la barra del iPhone
function medir() {
  bajo = Math.min(40, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--abajo')) || 0); marcoEscena = null;
  D = Math.min(devicePixelRatio || 1, topeD); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D;
  L = G.fase === 'duelo' ? Math.max(120, Math.min(280, H * .3)) : Math.max(110, Math.min(200, H * .22)); reposo = { x: W / 2, y: H - 118 - bajo };
  cabina = null; pintarFondo(); pintarEspada(); pintarSelector(); if (!E.mano) { E.x = reposo.x; E.y = reposo.y; }
  copos = Array.from({ length: calmo ? 0 : 46 }, () => ({ x: azar(0, W), y: azar(0, H), r: azar(1, 2.8), v: azar(18, 46), f: azar(0, 6) }));
  ubicar(); medirDuelo(); if (G.fase === 'duelo') D3?.medir();
}

/* ---------- intro: un minuto de espacio visto desde la cabina ---------- */
// Recorrido de la cámara. Cada plano es [inicio, [segundo, foco], ...] y el foco va de 0 (izquierda) a 1 (derecha) del video.
const RECORRIDO = [
  [0, [0, .5], [2.5, .3], [4.3, .27], [5.6, .42], [14.9, .48]],
  [14.93, [15, .48], [17, .5], [18.5, .63], [20.5, .6], [22, .5], [23, .44], [24, .46], [25, .35], [28, .3]],
  [28.36, [28.4, .45], [29.5, .5], [31.6, .52]],
  [31.7, [31.7, .38], [34, .45], [35.5, .4], [37.5, .52], [38.7, .42], [40.5, .62], [42.6, .42]],
  [43.04, [43.1, .6], [45, .66], [46.1, .8], [47, .7], [49.3, .66]],
  [49.38, [49.4, .6], [50.2, .5], [51.3, .8], [52.3, .72]],
  [52.39, [52.4, .68], [53.5, .6], [55.9, .5]],
  [55.93, [56, .52], [57.5, .5], [60, .38]]];
function focoIntro(t) {
  const p = RECORRIDO.findLast(p => p[0] <= t).slice(1), i = p.findIndex(k => k[0] > t); if (i < 1) return i ? p.at(-1)[1] : p[0][1];
  const [a, b] = [p[i - 1], p[i]], u = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u);
}
let cabina, introBajada, camara = { c: .5, v: 0 };
fetch('escenas/intro.mp4').then(r => r.ok ? r.blob() : null).then(b => { if (b) introBajada = URL.createObjectURL(b); }).catch(() => { });
// Palanca: x e y van de -1 a 1; tx y ty son hacia dónde la lleva el dedo, el mouse o las flechas. Al soltarla vuelve al centro.
const palanca = { x: 0, y: 0, tx: 0, ty: 0, id: null, px: 0, py: 0, usada: false };
function llevarPalanca(a, b) { const n = Math.max(1, Math.hypot(a, b)); palanca.tx = a / n; palanca.ty = b / n; if (n > 1 || Math.hypot(a, b) > .3) palanca.usada = true; }
function soltarPalanca() { palanca.id = null; palanca.tx = palanca.ty = 0; }
cv.addEventListener('pointerdown', e => { if (G.fase !== 'intro' || e.button) return; Object.assign(palanca, { id: e.pointerId, px: e.clientX, py: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch { } });
cv.addEventListener('pointermove', e => { if (G.fase === 'intro' && e.pointerId === palanca.id) llevarPalanca((e.clientX - palanca.px) / 60, (e.clientY - palanca.py) / 60); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === palanca.id) soltarPalanca(); });
const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', e => { if (G.fase === 'intro' && FLECHAS[e.key]) llevarPalanca(...FLECHAS[e.key]); }); addEventListener('keyup', e => { if (FLECHAS[e.key]) soltarPalanca(); });
// En el celular también se dirige inclinándolo. Se usa la dirección de la gravedad, que no salta aunque el teléfono esté parado, y la posición del comienzo cuenta como centro.
const inclina = { x: 0, y: 0, base: null, pedido: false };
function pedirInclinacion() { // en iPhone hay que pedir permiso dentro de un toque
  if (inclina.pedido || calmo || !window.DeviceOrientationEvent) return; inclina.pedido = true;
  const oir = () => addEventListener('deviceorientation', inclinar);
  if (DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then(p => { if (p === 'granted') oir(); }).catch(() => { }); else oir();
}
function inclinar(e) {
  if (G.fase !== 'intro' || e.beta === null || e.gamma === null) return;
  const g = Math.PI / 180, b = e.beta * g, c = e.gamma * g, a = (screen.orientation?.angle ?? window.orientation ?? 0) * g;
  const gx = Math.cos(b) * Math.sin(c), gy = -Math.sin(b), gz = -Math.cos(b) * Math.cos(c), lado = Math.asin(Math.max(-1, Math.min(1, gx * Math.cos(a) - gy * Math.sin(a)))), alto = Math.atan2(-(gx * Math.sin(a) + gy * Math.cos(a)), -gz);
  const vuelta = d => Math.atan2(Math.sin(d), Math.cos(d)), k = inclina.base; if (!k || k.a !== a) { inclina.base = { lado, alto, a }; inclina.x = inclina.y = 0; return; }
  k.lado += (lado - k.lado) * .0015; k.alto += vuelta(alto - k.alto) * .0015; // si se cambia de postura, el centro se acomoda de a poco
  inclina.x = Math.max(-1, Math.min(1, (lado - k.lado) / .35)); inclina.y = Math.max(-1, Math.min(1, vuelta(k.alto - alto) / .35));
}
function dibujarPalanca() {
  const ancho = W > H, bx = ancho ? W * .3 : W / 2, by = H - Math.max(14, H * .03), l = Math.min(84, (H - tablero()) * .4), { x: a, y: b } = palanca, e = l / 84;
  x.save(); x.translate(bx, by);
  for (const [c, rx, ry, o] of [['#05080b', 44, 17, 3], ['#4b5762', 41, 15, 0], ['#1a2026', 36, 12, 0], ['#0a0d10', 24, 8, -1]]) { x.fillStyle = c; x.beginPath(); x.ellipse(0, o, rx * e, ry * e, 0, 0, 7); x.fill(); }
  x.rotate(a * .5); const h = l * (1 - b * .16), v = x.createLinearGradient(-6 * e, 0, 6 * e, 0); [[0, '#3a444d'], [.35, '#dfe7ed'], [.6, '#8d99a4'], [1, '#2a3239']].forEach(p => v.addColorStop(...p)); x.fillStyle = v; x.fillRect(-5 * e, -h * .6, 10 * e, h * .6);
  x.fillStyle = '#0c1013'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(0, -3 - i * 4 * e, (17 - i * 3) * e, 5 * e, 0, 0, 7); x.fill(); x.strokeStyle = '#323b43'; x.lineWidth = 1; x.stroke(); }
  x.translate(0, -h); x.scale(e * (1 + b * .1), e * (1 + b * .1)); const m = x.createLinearGradient(-15, 0, 15, 0); [[0, '#0d1114'], [.35, '#56626d'], [.6, '#2c353d'], [1, '#07090b']].forEach(p => m.addColorStop(...p)); x.fillStyle = m; x.strokeStyle = '#05080b'; x.lineWidth = 2; x.beginPath(); x.roundRect(-14, -14, 28, 54, 12); x.fill(); x.stroke();
  x.strokeStyle = '#05080b'; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-10, 14 + i * 6); x.lineTo(10, 14 + i * 6); x.stroke(); }
  x.shadowColor = '#ff4b55'; x.shadowBlur = (palanca.id === null ? 5 : 16) * D; x.fillStyle = palanca.id === null ? '#d83a45' : '#ff6a72'; x.beginPath(); x.arc(0, -3, 6.5, 0, 7); x.fill(); x.restore();
  if (!palanca.usada && performance.now() - G.nace < 12000) { x.font = '700 15px Barlow,sans-serif'; x.textAlign = 'right'; x.fillStyle = '#6ff3f5'; x.fillText(inclina.base ? 'Incliná el celu' : 'Mové', bx - 56 * e - 6, by - 14); x.fillText(inclina.base ? 'o usá la palanca' : 'la palanca', bx - 56 * e - 6, by + 4); }
}
function verIntro() {
  soltarPalanca(); palanca.x = palanca.y = inclina.x = inclina.y = 0; inclina.base = null; palanca.usada = false; pedirInclinacion(); $('cine').classList.add('intro');
  G.trabado = 0; G.visto = -1; G.fase = 'intro'; G.nace = performance.now(); camara = { c: .5, v: 0 }; soltar(); video.src = introBajada || 'escenas/intro.mp4';
  $('escena').textContent = ''; $('saltar').textContent = 'Omitir'; $('cine').hidden = false; volumen(); verEscena();
}
const tablero = () => H * (W > H ? .72 : .69); // altura donde empieza el tablero
function pintarCabina() {
  const yd = tablero(), top = H * .055, a = W * .04, P = [[W * .2, top], [W * .8, top], [W - a, H * .2], [W - a, yd - H * .08], [W * .82, yd], [W * .18, yd], [a, yd - H * .08], [a, H * .2]];
  const forma = g => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
  cabina = lienzo(W + 80, H + 80, g => {
    g.translate(40, 40); g.lineJoin = g.lineCap = 'round';
    const m = g.createLinearGradient(0, 0, 0, H); [[0, '#1b2228'], [.3, '#39434c'], [.62, '#262e35'], [1, '#0b0f13']].forEach(p => m.addColorStop(...p)); g.fillStyle = m; g.fillRect(-40, -40, W + 80, H + 80);
    g.strokeStyle = '#0a0e12'; g.lineWidth = 2; for (const [p, q] of [[P[0], [W * .1, -40]], [P[1], [W * .9, -40]], [P[2], [W + 40, H * .13]], [P[7], [-40, H * .13]], [P[3], [W + 40, yd - H * .02]], [P[6], [-40, yd - H * .02]]]) { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
    // ventana: se recorta y queda un vidrio con reflejos
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; forma(g); g.fill(); g.globalCompositeOperation = 'source-over';
    g.save(); forma(g); g.clip(); const v = g.createLinearGradient(0, top, W, yd); [[0, '#bfe4ff2e'], [.2, '#bfe4ff08'], [.42, '#bfe4ff00'], [.47, '#bfe4ff17'], [.56, '#bfe4ff0c'], [.57, '#bfe4ff00'], [1, '#bfe4ff14']].forEach(p => v.addColorStop(...p)); g.fillStyle = v; g.fillRect(0, 0, W, H);
    const viga = (x1, y1, x2, y2, n) => { for (const [c, l, o] of [['#05080b', n + 5, 1.5], ['#2b343c', n, 0], ['#596671', n * .45, -n * .16], ['#9fb0bd', 1.2, -n * .38]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x1, y1 + o); g.lineTo(x2, y2 + o); g.stroke(); } };
    const n = Math.max(8, Math.min(W, H) * .028); viga(W * .37, top, a, H * .31, n); viga(W * .63, top, W - a, H * .31, n); viga(a, yd - H * .19, W * .27, yd, n); viga(W - a, yd - H * .19, W * .73, yd, n); g.restore();
    for (const [c, l] of [['#05080b', 19], ['#333d46', 14], ['#5b6873', 8], ['#1c2329', 4]]) { g.strokeStyle = c; g.lineWidth = l; forma(g); g.stroke(); } g.strokeStyle = '#a9c4d680'; g.lineWidth = 1; forma(g); g.stroke();
    g.fillStyle = '#10161b'; P.forEach((p, i) => { const q = P[(i + 1) % 8]; for (let k = 1; k < 6; k++) { g.beginPath(); g.arc(p[0] + (q[0] - p[0]) * k / 6, p[1] + (q[1] - p[1]) * k / 6, 1.7, 0, 7); g.fill(); } });
    // tablero
    const t = g.createLinearGradient(0, yd, 0, H); [[0, '#4a555f'], [.05, '#2a323a'], [.5, '#1a2026'], [1, '#07090c']].forEach(p => t.addColorStop(...p)); g.fillStyle = t; g.beginPath(); g.moveTo(-40, yd + H * .045); g.lineTo(W * .16, yd + 5); g.lineTo(W * .84, yd + 5); g.lineTo(W + 40, yd + H * .045); g.lineTo(W + 40, H + 40); g.lineTo(-40, H + 40); g.fill(); g.strokeStyle = '#8b9ba8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-40, yd + H * .045); g.lineTo(W * .16, yd + 5); g.lineTo(W * .84, yd + 5); g.lineTo(W + 40, yd + H * .045); g.stroke();
    const { R, cy, sw, sh } = medidas(); for (const q of [.24, .3]) { g.strokeStyle = '#05080b'; g.lineWidth = 2; g.beginPath(); g.moveTo(-40, yd + H * q * .93); g.lineTo(W + 40, yd + H * q * .93); g.stroke(); }
    for (const sx of [W * .06, W * .94 - sw]) { g.fillStyle = '#05080b'; g.beginPath(); g.roundRect(sx - 6, cy - sh / 2 - 6, sw + 12, sh + 12, 8); g.fill(); g.strokeStyle = '#66757f'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#04191d'; g.beginPath(); g.roundRect(sx, cy - sh / 2, sw, sh, 4); g.fill(); }
    for (const [c, r] of [['#66757f', R + 9], ['#0a0e12', R + 7], ['#39444d', R + 4], ['#04191d', R]]) { g.fillStyle = c; g.beginPath(); g.arc(W / 2, cy, r, 0, 7); g.fill(); }
  });
}
function medidas() { const yd = tablero(); return { yd, R: Math.min(W * .15, H * .078), cy: yd + H * .118, sw: Math.min(W * .25, H * .2), sh: H * .115 }; }
function dibujarIntro(dt, ya) {
  if (!cabina) pintarCabina();
  const li = Math.min(1, dt * 7); const tope = v => Math.max(-1, Math.min(1, v)); palanca.x += (tope(palanca.tx + inclina.x) - palanca.x) * li; palanca.y += (tope(palanca.ty + inclina.y) - palanca.y) * li; const { x: jx, y: jy } = palanca;
  const t = video.currentTime, c = focoIntro(t), dv = (c - camara.c) / dt; camara.c = c; camara.v += ((Math.abs(dv) > 1.5 || !dt ? 0 : dv) - camara.v) * Math.min(1, dt * 4);
  const { yd, R, cy, sw, sh } = medidas(), vive = calmo ? 0 : 1, mx = vive * (Math.sin(ya / 1900) * 5 - camara.v * 45) - jx * 9, my = vive * Math.sin(ya / 1300) * 4 - jy * 8, gira = jx * .018 + vive * (camara.v * .05 + Math.sin(ya / 2600) * .004);
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  if (video.readyState > 1) { const h = yd + 30, k = Math.max(W / 1280, h / 544) * 1.2, w = 1280 * k, sobra = 272 * k - h / 2 - 14; x.save(); x.translate(W / 2, h / 2); x.rotate(-gira * 1.5 - jx * .07); x.drawImage(video, Math.max(W / 2 + 8 - w, Math.min(-W / 2 - 8, -(c + jx * .15) * w)), -272 * k + Math.max(-sobra, Math.min(sobra, vive * Math.sin(ya / 1300) * 3 - jy * sobra)), w, 544 * k); x.restore(); }
  // mira en el vidrio
  x.save(); x.translate(W / 2 + jx * 16, yd * .53 + jy * 16); x.strokeStyle = '#6ff3f5'; x.globalAlpha = .55; x.lineWidth = 1.4; const q = Math.min(W, yd) * .13; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.arc(0, 0, q, -.5, .5); x.moveTo(q - 5, 0); x.lineTo(q + 11, 0); x.stroke(); } x.restore();
  x.save(); x.translate(W / 2 + mx, H / 2 + my); x.rotate(gira); x.translate(-W / 2, -H / 2); x.drawImage(cabina, -40, -40, W + 80, H + 80);
  // radar
  const s = ya / 900; x.save(); x.translate(W / 2, cy); x.strokeStyle = '#2fd9c4'; x.fillStyle = '#2fd9c4'; x.lineWidth = 1; x.globalAlpha = .5; for (const r of [1, .66, .33]) { x.beginPath(); x.arc(0, 0, (R - 3) * r, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(-R + 3, 0); x.lineTo(R - 3, 0); x.moveTo(0, -R + 3); x.lineTo(0, R - 3); x.stroke();
  for (let i = 0; i < 14; i++) { x.globalAlpha = .28 * (1 - i / 14); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R - 3, s - (i + 1) * .07, s - i * .07); x.fill(); }
  for (const [a, d] of [[.6, .5], [2.1, .75], [3.7, .4], [5.2, .68]]) { const f = ((s - a) % 6.283 + 6.283) % 6.283; x.globalAlpha = Math.max(.12, 1 - f / 5); x.beginPath(); x.arc(Math.cos(a) * R * d, Math.sin(a) * R * d, 2.6, 0, 7); x.fill(); } x.restore();
  // pantallas laterales
  x.save(); x.globalAlpha = .9; const iz = W * .06, de = W * .94 - sw, ay = cy - sh / 2; for (let i = 0; i < 7; i++) { const v = .25 + .65 * Math.abs(Math.sin(ya / (700 + i * 130) + i * 1.7)), b = (sw - 12) / 7; x.fillStyle = v > .78 ? '#ff9d33' : '#2fd9c4'; x.fillRect(iz + 6 + i * b, ay + sh - 6 - (sh - 12) * v, b - 3, (sh - 12) * v); }
  x.strokeStyle = '#ff9d33'; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30; x[i ? 'lineTo' : 'moveTo'](de + 6 + u * (sw - 12), ay + sh * .5 + Math.sin(u * 11 + ya / 260) * sh * .24 * Math.sin(u * 3.14)); } x.stroke(); x.fillStyle = '#ff9d3366'; for (let i = 1; i < 4; i++) x.fillRect(de + 6, ay + sh * i / 4, sw - 12, 1); x.restore();
  // luces del tablero
  const cols = W > H ? 24 : 12; for (let f = 0; f < 2; f++) for (let i = 0; i < cols; i++) { const on = Math.sin(ya / (600 + (i * 37 + f * 91) % 500) + i * 2.3 + f) > -.2, col = ['#ff5656', '#ffd873', '#2fd9c4', '#7fb2ff', '#e8f4ff'][(i * 3 + f * 2) % 5]; x.globalAlpha = on ? 1 : .22; x.fillStyle = col; x.beginPath(); x.roundRect(W * .07 + i * W * .86 / cols, yd + H * .188 + f * H * .012, W * .86 / cols - 6, Math.max(3, H * .0065), 2); x.fill(); } x.globalAlpha = 1;
  x.restore(); dibujarPalanca();
  const n = Math.max(0, 1 - (ya - G.nace) / 1300); if (n) { x.globalAlpha = n; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
}

/* ---------- partida ---------- */
function empezar(conIntro) {
  audio();
  Object.assign(G, { i: -1, vidas: 3, pts: 0, racha: 0, bien: 0, lista: ESCENAS.map(l => l[Math.random() * l.length | 0]) });
  $('ini').hidden = $('fin').hidden = true; if (conIntro) verIntro(); else siguiente();
}
function marcador() {
  $('num').textContent = `${G.i + 1} de ${G.lista.length}`; $('pts').textContent = G.pts;
  pintarVidas(G.vidas);
}
function pintarVidas(n) {
  $('vidas').setAttribute('aria-label', `${n} vidas`);
  $('vidas').innerHTML = [0, 1, 2].map(i => i < n ? '<svg class="viva" viewBox="0 0 20 26"><path d="M10 0 19 7 10 26 1 7z" fill="#1fb9c4"/><path d="M10 0 14 8 10 26 6 8z" fill="#7ff3f5"/><path d="M10 0 6 8 1 7z" fill="#c9ffff"/><path d="M14 8 19 7 10 26z" fill="#0d8a98"/></svg>' : '<svg viewBox="0 0 20 26"><path d="M10 0 19 7 10 26 1 7z" fill="#5f8fa3"/><path d="M10 0 14 8 10 26 6 8z" fill="#6f9fb2"/></svg>').join('');
}
function siguiente() {
  $('dato').hidden = true;
  if (++G.i >= G.lista.length || G.vidas <= 0) return terminar();
  G.q = G.lista[G.i]; G.regalos = []; soltar(); document.body.classList.remove('jugando'); $('hud').hidden = $('teclas').hidden = true;
  cabina = null; $('cine').classList.remove('intro'); $('saltar').textContent = 'Omitir escena'; $('escena').textContent = `Escena ${G.i + 1} de ${G.lista.length}`; bajar(G.i); video.src = bajadas[G.i] || `escenas/${G.i + 1}.mp4`; bajar(G.i + 1);
  if (vertical()) { video.play().catch(() => { }); video.pause(); pedirGiro('girar'); } // ese play dentro del toque habilita al iPhone a arrancar solo al girar
  else arrancar();
}
// En el celular la escena se ve acostada y la pregunta se juega en vertical.
const celu = () => navigator.maxTouchPoints > 0 && Math.min(W, H) < 600;
// Si la pantalla sigue vertical (giro bloqueado), la escena se dibuja acostada igual y llena la pantalla.
const vertical = () => H > W && W < 700;
function acostar() { const r = G.rotado = G.fase === 'escena' && vertical(); document.body.classList.toggle('rotado', r); }
function pedirGiro(fase) {
  G.fase = fase; G.giro = performance.now() + 2600; volumen(); $('girar').className = fase; $('girar').hidden = false;
  $('giro').textContent = fase === 'girar' ? 'Girá el celular para ver la escena' : 'Volvé a ponerlo vertical para responder'; $('girado').textContent = fase === 'girar' ? 'Ya lo giré' : 'Responder así';
}
function revisarGiro() { if (G.fase === 'girar' && W > H) arrancar(); else if (G.fase === 'volver' && H > W) preguntar(); else if (G.fase === 'escena') acostar(); }
function arrancar() { G.trabado = 0; G.visto = -1; G.fase = 'escena'; acostar(); $('girar').hidden = true; $('cine').hidden = false; volumen(); verEscena(); }
function finEscena() {
  if (G.fase === 'intro') { video.pause(); $('cine').hidden = true; return siguiente(); }
  if (G.fase !== 'escena') return; video.pause(); $('cine').hidden = true; document.body.classList.remove('rotado');
  if (celu() && W > H) pedirGiro('volver'); else preguntar();
}
// Cada escena se baja mientras se juega la anterior. Si todavía no llegó, se reproduce directo de la red.
const bajadas = [], cuadros = [];
function bajar(i) {
  if (i >= ESCENAS.length || cuadros[i]) return; cuadros[i] = new Image(); cuadros[i].src = `escenas/${i + 1}.jpg`;
  fetch(`escenas/${i + 1}.mp4`).then(r => r.ok ? r.blob() : null).then(b => { if (b) bajadas[i] = URL.createObjectURL(b); }).catch(() => { });
}
function verEscena() { $('ver').hidden = true; video.play().catch(e => { if (e.name === 'NotAllowedError') $('ver').hidden = false; }); } // si el navegador exige un toque, aparece el botón
function pausarVideo(si) { if (G.fase !== 'escena' && G.fase !== 'intro') return; if (si) video.pause(); else verEscena(); }
function preguntar() {
  $('girar').hidden = true; $('hud').hidden = $('teclas').hidden = false; document.body.classList.add('jugando');
  G.t = SEGUNDOS; G.fase = 'juego'; volumen(); G.nace = performance.now(); $('preg').textContent = G.q.p;
  const col = mezclar([0, 1, 2, 3]);
  G.regalos = mezclar(G.q.r).map((txt, i) => ({ txt, ok: txt === G.q.r[0], color: col[i], f: azar(0, 6), dentro: 0, tajos: [], golpe: 0, listo: true }));
  $('teclas').replaceChildren(...G.regalos.map(r => { const b = document.createElement('button'); b.textContent = r.txt; b.onclick = () => cortar(r, { x: r.x, y: r.y }, .3); return b; }));
  ubicar(); marcador();
}
function resolver(ok, titulo) {
  G.fase = 'dato'; G.leido = performance.now() + 900; G.espera = performance.now() + (ok ? 5000 : 6500);
  if (ok) { G.racha++; G.bien++; G.pts += 100 + Math.ceil(G.t) * 5 + (G.racha - 1) * 25; campanas(); navigator.vibrate?.(35); }
  else { G.racha = 0; G.vidas--; cargar3D(); error(); navigator.vibrate?.([60, 50, 60]); }
  const b = document.createElement('b'); b.textContent = titulo; $('dato').replaceChildren(b, G.q.d); $('dato').className = ok ? '' : 'mal'; $('dato').hidden = false; marcador();
}
function cortar(r, p, ang) {
  if (G.fase !== 'juego' || r.corte || $('ajustes').open) return; r.corte = true; sonarCorte();
  for (const s of [-1, 1]) mitades.push({ img: r.img, x: r.x, y: r.y, w: r.w, h: r.h, px: p.x - r.x, py: p.y - r.y, ang, s, vx: -Math.sin(ang) * s * 130, vy: Math.cos(ang) * s * 130 - 90, g: 0, vg: s * azar(.8, 1.8), t: 0 });
  for (let i = 0; i < (calmo ? 8 : 34); i++) { const a = azar(0, 6.3), v = azar(60, 330); chispas.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, dur: azar(.5, 1.1), c: [PAPEL[r.color][0], PAPEL[r.color][1], SABLES[sable].c][i % 3], r: azar(2, 5) }); }
  resolver(r.ok, r.ok ? (G.racha >= 2 ? `¡Correcto! Racha de ${G.racha + 1}` : '¡Correcto!') : `Era: ${G.q.r[0]}`);
}
// duelo: sin definir al terminar la trivia, 'gano' o 'cayo' al volver del duelo
function terminar(duelo) {
  G.fase = 'fin'; G.regalos = []; soltar(); document.body.classList.remove('jugando'); $('hud').hidden = $('teclas').hidden = true; $('fin').hidden = false;
  let rec = 0; try { rec = +localStorage.tajo || 0; localStorage.tajo = Math.max(rec, G.pts); } catch { }
  $('rango').textContent = duelo ? (duelo === 'gano' ? 'Duelo ganado' : 'Te vencieron') : G.bien === G.lista.length ? 'Filo legendario' : G.bien >= G.lista.length * .7 ? 'Gran espadachín' : G.bien >= G.lista.length * .4 ? 'Buen pulso' : 'A practicar';
  const gano = G.vidas > 0 || duelo === 'gano', chance = !gano && !duelo; $('pelear').hidden = !chance; $('otra').className = chance ? 'cambiar' : 'b';
  $('msj').textContent = gano ? (nombre ? nombre + ': ' : '') + REGALO.mensaje : chance ? REGALO.ultima : REGALO.siPierde; $('firma').textContent = gano ? REGALO.firma : '';
  $('total').textContent = G.pts; $('res').textContent = `${G.bien} de ${G.lista.length} correctas. ${G.pts > rec ? 'Es tu nuevo récord.' : `Tu récord es ${rec}.`}`;
}

/* ---------- espada ---------- */
// Al agarrarlo sale solo el mango; después gira y se centra, se enciende, y recién ahí sigue al dedo y corta (tiempos en ms).
const FUERA = 280, PRENDE = 800, LISTO = 1050;
const soltar = () => { if (E.prendida) sonar('apaga', .4); E.mano = E.prendida = false; E.punta = null; E.suelta = 0; };
function agarrar(px, py, raton = false) { if (!E.mano) { E.saca = performance.now(); E.prendida = false; } E.mano = true; E.raton = raton; E.cx = E.x + Math.sin(E.a) * L; E.cy = E.y - Math.cos(E.a) * L; E.suelta = 0; E.tx = px; E.ty = py; E.gracia = Math.max(performance.now(), E.saca + LISTO) + 220; E.punta = null; }
cv.addEventListener('pointerdown', e => {
  audio(); if (!['juego', 'dato', 'duelo'].includes(G.fase)) return;
  if (G.fase === 'dato' && performance.now() > G.leido) G.espera = 0;
  if (e.pointerType === 'mouse') return;
  if (E.mano && !E.raton && !E.suelta && e.pointerId !== E.id) return; // otro dedo no se lleva el sable
  // en pantalla táctil hay que agarrarla: vale toda la franja de nieve
  if (e.clientY > H - 200 - bajo || Math.hypot(e.clientX - E.x, e.clientY - E.y) < 90) { E.id = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { } agarrar(e.clientX, e.clientY); }
  else E.aviso = performance.now() + 1500;
});
cv.addEventListener('pointermove', e => {
  const m = e.pointerType === 'mouse'; cv.classList.toggle('mouse', m);
  if (m && ['juego', 'dato', 'duelo'].includes(G.fase)) { if (!E.mano || !E.raton) agarrar(e.clientX, e.clientY, true); E.tx = e.clientX; E.ty = e.clientY; }
  else if (E.mano && e.pointerId === E.id) { E.tx = e.clientX; E.ty = e.clientY; }
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === E.id && e.pointerType !== 'mouse') E.suelta = performance.now() + 90; });
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') soltar(); });
addEventListener('keydown', e => { const r = G.regalos[+e.key - 1]; if (r && !e.repeat) cortar(r, { x: r.x, y: r.y }, .3); });

function mover(dt, ya) {
  if (E.suelta && ya > E.suelta) soltar();
  const t = E.mano ? ya - E.saca : 0, listo = E.mano && t >= LISTO;
  if (E.mano && !E.prendida && t >= PRENDE) { E.prendida = true; sonar('enciende', .6); libre = ya + 500; }
  const m = listo && E.raton, ox = m ? E.cx : E.x, oy = m ? E.cy : E.y, k = 1 - Math.exp(-dt * (listo ? (t - LISTO > 300 ? 1e4 : 12 + (t - LISTO) * .15) : E.mano ? 14 : 9)), d = listo ? { x: E.tx, y: E.ty } : E.mano ? { x: W / 2, y: reposo.y - 75 } : reposo;
  // con el dedo se lleva la empuñadura; con el mouse el cursor es la punta, así corta justo donde apunta
  if (m) { E.cx += (d.x - E.cx) * k; E.cy += (d.y - E.cy) * k; } else { E.x += (d.x - E.x) * k; E.y += (d.y - E.y) * k; }
  E.luz += ((E.prendida ? 1 : 0) - E.luz) * Math.min(1, dt * 16); E.vx += (((m ? E.cx : E.x) - ox) / dt - E.vx) * Math.min(1, dt * 18);
  const obj = listo ? Math.max(-.5, Math.min(.5, E.vx / 1600)) : E.mano ? (t < FUERA ? Math.PI : 0) : Math.PI - .12 + (ya < E.aviso ? Math.sin(ya / 45) * .16 : 0);
  const [fuerza, freno] = E.mano && !listo ? [170, 24] : [420, 34]; // al salir de la nieve gira más despacio, para que se vea
  for (let i = 0; i < 6; i++) { E.va += ((obj - E.a) * fuerza - E.va * freno) * dt / 6; E.a += E.va * dt / 6; }
  if (m) { E.x = E.cx - Math.sin(E.a) * L; E.y = E.cy + Math.cos(E.a) * L; } else { E.cx = E.x + Math.sin(E.a) * L; E.cy = E.y - Math.cos(E.a) * L; }
  const p = { x: E.x + Math.sin(E.a) * L, y: E.y - Math.cos(E.a) * L }, q = E.punta; E.punta = listo ? p : null;
  if (listo) estela.push({ ...p, t: ya }); while (estela.length && (ya - estela[0].t > 130 || !listo)) estela.shift();
  if (q && listo) sonarMover(Math.hypot(p.x - q.x, p.y - q.y) / dt, ya);
  if (!q || !E.mano || ya < E.gracia || G.fase !== 'juego' || ya - G.nace < 550) return;
  // Cada pasada rápida de la punta deja un tajo, desde cualquier lado; al tercero la tarjeta se rompe.
  const dist = Math.hypot(p.x - q.x, p.y - q.y), n = Math.ceil(dist / 5), rapido = dist / dt > VEL_CORTE;
  for (let i = 1; i <= n; i++) {
    const u = { x: q.x + (p.x - q.x) * i / n, y: q.y + (p.y - q.y) * i / n };
    for (const r of G.regalos) {
      if (Math.abs(u.x - r.x) >= r.w / 2 || Math.abs(u.y - r.y) >= r.h / 2) { r.dentro = 0; r.listo = true; continue; } // para otro tajo tiene que salir
      if (!rapido || !r.listo || ya - r.golpe < 220) continue;
      r.dentro += dist / n; if (r.dentro < LARGO_CORTE) continue;
      if (tajear(r, u, Math.atan2(p.y - q.y, p.x - q.x), ya)) return;
    }
  }
}
function tajear(r, u, ang, ya) {
  r.listo = false; r.golpe = ya; r.dentro = 0;
  if (r.tajos.length + 1 >= GOLPES) { cortar(r, u, ang); return true; }
  r.tajos.push({ x: u.x - r.x, y: u.y - r.y, ang }); sonarCorte(); navigator.vibrate?.(20);
  for (let i = 0; i < (calmo ? 3 : 10); i++) { const a = azar(0, 6.3), v = azar(50, 220); chispas.push({ x: u.x, y: u.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, dur: azar(.3, .7), c: [PAPEL[r.color][0], PAPEL[r.color][1], SABLES[sable].c][i % 3], r: azar(1.5, 3.5) }); }
}

/* ---------- cuadro a cuadro ---------- */
function explosiones(ya) {
  [[.05, .8, .95, 0], [.96, .79, .75, 1700], [.24, .765, .42, 2900]].forEach(([px, py, k, f]) => {
    const t = calmo ? .35 : (ya + f) % 4200 / 4200, z = k * (.55 + .5 * Math.sqrt(t)) * Math.min(1, H / 760); x.globalAlpha = Math.min(1, t * 12) * Math.max(0, 1 - t * t * 1.15); x.drawImage(explosion, px * W - 75 * z, py * H - 104 * z, 150 * z, 130 * z);
  }); x.globalAlpha = 1;
}
let marcoEscena = null;
function pintarMarco(w, h) { // el resplandor se pinta una sola vez: calcularlo en cada cuadro traba los celulares lentos
  if (marcoEscena && marcoEscena.w === w + 40 && marcoEscena.h === h + 40) return marcoEscena;
  return marcoEscena = lienzo(w + 40, h + 40, g => { g.translate(20, 20); g.shadowColor = '#8fdcff'; g.shadowBlur = 12 * D; g.strokeStyle = '#eef8ff'; g.lineWidth = 3; g.beginPath(); g.roundRect(0, 0, w, h, 13); g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#8fb6d0'; g.lineWidth = 1; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 10); g.stroke(); });
}
// Si el celular no llega a dibujar a tiempo durante el juego, baja la nitidez en vez de trabarse.
const ritmo = { n: 0, s: 0 };
function cuidarRitmo(ms) {
  if (topeD <= 1.5 || D <= 1.5 || ms > 250 || (G.fase !== 'juego' && G.fase !== 'duelo')) { ritmo.n = ritmo.s = 0; return; }
  ritmo.s += ms; if (++ritmo.n < 90) return;
  if (ritmo.s / ritmo.n > 24) { topeD = Math.max(1.5, D - .5); medir(); } ritmo.n = ritmo.s = 0;
}
function dibujar(dt, ya) {
  x.setTransform(D, 0, 0, D, 0, 0); if (G.fase === 'intro') return dibujarIntro(dt, ya);
  const tres = G.fase === 'duelo' && D3 && D3.listo; if (tres) dibujarDuelo(dt); else { x.drawImage(fondo, 0, 0, W, H); if (G.fase !== 'escena') explosiones(ya); }
  x.fillStyle = '#fff'; if (!tres) for (const c of copos) { c.y += c.v * dt; c.x += Math.sin(ya / 1400 + c.f) * 12 * dt; if (c.y > H) { c.y = -4; c.x = azar(0, W); } x.globalAlpha = .75; x.beginPath(); x.arc(c.x, c.y, c.r, 0, 7); x.fill(); } x.globalAlpha = 1;
  const e = G.fase === 'escena' ? 0 : Math.max(0, Math.min(1, (ya - G.nace) / 450));
  if (G.fase === 'escena' || G.fase === 'juego' || G.fase === 'dato') { // la escena grande, que después sube y queda en pausa sobre la pregunta
    // llena la pantalla recortando hasta un 15 %; si hace falta recortar más, deja franjas
    const s = 1 - Math.pow(1 - e, 3), [pw, ph] = G.rotado ? [H, W] : [W, H], aw = Math.min(Math.max(pw, ph * PROP), Math.min(pw, ph * PROP) * 1.15);
    const ah = aw / PROP, fh = altoCuadro(), fw = Math.min(W - 28, 572, fh * PROP), hy = G.fase === 'escena' ? 0 : $('hueco').getBoundingClientRect().top, w = aw + (fw - aw) * s, h = ah + (fh - ah) * s, f = G.fase === 'escena' ? video : cuadros[G.i];
    if (e < 1) { x.globalAlpha = 1 - s; x.fillStyle = '#05090d'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
    if (w > 1 && (f === video ? video.readyState > 1 : f && f.naturalWidth)) {
      x.save(); x.translate(W / 2, H / 2 + (hy + fh / 2 - H / 2) * s); if (G.rotado) x.rotate(Math.PI / 2 * (1 - s)); x.save(); x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 13 * s); x.clip(); const k = Math.max(w, h * PROP); x.drawImage(f, -k / 2, -k / PROP / 2, k, k / PROP); x.restore();
      if (s > 0) { const m = pintarMarco(fw, fh), q = 20; x.globalAlpha = s; x.drawImage(m, -w / 2 - q * w / fw, -h / 2 - q * h / fh, w * m.w / fw, h * m.h / fh); }
      x.restore();
    }
  }
  const sube = calmo ? 0 : Math.pow(1 - e, 3) * 60;
  for (const r of G.regalos) {
    r.x = r.bx + (calmo ? 0 : Math.sin(ya / 1300 + r.f) * 4); r.y = r.by + (calmo ? 0 : Math.sin(ya / 900 + r.f) * 6) + sube; if (r.corte) continue;
    x.save(); x.globalAlpha = G.fase === 'dato' && !r.ok ? .3 : e; x.translate(r.x, r.y); x.rotate(calmo ? 0 : Math.sin(ya / 1100 + r.f) * .025);
    const sacude = calmo ? 0 : Math.max(0, 1 - (ya - r.golpe) / 260); if (sacude) x.translate(Math.sin(ya / 18) * 6 * sacude, 0);
    if (G.fase === 'dato' && r.ok) { x.save(); x.strokeStyle = '#5dffb0'; x.shadowColor = '#1fe08a'; x.shadowBlur = 18 * D; x.lineWidth = 4; contorno(x, -r.w / 2 - 3, -r.h / 2 - 3, r.w + 6, r.h + 6, 12, 4); x.stroke(); x.restore(); }
    x.drawImage(r.img, -r.w / 2 - M, -r.h / 2 - M, r.img.w, r.img.h);
    if (r.tajos.length) { // las marcas de los tajos que ya recibió
      x.save(); contorno(x, 0 - r.w / 2, -r.h / 2, r.w, r.h, 11, 4); x.clip(); x.lineCap = 'round'; x.shadowColor = SABLES[sable].c; x.shadowBlur = 9 * D;
      for (const t of r.tajos) { const dx = Math.cos(t.ang) * r.w * .34, dy = Math.sin(t.ang) * r.w * .34; for (const [c, g] of [['#05080b', 6], ['#fff', 2]]) { x.strokeStyle = c; x.lineWidth = g; x.beginPath(); x.moveTo(t.x - dx, t.y - dy); x.lineTo(t.x + dx, t.y + dy); x.stroke(); } }
      x.restore();
    }
    x.restore();
  }
  mitades = mitades.filter(m => (m.t += dt) < 1.6);
  for (const m of mitades) {
    m.vy += 900 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.g += m.vg * dt;
    x.save(); x.globalAlpha = Math.min(1, (1.6 - m.t) * 2); x.translate(m.x, m.y); x.rotate(m.g);
    x.save(); x.translate(m.px, m.py); x.rotate(m.ang); x.beginPath(); x.rect(-600, m.s > 0 ? 0 : -600, 1200, 600); x.restore(); x.clip();
    x.drawImage(m.img, -m.w / 2 - M, -m.h / 2 - M, m.img.w, m.img.h);
    if (m.t < .35) { x.translate(m.px, m.py); x.rotate(m.ang); x.fillStyle = '#fff'; x.shadowColor = SABLES[sable].c; x.shadowBlur = 14 * D; x.fillRect(-m.w * .65, -2, m.w * 1.3, 4); } x.restore();
  }
  if (G.fase === 'duelo' && !tres) dibujarDuelo(dt);
  chispas = chispas.filter(c => (c.t += dt) < c.dur);
  for (const c of chispas) { c.vy += 420 * dt; c.x += c.vx * dt; c.y += c.vy * dt; x.globalAlpha = 1 - c.t / c.dur; x.fillStyle = c.c; x.save(); x.translate(c.x, c.y); x.rotate(c.t * 9); x.fillRect(-c.r, -c.r / 2, c.r * 2, c.r); x.restore(); } x.globalAlpha = 1;
  x.lineCap = 'round'; for (let i = 1; i < estela.length; i++) { const k = i / estela.length; x.globalAlpha = k * .6; x.strokeStyle = SABLES[sable].c; x.lineWidth = 12 * k; x.beginPath(); x.moveTo(estela[i - 1].x, estela[i - 1].y); x.lineTo(estela[i].x, estela[i].y); x.stroke(); } x.globalAlpha = 1;
  if (!['inicio', 'juego', 'dato', 'duelo'].includes(G.fase)) return;
  if (G.fase === 'inicio' && H < 560) return; // apaisado: no entra junto al botón
  const y0 = G.fase === 'inicio' ? $('jugar').getBoundingClientRect().top - reposo.y - espada.base - 78 : 0; // apoyado justo arriba del botón
  const nieve = () => { const b = G.fase === 'duelo' ? DU.baja * 210 : 0; if (b < 200) x.drawImage(monte, 0, reposo.y + y0 + b + espada.base - 24, W, 340); }; const enterrado = !E.mano || ya - E.saca < FUERA; if (!enterrado) nieve();
  x.save(); x.translate(E.x, E.y + y0); x.rotate(E.a);
  if (E.luz > .03) { const h = rayo.h - 25; x.save(); x.translate(0, -espada.base); x.scale(1, E.luz); x.drawImage(rayo, -rayo.w / 2, -h, rayo.w, rayo.h); x.restore(); }
  x.drawImage(espada, -espada.ox, -espada.oy, espada.w, espada.h); x.restore();
  if (enterrado) nieve();
  if (G.fase === 'duelo') cartelDuelo();
  if (G.fase === 'juego') { x.font = "700 20px Barlow,sans-serif"; x.textAlign = 'center'; x.fillStyle = '#12263f'; x.fillText(!E.mano ? 'Agarrá el sable' : 'Tres tajos rompen la respuesta', W / 2, H - 14 - bajo); }
}
let antes = performance.now();
// Si el video no avanza (el celular lo frenó o no hay señal) no hay que quedar trabado: primero aparece el botón para verlo y después se sigue a la pregunta.
function vigilar(dt) {
  if ((G.fase !== 'escena' && G.fase !== 'intro') || document.hidden) return;
  if (video.currentTime !== G.visto) { G.visto = video.currentTime; G.trabado = 0; $('ver').hidden = true; return; }
  G.trabado = (G.trabado || 0) + dt; if (G.trabado > 3) $('ver').hidden = false;
  if (G.trabado > (video.readyState < 3 ? 30 : 12)) { G.trabado = 0; finEscena(); }
}
function cuadro(ya) {
  requestAnimationFrame(cuadro); // primero: si algo falla al dibujar, el juego no queda congelado
  if ($('ajustes').open) { G.nace += ya - antes; G.espera += ya - antes; G.giro += ya - antes; antes = ya; dibujar(0, ya); return; } // en pausa mientras se ajusta el volumen
  cuidarRitmo(ya - antes);
  const dt = Math.max(.001, Math.min(.034, (ya - antes) / 1000)); antes = ya;
  if (G.fase === 'juego') { G.t -= dt; $('t').firstElementChild.style.transform = `scaleX(${Math.max(0, G.t / SEGUNDOS)})`; $('t').className = G.t < 5 ? 'poco' : ''; if (G.t <= 0) resolver(false, `Se acabó el tiempo. Era: ${G.q.r[0]}`); }
  if (G.fase === 'girar' && ya > G.giro) arrancar();
  if (G.fase === 'dato' && ya > G.espera) siguiente();
  vigilar(dt); mover(dt, ya); if (G.fase === 'duelo') avanzarDuelo(dt); dibujar(dt, ya);
}
const nombre = REGALO.para || new URLSearchParams(location.search).get('para') || '';
$('para').textContent = nombre ? `Un regalo para ${nombre}` : 'Un regalo de tu amigo invisible';
$('sables').replaceChildren(...SABLES.map((s, i) => { const b = document.createElement('button'), n = document.createElement('span'); n.textContent = s.n; b.append(document.createElement('canvas'), n); b.onclick = () => elegir(i); return b; }));
for (const b of document.querySelectorAll('.cambiar')) b.onclick = cambiarSable;
$('pelear').onclick = () => { audio(); empezarDuelo(); };
$('jugar').onclick = $('otra').onclick = e => { if (celu() && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => { }); empezar(e.currentTarget.id === 'jugar'); }; // Android esconde la barra del navegador; el iPhone no lo permite
$('son').onclick = () => { audio(); soltar(); $('ajustes').showModal(); pausarVideo(true); };
video.onended = video.onerror = $('saltar').onclick = finEscena; $('girado').onclick = () => { if (G.fase === 'girar') arrancar(); else preguntar(); }; $('ver').onclick = () => { audio(); G.trabado = 0; verEscena(); };
$('ajustes').onclick = e => { if (e.target === $('ajustes')) $('ajustes').close(); }; // tocar afuera cierra
$('ajustes').onclose = () => pausarVideo(false);
$('listo').onclick = () => $('ajustes').close();
$('mudo').onclick = () => { VOL.mudo = !VOL.mudo; volumen(); };
for (const k of ['musica', 'escenas', 'efectos']) $('v-' + k).oninput = e => { VOL[k] = +e.target.value; VOL.mudo = false; volumen(); };
$('v-efectos').onchange = () => sonar('corta', .75); // muestra de cómo queda
volumen(); bajar(0);
addEventListener('resize', () => { medir(); revisarGiro(); }); addEventListener('orientationchange', () => setTimeout(() => { medir(); revisarGiro(); }, 350)); medir(); document.fonts?.ready.then(ubicar); requestAnimationFrame(cuadro);
audio();

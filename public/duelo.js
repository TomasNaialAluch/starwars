// Última chance para quien pierde la trivia: tres niveles contra stormtroopers, en primera persona.
// Acá están las reglas y la proyección; la escena WebGL está en duelo3d.js. Usa el sable, los sonidos y las chispas de juego.js.

/* ---------- dificultad ---------- */
// total: soldados del nivel · juntos: a la vez · blancos: círculos a la vez · apunta: aviso antes de tirar (s) · llega: lo que tarda el láser en llegarte (s)
// pausa: descanso de cada soldado (s) · hueco: mínimo entre tiros (s) · rafaga: tiros seguidos · angulo: cuánto se puede errar el golpe · camina: m
// jefes: con cuántos caídos sale el soldado de la nieve, el del láser sostenido
const NIVELES = [
  { total: 6, juntos: 2, blancos: 1, apunta: .9, llega: 1, pausa: [.5, 1], hueco: .5, rafaga: 1, angulo: 50, camina: 0 },
  { total: 10, juntos: 3, blancos: 2, apunta: .75, llega: .8, pausa: [.4, .9], hueco: .62, rafaga: 1, angulo: 42, camina: .1, jefes: [3, 7] },
  { total: 15, juntos: 4, blancos: 3, apunta: .6, llega: .65, pausa: [.3, .7], hueco: .42, rafaga: 2, angulo: 36, camina: .22 },
];
const ALCANCE = () => Math.max(46, Math.min(70, OJOS.ancho * .15)); // px a cada lado de la hoja: la zona que golpea es mucho más ancha que el sable que se ve
const GOLPE_MIN = 160; // px/s: desde acá el movimiento elige a qué soldado va; más lento, vuelve al que tiró
const ANTES = .15, DESPUES = .07; // s alrededor de la llegada en los que el sable puede tocar el láser

/* ---------- el espacio ---------- */
// En metros: x a la derecha, y hacia arriba, d hacia el fondo. Vos estás parado en el origen, con los ojos a 1,62 m.
// Los soldados quedan a tu misma altura, con el casco sobre el horizonte: por eso se los ve de frente.
const PLANO = 1.3; // distancia a la que tenés el sable: ahí se cruzan los láseres
const OJOS = { x: 0, y: 1.62, f: 700, hor: 300, ancho: 375 };
function medirDuelo() { OJOS.f = H * (H < 520 ? 1.45 : .95); OJOS.hor = H * (H < 520 ? .42 : .37); OJOS.ancho = Math.min(W, 700); }
const proy = (px, py, d) => ({ x: W / 2 + (px - OJOS.x) * OJOS.f / d, y: OJOS.hor + (OJOS.y - py) * OJOS.f / d });
const alMundo = (sx, sy, d) => ({ x: OJOS.x + (sx - W / 2) * d / OJOS.f, y: OJOS.y - (sy - OJOS.hor) * d / OJOS.f, d });
// u: columna en pantalla · d: distancia
const PUESTOS = [{ u: -.31, d: 5.4 }, { u: .31, d: 5.8 }, { u: .01, d: 7.4 }, { u: -.18, d: 10 }, { u: .19, d: 10.8 }, { u: -.1, d: 4.8, jefe: true }];
const ALTO = 1.6, HUNDE = .1; // alto del recorte y cuánto queda bajo la nieve
// boca: punta del arma, como parte del recorte · alto: tamaño respecto de los demás · cuerpo: por dónde pasa el cuerpo a lo ancho
const TROPA = [['1', .88, .35], ['2', .8, .42], ['3', .8, .38], ['4', .9, .3], ['nieve', .983, .096, 1.2, .62]].map(([f, bx, by, alto = 1, cuerpo = .5]) => { const img = new Image(); img.src = `soldados/${f}.webp`; return { img, boca: [bx, by], alto, cuerpo }; });
const JEFE = TROPA.length - 1, AGUANTE = [2.6, 3.4], QUEMA = .8; // s que hay que sostener (primera y segunda vez) · s sin cubrir que cuestan una vida
const puestoX = p => p.u * OJOS.ancho * p.d / OJOS.f;

const DU = { nivel: 0, vidas: 3, faltan: 0, caidos: 0, t: 0, cartel: 0, tiro: 0, dolor: 0, soldados: [], rayos: [], hoja: null, golpes: [], fin: 0, baja: 0 };
let D3 = null, cargando3D = null; // escena WebGL; si el celular no puede, se dibuja en 2D con la misma perspectiva
function cargar3D() { return cargando3D ||= import('./duelo3d.js?v=3').then(m => { D3 = m.crear(); D3.medir(); }).catch(e => { console.warn('Duelo sin WebGL:', e); D3 = null; }); }

function empezarDuelo() {
  G.fase = 'duelo'; G.regalos = []; soltar(); estela.length = 0; Object.assign(DU, { vidas: 3, t: 0, dolor: 0, hoja: null, golpes: [], fin: 0, baja: 0 }); cargar3D();
  $('fin').hidden = true; $('hud').hidden = false; document.body.classList.add('jugando', 'duelo'); volumen(); medir(); abrirNivel(0);
}
function abrirNivel(n) {
  Object.assign(DU, { nivel: n, faltan: NIVELES[n].total, caidos: 0, soldados: [], rayos: [], cartel: DU.t + 1.7, tiro: DU.t + 1.7, sale: 0, jefes: 0, leccion: n === 0 ? 2 : 0 }); // leccion: los primeros láseres esperan a que pongas el sable
  marcadorDuelo();
}
function marcadorDuelo() {
  const n = NIVELES[DU.nivel], q = n.total - DU.caidos;
  $('num').textContent = `Nivel ${DU.nivel + 1} de ${NIVELES.length}`; $('pts').textContent = q === 1 ? 'Queda 1' : `Quedan ${q}`; pintarVidas(DU.vidas);
  $('t').className = ''; $('t').firstElementChild.style.transform = `scaleX(${q / n.total})`;
}
function cerrarDuelo(gano) { zumbar(0); DU.soldados = []; DU.rayos = []; document.body.classList.remove('duelo'); terminar(gano ? 'gano' : 'cayo'); medir(); if (gano) campanas(); }

/* ---------- sonidos ---------- */
function sonarLaser(vol = .13, alto = 1500, lado = 0) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime, p = ac.createStereoPanner?.();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(alto, t); o.frequency.exponentialRampToValueAtTime(160, t + .17);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .19); o.connect(g);
  if (p) { p.pan.value = Math.max(-.8, Math.min(.8, lado)); g.connect(p).connect(fx); } else g.connect(fx); o.start(t); o.stop(t + .2);
}
let zumbido = null; // ronroneo del láser sostenido: 0 apagado, 1 sin cubrir, 2 contra el sable
function zumbar(n) {
  if (!ac || (!n && !zumbido)) return;
  if (!zumbido) { const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = 92; o2.frequency.value = 139; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(fx); o.start(); o2.start(); zumbido = { o, o2, f, g }; }
  const t = ac.currentTime; zumbido.f.frequency.setTargetAtTime(n === 2 ? 1900 : 600, t, .05); zumbido.g.gain.setTargetAtTime(n ? .07 : 0, t, .04);
  if (!n) { zumbido.o.stop(t + .3); zumbido.o2.stop(t + .3); zumbido = null; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) zumbar(0); });
function chispear(px, py, n, colores, v = 260) {
  for (let i = 0; i < (calmo ? n / 3 : n); i++) { const a = azar(0, 6.3), u = azar(40, v); chispas.push({ x: px, y: py, vx: Math.cos(a) * u, vy: Math.sin(a) * u - 50, t: 0, dur: azar(.25, .7), c: colores[i % colores.length], r: azar(1.5, 4) }); }
}

/* ---------- soldados ---------- */
function lugar(s) { // dónde está en el mundo; sale desde atrás de su montículo
  const p = PUESTOS[s.puesto], t = TROPA[s.tipo], prop = t.img.naturalWidth ? t.img.naturalWidth / t.img.naturalHeight : .52, h = ALTO * t.alto, w = h * prop;
  const sale = 1 - Math.pow(1 - Math.min(1, s.vida / .5), 3), n = NIVELES[DU.nivel];
  const cuerpo = puestoX(p) + Math.sin(s.vida * 1.5 + s.f) * n.camina * (calmo || p.jefe ? 0 : 1), cx = cuerpo + w * (.5 - t.cuerpo), pie = -HUNDE - h * (1 - sale) + (calmo ? 0 : Math.sin(s.vida * 2.2 + s.f) * .012);
  return { x: cx, pie, d: p.d, w, h, boca: { x: cx - w / 2 + w * t.boca[0], y: pie + h * (1 - t.boca[1]), d: p.d - .15 }, pecho: { x: cuerpo, y: pie + h * .66, d: p.d } };
}
function aparecer() {
  const libres = PUESTOS.map((_, i) => i).filter(i => !PUESTOS[i].jefe && !DU.soldados.some(s => s.puesto === i));
  DU.soldados.push({ puesto: libres[Math.random() * libres.length | 0], tipo: Math.random() * JEFE | 0, vida: 0, f: azar(0, 6), espera: azar(.6, 1.2), apunta: 0, quedan: 0, va: null, cae: 0, tiro: -9 });
  DU.faltan--; DU.sale = DU.t + azar(.25, .7);
}
const jefe = () => DU.soldados.find(s => s.tipo === JEFE && !s.cae);
const faltanJefes = () => (NIVELES[DU.nivel].jefes?.length || 0) - DU.jefes;
const tocaJefe = () => faltanJefes() > 0 && DU.caidos >= NIVELES[DU.nivel].jefes[DU.jefes];
function salirJefe() {
  const lado = (E.punta ? (E.x + E.punta.x) / 2 : W / 2) > W / 2 ? -1 : 1, va = { x: W / 2 + lado * OJOS.ancho * .27, y: H * .6 }; // del lado contrario al sable
  DU.soldados.push({ puesto: PUESTOS.length - 1, tipo: JEFE, vida: 0, f: 0, espera: .7, apunta: 0, va, base: va.x, lado, vez: DU.jefes, sostiene: null, cae: 0, tiro: -9 }); DU.jefes++; DU.faltan--;
}
// El láser sostenido: mientras el sable cubre el círculo se junta aguante; con el círculo descubierto te quema. Al completarlo, vuelve al soldado.
function sostener(s, dt) {
  const q = s.sostiene, ok = cubre(s.va); q.t += dt; s.tiro = DU.t; q.ok = ok;
  if (s.vez && !calmo) s.va.x = s.base - s.lado * (1 - Math.cos(q.t * 1.2)) * OJOS.ancho * .13; // la segunda vez, el círculo se corre despacio
  zumbar(ok ? 2 : 1);
  if (ok) {
    q.junta += dt; q.mal = Math.min(q.mal, 0); DU.choque = DU.t; if ((q.chispa -= dt) <= 0) { q.chispa = .06; const h = enHoja(s.va); chispear(h.x, h.y, 3, ['#fff', '#ff5a4d', SABLES[sable].c], 300); navigator.vibrate?.(10); }
    if (q.junta >= AGUANTE[s.vez ? 1 : 0]) { s.sostiene = null; zumbar(0); const a = alMundo(s.va.x, s.va.y, PLANO); DU.rayos.push({ en: { ...s.va }, previa: 0, de: a, a, t: 1, T: 1, p: { ...a }, dir: { x: 0, y: 0, d: 1 }, quien: s, va: s, vuelve: true }); chispear(s.va.x, s.va.y, 30, ['#fff', SABLES[sable].c], 420); sonar('corta', .6) || soplido(); DU.tiro = DU.t + .8; }
  } else if ((q.mal += dt) > QUEMA) { q.mal = -.35; herir(); }
}
// Por dónde va a llegarte: a la altura del pecho y los brazos, y nunca donde ya tenés el sable (dejarlo quieto no alcanza).
function blanco() {
  const medio = OJOS.ancho * .4, sx = E.punta ? (E.x + E.punta.x) / 2 : W / 2, y = H * azar(.44, .68); let a;
  for (let i = 0; i < 12; i++) { a = W / 2 + azar(-medio, medio); if (Math.abs(a - sx) > ALCANCE() * 1.5 && !objetivos().some(o => Math.abs(o.x - a) < 90)) break; } return { x: a, y };
}
const cerca = p => { const l = p.x > W / 2 ? -1 : 1; return { x: p.x + l * azar(95, 135), y: Math.max(H * .45, Math.min(H * .67, p.y + azar(-50, 50))) }; }; // el segundo de la ráfaga, al lado y sin encimarse
// Todos los círculos en juego, el que llega primero adelante. Quedan fijos en la pantalla aunque la cámara se mueva.
function objetivos() {
  const T = NIVELES[DU.nivel].llega, o = [];
  for (const s of DU.soldados) if (s.apunta && !s.cae) { const v = s.tipo === JEFE ? 0 : T; o.push({ ...s.va, falta: s.apunta + v, total: s.previa + v, boca: lugar(s).boca, jefe: !v }); }
  for (const r of DU.rayos) if (!r.vuelve) o.push({ ...r.en, falta: r.T - r.t, total: r.previa + r.T, boca: r.de, rayo: r });
  return o.sort((a, b) => a.falta - b.falta);
}
const enHoja = p => { const dx = E.punta.x - E.x, dy = E.punta.y - E.y, v = Math.max(0, Math.min(1, ((p.x - E.x) * dx + (p.y - E.y) * dy) / (dx * dx + dy * dy || 1))); return { x: E.x + dx * v, y: E.y + dy * v }; }; // el punto de la hoja más cercano
const cubre = p => { if (!E.punta) return false; const h = enHoja(p); return Math.hypot(p.x - h.x, p.y - h.y) < ALCANCE(); };
function tirar(s) {
  const b = lugar(s).boca; s.tiro = DU.t;
  DU.rayos.push({ en: { ...s.va }, previa: s.previa, de: b, a: alMundo(s.va.x, s.va.y, PLANO), t: 0, T: NIVELES[DU.nivel].llega, p: { ...b }, dir: null, quien: s, vuelve: false }); sonarLaser(.13, 1500, b.x / 3); DU.tiro = DU.t + NIVELES[DU.nivel].hueco;
}

/* ---------- cuadro a cuadro ---------- */
function avanzarDuelo(dt) {
  DU.t += dt; const n = NIVELES[DU.nivel];
  if (DU.fin && DU.t > DU.fin) return cerrarDuelo(DU.vidas > 0);
  const armado = !!E.punta, pelea = !DU.fin && DU.t > DU.cartel;
  DU.baja += ((armado ? 1 : 0) - DU.baja) * Math.min(1, dt * 6); // el montículo del sable baja para dejar ver el campo
  // la mirada acompaña apenas al sable: ese corrimiento da profundidad
  const golpe = !calmo && DU.dolor > DU.t ? (DU.dolor - DU.t) * .16 : 0;
  OJOS.x += ((armado && !calmo ? (E.x / W - .5) * .22 : 0) - OJOS.x) * Math.min(1, dt * 5); OJOS.y = 1.62 + (calmo ? 0 : Math.sin(DU.t * 1.3) * .008) + Math.sin(DU.t * 60) * golpe * .4;
  const manda = jefe() || tocaJefe(); // con el soldado de la nieve en juego, los demás no disparan
  if (pelea && !jefe() && tocaJefe() && !DU.rayos.length && !objetivos().length) salirJefe();
  if (pelea && !manda && DU.faltan > faltanJefes() && DU.soldados.filter(s => !s.cae).length < n.juntos && DU.soldados.length < PUESTOS.length - 1 && DU.t > DU.sale) aparecer();
  for (const s of DU.soldados) {
    s.vida += dt; if (s.cae) { s.cae += dt; continue; }
    if (s.tipo === JEFE) {
      if (DU.fin) { if (s.sostiene) { s.sostiene = null; zumbar(0); } }
      else if (s.sostiene) sostener(s, dt);
      else if (s.apunta) { if ((s.apunta -= dt) <= 0) { s.apunta = 0; s.sostiene = { t: 0, junta: 0, mal: -.4, chispa: 0, ok: false }; sonarLaser(.16, 900); } }
      else if (armado && !DU.rayos.length && !s.listo && (s.espera -= dt) <= 0) { s.listo = true; s.apunta = s.previa = 1.4; }
      continue;
    }
    if (s.apunta) {
      s.apunta -= dt; if (s.apunta > 0) continue;
      s.apunta = 0; tirar(s); if (--s.quedan > 0) { s.apunta = s.previa = .45; s.va = cerca(s.va); } else s.espera = azar(...n.pausa);
    } else if (pelea && armado && !manda && (s.espera -= dt) <= 0 && DU.t > DU.tiro && objetivos().length < n.blancos) { // sin el sable en la mano no tiran
      s.va = blanco(); s.apunta = s.previa = n.apunta; s.quedan = 1 + (Math.random() * n.rafaga | 0); DU.tiro = DU.t + n.hueco;
    }
  }
  DU.soldados = DU.soldados.filter(s => s.cae < 1);
  moverRayos(dt, armado);
  if (!DU.fin && DU.caidos >= n.total && !DU.soldados.length) {
    if (DU.nivel + 1 < NIVELES.length) { DU.vidas = 3; campanas(); abrirNivel(DU.nivel + 1); } else DU.fin = DU.t + .5;
  }
}
function moverRayos(dt, armado) {
  const hoja = armado ? { x: E.x, y: E.y, px: E.punta.x, py: E.punta.y } : null, antes = DU.hoja || hoja, n = NIVELES[DU.nivel]; DU.hoja = hoja;
  // el golpe más fuerte de los últimos 140 ms: perdona que el dedo frene justo antes del contacto
  if (hoja) DU.golpes.push({ t: DU.t, hx: (hoja.x - antes.x) / dt, hy: (hoja.y - antes.y) / dt, px: (hoja.px - antes.px) / dt, py: (hoja.py - antes.py) / dt });
  DU.golpes = hoja ? DU.golpes.filter(g => DU.t - g.t < .14) : [];
  for (const r of DU.rayos) {
    if (r.vuelve) {
      if (r.va && !r.va.cae) { const q = lugar(r.va).pecho, dx = q.x - r.p.x, dy = q.y - r.p.y, dd = q.d - r.p.d, m = Math.hypot(dx, dy, dd); r.dir = { x: dx / m, y: dy / m, d: dd / m }; if (m < 30 * dt + .15) { bajar1(r); continue; } }
      r.p.x += r.dir.x * 30 * dt; r.p.y += r.dir.y * 30 * dt; r.p.d += r.dir.d * 30 * dt; if (r.p.d > 45 || r.p.y < 0) r.fuera = true; continue;
    }
    r.a = alMundo(r.en.x, r.en.y, PLANO); // el círculo no se corre cuando la cámara acompaña al sable
    if (!(DU.leccion > 0 && r.T - r.t < ANTES)) r.t += dt; const k = r.t / r.T; for (const c of ['x', 'y', 'd']) r.p[c] = r.de[c] + (r.a[c] - r.de[c]) * k;
    const falta = r.T - r.t;
    if (hoja && falta < ANTES && falta > -DESPUES) { // solo vale cubrir el círculo: si el láser cruza por delante del sable, no cuenta
      const c = r.en, zona = ALCANCE(), pasos = Math.max(1, Math.ceil(Math.hypot(hoja.px - antes.px, hoja.py - antes.py) / 16)); let u = -1;
      for (let i = 1; i <= pasos && u < 0; i++) {
        const j = i / pasos, m = (a, b) => a + (b - a) * j, ax = m(antes.x, hoja.x), ay = m(antes.y, hoja.y), dx = m(antes.px, hoja.px) - ax, dy = m(antes.py, hoja.py) - ay;
        const v = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.y - ay) * dy) / (dx * dx + dy * dy))); if (Math.hypot(c.x - ax - dx * v, c.y - ay - dy * v) < zona) u = v;
      }
      if (u >= 0) devolver(r, c, u, n); // todo láser tocado vuelve
    }
    if (!r.vuelve && !r.fuera && r.p.d < .3) { r.fuera = true; if (!DU.fin) herir(r); }
  }
  DU.rayos = DU.rayos.filter(r => !r.fuera);
}
function devolver(r, c, u, n) {
  let vx = 0, vy = 0, f = 0; for (const g of DU.golpes) { const a = g.hx + (g.px - g.hx) * u, b = g.hy + (g.py - g.hy) * u, v = Math.hypot(a, b); if (v > f) { f = v; vx = a; vy = b; } }
  const vivos = DU.soldados.filter(s => !s.cae); let mejor = null, menor = 1;
  if (f >= GOLPE_MIN) for (const s of vivos) {
    const l = lugar(s).pecho, q = proy(l.x, l.y, l.d), dx = q.x - c.x, dy = q.y - c.y, m = Math.hypot(dx, dy) || 1;
    const a = Math.acos(Math.max(-1, Math.min(1, (vx * dx + vy * dy) / (f * m)))) * 180 / Math.PI / (n.angulo + 1600 / m); if (a < menor) { menor = a; mejor = s; }
  }
  mejor ||= vivos.includes(r.quien) ? r.quien : vivos[0] || null; // sin golpe claro hacia nadie, vuelve al que tiró
  const g = f || 1, m = Math.hypot(vx / g * .5, vy / g * .5, 1); r.vuelve = true; if (DU.leccion > 0) DU.leccion--; r.va = mejor; r.p.d = Math.max(PLANO, r.p.d); r.dir = { x: vx / g * .5 / m, y: -vy / g * .5 / m, d: 1 / m };
  chispear(c.x, c.y, 18, ['#fff', '#ff5a4d', SABLES[sable].c], 340); DU.choque = DU.t;
  sonar('corta', .55) || soplido(); sonarLaser(.09, 2200); libre = performance.now() + 300; navigator.vibrate?.(22);
}
function bajar1(r) {
  const s = r.va, l = lugar(s).pecho, q = proy(l.x, l.y, l.d); r.fuera = true; s.cae = .001; s.apunta = 0; s.giro = r.dir.x < 0 ? -1 : 1; DU.caidos++;
  chispear(q.x, q.y, 24, ['#fff', '#ffb35a', '#ff5a4d'], 1500 / l.d); soplido(); nota(110, 0, .22, .16, 'triangle'); marcadorDuelo();
}
function herir() {
  DU.vidas--; DU.dolor = DU.t + .45; error(); navigator.vibrate?.([70, 40, 70]); marcadorDuelo();
  if (DU.vidas <= 0) DU.fin = DU.t + .8;
}

/* ---------- dibujo ---------- */
function dibujarDuelo(dt) {
  if (D3 && D3.listo) { x.clearRect(0, 0, W, H); D3.dibujar(dt); } else dibujar2D();
  if (!DU.fin) { dibujarBlancos(); const s = jefe(); if (s?.sostiene) dibujarSostenido(s); } if (!dt) zumbar(0); // en pausa
  x.globalAlpha = 1;
  if (DU.dolor > DU.t) { const g = x.createRadialGradient(W / 2, H / 2, H * .15, W / 2, H / 2, H * .7); g.addColorStop(0, '#e01b2400'); g.addColorStop(1, '#e01b24'); x.globalAlpha = Math.min(1, (DU.dolor - DU.t) / .45 * 1.2); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
}
// Cada tiro muestra una mira desde el arma hasta un círculo: ahí va el sable. El centro se llena hasta que llega el láser.
// Rojo = falta cubrirlo; color del sable = está bien puesto y va a volver.
function dibujarBlancos() {
  const R = 38, lista = objetivos(), color = SABLES[sable].c;
  for (let i = lista.length - 1; i >= 0; i--) { // el más urgente se dibuja último, arriba de los demás
    const o = lista[i], b = proy(o.boca.x, o.boca.y, o.boca.d), ok = cubre(o), c = ok ? color : '#ff2a1c', k = Math.max(0, Math.min(1, 1 - o.falta / o.total)), a = i ? .5 : 1;
    const dx = o.x - b.x, dy = o.y - b.y, m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, fx2 = o.x - dx / m * R, fy2 = o.y - dy / m * R;
    if (m > R) { x.globalAlpha = a * .55; x.fillStyle = c; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(fx2 + nx * 5, fy2 + ny * 5); x.lineTo(fx2 - nx * 5, fy2 - ny * 5); x.fill(); }
    circulo(o, R, c, k, a);
    if (o.jefe) letrero('Sostené el sable acá', o, R); else if (!i && DU.leccion > 0 && !ok) letrero('Poné el sable acá', o, R);
  }
}
function circulo(o, R, c, k, a) {
  x.globalAlpha = a * .42; x.fillStyle = '#0b1626'; x.beginPath(); x.arc(o.x, o.y, R, 0, 7); x.fill();
  x.globalAlpha = a * .85; x.fillStyle = c; x.beginPath(); x.arc(o.x, o.y, R * k, 0, 7); x.fill();
  x.globalAlpha = a; x.lineWidth = 8; x.strokeStyle = '#fff'; x.beginPath(); x.arc(o.x, o.y, R, 0, 7); x.stroke(); x.lineWidth = 4; x.strokeStyle = c; x.stroke();
}
let cartelito = null; // se dibuja al final, para que el sable no lo tape
const letrero = (t, o, R) => { cartelito = [t, o, R]; };
function escribir([t, o, R]) {
  x.globalAlpha = 1; x.font = '700 21px Barlow,sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = '#0b1626'; x.fillStyle = '#fff';
  const m = x.measureText(t).width / 2 + 12, tx = Math.max(m, Math.min(W - m, o.x)), ty = o.y + R + 32; x.strokeText(t, tx, ty); x.fillText(t, tx, ty);
}
// Láser sostenido: haz continuo hasta el círculo y un aro que se completa mientras aguantás.
function dibujarSostenido(s) {
  const q = s.sostiene, blancoS = s.va, tapa = q.ok && E.punta, o = tapa ? enHoja(s.va) : s.va, R = 38, l = lugar(s).boca, b = proy(l.x, l.y, l.d), c = q.ok ? SABLES[sable].c : '#ff2a1c', dx = o.x - b.x, dy = o.y - b.y, m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, late = calmo ? 1 : 1 + Math.sin(q.t * 47) * .12;
  if (!tapa) circulo(o, R, c, 1, 1);
  for (const [col, a, g] of [['#ff2a1c', .28, 30], ['#ff2a1c', .9, 15], ['#fff', 1, 7]]) { const e = g * late, i = Math.max(1.5, e * .22); x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.moveTo(b.x + nx * i, b.y + ny * i); x.lineTo(o.x + nx * e, o.y + ny * e); x.arc(o.x, o.y, e, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true); x.lineTo(b.x - nx * i, b.y - ny * i); x.fill(); }
  x.globalAlpha = 1; x.lineCap = 'butt'; x.lineWidth = 12; x.strokeStyle = '#0b1626b0'; x.beginPath(); x.arc(blancoS.x, blancoS.y, R + 12, 0, 7); x.stroke();
  x.lineWidth = 8; x.strokeStyle = SABLES[sable].c; x.beginPath(); x.arc(blancoS.x, blancoS.y, R + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, q.junta / AGUANTE[s.vez ? 1 : 0])); x.stroke();
  letrero(q.ok ? '¡Aguantá!' : 'Sostené el sable acá', blancoS, R + 14);
  if (q.mal > 0) { const g = x.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, H * .7); g.addColorStop(0, '#e01b2400'); g.addColorStop(1, '#e01b24'); x.globalAlpha = q.mal / QUEMA * .6; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } // avisa antes de sacarte la vida
}
function dibujar2D() { // sin WebGL: misma perspectiva, más simple
  x.fillStyle = '#0a1830'; x.globalAlpha = .35; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
  for (const s of [...DU.soldados].sort((a, b) => PUESTOS[b.puesto].d - PUESTOS[a.puesto].d)) {
    const l = lugar(s), t = TROPA[s.tipo], suelo = proy(l.x, .12, l.d), a = proy(l.x - l.w / 2, l.pie + l.h, l.d), k = OJOS.f / l.d;
    x.save(); x.beginPath(); x.rect(0, 0, W, suelo.y); x.clip(); x.globalAlpha = s.cae ? Math.max(0, 1 - s.cae) : 1; if (t.img.naturalWidth) x.drawImage(t.img, a.x, a.y + s.cae * k, l.w * k, l.h * k); x.restore();
    x.fillStyle = '#d5e2f2'; x.beginPath(); x.ellipse(suelo.x, suelo.y + .1 * k, .75 * k, .2 * k, 0, 0, 7); x.fill();
    if (s.apunta) { const b = proy(l.boca.x, l.boca.y, l.boca.d); x.fillStyle = '#ff3426'; x.beginPath(); x.arc(b.x, b.y, 8, 0, 7); x.fill(); }
  }
  x.lineCap = 'round';
  for (const r of DU.rayos) { const d = rumbo(r), a = proy(r.p.x, r.p.y, Math.max(.25, r.p.d)), b = proy(r.p.x - d.x, r.p.y - d.y, Math.max(.25, r.p.d - d.d)); for (const [c, g] of [['#ff342680', .16], ['#fff', .05]]) { x.strokeStyle = c; x.lineWidth = Math.min(40, g * OJOS.f / Math.max(.6, r.p.d)); x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(a.x, a.y); x.stroke(); } }
}
function rumbo(r) { if (r.vuelve) return r.dir; const a = r.a.x - r.de.x, b = r.a.y - r.de.y, c = r.a.d - r.de.d, m = Math.hypot(a, b, c); return { x: a / m, y: b / m, d: c / m }; }
function cartelDuelo() { // va encima de todo
  if (cartelito) { escribir(cartelito); cartelito = null; }
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.shadowColor = '#04101f'; x.shadowBlur = 8 * D;
  if (DU.cartel > DU.t && !DU.fin) { x.globalAlpha = Math.min(1, (DU.cartel - DU.t) * 3); x.font = '700 58px Barlow,sans-serif'; x.fillText(`Nivel ${DU.nivel + 1}`, W / 2, H * .3); x.globalAlpha = 1; }
  x.shadowBlur = 0; x.fillStyle = '#12263f'; x.font = '700 19px Barlow,sans-serif'; x.fillText(!E.mano ? 'Agarrá el sable' : jefe() ? 'Aguantá el láser con el sable' : 'Poné el sable en el círculo rojo', W / 2, H - 14 - bajo);
}

// Escena WebGL del duelo. Lee el estado (DU, OJOS, PUESTOS...) de duelo.js y solo dibuja: las reglas no pasan por acá.
import * as T from './lib/three.min.js';

const COLOR_NIEBLA = 0x8d9ec2, FOTO_HORIZONTE = .665; // fila de la foto donde termina el cielo

export function crear() {
  const lona = document.createElement('canvas'); lona.id = 'tres'; lona.setAttribute('aria-hidden', 'true'); document.getElementById('c').before(lona);
  const pinta = new T.WebGLRenderer({ canvas: lona, antialias: true, powerPreference: 'high-performance' }); pinta.setClearColor(COLOR_NIEBLA);
  const mundo = new T.Scene(), ojo = new T.PerspectiveCamera(50, 1, .1, 120); mundo.fog = new T.Fog(COLOR_NIEBLA, 6, 38); ojo.matrixAutoUpdate = true;
  const v = new T.Vector3(), eje = new T.Vector3(0, 1, 0);
  let semilla = 11; const r = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;

  /* ---------- texturas hechas acá ---------- */
  const lienzo3 = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const halo = lienzo3(64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(.25, '#ffffffb0'); d.addColorStop(1, '#ffffff00'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
  const nieve = lienzo3(256, 256, g => { // grano fino y manchas muy suaves: con vetas marcadas parecía agua
    g.fillStyle = '#f1f5fa'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) { const px = r() * 256, py = r() * 256, a = 18 + r() * 34, c = r() > .5 ? '255,255,255' : '196,210,230'; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { const d = g.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, a); d.addColorStop(0, `rgba(${c},.16)`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(px + dx - a, py + dy - a, a * 2, a * 2); } }
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() > .5 ? '#ffffff90' : '#b4c5dc55'; g.fillRect(r() * 256, r() * 256, 1.3, 1.3); }
  });
  nieve.wrapS = nieve.wrapT = T.RepeatWrapping; nieve.repeat.set(24, 20); nieve.anisotropy = 8;

  /* ---------- luces ---------- */
  mundo.add(new T.HemisphereLight(0xdbe6ff, 0x7f93b8, 1.7)); const sol = new T.DirectionalLight(0xfff1dc, 1.5); sol.position.set(-6, 3.2, 2); mundo.add(sol);
  const luzSable = new T.PointLight(0xffffff, 0, 6, 1.6), luzTiro = new T.PointLight(0xff4a30, 0, 9, 1.6); mundo.add(luzSable, luzTiro);

  /* ---------- fondo y suelo ---------- */
  const cielo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xb9c2d6, fog: false, depthWrite: false })); cielo.renderOrder = -1; mundo.add(cielo);
  new T.TextureLoader().load('fondo.jpg', t => { t.colorSpace = T.SRGBColorSpace; cielo.material.map = t; cielo.material.needsUpdate = true; });
  const loma = (a, b) => Math.sin(a * .7 + b * .5) * .05 + Math.sin(a * 1.6 - b * 1.1) * .028 + Math.sin(a * .35 - b * .8) * .04;
  const suelo = new T.Mesh(new T.PlaneGeometry(70, 60, 90, 110), new T.MeshLambertMaterial({ map: nieve, color: 0xd3deee }));
  suelo.geometry.rotateX(-Math.PI / 2); suelo.geometry.translate(0, 0, -29);
  { const p = suelo.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, loma(p.getX(i), p.getZ(i)) - .03); suelo.geometry.computeVertexNormals(); } mundo.add(suelo);
  // bruma sobre el horizonte: une la foto con la nieve
  const bruma = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: lienzo3(8, 128, g => { const d = g.createLinearGradient(0, 0, 0, 128), c = '#8d9ec2'; d.addColorStop(0, c + '00'); d.addColorStop(.5, c + 'f2'); d.addColorStop(.62, c + 'e0'); d.addColorStop(1, c + '00'); g.fillStyle = d; g.fillRect(0, 0, 8, 128); }), transparent: true, depthWrite: false, fog: false })); mundo.add(bruma);
  const bola = new T.SphereGeometry(1, 26, 14); { const p = bola.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 5 + p.getZ(i) * 3) * .05 + Math.sin(p.getY(i) * 7 + p.getX(i) * 2) * .035; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } bola.computeVertexNormals(); }
  const matMonte = new T.MeshLambertMaterial({ color: 0xe2ebf7 }), montes = PUESTOS.map(() => { const m = new T.Mesh(bola, matMonte); mundo.add(m); return m; });
  for (let i = 0; i < 16; i++) { const m = new T.Mesh(bola, matMonte), d = 3 + r() * 24, e = .12 + r() * .3; m.position.set((r() < .5 ? -1 : 1) * (1.5 + r() * d * .6), -.02, -d); m.scale.set(e * 2.4, e * .55, e * 1.5); mundo.add(m); }

  /* ---------- soldados ---------- */
  const texturas = TROPA.map(t => { const x3 = new T.Texture(t.img); x3.colorSpace = T.SRGBColorSpace; x3.anisotropy = 4; const usar = () => { x3.needsUpdate = true; }; if (t.img.complete && t.img.naturalWidth) usar(); else t.img.addEventListener('load', usar); return x3; });
  const lamina = new T.PlaneGeometry(1, 1); lamina.translate(0, .5, 0); // apoyada en los pies
  const tropa = PUESTOS.map(p => { const m = new T.Mesh(lamina, new T.MeshBasicMaterial({ map: texturas[0], transparent: true, alphaTest: .06, fog: !p.maquina })); m.visible = false; mundo.add(m); return m; });
  const brillo = (c, o = 1) => new T.SpriteMaterial({ map: halo, color: c, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: o, fog: false });
  const bocas = PUESTOS.map(() => { const g = new T.Group(), a = new T.Sprite(brillo(0xff3020)), b = new T.Sprite(brillo(0xffffff)); g.add(a, b); g.visible = false; mundo.add(g); return g; });

  /* ---------- láseres ---------- */
  const tubo = new T.CylinderGeometry(1, 1, 1, 18, 1); tubo.translate(0, -.5, 0); const vaina = new T.CylinderGeometry(1, .5, 1, 18, 1, true); vaina.translate(0, -.5, 0); // la punta queda en el origen
  const mate = (c, o, suma) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, ...(suma && { blending: T.AdditiveBlending }), depthWrite: false, fog: false });
  const mR = mate(0xff2a1a, .95), mR2 = mate(0xff3a22, .45, true), mV = mate(0xff9a2e, .95), mV2 = mate(0xff8a20, .5, true), mB = mate(0xffffff, 1);
  const mancha = new T.PlaneGeometry(1, 1); mancha.rotateX(-Math.PI / 2);
  const rayos = Array.from({ length: 12 }, () => {
    const g = new T.Group(), palo = new T.Group(), a = new T.Mesh(tubo, mR), b = new T.Mesh(tubo, mB), c = new T.Mesh(vaina, mR2), s = new T.Sprite(brillo(0xff3a22, .9));
    a.scale.set(.034, 1.15, .034); b.scale.set(.021, 1.1, .021); b.position.y = .03; c.scale.set(.055, 1.25, .055); a.renderOrder = 2; b.renderOrder = 3; c.renderOrder = 1; palo.add(a, b, c); g.add(palo, s); g.visible = false; mundo.add(g);
    const piso = new T.Mesh(mancha, new T.MeshBasicMaterial({ map: halo, color: 0xff3420, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); piso.visible = false; mundo.add(piso); return { g, palo, a, c, s, piso };
  });

  /* ---------- nieve que cae ---------- */
  const N = calmo ? 0 : 260, caja = new T.BufferGeometry(), pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([(r() - .5) * 14, r() * 5, -.8 - r() * 13], i * 3);
  caja.setAttribute('position', new T.BufferAttribute(pos, 3)); const copos3 = new T.Points(caja, new T.PointsMaterial({ map: halo, color: 0xffffff, size: .05, transparent: true, opacity: .85, depthWrite: false })); copos3.frustumCulled = false; mundo.add(copos3);

  const D = { listo: true, medir: medirEscena, dibujar: pintar, info: () => pinta.info.render, lona };
  lona.addEventListener('webglcontextlost', e => { e.preventDefault(); D.listo = false; }); lona.addEventListener('webglcontextrestored', () => { D.listo = true; });

  function medirEscena() {
    pinta.setPixelRatio(Math.min(devicePixelRatio || 1, topeD, 1.75)); pinta.setSize(W, H, false);
    // el horizonte no está en el medio de la pantalla: se corre el encuadre en vez de inclinar la cámara, así los soldados quedan derechos
    const c = .1 / OJOS.f; ojo.projectionMatrix.makePerspective(-W / 2 * c, W / 2 * c, OJOS.hor * c, -(H - OJOS.hor) * c, .1, 120); ojo.projectionMatrixInverse.copy(ojo.projectionMatrix).invert();
    const d = 90, px = d / OJOS.f, alto = Math.max(OJOS.hor * 1.12 / FOTO_HORIZONTE, W * 1.15 * 864 / 1536), ancho = alto * 1536 / 864; // la foto llega justo hasta el horizonte
    cielo.scale.set(ancho * px, alto * px, 1); cielo.position.set(Math.max(-(ancho - W) / 2 * .95, Math.min((ancho - W) / 2 * .95, ancho * .02)) * px, 1.62 + (FOTO_HORIZONTE - .5) * alto * px, -d);
    bruma.position.set(0, 1.55, -30); bruma.scale.set(W * 1.4 * 30 / OJOS.f, H * .17 * 30 / OJOS.f, 1);
    PUESTOS.forEach((p, i) => { montes[i].position.set(puestoX(p), -.05, -(p.d - .42)); montes[i].scale.set(p.maquina ? 3.6 : p.jefe ? 1.05 : .72, p.maquina ? .42 : .36, p.maquina ? 1 : .4); });
  }

  function pintar(dt) {
    ojo.position.set(OJOS.x, OJOS.y, 0);
    luzTiro.intensity = 0; PUESTOS.forEach((p, i) => { if (p.jefe) montes[i].visible = !!NIVELES[DU.nivel].jefes && !!p.maquina === !!NIVELES[DU.nivel].maquina; });
    tropa.forEach(m => { m.visible = false; }); bocas.forEach(b => { b.visible = false; });
    for (const s of DU.soldados) {
      const m = tropa[s.puesto], l = lugar(s), mat = m.material; m.visible = true; mat.map = texturas[s.tipo]; m.scale.set(l.w, l.h, 1);
      const c = s.cae, culata = Math.max(0, 1 - (DU.t - s.tiro) / .16); m.position.set(l.x + c * .3 * (s.giro || 0), l.pie, -l.d - culata * .1 - c * .5); // retrocede al tirar
      const maq = s.tipo === MAQUINA; m.rotation.set(c && !maq ? -Math.min(1.45, c * c * 7) : 0, 0, c ? -s.giro * Math.min(.5, c * (maq ? .35 : 1)) : 0); mat.opacity = maq && !c ? Math.min(1, llegada(s) * 1.3) : c ? Math.max(0, Math.min(1, (1 - c) * 2.5)) : 1;
      const tono = c && c < .12 ? 2.4 : maq ? (DU.t - (s.golpe ?? -9) < .1 ? 2.2 : .8) : s.tipo === JEFE ? 1.12 : Math.max(.62, .95 - l.d * .02); mat.color.setRGB(tono * 1.08, tono * .98, tono * 1.04);
      const carga = s.apunta ? 1 - Math.min(1, s.apunta / s.previa) : 0, e = Math.max(carga * .34, culata * .85) * (maq ? 2.4 : 1);
      if (e > .02 && !c) { const b = bocas[s.puesto]; b.visible = true; b.position.set(l.boca.x, l.boca.y, -l.boca.d); b.children[0].scale.setScalar(e + .1); b.children[1].scale.setScalar(e * .4); if (culata > 0) { luzTiro.position.set(l.boca.x, l.boca.y, -l.boca.d + .5); luzTiro.intensity = culata * (s.tipo === JEFE ? 5 : 14); } }
    }
    rayos.forEach((q, i) => {
      const y = DU.rayos[i]; q.g.visible = q.piso.visible = !!y; if (!y) return; const d = rumbo(y);
      q.g.position.set(y.p.x, y.p.y, -y.p.d); const g = Math.min(1, y.p.d / PLANO); q.palo.scale.set(g, y.vuelve ? Math.max(.08, Math.min(1, (y.p.d - PLANO) / 1.3)) : 1, g); // la cola nunca queda pegada a la cámara
      q.palo.quaternion.setFromUnitVectors(eje, v.set(d.x, d.y, -d.d)); q.a.material = y.vuelve ? mV : mR; q.c.material = y.vuelve ? mV2 : mR2; q.s.material.color.setHex(y.vuelve ? 0xffa040 : 0xff3a22); q.s.scale.setScalar(.36);
      q.piso.position.set(y.p.x, .06, -y.p.d); const h = Math.max(.1, 1 - y.p.y / 2.2); q.piso.scale.set(.9, 1, 1.5); q.piso.material.opacity = h * .25; // reflejo en la nieve: ayuda a ver a qué distancia viene
    });
    const b = E.punta ? alMundo((E.x + E.punta.x) / 2, (E.y + E.punta.y) / 2, PLANO) : null; luzSable.color.set(SABLES[sable].c); luzSable.intensity = b ? 3.2 * E.luz + (DU.t - (DU.choque ?? -9) < .12 ? 9 : 0) : 0; if (b) luzSable.position.set(b.x, b.y, -b.d - .3);
    if (N) { for (let i = 0; i < N; i++) { pos[i * 3 + 1] -= dt * (.45 + i % 5 * .09); pos[i * 3] += Math.sin(DU.t * .8 + i) * dt * .12; if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 4.6; } caja.attributes.position.needsUpdate = true; }
    pinta.render(mundo, ojo);
  }
  medirDuelo(); medirEscena(); pinta.compile(mundo, ojo);
  return D;
}

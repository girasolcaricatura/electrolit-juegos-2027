/* Motor compartido, versión «Laboratorio»: arte ilustrado, tableros azul marino con filo blanco.
   Motor compartido de los demos Electrolit 2027. Sin librerías, funciona sin internet.
   Se encarga de: lienzo vertical/horizontal, botones, sonido, marcador, mensajes y pantallas de inicio y final.
   Cada juego solo define su lógica y su dibujo con Motor.iniciar({...}). */
(function () {
  const C = window.CONFIG, q = new URLSearchParams(location.search);
  const cv = document.getElementById('juego'), g = cv.getContext('2d');
  const M = window.Motor = { g, W: 1080, H: 1920, V: true, t: 0, estado: 'carga', img: {}, presionado: [false, false, false, false] };
  const SABORES = M.SABORES = ['mora-azul', 'naranja-mandarina', 'jamaica', 'coco', 'uva', 'fresa-kiwi'];
  M.LIQUIDO = { 'mora-azul': '#b9b3f5', 'naranja-mandarina': '#ffa51f', jamaica: '#c4152b', coco: '#eef7ff', uva: '#6a2a86', 'fresa-kiwi': '#ff8f86' };
  M.COLORES = C.botones.map(b => b.color);
  const TAPA = M.TAPA = 52 / 449; // parte de la botella que es tapa

  let def, cfg, escala = 1, ox = 0, oy = 0, fondo, ultimo = 0, puntos, tiempo, hid, racha, desdePausa, msjFranja, tEstado = 0, gano, record = 0, nuevoRecord, sacudida = 0, part = [], flot = [], opcion = 0, previo;

  /* ---------- utilidades ---------- */
  const lim = M.lim = (v, a, b) => Math.max(a, Math.min(b, v));
  M.mezcla = (a, b, k) => a + (b - a) * k;
  M.azar = (a, b) => a + Math.random() * (b - a);
  M.elige = l => l[Math.floor(Math.random() * l.length)];
  const salir = k => 1 - Math.pow(1 - lim(k, 0, 1), 3);
  M.salir = salir;
  const rebote = k => { k = lim(k, 0, 1); return 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2); };
  M.rebote = rebote;
  const miles = n => Math.round(n).toLocaleString('es-MX');
  M.miles = miles;

  /* ---------- sonido (sintetizado) ---------- */
  let ac = null, sal = null, ruidoBuf = null;
  function audio() {
    if (!ac) {
      const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
      ac = new K(); sal = ac.createDynamicsCompressor(); sal.connect(ac.destination);
      ruidoBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate);
      const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  }
  M.tono = (f, dur = .15, tipo = 'sine', vol = .15, f2) => {
    if (!ac || !C.sonido) return; const t = ac.currentTime, o = ac.createOscillator(), v = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(v); v.connect(sal); o.start(t); o.stop(t + dur + .02);
  };
  M.ruido = (dur = .05, vol = .08, corte = 6000, tipo = 'highpass') => {
    if (!ac || !C.sonido) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = ruidoBuf; f.type = tipo; f.frequency.value = corte; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(v); v.connect(sal); s.start(t, Math.random() * .2, dur);
  };
  M.bien = () => { M.tono(880, .12, 'triangle', .14); M.tono(1320, .2, 'sine', .08); };
  M.mal = () => M.tono(190, .22, 'sawtooth', .07, 90);
  const acorde = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => M.tono(f, .4, 'triangle', .12), i * 70));

  /* ---------- dibujo ---------- */
  const rr = M.rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const txt = M.txt = (s, x, y, tam, peso = 700, color = '#fff', al = 'left') => { g.font = `${peso} ${tam}px Montserrat, sans-serif`; g.fillStyle = color; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
  const renglones = M.renglones = (s, w, tam, peso) => {
    g.font = `${peso} ${tam}px Montserrat, sans-serif`; const r = ['']; for (const p of s.split(' ')) { const n = r[r.length - 1], c = n ? n + ' ' + p : p; if (g.measureText(c).width > w && n) r.push(p); else r[r.length - 1] = c; } return r;
  };
  const parrafo = M.parrafo = (s, x, y, w, tam, peso, color, al, inter = 1.18) => { const r = renglones(s, w, tam, peso); r.forEach((l, i) => txt(l, x, y + i * tam * inter, tam, peso, color, al)); return r.length * tam * inter; };
  const MARINO = M.MARINO = '#0b3f94', CREMA = M.CREMA = '#f3ead9';
  // tablero: plano, azul marino, con filo blanco; sesgo inclina los lados como en el diseño
  const tablero = M.tablero = (x, y, w, h, r = 28, sesgo = 0, color = MARINO) => {
    const p = [[x + sesgo, y], [x + w - sesgo, y], [x + w, y + h], [x, y + h]]; g.beginPath(); g.moveTo((p[0][0] + p[1][0]) / 2, y);
    for (let i = 1; i <= 4; i++) { const a = p[i % 4], b = p[(i + 1) % 4]; g.arcTo(a[0], a[1], b[0], b[1], r); } g.closePath(); g.fillStyle = color; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.stroke();
  };
  const vidrio = M.vidrio = (x, y, w, h, r) => tablero(x, y, w, h, r);
  const cur = M.cur = (s, x, y, tam, color = '#fff', al = 'center') => { g.font = `900 ${tam}px MontserratCursiva, Montserrat, sans-serif`; g.fillStyle = color; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
  const titular = M.titular = (s, x, y, tam) => { g.font = `900 ${tam}px MontserratCursiva, Montserrat, sans-serif`; const w = g.measureText(s).width; if (w > 960) tam *= 960 / w; g.font = `900 ${tam}px MontserratCursiva, Montserrat, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = tam * .24; g.strokeStyle = MARINO; g.strokeText(s, x, y); g.fillStyle = '#fff'; g.fillText(s, x, y); };
  // esfera con su electrolito dentro: plana, filo blanco, mitad en sombra y brillo, como el resto del arte
  const bolas = [];
  const pintaBola = i => M.lienzo(260, 260, c => {
    const e = C.electrolitos[i], r = 112; c.translate(130, 130); c.beginPath(); c.arc(0, 0, r + 14, 0, 7); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = M.COLORES[i]; c.fill(); c.save(); c.clip();
    c.fillStyle = 'rgba(10,30,90,.2)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.arc(-24, -28, r + 4, 0, 7, true); c.fill('evenodd'); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(-r, -r); c.lineTo(r, -r); c.lineTo(r, -r * .5); c.lineTo(-r, r * .1); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineCap = 'round'; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, r - 19, Math.PI * 1.08, Math.PI * 1.34); c.stroke(); c.beginPath(); c.arc(0, 0, r - 19, Math.PI * 1.42, Math.PI * 1.43); c.stroke();
    c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const t1 = 104, t2 = 50, F = t => `900 ${t}px MontserratCursiva, Montserrat, sans-serif`; c.font = F(t1); const a = c.measureText(e.simbolo).width; c.font = F(t2); const b = c.measureText(e.carga).width, k = Math.min(1, 178 / (a + b)); c.scale(k, k); c.textAlign = 'left';
    const pon = (s, x, y, t) => { c.font = F(t); c.lineWidth = t * .16; c.strokeStyle = MARINO; c.strokeText(s, x, y); c.fillStyle = '#fff'; c.fillText(s, x, y); }; pon(e.carga, -(a + b) / 2 + a, -10, t2); pon(e.simbolo, -(a + b) / 2 - 4, 42, t1);
  });
  M.esfera = (i, x, y, r) => { const d = r * 260 / 112; g.drawImage(bolas[i] || (bolas[i] = pintaBola(i)), x - d / 2, y - d / 2, d, d); };
  M.botella = (s, x, y, h) => g.drawImage(M.img['botella_' + s], x, y, h * 259 / 449, h);
  const CONTORNO = [[0.274, 0.618], [0.29, 0.598], [0.224, 0.668], [0.151, 0.741], [0.139, 0.761], [0.135, 0.761], [0.135, 0.761], [0.151, 0.737], [0.135, 0.749], [0.131, 0.764], [0.131, 0.764], [0.131, 0.764], [0.131, 0.764], [0.131, 0.764], [0.131, 0.764], [0.127, 0.764], [0.127, 0.764], [0.127, 0.764], [0.127, 0.764], [0.127, 0.764], [0.127, 0.768], [0.124, 0.768], [0.127, 0.768], [0.147, 0.749], [0.124, 0.749], [0.124, 0.772], [0.124, 0.772], [0.127, 0.772], [0.131, 0.768], [0.139, 0.761], [0.174, 0.73], [0.174, 0.73], [0.174, 0.73]]; // orilla izquierda y derecha de la botella, cada 12 px
  // botella que se llena: nivel 0 a 1 sobre el cuerpo (sin contar la tapa)
  M.botellaNivel = (s, x, y, h, n, tapa = true, onda = 0) => {
    const w = h * 259 / 449, yt = y + h * TAPA, hc = h * (1 - TAPA), yl = yt + hc * (1 - lim(n, 0, 1));
    const recorte = (im, a, b) => { if (b > a) g.drawImage(im, 0, (a - y) / h * 449, 259, (b - a) / h * 449, x, a, w, b - a); };
    recorte(M.img['vacia_' + s], tapa ? y : yt, yl); recorte(M.img['botella_' + s], yl, y + h);
    if (n > .01 && n < .995) { const f = CONTORNO[M.lim(Math.round(((yl - y) / h * 449 - 52) / 12), 0, CONTORNO.length - 1)]; g.save(); g.globalAlpha = .95; g.beginPath(); g.ellipse(x + w * (f[0] + f[1]) / 2, yl, w * (f[1] - f[0]) / 2 * .97, h * .009 + 2 + Math.sin(onda * 9) * 1.5, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore(); g.drawImage(M.img['etiqueta_' + s], x, y, w, h); }
    return yl;
  };
  M.gota = (i, x, yPunta, w, giro = 0) => { // la cabeza de la gota cae en yPunta
    const im = M.img['gota_' + (typeof i === 'number' ? C.botones[i].id : i)], a = w * 190 / 130, b = a * 359 / 190;
    g.save(); g.translate(x, yPunta); g.rotate(giro); g.drawImage(im, -a / 2, -b + a * .16, a, b); g.restore();
  };
  M.boton = (i, x, y, r, on, hundido) => { // botón plano: disco de color, mitad en sombra y aro blanco
    const c = C.botones[i].color; g.save(); g.beginPath(); g.arc(x, y, r * 1.09, 0, 7); g.fillStyle = on ? '#fff' : '#5f86c4'; g.fill(); if (hundido) { g.beginPath(); g.arc(x, y, r * 1.28, 0, 7); g.lineWidth = r * .12; g.strokeStyle = '#fff'; g.stroke(); }
    const k = hundido ? .88 : .98; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fillStyle = on ? c : '#2c5aa8'; g.fill(); g.clip(); if (on) { g.fillStyle = hundido ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y - r); g.lineTo(x + r, y - r * .22); g.lineTo(x - r, y + r * .42); g.fill(); } g.restore();
  };
  function icono(n, x, y, r) {
    g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.lineWidth = r * .17; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    const a = { izq: Math.PI, der: 0, arriba: -Math.PI / 2, abajo: Math.PI / 2 }[n];
    if (a !== undefined) { g.rotate(a); g.moveTo(-r * .35, 0); g.lineTo(r * .35, 0); g.moveTo(r * .08, -r * .28); g.lineTo(r * .36, 0); g.lineTo(r * .08, r * .28); }
    if (n === 'girar') { g.arc(0, 0, r * .36, .9, 5.6); g.stroke(); g.beginPath(); g.fillStyle = '#fff'; g.moveTo(r * .52, -r * .5); g.lineTo(r * .5, -r * .02); g.lineTo(r * .06, -r * .2); g.closePath(); g.fill(); g.lineWidth = 2; }
    g.stroke(); g.restore();
  }
  const tarjeta = M.tarjeta = (s, cx, cy, w, tam, k = 1) => { // mensaje de marca
    const r = renglones(s, w - 90, tam, 700), h = r.length * tam * 1.2 + 104; g.save(); g.translate(cx, cy); g.scale(k, k); tablero(-w / 2, -h / 2, w, h, 34, 0, '#fff'); g.lineWidth = 5; g.strokeStyle = MARINO; g.stroke();
    txt(C.textos.etiqueta, 0, -h / 2 + 50, 25, 700, '#1a78d6', 'center'); r.forEach((l, i) => txt(l, 0, -h / 2 + 58 + tam + i * tam * 1.2, tam, 700, MARINO, 'center')); g.restore(); return h;
  };
  M.brillo = (x, y, r, c = 'rgba(180,235,255,.6)') => { const a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, c); a.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); };

  /* ---------- partículas y textos que flotan ---------- */
  M.chispas = (x, y, color, n = 16, f = 620) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = f * (.3 + Math.random() * .7); part.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - f * .35, v: 1, d: M.azar(.35, .8), r: M.azar(4, 13), c: Math.random() < .25 ? '#fff' : color }); } };
  M.flota = (s, x, y, tam = 52, color = '#fff', d = .8) => { flot = flot.filter(f => Math.abs(f.x - x) > 60 || Math.abs(f.y - y) > 70); flot.push({ s, x, y, tam, color, d, v: 1 }); };
  M.sacude = n => { sacudida = Math.max(sacudida, n); };
  function efectos(dt) {
    part = part.filter(p => { p.v -= dt / p.d; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 1500 * dt; return p.v > 0; });
    flot = flot.filter(f => { f.v -= dt / f.d; return f.v > 0; });
    sacudida = Math.max(0, sacudida - dt * 60);
  }
  function dibEfectos() {
    for (const p of part) { g.globalAlpha = Math.min(1, p.v * 2); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * p.v, 0, 7); g.fill(); }
    for (const f of flot) {
      const k = rebote((1 - f.v) * 5), m = f.tam * k; g.globalAlpha = Math.min(1, f.v * 3); g.font = `900 ${m}px MontserratCursiva`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = m * .2; g.strokeStyle = MARINO;
      const w = g.measureText(f.s).width / 2 + 16, x = lim(f.x, w, M.W - w), y = f.y - (1 - f.v) * 50; g.strokeText(f.s, x, y); g.fillStyle = f.color; g.fillText(f.s, x, y);
    }
    g.globalAlpha = 1;
  }

  /* ---------- fondo y lienzo ---------- */
  M.lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
  let lados;
  function medir() { // cada juego tiene composición vertical y horizontal: se elige por la forma de la ventana o con ?o=v / ?o=h
    const o = q.get('o'), v = o ? o === 'v' : innerHeight >= innerWidth, cambio = v !== M.V || !fondo; M.V = v; M.W = v ? 1080 : 1920; M.H = v ? 1920 : 1080;
    const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d);
    escala = Math.min(cv.width / M.W, cv.height / M.H); ox = (cv.width - M.W * escala) / 2; oy = (cv.height - M.H * escala) / 2;
    if (!cambio) return; fondo = M.img[v ? 'fondo_v' : 'fondo_h']; document.body.dataset.o = v ? 'v' : 'h'; M.hud = v ? { x: 384, y: 40, w: 660, hid: 172, extra: 232 } : { x: 330, y: 24, w: 620, hid: 156, extra: 216 };
    lados = lados || M.lienzo(4, 256, c => { const a = c.createLinearGradient(0, 0, 0, 256); def.lados.forEach((q, i) => a.addColorStop(i / (def.lados.length - 1), q)); c.fillStyle = a; c.fillRect(0, 0, 4, 256); }); if (def.acomodar) def.acomodar();
  }
  const posBotones = () => [0, 1, 2, 3].map(i => M.V ? 198 + i * 228 : 960 + (i - 1.5) * 236), botonY = () => M.V ? 1744 : 976, botonR = () => M.V ? 62 : 46;
  // aviso bajo los botones, en las pantallas de inicio y final
  const pie = s => txt(s, M.W / 2, M.V ? 1862 : 1052, M.V ? 32 : 27, 700, '#fff', 'center');
  function franja(aviso) {
    const xs = posBotones(), y = botonY(), r = botonR(); M.V ? tablero(60, 1642, 960, 250, 44, 62) : tablero(440, 912, 1040, 158, 36, 44); const act = aviso ? [1, 1, 1, 1] : [0, 1, 2, 3].map(i => !!def.botones[i]);
    xs.forEach((x, i) => { M.boton(i, x, y, r, act[i], M.presionado[i] && act[i]); const b = def.botones[i]; if (!b || aviso) return; if (b.icono) icono(b.icono, x, y, r * 1.35); if (!def.sinTexto) txt(b.texto, x, M.V ? y + r + 56 : 1054, M.V ? 30 : 26, 700, '#fff', 'center'); });
  }
  function marcador() {
    const { x, y, w, hid: by } = M.hud, h = 116, lw = M.V ? 330 : 286; g.drawImage(M.img.marca, M.V ? 26 : 22, 24, lw, lw * 273 / 668); tablero(x, y, w, h, 30, 14);
    def.marcador().forEach(([k, v], i) => { const cx = x + w * [.24, .56, .82][i], a = [220, 130, 150][i]; if (i) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); const lx = x + w * [0, .435, .69][i]; g.moveTo(lx + 9, y + 28); g.lineTo(lx - 9, y + h - 28); g.stroke(); } cur(v, cx, y + 76, 56); rr(cx - a / 2, y + 90, a, 9, 4); g.fillStyle = M.COLORES[i]; g.fill(); });
    if (def.hidratacion) { const bajo = hid < .3, bx = x, bw = w, c = bajo ? (Math.sin(M.t * 12) > 0 ? '#ff5a4d' : '#ffb3a8') : '#36b4ff'; tablero(bx, by, bw, 46, 23); const a = 244; txt(bajo ? 'Te falta hidratación' : 'Hidratación', bx + 24, by + 32, bajo ? 21 : 24, 700); rr(bx + a, by + 13, bw - a - 20, 20, 10); g.fillStyle = '#072a66'; g.fill(); rr(bx + a, by + 13, Math.max(20, (bw - a - 20) * hid), 20, 10); g.fillStyle = c; g.fill(); }
    if (msjFranja > 0 && M.estado === 'juego') { const yy = M.V ? def.yMensaje || 1548 : 24, xx = M.V ? 60 : 976, ww = M.V ? 960 : 920; g.globalAlpha = Math.min(1, msjFranja * 3); tablero(xx, yy, ww, 66, 33, 0, '#fff'); g.strokeStyle = MARINO; g.lineWidth = 5; g.stroke(); txt(cfg.mensajes[1], xx + ww / 2, yy + 43, 29, 700, MARINO, 'center'); g.globalAlpha = 1; }
  }

  /* ---------- partida ---------- */
  const llave = () => 'electrolit27_' + def.id;
  const leer = () => { try { return +localStorage.getItem(llave()) || 0; } catch (e) { return 0; } };
  function pasar(e) { M.estado = e; tEstado = 0; document.body.dataset.estado = e; }
  function empezar() { puntos = 0; racha = 0; hid = 1; tiempo = C.duracion; desdePausa = 99; msjFranja = 0; part = []; flot = []; def.empezar(); pasar('cuenta'); }
  Object.defineProperties(M, { puntos: { get: () => puntos, set: v => puntos = v }, racha: { get: () => racha, set: v => racha = v }, hid: { get: () => hid, set: v => hid = lim(v, 0, 1) }, tiempo: { get: () => tiempo }, tEstado: { get: () => tEstado } });
  M.reloj = () => { const s = Math.ceil(Math.max(0, tiempo)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  M.combo = () => { flot = []; msjFranja = 3.2; acorde(); if (desdePausa >= C.separacionPausas && tiempo > 1.5) { desdePausa = 0; pasar('combo'); } };
  M.terminar = titulo => { if (M.estado === 'fin') return; M.titulo = titulo || def.titulo; gano = puntos >= cfg.premio; nuevoRecord = puntos > record && puntos > 0; record = Math.max(record, puntos); try { localStorage.setItem(llave(), Math.round(record)); } catch (e) { } M.presionado.fill(false); pasar('fin'); acorde(); };

  function bajar(i) {
    audio(); if (M.presionado[i]) return; M.presionado[i] = true;
    if (M.estado === 'menu') { if (i === 0) opcion = (opcion + 2) % 3; if (i === 1) opcion = (opcion + 1) % 3; if (i === 2) cambiar(); if (i === 3) pasar(previo); return; }
    if (M.estado === 'inicio' || (M.estado === 'fin' && tEstado > 1.2)) { M.tono(660, .15, 'triangle', .15); empezar(); return; }
    if (M.estado === 'juego' && def.botones[i]) def.presiona(i);
  }
  function soltar(i) { if (!M.presionado[i]) return; M.presionado[i] = false; if (M.estado === 'juego' && def.botones[i] && def.suelta) def.suelta(i); }
  function cambiar() { if (opcion === 0) { const l = [30, 45, 60, 90]; C.duracion = l[(l.indexOf(C.duracion) + 1) % 4]; } if (opcion === 1) C.sonido = !C.sonido; if (opcion === 2) { record = 0; try { localStorage.removeItem(llave()); } catch (e) { } } }
  const cual = k => C.botones.findIndex(b => b.teclas.includes(k.length === 1 ? k.toLowerCase() : k));
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key.toLowerCase() === 'm') { if (M.estado === 'menu') pasar(previo); else if (M.estado === 'inicio' || M.estado === 'fin') { previo = 'inicio'; pasar('menu'); } return; } const i = cual(e.key); if (i < 0) return; e.preventDefault(); if (!e.repeat) bajar(i); });
  addEventListener('keyup', e => { const i = cual(e.key); if (i >= 0) soltar(i); });
  addEventListener('blur', () => [0, 1, 2, 3].forEach(soltar));
  const dedos = {};
  cv.addEventListener('pointerdown', e => { // en el demo, los botones de la pantalla hacen de control
    e.preventDefault(); const d = cv.width / innerWidth, x = (e.clientX * d - ox) / escala, y = (e.clientY * d - oy) / escala; let i = posBotones().findIndex(b => Math.hypot(x - b, y - botonY()) < botonR() * 1.75);
    if (i < 0 && (M.estado === 'inicio' || M.estado === 'fin')) i = 0; if (i < 0) return; dedos[e.pointerId] = i; bajar(i);
  });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (e.pointerId in dedos) { soltar(dedos[e.pointerId]); delete dedos[e.pointerId]; } }));
  cv.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- pantallas ---------- */
  const pasos = (x, y, w, alto, tam) => { tablero(x, y, w, alto * 3 + 36, 40); (cfg.pasosEsferas || cfg.pasos).forEach((p, i) => { const yy = y + 18 + alto * (i + .5); g.beginPath(); g.arc(x + 70, yy, 33, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x + 70, yy, 29, 0, 7); g.fillStyle = M.COLORES[i]; g.fill(); cur(i + 1, x + 68, yy + 13, 36); txt(p, x + 122, yy + 12, tam, 700); }); };
  function pInicio() {
    def.portada(); const k = salir(tEstado * 1.8), parpadea = Math.sin(M.t * 5) > -.55;
    if (M.V) {
      g.drawImage(M.img.marca, 330, 40, 420, 420 * 273 / 668); titular(cfg.nombre, 540, 330, 104);
      g.save(); g.translate(0, (1 - k) * 90); g.globalAlpha = k; pasos(60, 1104, 960, 90, 33); tarjeta(cfg.mensajes[0], 540, 1522, 960, 40); g.restore();
    } else {
      g.drawImage(M.img.marca, 260, 30, 380, 380 * 273 / 668); g.save(); g.translate(450, 296); g.scale(.86, .86); titular(cfg.nombre, 0, 0, 100); g.restore();
      M.botella('mora-azul', 1560, 276 + Math.sin(M.t * 1.4) * 8, 590); g.save(); g.translate((k - 1) * 90, 0); g.globalAlpha = k; pasos(50, 350, 800, 84, 29); tarjeta(cfg.mensajes[0], 450, 756, 800, 32); g.restore();
    }
    franja(true); if (parpadea) pie(C.textos.empezar);
  }
  function pFin() {
    const V = M.V, cx = V ? 540 : 1330; g.fillStyle = 'rgba(214,238,255,.5)'; g.fillRect(0, 0, M.W, M.H);
    g.drawImage(M.img.marca, V ? 360 : 260, V ? 40 : 30, 360, 360 * 273 / 668); const k = rebote(tEstado * 2); g.save(); g.translate(cx, V ? 320 : 160); g.scale(k, k); titular(M.titulo, 0, 0, 96); g.restore();
    const n = salir(tEstado * 1.2), hb = V ? 600 : 560; g.save(); g.translate(V ? 540 : 425, (V ? 690 : 540) + Math.sin(M.t * 1.6) * 8); g.scale(.6 + .4 * n, .6 + .4 * n); g.drawImage(M.img.splash, -hb * .72, -hb * .42, hb * 1.44, hb * .48); M.botella(def.saborFin ? def.saborFin() : 'mora-azul', -hb * .27, -hb / 2, hb); g.restore();
    const y = V ? 1020 : 236, x0 = cx - 480; tablero(x0, y, 960, 160, 36, 12); [['Puntos', miles(puntos * salir(tEstado * 1.1))], def.resumen(), [nuevoRecord ? '¡Nuevo récord!' : 'Récord de hoy', miles(record)]].forEach(([a, b], i) => { const x = x0 + 960 * (i + .5) / 3; txt(a, x, y + 52, 26, 500, '#d5ecff', 'center'); cur(b, x, y + 120, 60); });
    const yp = V ? 1432 : 690; tarjeta(cfg.mensajes[2], cx, V ? 1305 : 542, 960, 44, rebote((tEstado - .25) * 2.2)); tablero(cx - 390, yp, 780, 160, 40, 0, gano ? '#7ab929' : MARINO); cur(gano ? C.textos.premio : C.textos.sinPremio, cx, yp + 72, 48); txt(gano ? C.textos.premioPie : C.textos.sinPremioPie, cx, yp + 124, 30, 700, '#fff', 'center');
    franja(true); if (tEstado > 1.2 && Math.sin(M.t * 5) > -.55) pie(C.textos.otra);
  }
  function pMenu() {
    const { W, H } = M; g.fillStyle = 'rgba(3,24,66,.82)'; g.fillRect(0, 0, W, H); const x = W / 2 - 400, y = H / 2 - 300; txt('Menú de operador', W / 2, y, 56, 900, '#fff', 'center');
    [['Duración', C.duracion + ' segundos'], ['Sonido', C.sonido ? 'Encendido' : 'Apagado'], ['Borrar récord', miles(record)]].forEach(([a, b], i) => { rr(x, y + 60 + i * 120, 800, 100, 24); g.fillStyle = i === opcion ? '#1e88e5' : 'rgba(255,255,255,.12)'; g.fill(); txt(a, x + 36, y + 122 + i * 120, 36, 700); txt(b, x + 764, y + 122 + i * 120, 36, 500, '#fff', 'right'); });
    ['Anterior', 'Siguiente', 'Cambiar', 'Cerrar'].forEach((s, i) => { M.boton(i, x + 100 + i * 200, y + 520, 46, true, false); txt(s, x + 100 + i * 200, y + 610, 28, 700, '#fff', 'center'); });
  }

  /* ---------- ciclo ---------- */
  function cuadro(ms) {
    requestAnimationFrame(cuadro); const dt = Math.min(.05, (ms - ultimo) / 1000 || 0); ultimo = ms; M.t += dt; const antes = tEstado; tEstado += dt;
    if (M.estado === 'cuenta') { if (Math.floor(antes / .7) !== Math.floor(tEstado / .7) || !antes) M.tono(tEstado >= 2.1 ? 990 : 495, .18, 'triangle', .15); if (tEstado >= 2.1) pasar('juego'); }
    else if (M.estado === 'juego') { tiempo -= dt; desdePausa += dt; msjFranja -= dt; def.paso(dt); if (M.estado === 'juego' && tiempo <= 0) M.terminar(); }
    else if (M.estado === 'combo' && tEstado >= C.pausaCombo) pasar('juego');
    else if (M.estado === 'fin' && tEstado > C.regresoAutomatico) pasar('inicio');
    if (M.estado !== 'combo') efectos(dt);
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(lados, 0, 0, cv.width, cv.height);
    const s = sacudida, sx = s ? M.azar(-s, s) : 0, sy = s ? M.azar(-s, s) : 0; g.save(); g.beginPath(); g.rect(ox, oy, M.W * escala, M.H * escala); g.clip(); g.setTransform(escala, 0, 0, escala, ox + sx * escala, oy + sy * escala); g.imageSmoothingQuality = 'high';
    g.drawImage(fondo, 0, 0);
    const e = M.estado;
    if (e === 'inicio' || e === 'menu') pInicio(); else if (e === 'fin') { pFin(); dibEfectos(); }
    else {
      def.dibuja(); marcador(); dibEfectos(); franja();
      if (e === 'cuenta') {  const n = 3 - Math.floor(tEstado / .7), k = rebote((tEstado % .7) * 4); g.save(); g.translate(M.W / 2, M.H * .47); g.scale(k, k); titular(Math.max(1, n), 0, 90, 320); g.restore(); }
      if (e === 'combo') { g.fillStyle = 'rgba(11,63,148,.38)'; g.fillRect(0, 0, M.W, M.H); const y = M.V ? 900 : 590, k = rebote(tEstado * 5); g.save(); g.translate(M.W / 2, y - 210); g.scale(k, k); titular(def.gritoCombo, 0, 0, 120); g.restore(); tarjeta(cfg.mensajes[1], M.W / 2, y, M.V ? 960 : 1000, 50, k); }
    }
    if (e === 'menu') pMenu(); g.restore();
  }
  M.iniciar = async d => {
    def = d; M.cfg = cfg = C.juegos[d.id]; document.title = cfg.nombre + ' · Demo'; record = leer(); puntos = 0; hid = 1; racha = 0; tiempo = C.duracion;
    const n = ['splash', 'logo_limpio', ...SABORES.map(s => 'botella_' + s)].map(k => [k, '../../comun/img/' + k + '.png']);
    n.push(['marca', '../comun/img/logo.png'], ['fondo_v', '../comun/img/' + d.fondo + '_v.jpg'], ['fondo_h', '../comun/img/' + d.fondo + '_h.jpg'], ...[...SABORES.flatMap(s => ['vacia_' + s, 'etiqueta_' + s]), ...(d.piezas || [])].map(k => [k, '../comun/img/' + k + '.png']));
    await Promise.all([...n.map(([k, r]) => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = () => no(new Error('Falta imagen ' + r)); i.src = r; M.img[k] = i; })), ...[500, 700, 900].map(p => document.fonts.load(`${p} 30px Montserrat`)), document.fonts.load('900 30px MontserratCursiva')]);
    medir(); addEventListener('resize', medir); def.empezar(); pasar('inicio'); requestAnimationFrame(cuadro);
  };
})();

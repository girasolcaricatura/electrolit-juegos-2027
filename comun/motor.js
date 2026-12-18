/* Motor compartido de los demos Electrolit 2027. Sin librerías, funciona sin internet.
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
  const vidrio = M.vidrio = (x, y, w, h, r = 26) => { rr(x, y, w, h, r); g.fillStyle = 'rgba(6,38,98,.5)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.3)'; g.stroke(); };
  M.botella = (s, x, y, h) => g.drawImage(M.img['botella_' + s], x, y, h * 259 / 449, h);
  const CONTORNO = [[0.274, 0.618], [0.29, 0.598], [0.224, 0.668], [0.151, 0.741], [0.139, 0.761], [0.135, 0.761], [0.135, 0.761], [0.151, 0.737], [0.135, 0.749], [0.131, 0.764], [0.131, 0.764], [0.131, 0.764], [0.131, 0.764], [0.131, 0.764], [0.131, 0.764], [0.127, 0.764], [0.127, 0.764], [0.127, 0.764], [0.127, 0.764], [0.127, 0.764], [0.127, 0.768], [0.124, 0.768], [0.127, 0.768], [0.147, 0.749], [0.124, 0.749], [0.124, 0.772], [0.124, 0.772], [0.127, 0.772], [0.131, 0.768], [0.139, 0.761], [0.174, 0.73], [0.174, 0.73], [0.174, 0.73]]; // orilla izquierda y derecha de la botella, cada 12 px
  // botella que se llena: nivel 0 a 1 sobre el cuerpo (sin contar la tapa)
  M.botellaNivel = (s, x, y, h, n, tapa = true, onda = 0) => {
    const w = h * 259 / 449, yt = y + h * TAPA, hc = h * (1 - TAPA), yl = yt + hc * (1 - lim(n, 0, 1));
    const recorte = (im, a, b) => { if (b > a) g.drawImage(im, 0, (a - y) / h * 449, 259, (b - a) / h * 449, x, a, w, b - a); };
    recorte(M.img.vacia, tapa ? y : yt, yl); recorte(M.img['botella_' + s], yl, y + h);
    if (n > .01 && n < .995) { const f = CONTORNO[M.lim(Math.round(((yl - y) / h * 449 - 52) / 12), 0, CONTORNO.length - 1)]; g.save(); g.globalAlpha = .95; g.beginPath(); g.ellipse(x + w * (f[0] + f[1]) / 2, yl, w * (f[1] - f[0]) / 2 * .97, h * .009 + 2 + Math.sin(onda * 9) * 1.5, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    return yl;
  };
  M.gota = (i, x, yPunta, w, giro = 0) => { // la cabeza de la gota cae en yPunta
    const im = M.img['gota_' + (typeof i === 'number' ? C.botones[i].id : i)], a = w * 190 / 130, b = a * 359 / 190;
    g.save(); g.translate(x, yPunta); g.rotate(giro); g.drawImage(im, -a / 2, -b + a * .16, a, b); g.restore();
  };
  M.boton = (i, x, y, r, on, hundido) => {
    const c = C.botones[i].color; g.save();
    if (!on) g.globalAlpha = .2;
    g.beginPath(); g.arc(x, y + r * .12, r * 1.1, 0, 7); g.fillStyle = 'rgba(2,20,60,.55)'; g.fill();
    if (on) { const a = g.createRadialGradient(x, y, r * .8, x, y, r * (hundido ? 2 : 1.55)); a.addColorStop(0, c + (hundido ? 'ee' : '99')); a.addColorStop(1, c + '00'); g.fillStyle = a; g.beginPath(); g.arc(x, y, r * 2, 0, 7); g.fill(); }
    g.beginPath(); g.arc(x, y, r * 1.06, 0, 7); g.fillStyle = '#fff'; g.fill();
    const yy = y + (hundido ? r * .05 : -r * .04), e = hundido ? .86 : .92;
    g.beginPath(); g.arc(x, yy, r * e, 0, 7); g.fillStyle = c; g.fill();
    const l = g.createLinearGradient(x, yy - r, x, yy + r); l.addColorStop(0, 'rgba(255,255,255,.5)'); l.addColorStop(.45, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = l; g.fill();
    g.beginPath(); g.ellipse(x, yy - r * .45, r * .5, r * .2, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(); g.restore();
  };
  function icono(n, x, y, r) {
    g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.lineWidth = r * .17; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    const a = { izq: Math.PI, der: 0, arriba: -Math.PI / 2, abajo: Math.PI / 2 }[n];
    if (a !== undefined) { g.rotate(a); g.moveTo(-r * .35, 0); g.lineTo(r * .35, 0); g.moveTo(r * .08, -r * .28); g.lineTo(r * .36, 0); g.lineTo(r * .08, r * .28); }
    if (n === 'girar') { g.arc(0, 0, r * .36, .9, 5.6); g.stroke(); g.beginPath(); g.fillStyle = '#fff'; g.moveTo(r * .52, -r * .5); g.lineTo(r * .5, -r * .02); g.lineTo(r * .06, -r * .2); g.closePath(); g.fill(); g.lineWidth = 2; }
    g.stroke(); g.restore();
  }
  const tarjeta = M.tarjeta = (s, cx, cy, w, tam, k = 1) => {
    const r = renglones(s, w - 90, tam, 700), h = r.length * tam * 1.2 + 112; g.save(); g.translate(cx, cy); g.scale(k, k);
    rr(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 40); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill();
    rr(-w / 2, -h / 2, w, h, 34); g.fillStyle = '#fff'; g.fill();
    txt(C.textos.etiqueta, 0, -h / 2 + 50, 24, 700, '#1a86e0', 'center');
    r.forEach((l, i) => txt(l, 0, -h / 2 + 62 + tam + i * tam * 1.2, tam, 700, '#0b4aa2', 'center')); g.restore(); return h;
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
      const k = rebote((1 - f.v) * 5), m = f.tam * k; g.globalAlpha = Math.min(1, f.v * 3); g.font = `900 ${m}px Montserrat`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = m * .2; g.strokeStyle = 'rgba(5,40,105,.85)';
      const w = g.measureText(f.s).width / 2 + 16, x = lim(f.x, w, M.W - w), y = f.y - (1 - f.v) * 50; g.strokeText(f.s, x, y); g.fillStyle = f.color; g.fillText(f.s, x, y);
    }
    g.globalAlpha = 1;
  }

  /* ---------- fondo y lienzo ---------- */
  M.lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
  function medir() {
    const iw = innerWidth, ih = innerHeight, o = q.get('o'), v = o ? o === 'v' : ih >= iw, cambio = v !== M.V || !fondo;
    M.V = v; M.W = v ? 1080 : 1920; M.H = v ? 1920 : 1080;
    const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(iw * d); cv.height = Math.round(ih * d);
    escala = Math.min(cv.width / M.W, cv.height / M.H); ox = (cv.width - M.W * escala) / 2; oy = (cv.height - M.H * escala) / 2;
    if (cambio) {
      fondo = M.lienzo(M.W, M.H, c => {
        const { W, H } = M, a = c.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, Math.hypot(W, H) * .6);
        a.addColorStop(0, '#2f9ceb'); a.addColorStop(.42, '#1870c8'); a.addColorStop(.78, '#0d4ba0'); a.addColorStop(1, '#0a3f8f'); c.fillStyle = a; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 5; i++) { c.save(); c.translate(W * (.1 + i * .2), -80); c.rotate((i - 2) * -.13); const l = c.createLinearGradient(0, 0, 0, H * .8); l.addColorStop(0, 'rgba(190,235,255,.13)'); l.addColorStop(1, 'rgba(190,235,255,0)'); c.fillStyle = l; c.beginPath(); c.moveTo(-30, 0); c.lineTo(30, 0); c.lineTo(150, H * .85); c.lineTo(-150, H * .85); c.fill(); c.restore(); }
        c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2;[.35, .5, .68].forEach(k => { c.beginPath(); c.arc(W / 2, H * .46, Math.min(W, H) * k, 0, 7); c.stroke(); });
      });
      M.area = v ? { x: 36, y: 312, w: 1008, h: 1300 } : { x: 40, y: 150, w: 1840, h: 755 };
      part = []; flot = []; if (def && def.acomodar) def.acomodar();
    }
  }
  const posBotones = () => { const { V, W } = M; if (def.posBotones) { const p = def.posBotones(V); if (p) return p; } return [0, 1, 2, 3].map(i => V ? 177 + i * 242 : W / 2 + (i - 1.5) * 300); };
  const botonY = () => M.V ? 1752 : 994, botonR = () => M.V ? 60 : 44;
  function franja(aviso) {
    const { V, W } = M, xs = posBotones(), y = botonY(), r = botonR(); rr(V ? 36 : 40, V ? 1640 : 924, V ? 1008 : 1840, V ? 252 : 140, 34); g.fillStyle = '#0b3f8e'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.3)'; g.stroke();
    const act = aviso ? [1, 1, 1, 1] : [0, 1, 2, 3].map(i => !!def.botones[i]);
    xs.forEach((x, i) => {
      M.boton(i, x, y, r, act[i], M.presionado[i] && act[i]); const b = def.botones[i]; if (!b || aviso) return; if (b.icono) icono(b.icono, x, y, r);
      if (V) txt(b.texto, x, y + r + 52, 30, 700, '#fff', 'center'); else if (!def.sinTexto) txt(b.texto, x + r + 18, y + 10, 26, 700);
    });
    if (def.instruccion && !aviso) def.instruccion(V);
  }
  function marcador() {
    const { V } = M, x = V ? 330 : 1300, y = V ? 40 : 28, w = V ? 714 : 580, h = V ? 122 : 98;
    g.drawImage(M.img.logo, V ? 40 : 40, V ? 36 : 26, V ? 258 : 204, (V ? 258 : 204) * 453 / 900); vidrio(x, y, w, h);
    def.marcador().forEach(([k, v], i) => { const cx = x + w * (i + .5) / 3; if (i) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + w * i / 3, y + 22, 2, h - 44); } txt(k, cx, y + (V ? 42 : 35), V ? 24 : 20, 500, '#d5ecff', 'center'); txt(v, cx, y + (V ? 96 : 79), V ? 50 : 40, 900, '#fff', 'center'); });
    const bx = V ? 330 : 280, bw = V ? 714 : 980, by = V ? 208 : 102;
    if (def.hidratacion) {
      const bajo = hid < .3, c = bajo && Math.sin(M.t * 12) > 0 ? '#ffd0d0' : '#fff'; txt(bajo ? 'Te falta hidratación' : 'Hidratación', bx, by - 12, V ? 24 : 20, 700, c); txt(Math.round(hid * 100) + '%', bx + bw, by - 12, V ? 24 : 20, 900, c, 'right');
      rr(bx, by, bw, 20, 10); g.fillStyle = 'rgba(4,30,84,.65)'; g.fill(); const f = Math.max(20, bw * hid); rr(bx, by, f, 20, 10); const a = g.createLinearGradient(bx, 0, bx + f, 0); if (bajo) { a.addColorStop(0, '#ff6b6b'); a.addColorStop(1, '#ffc0b0'); } else { a.addColorStop(0, '#67d3ff'); a.addColorStop(1, '#fff'); } g.fillStyle = a; g.fill();
    }
    if (msjFranja > 0 && M.estado === 'juego') { // el mensaje del combo se queda un momento arriba, sin tapar el juego
      const s = cfg.mensajes[1], yy = V ? 246 : 26; g.globalAlpha = Math.min(1, msjFranja * 3); rr(V ? 36 : 280, yy, V ? 1008 : 980, V ? 58 : 44, 24); g.fillStyle = '#fff'; g.fill(); txt(s, V ? 540 : 770, yy + (V ? 39 : 31), V ? 28 : 25, 700, '#0b4aa2', 'center'); g.globalAlpha = 1;
    }
  }

  /* ---------- partida ---------- */
  const llave = () => 'electrolit27_' + def.id;
  const leer = () => { try { return +localStorage.getItem(llave()) || 0; } catch (e) { return 0; } };
  function pasar(e) { M.estado = e; tEstado = 0; document.body.dataset.estado = e; }
  function empezar() { puntos = 0; racha = 0; hid = 1; tiempo = C.duracion; desdePausa = 99; msjFranja = 0; part = []; flot = []; def.empezar(); pasar('cuenta'); }
  Object.defineProperties(M, { puntos: { get: () => puntos, set: v => puntos = v }, racha: { get: () => racha, set: v => racha = v }, hid: { get: () => hid, set: v => hid = lim(v, 0, 1) }, tiempo: { get: () => tiempo }, tEstado: { get: () => tEstado } });
  M.reloj = () => { const s = Math.ceil(Math.max(0, tiempo)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  M.combo = () => { msjFranja = 3.2; acorde(); if (desdePausa >= C.separacionPausas && tiempo > 1.5) { desdePausa = 0; pasar('combo'); } };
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
  function pInicio() {
    const { V, W } = M, k = salir(tEstado * 1.6);
    if (V) {
      g.drawImage(M.img.logo, 360, 84, 360, 181); txt(cfg.nombre, 540, 372, def.tamTitulo || 92, 900, '#fff', 'center');
      g.save(); g.globalAlpha = k; def.arte(540, 720, 600); g.restore();
      cfg.pasos.forEach((p, i) => paso(i, p, 90, 1064 + i * 86, 34)); tarjeta(cfg.mensajes[0], 540, 1476, 940, 42);
    } else {
      g.drawImage(M.img.logo, 100, 64, 290, 146); txt(cfg.nombre, 100, 320, def.tamTituloH || 88, 900); cfg.pasos.forEach((p, i) => paso(i, p, 100, 370 + i * 76, 30));
      g.save(); g.globalAlpha = k; def.arte(1440, 440, 660); g.restore(); tarjeta(cfg.mensajes[0], 530, 740, 860, 36);
    }
    franja(true); if (Math.sin(M.t * 5) > -.55) txt(C.textos.empezar, W / 2, V ? 1870 : 1052, V ? 32 : 0.1, 700, '#fff', 'center');
    if (!V) { g.globalAlpha = .6 + .4 * Math.sin(M.t * 5); txt('Presiona cualquier', 80, 985, 26, 700); txt('botón para empezar', 80, 1020, 26, 700); g.globalAlpha = 1; }
  }
  function paso(i, p, x, y, tam) { g.beginPath(); g.arc(x + 32, y + 32, 32, 0, 7); g.fillStyle = M.COLORES[i]; g.fill(); txt(i + 1, x + 32, y + 45, 36, 900, '#fff', 'center'); txt(p, x + 88, y + 44, tam, 700); }
  function pFin() {
    const { V, W } = M, k = rebote(tEstado * 2), cx = V ? 540 : 520;
    g.save(); const n = salir(tEstado * 1.2); g.translate(V ? 540 : 1430, V ? 720 : 440); g.scale(.6 + .4 * n, .6 + .4 * n); const hb = V ? 520 : 660; M.brillo(0, 0, hb * .85); g.drawImage(M.img.splash, -hb * .75, -hb * .42, hb * 1.5, hb * .5); M.botella(def.saborFin ? def.saborFin() : 'mora-azul', -hb * .288, -hb / 2, hb); g.restore();
    if (V) g.drawImage(M.img.logo, 360, 84, 360, 181); else g.drawImage(M.img.logo, 100, 50, 250, 126);
    g.save(); g.translate(cx, V ? 400 : 270); g.scale(k, k); let tam = V ? 88 : 78; g.font = `900 ${tam}px Montserrat`; tam = Math.min(tam, tam * (V ? 980 : 880) / g.measureText(M.titulo).width); txt(M.titulo, 0, 0, tam, 900, '#fff', 'center'); g.restore();
    const px = V ? 60 : 80, py = V ? 1010 : 330, pw = V ? 960 : 880; vidrio(px, py, pw, 150); const extra = def.resumen();
    [['Puntos', miles(puntos * salir(tEstado * 1.1))], extra, [nuevoRecord ? '¡Nuevo récord!' : 'Récord de hoy', miles(record)]].forEach(([a, b], i) => { const x = px + pw * (i + .5) / 3; txt(a, x, py + 50, 26, 500, '#d5ecff', 'center'); txt(b, x, py + 118, 58, 900, '#fff', 'center'); });
    tarjeta(cfg.mensajes[2], cx, V ? 1290 : 600, V ? 960 : 880, V ? 44 : 38, rebote((tEstado - .25) * 2.2));
    const y = V ? 1490 : 800; txt(gano ? C.textos.premio : C.textos.sinPremio, cx, y, V ? 50 : 44, 900, '#fff', 'center'); txt(gano ? C.textos.premioPie : C.textos.sinPremioPie, cx, y + 50, V ? 32 : 28, 500, '#d5ecff', 'center');
    franja(true); if (tEstado > 1.2) { if (V) { if (Math.sin(M.t * 5) > -.55) txt(C.textos.otra, 540, 1870, 32, 700, '#fff', 'center'); } else { txt('Presiona cualquier botón', 80, 985, 26, 700); txt('para jugar otra vez', 80, 1020, 26, 700); } }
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
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a3f8f'; g.fillRect(0, 0, cv.width, cv.height);
    const s = sacudida, sx = s ? M.azar(-s, s) : 0, sy = s ? M.azar(-s, s) : 0; g.save(); g.beginPath(); g.rect(ox, oy, M.W * escala, M.H * escala); g.clip(); g.setTransform(escala, 0, 0, escala, ox + sx * escala, oy + sy * escala); g.imageSmoothingQuality = 'high';
    g.drawImage(fondo, 0, 0);
    const e = M.estado;
    if (e === 'inicio' || e === 'menu') pInicio(); else if (e === 'fin') { pFin(); dibEfectos(); }
    else {
      def.dibuja(); marcador(); franja(); dibEfectos();
      if (e === 'cuenta') { g.fillStyle = 'rgba(5,36,92,.45)'; g.fillRect(0, 0, M.W, M.H); const n = 3 - Math.floor(tEstado / .7), k = rebote((tEstado % .7) * 4); g.save(); g.translate(M.W / 2, M.H * .47); g.scale(k, k); txt(Math.max(1, n), 0, 90, 300, 900, '#fff', 'center'); g.restore(); }
      if (e === 'combo') { g.fillStyle = 'rgba(5,36,92,.5)'; g.fillRect(0, 0, M.W, M.H); const y = M.V ? 900 : 520, k = rebote(tEstado * 5); g.save(); g.translate(M.W / 2, y - 210); g.scale(k, k); txt(def.gritoCombo, 0, 0, 92, 900, '#fff', 'center'); g.restore(); tarjeta(cfg.mensajes[1], M.W / 2, y, M.V ? 960 : 1000, 50, k); }
    }
    if (e === 'menu') pMenu(); g.restore();
  }
  M.iniciar = async d => {
    def = d; M.cfg = cfg = C.juegos[d.id]; document.title = cfg.nombre + ' · Demo'; record = leer(); puntos = 0; hid = 1; racha = 0; tiempo = C.duracion;
    const n = ['logo', 'logo_limpio', 'splash', 'vacia', ...SABORES.map(s => 'botella_' + s), ...['verde', 'amarillo', 'rojo', 'morado', 'azul', 'naranja'].map(c => 'gota_' + c)];
    await Promise.all([...n.map(k => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = () => no(new Error('Falta imagen ' + k)); i.src = '../comun/img/' + k + '.png'; M.img[k] = i; })), ...[500, 700, 900].map(p => document.fonts.load(`${p} 30px Montserrat`))]);
    medir(); addEventListener('resize', medir); def.empezar(); pasar('inicio'); requestAnimationFrame(cuadro);
  };
})();

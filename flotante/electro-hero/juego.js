/* Electro Hero: esferas con electrolitos que caen al ritmo. La música la arma el jugador con sus aciertos. */
(function () {
  const M = Motor, g = M.g, VIAJE = 1.9, VENTANA = .17, PERFECTO = .075;
  const ACORDES = [[220, 262, 330, 440], [175, 220, 262, 349], [262, 330, 392, 523], [196, 247, 294, 392]];
  let L, notas, s, golpe, nivel, sabor, llenas, aciertos, brillo, paso8, destello, mejor;
  const J = window.__juego = { get notas() { return notas; }, get s() { return s; } };
  // medidas tomadas del arte: centro de cada tubo y de cada recipiente; labio = donde aparece la esfera, fin = donde acaba el vidrio
  function acomodar() {
    L = M.V ? { tubo: [515, 635, 756, 876], vaso: [480, 624, 770, 923], labio: 770, vidrio: 734, liquido: 806, fin: 1334, hit: 1389, ancho: 86, r: 47, b: { x: -25, y: 606, h: 800 }, tag: [59, 1424], luz: 1427 }
      : { tubo: [1007, 1162, 1316, 1472], vaso: [970, 1156, 1334, 1515], labio: 452, vidrio: 414, liquido: 466, fin: 776, hit: 831, ancho: 116, r: 48, b: { x: 360, y: 276, h: 550 }, tag: [379, 818], luz: 898 };
  }
  const cx = i => L.vaso[i], enX = (i, y) => { const k = M.lim((y - L.fin + 40) / (L.hit - L.fin + 40), 0, 1); return L.tubo[i] + (L.vaso[i] - L.tubo[i]) * k * k * (3 - 2 * k); };
  function empezar() {
    acomodar(); s = -.6; golpe = 60 / M.cfg.bpm; notas = []; nivel = 0; sabor = 0; llenas = 0; aciertos = 0; mejor = 0; brillo = [0, 0, 0, 0]; destello = 0; paso8 = -1;
    let l = 1; const total = CONFIG.duracion;
    for (let k = 4; k * golpe / 2 < total - .9; k++) { // partitura: empieza fácil y se va llenando
      const t = k * golpe / 2, a = t / total, fuerte = k % 2 === 0; if (!(fuerte ? (a < .18 ? k % 4 === 0 : Math.random() < .86) : Math.random() < (a < .25 ? 0 : a < .6 ? .16 : .3))) continue;
      l = (l + M.elige([1, 1, 2, 3, 3])) % 4; notas.push({ t, l, v: 0 }); if (fuerte && a > .5 && Math.random() < .1) notas.push({ t, l: (l + 2) % 4, v: 0 });
    }
  }
  function musica(dt) {
    const n = Math.floor(s / (golpe / 2)); if (n === paso8 || n < 0) return; paso8 = n; const ac = ACORDES[Math.floor(n / 8) % 4];
    if (n % 2 === 0) M.tono(130, .16, 'sine', .34, 42); if (n % 4 === 2) M.ruido(.11, .12, 1800); M.ruido(.03, n % 2 ? .05 : .025, 8000); if (n % 8 !== 7) M.tono(ac[0] / 2, .16, 'triangle', .16); if (n % 8 === 0) ac.forEach(f => M.tono(f, golpe * 3.4, 'sine', .025));
  }
  function pasa(dt) {
    s += dt; musica(); brillo = brillo.map(b => Math.max(0, b - dt * 4)); destello = Math.max(0, destello - dt * 1.5);
    for (const n of notas) if (!n.v && s - n.t > VENTANA) { n.v = -1; M.racha = 0; M.hid -= .06; M.flota('Te falta hidratación', cx(n.l), L.hit - 170, 40, '#ffd9d0', .7); }
  }
  function presiona(i) {
    brillo[i] = 1; const n = notas.find(n => !n.v && n.l === i && Math.abs(n.t - s) < VENTANA); if (!n) { M.racha = 0; M.hid -= .015; M.mal(); return; }
    const p = Math.abs(n.t - s) < PERFECTO; n.v = 1; n.en = s; aciertos++; M.racha++; mejor = Math.max(mejor, M.racha); M.hid += .03; M.puntos += (p ? 100 : 60) * (1 + Math.min(4, Math.floor(M.racha / 10)) * .25);
    const ac = ACORDES[Math.floor(Math.max(0, s) / (golpe * 4)) % 4]; M.tono(ac[i] * 2, .3, 'triangle', .17); M.tono(ac[i] * 4, .14, 'sine', .05);
    M.chispas(cx(i), L.hit - 12, M.COLORES[i], p ? 22 : 12); M.flota(p ? '¡Perfecto!' : '¡Bien!', cx(i), L.hit - 170, M.V ? 46 : 38, '#fff', .55); nivel += 1 / 22;
    if (nivel >= 1) { nivel = 0; llenas++; sabor = (sabor + 1) % 6; destello = 1; M.puntos += 300; M.flota('¡Botella llena! +300', L.b.x + L.b.h * .29, L.b.y - 30, 42, '#fff', 1.3); M.chispas(L.b.x + L.b.h * .29, L.b.y + L.b.h * .3, '#9fe3ff', 34); }
    if (M.racha % 10 === 0) M.combo();
  }
  function tubos() { // líquido que baja, burbujas que suben y espuma al caer en cada recipiente
    const { ancho, vidrio, liquido, fin, hit } = L, alto = fin - liquido, rx = ancho * .62;
    for (let i = 0; i < 4; i++) {
      const x = L.tubo[i], b = brillo ? brillo[i] : 0; g.save(); g.beginPath(); g.rect(x - ancho / 2 + 5, vidrio, ancho - 10, fin - vidrio); g.clip();
      if (b > 0) { g.fillStyle = `rgba(255,255,255,${b * .42})`; g.fillRect(x - ancho, vidrio, ancho * 2, fin - vidrio); }
      g.fillStyle = 'rgba(255,255,255,.24)'; for (let k = 0; k < 7; k++) { const h = 40 + (k * 29) % 60, y = liquido + ((k * 97 + i * 41 + M.t * (230 + (k % 3) * 60)) % alto), dx = ((k * 37 + i * 13) % (ancho - 26)) - (ancho - 26) / 2; M.rr(x + dx - 3, y, k % 2 ? 5 : 8, h, 4); g.fill(); }
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 6; k++) { const q = (M.t * (.16 + (k % 3) * .05) + k * .17 + i * .23) % 1, R = 5 + (k % 3) * 3; g.globalAlpha = Math.min(1, (1 - q) * 5); g.beginPath(); g.arc(x + Math.sin(M.t * 2 + k * 2 + i) * 8 + ((k * 31) % (ancho - 40)) - (ancho - 40) / 2, fin - q * alto, R, 0, 7); g.stroke(); }
      g.restore(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x, liquido + Math.sin(M.t * 3 + i) * 2, ancho / 2 - 7, 5, 0, 0, 7); g.fill();
      for (let k = 0; k < 7; k++) { const q = (M.t * 1.5 + k * .143 + i * .3) % 1, R = (8 + (k % 3) * 4) * Math.sin(q * Math.PI); g.beginPath(); g.arc(cx(i) + (k - 3) * rx * .27, hit - rx * .3 - Math.sin(q * Math.PI) * (6 + (k % 2) * 10), Math.max(0, R), 0, 7); g.fillStyle = k % 2 ? '#fff' : '#e4f3ff'; g.fill(); }
    }
  }
  function luces() { // el laboratorio respira: neones que pulsan y motas de luz en el aire
    const a = .28 + .2 * Math.sin(M.t * 2.2); L.vaso.forEach((x, i) => M.brillo(x, L.luz, 74, `rgba(90,235,255,${a + (brillo ? brillo[i] * .5 : 0)})`));
    for (let k = 0; k < 16; k++) { const q = (M.t * (.03 + (k % 4) * .01) + k * .137) % 1, x = (k * 229 + Math.sin(M.t * .6 + k) * 30) % M.W, y = M.H * (.86 - q * .7); g.globalAlpha = Math.sin(q * Math.PI) * .7; g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, 5 + (k % 4) * 3, 0, 7); g.stroke(); } g.globalAlpha = 1;
  }
  function dibuja() {
    luces(); tubos(); const pulso = Math.pow(1 - ((Math.max(0, s) / golpe) % 1), 3), R = M.V ? 58 : 72;
    for (let i = 0; i < 4; i++) { g.save(); g.translate(cx(i), L.hit); g.scale(1, .3); g.beginPath(); g.arc(0, 0, R + pulso * 4 + brillo[i] * 14, 0, 7); g.lineWidth = 7 + brillo[i] * 9; g.strokeStyle = '#fff'; g.stroke(); if (brillo[i] > 0) { g.beginPath(); g.arc(0, 0, R + (1 - brillo[i]) * 60, 0, 7); g.lineWidth = 8 * brillo[i]; g.stroke(); } g.restore(); }
    for (const n of notas) { const d = n.t - s; if (n.v === 1 || d > VIAJE || d < -.32) continue; const y = L.hit - d / VIAJE * (L.hit - L.labio), e = Math.min(1, (VIAJE - d) * 5) * (d < 0 ? 1 + d * 2.6 : 1); g.globalAlpha = n.v < 0 ? .35 : 1; M.esfera(n.l, enX(n.l, y), y, L.r * Math.max(.1, e)); g.globalAlpha = 1; }
    const b = L.b, bw = b.h * 259 / 449, sal = destello > 0 ? Math.sin(destello * Math.PI) * 26 : 0; g.fillStyle = 'rgba(40,90,160,.3)'; g.beginPath(); g.ellipse(b.x + bw * .46, b.y + b.h * .935, bw * .4, b.h * .03, 0, 0, 7); g.fill();
    M.botellaNivel(M.SABORES[sabor], b.x, b.y - sal, b.h, nivel, true, M.t); M.tablero(L.tag[0], L.tag[1], 246, 80, 40); M.cur(Math.round(nivel * 100) + '%', L.tag[0] + 123, L.tag[1] + 59, 52);
  }
  M.iniciar({
    id: 'hero', fondo: 'fondo_hero', lados: ['#bfe0fa', '#a9d3f6', '#9ccbf3', '#cfe4f8'], titulo: '¡Gran ritmo!', gritoCombo: '¡Combo!', hidratacion: true, botones: CONFIG.electrolitos.map(e => ({ texto: e.nombre })),
    acomodar, empezar, paso: pasa, presiona, dibuja, yMensaje: 1548,
    marcador: () => [['Puntos', M.miles(M.puntos)], ['Racha', '×' + M.racha], ['Tiempo', M.reloj()]], resumen: () => ['Mejor racha', '×' + mejor], saborFin: () => M.SABORES[sabor],
    portada: () => { luces(); tubos(); const y1 = M.V ? 1070 : L.fin; [0, 1, 2, 3].forEach(i => { const q = (M.t * .32 + [0, .55, .25, .8][i]) % 1, y = L.labio + q * (y1 - L.labio); g.globalAlpha = Math.min(1, q * 6, (1 - q) * 6); M.esfera(i, L.tubo[i], y, L.r); g.globalAlpha = 1; }); if (M.V) M.botella('mora-azul', 22, 470 + Math.sin(M.t * 1.4) * 8, 620); }
  });
})();

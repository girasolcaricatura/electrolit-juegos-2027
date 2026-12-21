/* Electro Hero: gotas del splash que caen al ritmo. La música la arma el jugador con sus aciertos. */
(function () {
  const M = Motor, g = M.g, VIAJE = 1.9, VENTANA = .17, PERFECTO = .075;
  const ACORDES = [[220, 262, 330, 440], [175, 220, 262, 349], [262, 330, 392, 523], [196, 247, 294, 392]];
  let L, notas, s, golpe, nivel, sabor, llenas, aciertos, brillo, paso8, destello, mejor;
  const J = window.__juego = { get notas() { return notas; }, get s() { return s; } };
  // medidas tomadas del arte: orilla de la cascada (arriba) y centro de cada alberca (abajo)
  const ARRIBA = [521, 642, 760, 881], ABAJO = [481, 632, 775, 932], LABIO = 716, AGUA = 1393, ANCHO = 100;
  function acomodar() { L = { hit: AGUA, gw: 60, b: { x: 8, y: 576, h: 800 } }; }
  const cx = i => ABAJO[i], enX = (i, y) => ARRIBA[i] + (ABAJO[i] - ARRIBA[i]) * M.lim((y - LABIO) / (1365 - LABIO), 0, 1);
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
  function cascadas(v = 1) { // agua que baja: vetas claras dentro de cada cascada y espuma al caer
    for (let i = 0; i < 4; i++) {
      const p = y => enX(i, y), a = ANCHO / 2 - 3; g.save(); g.beginPath(); g.moveTo(p(730) - a, 730); g.lineTo(p(730) + a, 730); g.lineTo(p(1360) + a, 1360); g.lineTo(p(1360) - a, 1360); g.closePath(); g.clip();
      if (brillo && brillo[i] > 0) { g.fillStyle = `rgba(255,255,255,${brillo[i] * .4})`; g.fillRect(p(1360) - 90, 700, 220, 680); }
      g.fillStyle = 'rgba(255,255,255,.26)'; for (let k = 0; k < 9; k++) { const y = 660 + ((k * 97 + i * 41 + M.t * (250 + (k % 3) * 70) * v) % 760), dx = ((k * 37 + i * 13) % 80) - 40, h = 50 + (k * 29) % 70; M.rr(p(y) + dx - 3, y, k % 2 ? 5 : 8, h, 4); g.fill(); } g.restore();
      for (let k = 0; k < 7; k++) { const q = (M.t * 1.5 + k * .143 + i * .3) % 1, r = (13 + (k % 3) * 6) * Math.sin(q * Math.PI); g.beginPath(); g.arc(cx(i) + (k - 3) * 17, 1366 - Math.sin(q * Math.PI) * (8 + (k % 2) * 12), Math.max(0, r), 0, 7); g.fillStyle = k % 2 ? '#fff' : '#e4f3ff'; g.fill(); }
    }
  }
  const nube = (x, y, e) => { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x - 60 * e, y, 34 * e, Math.PI, 0); g.arc(x - 8 * e, y, 56 * e, Math.PI, 0); g.arc(x + 58 * e, y, 32 * e, Math.PI, 0); g.closePath(); g.fill(); };
  function vivo() { nube(((M.t * 13) % 1400) - 150, 560, .8); nube(((M.t * 8 + 700) % 1400) - 150, 300, .6); }
  function dibuja() {
    vivo(); cascadas(); const pulso = Math.pow(1 - ((Math.max(0, s) / golpe) % 1), 3);
    for (let i = 0; i < 4; i++) { g.save(); g.translate(cx(i), L.hit); g.scale(1, .37); g.beginPath(); g.arc(0, 0, 58 + pulso * 4 + brillo[i] * 16, 0, 7); g.lineWidth = 7 + brillo[i] * 9; g.strokeStyle = '#fff'; g.stroke(); if (brillo[i] > 0) { g.beginPath(); g.arc(0, 0, 60 + (1 - brillo[i]) * 60, 0, 7); g.lineWidth = 8 * brillo[i]; g.stroke(); } g.restore(); }
    for (const n of notas) { const d = n.t - s; if (n.v === 1 || d > VIAJE || d < -.32) continue; const y = L.hit - d / VIAJE * (L.hit - LABIO), e = Math.min(1, (VIAJE - d) * 5) * (d < 0 ? 1 + d * 2.6 : 1); g.globalAlpha = n.v < 0 ? .35 : 1; M.lagrima(M.COLORES[n.l], enX(n.l, y), y + 12, L.gw * Math.max(.1, e)); g.globalAlpha = 1; }
    const b = L.b, bw = b.h * 259 / 449, sal = destello > 0 ? Math.sin(destello * Math.PI) * 26 : 0; g.fillStyle = 'rgba(40,96,30,.35)'; g.beginPath(); g.ellipse(b.x + bw * .46, b.y + b.h - 22, bw * .4, 24, 0, 0, 7); g.fill();
    M.botellaNivel(M.SABORES[sabor], b.x, b.y - sal, b.h, nivel, true, M.t); M.tablero(96, 1420, 246, 84, 42); M.cur(Math.round(nivel * 100) + '%', 219, 1482, 54);
  }
  M.iniciar({
    id: 'hero', fondo: 'fondo_hero.jpg', lados: ['#46a5fa', '#5fb4fb', '#7cc6fc', '#a5dbfd'], titulo: '¡Gran ritmo!', gritoCombo: '¡Combo!', hidratacion: true, sinTexto: true, botones: ['Verde', 'Amarillo', 'Rojo', 'Morado'].map(texto => ({ texto })),
    instruccion: 'Presiona su color al caer en el agua', acomodar, empezar, paso: pasa, presiona, dibuja, yMensaje: 1548,
    marcador: () => [['Puntos', M.miles(M.puntos)], ['Racha', '×' + M.racha], ['Tiempo', M.reloj()]], resumen: () => ['Mejor racha', '×' + mejor], saborFin: () => M.SABORES[sabor],
    portada: () => { vivo(); cascadas(); [0, 1, 2, 3].forEach(i => { const q = (M.t * .32 + [0, .55, .25, .8][i]) % 1, y = 740 + q * 330; g.globalAlpha = Math.min(1, q * 6, (1 - q) * 6); M.lagrima(M.COLORES[i], enX(i, y), y, 60); g.globalAlpha = 1; }); M.botella('mora-azul', 22, 470 + Math.sin(M.t * 1.4) * 8, 620); }
  });
})();

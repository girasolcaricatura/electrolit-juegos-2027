/* Electro Hero: gotas del splash que caen al ritmo. La música la arma el jugador con sus aciertos. */
(function () {
  const M = Motor, g = M.g, VIAJE = 1.9, VENTANA = .17, PERFECTO = .075;
  const OBJETIVO = new URLSearchParams(location.search).get('abajo') || CONFIG.juegos.hero.objetivo; // ?abajo=botella para comparar
  const ACORDES = [[220, 262, 330, 440], [175, 220, 262, 349], [262, 330, 392, 523], [196, 247, 294, 392]];
  let L, notas, s, golpe, nivel, sabor, llenas, aciertos, brillo, paso8, destello, mejor;
  const J = window.__juego = { get notas() { return notas; }, get s() { return s; } };
  function acomodar() { L = M.V ? { x: 392, w: 648, y: 320, hit: 1490, fin: 1612, gw: 74, b: { x: 62, y: 620, h: 500 } } : { x: 620, w: 680, y: 150, hit: 800, fin: 905, gw: 52, b: { x: 175, y: 215, h: 540 } }; L.c = L.w / 4; }
  const cx = i => L.x + L.c * (i + .5);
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
    for (const n of notas) if (!n.v && s - n.t > VENTANA) { n.v = -1; M.racha = 0; M.hid -= .06; M.flota('Te falta hidratación', cx(n.l), L.hit - 130, M.V ? 34 : 28, '#ffd9d0', .7); }
  }
  function presiona(i) {
    brillo[i] = 1; const n = notas.find(n => !n.v && n.l === i && Math.abs(n.t - s) < VENTANA); if (!n) { M.racha = 0; M.hid -= .015; M.mal(); return; }
    const p = Math.abs(n.t - s) < PERFECTO; n.v = 1; n.en = s; aciertos++; M.racha++; mejor = Math.max(mejor, M.racha); M.hid += .03; M.puntos += (p ? 100 : 60) * (1 + Math.min(4, Math.floor(M.racha / 10)) * .25);
    const ac = ACORDES[Math.floor(Math.max(0, s) / (golpe * 4)) % 4]; M.tono(ac[i] * 2, .3, 'triangle', .17); M.tono(ac[i] * 4, .14, 'sine', .05);
    M.chispas(cx(i), L.hit, M.COLORES[i], p ? 22 : 12); M.flota(p ? '¡Perfecto!' : '¡Bien!', cx(i), L.hit - 120, M.V ? 46 : 38, '#fff', .55); nivel += 1 / 22;
    if (nivel >= 1) { nivel = 0; llenas++; sabor = (sabor + 1) % 6; destello = 1; M.puntos += 300; M.flota('¡Botella llena! +300', L.b.x + L.b.h * .29, L.b.y - 24, M.V ? 34 : 38, '#fff', 1.3); M.chispas(L.b.x + L.b.h * .29, L.b.y + L.b.h * .3, '#9fe3ff', 34); }
    if (M.racha % 10 === 0) M.combo();
  }
  function dibuja() {
    const V = M.V, { x, w, y, hit, fin, c, gw } = L, pulso = Math.pow(1 - ((Math.max(0, s) / golpe) % 1), 3);
    M.rr(x, y, w, fin - y, 34); g.save(); g.clip(); const a = g.createLinearGradient(0, y, 0, fin); a.addColorStop(0, 'rgba(6,40,104,.25)'); a.addColorStop(1, 'rgba(4,28,80,.82)'); g.fillStyle = a; g.fillRect(x, y, w, fin - y);
    for (let i = 0; i < 4; i++) { const col = M.COLORES[i], b = g.createLinearGradient(0, y, 0, hit); b.addColorStop(0, col + '00'); b.addColorStop(1, col + (brillo[i] > 0 ? Math.round(60 + brillo[i] * 110).toString(16).padStart(2, '0') : '38')); g.fillStyle = b; g.fillRect(x + i * c, y, c, hit - y); if (i) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + i * c - 1, y, 2, fin - y); } }
    for (let k = Math.ceil(s / golpe); k * golpe < s + VIAJE; k++) { const yy = hit - (k * golpe - s) / VIAJE * (hit - y); g.fillStyle = k % 4 ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.28)'; g.fillRect(x, yy, w, k % 4 ? 2 : 3); }
    for (const n of notas) {
      const d = n.t - s; if (n.v === 1 || d > VIAJE + .1 || d < -.5) continue; const yy = hit - d / VIAJE * (hit - y), xx = cx(n.l), e = g.createLinearGradient(0, yy - gw * 4.4, 0, yy - gw);
      g.globalAlpha = n.v < 0 ? .3 : 1; e.addColorStop(0, M.COLORES[n.l] + '00'); e.addColorStop(1, M.COLORES[n.l] + '99'); g.fillStyle = e; g.fillRect(xx - gw * .2, yy - gw * 4.4, gw * .4, gw * 3.4); M.gota(n.l, xx, yy + gw * .5, gw); g.globalAlpha = 1;
    }
    g.restore(); M.rr(x, y, w, fin - y, 34); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.38)'; g.stroke();
    g.fillStyle = `rgba(255,255,255,${.55 + pulso * .4})`; g.fillRect(x, hit - 2, w, 4);
    for (let i = 0; i < 4; i++) { // objetivo: la tapa real (o la botella, se cambia en config.js)
      const k = 1 + brillo[i] * .13 + pulso * .03, xx = cx(i); M.brillo(xx, hit + 20, c * (.55 + brillo[i] * .5), M.COLORES[i] + (brillo[i] > .05 ? 'cc' : '66')); const t = OBJETIVO === 'botella', tw = (t ? c * .42 : c * .7) * k, th = t ? tw * 449 / 259 : tw * 52 / 112;
      if (t) M.botella(M.SABORES[[3, 1, 2, 4][i]], xx - tw / 2, hit - th * .12, th); else g.drawImage(M.img['botella_mora-azul'], 73, 0, 112, 52, xx - tw / 2, hit - th * .25, tw, th);
      M.rr(xx - c * .38, fin - 18, c * .76, 8, 4); g.fillStyle = M.COLORES[i]; g.fill();
    }
    const b = L.b, bw = b.h * 259 / 449; M.brillo(b.x + bw / 2, b.y + b.h / 2, b.h * (.75 + destello * .4), `rgba(170,230,255,${.4 + destello * .5})`); M.botellaNivel(M.SABORES[sabor], b.x, b.y, b.h, nivel, true, M.t);
    M.txt('Tu botella', b.x + bw / 2, b.y + b.h + 48, V ? 28 : 26, 500, '#d5ecff', 'center'); M.txt(Math.round(nivel * 100) + '%', b.x + bw / 2, b.y + b.h + 112, 60, 900, '#fff', 'center');
    if (!V) { M.txt('Racha', 1600, 330, 34, 500, '#d5ecff', 'center'); M.txt('×' + M.racha, 1600, 500, 170, 900, '#fff', 'center'); M.txt('Botellas llenas', 1600, 630, 34, 500, '#d5ecff', 'center'); M.txt(llenas, 1600, 740, 100, 900, '#fff', 'center'); }
  }
  M.iniciar({
    id: 'hero', titulo: '¡Gran ritmo!', gritoCombo: '¡Combo!', hidratacion: true, sinTexto: true, botones: ['Verde', 'Amarillo', 'Rojo', 'Morado'].map(texto => ({ texto })),
    posBotones: v => M.estado === 'inicio' || M.estado === 'fin' || M.estado === 'menu' ? null : [0, 1, 2, 3].map(cx), acomodar, empezar, paso: pasa, presiona, dibuja,
    instruccion: v => { const x = 76, y = v ? 1720 : 978; ['Presiona', 'su color al', 'llegar abajo'].slice(0, 3).forEach((t, i) => M.txt(t, x, y + i * (v ? 44 : 34), v ? 34 : 26, 700)); },
    marcador: () => [['Puntos', M.miles(M.puntos)], ['Racha', '×' + M.racha], ['Tiempo', M.reloj()]], resumen: () => ['Mejor racha', '×' + mejor], saborFin: () => M.SABORES[sabor],
    arte: (x, y, h) => { M.brillo(x, y, h * .75); [0, 1, 2, 3].forEach(i => M.gota(i, x + (i - 1.5) * h * .38, y - h * .1 + Math.sin(M.t * 3 + i) * 24 + (i % 2) * 50, h * .14)); const e = h * .66; M.botellaNivel('mora-azul', x - e * .288, y - e * .28, e, .5 + .45 * Math.sin(M.t), true, M.t); }
  });
})();

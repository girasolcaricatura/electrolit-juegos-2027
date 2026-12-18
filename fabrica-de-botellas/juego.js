/* Fábrica de botellas: un solo botón. Mantener para llenar, soltar en la línea. */
(function () {
  const M = Motor, g = M.g;
  let L, b, sale, fase, tf, n, perfectas, buenas, seguidas, llenando, banda, vel;
  const J = window.__juego = { get b() { return b; }, get fase() { return fase; }, get vel() { return vel; } };
  function acomodar() { L = M.V ? { cx: 540, h: 590, piso: 1400, d: 320, dw: 330, dh: 250 } : { cx: 960, h: 480, piso: 830, d: 148, dw: 300, dh: 150 }; L.w = L.h * 259 / 449; }
  const nueva = () => ({ s: M.SABORES[n % 6], nivel: 0, meta: n < 2 ? .8 : M.azar(.58, .9), tapa: 0, r: '' });
  function empezar() { acomodar(); n = 0; b = nueva(); sale = null; fase = 'entra'; tf = 0; perfectas = buenas = seguidas = 0; llenando = false; banda = 0; vel = .62; }
  const yNivel = k => L.piso - L.h * (1 - M.TAPA) * k;
  function evalua() {
    llenando = false; const d = b.nivel - b.meta, a = Math.abs(d); fase = 'listo'; tf = 0; const y = L.piso - L.h * .5;
    if (b.nivel >= 1) { b.r = 'mal'; seguidas = 0; M.flota('¡Se derramó!', L.cx, y, 76, '#ffd9d0', .9); M.mal(); M.sacude(12); M.chispas(L.cx, L.piso - L.h * .9, M.LIQUIDO[b.s], 46, 850); }
    else if (a < .04) { b.r = 'ok'; perfectas++; seguidas++; M.puntos += 300 + Math.min(200, seguidas * 25); M.flota('¡Perfecto!', L.cx, y, 88, '#fff', .8); M.bien(); M.chispas(L.cx, yNivel(b.meta), '#fff', 30); if (seguidas % 3 === 0) M.combo(); }
    else if (a < .1) { b.r = 'ok'; buenas++; seguidas = 0; M.puntos += 150; M.flota('¡Bien!', L.cx, y, 76, '#fff', .7); M.tono(660, .15, 'triangle', .12); }
    else { b.r = 'mal'; seguidas = 0; M.puntos += 30; M.flota(d < 0 ? 'Le faltó' : 'Te pasaste', L.cx, y, 72, '#ffd9d0', .8); M.mal(); }
  }
  function paso(dt) {
    tf += dt; if (sale) { sale.t += dt; if (sale.t > .7) sale = null; }
    if (fase === 'entra') { banda += dt / .42; if (tf >= .42) { fase = 'llena'; tf = 0; llenando = M.presionado[0]; } }
    else if (fase === 'llena') { if (llenando) { b.nivel += vel * dt; if (Math.random() < .5) M.ruido(.05, .018, 900, 'bandpass'); if (b.nivel >= 1) evalua(); } }
    else { b.tapa = Math.min(1, b.tapa + dt * 5); if (tf > .5) { sale = { b, t: 0 }; n++; vel = Math.min(1.15, .62 + n * .022); b = nueva(); fase = 'entra'; tf = 0; } }
  }
  function tapa(bt, x, y) { if (bt.r !== 'ok') return; const k = M.salir(bt.tapa), im = M.img['botella_' + bt.s], h = L.h * M.TAPA; g.globalAlpha = k; g.drawImage(im, 0, 0, 259, 52, x, y - (1 - k) * 130, L.w, h); g.globalAlpha = 1; }
  function una(bt, cx) { const x = cx - L.w / 2, y = L.piso - L.h; g.fillStyle = 'rgba(3,25,70,.4)'; g.beginPath(); g.ellipse(cx, L.piso - 2, L.w * .55, 16, 0, 0, 7); g.fill(); M.botellaNivel(bt.s, x, y, L.h, bt.nivel, false, llenando && bt === b ? M.t * 3 : 0); tapa(bt, x, y); if (bt.r === 'ok') { const k = M.rebote(bt.tapa), r = 40 * k, yy = L.piso + 2 - L.h - 58; g.beginPath(); g.arc(cx, yy, r, 0, 7); g.fillStyle = '#7ab929'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx - 17, yy + 1); g.lineTo(cx - 4, yy + 14); g.lineTo(cx + 18, yy - 13); g.stroke(); } }
  function dibuja() {
    const { W, V } = M, { cx, piso } = L, sep = V ? 520 : 560, e = fase === 'entra' ? M.salir(tf / .42) : 1, corre = (1 - e) * sep;
    M.brillo(cx, piso - L.h * .5, L.h * .95, 'rgba(170,230,255,.55)');
    // banda de acero
    const by = piso - 6; let a = g.createLinearGradient(0, by, 0, by + 84); a.addColorStop(0, '#f4f9ff'); a.addColorStop(.18, '#a9c3dd'); a.addColorStop(.6, '#5c7fa6'); a.addColorStop(1, '#27486f'); g.fillStyle = a; g.fillRect(0, by, W, 84); const off = (-(n + e) * sep) % 70;
    for (let x = off - 70; x < W + 70; x += 70) { a = g.createLinearGradient(x, 0, x + 48, 0); a.addColorStop(0, '#2d4d74'); a.addColorStop(.35, '#dcebfa'); a.addColorStop(1, '#2d4d74'); g.fillStyle = a; M.rr(x, by + 30, 48, 40, 10); g.fill(); } g.fillStyle = 'rgba(2,20,56,.35)'; g.fillRect(0, by + 84, W, 18);
    // botellas que esperan y que salen
    for (let k = 1; k < 4; k++) { g.globalAlpha = .6; una({ s: M.SABORES[(n + k) % 6], nivel: 0, r: '' }, cx + corre + sep * k); g.globalAlpha = 1; } if (sale) una(sale.b, cx - sep + corre - Math.max(0, sale.t - .42) * 0);
    // chorro
    const yb = L.d + L.dh + 46, yl = yNivel(b.nivel);
    if (llenando) { const c = M.LIQUIDO[b.s], z = 13 + Math.sin(M.t * 40) * 1.5; a = g.createLinearGradient(cx - z, 0, cx + z, 0); a.addColorStop(0, c); a.addColorStop(.4, '#fff'); a.addColorStop(.65, c); a.addColorStop(1, c); g.fillStyle = a; g.fillRect(cx - z, yb - 6, z * 2, Math.max(0, yl - yb + 6)); }
    una(b, cx + corre);
    if (fase !== 'entra') { // línea meta
      const y = yNivel(b.meta), al = L.h * (1 - M.TAPA) * .04, x1 = cx - L.w / 2 - 78, x2 = cx + L.w / 2 + 78; g.fillStyle = 'rgba(122,185,41,.42)'; g.fillRect(x1, y - al, x2 - x1, al * 2); g.fillStyle = '#fff'; for (let x = x1; x < x2; x += 34) g.fillRect(x, y - 3, 22, 6); M.txt('Línea', x2 + 16, y + 11, 32, 900);
    }
    // despachador cromado con logo real
    const dx = cx - L.dw / 2; a = g.createLinearGradient(dx, 0, dx + L.dw, 0); a.addColorStop(0, '#9fb8d2'); a.addColorStop(.16, '#fff'); a.addColorStop(.75, '#f3f8fd'); a.addColorStop(1, '#8faac8'); g.fillStyle = a; M.rr(dx, L.d, L.dw, L.dh, 44); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    a = g.createLinearGradient(cx - 34, 0, cx + 34, 0); a.addColorStop(0, '#7f9cbd'); a.addColorStop(.4, '#fff'); a.addColorStop(1, '#6d8bad'); g.fillStyle = a; g.fillRect(cx - 34, L.d + L.dh, 68, 28); M.rr(cx - 22, L.d + L.dh + 24, 44, 24, 7); g.fill();
    const lw = L.dw * (V ? .78 : .62), lh = lw * 229 / 600; g.drawImage(M.img.logo_limpio, cx - lw / 2, L.d + (V ? 40 : 18), lw, lh); M.txt('Grado farmacéutico', cx, L.d + L.dh - (V ? 46 : 22), V ? 26 : 22, 700, '#0b4aa2', 'center');
    if (n < 2 && fase === 'llena' && !llenando) M.txt('Mantén el botón verde', cx, V ? 1560 : 896, V ? 48 : 34, 900, '#fff', 'center'); else if (V) { M.txt('Seguidas perfectas', cx - 40, 1566, 34, 700, '#d5ecff', 'right'); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx + 30 + i * 70, 1554, 24, 0, 7); g.fillStyle = i < seguidas % 3 || (seguidas && seguidas % 3 === 0 && fase === 'listo') ? '#7ab929' : 'rgba(4,30,84,.6)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke(); } }
  }
  M.iniciar({
    id: 'fabrica', titulo: '¡Turno terminado!', gritoCombo: '¡3 perfectas!', tamTitulo: 84, tamTituloH: 76, botones: [{ texto: 'Llenar' }], posBotones: v => null, acomodar, empezar, paso, dibuja,
    presiona: () => { if (fase === 'llena') { llenando = true; M.tono(300, .08, 'sine', .08); } }, suelta: () => { if (fase === 'llena' && llenando) evalua(); },
    marcador: () => [['Puntos', M.miles(M.puntos)], ['Perfectas', perfectas], ['Tiempo', M.reloj()]], resumen: () => ['Botellas llenas', perfectas + buenas], saborFin: () => 'naranja-mandarina',
    arte: (x, y, h) => { M.brillo(x, y, h * .75); const e = h * .8, k = (M.t * .4) % 1.3; M.botellaNivel('jamaica', x - h * .62, y - h * .18, e * .7, 1); M.botellaNivel('coco', x + h * .22, y - h * .18, e * .7, 1); M.botellaNivel('naranja-mandarina', x - e * .288, y - e * .5, e, Math.min(.82, k), false, M.t); }
  });
})();

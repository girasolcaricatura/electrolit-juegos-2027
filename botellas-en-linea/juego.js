/* Botellas en línea: grupos de botellas reales que se acomodan dentro de una botella gigante. */
(function () {
  const M = Motor, g = M.g, COL = 8, FIL = 10;
  const GRUPOS = [[[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [3, 0]]];
  let L, red, p, sig, cae, apoyo, lineas, rep, limpia, bolsa, ns, mejor, rapida = false;
  const J = window.__juego = { get red() { return red; }, get p() { return p; }, cabe: (c, x, y) => cabe(c, x, y), gira: c => gira(c), COL, FIL, get limpia() { return limpia; } };
  function acomodar() { L = M.V ? { cw: 78, ch: 112, x: 228, y: 480, cuello: 322 } : { cw: 46, ch: 64, x: 776, y: 258, cuello: 148 }; L.w = L.cw * COL; L.h = L.ch * FIL; }
  const gira = c => { const m = c.map(([x, y]) => [-y, x]), a = Math.min(...m.map(q => q[0])), b = Math.min(...m.map(q => q[1])); return m.map(([x, y]) => [x - a, y - b]); };
  const cabe = (c, x, y) => c.every(([a, b]) => x + a >= 0 && x + a < COL && y + b < FIL && (y + b < 0 || !red[y + b][x + a]));
  function otra() { if (!bolsa.length) bolsa = [0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7].sort(() => Math.random() - .5); return { c: GRUPOS[bolsa.pop()], s: M.SABORES[ns++ % 6] }; }
  function nuevo() { p = sig; sig = otra(); const w = Math.max(...p.c.map(q => q[0])) + 1; p.x = Math.floor((COL - w) / 2); p.y = 0; p.vx = p.x; p.vy = -1; cae = 0; apoyo = 0; rapida = false;
    if (!cabe(p.c, p.x, p.y)) { // se llenó: se vacía media botella y la partida sigue, todos juegan sus 60 segundos
      M.mal(); M.sacude(14); M.flota('¡Se llenó! Sigue jugando', L.x + L.w / 2, L.y + L.h * .4, M.V ? 58 : 44, '#ffd9d0', 1.3);
      red = red.slice(0, FIL - 6); while (red.length < FIL) red.unshift(Array(COL).fill(null)); for (let i = 0; i < 3; i++) red[i].fill(null); M.puntos = Math.max(0, M.puntos - 100);
    } }
  function empezar() {
    acomodar(); ns = 0; bolsa = []; red = Array.from({ length: FIL }, () => Array(COL).fill(null)); lineas = 0; mejor = 0; limpia = null; rep = [0, 0];
    const h = M.elige([1, 2, 4, 5]); for (let r = FIL - 3; r < FIL; r++) for (let c = 0; c < COL; c++) if (c !== h && c !== h + 1 && !(r === FIL - 3 && (c === (h + 4) % COL))) red[r][c] = M.SABORES[(c * 5 + r * 2) % 6]; // arranca casi armada: la primera línea llega pronto
    sig = otra(); nuevo();
  }
  function mueve(d) { if (p && !limpia && cabe(p.c, p.x + d, p.y)) { p.x += d; apoyo = Math.min(apoyo, .15); M.tono(420, .04, 'square', .025); } }
  function presiona(i) {
    if (i === 3) rapida = true; if (limpia || !p) return; if (i === 0) { mueve(-1); rep[0] = -.2; } if (i === 1) { mueve(1); rep[1] = -.2; }
    if (i === 2) { const c = gira(p.c); for (const d of [0, -1, 1, -2, 2]) if (cabe(c, p.x + d, p.y)) { p.c = c; p.x += d; M.tono(620, .06, 'triangle', .06); break; } }
  }
  function fija() {
    for (const [a, b] of p.c) if (p.y + b >= 0) red[p.y + b][p.x + a] = p.s; M.puntos += 10; M.tono(160, .1, 'sine', .2, 80); const f = []; red.forEach((r, i) => { if (r.every(Boolean)) f.push(i); });
    if (f.length) { limpia = { f, t: 0 }; p = null; lineas += f.length; mejor = Math.max(mejor, f.length); const v = [0, 500, 1200, 2000, 3000][f.length]; M.puntos += v; M.flota((f.length > 1 ? f.length + ' líneas' : '¡Línea!') + ' +' + M.miles(v), L.x + L.w / 2, L.y + f[0] * L.ch - 20, M.V ? 72 : 54, '#fff', 1); f.forEach(r => { for (let c = 0; c < COL; c++) M.chispas(L.x + (c + .5) * L.cw, L.y + (r + .5) * L.ch, M.LIQUIDO[red[r][c]], 4, 480); }); M.bien(); } else nuevo();
  }
  function paso(dt) {
    if (limpia) { limpia.t += dt; if (limpia.t > .38) { const f = limpia.f; red = red.filter((_, i) => !f.includes(i)); while (red.length < FIL) red.unshift(Array(COL).fill(null)); limpia = null; nuevo(); if (M.estado === 'juego') M.combo(); } return; }
    [0, 1].forEach(i => { if (M.presionado[i]) { rep[i] += dt; while (rep[i] > .07) { rep[i] -= .07; mueve(i ? 1 : -1); } } });
    const a = 1 - M.tiempo / CONFIG.duracion, v = M.presionado[3] && rapida ? .035 : M.mezcla(.62, .34, a); cae += dt;
    while (cae >= v && p && !limpia) { cae -= v; if (cabe(p.c, p.x, p.y + 1)) { p.y++; apoyo = 0; } else { cae = 0; break; } }
    if (p && !cabe(p.c, p.x, p.y + 1)) { apoyo += dt; if (apoyo > (M.presionado[3] && rapida ? .1 : .34)) { fija(); return; } }
    if (p) { const k = 1 - Math.pow(.0000001, dt); p.vx += (p.x - p.vx) * k; p.vy += (p.y - p.vy) * k; }
  }
  const celda = (s, x, y, cw = L.cw, ch = L.ch) => { const h = ch * .95, w = h * 259 / 449; M.botella(s, x + (cw - w) / 2, y + (ch - h) / 2, h); };
  function silueta() { // contorno de la botella gigante
    const { x, y, w, h, cuello } = L, m = 18, n = w * .26, c = x + w / 2, t = (y - cuello), r = M.V ? 60 : 36; g.beginPath(); g.moveTo(c - n, cuello + t * .3); g.lineTo(c - n, cuello + t * .48); g.bezierCurveTo(c - n, y - t * .12, x - m, y - t * .3, x - m, y + r * .6); g.lineTo(x - m, y + h + m - r); g.quadraticCurveTo(x - m, y + h + m, x - m + r, y + h + m); g.lineTo(x + w + m - r, y + h + m); g.quadraticCurveTo(x + w + m, y + h + m, x + w + m, y + h + m - r); g.lineTo(x + w + m, y + r * .6); g.bezierCurveTo(x + w + m, y - t * .3, c + n, y - t * .12, c + n, cuello + t * .48); g.lineTo(c + n, cuello + t * .3); g.closePath();
  }
  function dibuja() {
    const { x, y, w, h, cw, ch, cuello } = L, V = M.V;
    if (!V) [['naranja-mandarina', 250], ['mora-azul', 1400]].forEach(([s, bx]) => { M.brillo(bx + 150, 560, 420, 'rgba(170,230,255,.4)'); M.botella(s, bx, 320, 520); });
    silueta(); const a = g.createLinearGradient(x, 0, x + w, 0); a.addColorStop(0, 'rgba(255,255,255,.2)'); a.addColorStop(.12, 'rgba(5,38,102,.5)'); a.addColorStop(.88, 'rgba(5,38,102,.5)'); a.addColorStop(1, 'rgba(255,255,255,.16)'); g.fillStyle = a; g.fill(); g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineJoin = 'round'; g.stroke();
    const n = w * .29, th = (y - cuello) * .3; g.drawImage(M.img['botella_mora-azul'], 73, 0, 112, 52, x + w / 2 - n, cuello - th * .25, n * 2, th * 1.25);
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2; for (let c = 1; c < COL; c++) { g.beginPath(); g.moveTo(x + c * cw, y); g.lineTo(x + c * cw, y + h); g.stroke(); } for (let r = 1; r < FIL; r++) { g.beginPath(); g.moveTo(x, y + r * ch); g.lineTo(x + w, y + r * ch); g.stroke(); }
    if (p && M.estado !== 'fin') { let f = p.y; while (cabe(p.c, p.x, f + 1)) f++; for (const [q, b] of p.c) { if (f + b < 0) continue; M.rr(x + (p.x + q) * cw + 5, y + (f + b) * ch + 5, cw - 10, ch - 10, 14); g.fillStyle = 'rgba(255,255,255,.14)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(); } }
    for (let r = 0; r < FIL; r++) for (let c = 0; c < COL; c++) if (red[r][c]) celda(red[r][c], x + c * cw, y + r * ch);
    if (limpia) for (const r of limpia.f) { const k = limpia.t / .38; g.globalAlpha = 1 - k * .4; g.fillStyle = '#fff'; const q = h * .0 + ch * (1 - k); g.fillRect(x - 10, y + r * ch + (ch - q) / 2, w + 20, q); g.globalAlpha = 1; }
    if (p) { const px = x + p.vx * cw, py = y + p.vy * ch; g.save(); g.beginPath(); g.rect(x - 20, cuello + 20, w + 40, h + y); g.clip(); const gx = Math.max(...p.c.map(q => q[0])) + 1, gy = Math.max(...p.c.map(q => q[1])) + 1; M.brillo(px + gx * cw / 2, py + gy * ch / 2, Math.max(gx * cw, gy * ch) * .8, 'rgba(200,240,255,.5)'); for (const [q, b] of p.c) celda(p.s, px + q * cw, py + b * ch); g.restore(); }
    const sx = V ? 40 : 1150, sy = V ? 322 : 250, e = V ? .42 : .72; if (V || true) { const bw = V ? 190 : 190, bh = V ? 150 : 170; if (!V) { } M.vidrio(sx, sy, bw, bh); M.txt('Sigue', sx + bw / 2, sy + 36, 24, 700, '#d5ecff', 'center'); const k = sig.c, a1 = Math.max(...k.map(q => q[0])) + 1, b1 = Math.max(...k.map(q => q[1])) + 1; for (const [q, b] of k) celda(sig.s, sx + bw / 2 + (q - a1 / 2) * cw * e, sy + (bh + 34) / 2 + (b - b1 / 2) * ch * e, cw * e, ch * e); }
  }
  M.iniciar({
    id: 'lineas', titulo: '¡Bien acomodado!', gritoCombo: '¡Línea!', tamTitulo: 88, tamTituloH: 82, botones: [{ texto: 'Izquierda', icono: 'izq' }, { texto: 'Derecha', icono: 'der' }, { texto: 'Girar', icono: 'girar' }, { texto: 'Bajar', icono: 'abajo' }], acomodar, empezar, paso, presiona, dibuja,
    marcador: () => [['Puntos', M.miles(M.puntos)], ['Líneas', lineas], ['Tiempo', M.reloj()]], resumen: () => ['Líneas', lineas], saborFin: () => 'jamaica',
    arte: (x, y, h) => { M.brillo(x, y, h * .75); const e = h * .36, w = e * 259 / 449 * 1.1; [[-1, 1, 5], [0, 1, 0], [1, 1, 3], [2, 1, 1], [-2, 1, 2]].forEach(([a, b, s]) => M.botella(M.SABORES[s], x + (a - .5) * w, y - h * .12 + b * e * .9, e)); const k = Math.sin(M.t * 2) * 14;[[-1, 0], [0, 0], [1, 0]].forEach(([a]) => M.botella('naranja-mandarina', x + (a - .5) * w, y - h * .46 + k, e)); }
  });
})();

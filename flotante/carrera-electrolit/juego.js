/* Carrera Electrolit: tres carriles, esferas con electrolitos y vallas. El corredor es un personaje propio con tapa de sombrero. */
(function () {
  const M = Motor, g = M.g, LEJOS = 60, PROF = 8;
  let L, d, carril, pos, salto, cosas, sigue, gotas, seguidas, km, golpe, vel, META, adorno, fasePie, vallas;
  const J = window.__juego = { get cosas() { return cosas; }, get d() { return d; }, get carril() { return carril; }, get salto() { return salto; }, get vel() { return vel; } };
  function acomodar() { L = M.V ? { cx: 540, yh: 584, y: 1500, lw: 262, cor: 520, tam: 1 } : { cx: 960, yh: 418, y: 884, lw: 300, cor: 350, tam: .74 }; }
  const esc = z => 1 / (1 + z / PROF), px = (c, s) => L.cx + c * L.lw * s, py = s => L.yh + (L.y - L.yh) * s;
  function empezar() { acomodar(); d = 0; carril = 0; pos = 0; salto = -1; cosas = []; adorno = []; sigue = 16; gotas = seguidas = km = vallas = 0; golpe = 0; vel = 13; fasePie = 0; META = CONFIG.duracion * 15.6; while (sigue < 70) genera(); for (let z = 0; z < 60; z += 6) adornos(z); }
  function genera() {
    const a = sigue / META, c = M.elige([-1, 0, 1]); if (sigue > META - 12) { sigue += 99; return; }
    const k = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < k; i++) cosas.push({ t: 'gota', c, z: sigue + i * 2.5, i: (gotas + i + Math.floor(Math.random() * 4)) % 4 }); sigue += k * 2.5 + M.mezcla(5.5, 4, a);
    if (Math.random() < .45 + a * .4) { const n = Math.random(), u = n < .5 ? [c] : n < .85 ? [c, c === 1 ? 0 : c + 1] : [-1, 0, 1]; u.forEach(q => cosas.push({ t: 'valla', c: q, z: sigue })); sigue += M.mezcla(8, 6, a); }
  }
  const ORILLA = ['planta', 'gabinete', 'microscopio', 'portal', 'tanque', 'lampara', 'planta', 'gabinete'], TAM = { planta: 1.2, gabinete: 1.25, microscopio: 1.1, portal: 2, tanque: 1.2, lampara: .72 };
  let turno = 0; // las piezas se alternan para que nunca se repitan juntas
  function adornos(z) { [-1, 1].forEach(l => { const n = ORILLA[(turno++ * 3 + (l > 0 ? 2 : 0)) % 8]; adorno.push({ z: z + (l > 0 ? 3 : 0), l, n, w: TAM[n] }); if (turno % 3 === 0) adorno.push({ z: z + 1.5, l, n: 'petri', w: .85, x: M.azar(2.6, 3.6) }); }); }
  function presiona(i) { if (i === 0 && carril > -1) { carril--; M.ruido(.07, .05, 1500, 'bandpass'); } if (i === 1 && carril < 1) { carril++; M.ruido(.07, .05, 1500, 'bandpass'); } if (i === 2 && salto < 0) { salto = 0; M.tono(300, .22, 'triangle', .12, 640); } }
  const altura = () => salto < 0 ? 0 : Math.sin(Math.PI * salto);
  function paso(dt) {
    M.hid -= dt * .05; golpe = Math.max(0, golpe - dt); const a = d / META, obj = M.mezcla(14, 19.5, a) * (.5 + .5 * Math.min(1, M.hid * 1.6)) * (golpe > 0 ? .5 : 1); vel += (obj - vel) * Math.min(1, dt * 4); const antes = d; d += vel * dt; pos += (carril - pos) * (1 - Math.pow(.00001, dt)); if (salto >= 0) { salto += dt / .62; if (salto >= 1) salto = -1; }
    const f0 = fasePie; fasePie += dt * vel * .55; if (salto < 0 && Math.floor(f0 / Math.PI) !== Math.floor(fasePie / Math.PI)) M.tono(95, .05, 'sine', .12, 55); const km0 = km; km = Math.min(21, d / META * 21);[5, 10, 15].forEach(k => { if (km0 < k && km >= k) { M.flota('¡' + k + ' km!', M.W / 2, L.yh + 190, 80, '#fff', 1.1); M.puntos += 200; M.bien(); } });
    while (sigue < d + 70) genera(); if (Math.floor(antes / 6) !== Math.floor(d / 6)) adornos(Math.floor(d / 6) * 6 + 60);
    for (const c of cosas) { const z = c.z - d; if (c.v || z > .7 || z < -.9) continue; if (Math.abs(pos - c.c) > .52) continue;
      if (c.t === 'gota') { c.v = 1; gotas++; seguidas++; M.hid += .055; M.puntos += 50 + Math.min(50, seguidas * 2); M.tono(520 + (seguidas % 10) * 60, .14, 'triangle', .13); M.chispas(px(pos, 1), L.y - L.cor * .6, M.COLORES[c.i], 10, 480); M.flota('+' + CONFIG.electrolitos[c.i].nombre, px(pos, 1) + L.lw * .62, L.y - L.cor * .85, M.V ? 40 : 34, '#fff', .45); if (seguidas % 10 === 0) M.combo(); if (M.estado !== 'juego') return; }
      else if (altura() < .34) { if (z < .25) { c.v = 2; seguidas = 0; golpe = .7; M.hid -= .16; M.sacude(16); M.mal(); M.flota('Te falta hidratación', M.W / 2, L.y - L.cor * 1.2, M.V ? 52 : 42, '#ffd9d0', .9); } } else if (z < 0) { c.v = 1; c.ok = 1; vallas++; M.puntos += 75; } }
    cosas = cosas.filter(c => c.z > d - 3); adorno = adorno.filter(c => c.z > d - 4); if (d >= META) { M.puntos += 1000; km = 21; M.terminar('¡Llegaste a la meta!'); }
  }
  /* ---------- dibujo ---------- */
  const cuadro = (z0, z1, x0, x1, col, dy0 = 0, dy1 = 0) => { z0 = Math.max(z0, -PROF * .5); if (z1 <= z0) return; const a = esc(z0), b = esc(z1); g.fillStyle = col; g.beginPath(); g.moveTo(px(x0, a), py(a) + dy0 * a); g.lineTo(px(x1, a), py(a) + dy1 * a); g.lineTo(px(x1, b), py(b) + dy1 * b); g.lineTo(px(x0, b), py(b) + dy0 * b); g.closePath(); g.fill(); };
  const TONOS = ['#a5cbf3', '#9cc4ef', '#aed2f6', '#a2c8f1', '#94bdec'], azarFijo = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  function pista() {
    const LOZA = 2.4, i0 = Math.floor((d - PROF * .5) / LOZA), i1 = Math.ceil((d + LEJOS) / LOZA);
    for (let i = i1; i >= i0; i--) { // de lejos a cerca
      const z0 = i * LOZA - d, z1 = Math.min(z0 + LOZA + .02, LEJOS), par = i % 2 ? 1 : 0;
      [-1, 1].forEach(l => { cuadro(z0, z1, l * 1.72, l * 1.72, i % 2 ? '#8ea3cf' : '#8299c8'); const a = esc(Math.max(z0, -PROF * .5)), b = esc(z1); g.beginPath(); g.moveTo(px(l * 1.72, a), py(a)); g.lineTo(px(l * 1.72, a), py(a) + 74 * a); g.lineTo(px(l * 1.72, b), py(b) + 74 * b); g.lineTo(px(l * 1.72, b), py(b)); g.closePath(); g.fillStyle = par ? '#7f95c6' : '#8da2d0'; g.fill(); });
      cuadro(z0, z1, -1.56, 1.56, '#8db7e8'); for (let c = 0; c < 6; c++) { const x = -1.5 + c * .5, q = azarFijo(i, c); cuadro(z0 + .05, z1 - .02, x + .012, x + .488, TONOS[Math.floor(q * 5)]); if (q > .8) cuadro(z0 + .05, z0 + LOZA * .55, x + .012, x + .488, TONOS[Math.floor(q * 37) % 5]); }
      [-1, 1].forEach(l => { cuadro(z0, z1, l * 1.5, l * 1.72, par ? '#f7f9fc' : '#e9eff7'); cuadro(z0, z0 + .09, l * 1.5, l * 1.72, '#c3cfe0'); cuadro(z0, z1, l * 1.585, l * 1.635, par ? '#5fe6ff' : '#8af0ff'); });
      [-.5, .5].forEach(c => cuadro(z0, z1, c - .035, c + .035, '#fbf6ea'));
    }
  }
  function mar() { for (let k = 0; k < 22; k++) { const z = ((k * 5.3 - d * 1) % 58 + 58) % 58 - 2.5, s = esc(z), l = k % 2 ? 1 : -1, x = px(l * (2 + (k * 7 % 10) * .55), s), y = py(s) + 74 * s, w = 150 * s; g.fillStyle = 'rgba(190,232,255,.38)'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * .1, y - 11 * s); g.lineTo(x + w, y - 2 * s); g.lineTo(x + w * .2, y + 10 * s); g.closePath(); g.fill(); } }
  function pieza(a, z) { const s = esc(z), im = M.img[a.n], w = L.lw * s * a.w * L.tam, h = w * im.height / im.width, x = px(a.l * (a.x || 1.8 + a.w * L.tam / 2), s), y = py(s) + 74 * s; if (a.n !== 'petri') { g.fillStyle = 'rgba(8,60,140,.35)'; g.beginPath(); g.moveTo(x - w * .5, y - w * .02); g.lineTo(x + w * .5, y - w * .1); g.lineTo(x + w * .66, y + w * .1); g.lineTo(x - w * .2, y + w * .12); g.closePath(); g.fill(); } g.save(); g.translate(x, y); if (a.l > 0) g.scale(-1, 1); g.drawImage(im, -w / 2, -h, w, h); g.restore(); }
  function valla(c, z) { const s = esc(z), w = L.lw * s * .9, h = w * 175 / 345, x = px(c.c, s), y = py(s); g.fillStyle = 'rgba(52,110,190,.45)'; g.beginPath(); g.moveTo(x - w * .5, y); g.lineTo(x + w * .5, y); g.lineTo(x + w * .62, y + w * .1); g.lineTo(x - w * .36, y + w * .1); g.closePath(); g.fill(); g.save(); g.translate(x, y); if (c.v === 2) g.rotate(.5); g.drawImage(M.img.valla, -w / 2, -h, w, h); g.restore(); }
  function gotaEn(c) { const z = c.z - d, s = esc(z), x = px(c.c, s), y = py(s), w = L.lw * s * .36; g.fillStyle = 'rgba(52,110,190,.45)'; g.beginPath(); g.ellipse(x, y, w * .55, w * .15, 0, 0, 7); g.fill(); M.esfera(c.i, x, y - w * (.9 + .14 * Math.sin(M.t * 5 + c.z)), w * .68); }
  function meta(k, z) { const s = esc(z), u = L.lw * s, x = px(0, s), y = py(s), w = u * 3.7, h = u * 2.5, b = u * .62, gr = u * .3; [-1, 1].forEach(l => { const xx = x + l * w / 2 - gr / 2; g.fillStyle = '#eef3f9'; g.fillRect(xx, y - h, gr, h + 60 * s); g.fillStyle = '#b9c4dd'; g.fillRect(l < 0 ? xx + gr * .72 : xx, y - h, gr * .28, h + 60 * s); }); g.fillStyle = '#b9c4dd'; g.fillRect(x - w / 2 - gr * .7, y - h, w + gr * 1.4, u * .08); g.fillStyle = '#fbfdff'; g.fillRect(x - w / 2 - gr * .7, y - h - b, w + gr * 1.4, b); g.fillStyle = '#4fdcff'; g.fillRect(x - w / 2 - gr * .7, y - h - b - u * .1, w + gr * 1.4, u * .1); if (b > 12) { const lw = b * 1.9; g.drawImage(M.img.logo_limpio, x - w * .42, y - h - b * .87, lw, lw * 229 / 600); M.cur(k, x + w * .25, y - h - b * .28, b * .62, M.MARINO); } }
  function corredor(x, y, h, f, aire, inclina) { // poses dibujadas; f avanza el paso
    const paso = Math.floor(f / (Math.PI / 2)) % 4, n = aire ? 'salta' : ['corre1', 'corre2', 'corre4', 'corre2'][paso], im = M.img[n], e = h / 430, q = f / (Math.PI / 2) % 1, bote = aire ? 0 : Math.sin(q * Math.PI) * (paso % 2 ? 4 : 15); g.save(); if (golpe > 0 && Math.sin(M.t * 50) > 0) g.globalAlpha = .4; g.translate(x, y - bote * e); g.rotate(inclina); if (n === 'corre2' && paso === 3) g.scale(-1, 1); g.drawImage(im, -160 * e, -446 * e, 320 * e, 450 * e); g.restore();
  }
  function sombra(x, y, e) { g.fillStyle = 'rgba(38,92,176,.5)'; g.beginPath(); g.moveTo(x - 62 * e, y - 6); g.lineTo(x + 50 * e, y - 22 * e); g.lineTo(x + 150 * e, y - 12 * e); g.lineTo(x + 130 * e, y + 8); g.lineTo(x - 20 * e, y + 18 * e); g.closePath(); g.fill(); }
  function yo() { const h = altura(), x = px(pos, 1); sombra(x, L.y, 1 - h * .35); corredor(x, L.y - h * L.cor * .5, L.cor, fasePie, h > .02, (carril - pos) * .16); }
  function mundo(conYo) {
    mar(); pista(); const todo = [...adorno.map(o => ({ z: o.z - d, f: () => pieza(o, o.z - d) })), ...cosas.filter(c => !(c.t === 'gota' && c.v)).map(c => ({ z: c.z - d, f: () => c.t === 'valla' ? valla(c, c.z - d) : gotaEn(c) })), ...[[5, '5 km'], [10, '10 km'], [15, '15 km'], [21, 'Meta']].filter(([k]) => M.estado !== 'combo' || META * k / 21 - d > 22).map(([k, n]) => ({ z: META * k / 21 - d, f: () => meta(n, META * k / 21 - d) }))];
    if (conYo) todo.push({ z: 0, f: yo }); todo.filter(o => o.z < LEJOS && o.z > -3).sort((p, q) => q.z - p.z).forEach(o => { g.globalAlpha = M.lim((LEJOS - o.z) / 10, 0, 1); o.f(); g.globalAlpha = 1; });
  }
  function dibuja() { mundo(true); const { x, w, extra: y } = M.hud, a = w - 320; M.tablero(x, y, w, 46, 23); M.txt('Tu ruta', x + 24, y + 32, 24, 700); M.rr(x + 140, y + 13, a, 20, 10); g.fillStyle = '#072a66'; g.fill(); M.rr(x + 140, y + 13, Math.max(20, a * km / 21), 20, 10); g.fillStyle = '#fff'; g.fill(); M.cur(km.toFixed(1) + ' km', x + w - 22, y + 33, 26, '#fff', 'right'); }
  M.iniciar({
    id: 'carrera', fondo: 'fondo_carrera', lados: ['#3f9dfa', '#5fb6fc', '#2a9aea', '#118ae0', '#0580d8'], piezas: ['planta', 'gabinete', 'tanque', 'portal', 'microscopio', 'lampara', 'valla', 'petri', 'corre1', 'corre2', 'corre4', 'salta'], titulo: '¡Buena carrera!', gritoCombo: '¡10 electrolitos!', hidratacion: true, botones: [{ texto: 'Izquierda', icono: 'izq' }, { texto: 'Derecha', icono: 'der' }, { texto: 'Saltar', icono: 'arriba' }], acomodar, empezar, paso, presiona, dibuja, yMensaje: 1560,
    marcador: () => [['Puntos', M.miles(M.puntos)], ['Electrolitos', '×' + gotas], ['Tiempo', M.reloj()]], resumen: () => ['Kilómetros', km.toFixed(1)], saborFin: () => 'mora-azul',
    portada: () => { golpe = 0; mundo(false); const y = M.V ? 1062 : 850; sombra(L.cx, y, .8); corredor(L.cx, y, M.V ? 420 : 380, M.t * 9, false, 0); }
  });
})();

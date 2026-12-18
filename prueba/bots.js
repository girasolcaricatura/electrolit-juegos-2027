// Se inyecta en la página: controla el tiempo a mano y juega cada partida con las mismas teclas que una persona.
(() => {
  let cb; window.requestAnimationFrame = f => { cb = f; return 1; }; let ms = 1000; const T = ['1', '2', '3', '4'], ab = {};
  const baja = i => { if (!ab[i]) { ab[i] = 1; dispatchEvent(new KeyboardEvent('keydown', { key: T[i] })); } }, sube = i => { if (ab[i]) { ab[i] = 0; dispatchEvent(new KeyboardEvent('keyup', { key: T[i] })); } }, toca = i => { baja(i); sube(i); };
  let plan = null, ult = 0;
  const bots = {
    hero: J => { for (const n of J.notas) if (!n.v && n.t - J.s < .02 && n.t - J.s > -.05 && !(n.f = n.f ?? Math.random() < .06)) toca(n.l); },
    fabrica: J => { if (J.fase !== 'llena') { sube(0); return; } if (!J.b.o) J.b.o = J.b.meta + (Math.random() < .2 ? .07 : (Math.random() - .5) * .05); if (J.b.nivel < J.b.o) baja(0); else sube(0); },
    carrera: J => { const c = J.cosas.filter(o => !o.v && o.z > J.d + .3).sort((a, b) => a.z - b.z), n = c[0]; if (!n) return; if (n.t === 'valla') { if (J.salto < 0 && c.some(o => o.t === 'valla' && o.c === J.carril && o.z - J.d < J.vel * .18)) toca(2); } else if (n.c !== J.carril && ms - ult > 130) { ult = ms; toca(n.c < J.carril ? 0 : 1); } },
    lineas: J => {
      const p = J.p; if (!p || J.limpia) { sube(3); return; }
      if (plan?.p !== p) { let m = null, c = p.c; for (let r = 0; r < 4; r++) { for (let x = 0; x < J.COL; x++) { if (!J.cabe(c, x, p.y)) continue; let y = p.y; while (J.cabe(c, x, y + 1)) y++; const R = J.red.map(f => f.map(Boolean)); c.forEach(([a, b]) => { if (y + b >= 0) R[y + b][x + a] = true; }); const L = R.filter(f => f.every(Boolean)).length, Q = R.filter(f => !f.every(Boolean)); while (Q.length < J.FIL) Q.unshift(Array(J.COL).fill(false)); let h = 0, s = 0, k = 0, pr = null; for (let q = 0; q < J.COL; q++) { let t = Q.findIndex(f => f[q]); if (t < 0) t = J.FIL; s += J.FIL - t; for (let z = t; z < J.FIL; z++) if (!Q[z][q]) h++; if (pr !== null) k += Math.abs(pr - t); pr = t; } const v = L * 8 - h * 7 - s * .5 - k * .4; if (!m || v > m.v) m = { v, x, r }; } c = J.gira(c); } plan = { p, ...(m || { x: p.x, r: 0 }), g: 0 }; ult = ms; sube(3); }
      if (ms - ult < 110) return; ult = ms; if (plan.g < plan.r) { plan.g++; toca(2); } else if (p.x < plan.x) toca(1); else if (p.x > plan.x) toca(0); else baja(3);
    }
  };
  window.__avanza = (seg, juega = true) => { const id = window.__id, fin = ms + seg * 1000, e0 = Motor.estado; while (ms < fin) { if (juega && Motor.estado === 'juego') bots[id](window.__juego); ms += 1000 / 60; const f = cb; cb = null; if (!f) throw new Error('el ciclo se detuvo'); f(ms); if (window.__hasta && Motor.estado === window.__hasta) break; } return { estado: Motor.estado, puntos: Math.round(Motor.puntos), tiempo: +Motor.tiempo.toFixed(1), hid: +Motor.hid.toFixed(2), racha: Motor.racha }; };
  window.__toca = toca; window.__sube = () => [0, 1, 2, 3].forEach(sube);
})();

// Juega una partida completa de cada juego en vertical y horizontal y guarda capturas. Uso: node prueba/jugar.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const AQUI0 = path.dirname(fileURLToPath(import.meta.url)); // PW = carpeta donde se hizo npm i playwright-core
const { chromium } = createRequire((process.env.PW || AQUI0) + '/')('playwright-core');
const AQUI = path.dirname(fileURLToPath(import.meta.url)), BASE = process.argv[2] || 'file://' + path.join(AQUI, '..'), CAP = path.join(AQUI, 'capturas'); fs.mkdirSync(CAP, { recursive: true });
const J = { hero: 'electro-hero', lineas: 'botellas-en-linea', fabrica: 'fabrica-de-botellas', carrera: 'carrera-electrolit' };
const nav = await chromium.launch({ channel: 'chrome' }); let mal = 0;
async function una(id, o) {
  const c = await nav.newContext({ viewport: o === 'v' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); p.on('requestfailed', r => err.push('falta ' + r.url()));
  await p.addInitScript(`window.__id='${id}'`); await p.addInitScript({ path: path.join(AQUI, 'bots.js') }); await p.goto(`${BASE}/${J[id]}/index.html?o=${o}`); await p.waitForFunction(() => window.Motor && Motor.estado === 'inicio');
  const foto = n => p.screenshot({ path: `${CAP}/${id}_${o}_${n}.jpg`, type: 'jpeg', quality: 80 }), av = (s, b = true) => p.evaluate(([s, b]) => __avanza(s, b), [s, b]);
  const res = { id, o }; await av(1.2); await foto('1inicio'); await p.evaluate(() => __toca(0)); await av(2.2); await av(9); await foto('2juego');
  await p.evaluate(() => { window.__hasta = 'combo'; }); res.combo = (await av(60)).estado; await av(.4); await p.evaluate(() => { window.__hasta = null; }); await av(.4); await foto('3combo');
  await av(14); await foto('4avanzado'); await p.evaluate(() => { window.__hasta = 'fin'; }); res.bot = await av(90); await p.evaluate(() => { window.__hasta = null; __sube(); }); await av(2); await foto('5final');
  await p.evaluate(() => { __toca(1); }); await av(2.3, false); await p.evaluate(() => { window.__hasta = 'fin'; }); res.nadie = await av(90, false); // partida sin tocar nada
  await p.evaluate(() => { window.__hasta = null; }); await av(26, false); res.regreso = await p.evaluate(() => Motor.estado);
  res.errores = err; const bien = !err.length && res.combo === 'combo' && res.bot.estado === 'fin' && res.nadie.estado === 'fin' && res.nadie.puntos < res.bot.puntos && res.regreso === 'inicio'; if (!bien) mal++; console.log(bien ? 'BIEN' : 'MAL', JSON.stringify(res)); await c.close();
}
const solo = process.argv[3]; const cola = Object.keys(J).filter(k => !solo || k === solo).flatMap(k => [[k, 'v'], [k, 'h']]);
const t = await Promise.allSettled([0, 1, 2].map(async () => { while (cola.length) { const [k, o] = cola.shift(); try { await una(k, o); } catch (e) { mal++; console.log('MAL', k, o, e.message.slice(0, 400)); } } }));
await nav.close(); process.exit(mal ? 1 : 0);

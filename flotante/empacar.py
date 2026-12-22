"""Empaca cada juego en un solo HTML que abre con doble clic. Uso: python flotante/empacar.py"""
import base64, json, os, re
A = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(A, '..'); O = os.path.join(D, '..', '..', 'entregables')
MIME = {'png': 'image/png', 'jpg': 'image/jpeg', 'ttf': 'font/ttf'}
lee = lambda *p: open(os.path.join(*p), encoding='utf8').read()
def uri(p): return f"data:{MIME[p.rsplit('.', 1)[1]]};base64," + base64.b64encode(open(p, 'rb').read()).decode()
css = re.sub(r'url\(["\']?(fuentes/[^)"\']+)["\']?\)', lambda m: f"url({uri(os.path.join(D, 'comun', m[1]))})", lee(D, 'comun', 'estilo.css'))
motor = lee(A, 'comun', 'motor.js'); assert motor.count('i.src = r;') == 1; motor = motor.replace('i.src = r;', 'i.src = window.__ARTE[r] || r;')
for carpeta, nombre in [('electro-hero', 'ELECTRO_HERO'), ('carrera-electrolit', 'CARRERA_ELECTROLIT')]:
    juego = lee(A, carpeta, 'juego.js'); arte = {}
    for f in sorted(os.listdir(os.path.join(D, 'comun', 'img'))):
        if f.startswith('botella_') or f in ('splash.png', 'logo_limpio.png'): arte['../../comun/img/' + f] = uri(os.path.join(D, 'comun', 'img', f))
    for f in sorted(os.listdir(os.path.join(A, 'comun', 'img'))):
        if f == 'logo.png' or f.startswith('fondo_' + carpeta.split('-')[0].replace('electro', 'hero')) or f.startswith(('vacia_', 'etiqueta_')) or f"'{f}'" in juego or f"'{f[:-4]}'" in juego: arte['../comun/img/' + f] = uri(os.path.join(A, 'comun', 'img', f))
    s = f'<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>{nombre.replace("_", " ").title()}</title><style>{css}</style></head><body class="jugando"><canvas id="juego"></canvas><script>window.__ARTE={json.dumps(arte)}</script>'
    s += ''.join(f'<script>{j}</script>' for j in (lee(D, 'config.js'), motor, juego)) + '</body></html>'
    p = os.path.join(O, f'DEMO_{nombre}.html'); open(p, 'w', encoding='utf8').write(s); print(os.path.basename(p), round(len(s) / 1e6, 1), 'MB')

"""Recorta el arte de «Mundo flotante» en piezas para el juego. Uso: python preparar_arte.py <carpeta con las hojas>"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageOps
E = sys.argv[1]; AQUI = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(AQUI, 'comun', 'img')
B = os.path.join(AQUI, '..', '..', '..', 'pantallas', 'assets')

def sin_magenta(im):
    a = np.array(im.convert('RGB')).astype(float); m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    al = 1 - np.clip((m - 18) / 215, 0, 1); al[al < .06] = 0; al[al > .97] = 1
    f = np.array([255, 0, 255.]); c = np.where(al[..., None] > 0, (a - (1 - al[..., None]) * f) / np.maximum(al[..., None], .06), 0)
    # quita el tinte rosa de las orillas
    t = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]; borde = (al < 1) & (t > 0); c[..., 0][borde] -= t[borde]; c[..., 2][borde] -= t[borde] * .4
    return Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype('uint8'))

def celdas(archivo, cols, filas, nombres, cortes=None):
    im = sin_magenta(Image.open(os.path.join(E, archivo))); w, h = im.width // cols, im.height // filas
    for i, n in enumerate(nombres):
        k = (cortes or [q * w for q in range(cols + 1)]) if i >= cols else [q * w for q in range(cols + 1)]; c = im.crop((k[i % cols], i // cols * h, k[i % cols + 1], (i // cols + 1) * h)); bb = c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        yield n, c.crop(bb), bb

for n, c, bb in celdas('piezas.png', 4, 2, ['arbol', 'bloque', 'torre', 'arco', 'pajaro', 'bandera', 'valla', 'lirio'], [0, 384, 715, 1150, 1536]):
    c.save(f'{O}/{n}.png', optimize=True); print(n, c.size)
# mascota: todas las poses en un lienzo igual, alineadas por la tapa y con el pie en el piso
sp = Image.open(os.path.join(B, 'splash.png')).convert('RGBA')
for n, c, bb in celdas('mascota.png', 3, 2, ['corre1', 'corre2', 'corre4', 'corre3', 'corre5', 'salta']):
    a = np.array(c)[..., :]; r = a[:40, :, 3].max(0); xs = np.where(r > 128)[0]; cx = (xs[0] + xs[-1]) / 2
    L = Image.new('RGBA', (320, 450)); y = 446 - c.height if n != 'salta' else 40; L.paste(c, (round(160 - cx), y))
    s = sp.resize((92, round(92 * sp.height / sp.width)), Image.LANCZOS); px = 160 + {'corre1': 6, 'corre2': 4, 'corre3': -12, 'corre4': 6, 'corre5': -12, 'salta': -2}[n]; L.alpha_composite(s, (px - 46, y + 178)); L.save(f'{O}/{n}.png', optimize=True); print(n, c.size, round(cx))

def cielo(tira, alto):  # continúa el cielo hacia arriba, sin rayas
    a = np.array(tira).astype(float).mean(0); k = np.ones(161) / 161; a = np.stack([np.convolve(np.pad(a[:, c], 80, 'edge'), k, 'valid') for c in range(3)], 1); return Image.fromarray(np.repeat(a[None], alto, 0).astype('uint8'))
def emblema(F, x, y, w):  # splash oficial sobre el arte
    s = sp.resize((w, round(w * sp.height / sp.width)), Image.LANCZOS); F.paste(s, (x - s.width // 2, y - s.height // 2), s)
# botella vacía: etiqueta y tapa reales, solo el líquido se vuelve transparente
R = os.path.join(AQUI, '..', 'comun', 'img'); SAB = ['mora-azul', 'uva', 'naranja-mandarina', 'coco', 'fresa-kiwi', 'jamaica']; bot = {q: np.array(Image.open(f'{R}/botella_{q}.png').convert('RGBA')).astype(float) for q in SAB}
dif = np.abs(bot['jamaica'][..., :3] - bot['uva'][..., :3]).max(2) + np.abs(bot['jamaica'][..., :3] - bot['coco'][..., :3]).max(2)
blanco = np.min([bot[q][..., :3].min(2) for q in ('uva', 'jamaica', 'naranja-mandarina')], 0) > 205  # blanco en los tres sabores oscuros = etiqueta
et = Image.fromarray((blanco * 255).astype('uint8')).filter(ImageFilter.MedianFilter(3)); et = ImageOps.expand(et.crop((0, 120, 259, 370)), 1, 0)
ImageDraw.floodfill(et, (102, 172 - 120), 128); fuera = et.point(lambda v: 255 if v == 128 else 0); ImageDraw.floodfill(fuera, (0, 0), 77)  # lo que no toca el exterior es etiqueta (letras incluidas)
et = fuera.point(lambda v: 0 if v == 77 else 255).filter(ImageFilter.MedianFilter(5)).crop((1, 1, 260, 251)); mk = Image.new('L', (259, 449), 0); mk.paste(et, (0, 120)); mk.paste(255, (0, 0, 259, 57)); mk = np.array(mk.filter(ImageFilter.GaussianBlur(.7)))[..., None] / 255.
gris = bot['coco'][..., :3].mean(2, keepdims=True); agua = np.concatenate([gris * .55 + np.array([92, 112, 126.]), bot['coco'][..., 3:] * .62], 2)
for q in SAB:  # etiqueta sola: va encima de la línea del líquido para no tapar el logo
    e = bot[q].copy(); e[..., 3] *= mk[..., 0]; e[:100, :, 3] = 0; Image.fromarray(e.clip(0, 255).astype('uint8')).save(f'{O}/etiqueta_{q}.png', optimize=True)
for q in SAB: Image.fromarray((bot[q] * mk + agua * (1 - mk)).clip(0, 255).astype('uint8')).save(f'{O}/vacia_{q}.png', optimize=True)

# fondo de Electro Hero: las cascadas se abren un poco para caer justo al centro de cada alberca
im = np.array(Image.open(os.path.join(E, 'fondo_hero.png')).convert('RGB')).astype(np.float32)
src = np.array([330, 450, 540, 557, 647, 662, 751, 769, 857, 1010.]); d = np.array([0, -36, -36, -9, -9, 14, 14, 45, 45, 0.])
out = im.copy(); X = np.arange(1024)
for y in range(482, 1046):
    t = (y - 482) / 564; x = np.interp(X, src + d * t, src); m = (X > 330) & (X < 1010); x0 = np.floor(x).astype(int); f = (x - x0)[:, None]
    fila = im[y, x0] * (1 - f) + im[y, np.minimum(x0 + 1, 1023)] * f; out[y][m] = fila[m]
im = Image.fromarray(out.astype('uint8')); W = 1160; H = 1740
F = Image.new('RGB', (1080, 1920)); g = im.resize((W, H), Image.LANCZOS)
F.paste(cielo(g.crop((40, 0, 1120, 12)), 240), (0, 0)); F.paste(g.crop((40, 0, 1120, H)), (0, 180)); emblema(F, 712, 588, 150); F.save(f'{O}/fondo_hero.jpg', quality=92)
# fondo de Carrera: la orilla del pueblo toca el agua
im = Image.open(os.path.join(E, 'fondo_carrera.png')).convert('RGB'); k = 1.17; g = im.resize((round(1024 * k), round(1536 * k)), Image.LANCZOS); ox = 107
F = Image.new('RGB', (1080, 1920)); F.paste(cielo(g.crop((ox, 0, ox + 1080, 12)), 160), (0, 0)); F.paste(g.crop((ox, 0, ox + 1080, 560)), (0, 150))
F.paste(g.crop((ox, round(607 * k), ox + 1080, g.height)).resize((1080, 1920 - 706)), (0, 706)); emblema(F, 397, 612, 40); emblema(F, 761, 612, 46); F.save(f'{O}/fondo_carrera.jpg', quality=92)
# logo oficial con filo blanco para que se lea sobre el cielo
lo = Image.open(os.path.join(B, 'electrolit_logo_sin_tagline.png')).convert('RGBA'); lo = lo.resize((640, round(640 * lo.height / lo.width)), Image.LANCZOS)
L = Image.new('RGBA', (lo.width + 28, lo.height + 28)); L.paste(lo, (14, 14)); al = L.getchannel('A').filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1)); bl = Image.new('RGBA', L.size, (255, 255, 255, 0)); bl.putalpha(al); bl.alpha_composite(L); bl.save(f'{O}/logo.png', optimize=True); print('logo', bl.size)

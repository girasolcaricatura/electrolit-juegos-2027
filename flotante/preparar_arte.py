"""Recorta el arte de laboratorio en piezas para el juego. Uso: python preparar_arte.py <img/laboratorio> (la mascota sale de img/mundo_flotante)"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageOps
E = sys.argv[1]; AQUI = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(AQUI, 'comun', 'img')
B = os.path.join(AQUI, '..', '..', '..', 'pantallas', 'assets')

def sin_magenta(im):
    a = np.array(im.convert('RGB')).astype(float); m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    al = 1 - np.clip((m - 18) / 215, 0, 1); al[al < .06] = 0; al[al > .97] = 1
    zona = np.array(Image.fromarray(((m > 190) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0; al[~zona] = 1  # solo se recorta junto al fondo: los líquidos morados quedan intactos
    f = np.array([255, 0, 255.]); c = np.where(al[..., None] > 0, (a - (1 - al[..., None]) * f) / np.maximum(al[..., None], .06), 0)
    # quita el tinte rosa de las orillas
    t = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]; borde = (al < 1) & (t > 0); c[..., 0][borde] -= t[borde]; c[..., 2][borde] -= t[borde] * .4
    return Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype('uint8'))

def celdas(archivo, cols, filas, nombres, cortes=None):
    im = sin_magenta(Image.open(os.path.join(E, archivo))); w, h = im.width // cols, im.height // filas
    for i, n in enumerate(nombres):
        k = (cortes or [q * w for q in range(cols + 1)]) if i >= cols else [q * w for q in range(cols + 1)]; c = im.crop((k[i % cols], i // cols * h, k[i % cols + 1], (i // cols + 1) * h)); bb = c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        yield n, c.crop(bb), bb

for n, c, bb in celdas('piezas.png', 4, 2, ['planta', 'gabinete', 'tanque', 'portal', 'microscopio', 'lampara', 'valla', 'petri'], [0, 384, 715, 1150, 1536]):
    c.save(f'{O}/{n}.png', optimize=True); print(n, c.size)
# mascota: todas las poses en un lienzo igual, alineadas por la tapa y con el pie en el piso
sp = Image.open(os.path.join(B, 'splash.png')).convert('RGBA')
for n, c, bb in celdas('../mundo_flotante/mascota.png', 3, 2, ['corre1', 'corre2', 'corre4', 'corre3', 'corre5', 'salta']):
    a = np.array(c)[..., :]; r = a[:40, :, 3].max(0); xs = np.where(r > 128)[0]; cx = (xs[0] + xs[-1]) / 2
    L = Image.new('RGBA', (320, 450)); y = 446 - c.height if n != 'salta' else 40; L.paste(c, (round(160 - cx), y))
    s = sp.resize((92, round(92 * sp.height / sp.width)), Image.LANCZOS); px = 160 + {'corre1': 6, 'corre2': 4, 'corre3': -12, 'corre4': 6, 'corre5': -12, 'salta': -2}[n]; L.alpha_composite(s, (px - 46, y + 178)); L.save(f'{O}/{n}.png', optimize=True); print(n, c.size, round(cx))

def poner(archivo, W, H, k, ox, oy):  # escala y recorta; si falta altura, estira suavemente el techo
    im = Image.open(os.path.join(E, archivo)).convert('RGB'); g = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); F = Image.new('RGB', (W, H)); F.paste(g, (-ox, oy))
    if oy > 0:  # el estirado es fuerte arriba y se desvanece: las líneas siguen continuas
        n = 340; a = np.array(g.crop((ox, 0, ox + W, n + 2))).astype(float); u = np.arange(n + oy) / (n + oy); y = n * (u * (n - oy) / n + u * u * oy / n) if n > oy else n * u * u; y0 = y.astype(int); f = (y - y0)[:, None, None]
        F.paste(Image.fromarray((a[y0] * (1 - f) + a[y0 + 1] * f).astype('uint8')), (0, 0))
    return F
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

# fondos: vertical 1080x1920 y horizontal 1920x1080
F = poner('fondo_hero_v.png', 1080, 1920, 1160 / 1024, 40, 180); emblema(F, 710, 572, 190); F.save(f'{O}/fondo_hero_v.jpg', quality=91)
F = poner('fondo_hero_h.png', 1920, 1080, 1.25, 0, -37); emblema(F, 1246, 246, 240); F.save(f'{O}/fondo_hero_h.jpg', quality=91)
k = 1.17; ox = 107; F = poner('fondo_carrera_v.png', 1080, 1920, k, ox, 150); im = Image.open(os.path.join(E, 'fondo_carrera_v.png')).convert('RGB'); g = im.resize((round(1024 * k), round(1536 * k)), Image.LANCZOS)
F.paste(g.crop((ox, round(607 * k), ox + 1080, g.height)).resize((1080, 1920 - 706)), (0, 706)); emblema(F, 389, 624, 44); emblema(F, 748, 624, 48); F.save(f'{O}/fondo_carrera_v.jpg', quality=91)  # el laboratorio se apoya en el piso
F = poner('fondo_carrera_h.png', 1920, 1080, 1.25, 0, -137); emblema(F, 784, 326, 54); emblema(F, 1132, 326, 54); F.save(f'{O}/fondo_carrera_h.jpg', quality=91)
# logo oficial con filo blanco para que se lea sobre el cielo
lo = Image.open(os.path.join(B, 'electrolit_logo_sin_tagline.png')).convert('RGBA'); lo = lo.resize((640, round(640 * lo.height / lo.width)), Image.LANCZOS)
L = Image.new('RGBA', (lo.width + 28, lo.height + 28)); L.paste(lo, (14, 14)); al = L.getchannel('A').filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1)); bl = Image.new('RGBA', L.size, (255, 255, 255, 0)); bl.putalpha(al); bl.alpha_composite(L); bl.save(f'{O}/logo.png', optimize=True); print('logo', bl.size)

# Juegos Electrolit 2027 · Demos

Cuatro juegos de 60 segundos para pantalla vertical u horizontal. HTML, CSS y JavaScript sin librerías: funcionan sin internet.

| Juego | Se parece a | Botones |
|---|---|---|
| Electro Hero | Guitar Hero | 4 |
| Botellas en línea | Tetris | 4 |
| Fábrica de botellas | Slush Rush | 1 |
| Carrera Electrolit | Subway Surfers | 3 |

**Versión actual, «Laboratorio»** (carpeta `flotante/`, para conservar el mismo link): Electro Hero y Carrera, en vertical y horizontal. Se elige sola según la pantalla o con `?o=v` / `?o=h`. El arte sale de `flotante/preparar_arte.py`; prueba: `node prueba/jugar_flotante.mjs`; archivos sueltos: `flotante/empacar.py`. La versión de islas flotantes quedó en el historial (commit `e20a536`).

- **Abrir:** `index.html`, o la carpeta de cada juego.
- **Controles:** teclas 1, 2, 3 y 4 (verde, amarillo, rojo y morado), o tocar los botones en la pantalla.
- **Orientación:** automática. Para forzarla: `?o=v` o `?o=h`.
- **Menú de operador:** tecla M en la pantalla de inicio.
- **Cambiar textos, duración, premios y teclas:** `config.js`.
- **Prueba:** `npm i playwright-core` y `node prueba/jugar.mjs`.

Demo de trabajo. Las marcas y los logotipos pertenecen a sus dueños.

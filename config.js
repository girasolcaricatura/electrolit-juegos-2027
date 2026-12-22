// Todo lo que cambia por evento vive aquí. El motor no se toca.
window.CONFIG = {
  duracion: 60,          // segundos por partida
  pausaCombo: 1,         // segundos que el juego se detiene para leer el mensaje
  separacionPausas: 11,  // segundos mínimos entre una pausa y otra (para no cortar el ritmo)
  sonido: true,
  regresoAutomatico: 25, // segundos en la pantalla final antes de volver al inicio

  // Teclas de cada botón físico. Un encoder USB de arcade manda teclas como estas.
  botones: [
    { id: 'verde',    color: '#7ab929', teclas: ['1', 'a', 'ArrowLeft', ' ', 'Enter'] },
    { id: 'amarillo', color: '#f8c400', teclas: ['2', 's', 'ArrowRight'] },
    { id: 'rojo',     color: '#d6202c', teclas: ['3', 'd', 'ArrowUp'] },
    { id: 'morado',   color: '#8a1f84', teclas: ['4', 'f', 'ArrowDown'] }
  ],

  textos: {
    etiqueta: 'Hidratación científica',
    empezar: 'Presiona cualquier botón para empezar',
    otra: 'Presiona cualquier botón para jugar otra vez',
    premio: '¡Ganaste un premio!',
    premioPie: 'Enséñale esta pantalla al staff',
    sinPremio: '¡Casi llegas al premio!',
    sinPremioPie: 'Inténtalo otra vez'
  },

  // Esferas de la versión «Mundo flotante»: una por botón, en orden verde, amarillo, rojo y morado.
  electrolitos: [
    { simbolo: 'Na', carga: '+', nombre: 'Sodio' },
    { simbolo: 'K', carga: '+', nombre: 'Potasio' },
    { simbolo: 'Mg', carga: '2+', nombre: 'Magnesio' },
    { simbolo: 'Cl', carga: '−', nombre: 'Cloruro' }
  ],

  // Mensajes: tabla Core Mensajes. Orden: inicio, combo, final. "premio" = puntos para ganar.
  juegos: {
    hero: {
      nombre: 'Electro Hero', premio: 6000, bpm: 116,
      objetivo: 'tapa',  // 'tapa' o 'botella': a dónde llegan las gotas
      pasos: ['Las gotas caen al ritmo de la música', 'Presiona el botón de su color al llegar abajo', 'Cada acierto llena tu botella'],
      pasosEsferas: ['Los electrolitos caen al ritmo de la música', 'Presiona su color cuando llegue abajo', 'Cada acierto llena tu botella'],
      mensajes: ['Hidratación científica, energía saludable.', 'Mantente activo, mantente hidratado.', 'Recupera la energía que tu cuerpo necesita.']
    },
    lineas: {
      nombre: 'Botellas en línea', premio: 2500,
      pasos: ['Caen grupos de botellas', 'Muévelos y gíralos para no dejar huecos', 'Completa líneas para sumar puntos'],
      mensajes: ['Hidratación y energía saludable cuando lo necesitas.', 'Ciencia en cada botella para una rápida hidratación.', 'Hidratación científica para reponerte y seguir adelante.']
    },
    fabrica: {
      nombre: 'Fábrica de botellas', premio: 3000,
      pasos: ['Mantén el botón para llenar la botella', 'Suéltalo justo en la línea', 'Si te pasas, se derrama'],
      mensajes: ['Científicamente formulado para reponer líquidos, glucosa y electrolitos.', 'Grado farmacéutico en cada uno de nuestros ingredientes.', 'No dejes la hidratación para después.']
    },
    carrera: {
      nombre: 'Carrera Electrolit', premio: 6000,
      pasos: ['Cambia de carril para atrapar gotas', 'Salta las vallas', 'Sin gotas te deshidratas y frenas'],
      pasosEsferas: ['Cambia de carril para atrapar electrolitos', 'Salta las vallas', 'Sin electrolitos te deshidratas y frenas'],
      mensajes: ['Hidratación científica antes, durante y después de entrenar.', 'Cada gota contiene ciencia que acelera tu recuperación.', 'Recupera más que líquidos, mantén tu rendimiento.']
    }
  }
};

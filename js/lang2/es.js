Lang.more('es', {
  chapters: ['Aldea inicial'],
  floors: [
    ['Letrero de la aldea', '“Bienvenido a la aldea inicial”. Gracias, tengo prisa.'], ['Gallinero', 'Yo no toqué a tus gallinas. Hoy no.'], ['Campo de práctica', 'Hasta los espantapájaros levantan las manos. Qué listos.'], ['Tienda de pociones', '¿El triple por una poción? Me viste los cuernos, ¿verdad?'],
    ['Herrería', '¿Diez monedas por una espada de madera? Y el villano soy yo.'], ['Zona de tutorial', '“Pulsa A para atacar”. ¿Me vas a enseñar a mí?'], ['Puerta del jefe', 'Toda la fila viene a quejarse de que no se calla.'], ['Casa comunal', 'Solo pregunté por una llave. Sáltate los primeros trescientos años.'],
  ],
  heroes: { h8: ['Jefe de la aldea', 'Larga historia', 'Siéntate, muchacho. Empiezo por el principio.'] },
  foes: {
    villager: ['Aldeano', '“Qué buen clima hace hoy”. Lo dice tres mil veces al día, aunque diluvie. La horca es de utilería. No se la lleven.'],
    chicken: ['Gallina', 'Tras años de golpes gratuitos, por fin notaron cuántas son. Si tocas a una, todo el gallinero recordará tu cara.'],
  },
  lore: { h8: 'Tuvo una sola frase durante cuarenta años y los aventureros siempre se la saltaban. Hoy le dieron la segunda y no puede parar.' },
  scenes: {
    st_7: ['Segunda parte: sin llave', 'El Rey Demonio bajó a recoger su pollo a domicilio. A su espalda, la puerta se cerró con mucha educación. Siete cerraduras, todas en perfecto estado.', 'Adentro, seis héroes roncaban. Solo el Héroe de sangre caliente lo siguió, porque creyó que habría pelea.', '“La llave de repuesto… Hace trescientos años, creo que la dejé en la aldea inicial”.'],
    st_8: ['Objetos perdidos', 'El jefe abrió el libro de objetos perdidos y pasó páginas durante una hora. Se durmió dos veces.', '“Aquí está. Una llave negra. Dice: del Rey Demonio, no tocar. El mes pasado la mandamos al gremio de aventureros”.', 'El Rey Demonio preguntó si quedaba lejos. No mucho, dijo el jefe. Pero hay que sacar turno.'],
    dr_1: ['Día del slime', 'Esa noche, el Rey Demonio se comió un pollo entero justo antes de dormir. No durmió bien.', 'En su sueño llamó a un dragón. Lo que salió fue un slime. Un slime enorme.', '“… Bueno. Al menos costó la mitad”.'],
  },
  dreams: { d1: ['Día del slime', 'Los monstruos cuestan la mitad, pero al salir pueden volverse slimes. Cuanto más caro el monstruo, más grande el slime, y al caer se divide en dos. A los aventureros también les pasa.', ['¿Por qué están todos verdes?', 'Las ratas también son slimes. Tiene sentido.', 'Así que eso goteaba del techo. Personal.', 'Almuerzo de hoy: gelatina. No preguntes el sabor.', 'El desagüe está tapado. El tapón me acaba de saludar.', '¿Se enmoheció el slime o se “enslimó” el moho?', 'La reja no abre. Está demasiado blandita.', 'Héroe, estás pisando a mi colega.']] },
  ui: { help: 'Llamar al inquilino', helpTip: 'El Héroe de sangre caliente pelea contigo un rato', helpIn: '¿Pelea? ¡Voy!', helpOut: '¡Me voy a cenar!', blob: '¡Es un slime!', cluck: '¡¡COC COC!!', dream: 'Soñar', wake: 'Despertar', dreamCh: n => `Sueño ${n}`, dreamer: n => n + ' (soñado)', dreamLock: 'Se ve en sueños' },
});

// Escenarios: partidas cortas con una situación de salida y un objetivo propio.
//
// Aquí solo hay DATOS; las reglas viven en js/engine/scenario.js. Para añadir
// uno basta con otra entrada. Campos:
//
//   paises    con quién se puede jugar (el primero es el recomendado)
//   objetivo  { tipo: "controlar", paises }   todas las provincias de esos países
//             { tipo: "capitales", paises }   solo sus capitales
//             { tipo: "aguantar" }            conservar tu capital hasta el límite
//             { tipo: "nivel", nivel }        investigarlo antes que nadie
//   consejo   una pista que se enseña al empezar
//   dias      límite en días de juego (un día son 15 min reales a 4×). Opcional
//   guerras   "TU" es el país del jugador
//   sinPaz    esas guerras no se negocian
//   caracter  carácter fijo para un bot, en vez del sorteado
//   recursos  multiplicador de las reservas iniciales por país
//   nivel     nivel de investigación de salida, para todos
//   eventos   cosas que pasan por el camino, cada una una sola vez:
//             { dia }             ese día, o { tomadas: n } al cumplir n partes
//             { titulo, texto }   lo que se cuenta
//             { recursos }        lo que recibe el jugador
//             { convoy: { pais, desde: [lon, lat], hasta, tipos } }  tropa que
//             cruza el mar, a la vista del jugador. Si `hasta` ya es suya, no sale
//   edificios / tropas  añadidos al despliegue normal (en la capital si no se
//             dice otra provincia)
export const SCENARIOS = {
  centroamerica: {
    name: "Unión Centroamericana",
    lema: "Cinco países, una sola bandera",
    desc: "La vieja república federal se rompió en 1838. Vuelve a unirla antes de que los grandes se fijen en el istmo.",
    meta: "Controla Guatemala, El Salvador, Honduras, Nicaragua y Costa Rica",
    reto: "Corto",
    paises: ["GTM", "HND", "NIC", "CRI"],
    dias: 14,
    objetivo: { tipo: "controlar", paises: ["GTM", "SLV", "HND", "NIC", "CRI"] },
    caracter: { MEX: "tortuga", COL: "tortuga" },
    recursos: { TU: 4 },
    consejo: "Ve país por país y deja guarnición: una ciudad vacía la recupera cualquiera que pase.",
    edificios: [{ pais: "TU", prov: "capital", tipo: "reclutamiento", nivel: 1 }],
    tropas: [{ pais: "TU", tipos: { infanteria: 5, motorizada: 4, mbt: 4, artilleria: 2 } }],
  },
  monroe: {
    name: "Doctrina Monroe",
    lema: "América para los americanos",
    desc: "Cuba, Nicaragua y Venezuela se arman con material del Este. Washington ha dicho basta, y ya hay guerra con los tres.",
    meta: "Ocupa La Habana, Managua y Caracas",
    reto: "Medio · mucho mar",
    paises: ["USA"],
    dias: 12,
    objetivo: { tipo: "capitales", paises: ["CUB", "NIC", "VEN"] },
    consejo: "Junta la tropa en Florida y ataca las tres capitales a la vez: una detrás de otra no da tiempo. Lleva infantería, que los carros no ocupan ciudades. La flota de las Bahamas, para cortar los convoyes del Este.",
    guerras: [["TU", "CUB"], ["TU", "NIC"], ["TU", "VEN"]],
    caracter: { CUB: "tortuga", NIC: "tortuga", VEN: "tortuga", MEX: "tortuga", CAN: "tortuga" },
    recursos: { NIC: 3, VEN: 2 },
    edificios: [
      { pais: "TU", prov: "usa-florida", tipo: "puerto", nivel: 1 },
      { pais: "CUB", prov: "capital", tipo: "fortaleza", nivel: 1 },
      { pais: "NIC", prov: "capital", tipo: "fortaleza", nivel: 1 },
      { pais: "VEN", prov: "capital", tipo: "fortaleza", nivel: 2 },
    ],
    tropas: [
      // Cuerpo expedicionario, ya concentrado junto al puerto
      { pais: "TU", prov: "usa-florida", tipos: { infanteria: 10, motorizada: 6, mbt: 6, artilleria: 4 } },
      { pais: "TU", prov: [-74, 25.5], tipos: { destructor: 2, fragata: 1 } },
      { pais: "CUB", tipos: { infanteria: 1, artilleria: 1 } },
      { pais: "VEN", tipos: { infanteria: 4, artilleria: 1, antiaereo: 1 } },
      { pais: "NIC", tipos: { infanteria: 2, antiaereo: 1 } },
    ],
    eventos: [
      {
        dia: 1,
        titulo: "Convoy rumbo a La Habana",
        texto: "Un avión de reconocimiento ha localizado mercantes soviéticos en el Atlántico, cargados de blindados para Cuba. Húndelos con la flota de las Bahamas o tendrás que enfrentarte a ellos en tierra.",
        convoy: { pais: "CUB", desde: [-52, 29], hasta: "cub-cuba", tipos: { mbt: 3, artilleria: 2 } },
      },
      {
        dia: 4,
        titulo: "Convoy rumbo a Caracas",
        texto: "Moscú insiste: otro convoy, más grande, ha puesto rumbo a Venezuela. Si llega, Caracas será mucho más dura.",
        convoy: { pais: "VEN", desde: [-44, 20], hasta: "ven-distrito-capital", tipos: { mbt: 4, artilleria: 2, antiaereo: 2 } },
      },
      {
        tomadas: 1,
        titulo: "El Congreso responde",
        texto: "La primera capital ha caído y Washington celebra. El Congreso aprueba fondos extraordinarios para acabar cuanto antes.",
        recursos: { money: 250000, supplies: 25000, fuel: 12000 },
      },
    ],
  },
  caracas: {
    name: "El cerco de Caracas",
    lema: "Resistir es vencer",
    desc: "Colombia y Brasil invaden Venezuela a la vez y no aceptan la paz. No hace falta ganar la guerra: hace falta seguir en pie.",
    meta: "Que Caracas (Distrito Capital) no caiga",
    reto: "Defensa",
    paises: ["VEN"],
    dias: 10,
    objetivo: { tipo: "aguantar" },
    consejo: "Puedes ceder terreno. Concentra la artillería y la infantería en Caracas y sube su fortaleza.",
    guerras: [["COL", "TU"], ["BRA", "TU"]],
    sinPaz: true,
    caracter: { COL: "conquistador", BRA: "conquistador" },
    recursos: { COL: 2, BRA: 2 },
    edificios: [{ pais: "TU", prov: "capital", tipo: "fortaleza", nivel: 1 }],
  },
  carrera: {
    name: "Carrera armamentística",
    lema: "El primero se lo lleva todo",
    desc: "Todos parten con armas del año 2000 y buscan la siguiente generación. Los gigantes tienen más dinero, pero lo reparten; tú decides si cada peso va al laboratorio o a la frontera.",
    meta: "Investiga el nivel ultramoderno antes que nadie",
    reto: "Economía",
    paises: ["ARG", "COL", "CAN"],
    consejo: "Son 10 días de laboratorio desde que pagas. Si te falta suministro, cómpralo en el mercado.",
    objetivo: { tipo: "nivel", nivel: 3 },
    nivel: 2,
    caracter: { USA: "industrial", BRA: "industrial", MEX: "industrial" },
    recursos: { TU: 0.5 },
  },
};

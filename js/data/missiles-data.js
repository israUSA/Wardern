// Arsenal de misiles (docs/MISSILES.md): 1 pasiva de batalla y los golpes
// manuales que cubren los 4 dominios estilo CoN: naval, antibuque, artillería
// cohete y crucero aéreo.
//
// OJO, a diferencia de js/data/air-combat-data.js: estas NO están separadas
// por doctrina. Cada una es un ROL que las dos cumplen con su propio material,
// así que sus `plataformaIds` incluyen barcos y aviones de ambos bandos. Por eso
// el nombre lleva los dos ejemplos reales entre paréntesis: un Tu-160M no
// dispara un JASSM estadounidense, dispara su Kh-101 — es la misma entrada de
// datos porque hacen exactamente lo mismo.
// Artillería y bombarderos no almacenan munición: cada disparo paga su `coste`. Los
// BARCOS sí (v1.34): disparan una `salva` de lo que llevan cargado y pagan
// `costeUd` por misil al reponerlo. Cooldown por plataforma en los dos casos.
// `nombrePorDoctrina`: el motor modela UN arma por plataforma, pero cada
// doctrina tiene la suya de verdad. El B-21 suelta un AGM-158 JASSM y el Tu-160M
// un Kh-101: mismos números en la simulación, dos nombres distintos en pantalla.
// Un Tu-160M anunciando un misil norteamericano es sencillamente falso, y el
// nombre doble entre paréntesis tampoco vale: en la partida solo dispara uno de
// los dos. `nombre` se queda como etiqueta genérica para la documentación y
// como respaldo si algún día una plataforma no trae doctrina.
export const MISSILES = {
  hellfire: {
    id: "hellfire", nombre: "Anticarro de helicóptero (Hellfire / Ataka)", modo: "batalla", tierRequerido: 2,
    // Una entrada, dos armas reales. Ver nombrePorDoctrina abajo.
    nombrePorDoctrina: { occidental: "AGM-114 Hellfire", oriental: "9M120 Ataka", europea: "Spike ER" },
    plataformaIds: ["occ-2-helicoptero", "ori-2-helicoptero", "occ-3-helicoptero", "ori-3-helicoptero", "eur-2-helicoptero", "eur-3-helicoptero"],
    bonusAtaque: { 2: 6, 3: 10 }, clasesBlanco: ["mbt", "cazatanques"], coste: null,
  },
  tomahawk: {
    id: "tomahawk", nombre: "Crucero naval (Tomahawk / Kalibr)", modo: "golpe", tierRequerido: 2,
    nombrePorDoctrina: { occidental: "BGM-109 Tomahawk", oriental: "3M-14 Kalibr", europea: "MdCN" },
    plataformaIds: [], // las rellena SHIP_MISSILES, más abajo
    rangoKm: 1200, danio: 15, cooldownH: 18, velocidadKmH: 880,
    salva: 4, costeUd: { money: 3000, fuel: 375 }, etiqueta: "🚀 Tierra",
    objetivos: "provincia-terrestre", probEdificio: 0.3,
    para: "Atacar tierra desde muy lejos",
    ayuda: "Misil de crucero: un avioncito sin piloto que vuela bajo cientos de kilómetros y se estrella contra su blanco.",
  },
  // Antibuque: `danio` es POR MISIL y contra UN barco (golpeNaval), no por salva.
  harpoon: {
    id: "harpoon", nombre: "Antibuque (Harpoon / Kh-35)", modo: "golpe", tierRequerido: 3,
    nombrePorDoctrina: { occidental: "RGM-84 Harpoon", oriental: "Kh-35 Uran" },
    plataformaIds: [],
    rangoKm: 450, danio: 35, cooldownH: 12, velocidadKmH: 900,
    salva: 4, costeUd: { money: 2000, fuel: 250 }, etiqueta: "🚀 Barcos",
    objetivos: "celda-mar", contra: "superficie", probEdificio: 0,
    para: "Hundir barcos",
    ayuda: "Vuela pegado al agua para que lo vean tarde y golpea el costado del barco.",
  },
  nsm: {
    id: "nsm", nombre: "NSM", modo: "golpe", tierRequerido: 3, plataformaIds: [],
    rangoKm: 350, danio: 35, cooldownH: 12, velocidadKmH: 900, evasion: 0.25,
    salva: 4, costeUd: { money: 2200, fuel: 200 }, etiqueta: "🚀 Barcos",
    objetivos: "celda-mar", contra: "superficie", probEdificio: 0,
    para: "Hundir barcos",
    ayuda: "Más corto que el Harpoon, pero cuesta verlo en el radar: el escudo enemigo falla más.",
  },
  // El Exocet llega menos lejos que el Harpoon: Europa tiene que acercarse
  exocet: {
    id: "exocet", nombre: "MM40 Exocet", modo: "golpe", tierRequerido: 3, plataformaIds: [],
    rangoKm: 320, danio: 35, cooldownH: 12, velocidadKmH: 1100, evasion: 0.2,
    salva: 4, costeUd: { money: 2000, fuel: 180 }, etiqueta: "🚀 Barcos",
    objetivos: "celda-mar", contra: "superficie", probEdificio: 0,
    para: "Hundir barcos",
    ayuda: "Vuela casi rozando las olas. Hay que acercarse más que con un Harpoon, pero cuesta más pararlo.",
  },
  kalibrAb: {
    id: "kalibrAb", nombre: "3M-54 Kalibr antibuque", modo: "golpe", tierRequerido: 3, plataformaIds: [],
    rangoKm: 450, danio: 35, cooldownH: 12, velocidadKmH: 900, evasion: 0.25,
    salva: 4, costeUd: { money: 2500, fuel: 250 }, etiqueta: "🚀 Barcos",
    objetivos: "celda-mar", contra: "superficie", probEdificio: 0,
    para: "Hundir barcos",
    ayuda: "Vuela bajo y acelera al final, cuando al barco ya casi no le queda tiempo para defenderse.",
  },
  asroc: {
    id: "asroc", nombre: "RUM-139 ASROC", modo: "golpe", tierRequerido: 3, plataformaIds: [],
    rangoKm: 150, danio: 40, cooldownH: 6, velocidadKmH: 1100,
    salva: 2, costeUd: { money: 1200, fuel: 100 }, etiqueta: "🚀 Submarinos",
    objetivos: "celda-mar", contra: "submarino", probEdificio: 0,
    para: "Cazar submarinos",
    ayuda: "Un cohete que lleva un torpedo: lo suelta cerca del submarino y el torpedo lo persigue bajo el agua.",
  },
  kalibrAs: {
    id: "kalibrAs", nombre: "91R Kalibr antisubmarino", modo: "golpe", tierRequerido: 3, plataformaIds: [],
    rangoKm: 300, danio: 40, cooldownH: 8, velocidadKmH: 1100,
    salva: 2, costeUd: { money: 1800, fuel: 150 }, etiqueta: "🚀 Submarinos",
    objetivos: "celda-mar", contra: "submarino", probEdificio: 0,
    para: "Cazar submarinos",
    ayuda: "Un cohete que lleva un torpedo. Llega el doble de lejos que el ASROC, pero ocupa sitio de Kalibr.",
  },
  // No se dispara a mano: lo gasta solo el buque cuando le atacan (escudoNaval y
  // samReaction). El nombre lo pone cada barco (SHIP_MISSILES[].sam).
  sam: {
    id: "sam", nombre: "Antiaéreo naval", modo: "defensa", tierRequerido: 2, plataformaIds: [],
    costeUd: { money: 600 },
    para: "Derribar aviones y misiles",
    ayuda: "El escudo del grupo: sale hacia arriba y destruye lo que venga volando hacia tus barcos.",
  },
  mlrs: {
    id: "mlrs", nombre: "Salva de cohetes (HIMARS / Smerch)", etiqueta: "💥 Artillería", modo: "golpe", tierRequerido: 2,
    nombrePorDoctrina: { occidental: "Salva de HIMARS", oriental: "Salva de Smerch", europea: "Salva de ASTROS II" },
    plataformaIds: ["occ-2-artilleria", "ori-2-artilleria", "occ-3-artilleria", "ori-3-artilleria", "eur-2-artilleria", "eur-3-artilleria"],
    rangoKm: 800, danio: 8, cooldownH: 8, velocidadKmH: 250,
    coste: { money: 4000, fuel: 600 }, objetivos: "provincia-terrestre", probEdificio: 0.15,
  },
  jassm: {
    id: "jassm", nombre: "Crucero aéreo (JASSM / Kh-101)", modo: "golpe", tierRequerido: 3,
    nombrePorDoctrina: { occidental: "AGM-158 JASSM", oriental: "Kh-101", europea: "Storm Shadow" },
    // El Tornado lo lleva ya en el tier 2: es lo que tiene Europa en vez de un bombardero pesado
    plataformaIds: ["occ-3-bombardero", "ori-3-bombardero", "eur-2-bombardero", "eur-3-bombardero"],
    rangoKm: 1000, danio: 12, cooldownH: 14, velocidadKmH: 900,
    coste: { money: 9000, fuel: 1200 }, objetivos: "provincia-terrestre", probEdificio: 0.3,
  },
};

// ---- Misiles de los barcos (docs/MISSILES.md §8) ----
//
// `celdas`: cuántas tiene para REPARTIR entre `opciones`. `fijos`: lo que va en
// su propio lanzador, que no se elige ni quita sitio. El Harpoon no sale de las
// celdas de un Burke, y la defensa rusa va aparte de sus Kalibr: Occidente reparte
// entre protegerse y atacar; Oriente lleva la defensa fija y elige cómo atacar.
//
// Los barcos que no están aquí (corbetas, tier 1, portaviones…) no cuentan
// misiles: su antiaéreo funciona como siempre.
//
// Sin confirmar en fuentes: los NSM de la Constellation, las celdas del Zumwalt y
// las del 22350M, que nunca se ha terminado (48 es la cifra que se ha publicado).
export const SHIP_MISSILES = {
  "occ-2-destructor": { celdas: 90, opciones: ["sam", "tomahawk", "asroc"], fijos: { harpoon: 8 }, sam: "SM-2" },
  "occ-3-destructor": { celdas: 80, opciones: ["sam", "tomahawk", "asroc"], fijos: {}, sam: "SM-2" },
  "occ-3-fragata": { celdas: 32, opciones: ["sam", "tomahawk", "asroc"], fijos: { nsm: 16 }, sam: "SM-2" },
  "ori-2-destructor": { celdas: 16, opciones: ["tomahawk", "kalibrAb", "kalibrAs"], fijos: { sam: 64, harpoon: 8 }, sam: "Kinzhal" },
  "ori-3-destructor": { celdas: 64, opciones: ["tomahawk", "kalibrAb", "kalibrAs"], fijos: { sam: 128 }, sam: "S-300F" },
  "ori-2-fragata": { celdas: 16, opciones: ["tomahawk", "kalibrAb", "kalibrAs"], fijos: { sam: 32 }, sam: "Redut" },
  "ori-3-fragata": { celdas: 48, opciones: ["tomahawk", "kalibrAb", "kalibrAs"], fijos: { sam: 64 }, sam: "Redut" },
  // Europa: el Type 45 y la FDI solo llevan antiaéreos en sus celdas (celdas: 0, nada que
  // repartir). La FREMM real lleva 16 Aster y 16 MdCN; aquí se reparten las 32. El River
  // lleva 24 celdas de EE. UU., y en algunas caben varios antiaéreos pequeños: de ahí los 48
  // misiles. Que acabe llevando Tomahawk está sin confirmar.
  "eur-2-destructor": { celdas: 0, opciones: [], fijos: { sam: 48, exocet: 8 }, sam: "Aster 30" },
  "eur-2-fragata": { celdas: 32, opciones: ["sam", "tomahawk"], fijos: { exocet: 8 }, sam: "Aster 15" },
  "eur-3-destructor": { celdas: 48, opciones: ["sam", "tomahawk"], fijos: { nsm: 8 }, sam: "SM-2", nombres: { tomahawk: "BGM-109 Tomahawk" } },
  "eur-3-fragata": { celdas: 0, opciones: [], fijos: { sam: 32, exocet: 8 }, sam: "Aster 30" },
};
for (const [type, D] of Object.entries(SHIP_MISSILES)) {
  for (const id of [...D.opciones, ...Object.keys(D.fijos)]) MISSILES[id].plataformaIds.push(type);
}

// Repartos hechos, en proporción a las celdas. El primero es el de astillero.
export const CELDAS_PRESETS = {
  occidental: [
    { key: "todo", nombre: "Un poco de todo", ayuda: "Escudo suficiente y algo para cada cosa", mezcla: { sam: 0.6, tomahawk: 0.25, asroc: 0.15 } },
    { key: "escudo", nombre: "Escudo del grupo", ayuda: "Casi todo antiaéreo: protege al portaviones", mezcla: { sam: 0.9, tomahawk: 0, asroc: 0.1 } },
    { key: "tierra", nombre: "Golpear tierra", ayuda: "Lleno de Tomahawk. Que otro barco lo cubra", mezcla: { sam: 0.2, tomahawk: 0.75, asroc: 0.05 } },
    { key: "sub", nombre: "Cazasubmarinos", ayuda: "Mitad torpedos cohete, mitad escudo", mezcla: { sam: 0.45, tomahawk: 0.05, asroc: 0.5 } },
  ],
  oriental: [
    { key: "todo", nombre: "Un poco de todo", ayuda: "Tierra, barcos y submarinos", mezcla: { tomahawk: 0.4, kalibrAb: 0.35, kalibrAs: 0.25 } },
    { key: "barcos", nombre: "Hundir barcos", ayuda: "Casi todo Kalibr antibuque", mezcla: { tomahawk: 0.1, kalibrAb: 0.9, kalibrAs: 0 } },
    { key: "tierra", nombre: "Golpear tierra", ayuda: "Casi todo Kalibr de crucero", mezcla: { tomahawk: 0.85, kalibrAb: 0.15, kalibrAs: 0 } },
    { key: "sub", nombre: "Cazasubmarinos", ayuda: "Casi todo Kalibr antisubmarino", mezcla: { tomahawk: 0.1, kalibrAb: 0.2, kalibrAs: 0.7 } },
  ],
  europea: [
    { key: "todo", nombre: "Un poco de todo", ayuda: "Mitad escudo, mitad misiles contra tierra", mezcla: { sam: 0.5, tomahawk: 0.5 } },
    { key: "escudo", nombre: "Escudo del grupo", ayuda: "Todo antiaéreo: protege al portaviones", mezcla: { sam: 1, tomahawk: 0 } },
    { key: "tierra", nombre: "Golpear tierra", ayuda: "Casi todo crucero. Que otro barco lo cubra", mezcla: { sam: 0.25, tomahawk: 0.75 } },
  ],
};

// Horas para llenar un barco ENTERO según dónde esté.
export const RECARGA_H = { puerto: 6, parado: 18, navegando: 36 };

// Escudo antiaéreo contra misiles: a cuántos dispara cada barco en cada ventana de
// VENTANA_MIN minutos, vengan de quien vengan, y con qué probabilidad los derriba.
export const SAM_CANALES = 3;
export const SAM_POR_MISIL = 2; // no hay tiempo para más de dos tiros al mismo misil
export const SAM_PK_MISIL = 0.5;

// Radio de visión de los drones de reconocimiento por tier (km).
//
// Subido de 120/200/300 al añadir el reconocimiento terrestre (`scoutRangeKm` en
// state.js). Con las cifras viejas un dron no llegaba ni a la provincia de al
// lado —la distancia mediana entre vecinas son 324 km— y un Bradley de
// exploración habría visto más que un MQ-9, que es absurdo. Estas dejan al dron
// en torno al doble y medio de lo que ve el mejor vehículo terrestre (610 km).
//
// Medido desde Arizona, contando solo provincias de TIERRA ajenas: 700 km asoma
// a 2, 1100 km a 4 y 1500 km a 8. El radio barre además los sectores de mar que
// abarca, que es lo que permite descubrir barcos sin tener flota cerca.
export const DRONE_VISION_KM = { 1: 700, 2: 1100, 3: 1500 };

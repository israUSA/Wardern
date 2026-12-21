// =====================================================================
// Combate aéreo de Wardern — radar, cargas de armamento y misiles guiados.
// Ver docs/AIR-COMBAT.md.
//
// A diferencia del arsenal de js/data/missiles-data.js (golpes contra la
// PROVINCIA, sin munición almacenada, solo cooldown), aquí cada avión lleva una
// CARGA FINITA de misiles y dispara contra una UNIDAD concreta:
//  - Aire-aire: el radar detecta aviones enemigos a más distancia de la que
//    alcanza cualquier misil, así que ver un contacto no significa poder tirarle.
//  - Aire-suelo: cada arma solo sirve contra ciertas categorías (un Maverick es
//    anticarro, un HARM es antirradar, una JDAM es contra tropa a pie).
//  - Todo disparo es probabilístico (Pk): por eso los aviones llevan varios.
//
// Las cifras son las reales del arma (alcance efectivo publicado) redondeadas;
// las cargas son configuraciones estándar documentadas de cada avión, no el
// máximo teórico de pilones. Pk y daño sí son valores de juego: están calibrados
// para que derribar un caza cueste ~2 impactos (hp = 100, retirada por debajo
// de 30 HP, ver docs/UNITS.md).
// =====================================================================

import { prefijo } from "./doctrines-data.js";

// ---- ESCALA DE TEATRO ----
// Las cifras de abajo son las REALES del arma, pero el mapa no está a escala de
// combate aéreo: entre dos provincias contiguas de Wardern hay 324 km de mediana
// (139 km en el decil más apretado, medido sobre los 1.376 pares adyacentes del
// mapa). Con alcances literales, un AIM-9 de 18 km no llegaría nunca a la
// provincia de al lado y el radar del F-16 no vería absolutamente nada.
//
// Se multiplica TODO por el mismo factor —misiles, radares y antiaéreos—, así que
// las proporciones entre armas quedan intactas: el AMRAAM sigue alcanzando
// exactamente 5,8 veces más que el Sidewinder. Lo que cambia es solo la unidad de
// medida del teatro. Con ×4 cada arma cae en su papel doctrinal real:
//   · Sidewinder / Hellfire / Maverick / JDAM → alcance de la propia provincia:
//     hay que meterse encima del enemigo (combate visual y apoyo cercano).
//   · AMRAAM / R-77 / HARM / Kh-31P → alcanzan provincias vecinas: son las armas
//     de disparar desde casa (BVR y supresión de defensas a distancia).
// Además, dos unidades en la MISMA provincia están a distancia 0: comparten sector.
export const AIR_RANGE_SCALE = 4;

// ---- Armas guiadas (id → ficha) ----
// tipo: "aa" aire-aire · "as" aire-suelo
// rangoKm: alcance efectivo · pk: probabilidad base de impacto en el centro de
// la envolvente · danio: HP al blanco · velocidadKmH: para el tiempo de vuelo
// clases: categorías que puede atacar ("as"); las "aa" atacan cualquier aeronave
// coste/rearmeMin: lo que cuesta y tarda REPONER un misil en base aérea
// A qué dispara un antibuque: a lo que flota. Un submarino sumergido no le ofrece blanco.
const BARCOS = ["corbeta", "fragata", "destructor", "portaviones", "transporte", "suministro"];

export const AIR_WEAPONS = {
  // ---------- Aire-aire occidental ----------
  aim9: {
    id: "aim9", nombre: "AIM-9L Sidewinder", tipo: "aa", guia: "infrarroja",
    rangoKm: 18, pk: 0.7, danio: 55, velocidadKmH: 3000,
    coste: { money: 1200, supplies: 120 }, rearmeMin: 12,
  },
  aim7: {
    id: "aim7", nombre: "AIM-7M Sparrow", tipo: "aa", guia: "radar semiactivo",
    rangoKm: 45, pk: 0.45, danio: 65, velocidadKmH: 4400,
    coste: { money: 2200, supplies: 220 }, rearmeMin: 18,
  },
  aim120: {
    id: "aim120", nombre: "AIM-120C AMRAAM", tipo: "aa", guia: "radar activo",
    rangoKm: 105, pk: 0.6, danio: 70, velocidadKmH: 4900,
    coste: { money: 4500, supplies: 450 }, rearmeMin: 24,
  },
  aim9x: {
    id: "aim9x", nombre: "AIM-9X Sidewinder", tipo: "aa", guia: "infrarroja",
    rangoKm: 35, pk: 0.8, danio: 55, velocidadKmH: 3000,
    coste: { money: 2600, supplies: 260 }, rearmeMin: 14,
  },
  stinger: {
    id: "stinger", nombre: "AIM-92 Stinger", tipo: "aa", guia: "infrarroja",
    rangoKm: 8, pk: 0.55, danio: 40, velocidadKmH: 2400,
    coste: { money: 900, supplies: 90 }, rearmeMin: 10,
  },

  // ---------- Aire-aire oriental ----------
  r60: {
    id: "r60", nombre: "R-60 (AA-8 Aphid)", tipo: "aa", guia: "infrarroja",
    rangoKm: 8, pk: 0.55, danio: 40, velocidadKmH: 2900,
    coste: { money: 800, supplies: 80 }, rearmeMin: 10,
  },
  r23: {
    id: "r23", nombre: "R-23 (AA-7 Apex)", tipo: "aa", guia: "radar semiactivo",
    rangoKm: 35, pk: 0.4, danio: 60, velocidadKmH: 3000,
    coste: { money: 1900, supplies: 190 }, rearmeMin: 18,
  },
  r73: {
    id: "r73", nombre: "R-73 (AA-11 Archer)", tipo: "aa", guia: "infrarroja",
    rangoKm: 30, pk: 0.75, danio: 55, velocidadKmH: 3000,
    coste: { money: 2400, supplies: 240 }, rearmeMin: 14,
  },
  r27: {
    id: "r27", nombre: "R-27 (AA-10 Alamo)", tipo: "aa", guia: "radar semiactivo",
    rangoKm: 70, pk: 0.5, danio: 65, velocidadKmH: 4900,
    coste: { money: 3200, supplies: 320 }, rearmeMin: 20,
  },
  r77: {
    id: "r77", nombre: "R-77 (AA-12 Adder)", tipo: "aa", guia: "radar activo",
    rangoKm: 110, pk: 0.6, danio: 70, velocidadKmH: 4900,
    coste: { money: 4300, supplies: 430 }, rearmeMin: 24,
  },
  igla: {
    id: "igla", nombre: "Igla-V", tipo: "aa", guia: "infrarroja",
    rangoKm: 8, pk: 0.55, danio: 40, velocidadKmH: 2300,
    coste: { money: 800, supplies: 80 }, rearmeMin: 10,
  },

  // ---------- Aire-suelo occidental ----------
  agm65: {
    id: "agm65", nombre: "AGM-65 Maverick", tipo: "as", guia: "electroóptica",
    rangoKm: 25, pk: 0.8, danio: 45, velocidadKmH: 1150,
    clases: ["mbt", "cazatanques", "motorizada", "artilleria", "corbeta", "fragata", "destructor", "portaviones", "transporte"],
    coste: { money: 2500, supplies: 250 }, rearmeMin: 20,
  },
  agm88: {
    id: "agm88", nombre: "AGM-88 HARM", tipo: "as", guia: "antirradar",
    rangoKm: 100, pk: 0.7, danio: 60, velocidadKmH: 2300,
    clases: ["antiaereo"],
    coste: { money: 5000, supplies: 500 }, rearmeMin: 26,
  },
  gbu: {
    id: "gbu", nombre: "GBU-31 JDAM", tipo: "as", guia: "GPS",
    rangoKm: 25, pk: 0.85, danio: 35, velocidadKmH: 900,
    clases: ["infanteria", "motorizada", "artilleria", "antiaereo", "corbeta", "fragata", "destructor", "portaviones", "transporte"],
    coste: { money: 800, supplies: 160 }, rearmeMin: 12,
  },
  hellfireL: {
    id: "hellfireL", nombre: "AGM-114 Hellfire", tipo: "as", guia: "láser",
    rangoKm: 8, pk: 0.85, danio: 40, velocidadKmH: 1600,
    clases: ["mbt", "cazatanques", "motorizada", "artilleria", "infanteria", "corbeta", "transporte"],
    coste: { money: 1500, supplies: 150 }, rearmeMin: 8,
  },
  tow: {
    id: "tow", nombre: "BGM-71 TOW", tipo: "as", guia: "alámbrica",
    rangoKm: 4, pk: 0.75, danio: 35, velocidadKmH: 1100,
    clases: ["mbt", "cazatanques", "motorizada", "corbeta"],
    coste: { money: 900, supplies: 90 }, rearmeMin: 8,
  },

  // ---------- Torpedos antisubmarinos ----------
  // El torpedo corre unos 10 km; el resto del alcance es el helicóptero yendo a
  // soltarlo encima del contacto, que no se dibuja como un viaje aparte.
  mk54: {
    id: "mk54", nombre: "Torpedo Mk 54", tipo: "as", guia: "acústica",
    rangoKm: 60, pk: 0.7, danio: 45, velocidadKmH: 267,
    clases: ["submarino"],
    coste: { money: 2200, supplies: 220 }, rearmeMin: 25,
  },
  apr2: {
    id: "apr2", nombre: "Torpedo cohete APR-2", tipo: "as", guia: "acústica",
    rangoKm: 55, pk: 0.65, danio: 60, velocidadKmH: 270,
    clases: ["submarino"],
    coste: { money: 2600, supplies: 260 }, rearmeMin: 30,
  },

  // ---------- Antibuque de avión ----------
  // El alcance va recortado respecto al publicado: con la escala ×4 cruzarían medio
  // continente. Kh-31A y Kh-35 son los orientales.
  harpoon: {
    id: "harpoon", nombre: "AGM-84 Harpoon", tipo: "as", antibuque: true, guia: "radar activo",
    rangoKm: 120, pk: 0.75, danio: 80, velocidadKmH: 860,
    clases: BARCOS,
    coste: { money: 8000, supplies: 800 }, rearmeMin: 30,
  },
  jsm: {
    id: "jsm", nombre: "JSM", tipo: "as", antibuque: true, guia: "infrarroja",
    rangoKm: 110, pk: 0.75, danio: 75, velocidadKmH: 950,
    clases: BARCOS,
    coste: { money: 9000, supplies: 900 }, rearmeMin: 30,
  },
  lrasm: {
    id: "lrasm", nombre: "AGM-158C LRASM", tipo: "as", antibuque: true, guia: "radar pasivo",
    rangoKm: 200, pk: 0.8, danio: 130, velocidadKmH: 950,
    clases: BARCOS,
    coste: { money: 12000, supplies: 1200 }, rearmeMin: 40,
  },
  kh31a: {
    id: "kh31a", nombre: "Kh-31A", tipo: "as", antibuque: true, guia: "radar activo",
    rangoKm: 70, pk: 0.75, danio: 75, velocidadKmH: 2500,
    clases: BARCOS,
    coste: { money: 8000, supplies: 800 }, rearmeMin: 30,
  },
  kh35: {
    id: "kh35", nombre: "Kh-35", tipo: "as", antibuque: true, guia: "radar activo",
    rangoKm: 120, pk: 0.75, danio: 80, velocidadKmH: 900,
    clases: BARCOS,
    coste: { money: 8000, supplies: 800 }, rearmeMin: 30,
  },

  // ---------- Aire-suelo oriental ----------
  kh25: {
    id: "kh25", nombre: "Kh-25ML", tipo: "as", guia: "láser",
    rangoKm: 20, pk: 0.75, danio: 45, velocidadKmH: 1300,
    clases: ["mbt", "cazatanques", "motorizada", "artilleria", "corbeta", "fragata", "destructor", "portaviones", "transporte"],
    coste: { money: 2200, supplies: 220 }, rearmeMin: 20,
  },
  kh31p: {
    id: "kh31p", nombre: "Kh-31P", tipo: "as", guia: "antirradar",
    rangoKm: 110, pk: 0.7, danio: 60, velocidadKmH: 3200,
    clases: ["antiaereo"],
    coste: { money: 4800, supplies: 480 }, rearmeMin: 26,
  },
  kab: {
    id: "kab", nombre: "KAB-500S", tipo: "as", guia: "GPS",
    rangoKm: 20, pk: 0.8, danio: 35, velocidadKmH: 900,
    clases: ["infanteria", "motorizada", "artilleria", "antiaereo", "corbeta", "fragata", "destructor", "portaviones", "transporte"],
    coste: { money: 700, supplies: 140 }, rearmeMin: 12,
  },
  ataka: {
    id: "ataka", nombre: "9M120 Ataka", tipo: "as", guia: "radiocomando",
    rangoKm: 8, pk: 0.85, danio: 40, velocidadKmH: 1700,
    clases: ["mbt", "cazatanques", "motorizada", "artilleria", "infanteria", "corbeta", "transporte"],
    coste: { money: 1400, supplies: 140 }, rearmeMin: 8,
  },
  shturm: {
    id: "shturm", nombre: "9M114 Shturm", tipo: "as", guia: "radiocomando",
    rangoKm: 5, pk: 0.7, danio: 35, velocidadKmH: 1300,
    clases: ["mbt", "cazatanques", "motorizada", "corbeta"],
    coste: { money: 800, supplies: 80 }, rearmeMin: 8,
  },

  // ---------- Europa ----------
  magic2: {
    id: "magic2", nombre: "R.550 Magic 2", tipo: "aa", guia: "infrarroja",
    rangoKm: 15, pk: 0.65, danio: 55, velocidadKmH: 3300,
    coste: { money: 1100, supplies: 110 }, rearmeMin: 12,
  },
  super530: {
    id: "super530", nombre: "Super 530D", tipo: "aa", guia: "radar semiactivo",
    rangoKm: 40, pk: 0.45, danio: 65, velocidadKmH: 4900,
    coste: { money: 2100, supplies: 210 }, rearmeMin: 18,
  },
  // Un solo misil para cerca y para lejos: por eso el Rafale no lleva otro
  mica: {
    id: "mica", nombre: "MICA", tipo: "aa", guia: "radar activo o infrarroja",
    rangoKm: 60, pk: 0.65, danio: 65, velocidadKmH: 4900,
    coste: { money: 3400, supplies: 340 }, rearmeMin: 20,
  },
  // Lleva motor que respira aire y sigue empujando al final: es el de más alcance
  meteor: {
    id: "meteor", nombre: "Meteor", tipo: "aa", guia: "radar activo",
    rangoKm: 140, pk: 0.62, danio: 70, velocidadKmH: 4900,
    coste: { money: 5600, supplies: 560 }, rearmeMin: 26,
  },
  irist: {
    id: "irist", nombre: "IRIS-T", tipo: "aa", guia: "infrarroja",
    rangoKm: 25, pk: 0.8, danio: 55, velocidadKmH: 3600,
    coste: { money: 2600, supplies: 260 }, rearmeMin: 14,
  },
  mistral: {
    id: "mistral", nombre: "Mistral", tipo: "aa", guia: "infrarroja",
    rangoKm: 6, pk: 0.6, danio: 40, velocidadKmH: 2900,
    coste: { money: 900, supplies: 90 }, rearmeMin: 10,
  },
  bomba: {
    id: "bomba", nombre: "Bomba de 1.000 libras", tipo: "as", guia: "ninguna",
    rangoKm: 8, pk: 0.6, danio: 35, velocidadKmH: 900,
    clases: ["infanteria", "motorizada", "artilleria", "antiaereo", "corbeta", "fragata", "destructor", "portaviones", "transporte"],
    coste: { money: 350, supplies: 90 }, rearmeMin: 8,
  },
  paveway: {
    id: "paveway", nombre: "Paveway", tipo: "as", guia: "láser",
    rangoKm: 15, pk: 0.8, danio: 35, velocidadKmH: 900,
    clases: ["infanteria", "motorizada", "artilleria", "antiaereo", "corbeta", "fragata", "destructor", "portaviones", "transporte"],
    coste: { money: 750, supplies: 150 }, rearmeMin: 12,
  },
  hammer: {
    id: "hammer", nombre: "AASM Hammer", tipo: "as", guia: "GPS o láser",
    rangoKm: 35, pk: 0.85, danio: 35, velocidadKmH: 1000,
    clases: ["infanteria", "motorizada", "artilleria", "antiaereo", "corbeta", "fragata", "destructor", "portaviones", "transporte"],
    coste: { money: 1100, supplies: 170 }, rearmeMin: 14,
  },
  brimstone: {
    id: "brimstone", nombre: "Brimstone", tipo: "as", guia: "láser y radar",
    rangoKm: 20, pk: 0.85, danio: 40, velocidadKmH: 1600,
    clases: ["mbt", "cazatanques", "motorizada", "artilleria", "infanteria", "corbeta", "transporte"],
    coste: { money: 1900, supplies: 190 }, rearmeMin: 12,
  },
  alarm: {
    id: "alarm", nombre: "ALARM", tipo: "as", guia: "antirradar",
    rangoKm: 90, pk: 0.7, danio: 60, velocidadKmH: 2450,
    clases: ["antiaereo"],
    coste: { money: 4700, supplies: 470 }, rearmeMin: 26,
  },
  hot: {
    id: "hot", nombre: "HOT", tipo: "as", guia: "alámbrica",
    rangoKm: 4, pk: 0.75, danio: 35, velocidadKmH: 860,
    clases: ["mbt", "cazatanques", "motorizada", "corbeta"],
    coste: { money: 900, supplies: 90 }, rearmeMin: 8,
  },
  spike: {
    id: "spike", nombre: "Spike ER", tipo: "as", guia: "fibra óptica",
    rangoKm: 8, pk: 0.9, danio: 45, velocidadKmH: 650,
    clases: ["mbt", "cazatanques", "motorizada", "artilleria", "infanteria", "corbeta", "transporte"],
    coste: { money: 1700, supplies: 170 }, rearmeMin: 9,
  },
  mu90: {
    id: "mu90", nombre: "Torpedo MU90", tipo: "as", guia: "acústica",
    rangoKm: 60, pk: 0.7, danio: 50, velocidadKmH: 260,
    clases: ["submarino"],
    coste: { money: 2400, supplies: 240 }, rearmeMin: 26,
  },
  am39: {
    id: "am39", nombre: "AM39 Exocet", tipo: "as", antibuque: true, guia: "radar activo",
    rangoKm: 70, pk: 0.8, danio: 80, velocidadKmH: 1100,
    clases: BARCOS,
    coste: { money: 7500, supplies: 750 }, rearmeMin: 28,
  },
  rbs15: {
    id: "rbs15", nombre: "RBS 15", tipo: "as", antibuque: true, guia: "radar activo",
    rangoKm: 120, pk: 0.75, danio: 80, velocidadKmH: 1000,
    clases: BARCOS,
    coste: { money: 8000, supplies: 800 }, rearmeMin: 30,
  },
};

// ---- Cargas y sensores por variante ----
// velocidadKmH: velocidad máxima REAL del aparato, la que se muestra en su ficha.
//   NO es la que usa el motor para mover: el ritmo en el mapa lo fija `speed` en
//   js/data/units-data.js, a mano por categoría. No se puede derivar una de otra
//   con un divisor único porque el abanico real es demasiado ancho —un Apache
//   vuela a 293 km/h y un Su-27 a 2.500, 8,5 veces más—: al dividir ambos por la
//   misma constante el helicóptero acabaría más lento que un camión en un mapa
//   cuyas unidades de tierra van a 12-60. Misma idea que AIR_RANGE_SCALE: dato
//   real a la vista, escala de teatro por debajo.
// radarKm: alcance de DETECCIÓN de aeronaves (siempre > que sus misiles: ves
//   antes de poder disparar, que es la tensión del combate BVR).
// rcs: firma radar inversa, 0 = avión normal, 1 = invisible. RECORTA el alcance
//   al que TE detectan: quien te busca con radarKm te ve a radarKm × (1 − rcs).
//   Es la furtividad "de no ser visto", distinta de la de abajo.
// evasion: 0-1, resta efectividad al Pk de los misiles que ya te dispararon
//   (maniobra, contramedidas, señuelos). Es la furtividad "de no ser tocado".
// armas: { idArma: unidades } — configuración estándar del avión.
export const AIR_LOADOUTS = {
  // ---------- Cazas ----------
  "occ-1-caza": { // F-16A Block 15 — radar APG-66
    velocidadKmH: 2120, radarKm: 75, rcs: 0, evasion: 0.1,
    armas: { aim9: 4, agm65: 2 },
  },
  "occ-2-caza": { // F/A-18E Super Hornet — radar APG-73, firma algo reducida
    velocidadKmH: 1915, radarKm: 150, rcs: 0.15, evasion: 0.2,
    armas: { aim120: 4, aim9x: 2, agm65: 4, agm88: 2 },
  },
  "occ-3-caza": { // F-22 Raptor — APG-77 AESA, carga interna
    velocidadKmH: 2410, radarKm: 250, rcs: 0.8, evasion: 0.65,
    armas: { aim120: 6, aim9x: 2, gbu: 2 },
  },
  "occ-3-caza-f35": { // F-35A Lightning II — APG-81 AESA, configuración furtiva
    // Bahía INTERNA: 4 AMRAAM + 2 JDAM. Menos disparos que el Raptor (6 frente a
    // 10), pero es el único caza furtivo occidental que entra a por blindados y
    // baterías sin colgar nada por fuera. El "modo bestia" con pilones externos
    // no se modela: rompe la furtividad, que es justo lo que se compra aquí.
    velocidadKmH: 1930, radarKm: 200, rcs: 0.78, evasion: 0.6,
    armas: { aim120: 4, gbu: 2 },
  },
  "ori-1-caza": { // MiG-23ML — radar Sapfir-23
    velocidadKmH: 2500, radarKm: 55, rcs: 0, evasion: 0.05,
    armas: { r23: 2, r60: 4 },
  },
  "ori-2-caza": { // Su-27 — radar N001 (el Su-33 es su hermano embarcado)
    velocidadKmH: 2500, radarKm: 110, rcs: 0, evasion: 0.15,
    armas: { r27: 6, r73: 4, kh25: 2 },
  },
  "ori-3-caza": { // Su-57 — N036 Belka, carga interna
    velocidadKmH: 2600, radarKm: 240, rcs: 0.62, evasion: 0.42,
    armas: { r77: 4, r73: 2, kh31p: 2 },
  },

  "eur-1-caza": { // Mirage 2000C — radar RDI
    velocidadKmH: 2336, radarKm: 80, rcs: 0, evasion: 0.12,
    armas: { super530: 2, magic2: 2, paveway: 2 },
  },
  "eur-2-caza": { // Rafale M — radar RBE2; su defensa electrónica SPECTRA cuenta como evasión
    velocidadKmH: 1912, radarKm: 145, rcs: 0.15, evasion: 0.25,
    armas: { mica: 6, hammer: 4 },
  },
  "eur-3-caza": { // Gripen E — radar Raven; no es furtivo: vive de ver y tirar antes
    velocidadKmH: 2100, radarKm: 230, rcs: 0.3, evasion: 0.45,
    armas: { meteor: 5, irist: 2, hammer: 2 },
  },
  "eur-3-caza-tempest": { // GCAP Tempest — proyecto; cifras de juego, no publicadas
    velocidadKmH: 2100, radarKm: 230, rcs: 0.74, evasion: 0.55,
    armas: { meteor: 4, irist: 2, hammer: 2 },
  },

  // ---------- Bombarderos ----------
  "eur-1-bombardero": { velocidadKmH: 1040, radarKm: 60, rcs: 0, evasion: 0.08, armas: { bomba: 18 } }, // Vulcan
  "eur-2-bombardero": { velocidadKmH: 2300, radarKm: 80, rcs: 0, evasion: 0.2, armas: { paveway: 6, brimstone: 4, alarm: 2 } }, // Tornado GR4
  "eur-3-bombardero": { velocidadKmH: 1000, radarKm: 110, rcs: 0.84, evasion: 0.6, armas: { hammer: 12 } }, // dron del Rafale F5: bodega pequeña
  "occ-1-bombardero": { velocidadKmH: 1000, radarKm: 60, rcs: 0, evasion: 0.05, armas: { gbu: 12, agm65: 4 } }, // B-52G
  "occ-2-bombardero": { velocidadKmH: 1010, radarKm: 80, rcs: 0.82, evasion: 0.62, armas: { gbu: 16, agm88: 2 } }, // B-2 Spirit
  "occ-3-bombardero": { velocidadKmH: 1000, radarKm: 120, rcs: 0.88, evasion: 0.68, armas: { gbu: 16, agm88: 4, agm65: 4 } }, // B-21 Raider
  "ori-1-bombardero": { velocidadKmH: 1997, radarKm: 60, rcs: 0, evasion: 0.05, armas: { kab: 12, kh25: 4 } }, // Tu-22M2
  "ori-2-bombardero": { velocidadKmH: 2300, radarKm: 90, rcs: 0, evasion: 0.1, armas: { kab: 16, kh31p: 2 } }, // Tu-22M3
  "ori-3-bombardero": { velocidadKmH: 2220, radarKm: 130, rcs: 0.15, evasion: 0.22, armas: { kab: 16, kh31p: 4, kh25: 4 } }, // Tu-160M

  // ---------- Helicópteros de ataque ----------
  // Radar cortísimo: el mástil del Longbow ve blindados a ~8 km, no hace BVR.
  "occ-1-helicoptero": { velocidadKmH: 277, radarKm: 10, rcs: 0, evasion: 0.1, armas: { tow: 8 } },
  "occ-2-helicoptero": { velocidadKmH: 293, radarKm: 12, rcs: 0, evasion: 0.15, armas: { hellfireL: 16 } },
  "occ-3-helicoptero": { velocidadKmH: 300, radarKm: 16, rcs: 0.1, evasion: 0.25, armas: { hellfireL: 16, stinger: 2 } },
  "ori-1-helicoptero": { velocidadKmH: 335, radarKm: 8, rcs: 0, evasion: 0.1, armas: { shturm: 4 } },
  "ori-2-helicoptero": { velocidadKmH: 300, radarKm: 12, rcs: 0, evasion: 0.15, armas: { ataka: 16 } },
  "ori-3-helicoptero": { velocidadKmH: 300, radarKm: 16, rcs: 0.1, evasion: 0.25, armas: { ataka: 16, igla: 2 } },

  "eur-1-helicoptero": { velocidadKmH: 242, radarKm: 8, rcs: 0, evasion: 0.12, armas: { hot: 6 } }, // Bo 105 PAH-1
  "eur-2-helicoptero": { velocidadKmH: 290, radarKm: 12, rcs: 0, evasion: 0.2, armas: { spike: 8, mistral: 2 } }, // Tiger HAD
  "eur-3-helicoptero": { velocidadKmH: 290, radarKm: 16, rcs: 0.1, evasion: 0.28, armas: { spike: 8, mistral: 4 } }, // Tiger Mk III

  // ---------- Drones ----------
  "eur-1-drone": { velocidadKmH: 740, radarKm: 120, rcs: 0.2, evasion: 0.35, armas: {} }, // CL-289, a reacción
  "eur-2-drone": { velocidadKmH: 235, radarKm: 200, rcs: 0.2, evasion: 0.3, armas: {} },
  "eur-3-drone": { velocidadKmH: 500, radarKm: 300, rcs: 0.15, evasion: 0.3, armas: { brimstone: 4 } },
  // Los t1/t2 son recon puro (ver docs/MISSILES.md §4). Los t3 sí van armados
  // —MQ-9 Reaper y Orion lo están— y eso los hace también BLANCO válido: no
  // combaten en provincia, pero un caza enemigo puede derribarlos con misiles.
  "occ-1-drone": { velocidadKmH: 200, radarKm: 120, rcs: 0.2, evasion: 0.3, armas: {} },
  "occ-2-drone": { velocidadKmH: 217, radarKm: 200, rcs: 0.2, evasion: 0.3, armas: {} },
  "occ-3-drone": { velocidadKmH: 482, radarKm: 300, rcs: 0.25, evasion: 0.35, armas: { hellfireL: 4 } },
  "occ-3-drone-rq190": { // RQ-190 — UAV furtivo de penetración profunda
    // rcs 0.96: para un radar de caza es sencillamente invisible (el APG-77 del
    // Raptor lo cogería a 40 km, o sea encima). Solo las redes antiaéreas de
    // última generación con banda métrica lo ven, y aun así muy tarde: un S-400
    // lo detecta a ~260 km de los 1.400 km a los que ve un avión normal.
    // Sin armas: es un ojo, no un cazador.
    velocidadKmH: 900, radarKm: 420, rcs: 0.96, evasion: 0.7,
    armas: {},
  },
  "ori-1-drone": { velocidadKmH: 180, radarKm: 120, rcs: 0.2, evasion: 0.3, armas: {} },
  "ori-2-drone": { velocidadKmH: 150, radarKm: 200, rcs: 0.2, evasion: 0.3, armas: {} },
  "ori-3-drone": { velocidadKmH: 200, radarKm: 300, rcs: 0.25, evasion: 0.35, armas: { ataka: 4 } },

  // ---------- Los ojos de la flota ----------
  // Lo que ven en el mar está en sensors-data.js; aquí, el radar contra aviones.
  "occ-2-awacs": { velocidadKmH: 648, radarKm: 400, rcs: 0, evasion: 0.05, armas: {} }, // E-2D, AN/APY-9
  "ori-2-awacs": { velocidadKmH: 250, radarKm: 240, rcs: 0, evasion: 0.05, armas: {} }, // Ka-31, E-801M Oko
  "eur-2-awacs": { velocidadKmH: 309, radarKm: 280, rcs: 0, evasion: 0.05, armas: {} }, // Merlin Crowsnest
  "eur-2-helicoptero-asw": { velocidadKmH: 300, radarKm: 10, rcs: 0, evasion: 0.15, asw: true, armas: { mu90: 2 } }, // NH90 NFH
  "occ-2-helicoptero-asw": { velocidadKmH: 267, radarKm: 10, rcs: 0, evasion: 0.15, asw: true, armas: { mk54: 3 } }, // MH-60R
  "ori-2-helicoptero-asw": { velocidadKmH: 270, radarKm: 10, rcs: 0, evasion: 0.12, asw: true, armas: { apr2: 2 } }, // Ka-27PL

  // ---------- Alias legacy ----------
  // Ids planas de las partidas guardadas antes del roster de variantes
  // (docs/UNITS.md). Sin esto, un caza cargado de un guardado viejo se quedaría
  // sin radar ni armamento y el jugador no entendería por qué. Se les da la
  // dotación t1 occidental, coherente con su tier efectivo 1.
  caza: { velocidadKmH: 2120, radarKm: 75, rcs: 0, evasion: 0.1, armas: { aim9: 4, agm65: 2 } },
  bombardero: { velocidadKmH: 1000, radarKm: 60, rcs: 0, evasion: 0.05, armas: { gbu: 12, agm65: 4 } },
  helicoptero: { velocidadKmH: 293, radarKm: 10, rcs: 0, evasion: 0.1, armas: { tow: 8 } },
  drone: { velocidadKmH: 217, radarKm: 120, rcs: 0.2, evasion: 0.3, armas: {} },
};

// ---- Misiones y cargas por hueco ----
// Hasta aquí cada aparato volaba SIEMPRE con la dotación de AIR_LOADOUTS[tipo].armas:
// un F/A-18 salía con AMRAAM, Sidewinder, Maverick y HARM a la vez, pasara lo que
// pasara en el mapa. En la vida real el arma se elige en tierra, por misión, y esa
// elección es media batalla: el que sale cargado de HARM barre las baterías pero no
// defiende el cielo. Cada escuadrón lleva su propia carga en `u.carga`.
//
// plazas: cuántos disparos caben en total. Un disparo, un hueco: el peso real no se
//   modela porque el coste y el tiempo de rearme ya separan un Hellfire de un JDAM.
// compatibles: qué armas puede colgar ESE aparato, y solo esas.
// misiones: dotaciones de fábrica. La carga "mixta" no se escribe aquí, es la de
//   AIR_LOADOUTS[tipo].armas, que sigue siendo la que sale de la cadena de montaje.
//
// Un aparato sin entrada aquí (helicóptero de un arma sola, dron, ids legacy) no
// tiene nada que elegir y vuela con su dotación de siempre.
//
// Los furtivos solo llevan en `compatibles` lo que les cabe DENTRO: colgar nada por
// fuera les costaría la firma radar, y esa es justo la compra. La excepción se paga:
//
// porFuera: armas que no caben en la bodega. Con una montada, el aparato deja de ser
//   furtivo (RCS_POR_FUERA) y pierde el sobrevuelo libre: ver firmaDe.
// tope: cuántas de esa arma admite como mucho, aunque sobren huecos.
export const MISIONES = {
  mixta: {
    nombre: "Multipropósito",
    ayuda: "La dotación de fábrica: algo para cada cosa y nada de sobra para ninguna.",
  },
  aire: {
    nombre: "Antiaéreo",
    ayuda: "Todo el peso en misiles aire-aire: barre el cielo y no toca el suelo.",
  },
  sead: {
    nombre: "Antirradar (SEAD)",
    ayuda: "Misiles antirradiación para abrirle el paso al resto: apaga las baterías.",
  },
  mar: {
    nombre: "Hundir barcos",
    ayuda: "Misiles antibuque: disparan a los barcos desde muy lejos. No sirven contra tierra ni contra submarinos.",
  },
  tierra: {
    nombre: "Ataque a tierra",
    ayuda: "Bombas y misiles contra tropas, blindados y barcos. Apenas se defiende.",
  },
};

export const AIR_CARGAS = {
  // ---------- Cazas ----------
  "occ-1-caza": { // F-16A Block 15: sin AMRAAM ni HARM, no hace SEAD
    plazas: 6,
    compatibles: ["aim9", "agm65", "gbu"],
    misiones: {
      aire: { aim9: 6 },
      tierra: { gbu: 4, aim9: 2 },
    },
  },
  "occ-2-caza": { // F/A-18E: el multiusos de verdad, hace todas las misiones
    plazas: 12,
    compatibles: ["aim120", "aim9x", "agm65", "agm88", "harpoon", "gbu"],
    tope: { harpoon: 4 },
    misiones: {
      mar: { harpoon: 4, aim120: 2, aim9x: 2 },
      aire: { aim120: 8, aim9x: 4 },
      sead: { agm88: 4, aim120: 2, aim9x: 2 },
      tierra: { gbu: 4, aim120: 2, aim9x: 2 },
    },
  },
  "occ-3-caza": { // F-22: bahía interna, y no porta HARM
    plazas: 10,
    compatibles: ["aim120", "aim9x", "gbu"],
    misiones: {
      aire: { aim120: 8, aim9x: 2 },
      tierra: { gbu: 2, aim120: 4, aim9x: 2 },
    },
  },
  "occ-3-caza-f35": { // F-35A: seis huecos internos, ni uno más sin perder la firma
    plazas: 6,
    compatibles: ["aim120", "jsm", "lrasm", "gbu"],
    porFuera: ["lrasm"], // el JSM cabe dentro; el LRASM, no
    tope: { jsm: 2, lrasm: 2 },
    misiones: {
      mar: { jsm: 2, aim120: 2 },
      aire: { aim120: 6 },
      tierra: { gbu: 4, aim120: 2 },
    },
  },
  "ori-1-caza": { // MiG-23ML: su dotación de fábrica ya es aire-aire pura
    plazas: 6,
    compatibles: ["r23", "r60", "kh25"],
    misiones: {
      tierra: { kh25: 2, r60: 4 },
    },
  },
  "ori-2-caza": { // Su-27 (licencia: el ataque a tierra es cosa del Su-30/35)
    plazas: 12,
    compatibles: ["r27", "r73", "kh25", "kh31p", "kh31a", "kab"],
    tope: { kh31a: 4 },
    misiones: {
      mar: { kh31a: 4, r27: 2, r73: 4 },
      aire: { r27: 8, r73: 4 },
      sead: { kh31p: 4, r27: 2, r73: 4 },
      tierra: { kab: 4, r27: 2, r73: 4 },
    },
  },
  "ori-3-caza": { // Su-57: carga interna
    plazas: 8,
    compatibles: ["r77", "r73", "kh31p", "kh35", "kab"],
    tope: { kh35: 2 },
    misiones: {
      mar: { kh35: 2, r77: 2, r73: 2 },
      aire: { r77: 6, r73: 2 },
      sead: { kh31p: 4, r77: 2, r73: 2 },
      tierra: { kab: 4, r77: 2, r73: 2 },
    },
  },

  "eur-1-caza": { // Mirage 2000C
    plazas: 6,
    compatibles: ["super530", "magic2", "paveway"],
    tope: { super530: 2 },
    misiones: {
      aire: { super530: 2, magic2: 4 },
      tierra: { paveway: 4, magic2: 2 },
    },
  },
  "eur-2-caza": { // Rafale M: hace de todo menos cazar radares, que no lleva arma para eso
    plazas: 10,
    compatibles: ["mica", "hammer", "am39"],
    tope: { mica: 8, am39: 2 },
    misiones: {
      mar: { am39: 2, mica: 6 },
      aire: { mica: 8 },
      tierra: { hammer: 6, mica: 4 },
    },
  },
  "eur-3-caza": { // Gripen E
    plazas: 9,
    compatibles: ["meteor", "irist", "hammer", "rbs15"],
    tope: { meteor: 7, rbs15: 2 },
    misiones: {
      mar: { rbs15: 2, meteor: 3, irist: 2 },
      aire: { meteor: 7, irist: 2 },
      tierra: { hammer: 4, meteor: 3, irist: 2 },
    },
  },
  "eur-3-caza-tempest": { // bodega interna
    plazas: 8,
    compatibles: ["meteor", "irist", "hammer"],
    misiones: {
      aire: { meteor: 6, irist: 2 },
      tierra: { hammer: 4, meteor: 2, irist: 2 },
    },
  },

  // ---------- Bombarderos ----------
  "eur-2-bombardero": { // Tornado GR4
    plazas: 14,
    compatibles: ["paveway", "brimstone", "alarm"],
    tope: { alarm: 6 },
    misiones: {
      tierra: { paveway: 8, brimstone: 6 },
      sead: { alarm: 6, paveway: 4 },
    },
  },
  // Ninguno lleva aire-aire: un bombardero no se defiende, se escolta.
  "occ-1-bombardero": { // B-52G
    plazas: 16,
    compatibles: ["gbu", "agm65"],
    misiones: { tierra: { gbu: 16 } },
  },
  "occ-2-bombardero": { // B-2 Spirit
    plazas: 18,
    compatibles: ["gbu", "agm88"],
    misiones: {
      tierra: { gbu: 18 },
      sead: { agm88: 4, gbu: 12 },
    },
  },
  "occ-3-bombardero": { // B-21 Raider
    plazas: 24,
    compatibles: ["gbu", "agm88", "agm65"],
    misiones: {
      tierra: { gbu: 24 },
      sead: { agm88: 8, gbu: 8 },
    },
  },
  "ori-1-bombardero": { // Tu-22M2
    plazas: 16,
    compatibles: ["kab", "kh25"],
    misiones: { tierra: { kab: 16 } },
  },
  "ori-2-bombardero": { // Tu-22M3
    plazas: 18,
    compatibles: ["kab", "kh31p", "kh25"],
    misiones: {
      tierra: { kab: 18 },
      sead: { kh31p: 6, kab: 8 },
    },
  },
  "ori-3-bombardero": { // Tu-160M
    plazas: 24,
    compatibles: ["kab", "kh31p", "kh25"],
    misiones: {
      tierra: { kab: 24 },
      sead: { kh31p: 8, kab: 8 },
    },
  },

  // ---------- Helicópteros ----------
  // Solo los t3 tienen algo que elegir: los demás llevan un arma y nada más.
  "occ-3-helicoptero": { // AH-64E: hasta 4 Stinger, el resto Hellfire
    plazas: 18,
    compatibles: ["hellfireL", "stinger"],
    misiones: {
      aire: { stinger: 4, hellfireL: 8 },
      tierra: { hellfireL: 18 },
    },
  },
  "ori-3-helicoptero": { // Ka-52
    plazas: 18,
    compatibles: ["ataka", "igla"],
    misiones: {
      aire: { igla: 4, ataka: 8 },
      tierra: { ataka: 18 },
    },
  },
};

// Firma radar que le queda a un furtivo con armas colgadas por fuera
const RCS_POR_FUERA = 0.15;

// Firma radar de ESTA ficha, no de su modelo: la recorta lo que lleve por fuera.
// Vive aquí, y no en air-combat.js, porque movement.js también la necesita.
export function firmaDe(u) {
  const rcs = AIR_LOADOUTS[u?.type]?.rcs || 0;
  const fuera = AIR_CARGAS[u?.type]?.porFuera;
  if (fuera && u.carga && fuera.some((id) => u.carga.armas[id])) return Math.min(rcs, RCS_POR_FUERA);
  return rcs;
}

// Evasión de las unidades de SUPERFICIE frente a un misil aire-suelo. La
// infantería dispersa y camuflada es sorprendentemente difícil de acertar; el
// antiaéreo lo es porque se defiende solo (y por eso existen los antirradar).
export const GROUND_EVASION = {
  infanteria: 0.25,
  motorizada: 0.15,
  mbt: 0.1,
  cazatanques: 0.15,
  artilleria: 0.1,
  antiaereo: 0.35,
  // Navales: blancos grandes pero con defensa antiaérea propia
  corbeta: 0.2, fragata: 0.25, destructor: 0.3, submarino: 0.15,
  portaviones: 0.3, transporte: 0.1,
};

// Alcance de reacción del ANTIAÉREO enemigo (km). Si disparas aire-suelo desde
// dentro de esta burbuja, la batería te dispara de vuelta: es lo que obliga a
// suprimir las defensas con HARM/Kh-31P antes de meter la aviación de ataque.
// Cifras del sistema real de cada variante (Vulcan/Shilka son cañones, de ahí
// los 5 km; el S-400 se recorta respecto a su cifra teórica por jugabilidad).
export const SAM_RANGE_KM = {
  "occ-1-antiaereo": 5, // M163 Vulcan
  "occ-2-antiaereo": 70, // MIM-104 Patriot
  "occ-3-antiaereo": 120, // Patriot PAC-3
  "ori-1-antiaereo": 5, // ZSU-23-4 Shilka
  "ori-2-antiaereo": 45, // 9K37 Buk
  "ori-3-antiaereo": 200, // S-400 Triumf
  "eur-1-antiaereo": 5, // Gepard
  "eur-2-antiaereo": 40, // IRIS-T SLM
  "eur-3-antiaereo": 150, // SAMP/T NG
  antiaereo: 5, // alias legacy
};

// Probabilidad de que una batería antiaérea acierte al avión que la ataca, y
// daño que le hace. Es la penalización por volar sobre defensas activas.
export const SAM_PK = 0.35;
// El IRIS-T llega menos lejos que el Patriot y el Buk y a cambio falla menos.
export const SAM_PK_POR_TIPO = { "eur-2-antiaereo": 0.45, "eur-3-antiaereo": 0.38 };
export const SAM_DAMAGE = 45;

// Un blanco a quemarropa no da tiempo de reacción; al límite de la envolvente el
// misil llega sin energía. Multiplicadores sobre el Pk base según la distancia
// normalizada al alcance del arma (0 = pegado, 1 = alcance máximo).
export const PK_RANGE_CURVE = [
  { hasta: 0.35, mult: 1.0 },
  { hasta: 0.6, mult: 0.9 },
  { hasta: 0.8, mult: 0.72 },
  { hasta: 1.0, mult: 0.5 },
];

// Bonus de Pk por nivel de veteranía del piloto (docs/UNITS.md)
export const PK_VET_BONUS = 0.05;

// ---- Radares de VIGILANCIA terrestres (distinto del alcance de tiro) ----
// El antiaéreo no solo dispara: vigila, y su radar alimenta la imagen táctica de
// todo su bando (enlace de datos). Es el contrapeso a la furtividad, porque un
// radar terrestre grande en banda métrica ve lo que ningún radar de caza puede.
//   km: alcance de detección contra un avión SIN furtividad.
//   antiStealth: cuánto anula la furtividad del blanco, 0 = nada (como un caza),
//     1 = la ignora por completo. Alcance real = km × (1 − rcs × (1 − antiStealth)).
// Los t1 son cañones con mira óptica: ni radar de vigilancia ni nada parecido.
export const SAM_RADAR = {
  "occ-1-antiaereo": { km: 30, antiStealth: 0 }, // M163 Vulcan
  "occ-2-antiaereo": { km: 150, antiStealth: 0.05 }, // MIM-104 Patriot
  "occ-3-antiaereo": { km: 250, antiStealth: 0.14 }, // Patriot PAC-3 + red de sensores
  "ori-1-antiaereo": { km: 30, antiStealth: 0 }, // ZSU-23-4 Shilka
  "ori-2-antiaereo": { km: 160, antiStealth: 0.05 }, // 9K37 Buk
  "ori-3-antiaereo": { km: 350, antiStealth: 0.15 }, // S-400 con acompañamiento métrico
  "eur-1-antiaereo": { km: 40, antiStealth: 0 }, // Gepard: el único de los tres con radar de búsqueda propio
  "eur-2-antiaereo": { km: 140, antiStealth: 0.05 }, // IRIS-T SLM
  "eur-3-antiaereo": { km: 300, antiStealth: 0.14 }, // SAMP/T NG
  antiaereo: { km: 30, antiStealth: 0 }, // alias legacy
};

// ---- Defensa antiaérea de los BUQUES ----
//
// Hasta aquí el único que reaccionaba al avión era el `antiaereo` terrestre, y
// además ningún arma aérea llevaba categorías navales en su lista de blancos: un
// avión sencillamente NO podía atacar a un barco. Ahora sí, y cada buque se
// defiende solo, con su propio nivel.
//
// Cuatro cifras por buque, y cada una hace un trabajo distinto:
//   km          alcance al que engancha al avión atacante.
//   pk          probabilidad de tocarlo. Es su misil de zona.
//   ciws        probabilidad de DERRIBAR un misil que ya viene hacia él. Es la
//               última barrera: Phalanx, Kashtan, ESSM. Un destructor moderno
//               intercepta más de la mitad de lo que le lanzan; un transporte,
//               casi nada.
//   antiStealth cuánto anula la furtividad del atacante. Casi todos van a 0, que
//               es lo que hace del B-2 y del F-35 las llaves para abrir un grupo
//               de combate: el buque no los ve venir y no dispara.
//
// El reparto por clase es el de la realidad, no una escala plana:
//   · DESTRUCTOR: el arma antiaérea de la flota. Aegis occidental contra S-300F
//     oriental — Occidente acierta más, Oriente llega más lejos.
//   · FRAGATA: escolta de zona, la mitad de todo.
//   · CORBETA: solo autodefensa de punto, pero su CIWS no es malo.
//   · PORTAVIONES: se defiende POCO por sí mismo (alcance 25 km) y mucho con
//     CIWS. No es un error: un portaviones sin escolta es carne, y esa es
//     exactamente la lección que tiene que enseñar el juego.
//   · TRANSPORTE: casi indefenso.
//   · SUBMARINO: CERO. Sumergido no dispara a aviones, y en superficie tampoco.
//     Es su gran vulnerabilidad y el motivo de que la aviación antisubmarina
//     exista.
const NAVAL_AA_BASE = {
  destructor:  { km: 140, pk: 0.45, ciws: 0.55, antiStealth: 0.06 },
  fragata:     { km: 55,  pk: 0.32, ciws: 0.40, antiStealth: 0.02 },
  corbeta:     { km: 18,  pk: 0.22, ciws: 0.35, antiStealth: 0 },
  portaviones: { km: 25,  pk: 0.20, ciws: 0.50, antiStealth: 0.03 },
  transporte:  { km: 8,   pk: 0.10, ciws: 0.12, antiStealth: 0 },
  suministro:  { km: 8,   pk: 0.10, ciws: 0.30, antiStealth: 0 }, // Phalanx y Sea Sparrow, nada más
  submarino:   { km: 0,   pk: 0,    ciws: 0,    antiStealth: 0 },
};

// Occidente acierta más (Aegis y el enlace de datos entre buques); Oriente llega
// más lejos (S-300F). Es el mismo idioma que ya usa el roster naval: distinto
// carácter, no "uno mejor".
const NAVAL_AA_DOCTRINE = {
  occidental: { km: 0.9, pk: 1.15, ciws: 1.2 },
  oriental:   { km: 1.25, pk: 0.95, ciws: 0.9 },
  europea:    { km: 1.05, pk: 1.08, ciws: 1 }, // Aster: ni la que más acierta ni la que más lejos llega
};

// Un Shilka de los 80 no es un PAC-3. El alcance es lo que más salta por tier
// porque es lo que más cambió de verdad entre generaciones.
const NAVAL_AA_TIER = {
  1: { km: 0.35, pk: 0.7, ciws: 0.6 },
  2: { km: 1, pk: 1, ciws: 1 },
  3: { km: 1.7, pk: 1.2, ciws: 1.25 },
};

export const NAVAL_AA = {};
for (const doc of Object.keys(NAVAL_AA_DOCTRINE)) {
  for (let t = 1; t <= 3; t++) {
    for (const [cat, b] of Object.entries(NAVAL_AA_BASE)) {
      const d = NAVAL_AA_DOCTRINE[doc];
      const s = NAVAL_AA_TIER[t];
      NAVAL_AA[`${prefijo(doc)}-${t}-${cat}`] = {
        km: Math.round(b.km * d.km * s.km),
        pk: Math.min(0.85, +(b.pk * d.pk * s.pk).toFixed(3)),
        ciws: Math.min(0.85, +(b.ciws * d.ciws * s.ciws).toFixed(3)),
        antiStealth: b.antiStealth,
      };
    }
  }
}

// Daño que le hace al avión el misil de un buque. Menos que el del antiaéreo
// terrestre dedicado (SAM_DAMAGE 45): el barco tiene que repartir entre defensa
// aérea, antibuque y antisubmarina, y su misil de zona no es un Patriot.
export const NAVAL_AA_DAMAGE = 38;

// ---- Aviación embarcada ----

// Una ficha del juego NO es un avión: es un ESCUADRÓN. Esto no era visible en
// ningún sitio hasta que hubo que contar la cubierta de un portaviones, donde la
// cifra que todo el mundo conoce es la de aeronaves ("el Nimitz lleva unos 50"),
// no la de fichas. Diez aparatos el escuadrón de caza o de bombardeo; cinco el de
// helicópteros o drones, que vuelan en destacamentos más pequeños.
//
// Solo se usa para medir la cubierta. El combate sigue resolviéndose por ficha:
// meter el número de aparatos en la fórmula sería rehacer todo el equilibrio
// aéreo para contar lo mismo dos veces.
export const SQUADRON_AIRCRAFT = { caza: 10, bombardero: 10, helicoptero: 5, drone: 5, awacs: 5 };

// Aeronaves que caben en cada portaviones, no fichas. La asimetría es real: los
// portaviones soviéticos/rusos nunca llevaron un ala aérea comparable a la
// estadounidense (el Kiev era un crucero portaaeronaves de despegue vertical).
//
// Antes esto contaba FICHAS (3, 4, 6 / 2, 3, 5). Al pasar a aeronaves, un Kitty
// Hawk admite 4 escuadrones de caza en vez de 3 y un Nimitz 5 en vez de 4; y como
// un destacamento de drones ocupa la mitad, el ala se puede repartir: 4 cazas y 2
// drones en el Nimitz, por ejemplo. Ningún guardado se rompe, porque la cubierta
// solo crece.
export const CARRIER_CAPACITY = {
  "occ-1-portaviones": 40, // USS Kitty Hawk
  "occ-2-portaviones": 50, // USS Nimitz
  "occ-3-portaviones": 60, // USS Gerald R. Ford
  "ori-1-portaviones": 20, // Kiev (Proy. 1143)
  "ori-2-portaviones": 30, // Kuznetsov (Proy. 11435)
  "ori-3-portaviones": 50, // Shtorm (Proy. 23000)
  "eur-1-portaviones": 30, // São Paulo (ex Foch)
  "eur-2-portaviones": 40, // Charles de Gaulle
  "eur-3-portaviones": 50, // France Libre
  portaviones: 40, // alias legacy
};

// Aparatos con tren, gancho y plegado de alas para operar desde cubierta.
// Occidente: el Super Hornet ES el caza embarcado de la US Navy y el F-35 tiene
// su variante C de portaviones. Oriente: el Su-33 es el Su-27 navalizado que
// voló desde el Kuznetsov, y el Orion es el UAV de la casa.
// CONCESIÓN DE JUEGO: el Su-57 no tiene variante naval real (el caza embarcado
// ruso es el MiG-29K); se admite para que el bando oriental tenga un furtivo
// embarcado y la simetría del sistema se sostenga.
export const CARRIER_CAPABLE = new Set([
  "occ-2-caza", // F/A-18E Super Hornet
  "occ-3-caza-f35", // F-35 (variante C)
  "occ-3-drone-rq190", // RQ-190
  "ori-2-caza", // Su-27 → Su-33
  "ori-3-caza", // Su-57 (concesión, ver arriba)
  "ori-3-drone", // Orion
  "eur-2-caza", // Rafale M
  "eur-3-bombardero", // dron del Rafale F5 (concesión: Francia aún no ha decidido una versión naval)
  "eur-2-awacs", "eur-2-helicoptero-asw", // Merlin Crowsnest y NH90
  "occ-2-awacs", "ori-2-awacs", // E-2D Hawkeye y Ka-31
  "occ-2-helicoptero-asw", "ori-2-helicoptero-asw", // MH-60R y Ka-27
]);

// Rearme: en provincia propia con base aérea, o a bordo de un portaviones propio
// (para eso lleva pañoles). En ambos casos, con el aparato detenido.
export const REARM_MIN_AEROBASE = 1;

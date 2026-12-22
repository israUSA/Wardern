// Roster naval de Wardern, balanceado por el agente naval (docs/NAVAL.md).
// 54 variantes: 6 categorías × 3 doctrinas × 3 tiers (las europeas se derivan al final). El motor lee este schema tal cual
// (ALL_UNITS en js/engine/state.js; recruitment/movimiento en economy.js y movement.js).
// Convenciones heredadas del roster terrestre (docs/UNITS.md):
//  - hp = 100 SIEMPRE: el motor instancia a 100 HP y retira con HP < 30; la fragilidad
//    se expresa con la matriz `defense` (daño ×= 20/(20 + def)).
//  - Escalado por tier: t1 ≈ 0.9× stats / 0.7× coste · t2 = ancla · t3 ≈ 1.25× stats / 1.5× coste.
//  - `minPortLevel` = nivel de Puerto (BUILDINGS.puerto) exigido para reclutar (t1=1, t2=2, t3=3).
//  - `capacity` (solo transporte): unidades terrestres que puede embarcar.
//  - 16 claves en attack/defense: 10 terrestres/aéreas + 6 navales. AA naval 15–25 y
//    bombardeo de costa 8–18 (ancla t2); el transporte es excepción a propósito (inofensivo).
// Sabor de doctrina: occidental +1 AA, +2 velocidad, +1 defensa antisubmarino;
// oriental +1 ataque antibuque y -1 velocidad. Costes identicos entre doctrinas.
//
// En el mar OCCIDENTE AGUANTA MAS, justo al reves que en tierra, y con motivo: la
// marina sovietica se construyo alrededor del misil antibuque pesado sobre cascos
// mas pequenos, y la occidental alrededor de cascos grandes y supervivientes. El
// contrapeso oriental es su +1 de ataque antibuque, que ya estaba aqui.
//
// Margen de HP por clase, deliberadamente distinto en cada una:
//   portaviones +10 % - destructor +5 % - fragata +4 % - corbeta y transporte +3 %
//   submarino -2 %: el UNICO donde manda Oriente. Es su arma naval fuerte de
//   verdad (Akula, Alfa, hoy los Yasen) y dejarlo sin nada seria mentir.
export const NAVAL_CATEGORIES = [
  { id: "corbeta", name: "Corbeta" },
  { id: "fragata", name: "Fragata" },
  { id: "destructor", name: "Destructor" },
  { id: "submarino", name: "Submarino" },
  { id: "portaviones", name: "Portaviones" },
  { id: "suministro", name: "Buque de suministros" },
];
// El transporte ya no se recluta: la tropa se embarca sola en su puerto (docs/
// NAVAL.md §Mecánicas, punto 5). Sus fichas siguen abajo, marcadas `legacy`, porque son
// el perfil con el que pelea la tropa mientras cruza el mar (combatDef) y para
// cargar partidas viejas.
export const SEALIFT_CATEGORY = { id: "transporte", name: "Transporte" };
export const NAVAL_UNITS = {
  "occ-1-corbeta": {
    id: "occ-1-corbeta", doctrine: "occidental", tier: 1, category: "corbeta",
    name: "USS Cyclone", icon: "corbeta",
    cost: { money: 28000, supplies: 2800, manpower: 350, fuel: 7000 },
    buildHours: 43, hp: 83, speed: 62, minPortLevel: 1,
    attack: { infanteria: 7, motorizada: 8, mbt: 7, cazatanques: 7, artilleria: 8, antiaereo: 7, caza: 15, bombardero: 15, helicoptero: 15, drone: 17, corbeta: 9, fragata: 6, destructor: 5, submarino: 14, portaviones: 4, transporte: 11 },
    defense: { infanteria: 6, motorizada: 6, mbt: 6, cazatanques: 6, artilleria: 7, antiaereo: 5, caza: 9, bombardero: 11, helicoptero: 9, drone: 9, corbeta: 9, fragata: 7, destructor: 5, submarino: 12, portaviones: 9, transporte: 13 },
  },
  "occ-1-fragata": {
    id: "occ-1-fragata", doctrine: "occidental", tier: 1, category: "fragata",
    name: "USS Knox", icon: "fragata",
    cost: { money: 49000, supplies: 4900, manpower: 550, fuel: 12500 },
    buildHours: 54, hp: 138, speed: 57, minPortLevel: 1,
    attack: { infanteria: 9, motorizada: 9, mbt: 9, cazatanques: 9, artilleria: 10, antiaereo: 9, caza: 17, bombardero: 16, helicoptero: 18, drone: 19, corbeta: 14, fragata: 9, destructor: 7, submarino: 11, portaviones: 7, transporte: 13 },
    defense: { infanteria: 7, motorizada: 7, mbt: 7, cazatanques: 7, artilleria: 7, antiaereo: 6, caza: 8, bombardero: 8, helicoptero: 8, drone: 8, corbeta: 11, fragata: 10, destructor: 11, submarino: 8, portaviones: 7, transporte: 13 },
  },
  "occ-1-destructor": {
    id: "occ-1-destructor", doctrine: "occidental", tier: 1, category: "destructor",
    name: "USS Spruance", icon: "destructor",
    cost: { money: 77000, supplies: 7700, manpower: 700, fuel: 19500 },
    buildHours: 65, hp: 202, speed: 57, minPortLevel: 1,
    attack: { infanteria: 13, motorizada: 14, mbt: 13, cazatanques: 13, artilleria: 14, antiaereo: 13, caza: 21, bombardero: 19, helicoptero: 22, drone: 23, corbeta: 20, fragata: 13, destructor: 11, submarino: 22, portaviones: 11, transporte: 18 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 9, antiaereo: 7, caza: 11, bombardero: 11, helicoptero: 11, drone: 11, corbeta: 13, fragata: 12, destructor: 11, submarino: 17, portaviones: 12, transporte: 14 },
  },
  "occ-1-submarino": {
    id: "occ-1-submarino", doctrine: "occidental", tier: 1, category: "submarino",
    name: "USS Los Angeles", icon: "submarino",
    cost: { money: 91000, supplies: 9100, manpower: 500, fuel: 23000 },
    buildHours: 76, hp: 108, speed: 47, minPortLevel: 1,
    attack: { infanteria: 9, motorizada: 9, mbt: 7, cazatanques: 7, artilleria: 8, antiaereo: 7, caza: 15, bombardero: 15, helicoptero: 15, drone: 15, corbeta: 9, fragata: 20, destructor: 7, submarino: 9, portaviones: 27, transporte: 23 },
    defense: { infanteria: 5, motorizada: 5, mbt: 5, cazatanques: 5, artilleria: 5, antiaereo: 5, caza: 11, bombardero: 11, helicoptero: 11, drone: 11, corbeta: 9, fragata: 9, destructor: 5, submarino: 10, portaviones: 13, transporte: 14 },
  },
  "occ-1-portaviones": {
    id: "occ-1-portaviones", doctrine: "occidental", tier: 1, category: "portaviones",
    name: "USS Kitty Hawk", icon: "portaviones",
    cost: { money: 245000, supplies: 24500, manpower: 2100, fuel: 61000 },
    buildHours: 108, hp: 413, speed: 52, minPortLevel: 1,
    attack: { infanteria: 14, motorizada: 14, mbt: 11, cazatanques: 11, artilleria: 13, antiaereo: 9, caza: 21, bombardero: 19, helicoptero: 23, drone: 23, corbeta: 18, fragata: 20, destructor: 14, submarino: 7, portaviones: 11, transporte: 22 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 8, antiaereo: 7, caza: 9, bombardero: 9, helicoptero: 9, drone: 11, corbeta: 14, fragata: 13, destructor: 12, submarino: 6, portaviones: 11, transporte: 14 },
  },
  "occ-1-transporte": {
    id: "occ-1-transporte", doctrine: "occidental", tier: 1, category: "transporte", legacy: true,
    name: "USS Newport", icon: "transporte",
    cost: { money: 42000, supplies: 4200, manpower: 850, fuel: 10500 },
    buildHours: 54, hp: 147, speed: 47, minPortLevel: 1, capacity: 3,
    attack: { infanteria: 3, motorizada: 4, mbt: 3, cazatanques: 3, artilleria: 4, antiaereo: 3, caza: 15, bombardero: 15, helicoptero: 15, drone: 15, corbeta: 4, fragata: 4, destructor: 3, submarino: 4, portaviones: 2, transporte: 4 },
    defense: { infanteria: 5, motorizada: 5, mbt: 5, cazatanques: 5, artilleria: 5, antiaereo: 5, caza: 8, bombardero: 9, helicoptero: 8, drone: 9, corbeta: 7, fragata: 6, destructor: 5, submarino: 7, portaviones: 7, transporte: 7 },
  },
  "occ-2-corbeta": {
    id: "occ-2-corbeta", doctrine: "occidental", tier: 2, category: "corbeta",
    name: "USS Independence (LCS)", icon: "corbeta",
    cost: { money: 40000, supplies: 4000, manpower: 500, fuel: 10000 },
    buildHours: 48, hp: 92, speed: 62, minPortLevel: 2,
    attack: { infanteria: 8, motorizada: 9, mbt: 8, cazatanques: 8, artilleria: 9, antiaereo: 8, caza: 16, bombardero: 16, helicoptero: 17, drone: 19, corbeta: 10, fragata: 7, destructor: 5, submarino: 16, portaviones: 4, transporte: 12 },
    defense: { infanteria: 7, motorizada: 7, mbt: 7, cazatanques: 7, artilleria: 8, antiaereo: 6, caza: 10, bombardero: 12, helicoptero: 10, drone: 10, corbeta: 10, fragata: 8, destructor: 6, submarino: 13, portaviones: 10, transporte: 14 },
  },
  "occ-2-fragata": {
    id: "occ-2-fragata", doctrine: "occidental", tier: 2, category: "fragata",
    name: "USS Oliver Hazard Perry", icon: "fragata",
    cost: { money: 70000, supplies: 7000, manpower: 800, fuel: 17500 },
    buildHours: 60, hp: 153, speed: 57, minPortLevel: 2,
    attack: { infanteria: 10, motorizada: 10, mbt: 10, cazatanques: 10, artilleria: 11, antiaereo: 10, caza: 19, bombardero: 18, helicoptero: 20, drone: 21, corbeta: 16, fragata: 10, destructor: 8, submarino: 12, portaviones: 8, transporte: 14 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 8, antiaereo: 7, caza: 9, bombardero: 9, helicoptero: 9, drone: 9, corbeta: 12, fragata: 11, destructor: 12, submarino: 9, portaviones: 8, transporte: 14 },
  },
  "occ-2-destructor": {
    id: "occ-2-destructor", doctrine: "occidental", tier: 2, category: "destructor",
    name: "USS Arleigh Burke", icon: "destructor",
    cost: { money: 110000, supplies: 11000, manpower: 1000, fuel: 27500 },
    buildHours: 72, hp: 224, speed: 57, minPortLevel: 2,
    attack: { infanteria: 14, motorizada: 15, mbt: 14, cazatanques: 14, artilleria: 15, antiaereo: 14, caza: 23, bombardero: 21, helicoptero: 24, drone: 25, corbeta: 22, fragata: 14, destructor: 12, submarino: 24, portaviones: 12, transporte: 20 },
    defense: { infanteria: 9, motorizada: 9, mbt: 9, cazatanques: 9, artilleria: 10, antiaereo: 8, caza: 12, bombardero: 12, helicoptero: 12, drone: 12, corbeta: 14, fragata: 13, destructor: 12, submarino: 19, portaviones: 13, transporte: 16 },
  },
  "occ-2-submarino": {
    id: "occ-2-submarino", doctrine: "occidental", tier: 2, category: "submarino",
    name: "USS Virginia", icon: "submarino",
    cost: { money: 130000, supplies: 13000, manpower: 700, fuel: 32500 },
    buildHours: 84, hp: 120, speed: 47, minPortLevel: 2,
    attack: { infanteria: 10, motorizada: 10, mbt: 8, cazatanques: 8, artilleria: 9, antiaereo: 8, caza: 16, bombardero: 16, helicoptero: 16, drone: 16, corbeta: 10, fragata: 22, destructor: 8, submarino: 10, portaviones: 30, transporte: 26 },
    defense: { infanteria: 6, motorizada: 6, mbt: 6, cazatanques: 6, artilleria: 6, antiaereo: 5, caza: 12, bombardero: 12, helicoptero: 12, drone: 12, corbeta: 10, fragata: 10, destructor: 6, submarino: 11, portaviones: 14, transporte: 16 },
  },
  "occ-2-portaviones": {
    id: "occ-2-portaviones", doctrine: "occidental", tier: 2, category: "portaviones",
    name: "USS Nimitz", icon: "portaviones",
    cost: { money: 350000, supplies: 35000, manpower: 3000, fuel: 87500 },
    buildHours: 120, hp: 459, speed: 52, minPortLevel: 2,
    attack: { infanteria: 16, motorizada: 15, mbt: 12, cazatanques: 12, artilleria: 14, antiaereo: 10, caza: 23, bombardero: 21, helicoptero: 25, drone: 25, corbeta: 20, fragata: 22, destructor: 16, submarino: 8, portaviones: 12, transporte: 24 },
    defense: { infanteria: 9, motorizada: 9, mbt: 9, cazatanques: 9, artilleria: 9, antiaereo: 8, caza: 10, bombardero: 10, helicoptero: 10, drone: 12, corbeta: 15, fragata: 14, destructor: 13, submarino: 7, portaviones: 12, transporte: 16 },
  },
  "occ-2-transporte": {
    id: "occ-2-transporte", doctrine: "occidental", tier: 2, category: "transporte", legacy: true,
    name: "USS Whidbey Island", icon: "transporte",
    cost: { money: 60000, supplies: 6000, manpower: 1200, fuel: 15000 },
    buildHours: 60, hp: 163, speed: 47, minPortLevel: 2, capacity: 3,
    attack: { infanteria: 3, motorizada: 4, mbt: 3, cazatanques: 3, artilleria: 4, antiaereo: 3, caza: 16, bombardero: 16, helicoptero: 16, drone: 17, corbeta: 4, fragata: 4, destructor: 3, submarino: 4, portaviones: 2, transporte: 4 },
    defense: { infanteria: 6, motorizada: 6, mbt: 6, cazatanques: 6, artilleria: 6, antiaereo: 5, caza: 9, bombardero: 10, helicoptero: 9, drone: 10, corbeta: 8, fragata: 7, destructor: 6, submarino: 8, portaviones: 8, transporte: 8 },
  },
  "occ-3-corbeta": {
    id: "occ-3-corbeta", doctrine: "occidental", tier: 3, category: "corbeta",
    name: "HMS Visby", icon: "corbeta",
    cost: { money: 60000, supplies: 6000, manpower: 750, fuel: 15000 },
    buildHours: 58, hp: 106, speed: 62, minPortLevel: 3,
    attack: { infanteria: 10, motorizada: 11, mbt: 10, cazatanques: 10, artilleria: 11, antiaereo: 10, caza: 20, bombardero: 20, helicoptero: 21, drone: 24, corbeta: 13, fragata: 9, destructor: 6, submarino: 20, portaviones: 5, transporte: 15 },
    defense: { infanteria: 9, motorizada: 9, mbt: 9, cazatanques: 9, artilleria: 10, antiaereo: 8, caza: 13, bombardero: 15, helicoptero: 13, drone: 13, corbeta: 13, fragata: 10, destructor: 8, submarino: 16, portaviones: 13, transporte: 18 },
  },
  "occ-3-fragata": {
    id: "occ-3-fragata", doctrine: "occidental", tier: 3, category: "fragata",
    name: "USS Constellation", icon: "fragata",
    cost: { money: 105000, supplies: 10500, manpower: 1200, fuel: 26000 },
    buildHours: 72, hp: 176, speed: 57, minPortLevel: 3,
    attack: { infanteria: 13, motorizada: 13, mbt: 13, cazatanques: 13, artilleria: 14, antiaereo: 13, caza: 24, bombardero: 22, helicoptero: 25, drone: 26, corbeta: 20, fragata: 13, destructor: 10, submarino: 15, portaviones: 10, transporte: 18 },
    defense: { infanteria: 10, motorizada: 10, mbt: 10, cazatanques: 10, artilleria: 10, antiaereo: 9, caza: 11, bombardero: 11, helicoptero: 11, drone: 11, corbeta: 15, fragata: 14, destructor: 15, submarino: 11, portaviones: 10, transporte: 18 },
  },
  "occ-3-destructor": {
    id: "occ-3-destructor", doctrine: "occidental", tier: 3, category: "destructor",
    name: "USS Zumwalt", icon: "destructor",
    cost: { money: 165000, supplies: 16500, manpower: 1500, fuel: 41000 },
    buildHours: 86, hp: 258, speed: 57, minPortLevel: 3,
    attack: { infanteria: 18, motorizada: 19, mbt: 18, cazatanques: 18, artilleria: 19, antiaereo: 18, caza: 29, bombardero: 26, helicoptero: 30, drone: 31, corbeta: 28, fragata: 18, destructor: 15, submarino: 30, portaviones: 15, transporte: 25 },
    defense: { infanteria: 11, motorizada: 11, mbt: 11, cazatanques: 11, artilleria: 13, antiaereo: 10, caza: 15, bombardero: 15, helicoptero: 15, drone: 15, corbeta: 18, fragata: 16, destructor: 15, submarino: 24, portaviones: 16, transporte: 20 },
  },
  "occ-3-submarino": {
    id: "occ-3-submarino", doctrine: "occidental", tier: 3, category: "submarino",
    name: "USS Columbia", icon: "submarino",
    cost: { money: 195000, supplies: 19500, manpower: 1050, fuel: 49000 },
    buildHours: 101, hp: 138, speed: 47, minPortLevel: 3,
    attack: { infanteria: 13, motorizada: 13, mbt: 10, cazatanques: 10, artilleria: 11, antiaereo: 10, caza: 20, bombardero: 20, helicoptero: 20, drone: 20, corbeta: 13, fragata: 28, destructor: 10, submarino: 13, portaviones: 38, transporte: 33 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 8, antiaereo: 6, caza: 15, bombardero: 15, helicoptero: 15, drone: 15, corbeta: 13, fragata: 13, destructor: 8, submarino: 14, portaviones: 18, transporte: 20 },
  },
  "occ-3-portaviones": {
    id: "occ-3-portaviones", doctrine: "occidental", tier: 3, category: "portaviones",
    name: "USS Gerald R. Ford", icon: "portaviones",
    cost: { money: 525000, supplies: 52500, manpower: 4500, fuel: 131000 },
    buildHours: 144, hp: 528, speed: 52, minPortLevel: 3,
    attack: { infanteria: 20, motorizada: 19, mbt: 15, cazatanques: 15, artilleria: 18, antiaereo: 13, caza: 29, bombardero: 26, helicoptero: 31, drone: 31, corbeta: 25, fragata: 28, destructor: 20, submarino: 10, portaviones: 15, transporte: 30 },
    defense: { infanteria: 11, motorizada: 11, mbt: 11, cazatanques: 11, artilleria: 11, antiaereo: 10, caza: 13, bombardero: 13, helicoptero: 13, drone: 15, corbeta: 19, fragata: 18, destructor: 16, submarino: 9, portaviones: 15, transporte: 20 },
  },
  "occ-3-transporte": {
    id: "occ-3-transporte", doctrine: "occidental", tier: 3, category: "transporte", legacy: true,
    name: "USS San Antonio", icon: "transporte",
    cost: { money: 90000, supplies: 9000, manpower: 1800, fuel: 22500 },
    buildHours: 72, hp: 188, speed: 47, minPortLevel: 3, capacity: 3,
    attack: { infanteria: 4, motorizada: 5, mbt: 4, cazatanques: 4, artilleria: 5, antiaereo: 4, caza: 20, bombardero: 20, helicoptero: 20, drone: 21, corbeta: 5, fragata: 5, destructor: 4, submarino: 5, portaviones: 3, transporte: 5 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 8, antiaereo: 6, caza: 11, bombardero: 13, helicoptero: 11, drone: 13, corbeta: 10, fragata: 9, destructor: 8, submarino: 10, portaviones: 10, transporte: 10 },
  },
  "ori-1-corbeta": {
    id: "ori-1-corbeta", doctrine: "oriental", tier: 1, category: "corbeta",
    name: "Pauk (Proy. 1331)", icon: "corbeta",
    cost: { money: 28000, supplies: 2800, manpower: 350, fuel: 7000 },
    buildHours: 43, hp: 81, speed: 59, minPortLevel: 1,
    attack: { infanteria: 7, motorizada: 8, mbt: 7, cazatanques: 7, artilleria: 8, antiaereo: 7, caza: 14, bombardero: 14, helicoptero: 14, drone: 16, corbeta: 9, fragata: 6, destructor: 5, submarino: 14, portaviones: 4, transporte: 11 },
    defense: { infanteria: 6, motorizada: 6, mbt: 6, cazatanques: 6, artilleria: 7, antiaereo: 5, caza: 9, bombardero: 11, helicoptero: 9, drone: 9, corbeta: 9, fragata: 7, destructor: 5, submarino: 11, portaviones: 9, transporte: 13 },
  },
  "ori-1-fragata": {
    id: "ori-1-fragata", doctrine: "oriental", tier: 1, category: "fragata",
    name: "Krivak (Proy. 1135)", icon: "fragata",
    cost: { money: 49000, supplies: 4900, manpower: 550, fuel: 12500 },
    buildHours: 54, hp: 135, speed: 54, minPortLevel: 1,
    attack: { infanteria: 9, motorizada: 9, mbt: 9, cazatanques: 9, artilleria: 10, antiaereo: 9, caza: 16, bombardero: 15, helicoptero: 17, drone: 18, corbeta: 14, fragata: 9, destructor: 7, submarino: 11, portaviones: 7, transporte: 13 },
    defense: { infanteria: 7, motorizada: 7, mbt: 7, cazatanques: 7, artilleria: 7, antiaereo: 6, caza: 8, bombardero: 8, helicoptero: 8, drone: 8, corbeta: 11, fragata: 10, destructor: 11, submarino: 7, portaviones: 7, transporte: 13 },
  },
  "ori-1-destructor": {
    id: "ori-1-destructor", doctrine: "oriental", tier: 1, category: "destructor",
    name: "Kashin (Proy. 61)", icon: "destructor",
    cost: { money: 77000, supplies: 7700, manpower: 700, fuel: 19500 },
    buildHours: 65, hp: 198, speed: 54, minPortLevel: 1,
    attack: { infanteria: 13, motorizada: 14, mbt: 13, cazatanques: 13, artilleria: 14, antiaereo: 13, caza: 20, bombardero: 18, helicoptero: 21, drone: 22, corbeta: 20, fragata: 13, destructor: 11, submarino: 22, portaviones: 11, transporte: 18 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 9, antiaereo: 7, caza: 11, bombardero: 11, helicoptero: 11, drone: 11, corbeta: 13, fragata: 12, destructor: 11, submarino: 16, portaviones: 12, transporte: 14 },
  },
  "ori-1-submarino": {
    id: "ori-1-submarino", doctrine: "oriental", tier: 1, category: "submarino",
    name: "Kilo (Proy. 877)", icon: "submarino",
    cost: { money: 91000, supplies: 9100, manpower: 500, fuel: 23000 },
    buildHours: 76, hp: 117, speed: 44, minPortLevel: 1,
    attack: { infanteria: 9, motorizada: 9, mbt: 7, cazatanques: 7, artilleria: 8, antiaereo: 7, caza: 14, bombardero: 14, helicoptero: 14, drone: 14, corbeta: 10, fragata: 21, destructor: 8, submarino: 9, portaviones: 28, transporte: 24 },
    defense: { infanteria: 5, motorizada: 5, mbt: 5, cazatanques: 5, artilleria: 5, antiaereo: 5, caza: 11, bombardero: 11, helicoptero: 11, drone: 11, corbeta: 9, fragata: 9, destructor: 5, submarino: 9, portaviones: 13, transporte: 14 },
  },
  "ori-1-portaviones": {
    id: "ori-1-portaviones", doctrine: "oriental", tier: 1, category: "portaviones",
    name: "Kiev (Proy. 1143)", icon: "portaviones",
    cost: { money: 245000, supplies: 24500, manpower: 2100, fuel: 61000 },
    buildHours: 108, hp: 405, speed: 49, minPortLevel: 1,
    attack: { infanteria: 14, motorizada: 14, mbt: 11, cazatanques: 11, artilleria: 13, antiaereo: 9, caza: 20, bombardero: 18, helicoptero: 22, drone: 22, corbeta: 18, fragata: 20, destructor: 14, submarino: 7, portaviones: 11, transporte: 22 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 8, antiaereo: 7, caza: 9, bombardero: 9, helicoptero: 9, drone: 11, corbeta: 14, fragata: 13, destructor: 12, submarino: 5, portaviones: 11, transporte: 14 },
  },
  "ori-1-transporte": {
    id: "ori-1-transporte", doctrine: "oriental", tier: 1, category: "transporte", legacy: true,
    name: "Alligator (Proy. 1171)", icon: "transporte",
    cost: { money: 42000, supplies: 4200, manpower: 850, fuel: 10500 },
    buildHours: 54, hp: 144, speed: 44, minPortLevel: 1, capacity: 3,
    attack: { infanteria: 3, motorizada: 4, mbt: 3, cazatanques: 3, artilleria: 4, antiaereo: 3, caza: 14, bombardero: 14, helicoptero: 14, drone: 14, corbeta: 4, fragata: 4, destructor: 3, submarino: 4, portaviones: 2, transporte: 4 },
    defense: { infanteria: 5, motorizada: 5, mbt: 5, cazatanques: 5, artilleria: 5, antiaereo: 5, caza: 8, bombardero: 9, helicoptero: 8, drone: 9, corbeta: 7, fragata: 6, destructor: 5, submarino: 6, portaviones: 7, transporte: 7 },
  },
  "ori-2-corbeta": {
    id: "ori-2-corbeta", doctrine: "oriental", tier: 2, category: "corbeta",
    name: "Gepard (Proy. 11661)", icon: "corbeta",
    cost: { money: 40000, supplies: 4000, manpower: 500, fuel: 10000 },
    buildHours: 48, hp: 90, speed: 59, minPortLevel: 2,
    attack: { infanteria: 8, motorizada: 9, mbt: 8, cazatanques: 8, artilleria: 9, antiaereo: 8, caza: 15, bombardero: 15, helicoptero: 16, drone: 18, corbeta: 10, fragata: 7, destructor: 5, submarino: 16, portaviones: 4, transporte: 12 },
    defense: { infanteria: 7, motorizada: 7, mbt: 7, cazatanques: 7, artilleria: 8, antiaereo: 6, caza: 10, bombardero: 12, helicoptero: 10, drone: 10, corbeta: 10, fragata: 8, destructor: 6, submarino: 12, portaviones: 10, transporte: 14 },
  },
  "ori-2-fragata": {
    id: "ori-2-fragata", doctrine: "oriental", tier: 2, category: "fragata",
    name: "Almirante Gorshkov", icon: "fragata",
    cost: { money: 70000, supplies: 7000, manpower: 800, fuel: 17500 },
    buildHours: 60, hp: 150, speed: 54, minPortLevel: 2,
    attack: { infanteria: 10, motorizada: 10, mbt: 10, cazatanques: 10, artilleria: 11, antiaereo: 10, caza: 18, bombardero: 17, helicoptero: 19, drone: 20, corbeta: 16, fragata: 10, destructor: 8, submarino: 12, portaviones: 8, transporte: 14 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 8, antiaereo: 7, caza: 9, bombardero: 9, helicoptero: 9, drone: 9, corbeta: 12, fragata: 11, destructor: 12, submarino: 8, portaviones: 8, transporte: 14 },
  },
  "ori-2-destructor": {
    id: "ori-2-destructor", doctrine: "oriental", tier: 2, category: "destructor",
    name: "Udaloy (Proy. 1155)", icon: "destructor",
    cost: { money: 110000, supplies: 11000, manpower: 1000, fuel: 27500 },
    buildHours: 72, hp: 220, speed: 54, minPortLevel: 2,
    attack: { infanteria: 14, motorizada: 15, mbt: 14, cazatanques: 14, artilleria: 15, antiaereo: 14, caza: 22, bombardero: 20, helicoptero: 23, drone: 24, corbeta: 22, fragata: 14, destructor: 12, submarino: 24, portaviones: 12, transporte: 20 },
    defense: { infanteria: 9, motorizada: 9, mbt: 9, cazatanques: 9, artilleria: 10, antiaereo: 8, caza: 12, bombardero: 12, helicoptero: 12, drone: 12, corbeta: 14, fragata: 13, destructor: 12, submarino: 18, portaviones: 13, transporte: 16 },
  },
  "ori-2-submarino": {
    id: "ori-2-submarino", doctrine: "oriental", tier: 2, category: "submarino",
    name: "Akula (Proy. 971)", icon: "submarino",
    cost: { money: 130000, supplies: 13000, manpower: 700, fuel: 32500 },
    buildHours: 84, hp: 130, speed: 44, minPortLevel: 2,
    attack: { infanteria: 10, motorizada: 10, mbt: 8, cazatanques: 8, artilleria: 9, antiaereo: 8, caza: 15, bombardero: 15, helicoptero: 15, drone: 15, corbeta: 11, fragata: 23, destructor: 9, submarino: 10, portaviones: 31, transporte: 27 },
    defense: { infanteria: 6, motorizada: 6, mbt: 6, cazatanques: 6, artilleria: 6, antiaereo: 5, caza: 12, bombardero: 12, helicoptero: 12, drone: 12, corbeta: 10, fragata: 10, destructor: 6, submarino: 10, portaviones: 14, transporte: 16 },
  },
  "ori-2-portaviones": {
    id: "ori-2-portaviones", doctrine: "oriental", tier: 2, category: "portaviones",
    name: "Kuznetsov (Proy. 11435)", icon: "portaviones",
    cost: { money: 350000, supplies: 35000, manpower: 3000, fuel: 87500 },
    buildHours: 120, hp: 450, speed: 49, minPortLevel: 2,
    attack: { infanteria: 16, motorizada: 15, mbt: 12, cazatanques: 12, artilleria: 14, antiaereo: 10, caza: 22, bombardero: 20, helicoptero: 24, drone: 24, corbeta: 20, fragata: 22, destructor: 16, submarino: 8, portaviones: 12, transporte: 24 },
    defense: { infanteria: 9, motorizada: 9, mbt: 9, cazatanques: 9, artilleria: 9, antiaereo: 8, caza: 10, bombardero: 10, helicoptero: 10, drone: 12, corbeta: 15, fragata: 14, destructor: 13, submarino: 6, portaviones: 12, transporte: 16 },
  },
  "ori-2-transporte": {
    id: "ori-2-transporte", doctrine: "oriental", tier: 2, category: "transporte", legacy: true,
    name: "Ivan Rogov", icon: "transporte",
    cost: { money: 60000, supplies: 6000, manpower: 1200, fuel: 15000 },
    buildHours: 60, hp: 160, speed: 44, minPortLevel: 2, capacity: 3,
    attack: { infanteria: 3, motorizada: 4, mbt: 3, cazatanques: 3, artilleria: 4, antiaereo: 3, caza: 15, bombardero: 15, helicoptero: 15, drone: 16, corbeta: 4, fragata: 4, destructor: 3, submarino: 4, portaviones: 2, transporte: 4 },
    defense: { infanteria: 6, motorizada: 6, mbt: 6, cazatanques: 6, artilleria: 6, antiaereo: 5, caza: 9, bombardero: 10, helicoptero: 9, drone: 10, corbeta: 8, fragata: 7, destructor: 6, submarino: 7, portaviones: 8, transporte: 8 },
  },
  "ori-3-corbeta": {
    id: "ori-3-corbeta", doctrine: "oriental", tier: 3, category: "corbeta",
    name: "Steregushchiy (Proy. 20380)", icon: "corbeta",
    cost: { money: 60000, supplies: 6000, manpower: 750, fuel: 15000 },
    buildHours: 58, hp: 103, speed: 59, minPortLevel: 3,
    attack: { infanteria: 10, motorizada: 11, mbt: 10, cazatanques: 10, artilleria: 11, antiaereo: 10, caza: 19, bombardero: 19, helicoptero: 20, drone: 23, corbeta: 13, fragata: 9, destructor: 6, submarino: 20, portaviones: 5, transporte: 15 },
    defense: { infanteria: 9, motorizada: 9, mbt: 9, cazatanques: 9, artilleria: 10, antiaereo: 8, caza: 13, bombardero: 15, helicoptero: 13, drone: 13, corbeta: 13, fragata: 10, destructor: 8, submarino: 15, portaviones: 13, transporte: 18 },
  },
  "ori-3-fragata": {
    id: "ori-3-fragata", doctrine: "oriental", tier: 3, category: "fragata",
    name: "Proyecto 22350M", icon: "fragata",
    cost: { money: 105000, supplies: 10500, manpower: 1200, fuel: 26000 },
    buildHours: 72, hp: 173, speed: 54, minPortLevel: 3,
    attack: { infanteria: 13, motorizada: 13, mbt: 13, cazatanques: 13, artilleria: 14, antiaereo: 13, caza: 23, bombardero: 21, helicoptero: 24, drone: 25, corbeta: 20, fragata: 13, destructor: 10, submarino: 15, portaviones: 10, transporte: 18 },
    defense: { infanteria: 10, motorizada: 10, mbt: 10, cazatanques: 10, artilleria: 10, antiaereo: 9, caza: 11, bombardero: 11, helicoptero: 11, drone: 11, corbeta: 15, fragata: 14, destructor: 15, submarino: 10, portaviones: 10, transporte: 18 },
  },
  "ori-3-destructor": {
    id: "ori-3-destructor", doctrine: "oriental", tier: 3, category: "destructor",
    name: "Lider (Proy. 23560)", icon: "destructor",
    cost: { money: 165000, supplies: 16500, manpower: 1500, fuel: 41000 },
    buildHours: 86, hp: 253, speed: 54, minPortLevel: 3,
    attack: { infanteria: 18, motorizada: 19, mbt: 18, cazatanques: 18, artilleria: 19, antiaereo: 18, caza: 28, bombardero: 25, helicoptero: 29, drone: 30, corbeta: 28, fragata: 18, destructor: 15, submarino: 30, portaviones: 15, transporte: 25 },
    defense: { infanteria: 11, motorizada: 11, mbt: 11, cazatanques: 11, artilleria: 13, antiaereo: 10, caza: 15, bombardero: 15, helicoptero: 15, drone: 15, corbeta: 18, fragata: 16, destructor: 15, submarino: 23, portaviones: 16, transporte: 20 },
  },
  "ori-3-submarino": {
    id: "ori-3-submarino", doctrine: "oriental", tier: 3, category: "submarino",
    name: "Yasen (Proy. 885)", icon: "submarino",
    cost: { money: 195000, supplies: 19500, manpower: 1050, fuel: 49000 },
    buildHours: 101, hp: 149, speed: 44, minPortLevel: 3,
    attack: { infanteria: 13, motorizada: 13, mbt: 10, cazatanques: 10, artilleria: 11, antiaereo: 10, caza: 19, bombardero: 19, helicoptero: 19, drone: 19, corbeta: 14, fragata: 29, destructor: 11, submarino: 13, portaviones: 39, transporte: 34 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 8, antiaereo: 6, caza: 15, bombardero: 15, helicoptero: 15, drone: 15, corbeta: 13, fragata: 13, destructor: 8, submarino: 13, portaviones: 18, transporte: 20 },
  },
  "ori-3-portaviones": {
    id: "ori-3-portaviones", doctrine: "oriental", tier: 3, category: "portaviones",
    name: "Shtorm (Proy. 23000)", icon: "portaviones",
    cost: { money: 525000, supplies: 52500, manpower: 4500, fuel: 131000 },
    buildHours: 144, hp: 518, speed: 49, minPortLevel: 3,
    attack: { infanteria: 20, motorizada: 19, mbt: 15, cazatanques: 15, artilleria: 18, antiaereo: 13, caza: 28, bombardero: 25, helicoptero: 30, drone: 30, corbeta: 25, fragata: 28, destructor: 20, submarino: 10, portaviones: 15, transporte: 30 },
    defense: { infanteria: 11, motorizada: 11, mbt: 11, cazatanques: 11, artilleria: 11, antiaereo: 10, caza: 13, bombardero: 13, helicoptero: 13, drone: 15, corbeta: 19, fragata: 18, destructor: 16, submarino: 8, portaviones: 15, transporte: 20 },
  },
  "ori-3-transporte": {
    id: "ori-3-transporte", doctrine: "oriental", tier: 3, category: "transporte", legacy: true,
    name: "Ivan Gren (Proy. 11711)", icon: "transporte",
    cost: { money: 90000, supplies: 9000, manpower: 1800, fuel: 22500 },
    buildHours: 72, hp: 184, speed: 44, minPortLevel: 3, capacity: 3,
    attack: { infanteria: 4, motorizada: 5, mbt: 4, cazatanques: 4, artilleria: 5, antiaereo: 4, caza: 19, bombardero: 19, helicoptero: 19, drone: 20, corbeta: 5, fragata: 5, destructor: 4, submarino: 5, portaviones: 3, transporte: 5 },
    defense: { infanteria: 8, motorizada: 8, mbt: 8, cazatanques: 8, artilleria: 8, antiaereo: 6, caza: 11, bombardero: 13, helicoptero: 11, drone: 13, corbeta: 10, fragata: 9, destructor: 8, submarino: 9, portaviones: 10, transporte: 10 },
  },
};

// ---- Rama europea (docs/EUROPA.md) ----
// Sale de la occidental, con las mismas tablas y los mismos costes, y tres cambios:
// casco más cercano al oriental, un nudo menos y una fragata mejor contra submarinos, que es
// para lo que nació la FREMM. Solo la fragata: con destructor y corbeta también, la flota
// europea ganaba el 87 % a la oriental. Lo que la separa de verdad son sus misiles (missiles-data.js).
const EUROPA = {
  corbeta: ["D'Estienne d'Orves (A69)", "Braunschweig (K130)", "Tamandaré"],
  fragata: ["Type 22 Broadsword", "Aquitaine (FREMM)", "Amiral Ronarc'h (FDI)"],
  destructor: ["Type 42 Sheffield", "Type 45 Daring", "River (Canadá)"],
  submarino: ["Rubis", "Riachuelo (Scorpène)", "Suffren"],
  portaviones: ["São Paulo (ex Foch)", "Charles de Gaulle", "France Libre"],
  transporte: ["Ouragan", "Bahia (ex Siroco)", "Mistral"],
};
const CASCO_ORIENTAL = 0.75;
for (const [cat, nombres] of Object.entries(EUROPA)) {
  nombres.forEach((name, i) => {
    const o = NAVAL_UNITS[`occ-${i + 1}-${cat}`], r = NAVAL_UNITS[`ori-${i + 1}-${cat}`], id = `eur-${i + 1}-${cat}`;
    NAVAL_UNITS[id] = { ...o, id, doctrine: "europea", name, hp: Math.round(o.hp + (r.hp - o.hp) * CASCO_ORIENTAL), speed: o.speed - 1,
      cost: { ...o.cost }, defense: { ...o.defense }, attack: { ...o.attack, submarino: o.attack.submarino + (cat === "fragata" ? 1 : 0) } };
  });
}

// Buque de suministros (v1.34): repone misiles a los barcos en el mar (docs/
// MISSILES.md §8). Solo tier 2, que es cuando aparecen los barcos con celdas. Pelea
// como el transporte de su doctrina —mucho casco y ninguna garra, ver combatDef—,
// así que sus tablas son las mismas y las demás unidades no necesitan clave nueva.
// Va a la velocidad del portaviones para no frenar al grupo al que alimenta.
for (const [doc, name, hp, speed] of [["occ", "USNS Supply", 200, 52], ["ori", "Berezina", 196, 49], ["eur", "Berlin", 197, 51]]) {
  const perfil = NAVAL_UNITS[`${doc}-2-transporte`];
  const id = `${doc}-2-suministro`;
  NAVAL_UNITS[id] = {
    id, doctrine: perfil.doctrine, tier: 2, category: "suministro",
    name, icon: "transporte",
    cost: { money: 80000, supplies: 8000, manpower: 600, fuel: 20000 },
    buildHours: 60, hp, speed, minPortLevel: 2,
    attack: perfil.attack, defense: perfil.defense,
  };
}

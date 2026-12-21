// Sensores en el mar (docs/NAVAL.md §Ver y ser visto).
//
// Las cifras van en km de MAPA, no reales: entre dos celdas de mar vecinas hay
// 89 km de mediana, así que el horizonte de radar de un barco (unos 40 km) no
// saldría de su celda. Se conserva el orden entre barcos, que es lo que se juega.

// Radar de superficie: hasta dónde ve BARCOS. Por debajo de RADAR_IDENTIFICA de esa
// distancia dice además qué barco es; más lejos solo sale el contacto "?".
// Es menos que el alcance de un Harpoon (450) a propósito: para tirar lejos hacen
// falta otros ojos por delante, el radar volador, un dron u otro barco.
export const RADAR_SUPERFICIE = {
  portaviones: { 1: 220, 2: 280, 3: 330 },
  destructor: { 1: 220, 2: 280, 3: 340 },
  fragata: { 1: 180, 2: 230, 3: 280 },
  corbeta: { 1: 140, 2: 170, 3: 200 },
  suministro: { 2: 140 },
};
export const RADAR_IDENTIFICA = 0.6;

// Radar aéreo del barco, en km REALES (se multiplica por AIR_RANGE_SCALE como el
// de los aviones y las baterías). Lo que ve lo ven todos los cazas de su bando.
export const RADAR_AEREO = {
  portaviones: { 1: 120, 2: 180, 3: 240 },
  destructor: { 1: 110, 2: 180, 3: 250 },
  fragata: { 1: 70, 2: 120, 3: 160 },
  corbeta: { 1: 40, 2: 60, 3: 80 },
};

// Sonar: hasta dónde oye a un submarino que navega y no hace nada por callarse.
// La fragata es la especialista; el portaviones y el de suministros van sordos.
export const SONAR = {
  fragata: { 1: 140, 2: 200, 3: 250 },
  destructor: { 1: 120, 2: 160, 3: 200 },
  submarino: { 1: 140, 2: 190, 3: 240 },
  corbeta: { 1: 95, 2: 115, 3: 135 },
};

// Un submarino no enciende el radar: ESCUCHA los barcos de superficie, y de lejos.
export const ESCUCHA_SUBMARINO = { 1: 220, 2: 280, 3: 340 };

// Cuánto se oye a un submarino (multiplica el alcance del que lo busca). Quieto se
// oye mucho menos: esperar parado es la emboscada, perseguir es delatarse.
export const RUIDO_SUBMARINO = { 1: 1, 2: 0.85, 3: 0.7 };
export const RUIDO_QUIETO = 0.55;

// Aparatos que buscan en el mar. `superficie` y `sonar` como arriba. A bordo de un
// portaviones se turnan solos: el buque los tiene siempre en el aire a su alrededor.
export const OJOS_AEREOS = {
  "occ-2-awacs": { superficie: 900 },
  "ori-2-awacs": { superficie: 650 },
  "eur-2-awacs": { superficie: 740 },
  "eur-2-helicoptero-asw": { superficie: 180, sonar: 330 },
  "occ-2-helicoptero-asw": { superficie: 200, sonar: 330 },
  "ori-2-helicoptero-asw": { superficie: 160, sonar: 290 },
};

// Quien dispara un misil se delata: si el que lo recibe tiene un radar que cubra la
// zona, sabe desde dónde venía y lo tiene en el mapa estas horas.
export const DELATADO_H = 3;

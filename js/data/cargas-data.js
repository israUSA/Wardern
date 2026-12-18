// Cargas a elegir de los cazas embarcables (docs/AIR-COMBAT.md §Cargas).
//
// Cada avión tiene HUECOS por parejas y cada hueco admite ciertas armas. La
// elección vive en `u.carga`: el número de opción de cada hueco. Sin `u.carga`
// la unidad lleva la dotación de serie de AIR_LOADOUTS, así que los guardados
// viejos y los bots funcionan igual que siempre.
import { AIR_LOADOUTS } from "./air-combat-data.js";

export const AIRE = "Derribar aviones";
export const SEAD = "Destruir antiaéreos (SEAD)";
export const MAR = "Hundir barcos";
export const TIERRA = "Atacar tierra";
export const MIXTA = "Un poco de todo";

const V = ["", 0]; // hueco vacío

// huecos: { n: nombre, x: % desde el eje, y: % desde el morro (para dibujar el
//   arma sobre el avión), op: [[arma, cantidad]…], fuera: rompe la furtividad }
// misiones: opción elegida en cada hueco
export const HUECOS = {
  "occ-2-caza": {
    huecos: [
      { n: "Puntas de las alas", x: 35, y: 57, op: [["aim9x", 2], V] },
      { n: "Ala, por fuera", x: 27, y: 59, op: [["aim9x", 2], ["aim120", 2], V] },
      { n: "Ala, en medio", x: 19, y: 57, op: [["aim120", 4], ["agm88", 2], ["harpoon", 2], ["gbu", 2], ["agm65", 4], V] },
      { n: "Ala, por dentro", x: 11.5, y: 55, op: [["agm88", 2], ["harpoon", 2], ["gbu", 2], ["aim120", 4], V] },
      { n: "Costados", x: 4.5, y: 45, op: [["aim120", 2], ["aim120", 1], V] },
    ],
    misiones: { [AIRE]: [0, 0, 0, 4, 1], [SEAD]: [0, 2, 1, 0, 0], [MAR]: [0, 2, 2, 1, 0], [TIERRA]: [0, 2, 3, 2, 0], [MIXTA]: [0, 1, 4, 0, 0] },
  },
  "occ-3-caza-f35": {
    huecos: [
      { n: "Dentro, en la puerta", x: 4.5, y: 42, op: [["aim120", 2], V] },
      { n: "Dentro, el grande", x: 10.5, y: 52, op: [["aim120", 2], ["aargm", 2], ["jsm", 2], ["gbu", 2], V] },
      { n: "Por fuera, en las alas", x: 22, y: 58, op: [V, ["lrasm", 2], ["gbu", 4]], fuera: true },
    ],
    misiones: { [AIRE]: [0, 0, 0], [SEAD]: [0, 1, 0], [MAR]: [0, 2, 0], [TIERRA]: [0, 3, 0] },
  },
  "ori-2-caza": {
    huecos: [
      { n: "Puntas de las alas", x: 34, y: 64, op: [["r73", 2], V] },
      { n: "Ala, por fuera", x: 26.5, y: 61, op: [["r73", 2], ["r27", 2], V] },
      { n: "Ala, por dentro", x: 19, y: 59, op: [["r27", 2], ["kh31p", 2], ["kh31a", 2], ["kab", 2], ["kh25", 2], V] },
      { n: "Bajo los motores", x: 11, y: 62, op: [["r27", 4], ["kh31p", 2], ["kh31a", 2], ["kab", 2], V] },
      { n: "Vientre", x: 4.5, y: 44, op: [["r27", 2], V] },
    ],
    misiones: { [AIRE]: [0, 0, 0, 0, 0], [SEAD]: [0, 0, 1, 1, 0], [MAR]: [0, 0, 2, 2, 0], [TIERRA]: [0, 0, 3, 3, 0], [MIXTA]: [0, 0, 4, 0, 0] },
  },
  "ori-3-caza": {
    huecos: [
      { n: "Dentro, a los lados", x: 15, y: 52, op: [["r73", 2], V] },
      { n: "Dentro, delante", x: 4.5, y: 38, op: [["r77", 2], V] },
      { n: "Dentro, detrás", x: 4.5, y: 62, op: [["r77", 2], ["kh58", 2], ["kh35", 2], ["kab", 2], V] },
    ],
    misiones: { [AIRE]: [0, 0, 0], [SEAD]: [0, 0, 1], [MAR]: [0, 0, 2], [TIERRA]: [0, 0, 3] },
  },
};

// Firma radar que le queda a un furtivo con armas colgadas por fuera: la de un
// caza normal de su generación (la del Super Hornet).
export const RCS_ARMAS_FUERA = 0.15;

// Armas que suma una elección de huecos: { idArma: unidades }
const memo = new Map(); // se consulta por avión y por tick
export function armasDeCarga(type, carga) {
  const k = type + carga.join();
  let r = memo.get(k);
  if (!r) {
    r = {};
    HUECOS[type].huecos.forEach((h, i) => {
      const [w, n] = h.op[carga[i]] || V;
      if (w) r[w] = (r[w] || 0) + n;
    });
    memo.set(k, r);
  }
  return r;
}

// Dotación de ESTA unidad: la elegida, o la de serie de su tipo
export function armasDe(u) {
  if (u?.carga && HUECOS[u.type]) return armasDeCarga(u.type, u.carga);
  return AIR_LOADOUTS[u?.type]?.armas || {};
}

export function llevaFuera(type, carga) {
  return !!carga && !!HUECOS[type]?.huecos.some((h, i) => h.fuera && h.op[carga[i]]?.[0]);
}

// Firma radar de ESTA unidad: 0 = avión normal, 1 = invisible
export function firmaDe(u) {
  const rcs = AIR_LOADOUTS[u?.type]?.rcs || 0;
  return llevaFuera(u?.type, u?.carga) ? Math.min(rcs, RCS_ARMAS_FUERA) : rcs;
}

// Huecos que equivalen a lo que la unidad lleva ahora. La dotación de serie
// coincide siempre con una de las misiones (lo comprueba test-naval.mjs).
export function cargaDe(u) {
  if (u.carga) return u.carga;
  const serie = AIR_LOADOUTS[u.type].armas;
  const ids = Object.keys(serie);
  return Object.values(HUECOS[u.type].misiones).find((c) => {
    const a = armasDeCarga(u.type, c);
    return Object.keys(a).length === ids.length && ids.every((id) => a[id] === serie[id]);
  });
}

// ---- Lo que se le explica al jugador ----
// para: qué hace, en cristiano · info: cómo funciona · contra: blancos (claves de BLANCOS)
export const BLANCOS = {
  aire: ["Aviones", "ori-2-caza"],
  radar: ["Antiaéreos", "ori-3-antiaereo"],
  tanque: ["Tanques", "ori-2-mbt"],
  tropa: ["Tropa y vehículos", "ori-2-motorizada"],
  barco: ["Barcos", "ori-2-destructor"],
};
const SOLO = "Se guía solo con su propio radar: disparas y te vas.";
const RASANTE = "Vuela pegado al agua para que lo vean tarde y golpea el costado del barco.";
const CALOR = "Persigue el calor del motor enemigo. Muy certero, pero hay que acercarse.";
export const ARMA_INFO = {
  aim120: { para: "Derribar aviones lejanos", info: SOLO, contra: ["aire"] },
  aim9x: { para: "Derribar aviones cercanos", info: CALOR, contra: ["aire"] },
  agm88: { para: "Destruir antiaéreos", info: "Sigue la señal del radar enemigo. Se lanza primero, para abrir camino a los demás.", contra: ["radar"] },
  agm65: { para: "Destruir tanques y vehículos", info: "Una cámara en el morro lo lleva hasta el blanco. También sirve contra barcos, pero de cerca.", contra: ["tanque", "tropa", "barco"] },
  harpoon: { para: "Hundir barcos", info: RASANTE, contra: ["barco"] },
  gbu: { para: "Bombardear tierra", info: "Bomba barata y precisa guiada por GPS. Hay que volar casi encima del blanco.", contra: ["tropa", "radar", "barco"] },
  aargm: { para: "Destruir antiaéreos", info: "El sucesor del HARM: llega más lejos y cabe dentro del F-35C.", contra: ["radar"] },
  jsm: { para: "Hundir barcos", info: "Viaja dentro del F-35C, así el avión sigue furtivo.", contra: ["barco", "radar", "tropa"] },
  lrasm: { para: "Hundir barcos grandes", info: "Muy potente y de largo alcance. No cabe dentro: el F-35C pierde la furtividad.", contra: ["barco"] },
  r27: { para: "Derribar aviones lejanos", info: "El avión debe seguir apuntando al enemigo hasta que impacta.", contra: ["aire"] },
  r73: { para: "Derribar aviones cercanos", info: "Persigue el calor del motor y gira muy cerrado.", contra: ["aire"] },
  r77: { para: "Derribar aviones lejanos", info: SOLO, contra: ["aire"] },
  kh25: { para: "Destruir tanques y vehículos", info: "El avión marca el blanco con un láser y el misil va hacia el punto.", contra: ["tanque", "tropa", "barco"] },
  kh31p: { para: "Destruir antiaéreos", info: "Sigue la señal del radar enemigo. Muy rápido: deja poco tiempo para reaccionar.", contra: ["radar"] },
  kh31a: { para: "Hundir barcos", info: "Más rápido que el sonido: al barco le queda muy poco tiempo para defenderse.", contra: ["barco"] },
  kh58: { para: "Destruir antiaéreos", info: "Sigue la señal del radar enemigo. Pliega las alas para caber dentro del Su-57.", contra: ["radar"] },
  kh35: { para: "Hundir barcos", info: RASANTE, contra: ["barco"] },
  kab: { para: "Bombardear tierra", info: "Bomba guiada por satélite, barata y precisa.", contra: ["tropa", "radar", "barco"] },
};

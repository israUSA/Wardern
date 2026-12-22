// Qué proyectil sale de cada unidad, cómo se llama y cómo revienta. Aquí no hay genéricos: cada
// arma tiene su dibujo en SPRITES.proyectiles, y si falta uno, tools/test-naval.mjs §16 falla.
// Son datos de pantalla: alcances y daños siguen en air-combat-data.js y missiles-data.js.
import { AIR_LOADOUTS, AIR_WEAPONS } from "./air-combat-data.js";
import { MISSILES, SHIP_MISSILES } from "./missiles-data.js";

const porNivel = (cat, t) => Object.fromEntries(Object.entries(t).flatMap(([p, l]) => l.map((x, i) => [`${p}-${i + 1}-${cat}`, x])));

// Armas que comparten id entre ramas y en cada una son otro misil
const PROPIO = {
  ori: { tomahawk: "kalibr", harpoon: "kh35", jassm: "kh101", mlrs: "smerch" },
  eur: { tomahawk: "eur-tomahawk", jassm: "eur-jassm", mlrs: "eur-mlrs" },
};
const OBUS = porNivel("artilleria", {
  occ: ["m107", "m795", "xm1113"], ori: ["of462", "of45", "krasnopol"], eur: ["oef1", "dm121", "vulcano"],
});

// El dibujo de esa arma según quién la tira: el crucero de un Burke es un Tomahawk, el de un
// Udaloy un Kalibr y el de una FREMM un MdCN, aunque para el motor sean la misma. El River
// canadiense lleva Tomahawk de verdad: lo dice `nombres` en SHIP_MISSILES.
export function proyectilDe(arma, tipo = "") {
  if (arma === "obus") return OBUS[tipo] || "m107";
  if (SHIP_MISSILES[tipo]?.nombres?.[arma]) return arma;
  return PROPIO[tipo.slice(0, 3)]?.[arma] || arma;
}

// Con qué se defiende del aire cada batería y cada barco. El que no está, tira de cañón.
const ANTIAEREO = {
  ...porNivel("antiaereo", { occ: [null, "pac2", "pac3"], ori: [null, "buk", "s400"], eur: [null, "irisslm", "aster"] }),
  ...porNivel("destructor", { occ: ["rim7", "sm2", "sm2"], ori: ["v600", "kinzhal", "s300f"], eur: ["seadart", "aster", "sm2"] }),
  ...porNivel("fragata", { occ: ["rim7", "sm1", "sm2"], ori: ["osa", "redut", "redut"], eur: ["seawolf", "aster15", "aster"] }),
  ...porNivel("corbeta", { occ: ["stinger", "ram", null], ori: ["igla", "osa", "redut"], eur: ["mistral", "ram", "camm"] }),
  ...porNivel("portaviones", { occ: ["rim7", "rim7", "essm"], ori: ["v611", "kinzhal", "redut"], eur: ["crotale", "aster15", "aster"] }),
  ...porNivel("transporte", { occ: [null, "ram", "ram"], ori: ["igla", "osa", null], eur: ["mistral", "mistral", "mistral"] }),
  "occ-2-suministro": "rim7", "ori-2-suministro": "osa", "eur-2-suministro": "stinger",
  antiaereo: "pac2", // alias legacy
};
export const antiaereoDe = (tipo) => ANTIAEREO[tipo] || null;

const FLECHA = porNivel("mbt", { occ: ["m735", "m833", "m829a4"], ori: ["3bm6", "3bm42", "3bm60"], eur: ["dm23", "dm53", "shard"] });
const ANTICARRO = porNivel("cazatanques", { occ: ["tow", "tow", "tow"], ori: ["konkurs", "shturm", "kornet"], eur: ["hot", "hot", "dm53"] });
const TORPEDO = porNivel("submarino", { occ: ["mk48", "mk48", "mk48"], ori: ["t5365", "ugst", "ugst"], eur: ["f17", "f21", "f21"] });
const TORPEDO_LIGERO = { occ: "mk54", ori: "paket", eur: "mu90" };

// Lo que dispara en el combate cuerpo a cuerpo: { p: proyectil } o { bala: calibre 1-4 }, o null
// si no lleva armas. `u` y `t` son las fichas (combatDef) de quien tira y de su blanco.
export function disparoCerca(u, t) {
  const tipo = u.id, enAire = !!t.air, sub = t.category === "submarino";
  const L = AIR_LOADOUTS[tipo];
  if (L) {
    const vale = Object.keys(L.armas).find((id) => (enAire ? AIR_WEAPONS[id].tipo === "aa" : AIR_WEAPONS[id].clases?.includes(t.category)));
    if (vale) return { p: vale };
    return !sub && (u.category === "caza" || u.category === "helicoptero") ? { bala: 2 } : null;
  }
  switch (u.category) {
    case "infanteria": return { bala: 1 };
    case "motorizada": return { bala: 2 };
    case "mbt": return enAire ? { bala: 1 } : { p: FLECHA[tipo] || "m833" };
    case "cazatanques": return enAire ? { bala: 1 } : { p: ANTICARRO[tipo] || "tow" };
    case "artilleria": return enAire ? { bala: 1 } : { p: proyectilDe("obus", tipo) };
    case "antiaereo": return enAire && ANTIAEREO[tipo] ? { p: ANTIAEREO[tipo] } : { bala: ANTIAEREO[tipo] ? 1 : 3 };
    case "submarino": return enAire ? null : { p: TORPEDO[tipo] || "mk48" };
    case "corbeta": case "fragata": case "destructor":
      if (sub) return { p: TORPEDO_LIGERO[tipo.slice(0, 3)] || "mk54" };
      return enAire && ANTIAEREO[tipo] ? { p: ANTIAEREO[tipo] } : { bala: enAire ? 3 : 4 };
    case "portaviones": case "transporte": case "suministro":
      if (sub) return null;
      return enAire && ANTIAEREO[tipo] ? { p: ANTIAEREO[tipo] } : { bala: 3 };
    default: return null;
  }
}

// ---- Nombre y explosión ----
const EXTRA = { // los que no son un arma del arsenal: [nombre, clase]
  kalibr: ["3M-14 Kalibr", "crucero"], kh101: ["Kh-101", "crucero"], smerch: ["Cohete 9M55 de Smerch", "obus"],
  "eur-tomahawk": ["MdCN", "crucero"], "eur-jassm": ["Storm Shadow", "crucero"], "eur-mlrs": ["Cohete de ASTROS II", "obus"],
  rim7: ["RIM-7 Sea Sparrow", "aire"], essm: ["RIM-162 ESSM", "aire"], sm1: ["SM-1", "aire"], sm2: ["SM-2", "aire"], ram: ["RIM-116 RAM", "aire"],
  pac2: ["Patriot PAC-2", "aire"], pac3: ["Patriot PAC-3 MSE", "aire"], v600: ["V-600 Volna", "aire"], osa: ["9M33 Osa", "aire"], v611: ["V-611 Shtorm", "aire"],
  kinzhal: ["9M330 Kinzhal", "aire"], redut: ["9M96 Redut", "aire"], s300f: ["48N6 (S-300F)", "aire"], s400: ["40N6 (S-400)", "aire"], buk: ["9M38 Buk", "aire"],
  seadart: ["Sea Dart", "aire"], seawolf: ["Sea Wolf", "aire"], crotale: ["Crotale", "aire"], camm: ["CAMM Sea Ceptor", "aire"], irisslm: ["IRIS-T SLM", "aire"],
  aster15: ["Aster 15", "aire"], aster: ["Aster 30", "aire"],
  m107: ["Obús M107 de 155 mm", "obus"], m795: ["Obús M795 de 155 mm", "obus"], xm1113: ["Obús XM1113 de 155 mm", "obus"],
  of462: ["Obús OF-462 de 122 mm", "obus"], of45: ["Obús OF-45 de 152 mm", "obus"], krasnopol: ["Krasnopol de 152 mm", "obus"],
  oef1: ["Obús OE F1 de 155 mm", "obus"], dm121: ["Obús DM121 de 155 mm", "obus"], vulcano: ["Vulcano de 155 mm", "obus"],
  m735: ["Flecha M735 de 105 mm", "flecha"], m833: ["Flecha M833 de 105 mm", "flecha"], m829a4: ["Flecha M829A4 de 120 mm", "flecha"],
  "3bm6": ["Flecha 3BM6 de 115 mm", "flecha"], "3bm42": ["Flecha 3BM42 de 125 mm", "flecha"], "3bm60": ["Flecha 3BM60 de 125 mm", "flecha"],
  dm23: ["Flecha DM23 de 105 mm", "flecha"], dm53: ["Flecha DM53 de 120 mm", "flecha"], shard: ["Flecha SHARD de 120 mm", "flecha"],
  tomahawk: ["BGM-109 Tomahawk", "crucero"], jassm: ["AGM-158 JASSM", "crucero"], mlrs: ["GMLRS M31 (HIMARS)", "obus"],
  konkurs: ["9M113 Konkurs", "anticarro"], kornet: ["9M133 Kornet", "anticarro"],
  mk48: ["Torpedo Mk 48", "torpedo"], t5365: ["Torpedo 53-65K", "torpedo"], ugst: ["Torpedo UGST", "torpedo"], f17: ["Torpedo F17", "torpedo"], f21: ["Torpedo F21", "torpedo"], paket: ["Torpedo Paket-NK", "torpedo"],
};
const BOMBAS = new Set(["gbu", "kab", "bomba", "paveway", "hammer"]);
export const nombreProyectil = (id) => EXTRA[id]?.[0] || AIR_WEAPONS[id]?.nombre || MISSILES[id]?.nombre || id;
export function claseDe(id) {
  if (EXTRA[id]) return EXTRA[id][1];
  const w = AIR_WEAPONS[id], m = MISSILES[id];
  if (w?.tipo === "aa") return "aire";
  if (w) return w.antibuque ? "barco" : w.guia === "antirradar" ? "antirradar" : w.clases?.includes("submarino") ? "torpedo" : BOMBAS.has(id) ? "bomba" : "anticarro";
  return m?.contra === "submarino" ? "torpedo" : m?.contra ? "barco" : id === "mlrs" ? "obus" : "crucero";
}
// tam: lado respecto a la ficha · ms: lo que dura · humo: cuánto queda después
export const EXPLOSIONES = {
  aire: { tam: 0.85, ms: 620, humo: 0.35 }, obus: { tam: 1.05, ms: 950, humo: 0.7 }, flecha: { tam: 0.65, ms: 380, humo: 0.2 },
  anticarro: { tam: 0.85, ms: 700, humo: 0.6 }, bomba: { tam: 1.5, ms: 1200, humo: 1 }, crucero: { tam: 1.4, ms: 1200, humo: 1 },
  barco: { tam: 1.25, ms: 1250, humo: 1 }, torpedo: { tam: 1.35, ms: 1300, humo: 0 }, agua: { tam: 0.8, ms: 900, humo: 0 },
  antirradar: { tam: 1, ms: 850, humo: 0.5 },
};
// Lo largo que se ve cada proyectil respecto a un misil: un obús no puede medir lo que un Tomahawk
const TALLA = { obus: 0.62, flecha: 0.6, anticarro: 0.7, aire: 0.85, torpedo: 0.8 };
export const tallaDe = (id) => (id === "mlrs" || id === "smerch" || id === "eur-mlrs" ? 0.9 : TALLA[claseDe(id)] || 1);

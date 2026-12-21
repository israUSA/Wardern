// IA naval de los bots (docs/IA.md §Marina).
//
// Tres decisiones, las mismas que haría un jugador con costa:
//   1. PUERTO    — uno, en su mejor provincia costera, al nivel que su carácter
//                  pida y su tecnología permita.
//   2. FLOTA     — cuántos barcos y de qué clase (lo pide aiEconomy por turno).
//   3. MANIOBRA  — en guerra, buscar la flota enemiga que pueda batir; si no ve
//                  ninguna, acercar los destructores a la costa enemiga para que
//                  sus Tomahawks lleguen (los dispara aiMissiles, no esto).
//
// Todo lo que decide lo decide mirando por SU niebla (intelFor): una flota solo
// persigue a los barcos que ve. Como las celdas de mar son pequeñas, eso casi
// siempre significa barcos pegados a su costa o a su propia flota.
//
// Lo que NO hace: desembarcos, que van en ai-landing.js. Y no hay transportes
// que reclutar: la tropa se embarca sola en su puerto (docs/NAVAL.md §Mecánicas, punto 5).
import { prefijo } from "../data/doctrines-data.js";
import * as C from "../data/constants.js";
import { NAVAL_UNITS } from "../data/naval-data.js";
import { S, unitDef, isNaval, controller, atWar, hpFrac, distKm } from "./state.js";
import { orderMove, orderPatrol, airRangeInfo } from "./movement.js";
import { seVe, esOjoNaval, sensoresDe, llevaRadar } from "./sensors.js";
import { listosSalva, salvaConjunta } from "./naval-battle.js";
import { blancoNaval } from "./ship-missiles.js";
import { strikeWeaponsFor } from "./missiles.js";
import { canAfford, startRecruit, startRecruitCategory, trade } from "./economy.js";
import { misilesDef, esSuministro, fraccionMisiles, sitioRecarga, buquesSuministro, puedePagarMisil } from "./ship-missiles.js";

// Reparto base por clase. El transporte va a 0 a propósito (ver cabecera).
const BASE_MIX = { corbeta: 0.3, fragata: 0.3, destructor: 0.25, submarino: 0.1, portaviones: 0.05, transporte: 0 };

// ¿Tiene esta provincia salida al mar?
// (el mapa no cambia: se mira una vez por provincia)
const costera = new Map();
export function isCoastal(pid) {
  let v = costera.get(pid);
  if (v === undefined) costera.set(pid, (v = (S.edges.get(pid) || []).some((e) => S.provinces.get(e.to)?.isSea)));
  return v;
}

// Provincias costeras que el país posee y controla
export function coastalProvinces(state, iso) {
  return S.land.filter((p) => {
    if (p.isSea) return false;
    const ps = state.provinces[p.id];
    return ps?.owner === iso && !ps.occupier && isCoastal(p.id);
  });
}

// La provincia donde el bot concentra su marina: la capital si da al mar; si
// no, la costera más poblada. Un solo puerto grande en vez de muchos pequeños:
// el nivel del puerto es lo que desbloquea los barcos de tier 2 y 3.
export function navalBase(state, iso) {
  const costa = coastalProvinces(state, iso);
  if (!costa.length) return null;
  return costa.find((p) => p.capital) || costa.reduce((a, b) => ((b.pop || 0) > (a.pop || 0) ? b : a));
}

// Nivel de puerto al que aspira: el que pide su carácter, pero nunca por
// encima de su tecnología (un puerto nivel 3 sin tier 3 no sirve de nada).
export function wantedPortLevel(state, iso, P) {
  if (!P.navy) return 0;
  return Math.min(P.portLevel || 1, state.countries[iso].researchedTier ?? 1, C.BUILDINGS.puerto.max);
}

export function navalUnitsOf(state, iso) {
  return state.units.filter((u) => u.owner === iso && !u.dead && isNaval(u.type));
}

// Tope de flota: crece con el tamaño del país y con las ganas de mar.
export function fleetCap(state, iso, P, ownCount) {
  if (!P.navy) return 0;
  return Math.ceil(ownCount * P.navy * 1.5) + 1;
}

// Barcos ya en grada (aún no botados): cuentan para el tope
function navalQueued(state, iso) {
  let n = 0;
  for (const pid in state.provinces) {
    const ps = state.provinces[pid];
    if (ps.owner !== iso) continue;
    for (const r of ps.recruits || []) if (r.kind === "naval") n++;
  }
  return n;
}

function enGrada(state, iso, cat) {
  for (const pid in state.provinces) {
    const ps = state.provinces[pid];
    if (ps.owner === iso && (ps.recruits || []).some((r) => unitDef(r.type)?.category === cat)) return true;
  }
  return false;
}

// Un intento de barco por chequeo, con probabilidad P.navy.
//
// Si el barco elegido no se puede pagar, el bot COMPRA en el mercado lo que le
// falta, siempre que le sobre dinero para ello. Medido sin esto: a los diez
// días EEUU tenía 670.000$ parados y 11.978 de suministros, de modo que ni una
// corbeta (2.800) le salía tras pagar su ejército, y la flota de todos los
// almirantes fue un 96 % de corbetas. Los bots se quedan sin suministros (se
// los come el mantenimiento) mientras el dinero se les acumula.
// La compra solo se hace para pagar ESE barco: no cambia la economía del resto.
// Si ni así llega, espera (salvo para sus primeros barcos, ver abajo).
export function aiNavalRecruit(state, iso, P, ownCount) {
  if (!P.navy || Math.random() >= P.navy) return false;
  if (navalUnitsOf(state, iso).length + navalQueued(state, iso) >= fleetCap(state, iso, P, ownCount)) return false;
  const puerto = coastalProvinces(state, iso).find((p) => {
    const ps = state.provinces[p.id];
    return ps.buildings.puerto > 0 && (ps.recruits?.length || 0) < C.RECRUIT_SLOTS;
  });
  if (!puerto) return false;
  const nivel = state.provinces[puerto.id].buildings.puerto;
  let cat = pickNavalCategory(state, iso, P, nivel, false);
  if (cat && !canAfford(state, iso, navalDef(state, iso, cat, nivel).cost)) {
    if (!buyShortfall(state, iso, navalDef(state, iso, cat, nivel).cost)) {
      // Sin flota todavía, se conforma con lo que pueda pagar. Con flota,
      // espera: conformarse siempre llenaba el puerto de corbetas, que es lo
      // único que un bot puede pagar casi siempre (medido: 26 de 33 barcos).
      if (navalUnitsOf(state, iso).length >= C.AI_NAVY_STARTER) return false;
      // Sus primeros barcos: lo más barato que pueda pagar, comprando también
      // si hace falta. Sin la compra, un país con dinero y sin suministros no
      // botaba nunca el primero (medido: Venezuela, 170k en caja y 499 de
      // suministros, cero barcos en 16 días).
      cat = pickNavalCategory(state, iso, P, nivel, true);
      if (!cat && buyShortfall(state, iso, navalDef(state, iso, "corbeta", nivel).cost)) cat = "corbeta";
    }
  }
  return !!cat && startRecruitCategory(state, puerto.id, cat);
}

// Variante que se reclutaría: la más moderna que admiten su tecnología y el
// puerto (la que startRecruitCategory prefiere).
function navalDef(state, iso, cat, portLevel) {
  const c = state.countries[iso];
  let tier = Math.min(c.researchedTier ?? 1, portLevel);
  if (cat === "suministro") tier = tier >= 2 ? 2 : 0; // solo existe el de tier 2
  return NAVAL_UNITS[`${prefijo(c.doctrine)}-${tier}-${cat}`];
}

// Compra en el mercado los suministros y el combustible que faltan para
// `cost`, en lotes, si el dinero alcanza para eso Y para el propio gasto con un
// colchón. Devuelve true si tras la compra ya se puede pagar. La usa también el
// puerto (ai.js): el suministro que le falta a un bot para el barco es el mismo
// que le falta para la obra.
export function buyShortfall(state, iso, cost) {
  const r = state.countries[iso].resources;
  if ((cost.manpower || 0) > r.manpower) return false; // la gente no se compra
  const lote = Math.min(...C.MARKET_LOTS);
  const falta = {};
  let gasto = 0;
  for (const res of ["supplies", "fuel"]) {
    const n = Math.max(0, (cost[res] || 0) - r[res]);
    if (!n) continue;
    falta[res] = Math.ceil(n / lote) * lote;
    gasto += falta[res] * C.MARKET[res].buy;
  }
  if (!gasto) return canAfford(state, iso, cost);
  if (r.money < (gasto + (cost.money || 0)) * C.AI_MARKET_MARGIN) return false;
  for (const [res, qty] of Object.entries(falta)) {
    if (!trade(state, iso, res, qty, "buy").ok) return false;
  }
  return canAfford(state, iso, cost);
}

// Clase de barco a reclutar según el carácter. Con `soloPagable`, solo entre
// las que puede pagar ya.
export function pickNavalCategory(state, iso, P, portLevel = 1, soloPagable = false) {
  const oriental = state.countries[iso].doctrine === "oriental";
  const pairs = [];
  for (const [cat, base] of Object.entries(BASE_MIX)) {
    if (!base) continue;
    const def = navalDef(state, iso, cat, portLevel);
    if (!def) continue;
    if (soloPagable && !canAfford(state, iso, def.cost)) continue;
    let w = base * (P.navyMix?.[cat] ?? 1);
    // El submarino es el arma naval fuerte de Oriente (docs/NAVAL.md)
    if (oriental && cat === "submarino") w *= 1.5;
    if (w > 0) pairs.push([cat, w]);
  }
  // Un buque de suministros, y solo uno, cuando ya tiene barcos con celdas que llenar
  if (P.navyMix?.suministro !== 0 && navalUnitsOf(state, iso).filter((u) => misilesDef(u.type)).length >= C.AI_SUPPLY_MIN_SHIPS
    && !navalUnitsOf(state, iso).some((u) => esSuministro(u.type)) && !enGrada(state, iso, "suministro")) {
    const def = navalDef(state, iso, "suministro", portLevel);
    if (def && (!soloPagable || canAfford(state, iso, def.cost))) pairs.push(["suministro", 0.3]);
  }
  const total = pairs.reduce((a, [, w]) => a + w, 0);
  if (!total) return null;
  let r = Math.random() * total;
  for (const [cat, w] of pairs) {
    r -= w;
    if (r <= 0) return cat;
  }
  return pairs[0][0];
}

// Poder de una lista de unidades: el mismo criterio que aiMilitary
function powerOf(list) {
  return list.reduce((s, u) => s + hpFrac(u) * ((unitDef(u.type)?.cost.money || 5000) / 5000), 0);
}

const geo = (pid) => {
  const p = S.provinces.get(pid);
  return p ? [p.cx, p.cy] : null;
};

// La celda de mar junto a un puerto propio más cercana
function fondeadero(state, iso, pos) {
  const yo = geo(pos);
  let mejor = null;
  let bestD = Infinity;
  for (const p of coastalProvinces(state, iso)) {
    if (!(state.provinces[p.id].buildings.puerto > 0)) continue;
    for (const e of S.edges.get(p.id) || []) {
      if (!S.provinces.get(e.to)?.isSea) continue;
      const d = distKm(yo, geo(e.to));
      if (d < bestD) { bestD = d; mejor = e.to; }
    }
  }
  return mejor;
}

// Recarga de misiles (docs/MISSILES.md §8). El barco que agota una de sus armas
// deja la línea hasta estar lleno: espera al buque de suministros si viene
// hacia él, y si no vuelve a puerto. `u.recarga` es la marca, y no una `task`,
// porque el movimiento borra la tarea en cada salto y la flota se lo llevaría de
// vuelta al frente a medio cargar.
export function aiRecarga(state, iso, battles) {
  const flota = navalUnitsOf(state, iso);
  const apoyo = buquesSuministro(state).filter((s) => s.owner === iso);
  const vacios = [];
  for (const u of flota) {
    if (!misilesDef(u.type)) continue;
    const f = fraccionMisiles(u);
    if (u.recarga ? f >= 0.95 : f >= C.AI_RELOAD_BELOW) { delete u.recarga; continue; }
    const aqui = !sitioRecarga(state, u, apoyo).motivo;
    if (aqui && !puedePagarMisil(state, iso)) { delete u.recarga; continue; } // sin dinero no hay nada que esperar
    u.recarga = true;
    if (aqui || u.edgeLeft || u.path.length || battles.has(u.pos)) continue;
    vacios.push(u);
  }
  // Los de suministros van a donde hay alguien vacío; si no, se quedan
  const atendidos = new Set(apoyo.filter((s) => s.path.length).map((s) => s.path[s.path.length - 1]));
  for (const s of apoyo) {
    if (s.edgeLeft || s.path.length) continue;
    const u = vacios.filter((x) => !atendidos.has(x.pos))
      .sort((a, b) => distKm(geo(s.pos), geo(a.pos)) - distKm(geo(s.pos), geo(b.pos)))[0];
    if (u && distKm(geo(s.pos), geo(u.pos)) <= C.AI_SUPPLY_RANGE_KM && orderMove(state, s, u.pos)) atendidos.add(u.pos);
  }
  for (const u of vacios) {
    if (atendidos.has(u.pos)) continue;
    const casa = fondeadero(state, iso, u.pos);
    if (!casa || !orderMove(state, u, casa)) delete u.recarga;
  }
}

// Maniobra de la flota en guerra
export function aiNaval(state, iso, vis, P, battles) {
  const c = state.countries[iso];
  aiRecarga(state, iso, battles); // también en paz: a la guerra se llega lleno
  if (!c.wars.length) return;
  const flota = navalUnitsOf(state, iso).filter((u) => unitDef(u.type)?.category !== "transporte" && !esSuministro(u.type) && !u.recarga);
  if (!flota.length) return;

  // Soltar órdenes que ya no tienen sentido: el blanco se fue o ya no hay guerra
  for (const u of flota) {
    if (u.task?.kind !== "naval") continue;
    const sigue = state.units.some(
      (x) => !x.dead && x.pos === u.task.pid && atWar(state, iso, x.owner)
    );
    if (u.task.mode === "flota" && !sigue) u.task = null;
    else if (u.task.mode === "costa" && !atWar(state, iso, u.task.enemy)) u.task = null;
  }

  const libres = flota.filter((u) => !u.edgeLeft && !u.path.length && !u.task && !battles.has(u.pos));
  if (!libres.length) return;
  const miPoder = powerOf(libres);
  const centro = geo(libres[0].pos);
  if (!centro) return;

  // 1) Flotas enemigas que VE y puede batir, la más cercana primero
  const porCelda = new Map();
  for (const x of state.units) {
    if (x.dead || x.embarked || !isNaval(x.type) || !atWar(state, iso, x.owner)) continue;
    if (!vis.union.has(x.pos) || !seVe(state, iso, x)) continue;
    if (!porCelda.has(x.pos)) porCelda.set(x.pos, []);
    porCelda.get(x.pos).push(x);
  }
  let blanco = null;
  let mejor = Infinity;
  for (const [pid, enemigos] of porCelda) {
    const km = distKm(centro, geo(pid));
    if (km > C.AI_NAVAL_RANGE_KM || km >= mejor) continue;
    if (miPoder <= powerOf(enemigos) * P.attackRatio) continue;
    blanco = pid;
    mejor = km;
  }
  if (blanco) {
    mandar(state, libres, blanco, { kind: "naval", mode: "flota", pid: blanco });
    return;
  }

  // 2) Sin flota a la vista: acercar el grupo a la costa enemiga, pero solo si
  //    lleva destructores con misil de crucero. Una flota de corbetas junto a
  //    una costa enemiga no hace nada más que ofrecerse a la aviación.
  const conMisil = libres.filter((u) => strikeWeaponsFor(u.type).some((s) => s.weapon.objetivos === "provincia-terrestre"));
  if (!conMisil.length) return;
  const alcance = Math.min(...conMisil.map((u) =>
    strikeWeaponsFor(u.type).find((s) => s.weapon.objetivos === "provincia-terrestre").rangoKm));
  let costa = null;
  let enemigo = null;
  mejor = Infinity;
  for (const p of S.land) {
    if (p.isSea) continue;
    const ctrl = controller(state.provinces[p.id]);
    if (!ctrl || !atWar(state, iso, ctrl) || !isCoastal(p.id)) continue;
    const km = distKm(centro, [p.cx, p.cy]);
    if (km < mejor) { mejor = km; costa = p; enemigo = ctrl; }
  }
  // Ya está a tiro: quedarse quieto es lo correcto, aiMissiles dispara solo
  if (!costa || mejor <= alcance * 0.8 || mejor > C.AI_NAVAL_RANGE_KM) return;
  const celda = (S.edges.get(costa.id) || []).map((e) => e.to).find((t) => S.provinces.get(t)?.isSea);
  if (!celda) return;
  mandar(state, libres, celda, { kind: "naval", mode: "costa", pid: celda, enemy: enemigo });
}

// Batalla (docs/NAVAL.md §Batalla): los barcos de cada celda disparan juntos contra la
// flota más gorda que vean a tiro, y apagan el radar cuando el volador vigila por ellos.
export function aiSalvas(state, iso, vis) {
  const guerra = !!state.countries[iso]?.wars.length;
  const flota = navalUnitsOf(state, iso);
  if (!flota.length) return;
  const ojos = guerra ? state.units.filter((u) => u.owner === iso && !u.dead && !u.embarked && !state.provinces[u.pos]
    && unitDef(u.type)?.category === "awacs") : [];
  for (const u of flota) {
    if (llevaRadar(u.type) && ojos.some((o) => distKm(geo(o.pos), geo(u.pos)) <= sensoresDe(o.type).identifica)) u.radarOff = true;
    else delete u.radarOff;
  }
  if (!guerra) return;

  const celdas = new Map();
  for (const u of flota) {
    if (u.edgeLeft || !strikeWeaponsFor(u.type).some((s) => s.weapon.contra === "superficie")) continue;
    // La salva la da la formación entera o, si van sueltos, los de la celda
    const k = u.formation || u.pos;
    if (!celdas.has(k)) celdas.set(k, []);
    celdas.get(k).push(u);
  }
  for (const barcos of celdas.values()) {
    const { pos } = barcos[0];
    const listos = listosSalva(state, barcos[0]);
    if (!listos.n || listos.barcos * 2 < barcos.length) continue; // medio grupo recargando: espera y tira junto
    const porCelda = new Map();
    for (const x of state.units) {
      if (x.dead || x.embarked || !atWar(state, iso, x.owner) || !S.provinces.get(x.pos)?.isSea) continue;
      if (!vis.union.has(x.pos) || !blancoNaval({ contra: "superficie" }, x)) continue;
      // Con un simple contacto ve bulto, no fichas
      porCelda.set(x.pos, (porCelda.get(x.pos) || 0) + x.hp * (vis.strong.has(x.pos) ? 1 : 0.5));
    }
    const pid = [...porCelda].filter(([id, hp]) => hp >= 150 && distKm(geo(pos), geo(id)) <= listos.alcance)
      .sort((a, b) => b[1] - a[1])[0]?.[0];
    if (pid) salvaConjunta(state, barcos[0].id, pid);
  }
}

// Los ojos de la flota (docs/NAVAL.md §Ver y ser visto): con flota y en guerra compra
// un radar volador y un helicóptero antisubmarino, uno de cada, y los tiene dando
// vueltas sobre el grupo más grande que le quede a tiro desde su base.
export function aiOjos(state, iso) {
  const c = state.countries[iso];
  const ojos = state.units.filter((u) => u.owner === iso && !u.dead && esOjoNaval(u.type));
  if (!c.wars.length) {
    for (const u of ojos) u.standing = null; // en paz, el que esté fuera acaba su turno y vuelve
    return;
  }
  const flota = navalUnitsOf(state, iso).filter((u) => !esSuministro(u.type));
  if (flota.length >= C.AI_EYES_MIN_SHIPS && (c.researchedTier ?? 1) >= 2) {
    const doc = prefijo(c.doctrine);
    const falta = [`${doc}-2-awacs`, `${doc}-2-helicoptero-asw`].find((t) => !ojos.some((u) => u.type === t) && !enConstruccion(state, iso, t));
    const base = falta && S.land.find((p) => {
      const ps = state.provinces[p.id];
      return ps?.owner === iso && !ps.occupier && ps.buildings.aerobase >= 2 && (ps.recruits?.length || 0) < C.RECRUIT_SLOTS;
    });
    if (base && buyShortfall(state, iso, unitDef(falta).cost)) startRecruit(state, base.id, falta);
  }
  if (!flota.length || !ojos.length) return;
  const porCelda = new Map();
  for (const u of flota) porCelda.set(u.pos, (porCelda.get(u.pos) || 0) + 1);
  const celdas = [...porCelda].sort((a, b) => b[1] - a[1]).map(([pid]) => pid);
  for (const u of ojos) {
    if (u.embarked || u.edgeLeft || u.path.length) continue;
    if (u.standing && celdas.some((pid) => distKm(geo(pid), geo(u.standing.pid)) <= C.AI_EYES_MOVE_KM)) continue;
    const pid = celdas.find((x) => airRangeInfo(state, u, x).ok);
    if (pid) orderPatrol(state, u, pid);
  }
}

function enConstruccion(state, iso, type) {
  for (const pid in state.provinces) {
    const ps = state.provinces[pid];
    if (ps.owner === iso && (ps.recruits || []).some((r) => r.type === type)) return true;
  }
  return false;
}

// La flota va junta: se ordena a todas las libres, hasta el máximo sin
// penalización de apilamiento. orderMove borra la tarea (es una orden nueva),
// así que se asigna después.
function mandar(state, barcos, pid, tarea) {
  for (const u of barcos.slice(0, C.AI_NAVAL_GROUP)) {
    if (u.pos === pid) continue;
    if (orderMove(state, u, pid)) u.task = { ...tarea };
  }
}

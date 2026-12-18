// Grupo de portaviones: reunir aviones y escoltas (docs/GRUPO-PORTAVIONES.md).
//
// Aquí no hay reglas de combate ni teletransporte: todo son órdenes que ya
// existían (volar a cubierta, navegar, formar, volver a base) dadas desde un
// solo sitio. Un avión embarca volando y una escolta se une cuando llega.
import { S, unitDef, isNaval, controller, distKm } from "./state.js";
import { CARRIER_CAPACITY, CARRIER_CAPABLE, AIR_WEAPONS, NAVAL_AA, squadronSize, deckUsed } from "../data/air-combat-data.js";
import { orderBoard, orderJoin, orderReturnToBase, orderStop } from "./movement.js";
import { groupMembers, detachUnit, mergeUnits, mergeBlocker, leadRank, MAX_MEMBERS } from "./formations.js";
import { ensureAmmo } from "./air-combat.js";

const km = (a, b) => {
  const p = S.provinces.get(a), q = S.provinces.get(b);
  return p && q ? distKm([p.cx, p.cy], [q.cx, q.cy]) : Infinity;
};
const cerca = (pid) => (a, b) => km(a.pos, pid) - km(b.pos, pid);

// Foto del grupo: barcos, aviación a bordo y lo que viene de camino
export function carrierGroup(state, carrier) {
  const barcos = groupMembers(state, carrier);
  const portaviones = barcos.filter((u) => CARRIER_CAPACITY[u.type]);
  const ids = new Set(portaviones.map((c) => c.id));
  const g = { barcos, portaviones, aBordo: [], volando: [], navegando: [], plazas: 0, ocupadas: 0 };
  for (const c of portaviones) g.plazas += CARRIER_CAPACITY[c.type];
  for (const u of state.units) {
    if (u.dead) continue;
    if (ids.has(u.embarked)) g.aBordo.push(u);
    else if (u.task?.kind === "board" && ids.has(u.task.carrierId)) g.volando.push(u);
    else if (u.task?.kind === "join" && ids.has(u.task.carrierId)) g.navegando.push(u);
  }
  for (const u of [...g.aBordo, ...g.volando]) g.ocupadas += squadronSize(u.type);
  return g;
}

// Aviones de cubierta que este país puede tener, más los que ya tenga
export function deckTypes(state, iso) {
  const doc = state.countries[iso].doctrine;
  const tiene = new Set(state.units.filter((u) => !u.dead && u.owner === iso).map((u) => u.type));
  return [...CARRIER_CAPABLE].filter((t) => unitDef(t).doctrine === doc || tiene.has(t));
}

// Escuadrones libres: posados en una base aérea propia y sin misión
export function squadronsAshore(state, carrier, type) {
  return state.units.filter((u) => {
    if (u.dead || u.type !== type || u.owner !== carrier.owner || u.embarked || u.edgeLeft || u.path.length || u.task) return false;
    const ps = state.provinces[u.pos];
    return ps && controller(ps) === u.owner && (ps.buildings.aerobase || 0) >= 1;
  }).sort(cerca(carrier.pos));
}

export function addSquadron(state, carrier, type) {
  const g = carrierGroup(state, carrier);
  const n = squadronSize(type);
  const destino = g.portaviones.find((c) => {
    const vienen = g.volando.filter((u) => u.task.carrierId === c.id).reduce((s, u) => s + squadronSize(u.type), 0);
    return deckUsed(state, c.id) + vienen + n <= CARRIER_CAPACITY[c.type];
  });
  if (!destino) return { ok: false, msg: "No caben más aeronaves" };
  const libres = squadronsAshore(state, carrier, type);
  if (!libres.length) return { ok: false, msg: "No te queda ninguno en tus bases" };
  // Una base sin ruta no bloquea a las demás; con cinco intentos basta
  for (const u of libres.slice(0, 5)) {
    if (!orderBoard(state, u, destino)) continue;
    u.standing = null;
    return { ok: true, unit: u, msg: `${unitDef(type).name}: escuadrón en camino` };
  }
  return { ok: false, msg: "No encuentra ruta hasta el portaviones" };
}

// Devuelve un escuadrón a tierra: primero el que aún viene de camino
export function removeSquadron(state, carrier, type, unitId = null) {
  const g = carrierGroup(state, carrier);
  const vuela = g.volando.filter((u) => u.type === type).pop();
  const u = g.aBordo.find((x) => x.id === unitId && x.type === type) || vuela || g.aBordo.filter((x) => x.type === type).pop();
  if (!u) return { ok: false, msg: "No hay ninguno que quitar" };
  if (!u.embarked) {
    if (!orderReturnToBase(state, u)) orderStop(state, u);
    if (u.task?.kind === "board") u.task = null;
    return { ok: true, msg: "Escuadrón de vuelta a su base" };
  }
  const c = g.portaviones.find((x) => x.id === u.embarked);
  if (c.edgeLeft) return { ok: false, msg: "El portaviones navega: espera a que se detenga para despegar" };
  u.embarked = null;
  u.pos = c.pos;
  u.path = [];
  u.edgeLeft = null;
  if (!orderReturnToBase(state, u)) {
    u.embarked = c.id; // sin base a la que ir no despega
    return { ok: false, msg: "No hay ninguna base aérea tuya a su alcance" };
  }
  return { ok: true, msg: "Escuadrón de vuelta a tierra" };
}

// Barcos sueltos que podrían unirse, el más cercano primero
export function freeShips(state, carrier, type = null) {
  return state.units.filter((u) =>
    !u.dead && u.owner === carrier.owner && u.id !== carrier.id && isNaval(u.type) && (!type || u.type === type) &&
    !u.formation && u.task?.kind !== "join"
  ).sort(cerca(carrier.pos));
}

// Clases de barco que enseña el panel: las que tienes sueltas o en el grupo
export function shipTypes(state, carrier) {
  const g = carrierGroup(state, carrier);
  const t = new Set([...g.barcos.filter((u) => u.id !== carrier.id), ...g.navegando, ...freeShips(state, carrier)].map((u) => u.type));
  return [...t].sort((a, b) => leadRank(a) - leadRank(b) || a.localeCompare(b));
}

export function addShip(state, carrier, type) {
  const g = carrierGroup(state, carrier);
  if (g.barcos.length + g.navegando.length >= MAX_MEMBERS) return { ok: false, msg: `Un grupo no puede pasar de ${MAX_MEMBERS} barcos` };
  const libres = freeShips(state, carrier, type);
  if (!libres.length) return { ok: false, msg: "No te queda ninguno libre" };
  const nombre = unitDef(type).name;
  for (const u of libres.slice(0, 3)) {
    if (!mergeBlocker(state, [carrier.id, u.id])) {
      mergeUnits(state, [carrier.id, u.id]);
      return { ok: true, unit: u, msg: `${nombre} se une al grupo` };
    }
    if (orderJoin(state, u, carrier)) return { ok: true, unit: u, msg: `${nombre} va hacia el grupo` };
  }
  return { ok: false, msg: "No encuentra ruta por mar hasta el grupo" };
}

export function removeShip(state, carrier, type) {
  const g = carrierGroup(state, carrier);
  const viene = g.navegando.filter((u) => u.type === type).pop();
  if (viene) {
    viene.task = null;
    orderStop(state, viene);
    return { ok: true, msg: "Ya no acude al grupo" };
  }
  const u = g.barcos.filter((x) => x.type === type && x.id !== carrier.id).pop();
  if (!u) return { ok: false, msg: "No hay ninguno que quitar" };
  detachUnit(state, u.id);
  return { ok: true, msg: `${unitDef(type).name} deja el grupo` };
}

// Fuerza del grupo de 0 a 5 con lo que hay MONTADO y a bordo. Es una guía para
// ver qué falta, no entra en ningún combate.
export function groupStrength(state, carrier) {
  const g = carrierGroup(state, carrier);
  const n = { aire: 0, barcos: 0, tierra: 0, submarinos: 0 };
  for (const u of g.aBordo) {
    const ammo = ensureAmmo(u);
    for (const id in ammo) {
      const w = AIR_WEAPONS[id];
      if (w.tipo === "aa") n.aire += ammo[id] / 9;
      else if (w.clases.length === 5 && w.clases.includes("destructor")) n.barcos += ammo[id] / 4;
      else n.tierra += ammo[id] / 4;
    }
  }
  for (const u of g.barcos) {
    const T = unitDef(u.type);
    n.aire += (NAVAL_AA[u.type]?.pk || 0) * 1.3;
    if (CARRIER_CAPACITY[u.type]) continue; // solo, un portaviones apenas se defiende
    n.barcos += T.attack.destructor / 18;
    n.tierra += T.attack.infanteria / 40;
    n.submarinos += T.attack.submarino / 28;
  }
  for (const k in n) n[k] = Math.min(5, Math.round(n[k]));
  return n;
}

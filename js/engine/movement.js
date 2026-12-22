// Movimiento: coste de aristas, pathfinding (Dijkstra) y avance por tick.
// Reglas por clase de unidad: terrestre por tierra, y por mar solo embarcándose
// en un puerto propio · naval solo mar · aéreo todo (vuelo).
import * as C from "../data/constants.js";
import { S, unitDef, isNaval, controller, atWar, log, aBordo, combatDef, unitGeoPos, hpFrac, soloMira, cubiertaRota } from "./state.js";
// AIR_LOADOUTS se toma del módulo de DATOS, no de air-combat.js: ese importa
// movement.js y la dependencia circular dejaría la tabla sin inicializar.
import { CARRIER_CAPACITY, CARRIER_CAPABLE, AIR_LOADOUTS, SQUADRON_AIRCRAFT, firmaDe } from "../data/air-combat-data.js";
import { formationSpeedType, formationMembers, mergeUnits, mergeBlocker, MAX_MEMBERS } from "./formations.js";
import { seVe, esSubmarino } from "./sensors.js";

export function edgeMinutes(unitType, fromP, toP, strait) {
  const d = distKm([fromP.cx, fromP.cy], [toP.cx, toP.cy]);
  const u = unitDef(unitType);
  // Tropa de tierra en un tramo de mar: va embarcada, a la velocidad del
  // transporte y sin terreno. Subir a bordo en el puerto cuesta EMBARK_MINUTES.
  if (u && !u.air && !isNaval(unitType) && (fromP.isSea || toP.isSea)) {
    const embarque = !fromP.isSea && toP.isSea ? C.EMBARK_MINUTES : 0;
    return (d / (C.SEALIFT_SPEED * C.MOVE_SPEED_MULT)) * 60 + embarque;
  }
  const hours = d / ((u?.speed || 20) * C.MOVE_SPEED_MULT);
  const mult = u?.air
    ? 1 // los aéreos ignoran terreno y estrechos
    : (C.TERRAIN_MOVE_MULT[toP.terrain] || 1) * (strait ? C.STRAIT_COST_MULT : 1);
  return hours * 60 * mult;
}

// Distancia por tierra (haversine) entre dos puntos [lon,lat]
function distKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function edgeInfo(fromId, toId) {
  const e = (S.edges.get(fromId) || []).find((x) => x.to === toId);
  return e || null;
}

// `porMar`: la tropa de tierra puede embarcarse. Solo desde un puerto propio
// (`from` es la provincia de la que sale); una vez en el mar, sigue por el mar.
function canEnter(state, unit, pid, from = null, porMar = false) {
  const cell = S.provinces.get(pid);
  if (isNaval(unit.type)) return !!cell?.isSea;              // barcos: solo mar
  const def = unitDef(unit.type);
  if (cell?.isSea) {
    if (def?.air) return true;                               // el mar abierto no tiene dueño
    if (!porMar) return false;
    const origen = S.provinces.get(from);
    if (origen?.isSea) return true;                          // ya navegando
    const ps = state.provinces[from];
    return !!ps && controller(ps) === unit.owner && (ps.buildings?.puerto || 0) >= 1;
  }
  // Territorio de otro país. Los aparatos que pueden sobrevolar —drones y
  // furtivos, ver canOverfly— entran sin permiso: nadie declara la guerra por
  // algo que no ha visto. Todo lo demás, tropa o aviación convencional,
  // necesita ser el dueño o estar ya en guerra.
  if (def?.air && canOverfly(unit)) return true;
  const ctrl = controller(state.provinces[pid]);
  return ctrl === unit.owner || atWar(state, unit.owner, ctrl);
}

// ¿Puede este aparato meterse en espacio aéreo (o aguas) de otro sin que cuente
// como declaración de guerra? Drones siempre; tripulados solo si su firma de
// radar está por debajo del umbral furtivo. Atacar sigue siendo guerra en todos
// los casos: esto es entrar y mirar, no disparar.
//
// Recibe la FICHA y no el modelo: un F-35 con misiles por fuera deja de ser furtivo.
export function canOverfly(unit) {
  const def = unitDef(unit?.type);
  if (!def?.air) return false;
  if (def.category === "drone") return true;
  return firmaDe(unit) >= C.STEALTH_OVERFLIGHT_RCS;
}

// País neutral que impide entrar en `pid`, o null si se puede. Lo usa la interfaz
// para ofrecer la declaración de guerra en vez de un "sin ruta" seco. Solo aplica
// a fuerzas de superficie: `aereo` a true significa que no hay nada que declarar.
export function neutralBlocker(state, iso, pid, aereo = false) {
  if (aereo) return null;
  const cell = S.provinces.get(pid);
  if (!cell || cell.isSea) return null;
  const ctrl = controller(state.provinces[pid]);
  if (!ctrl || ctrl === iso || atWar(state, iso, ctrl)) return null;
  return ctrl;
}

// ---------------------------------------------------------------------------
// Radio de acción aéreo
// ---------------------------------------------------------------------------

// Radio de acción de ESTE aparato, en km. null si no es aéreo.
export function airRangeKm(unitType) {
  const def = unitDef(unitType);
  if (!def?.air) return null;
  return C.AIR_RANGE_KM_BY_TYPE[unitType]
    ?? C.AIR_RANGE_KM[def.category]?.[def.tier ?? 1]
    ?? null;
}

// Base de la que depende un aparato: el aeródromo propio (pista ≥ 1) o el
// portaviones propio más cercano. Es el centro del círculo de alcance que pinta
// el mapa y contra el que se mide cada orden. Devuelve { pid, cx, cy, carrier }.
//
// El aparato embarcado no busca nada: su base es el buque que lo lleva, y el
// radio le viaja con él. Es justo para lo que sirve un portaviones.
export function airBaseFor(state, unit) {
  const def = unitDef(unit.type);
  if (!def?.air) return null;
  if (unit.embarked) {
    const buque = state.units.find((x) => x.id === unit.embarked && !x.dead);
    const cel = buque && S.provinces.get(buque.pos);
    return cel ? { pid: buque.pos, cx: cel.cx, cy: cel.cy, carrier: buque.id } : null;
  }
  const from = S.provinces.get(unit.pos);
  if (!from) return null;
  let mejor = null;
  const probar = (pid, cx, cy, carrier) => {
    const km = distKm([from.cx, from.cy], [cx, cy]);
    if (!mejor || km < mejor.km) mejor = { pid, cx, cy, km, carrier };
  };
  for (const p of S.land) {
    if (p.isSea) continue;
    const ps = state.provinces[p.id];
    if (!ps || controller(ps) !== unit.owner) continue;
    if ((ps.buildings?.aerobase || 0) < 1) continue;
    probar(p.id, p.cx, p.cy, null);
  }
  if (CARRIER_CAPABLE.has(unit.type)) {
    for (const c of state.units) {
      if (c.dead || c.embarked || c.owner !== unit.owner || !CARRIER_CAPACITY[c.type]) continue;
      const cel = S.provinces.get(c.pos);
      if (cel) probar(c.pos, cel.cx, cel.cy, c.id);
    }
  }
  return mejor;
}

// ¿Es `pid` una base propia donde este aparato puede quedarse? Un aeródromo
// propio con pista, o un portaviones propio con plaza libre si es de cubierta.
function esBasePropia(state, unit, pid) {
  const cel = S.provinces.get(pid);
  if (!cel) return false;
  if (cel.isSea) return carrierBerths(state, unit, pid).length > 0;
  const ps = state.provinces[pid];
  return !!ps && controller(ps) === unit.owner && (ps.buildings?.aerobase || 0) >= 1;
}

// ¿Le da el combustible para plantarse en `pid`? Sin ninguna base propia el
// límite no se aplica: dejar a toda la aviación clavada en el sitio por no tener
// aeródromo sería castigar al jugador por algo que no puede arreglar en el
// momento. Devuelve el detalle para que la interfaz diga cuánto se pasa en vez
// de un "no" seco.
//
// Hay DOS límites, y la diferencia es la que separa una misión de una mudanza:
//
//   · RADIO DE COMBATE (airRangeKm) para cualquier destino normal. Es ida Y
//     vuelta: el aparato tiene que poder volver a casa.
//   · RADIO DE TRASLADO (×FERRY_MULT) cuando el destino es OTRA BASE PROPIA.
//     Ahí no vuelve —se queda a vivir allí— así que el mismo depósito le cunde
//     el doble. Es lo que en aviación se llama un vuelo de ferry.
//
// Sin esta distinción, llevar un escuadrón al aeródromo que acabas de construir
// al otro lado del país era imposible, aunque fuera exactamente para eso para lo
// que lo habías construido.
export function airRangeInfo(state, unit, pid) {
  const radioKm = airRangeKm(unit.type);
  const destino = S.provinces.get(pid);
  if (radioKm == null || !destino) return { ok: true };

  // Apontar en un portaviones propio NO tiene límite de alcance. Un portaviones
  // es una base que se mueve, y suele estar en mitad de un océano lejísimos de
  // cualquier aeródromo: si el avión no pudiera llegar nunca hasta él, el ala
  // embarcada sería inservible y el buque, un adorno carísimo. El freno ya está
  // en otro sitio —solo la aviación de cubierta (CARRIER_CAPABLE) puede, y el
  // buque tiene que tener plaza libre—, así que no hace falta uno más.
  if (carrierBerths(state, unit, pid).length) return { ok: true, apontaje: true, radioKm };

  const base = airBaseFor(state, unit);
  if (!base) return { ok: true, sinBase: true, radioKm };
  const km = distKm([base.cx, base.cy], [destino.cx, destino.cy]);
  const traslado = esBasePropia(state, unit, pid);
  const tope = traslado ? radioKm * C.FERRY_MULT : radioKm;
  return { ok: km <= tope, km: Math.round(km), radioKm, tope: Math.round(tope), traslado, base };
}

export function findPath(state, unit, targetId) {
  const start = unit.pos;
  if (start === targetId) return null;
  if (!S.provinces.has(targetId)) return null;
  // Lo imposible se descarta sin buscar: recorrer el mapa entero para acabar en "no hay ruta"
  // era lo más caro de todo (50-70 ms por orden).
  const cel = S.provinces.get(targetId);
  if (isNaval(unit.type) ? mares().get(start) !== mares().get(targetId) || !cel.isSea : !cel.isSea && !canEnter(state, unit, targetId)) return null;
  // Tropa de tierra: primero por tierra, y solo si no hay camino, por mar. Así
  // la búsqueda por el océano (miles de celdas) solo se paga cuando hace falta,
  // y nadie se embarca para ir a la provincia de al lado. La que ya navega solo
  // tiene el mar.
  const def = unitDef(unit.type);
  const tierra = def && !def.air && !isNaval(unit.type);
  if (tierra && !aBordo(unit)) {
    return dijkstra(state, unit, targetId, false) || (hayDesembarco(state, unit, targetId) ? dijkstra(state, unit, targetId, true) : null);
  }
  return dijkstra(state, unit, targetId, tierra);
}

// ¿Tiene sentido buscar por mar? Hace falta un puerto propio al que se llegue andando y que
// al destino se llegue desde alguna costa. Son unas pocas provincias; sin mirarlo, cada
// unidad encerrada repasaba el océano entero y un turno de bots podía durar 4 segundos.
function hayDesembarco(state, unit, targetId) {
  const alcanza = (desde, vale) => {
    const vistas = new Set([desde]), cola = [desde];
    while (cola.length) {
      const cur = cola.pop();
      for (const e of S.edges.get(cur) || []) {
        if (S.provinces.get(e.to)?.isSea) { if (vale(cur, e.to)) return true; continue; }
        if (vistas.has(e.to) || !canEnter(state, unit, e.to)) continue;
        vistas.add(e.to);
        cola.push(e.to);
      }
    }
    return false;
  };
  const de = mares(), sale = new Set(); // los mares a los que puede salir: el de un lago no lleva al océano
  alcanza(unit.pos, (cur, mar) => { if (canEnter(state, unit, mar, cur, true)) sale.add(de.get(mar)); return false; });
  if (!sale.size) return false;
  return S.provinces.get(targetId).isSea ? sale.has(de.get(targetId)) : alcanza(targetId, (cur, mar) => sale.has(de.get(mar)));
}

// A qué mar pertenece cada celda: dos sin conexión llevan números distintos
let _mares = null, _maresDe = null;
function mares() {
  if (_maresDe === S.edges) return _mares;
  _maresDe = S.edges;
  _mares = new Map();
  let n = 0;
  for (const p of S.provinceList) {
    if (!p.isSea || _mares.has(p.id)) continue;
    const cola = [p.id];
    _mares.set(p.id, ++n);
    while (cola.length) for (const e of S.edges.get(cola.pop()) || []) {
      if (_mares.has(e.to) || !S.provinces.get(e.to)?.isSea) continue;
      _mares.set(e.to, n);
      cola.push(e.to);
    }
  }
  return _mares;
}

// Posición de una provincia en la esfera, en km. La cuerda entre dos puntos nunca es más
// larga que el camino real, así que sirve de estimación segura y sale con una raíz.
const enEsfera = new Map();
function punto(pid) {
  let v = enEsfera.get(pid);
  if (!v) {
    const p = S.provinces.get(pid), a = (p.cy * Math.PI) / 180, o = (p.cx * Math.PI) / 180;
    enEsfera.set(pid, (v = [6371 * Math.cos(a) * Math.cos(o), 6371 * Math.cos(a) * Math.sin(o), 6371 * Math.sin(a)]));
  }
  return v;
}
const TERRENO_MIN = Math.min(1, ...Object.values(C.TERRAIN_MOVE_MULT));

// Dijkstra guiado (A*): mira antes las celdas que acercan al destino. Da una ruta igual de
// corta que mirando en todas direcciones, y un barco que cruza el océano deja de repasar
// miles de celdas del lado contrario, que era la mitad de lo que tardaban los bots.
function dijkstra(state, unit, targetId, porMar) {
  const start = unit.pos;
  const u = unitDef(unit.type);
  const vel = (u?.speed || 20) * C.MOVE_SPEED_MULT / (u?.air ? 1 : TERRENO_MIN);
  const minPorKm = 60 / (porMar ? Math.max(vel, C.SEALIFT_SPEED * C.MOVE_SPEED_MULT) : vel);
  const [mx, my, mz] = punto(targetId);
  const falta = (pid) => { const [x, y, z] = punto(pid); return Math.hypot(x - mx, y - my, z - mz) * minPorKm * 0.999999; };
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const visited = new Set();
  const pq = new Monticulo();
  pq.push(falta(start), start);

  while (pq.size) {
    const [, cur] = pq.pop();
    if (visited.has(cur)) continue;
    const d = dist.get(cur);
    visited.add(cur);
    if (cur === targetId) break;
    for (const e of S.edges.get(cur) || []) {
      if (visited.has(e.to)) continue;
      if (!canEnter(state, unit, e.to, cur, porMar)) continue;
      const nd = d + edgeMinutes(unit.type, S.provinces.get(cur), S.provinces.get(e.to), e.strait);
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, cur);
        pq.push(nd + falta(e.to), e.to);
      }
    }
  }
  if (!prev.has(targetId)) return null;

  const path = [];
  let cur = targetId;
  while (cur !== start) {
    path.unshift(cur);
    cur = prev.get(cur);
  }
  return path;
}

// Cola de prioridad mínima (montículo binario). Antes era un array reordenado
// entero en cada paso: con el mar abierto a la tropa, una búsqueda que cruza el
// océano visita miles de celdas y eso pasaba a ser cuadrático.
class Monticulo {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(k, v) {
    const a = this.a;
    a.push([k, v]);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

// Portaviones propios con plaza libre en `pid` donde ESTA aeronave puede apontar.
// Vive aquí, y no en air-combat.js, porque es una regla de DESTINO: sin ella el
// pathfinding rechazaba cualquier sector de mar para un avión y la aviación
// embarcada era inalcanzable (el avión nunca podía volar hasta el buque).
// Antes se exigía además que el buque estuviera PARADO (!c.edgeLeft). Se quitó:
// un portaviones recoge aviación navegando, eso es lo normal, y la regla dejaba
// sin poder volver a casa a todo el ala embarcada en cuanto el buque zarpaba.
// De que el aparato no se quede volando hacia donde el buque YA NO ESTÁ se
// encarga la tarea "board" (orderBoard / tickBoard).
export function carrierBerths(state, unit, pid) {
  if (!unit || unit.embarked || !CARRIER_CAPABLE.has(unit.type)) return [];
  // En AERONAVES, no en fichas: lo que busca el escuadrón es sitio para sus diez
  // aparatos, y en una cubierta con cinco plazas libres no lo hay (ver
  // SQUADRON_AIRCRAFT en js/data/air-combat-data.js).
  const mide = SQUADRON_AIRCRAFT[unitDef(unit.type)?.category] || 1;
  return state.units.filter((c) => {
    if (c.dead || c.embarked || c.owner !== unit.owner || !CARRIER_CAPACITY[c.type]) return false;
    if (c.pos !== pid || cubiertaRota(c)) return false;
    let ocupado = 0;
    for (const x of state.units) {
      if (x.dead || x.embarked !== c.id) continue;
      ocupado += SQUADRON_AIRCRAFT[unitDef(x.type)?.category] || 1;
    }
    return ocupado + mide <= CARRIER_CAPACITY[c.type];
  });
}

export function orderMove(state, unit, targetId) {
  const cell = S.provinces.get(targetId);
  // Barcos terminan en el mar; terrestres y aéreos no... salvo una aeronave de
  // cubierta cuyo destino es un portaviones propio parado en ese sector: eso no
  // es "quedarse sobre el agua", es ir a aterrizar.
  if (cell?.isSea && !isNaval(unit.type) && !carrierBerths(state, unit, targetId).length) return false;
  if (!cell?.isSea && isNaval(unit.type)) return false;
  if (!airRangeInfo(state, unit, targetId).ok) return false;
  if (!ponerRumbo(state, unit, targetId)) return false;
  unit.task = null;
  // Una orden nueva manda sobre la permanente: si la unidad tenía fuego
  // constante o patrulla en bucle (ver js/engine/standing.js), se acaba aquí.
  unit.standing = null;
  unit.paradas = [targetId];
  return true;
}

// Ruta a tu gusto: añade una parada al FINAL de la ruta que ya lleva. El tramo
// nuevo se calcula desde donde acaba la ruta actual, así que la tropa pasa por
// cada parada en orden en vez de ir por el camino más corto al destino final.
// Sin ruta en curso es una orden de movimiento normal. Solo superficie: la
// aviación tiene su radio de acción, que se mide desde la base, no por etapas.
export function orderAppend(state, unit, targetId) {
  if (unitDef(unit.type)?.air) return false;
  const fin = unit.path.at(-1);
  if (!fin) return orderMove(state, unit, targetId);
  if (fin === targetId) return false;
  const cell = S.provinces.get(targetId);
  if (!cell || (cell.isSea && !isNaval(unit.type)) || (!cell.isSea && isNaval(unit.type))) return false;
  const tramo = findPath(state, { ...unit, pos: fin, edgeLeft: null, path: [] }, targetId);
  if (!tramo?.length) return false;
  unit.path.push(...tramo);
  unit.paradas = [...(unit.paradas || [fin]), targetId];
  unit.task = null;
  unit.standing = null;
  return true;
}

// Pone a la unidad camino de `targetId` desde donde está DE VERDAD.
//
// Parada, sale de su provincia. A mitad de un tramo no pierde lo andado: elige lo
// más rápido entre seguir hasta la provincia a la que iba y continuar desde allí,
// o dar media vuelta y salir por la que dejó atrás. Antes el tramo empezaba de
// cero y la ficha saltaba en el mapa al centro de la provincia de origen.
function ponerRumbo(state, unit, targetId) {
  const tramo = unit.edgeLeft;
  if (!tramo) {
    const path = findPath(state, unit, targetId);
    if (!path?.length) return false;
    unit.path = path;
    unit.edgeLeft = startEdgeFor(state, unit, path[0]);
    return true;
  }

  const atras = unit.pos;
  const delante = tramo.to;
  // Ruta desde uno de los dos extremos; [] si el destino es ese mismo extremo
  const desde = (pid) =>
    pid === targetId ? [] : findPath(state, { ...unit, pos: pid, edgeLeft: null, path: [] }, targetId);
  // Con la velocidad de la FORMACIÓN, no la propia: si cada miembro echara sus
  // cuentas, unos darían la vuelta y otros seguirían.
  const tipo = (unit.formation && formationSpeedType(state, unit.formation)) || unit.type;
  const minutos = (pid, ruta) => {
    let total = 0;
    for (const to of ruta) {
      total += edgeMinutes(tipo, S.provinces.get(pid), S.provinces.get(to), !!edgeInfo(pid, to)?.strait);
      pid = to;
    }
    return total;
  };

  // La vuelta se mide en sentido contrario: el terreno que cuenta es otro
  const vuelta = startEdgeFor(state, { ...unit, pos: delante }, atras);
  const andado = Math.max(0, Math.min(1, 1 - tramo.minutesLeft / (tramo.total || 1)));
  vuelta.minutesLeft = vuelta.total * andado;

  // Si la paz ha cerrado la frontera de delante, se da la vuelta aunque tarde más
  const puedeSeguir = canEnter(state, unit, delante, atras, true);
  const puedeVolver = canEnter(state, unit, atras, delante, true);
  const rSeguir = puedeSeguir || !puedeVolver ? desde(delante) : null;
  const rVolver = puedeVolver ? desde(atras) : null;
  if (!rSeguir && !rVolver) return false;
  const tSeguir = rSeguir ? tramo.minutesLeft + minutos(delante, rSeguir) : Infinity;
  const tVolver = rVolver ? vuelta.minutesLeft + minutos(atras, rVolver) : Infinity;

  if (tSeguir <= tVolver) {
    unit.path = [delante, ...rSeguir];
  } else {
    unit.pos = delante;
    unit.edgeLeft = vuelta;
    unit.path = [atras, ...rVolver];
  }
  return true;
}

// Una formación avanza a la velocidad de su miembro MÁS LENTO. No es solo una
// regla de equilibrio: si cada unidad calculase su propio tramo, el carro
// llegaría antes que la infantería y la formación se desparramaría por media
// docena de provincias. Usando el mismo tipo para todos, llegan juntos.
function startEdgeFor(state, unit, toId) {
  const e = edgeInfo(unit.pos, toId);
  const tipo = (unit.formation && formationSpeedType(state, unit.formation)) || unit.type;
  const total = edgeMinutes(tipo, S.provinces.get(unit.pos), S.provinces.get(toId), !!e?.strait);
  return { to: toId, strait: !!e?.strait, minutesLeft: total, total };
}

// Cancela la ruta pendiente. La unidad NO se teletransporta: termina el tramo que
// ya está recorriendo (media provincia a medio cruzar no existe en el motor) y se
// queda ahí, porque tickMovement solo encadena el siguiente tramo si queda ruta.
export function orderStop(state, unit) {
  if (!unit.edgeLeft && !unit.path.length) return false;
  unit.path = unit.edgeLeft ? [unit.edgeLeft.to] : [];
  unit.task = null;
  unit.standing = null;
  unit.paradas = null;
  return true;
}

// Regreso a base. Un avión no se queda flotando en el aire: "Detener" en vuelo
// lo manda al aeródromo propio más cercano con pista (aerobase ≥ 1). Devuelve la
// provincia de destino, o null si no hay ninguna alcanzable.
// Se prueban las candidatas por cercanía en línea recta y se acepta la primera con
// ruta real, en vez de calcular Dijkstra contra todas las bases del país.
export function orderReturnToBase(state, unit) {
  const from = S.provinces.get(unit.pos);
  if (!from) return null;
  const bases = [];
  for (const p of S.land) {
    if (p.isSea) continue;
    const ps = state.provinces[p.id];
    if (!ps || controller(ps) !== unit.owner) continue;
    if ((ps.buildings.aerobase || 0) < 1) continue;
    bases.push({ id: p.id, km: distKm([from.cx, from.cy], [p.cx, p.cy]) });
  }
  if (!bases.length) return null;
  bases.sort((a, b) => a.km - b.km);
  if (bases[0].id === unit.pos && !unit.edgeLeft) {
    // Ya está sobre su propia base: aterriza aquí mismo. (Si acaba de salir de
    // ella, orderMove le hace dar media vuelta en el aire.)
    unit.path = [];
    unit.task = null;
    unit.standing = null;
    return unit.pos;
  }
  for (const b of bases.slice(0, 8)) {
    if (orderMove(state, unit, b.id)) return b.id;
  }
  return null;
}

// Apontaje al final de la ruta. Si una aeronave termina su viaje sobre un sector
// de mar es porque pidió ir a un portaviones (orderMove no admite otro destino
// marítimo), así que toma cubierta sola en cuanto llega: obligar a un segundo
// clic sobre un avión flotando en mitad del océano no aporta nada.
// El buque puede haber zarpado durante el vuelo; en ese caso el aparato queda
// en el aire y el jugador decide (aterrizar a mano si vuelve, o volver a base).
function landIfCarrier(state, unit) {
  const c = carrierBerths(state, unit, unit.pos)[0];
  if (!c) {
    if (CARRIER_CAPABLE.has(unit.type)) {
      log(state, `${unitDef(unit.type)?.name} llega al sector y no encuentra cubierta libre`, "info");
    }
    return;
  }
  unit.embarked = c.id;
  unit.path = [];
  unit.edgeLeft = null;
  unit.task = null;
  log(state, `${unitDef(unit.type)?.name} toma cubierta en ${unitDef(c.type)?.name}`, "info");
}

// ¿Hay tropa enemiga DETENIDA en la celda de esta unidad? Solo cuenta lo que
// puede combatir: los drones no pelean (js/engine/combat.js los excluye) y una
// unidad de paso tampoco, así que ninguno de los dos frena a nadie.
// Los aéreos no se detienen por esto: un caza no se queda clavado sobre una
// columna de tanques, la sobrevuela.
function enemyPresent(state, unit) {
  if (unitDef(unit.type)?.air) return false;
  return state.units.some(
    (e) =>
      !e.dead && !e.embarked && !e.edgeLeft && e.pos === unit.pos &&
      !unitDef(e.type)?.air &&
      atWar(state, unit.owner, e.owner)
  );
}

// Patrulla: el avión vuela a `pid` y se queda dando vueltas ahí (visualmente ya
// orbita cualquier aeronave parada fuera de su base — ver renderer.js) durante
// AIR_PATROL_MINUTES; al agotarse, tickAirPatrol la manda sola de vuelta.
// Si ya está exactamente en `pid` y sin nada pendiente, patrulla in situ.
// Patrullar. A diferencia de moverse, aquí SÍ vale un sector de mar aunque no
// haya portaviones debajo: patrullar es dar vueltas un rato y volverse a casa, no
// quedarse a vivir sobre el agua —la cuenta atrás acaba en regreso a base—. Es lo
// que permite barrer el mar buscando barcos enemigos sin tener flota allí.
export function orderPatrol(state, unit, pid) {
  if (!unitDef(unit.type)?.air || unit.embarked) return false;
  const yaAhi = pid === unit.pos && !unit.edgeLeft && !unit.path.length;
  if (!yaAhi && !orderMoveAereo(state, unit, pid)) return false;
  unit.task = { kind: "patrol", minutesLeft: C.AIR_PATROL_MINUTES };
  // La patrulla es una orden PERMANENTE: se anota a dónde, y cuando el aparato
  // vuelva a base a repostar, standing.js lo devuelve al mismo sector. Se corta
  // con cualquier orden nueva o con "Volver a base".
  unit.standing = { kind: "patrol", pid };
  return true;
}

// orderMove sin la regla de "sobre el mar no hay dónde posarse", solo para la ida
// de una patrulla. El radio de acción sí se sigue respetando.
function orderMoveAereo(state, unit, targetId) {
  if (!S.provinces.get(targetId)) return false;
  if (!airRangeInfo(state, unit, targetId).ok) return false;
  if (!ponerRumbo(state, unit, targetId)) return false;
  unit.task = null;
  return true;
}

// Cuenta atrás de la patrulla. Solo corre con el avión YA EN SITIO (sin tramo en
// curso): encadenar los saltos del viaje de ida no gasta horas de patrulla, esas
// empiezan a correr al llegar. Al agotarse, vuelve a base sola —la misma orden
// que el botón "Volver a base"— sin que el jugador tenga que vigilar el reloj.
// ¿Está el aparato posado en una base propia? Es la misma condición que usa
// orderReturnToBase para elegir destino: provincia bajo su control con pista.
function enBasePropia(state, u) {
  const ps = state.provinces[u.pos];
  return !!ps && controller(ps) === u.owner && (ps.buildings.aerobase || 0) >= 1;
}

export function tickAirPatrol(state, dt) {
  for (const u of state.units) {
    if (u.dead || u.embarked || u.edgeLeft || u.path.length) continue;
    // Un avión parado FUERA de una base propia no está aparcado: está dando
    // vueltas, y eso gasta depósito. Antes la autonomía solo corría con orden de
    // patrulla, así que mandarlo con una orden de movimiento normal lo dejaba
    // orbitando sobre el frente para siempre y gratis —apoyando la batalla, ver
    // docs/AIR-COMBAT.md §11b—. Ahora el que se queda fuera patrulla, con su
    // reloj: al agotarse vuelve a casa. Sin `standing`: una orden de movimiento
    // es una salida, no una misión que se repita sola.
    if (!u.task && AIR_LOADOUTS[u.type] && !enBasePropia(state, u)) {
      u.task = { kind: "patrol", minutesLeft: C.AIR_PATROL_MINUTES };
    }
    if (u.task?.kind !== "patrol") continue;
    u.task.minutesLeft -= dt;
    if (u.task.minutesLeft > 0) continue;
    // El regreso a repostar no es una orden del jugador, así que la patrulla
    // permanente sobrevive al viaje: orderReturnToBase la borraría, se guarda y
    // se repone. standing.js la relanza cuando el aparato esté listo.
    const permanente = u.standing;
    const dest = orderReturnToBase(state, u); // éxito → limpia el task por su cuenta
    if (dest) {
      u.standing = permanente;
      log(state, `${unitDef(u.type)?.name} agota su patrulla y regresa a base`, "info");
    } else u.task = null; // sin base propia alcanzable: se queda, pero sin repetir el aviso cada tick
  }
}

// Atacar a una unidad CONCRETA: se va a por ella donde esté. No hay "botón de
// atacar" en el motor —el combate salta solo cuando dos enemigos comparten
// provincia y están parados, ver combat.js— así que esto es una orden de
// movimiento que además recuerda a quién persigue, para volver a salir tras ella
// si se mueve o se retira.
export function orderAttack(state, unit, target) {
  if (!target || target.dead || target.embarked) return false;
  if (!atWar(state, unit.owner, target.owner)) return false;
  if (target.pos !== unit.pos && !orderMove(state, unit, target.pos)) return false;
  unit.task = { kind: "hunt", targetId: target.id };
  return true;
}

// Ir a apontar en un portaviones CONCRETO y seguirlo hasta conseguirlo.
//
// Sin esto, mandar un avión a un buque que está navegando lo dejaba volando hacia
// el sector del que el portaviones ya había zarpado: llegaba, no encontraba
// cubierta y se quedaba flotando sobre el mar. Es la misma idea que la caza de
// una unidad enemiga (tickHunt), solo que el desenlace es apontar y no disparar.
export function orderBoard(state, unit, carrier) {
  if (!carrier || carrier.dead || !CARRIER_CAPABLE.has(unit.type)) return false;
  if (carrier.owner !== unit.owner || cubiertaRota(carrier)) return false;
  if (unit.pos === carrier.pos) {
    landIfCarrier(state, unit);
    return !!unit.embarked;
  }
  if (!orderMoveAereo(state, unit, carrier.pos)) return false;
  unit.task = { kind: "board", carrierId: carrier.id };
  return true;
}

// Reencamina hacia la posición ACTUAL del buque en cada tick, igual que tickHunt.
export function tickBoard(state) {
  for (const u of state.units) {
    if (u.dead || u.embarked) continue;
    if (u.task?.kind !== "board") continue;
    const c = state.units.find((x) => x.id === u.task.carrierId && !x.dead);
    if (!c || c.embarked) {
      log(state, `${unitDef(u.type)?.name} pierde su portaviones: vuelve a base`, "info");
      u.task = null;
      orderReturnToBase(state, u);
      continue;
    }
    if (u.edgeLeft || u.path.length) continue; // reencaminar a medio salto lo reiniciaría
    if (u.pos === c.pos) {
      landIfCarrier(state, u);
      if (u.embarked) continue;
      // Misma celda pero sin plaza: la cubierta se llenó mientras volaba.
      log(state, `${unitDef(u.type)?.name} llega al ${unitDef(c.type)?.name} y no puede tomar cubierta`, "info");
      u.task = null;
      continue;
    }
    // orderMoveAereo BORRA la tarea (es una orden nueva), así que hay que devolverla.
    const tarea = u.task;
    if (orderMoveAereo(state, u, c.pos)) {
      u.task = tarea;
    } else {
      log(state, `${unitDef(u.type)?.name} no alcanza a su portaviones: vuelve a base`, "info");
      u.task = null;
      orderReturnToBase(state, u);
    }
  }
}

// ---------- Escoltas que acuden a un portaviones ----------

// Barcos propios que se pueden llamar: sueltos, parados y sin misión. El más
// cercano primero.
export function escoltasLibres(state, carrier) {
  const c = S.provinces.get(carrier.pos);
  const km = (u) => {
    const p = S.provinces.get(u.pos);
    return u.pos === carrier.pos ? 0 : distKm([p.cx, p.cy], [c.cx, c.cy]);
  };
  return state.units
    .filter((u) => !u.dead && !u.embarked && u.owner === carrier.owner && u.id !== carrier.id && isNaval(u.type) &&
      !u.formation && !u.task && !u.edgeLeft && !u.path.length)
    .map((unit) => ({ unit, km: km(unit) }))
    .sort((a, b) => a.km - b.km);
}

export function escoltasEnCamino(state, carrier) {
  return state.units.filter((u) => !u.dead && u.task?.kind === "join" && u.task.carrierId === carrier.id);
}

// Sitio que queda en el grupo, contando a los que ya vienen de camino a cualquiera
// de sus portaviones.
export function sitioEnGrupo(state, carrier) {
  const grupo = carrier.formation ? formationMembers(state, carrier.formation) : [carrier];
  const ids = new Set(grupo.map((u) => u.id));
  const vienen = state.units.filter((u) => !u.dead && u.task?.kind === "join" && ids.has(u.task.carrierId)).length;
  return MAX_MEMBERS - grupo.length - vienen;
}

// La escolta navega hasta el portaviones y se une al llegar. Solo se forma con todos
// quietos: si el buque se mueve, lo sigue y espera.
export function orderJoin(state, unit, carrier) {
  if (!carrier || carrier.dead || carrier.owner !== unit.owner || !isNaval(unit.type) || !CARRIER_CAPACITY[carrier.type]) return false;
  // Ya está al lado y nadie se mueve: se une en el acto
  if (!mergeBlocker(state, [carrier.id, unit.id]) && mergeUnits(state, [carrier.id, unit.id])) {
    unit.task = null;
    unit.standing = null;
    return true;
  }
  if ((unit.pos !== carrier.pos || unit.edgeLeft) && !orderMove(state, unit, carrier.pos)) return false;
  unit.task = { kind: "join", carrierId: carrier.id };
  return true;
}

export function tickJoin(state) {
  for (const u of state.units) {
    if (u.dead || u.task?.kind !== "join" || u.edgeLeft || u.path.length) continue;
    if (enemyPresent(state, u)) continue; // primero pelea, luego sigue viaje
    const c = state.units.find((x) => x.id === u.task.carrierId && !x.dead && x.owner === u.owner);
    if (!c || u.formation) {
      if (!c) log(state, `${unitDef(u.type)?.name} se queda sin el portaviones al que iba`, "info");
      u.task = null;
      continue;
    }
    if (u.pos !== c.pos) {
      if (!orderJoin(state, u, c)) {
        log(state, `${unitDef(u.type)?.name} no encuentra ruta hasta el ${unitDef(c.type)?.name}`, "info");
        u.task = null;
      }
      continue;
    }
    if (c.edgeLeft || c.path.length) continue; // el portaviones está zarpando: se le sigue en cuanto cambie de celda
    u.task = null;
    const unido = mergeUnits(state, [c.id, u.id]);
    log(state, `${unitDef(u.type)?.name} ${unido ? "se une al" : "no cabe en el"} grupo del ${unitDef(c.type)?.name}`, "info");
  }
}

// Contacto en alta mar. Allí no hay caminos: dos rutas pueden cruzarse en
// diagonal, a pocos kilómetros, sin compartir celda ni tramo. Quien va de caza y
// pasa a menos de SEA_CONTACT_KM de su presa la detiene —a ella y a lo que navegue
// pegado a ella— y las dos quedan en la misma celda para combatir.
function abordar(state, u, t) {
  if (!u.edgeLeft || !t.edgeLeft || !chocan(state, u, t)) return false;
  if (distKm(unitGeoPos(u), unitGeoPos(t)) > C.SEA_CONTACT_KM) return false;
  const { to, minutesLeft, total } = t.edgeLeft;
  const pid = minutesLeft / total < 0.5 ? to : t.pos;
  if (!S.provinces.get(pid)?.isSea || !S.provinces.get(u.pos)?.isSea) return false;
  const desde = t.pos;
  const grupo = state.units.filter((x) => x === t ||
    (!x.dead && !x.embarked && x.owner === t.owner && x.pos === desde && x.edgeLeft?.to === to &&
      Math.abs(x.edgeLeft.minutesLeft - minutesLeft) < 30 && chocan(state, u, x)));
  for (const x of [u, ...grupo]) {
    x.pos = pid;
    x.edgeLeft = null;
    x.path = [];
    x.paradas = null;
  }
  // A lo que ya huye malherido se le da caza sin contarlo cada vez
  if (hpFrac(t) * 100 >= C.RETREAT_HP) log(state, `${unitDef(u.type)?.name} de ${S.countries[u.owner].name} da alcance a ${combatDef(t)?.name} de ${S.countries[t.owner].name} en alta mar`, "war");
  return true;
}

export function tickHunt(state) {
  for (const u of state.units) {
    if (u.dead || u.embarked) continue;
    if (u.task?.kind !== "hunt") continue;
    const t = state.units.find((x) => x.id === u.task.targetId && !x.dead);
    if (t && esSubmarino(t.type) && !seVe(state, u.owner, t)) {
      log(state, `${unitDef(u.type)?.name} de ${S.countries[u.owner].name} pierde el contacto con el submarino`, "info");
      u.task = null;
      continue;
    }
    if (!t || t.embarked) {
      // Muerta, embarcada o desaparecida: la caza termina aquí. Esto se mira
      // también con la unidad EN MARCHA, para no seguir persiguiendo a un
      // fantasma hasta el final del trayecto (termina el tramo y se queda).
      u.task = null;
      continue;
    }
    // En marcha: si el blanco se ha movido, se corrige el rumbo sin perder lo
    // andado (ponerRumbo). Antes se llegaba primero a donde ESTABA el blanco, y
    // a un convoy no se le daba alcance nunca. La aviación, al acabar el viaje.
    if (u.edgeLeft || u.path.length) {
      if (abordar(state, u, t)) continue;
      if (u.edgeLeft && t.pos !== u.path.at(-1) && !unitDef(u.type)?.air) {
        const tarea = u.task;
        orderMove(state, u, t.pos);
        u.task = tarea;
      }
      continue;
    }
    if (t.pos === u.pos) continue; // ya comparten celda: de esto se ocupa el combate
    // Si hay enemigo plantado aquí, primero se pelea lo que se tiene delante: sin
    // esto la caza reordenaba la marcha en cuanto el combate la detenía y la
    // unidad se iba sin disparar, porque en tránsito no combate.
    if (enemyPresent(state, u)) continue;
    // orderMove BORRA la tarea (es una orden nueva), así que hay que devolverla:
    // si no, la caza se cancelaba a sí misma en el primer reencaminamiento.
    const tarea = u.task;
    if (orderMove(state, u, t.pos)) {
      u.task = tarea;
    } else {
      log(state, `${unitDef(u.type)?.name} pierde el rastro de su objetivo`, "info");
      u.task = null;
    }
  }
}

// ¿Pueden estas dos chocar? Solo lo que combate en superficie: ni aéreos (se
// sobrevuelan) ni drones (no combaten), y barco con barco o tierra con tierra.
function chocan(state, a, b) {
  if (a.owner === b.owner || !atWar(state, a.owner, b.owner)) return false;
  const A = unitDef(a.type);
  const B = unitDef(b.type);
  if (!A || !B || A.air || B.air) return false;
  // La tropa embarcada ES un barco mientras navega: sin esto, un destructor se
  // cruzaba de frente con un transporte y ni se tocaban.
  const enMar = (u) => isNaval(u.type) || aBordo(u);
  return enMar(a) === enMar(b);
}

// Choque de frente: dos fuerzas enemigas recorriendo el MISMO tramo en sentidos
// opuestos. Sin esto se cruzaban sin verse —cada una estaba "en camino" y las
// que viajan no combaten— e intercambiaban provincias como si nada. Se detiene
// la que menos ha avanzado, que se queda en su provincia de origen; la otra
// llega, la encuentra plantada y se para también (enemyPresent). Así el
// encuentro acaba en batalla, que es lo que pasaría de verdad.
function chequearChoques(state) {
  const tramos = new Map();
  for (const u of state.units) {
    if (!u.edgeLeft || u.dead || u.embarked) continue;
    const k = `${u.pos}>${u.edgeLeft.to}`;
    if (!tramos.has(k)) tramos.set(k, []);
    tramos.get(k).push(u);
  }
  for (const [k, ida] of tramos) {
    const [a, b] = k.split(">");
    const vuelta = tramos.get(`${b}>${a}`);
    if (!vuelta || a > b) continue; // cada pareja de tramos, una sola vez
    for (const u of ida) {
      for (const e of vuelta) {
        if (!u.edgeLeft || !e.edgeLeft || !chocan(state, u, e)) continue;
        const avanceU = 1 - u.edgeLeft.minutesLeft / u.edgeLeft.total;
        const avanceE = 1 - e.edgeLeft.minutesLeft / e.edgeLeft.total;
        // Aún no se han encontrado: entre los dos no han cubierto el tramo
        if (avanceU + avanceE < 1) continue;
        const para = avanceU <= avanceE ? u : e;
        para.edgeLeft = null;
        para.path = [];
        const donde = S.provinces.get(para.pos);
        log(state, `Choque de frente: ${unitDef(u.type)?.name} y ${unitDef(e.type)?.name} se encuentran cerca de ${donde?.isSea ? "alta mar" : donde?.name}`, "war");
      }
    }
  }
}

// Contacto en un cruce. Todas las rutas van de centro a centro de provincia, así
// que dos tropas por caminos DISTINTOS solo se acercan al pasar por el mismo
// centro. Sin esta regla, la que salía de una provincia y la enemiga que llegaba
// a ella se cruzaban sin tocarse, cada una por su camino. Ahora, al llegar a un
// centro, la enemiga que acaba de irse de ahí (a menos de CONTACT_KM) queda
// alcanzada: vuelve al centro y las dos pelean en esa provincia.
function alcanzarSalientes(state, u) {
  if (soloMira(u.type)) return;
  const aqui = S.provinces.get(u.pos);
  for (const e of state.units) {
    if (e === u || !e.edgeLeft || e.pos !== u.pos || e.dead || e.embarked) continue;
    if (soloMira(e.type) || !chocan(state, u, e)) continue;
    const hacia = S.provinces.get(e.edgeLeft.to);
    const km = (1 - e.edgeLeft.minutesLeft / e.edgeLeft.total) * distKm([aqui.cx, aqui.cy], [hacia.cx, hacia.cy]);
    if (km > C.CONTACT_KM) continue;
    e.edgeLeft = null;
    e.path = [];
    e.paradas = null;
    log(state, `${unitDef(u.type)?.name} de ${S.countries[u.owner].name} alcanza a ${unitDef(e.type)?.name} de ${S.countries[e.owner].name} en ${aqui.isSea ? "alta mar" : aqui.name}`, "war");
  }
}

export function tickMovement(state, dt) {
  chequearChoques(state);
  for (const u of state.units) {
    if (!u.edgeLeft) continue;
    u.edgeLeft.minutesLeft -= dt;
    if (u.edgeLeft.minutesLeft > 0) continue;

    u.pos = u.edgeLeft.to;
    if (isNaval(u.type)) u.llego = state.time; // para saber quién esperaba a quién (emboscadas)
    u.edgeLeft = null;
    u.path.shift();
    if (u.paradas?.[0] === u.pos) u.paradas.shift();
    if (!unitDef(u.type)?.air) alcanzarSalientes(state, u);
    // Se limpia la tarea de la IA (defend/attack) en CADA salto, no solo al
    // llegar — así vuelve a evaluar la situación en la provincia intermedia.
    // Las órdenes del jugador que duran varios saltos son la excepción: la
    // patrulla lleva su cuenta atrás dentro, la caza a quién persigue, y el que va a
    // un portaviones (a apontar o a escoltarlo) lleva a cuál: si se le borraba a mitad
    // de viaje, perdía el buque en cuanto este se movía.
    if (u.task && !["patrol", "hunt", "board", "join"].includes(u.task.kind)) u.task = null;

    const cell = S.provinces.get(u.pos);
    if (cell?.isSea) {
      // Navegando: el mar no tiene fronteras, pero SÍ flotas. Antes esta rama
      // saltaba la comprobación de enemigos y un barco atravesaba una flota
      // enemiga fondeada sin pegar un tiro. Ahora se detiene y combate.
      if (!unitDef(u.type)?.air && enemyPresent(state, u)) {
        u.path = [];
        continue;
      }
      if (u.path.length) siguienteTramo(state, u);
      else if (unitDef(u.type)?.air) landIfCarrier(state, u);
      continue;
    }
    const ctrl = controller(state.provinces[u.pos]);
    if (atWar(state, u.owner, ctrl) || enemyPresent(state, u)) {
      // Territorio hostil O tropa enemiga plantada aquí: se detiene y combate.
      // Lo segundo faltaba: si el enemigo estaba dentro de una provincia MÍA
      // (invadiéndola, aún sin conquistarla), el controlador seguía siendo yo y
      // mis columnas le pasaban por al lado sin pegar un tiro.
      u.path = [];
    } else if (u.path.length) {
      siguienteTramo(state, u);
    }
  }
}

// La ruta se calculó al dar la orden, y el mundo cambia por el camino: si la
// paz se firma mientras la tropa navega hacia la costa enemiga, seguir la ruta
// la haría desembarcar en un país neutral. Cada tramo se revalida al empezarlo;
// si ya no se puede entrar, la unidad se para donde está.
function siguienteTramo(state, u) {
  if (!canEnter(state, u, u.path[0], u.pos, true)) {
    u.path = [];
    return;
  }
  u.edgeLeft = startEdgeFor(state, u, u.path[0]);
}

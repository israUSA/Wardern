// Economía: producción horaria, mantenimiento, construcción, reclutamiento e investigación.
import * as C from "../data/constants.js";
import { S, unitDef, isNaval, availableVariants, log, checkElimination, controller, spawnUnit, TIERS, atWar, difficulty , maxHp } from "./state.js";
import { battleSet } from "./combat.js";
import { enPuerto } from "./ship-missiles.js";

export function economyHour(state) {
  const acc = {};
  for (const iso in state.countries) {
    if (!state.countries[iso].eliminated) acc[iso] = { money: 0, supplies: 0, fuel: 0, manpower: 0 };
  }

  for (const p of S.land) {
    if (p.isSea) continue;
    const ps = state.provinces[p.id];
    const ctrl = controller(ps);
    if (!acc[ctrl]) continue;
    const share = ps.occupier && ps.occupier !== ps.owner ? C.OCCUPY_SHARE : 1;
    const b = ps.buildings;
    acc[ctrl].money += (p.prod.money || 0) * share;
    acc[ctrl].supplies += ((p.prod.supplies || 0) + (b.industria || 0) * C.INDUSTRY_SUPPLIES) * share;
    acc[ctrl].fuel += ((p.prod.fuel || 0) + 0.5) * share; // piso base por provincia
    acc[ctrl].manpower += ((p.prod.manpower || 0) + (b.reclutamiento || 0) * C.RECRUIT_MANPOWER) * share;
  }

  // Dificultad: la producción bruta de los bots se escala (el mantenimiento no)
  const aiIncome = difficulty(state).aiIncome;
  if (aiIncome !== 1) {
    for (const iso in acc) {
      if (iso === state.player) continue;
      for (const k in acc[iso]) acc[iso][k] *= aiIncome;
    }
  }

  // Mantenimiento de unidades (se descuenta del stock y del flujo visible en la UI)
  const upkeep = {};
  for (const u of state.units) {
    const def = unitDef(u.type);
    if (!def) continue;
    const cost = def.cost;
    let up = upkeep[u.owner];
    if (!up) up = upkeep[u.owner] = { supplies: 0, fuel: 0 };
    const s = (cost.money * C.UPKEEP_MONEY_AS_SUPPLIES) / 24;
    const f = ((cost.fuel || 0) * C.UPKEEP_FUEL_FACTOR) / 24;
    up.supplies += s;
    up.fuel += f;
    const r = state.countries[u.owner]?.resources;
    if (!r) continue;
    r.supplies -= s;
    r.fuel -= f;
  }
  for (const iso in acc) {
    const up = upkeep[iso];
    if (up) {
      acc[iso].supplies -= up.supplies;
      acc[iso].fuel -= up.fuel;
    }
  }

  for (const iso in acc) {
    const r = state.countries[iso].resources;
    r.money += acc[iso].money;
    r.supplies += acc[iso].supplies;
    r.fuel += acc[iso].fuel;
    r.manpower += acc[iso].manpower;
    for (const k of ["money", "supplies", "fuel", "manpower"]) {
      if (r[k] < 0) r[k] = 0;
    }
    state.countries[iso].shortSupplies = r.supplies <= 0.01;
  }
  state.flow = acc; // producción neta por hora (para la UI, después de mantenimiento)
}

export function canAfford(state, iso, cost) {
  const r = state.countries[iso].resources;
  return (
    r.money >= (cost.money || 0) &&
    r.supplies >= (cost.supplies || 0) &&
    r.fuel >= (cost.fuel || 0) &&
    r.manpower >= (cost.manpower || 0)
  );
}

export function pay(state, iso, cost) {
  if (!canAfford(state, iso, cost)) return false;
  const r = state.countries[iso].resources;
  r.money -= cost.money || 0;
  r.supplies -= cost.supplies || 0;
  r.fuel -= cost.fuel || 0;
  r.manpower -= cost.manpower || 0;
  return true;
}

export function buildingCost(type, level) {
  const b = C.BUILDINGS[type];
  const growth = b.costGrowth || 1;
  const mult = Math.pow(growth, level);
  return {
    money: Math.round((b.cost.money || 0) * mult),
    supplies: Math.round((b.cost.supplies || 0) * mult),
    manpower: Math.round((b.cost.manpower || 0) * mult),
    fuel: Math.round((b.cost.fuel || 0) * mult),
  };
}

export function startBuilding(state, pid, type) {
  const ps = state.provinces[pid];
  if (!ps) return false;
  const p = S.provinces.get(pid);
  if (!p || p.isSea) return false;
  // el puerto exige costa: provincia con salida a celda de mar
  if (type === "puerto" && !(S.edges.get(pid) || []).some((e) => S.provinces.get(e.to)?.isSea)) return false;
  // La obra es de UNA en una. Sin esta guarda, construir sobre una anexión en
  // curso la borraba y se perdía lo pagado: hasta ahora solo lo impedía la UI.
  if (ps.queue) return false;
  const level = ps.buildings[type] || 0;
  if (level >= C.BUILDINGS[type].max) return false;
  const cost = buildingCost(type, level);
  if (!pay(state, ps.owner, cost)) return false;
  const obra = C.BUILDINGS[type].minutes * C.BUILD_TIME_MULT;
  ps.queue = { kind: "building", type, minutesLeft: obra, total: obra };
  return true;
}

// ¿Puede este país reclutar esta variante aquí? Devuelve null o un motivo de bloqueo
export function recruitBlocker(state, pid, unitType) {
  const ps = state.provinces[pid];
  const p = S.provinces.get(pid);
  if (!ps || !p || p.isSea) return "provincia";
  const u = unitDef(unitType);
  if (!u) return "desconocida";
  const c = state.countries[ps.owner];
  if (u.doctrine && u.doctrine !== c.doctrine) return "doctrina";
  if ((u.tier ?? 1) > (c.researchedTier ?? 1)) return "investigación";
  if (u.air && (ps.buildings.aerobase || 0) < (u.tier ?? 1)) return "base aérea";
  if (isNaval(unitType)) {
    if ((ps.buildings.puerto || 0) < (u.minPortLevel ?? 1)) return "puerto";
    if (!(S.edges.get(pid) || []).some((e) => S.provinces.get(e.to)?.isSea)) return "costa";
  }
  if ((ps.recruits?.length || 0) >= C.RECRUIT_SLOTS) return "gradas";
  return null;
}

export function startRecruit(state, pid, unitType) {
  const ps = state.provinces[pid];
  if (!ps) return false;
  const blocker = recruitBlocker(state, pid, unitType);
  if (blocker) return false;
  const u = unitDef(unitType);
  if (!pay(state, ps.owner, u.cost)) return false;
  ps.recruits = ps.recruits || []; // los guardados anteriores no traen el campo
  const total = u.buildHours * 60 * C.BUILD_TIME_MULT;
  if (isNaval(unitType)) {
    const seaEdge = (S.edges.get(pid) || []).find((e) => S.provinces.get(e.to)?.isSea);
    ps.recruits.push({ kind: "naval", type: unitType, minutesLeft: total, total, seaCell: seaEdge.to });
  } else {
    ps.recruits.push({ kind: "unit", type: unitType, minutesLeft: total, total });
  }
  return true;
}

// Recluta por categoría eligiendo variante (para la IA): respeta requisitos
export function startRecruitCategory(state, pid, category) {
  const ps = state.provinces[pid];
  if (!ps) return false;
  const viable = availableVariants(state, ps.owner, category).filter((u) => !recruitBlocker(state, pid, u.id));
  if (!viable.length) return false;
  const def = Math.random() < 0.7 ? viable[viable.length - 1] : viable[Math.floor(Math.random() * viable.length)];
  return startRecruit(state, pid, def.id);
}

// Anexión de una provincia ocupada. `iso` es el ocupante que la integra (el
// jugador desde la UI; los bots desde aiEconomy, que antes no anexaban nunca y
// se quedaban para siempre con el 25 % de producción de lo conquistado).
export function startAnnex(state, pid, iso = state.player) {
  const ps = state.provinces[pid];
  if (!ps || !ps.occupier || ps.occupier !== iso || ps.owner === iso) return false;
  if (ps.queue) return false;
  const cost = { money: C.ANNEX_COST(S.provinces.get(pid).pop) };
  if (!pay(state, iso, cost)) return false;
  ps.queue = { kind: "annex", minutesLeft: C.ANNEX_DAYS, total: C.ANNEX_DAYS };
  return true;
}

// ---- Mercado de recursos (docs/GDD.md §4) ----
// Compra o venta de un lote a precio fijo. Devuelve {ok, msg} para el toast.
export function trade(state, iso, res, qty, dir) {
  const price = C.MARKET[res];
  const r = state.countries[iso]?.resources;
  if (!price || !r || !(qty > 0)) return { ok: false, msg: "Operación no válida" };
  const nombre = C.RES_INFO.find((x) => x.key === res)?.name?.toLowerCase() || res;
  if (dir === "buy") {
    const total = qty * price.buy;
    if (r.money < total) return { ok: false, msg: `Faltan ${C.fmtInt(total - r.money)}$ para comprar ${C.fmtInt(qty)} de ${nombre}` };
    r.money -= total;
    r[res] += qty;
    return { ok: true, msg: `Compradas ${C.fmtInt(qty)} de ${nombre} por ${C.fmtInt(total)}$` };
  }
  if (r[res] < qty) return { ok: false, msg: `Solo tienes ${C.fmtInt(r[res])} de ${nombre}` };
  const total = qty * price.sell;
  r[res] -= qty;
  r.money += total;
  return { ok: true, msg: `Vendidas ${C.fmtInt(qty)} de ${nombre} por ${C.fmtInt(total)}$` };
}

// ---- Desbandar (docs/ROADMAP.md v1.1) ----
// Licencia una unidad propia para dejar de pagar su mantenimiento. Sin reembolso,
// como en CoN: es una decisión de excedente, no una venta. Se rechaza en combate
// (sería una huida gratis) y con un avión posado en un portaviones.
export function disbandUnit(state, iso, unitId) {
  const u = state.units.find((x) => x.id === unitId && !x.dead);
  if (!u || u.owner !== iso) return { ok: false, msg: "Unidad no disponible" };
  if (u.embarked) return { ok: false, msg: "Está a bordo de un portaviones: hazla despegar primero" };
  const enCombate = state.units.some(
    (e) => !e.dead && !e.embarked && !e.edgeLeft && e.pos === u.pos && e.owner !== iso && atWar(state, iso, e.owner)
  );
  if (enCombate && !u.edgeLeft) return { ok: false, msg: "No se puede desbandar en pleno combate" };
  state.units = state.units.filter((x) => x.id !== u.id);
  const name = unitDef(u.type)?.name ?? u.type;
  log(state, `${name} desbandada en ${S.provinces.get(u.pos)?.name ?? "alta mar"}`, "info");
  return { ok: true, msg: `${name} desbandada: deja de consumir suministros` };
}

// Investigación: un proyecto por país, tiers secuenciales
export function startResearch(state, iso, tierId) {
  const c = state.countries[iso];
  if (c.researchQueue || tierId !== (c.researchedTier ?? 1) + 1) return false;
  const tier = TIERS.find((t) => t.id === tierId);
  if (!tier) return false;
  if (!pay(state, iso, tier.researchCost)) return false;
  c.researchQueue = { tier: tierId, minutesLeft: tier.researchDays * 1440, total: tier.researchDays * 1440 };
  log(state, `Investigación iniciada: ${tier.name} (${S.countries[iso].name})`, "info");
  return true;
}

export function tickResearch(state, dt) {
  for (const iso in state.countries) {
    const c = state.countries[iso];
    if (!c.researchQueue) continue;
    c.researchQueue.minutesLeft -= dt;
    if (c.researchQueue.minutesLeft <= 0) {
      c.researchedTier = c.researchQueue.tier;
      const tier = TIERS.find((t) => t.id === c.researchedTier);
      log(state, `${S.countries[iso].name} completa la investigación: ${tier?.name ?? c.researchedTier}`, "good");
      c.researchQueue = null;
    }
  }
}

// Termina un trabajo acabado (unidad, barco, edificio o anexión)
function finishJob(state, ps, p, q) {
  if (q.kind === "unit") {
    spawnUnit(state, ps.owner, q.type, p.id);
    log(state, `${unitDef(q.type)?.name ?? q.type} movilizado en ${p.name}`, "info");
  } else if (q.kind === "naval") {
    spawnUnit(state, ps.owner, q.type, q.seaCell);
    // Decir que sale AL MAR: el barco no aparece dentro de la provincia y sin
    // esta pista el jugador lo busca en el puerto y cree que no se ha construido.
    log(state, `${unitDef(q.type)?.name ?? q.type} botado en ${p.name} — fondeado en el mar adyacente`, "good");
  } else if (q.kind === "building") {
    ps.buildings[q.type] = (ps.buildings[q.type] || 0) + 1;
    log(state, `Construcción finalizada: ${C.BUILDINGS[q.type].name} (nivel ${ps.buildings[q.type]}) en ${p.name}`, "good");
  } else if (q.kind === "annex") {
    const oldOwner = ps.owner;
    ps.owner = ps.occupier;
    ps.occupier = null;
    log(state, `${S.countries[ps.owner].name} anexiona ${p.name}`, "info");
    checkElimination(state, oldOwner);
  }
}

// Dos colas por provincia que avanzan EN PARALELO: la obra (un edificio o una
// anexión) y las gradas de reclutamiento (hasta RECRUIT_SLOTS unidades a la vez).
// Antes había una sola ranura para todo, así que levantar una fábrica dejaba la
// provincia sin poder reclutar durante días.
export function tickQueues(state, dt) {
  for (const p of S.land) {
    if (p.isSea) continue;
    const ps = state.provinces[p.id];

    // Gradas de reclutamiento
    if (ps.recruits?.length) {
      for (const r of ps.recruits) r.minutesLeft -= dt;
      const listas = ps.recruits.filter((r) => r.minutesLeft <= 0);
      if (listas.length) {
        ps.recruits = ps.recruits.filter((r) => r.minutesLeft > 0);
        for (const r of listas) finishJob(state, ps, p, r);
      }
    }

    if (!ps.queue) continue;
    ps.queue.minutesLeft -= dt;
    if (ps.queue.minutesLeft > 0) continue;
    const q = ps.queue;
    ps.queue = null;
    // Compatibilidad: los guardados anteriores a las gradas llevan la unidad en
    // curso dentro de ps.queue. Se termina donde está y a partir de ahí ya no se
    // vuelve a usar esa ranura para reclutar.
    finishJob(state, ps, p, q);
  }
}

export function attritionTick(state) {
  for (const u of state.units) {
    const c = state.countries[u.owner];
    if (!c || c.eliminated || !c.shortSupplies) continue;
    // Porcentaje del maximo, no puntos absolutos: si no, el desgaste mataria a
    // la infanteria de 40 HP trece veces mas rapido que a un portaviones de 450.
    u.hp -= maxHp(u.type) * (C.ATTRITION_HP / 100);
    u.morale = Math.max(0, u.morale - C.ATTRITION_MORALE / 100);
    if (u.hp <= 0) {
      state.stats.lost[u.owner] = (state.stats.lost[u.owner] || 0) + 1;
      u.dead = true; // filtrado en sim.js
    }
  }
}

// Recuperación de HP y moral fuera de combate, en territorio controlado por el dueño
export function regenTick(state) {
  const battles = battleSet(state);
  for (const u of state.units) {
    if (battles.has(u.pos) || u.edgeLeft || u.embarked) continue;
    const ps = state.provinces[u.pos];
    if (ps) {
      const p = S.provinces.get(u.pos);
      if (!controller(ps) || controller(ps) !== u.owner) continue;
    } else {
      // En el mar vuelve la moral; el casco solo se repara junto a un puerto propio
      if (isNaval(u.type) && u.hp < maxHp(u.type) && enPuerto(state, u)) u.hp = Math.min(maxHp(u.type), u.hp + maxHp(u.type) * C.PORT_REPAIR);
      if (u.morale < 1) u.morale = Math.min(1, u.morale + C.MORALE_REGEN_PER_H * 6);
      continue;
    }
    const tope = maxHp(u.type);
    if (u.hp < tope) u.hp = Math.min(tope, u.hp + tope * 0.015);
    if (u.morale < 1) u.morale = Math.min(1, u.morale + C.MORALE_REGEN_PER_H * 6);
  }
}

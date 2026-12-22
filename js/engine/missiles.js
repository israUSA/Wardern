// Motor de misiles (docs/MISSILES.md): golpes manuales, cooldowns y vuelos.
// El daño es plano: ni terreno, ni fortaleza, ni defensa lo mitigan.
import { proyectilDe, nombreProyectil } from "../data/disparos-data.js";
import { caducanTiros } from "./tiros.js";
import { S, unitDef, controller, atWar, distKm, log, anotarBaja, visibleProvinces, unitGeoPos } from "./state.js";
import { MISSILES } from "../data/missiles-data.js";
import * as C from "../data/constants.js";
import { canAfford, pay } from "./economy.js";
import { resolveAirImpact } from "./air-combat.js";
import { tickArtillery } from "./artillery.js";
import { seVe, avisarDisparo } from "./sensors.js";
import { misilesDef, misilesDe, quedan, blancoNaval, tickMisiles } from "./ship-missiles.js";
import { golpeNaval, anotarGolpe, contarSalvas } from "./naval-battle.js";

// Nombre del arma SEGÚN LA DOCTRINA de quien la dispara (ver nombrePorDoctrina
// en missiles-data.js). Sin doctrina reconocible cae al nombre genérico.
export function weaponName(w, type) {
  const doc = unitDef(type)?.doctrine;
  return misilesDef(type)?.nombres?.[w?.id] || (doc && w?.nombrePorDoctrina?.[doc]) || w?.nombre || "";
}

// Armas de golpe que puede disparar esta variante (con su escalado de tier:
// plataforma.tier > tierRequerido → rango y daño ×1.25, igual que el roster)
export function strikeWeaponsFor(type) {
  const T = unitDef(type);
  if (!T) return [];
  const tier = T.tier ?? 1;
  const out = [];
  for (const w of Object.values(MISSILES)) {
    if (w.modo !== "golpe" || !w.plataformaIds.includes(type)) continue;
    const scale = tier > w.tierRequerido ? 1.25 : 1;
    out.push({
      weapon: w,
      rangoKm: Math.round(w.rangoKm * scale),
      danio: Math.round(w.danio * scale),
    });
  }
  return out;
}

// Salvas que le quedan de ese arma (la última puede ir incompleta). Infinity en la
// artillería y los bombarderos, que no almacenan.
export function salvasDe(u, w) {
  return Math.ceil(quedan(u, w.id) / (w.salva || 1));
}

// `opts` lo usa la salva conjunta (naval-battle.js): sin avisos sueltos y con su marca.
export function launchMissile(state, unitId, weaponId, targetPid, opts = {}) {
  const u = state.units.find((x) => x.id === unitId && !x.dead);
  const w = MISSILES[weaponId];
  if (!u || !w || w.modo !== "golpe") return { ok: false, msg: "Arma no disponible" };
  if (u.edgeLeft) return { ok: false, msg: "La plataforma debe estar detenida" };
  const from = S.provinces.get(u.pos);
  const to = S.provinces.get(targetPid);
  if (!from || !to) return { ok: false, msg: "Objetivo inválido" };
  if (to.isSea && w.objetivos !== "celda-mar") return { ok: false, msg: "Ese arma no ataca el mar" };
  if (!to.isSea && w.objetivos !== "provincia-terrestre") return { ok: false, msg: "Ese arma solo ataca barcos" };
  const ctrl = controller(state.provinces[targetPid]);
  if (!to.isSea && (!ctrl || !atWar(state, u.owner, ctrl))) {
    return { ok: false, msg: "No estás en guerra con esa provincia" };
  }
  const enemyUnits = state.units.filter(
    (x) => x.pos === targetPid && !x.embarked && !x.dead && x.owner !== u.owner && atWar(state, u.owner, x.owner)
      && (!w.contra || blancoNaval(w, x)) && seVe(state, u.owner, x)
  );
  const hasBuilding =
    !to.isSea && Object.values(state.provinces[targetPid]?.buildings || {}).some((v) => v > 0);
  const ciego = u.owner === state.player && !visibleProvinces(state).has(targetPid);
  if (!enemyUnits.length && !hasBuilding && !ciego) {
    return { ok: false, msg: w.contra === "submarino" ? "Ahí no oyes ningún submarino enemigo"
      : to.isSea ? "Ahí no hay barcos enemigos" : "Objetivo vacío: sin tropas ni edificios" };
  }
  // Reconocimiento: solo el jugador sufre niebla (la IA no comprueba visión, §6)
  if (ciego) {
    return { ok: false, msg: to.isSea ? "Tus radares no llegan ahí: acerca un barco o manda un radar volador" : "Sin reconocimiento del objetivo (mándale un dron)" };
  }
  const sw = strikeWeaponsFor(u.type).find((x) => x.weapon.id === weaponId);
  if (!sw) return { ok: false, msg: "Esa plataforma no porta esa arma" };
  if ((u.mslCd?.[weaponId] || 0) > 0) {
    return { ok: false, msg: `${w.nombre} recargando (${Math.ceil(u.mslCd[weaponId] / 60)} h)` };
  }
  const salva = Math.min(w.salva || 1, quedan(u, weaponId));
  if (!salva) return { ok: false, msg: `Sin ${weaponName(w, u.type)}: recarga en puerto o junto a un buque de suministros` };
  const almacena = !!misilesDef(u.type); // los barcos pagan al reponer, no al disparar
  if (!almacena && !canAfford(state, u.owner, w.coste)) return { ok: false, msg: "Recursos insuficientes para el misil" };
  const km = distKm([from.cx, from.cy], [to.cx, to.cy]);
  if (km > sw.rangoKm) {
    return { ok: false, msg: `Fuera de rango: ${Math.round(km)} km > ${sw.rangoKm} km` };
  }
  if (almacena) misilesDe(u)[weaponId] -= salva;
  else pay(state, u.owner, w.coste);
  u.mslCd = { ...(u.mslCd || {}), [weaponId]: w.cooldownH * 60 };
  if (!state.missiles) state.missiles = [];
  const minutes = (km / w.velocidadKmH) * 60;
  const nombre = weaponName(w, u.type);
  // Quién lo recibe: los barcos de la celda o, en tierra, el dueño y la tropa que haya
  const aviso = avisarDisparo(state, u, targetPid, [...enemyUnits.map((x) => x.owner), ...(ctrl ? [ctrl] : [])], nombre, salva, minutes, opts.callado);
  state.missiles.push({
    id: `msl-${state.time.toFixed(3)}-${Math.random().toString(36).slice(2, 6)}`,
    weaponId, owner: u.owner, tipo: u.type, fromId: u.pos, toId: targetPid,
    tiran: [[u.id, salva]], // de qué fichas sale, y cuántos de cada una
    // El nombre viaja CON el proyectil: al impactar, la plataforma que lo lanzó
    // puede estar hundida y ya no se le puede preguntar de qué doctrina era.
    nombre,
    // El jugador lo recibe y su radar no lo ha visto salir: el mapa no enseña el origen
    oculto: (aviso && !aviso.visto) || undefined,
    // Una salva incompleta pega en proporción a lo que lleva
    // (el antibuque no: su daño ya es por misil, y pega con los que lleguen)
    danio: w.contra === "superficie" ? sw.danio : sw.danio * (salva / (w.salva || 1)), n: salva, salva: opts.salva, escoltas: opts.escoltas,
    // Lleva buscador: si la flota da un paso durante el vuelo, va tras ella
    sigue: w.contra === "superficie" ? enemyUnits[0]?.id : undefined, minutesLeft: minutes, total: minutes,
  });
  if (!aviso && !opts.callado) log(state, `${S.countries[u.owner].name} lanza un ${nombre} desde ${from.isSea ? "alta mar" : from.name}`, "war");
  return { ok: true, msg: `${nombre} en vuelo: ${Math.round(km)} km, impacto en ~${Math.max(1, Math.round(minutes))} min` };
}

export function tickMissiles(state, dt) {
  caducanTiros(state);
  tickArtillery(state, dt);
  tickMisiles(state, dt);
  for (const u of state.units) {
    if (!u.mslCd) continue;
    for (const k of Object.keys(u.mslCd)) {
      if (u.mslCd[k] > 0) u.mslCd[k] = Math.max(0, u.mslCd[k] - dt);
    }
  }
  if (!state.missiles?.length) return;
  const alive = [];
  const partes = new Map(); // lo que hace cada salva antibuque, para contarlo en una línea
  for (const m of state.missiles) {
    // Los misiles aire-aire/aire-suelo persiguen a una UNIDAD: la estela se
    // recalcula cada tick contra su posición actual (docs/AIR-COMBAT.md).
    if (m.air && m.targetUnitId) {
      const t = state.units.find((x) => x.id === m.targetUnitId && !x.dead);
      if (t) m.toId = t.pos;
    }
    if (m.sigue) {
      const t = state.units.find((x) => x.id === m.sigue && !x.dead);
      if (t && !t.embarked && S.provinces.get(t.pos)?.isSea) m.toId = t.pos;
    }
    m.minutesLeft -= dt;
    if (m.minutesLeft > 0) alive.push(m);
    else impact(state, m, partes);
  }
  contarSalvas(state, partes);
  state.missiles = alive;
  // Las explosiones caducan solas; si no, se acumularían en el guardado
  if (state.fx?.length) state.fx = state.fx.filter((f) => state.time - f.t < C.FX_MINUTES);
}

function impact(state, m, partes) {
  // Marca visual del impacto. Vive en el estado (no en el render) porque el
  // render no sabe cuándo desaparece un misil: solo ve la lista de vuelos.
  state.fx = state.fx || [];
  // `m` y `w`: de qué vuelo viene y con qué arma, para reventar donde llegó y como le toca.
  // `rs`: qué fue de cada misil de la salva, [resultado, id del barco] (solo los que apuntan).
  const fx = { pid: m.toId, t: state.time, aim: m.aim || undefined, n: m.n > 1 ? m.n : undefined, m: m.id, w: proyectilDe(m.weaponId, m.tipo), a: m.targetUnitId };
  state.fx.push(fx);
  // Guiado contra unidad: lo resuelve el motor de combate aéreo (Pk, evasión,
  // pérdida de enganche). Los golpes contra provincia siguen abajo.
  if (m.air) {
    const g = resolveAirImpact(state, m, partes);
    fx.rs = [[g?.r || "falla", g?.t?.id]];
    return;
  }
  if (m.arty) {
    impactArtillery(state, m);
    return;
  }
  const w = MISSILES[m.weaponId];
  const to = S.provinces.get(m.toId);
  if (!w || !to) return;
  // El blanco se revalida al impactar: si hubo paz en el trayecto, el misil se pierde
  const ctrl = to.isSea ? null : controller(state.provinces[m.toId]);
  if (ctrl && !atWar(state, m.owner, ctrl)) return;

  const enemies = state.units.filter(
    (x) => x.pos === m.toId && !x.embarked && !x.dead && atWar(state, m.owner, x.owner)
      && (!w.contra || blancoNaval(w, x))
  );
  // Antibuque: misil a misil, cada uno contra un barco
  if (w.contra === "superficie") {
    for (let i = 0; i < (m.n || 1); i++) {
      const g = golpeNaval(state, { owner: m.owner, pid: m.toId, w, danio: m.danio, m });
      (fx.rs ||= []).push([g.r || "falla", g.t?.id]);
      anotarGolpe(partes, m, m.toId, g);
    }
    return;
  }
  const danio = m.danio;
  let hits = 0;
  for (const e of enemies) {
    e.hp -= danio;
    e.morale = Math.max(0, e.morale - danio * C.MORALE_HIT);
    hits++;
    if (e.hp <= 0) {
      e.dead = true;
      anotarBaja(state, e, { por: m.owner, tipo: m.oculto ? null : m.tipo, arma: m.nombre || w.nombre });
    }
  }
  let bld = "";
  const ps = state.provinces[m.toId];
  if (ps && w.probEdificio > 0 && Math.random() < w.probEdificio) {
    const keys = Object.keys(ps.buildings || {}).filter((k) => ps.buildings[k] > 0);
    if (keys.length) {
      const k = keys[Math.floor(Math.random() * keys.length)];
      ps.buildings[k] -= 1;
      bld = ` y daña ${C.BUILDINGS[k]?.name || k}`;
    }
  }
  const where = to.isSea ? "alta mar" : to.name;
  if (hits || bld) {
    log(state, `Impacto de ${m.nombre || w.nombre} en ${where}: ${hits || 0} unidad(es) dañada(s)${bld}`, "war");
  }
}

// Salva de artillería (js/engine/artillery.js). No hay Pk ni evasión: un obús no
// falla, cae donde se apuntó. Al blanco le toca el daño entero y al resto de la
// celda una parte, porque la salva bate un área, no un vehículo.
function impactArtillery(state, m) {
  const to = S.provinces.get(m.toId);
  if (!to) return;
  // Contra una columna en marcha la salva bate un punto del tramo: le toca a lo
  // que esté a menos de ARTY_HIT_KM de ahí, vaya en marcha o no. Contra tropa
  // quieta, a toda la provincia, como siempre.
  const enemigos = state.units.filter((x) => {
    if (x.embarked || x.dead || !atWar(state, m.owner, x.owner)) return false;
    if (!m.aim) return x.pos === m.toId;
    if (unitDef(x.type)?.air) return false;
    const at = unitGeoPos(x);
    return !!at && distKm(at, m.aim.at) <= C.ARTY_HIT_KM;
  });
  if (!enemigos.length) return;
  const blanco = enemigos.find((x) => x.id === m.targetUnitId);
  let bajas = 0;
  let tocadas = 0;
  for (const e of enemigos) {
    // Si el blanco previsto ya no está en la celda, la salva se reparte igual:
    // el fuego estaba pedido sobre esas coordenadas.
    const dmg = !blanco || e === blanco ? m.danio : m.danio * C.ARTY_SPLASH;
    if (dmg <= 0) continue;
    e.hp -= dmg;
    e.morale = Math.max(0, e.morale - dmg * C.MORALE_HIT);
    tocadas++;
    if (e.hp <= 0) {
      e.dead = true;
      bajas++;
      anotarBaja(state, e, { por: m.owner, tipo: m.tipo, arma: nombreProyectil(proyectilDe("obus", m.tipo)) });
      log(state, `${unitDef(e.type)?.name} de ${S.countries[e.owner].name} DESTRUIDA por artillería en ${to.isSea ? "alta mar" : to.name}`, "war");
    }
  }
  if (tocadas && !bajas) {
    log(state, `Salva de artillería en ${to.isSea ? "alta mar" : to.name}: ${tocadas} unidad(es) tocada(s)`, "war");
  }
}

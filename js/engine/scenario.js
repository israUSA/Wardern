// Escenarios: situación de salida y objetivo propio (datos en
// js/data/scenarios-data.js).
//
// En el estado solo viaja `state.scenario = { id, iso, cumplido, hechos, convoyes }`
// (qué eventos han pasado ya y qué convoyes siguen en el mar); la definición se
// lee siempre de los datos. Un guardado con un escenario que ya no exista
// sigue jugándose como campaña libre.
import {
  S, newGame, declareWar, spawnUnit, controller, availableVariants, unitDef, maxHp, gameDay, log, aBordo, distKm, atWar,
} from "./state.js";
import { orderMove, edgeMinutes } from "./movement.js";
import { SCENARIOS } from "../data/scenarios-data.js";

export { SCENARIOS };

// Escenario EN JUEGO, o null en campaña libre y también una vez cumplido: quien
// decide seguir jugando pasa a las reglas de siempre.
export function scenarioOf(state) {
  const sc = state?.scenario;
  return sc && !sc.cumplido ? SCENARIOS[sc.id] || null : null;
}

// Un sitio de los datos: "capital", una provincia o [lon, lat] en el mar
const sitio = (x, iso) => {
  if (!x || x === "capital") return capitalDe(iso);
  if (!Array.isArray(x)) return x;
  let mejor = null, d = Infinity;
  for (const p of S.provinceList) {
    if (!p.isSea) continue;
    const km = distKm(x, [p.cx, p.cy]);
    if (km < d) { d = km; mejor = p.id; }
  }
  return mejor;
};

const capitalDe = (iso) => S.land.find((p) => p.country === iso && p.capital)?.id;

function desplegar(state, owner, tipos, pid) {
  const out = [];
  for (const [cat, n] of Object.entries(tipos)) {
    const mejor = availableVariants(state, owner, cat).at(-1);
    for (let i = 0; mejor && i < n; i++) out.push(spawnUnit(state, owner, mejor.id, pid));
  }
  return out;
}

export function newScenarioGame(id, iso, difficultyId) {
  const def = SCENARIOS[id];
  if (!def || !def.paises.includes(iso)) return newGame(iso, difficultyId);
  const state = newGame(iso, difficultyId);
  state.scenario = { id, iso, cumplido: false };
  const pais = (x) => (x === "TU" ? iso : x);

  if (def.nivel) {
    for (const c of Object.values(state.countries)) c.researchedTier = def.nivel;
    // El ejército de salida, a la altura de la época
    for (const u of state.units) {
      const mejor = availableVariants(state, u.owner, unitDef(u.type).category).at(-1);
      if (mejor) { u.type = mejor.id; u.hp = maxHp(mejor.id); }
    }
  }
  for (const [x, caracter] of Object.entries(def.caracter || {})) {
    if (x !== iso) state.countries[x].personality = caracter;
  }
  for (const [x, mult] of Object.entries(def.recursos || {})) {
    const r = state.countries[pais(x)].resources;
    for (const k in r) r[k] = Math.round(r[k] * mult);
  }
  for (const e of def.edificios || []) {
    const b = state.provinces[sitio(e.prov, pais(e.pais))].buildings;
    b[e.tipo] = Math.max(b[e.tipo] || 0, e.nivel);
  }
  for (const t of def.tropas || []) {
    const owner = pais(t.pais);
    desplegar(state, owner, t.tipos, sitio(t.prov, owner));
  }
  for (const [a, b] of def.guerras || []) declareWar(state, pais(a), pais(b));
  log(state, `${def.name}: ${def.meta}`, "info");
  return state;
}

// Provincias que hay que ver al empezar: tu capital y lo que pide la misión
export function zonaDelEscenario(state) {
  const p = scenarioProgress(state);
  if (!p) return [];
  const rivales = (p.def.guerras || []).flat().filter((x) => x !== "TU").map(capitalDe);
  return [capitalDe(state.scenario.iso), ...rivales, ...p.partes.flatMap((x) => x.faltan || [])];
}

// ¿Es una guerra del escenario que no se negocia?
export function guerraSinPaz(state, a, b) {
  const def = scenarioOf(state);
  if (!def?.sinPaz) return false;
  const yo = state.scenario.iso;
  return (def.guerras || []).some(([x, y]) => {
    const p = x === "TU" ? yo : x, q = y === "TU" ? yo : y;
    return (p === a && q === b) || (p === b && q === a);
  });
}

// Cómo va el objetivo. `partes` es lo que pinta la interfaz, una por país.
//   { dia, dias, quedan, partes: [{ iso, hecho, total, ok, faltan }], hecho, total, estado }
// estado: null en juego, "ganado" o "perdido" (con `motivo`)
export function scenarioProgress(state) {
  const def = scenarioOf(state);
  if (!def) return null;
  const yo = state.scenario.iso;
  const o = def.objetivo;
  const mia = (pid) => controller(state.provinces[pid]) === yo;
  const dia = gameDay(state);
  const quedan = def.dias ? Math.max(0, def.dias - dia) : null;
  const out = { def, dia, dias: def.dias ?? null, quedan, partes: [], estado: null, motivo: "" };

  if (o.tipo === "controlar" || o.tipo === "capitales") {
    out.partes = o.paises.map((iso) => {
      const ps = o.tipo === "capitales" ? [capitalDe(iso)] : S.land.filter((p) => p.country === iso).map((p) => p.id);
      const faltan = ps.filter((pid) => !mia(pid));
      return { iso, hecho: ps.length - faltan.length, total: ps.length, ok: !faltan.length, faltan };
    });
  } else if (o.tipo === "aguantar") {
    const ok = mia(capitalDe(yo));
    out.partes = [{ iso: yo, hecho: ok ? 1 : 0, total: 1, ok }];
    if (!ok) { out.estado = "perdido"; out.motivo = `Tu capital, ${S.provinces.get(capitalDe(yo)).name}, ha caído.`; }
    else if (quedan === 0) out.estado = "ganado";
  } else if (o.tipo === "nivel") {
    const nivel = (iso) => state.countries[iso].researchedTier ?? 1;
    const ok = nivel(yo) >= o.nivel;
    out.partes = [{ iso: yo, hecho: nivel(yo), total: o.nivel, ok }];
    if (ok) out.estado = "ganado";
    else {
      const rival = Object.keys(state.countries).find((x) => x !== yo && !state.countries[x].eliminated && nivel(x) >= o.nivel);
      const enCabeza = Object.keys(state.countries)
        .filter((x) => x !== yo && !state.countries[x].eliminated && state.countries[x].researchQueue?.tier === o.nivel)
        .sort((a, b) => state.countries[a].researchQueue.minutesLeft - state.countries[b].researchQueue.minutesLeft)[0];
      const min = (x) => state.countries[x]?.researchQueue?.tier === o.nivel ? state.countries[x].researchQueue.minutesLeft : null;
      out.carrera = { mia: min(yo), rival: enCabeza || null, suya: enCabeza ? min(enCabeza) : null };
      if (rival) { out.estado = "perdido"; out.motivo = `${S.countries[rival].name} se te ha adelantado.`; }
    }
  }

  out.hecho = out.partes.reduce((s, p) => s + p.hecho, 0);
  out.total = out.partes.reduce((s, p) => s + p.total, 0);
  if (!out.estado && (o.tipo === "controlar" || o.tipo === "capitales")) {
    if (out.partes.every((p) => p.ok)) out.estado = "ganado";
    else if (quedan === 0) { out.estado = "perdido"; out.motivo = "Se acabó el plazo."; }
  }
  return out;
}

// ---------- Eventos ----------

const quedanDe = (state, c) => state.units.filter((u) => !u.dead && c.ids.includes(u.id));

function tickEventos(state, p) {
  const sc = state.scenario;
  const hechos = (sc.hechos ??= []);
  const tomadas = p.partes.filter((x) => x.ok).length;
  (p.def.eventos || []).forEach((e, i) => {
    if (hechos.includes(i)) return;
    if (e.dia != null ? p.dia < e.dia : tomadas < e.tomadas) return;
    hechos.push(i);
    const ev = { type: "escenario", titulo: e.titulo, texto: e.texto };
    if (e.convoy) {
      const c = e.convoy;
      if (controller(state.provinces[c.hasta]) === sc.iso) return; // ya no tiene a quién socorrer
      const tropa = desplegar(state, c.pais, c.tipos, sitio(c.desde));
      (sc.convoyes ??= []).push({ pais: c.pais, hasta: c.hasta, ids: tropa.map((u) => u.id), n: tropa.length });
      ev.pid = tropa[0]?.pos;
    }
    for (const [k, v] of Object.entries(e.recursos || {})) state.countries[sc.iso].resources[k] += v;
    if (e.recursos) ev.recursos = e.recursos;
    log(state, `${e.titulo}: ${e.texto}`, e.convoy ? "war" : "info");
    state.events.push(ev);
  });
}

function tickConvoyes(state) {
  const sc = state.scenario;
  sc.convoyes = (sc.convoyes || []).filter((c) => {
    const vivos = quedanDe(state, c);
    const destino = S.provinces.get(c.hasta).name;
    if (!vivos.length) {
      log(state, `El convoy rumbo a ${destino} ha sido hundido.`, "good");
      return false;
    }
    const navegando = vivos.filter(aBordo);
    if (!navegando.length) {
      log(state, `El convoy llega a ${destino} con ${vivos.length} de ${c.n} unidades.`, "war");
      return false;
    }
    // Recién salido o ya libre de un combate: retoma el rumbo. Con un enemigo
    // encima no se va, que para eso lo han interceptado
    const cercado = (u) => state.units.some((e) => !e.dead && !e.edgeLeft && !e.embarked && e.pos === u.pos && atWar(state, u.owner, e.owner));
    for (const u of navegando) if (!u.edgeLeft && !u.path.length && !cercado(u)) orderMove(state, u, c.hasta);
    return true;
  });
}

// Los convoyes que siguen en el mar, para la barra de objetivo. Minutos hasta
// puerto contando los tramos que faltan.
export function convoyesEnMarcha(state) {
  if (!scenarioOf(state)) return [];
  return (state.scenario.convoyes || []).flatMap((c) => {
    const vivos = quedanDe(state, c);
    const u = vivos.find(aBordo);
    if (!u) return [];
    let min = u.edgeLeft?.minutesLeft ?? 0;
    const ruta = u.edgeLeft ? u.path : [u.pos, ...u.path];
    for (let i = 1; i < ruta.length; i++) min += edgeMinutes(u.type, S.provinces.get(ruta[i - 1]), S.provinces.get(ruta[i]), false);
    return [{ pais: c.pais, hasta: c.hasta, pos: u.pos, vivos: vivos.length, n: c.n, min }];
  });
}

// Una vez por hora de juego. Devuelve true si manda el escenario, para que la
// campaña libre no compruebe además su propia victoria.
export function tickScenario(state) {
  const p = scenarioProgress(state);
  if (!p) return false;
  if (!p.estado) { tickEventos(state, p); tickConvoyes(state); }
  if (p.estado && !state.gameOver) {
    state.gameOver = { win: p.estado === "ganado", motivo: p.motivo, scenario: state.scenario.id };
  }
  return true;
}

// Seguir tras ganar: el escenario queda cumplido y la partida pasa a ser libre
export function seguirTrasEscenario(state) {
  if (!state.scenario || !state.gameOver?.win) return false;
  state.scenario.cumplido = true;
  state.gameOver = null;
  return true;
}

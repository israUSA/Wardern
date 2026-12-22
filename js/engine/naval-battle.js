// Batalla naval (docs/NAVAL.md §Batalla): la salva conjunta del grupo y a quién le
// da cada misil que llega. El resto de las reglas vive donde se usa: el escudo en
// ship-missiles.js, el radar en sensors.js y la guardia de cazas en air-combat.js.
import { apuntaTiro } from "./tiros.js";
import { proyectilDe } from "../data/disparos-data.js";
import { S, unitDef, isNaval, aBordo, atWar, distKm, log, anotarBaja, maxHp, visibleProvinces, cubiertaRota } from "./state.js";
import * as C from "../data/constants.js";
import { TAPAN } from "../data/batalla-naval-data.js";
import { AIR_WEAPONS } from "../data/air-combat-data.js";
import { formationMembers, anilloAbierto } from "./formations.js";
import { blancoNaval, escudoNaval, escudoListo, quedan } from "./ship-missiles.js";
import { strikeWeaponsFor, launchMissile } from "./missiles.js";
import { ciwsIntercept, ensureAmmo, unitArmas, effRange, fireAirWeapon } from "./air-combat.js";
import { seVe, avisarDisparo } from "./sensors.js";

const cat = (u) => (aBordo(u) ? "transporte" : unitDef(u.type)?.category);
// Lo que las escoltas protegen, por orden de importancia
const VALIOSO = { portaviones: 3, suministro: 2, transporte: 1 };
export const valor = (u) => VALIOSO[cat(u)] || 0;

const kmEntre = (a, b) => {
  const p = S.provinces.get(a), q = S.provinces.get(b);
  return p && q ? distKm([p.cx, p.cy], [q.cx, q.cy]) : Infinity;
};

// ---------- El misil que llega ----------

// Un misil antibuque llega a la celda. Pasa por el escudo del grupo, por la escolta que
// se cruza, por los cañones del barco al que va y por su propia puntería.
// `m` es el proyectil, si lo hay: de él salen el nombre del arma, quién lo lanzó y si va
// a por las escoltas. Devuelve { r: "derribado" | "falla" | "impacta" | null, t }, más lo
// que hace falta para contarlo: `canon` si lo paró el cañón y `de`, los barcos que le
// tiraron antiaéreos.
export function golpeNaval(state, { owner, pid, w, danio, pk = 1, blanco = null, m = null }) {
  const ahi = state.units.filter((x) => !x.dead && !x.embarked && x.pos === pid && atWar(state, owner, x.owner)
    && (isNaval(x.type) || aBordo(x)) && cat(x) !== "submarino");
  if (!ahi.length) return { r: null };
  const de = [];
  if (escudoNaval(state, pid, owner, w, 1, de)) return { r: "derribado", de };

  // Todos apuntan a lo más valioso; si no hay nada que proteger, a cualquiera
  let t = blanco && ahi.includes(blanco) ? blanco : null;
  if (!t && m?.escoltas) t = masTocada(ahi);
  if (!t) {
    const mejor = Math.max(...ahi.map(valor));
    const pool = ahi.filter((x) => valor(x) === mejor);
    t = pool[Math.floor(Math.random() * pool.length)];
  }
  if (valor(t)) {
    const escoltas = ahi.filter((x) => !valor(x) && x.owner === t.owner);
    if (escoltas.length && Math.random() < (anilloAbierto(state, t) ? TAPAN.abierta : TAPAN.cerrada)) {
      t = escoltas[Math.floor(Math.random() * escoltas.length)];
    }
  }
  if (ciwsIntercept(state, t, w.id)) { apuntaTiro(state, null, t, null, true); return { r: "derribado", t, de, canon: true }; }
  if (Math.random() >= pk) return { r: "falla", t, de };

  const rota = cubiertaRota(t);
  t.hp -= danio;
  t.morale = Math.max(0, t.morale - (danio / maxHp(t.type)) * 100 * C.MORALE_HIT);
  if (t.hp <= 0) {
    t.dead = true;
    const arma = m?.nombre || w.nombre;
    anotarBaja(state, t, { por: owner, tipo: m?.oculto ? null : m?.tipo, arma });
    log(state, `${unitDef(t.type)?.name} de ${S.countries[t.owner].name} HUNDIDO por ${arma}`, "war");
  } else if (cat(t) === "portaviones" && !rota && cubiertaRota(t)) {
    log(state, `Cubierta dañada: el ${unitDef(t.type)?.name} de ${S.countries[t.owner].name} no puede lanzar ni recoger aviones`,
      t.owner === state.player ? "alerta" : "war");
  }
  return { r: "impacta", t, de };
}

// La escolta más cerca de hundirse: a por ella van los misiles que atacan el escudo.
// Rematar de una en una es lo que abre hueco; repartidos, dejarían a todas a medias.
function masTocada(barcos) {
  const e = barcos.filter((x) => !valor(x));
  return e.length ? e.reduce((a, b) => (b.hp < a.hp ? b : a)) : null;
}

// Una sola línea por salva en el registro, y no una por misil.
export function anotarGolpe(partes, m, pid, golpe) {
  if (!golpe.r) return;
  const k = m.salva || m.id;
  if (!partes.has(k)) partes.set(k, { m, pid, n: 0, derribado: 0, falla: 0, impacta: 0, a: new Map(), ids: new Set(), tiros: [] });
  const p = partes.get(k);
  p.ids.add(m.id);
  p.tiros.push({
    p: proyectilDe(m.weaponId, m.tipo), r: golpe.canon ? "canon" : golpe.r, a: golpe.t?.id, de: golpe.de?.length ? golpe.de : undefined,
    danio: golpe.r === "impacta" ? m.danio || AIR_WEAPONS[m.weaponId]?.danio || 0 : undefined,
  });
  p.n++;
  p[golpe.r]++;
  if (golpe.r === "impacta") {
    const nombre = unitDef(golpe.t.type)?.name;
    p.a.set(nombre, (p.a.get(nombre) || 0) + 1);
  }
}

const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function contarSalvas(state, partes) {
  for (const p of partes.values()) {
    const trozos = [];
    if (p.derribado) trozos.push(cuantos(p.derribado, "derribado", "derribados"));
    if (p.falla) trozos.push(cuantos(p.falla, "falla", "fallan"));
    trozos.push(p.impacta ? `${cuantos(p.impacta, "da", "dan")} en ${[...p.a].map(([n, c]) => (c > 1 ? `${n} ×${c}` : n)).join(", ")}` : "ninguno da");
    log(state, `${p.n === 1 ? "Llega 1 misil" : `Llegan ${p.n} misiles`} antibuque de ${S.countries[p.m.owner].name}: ${trozos.join(", ")}`, "war");
  }
  if (partes.size) guardarParte(state, partes);
}

// Lo que pasó de verdad, misil a misil, para que la sala de combate lo enseñe tal cual
// (js/ui/battle-room.js). Solo lo que toca al jugador, y solo los últimos: es para verlo
// ahora, no un archivo.
const MAX_PARTES = 4;
function guardarParte(state, partes) {
  const por = new Map(); // todo lo que un país hace llegar a la misma celda es un solo ataque
  for (const p of partes.values()) {
    const { owner } = p.m;
    const barcos = state.units.filter((x) => x.pos === p.pid && !x.embarked && atWar(state, owner, x.owner)
      && (isNaval(x.type) || aBordo(x)) && cat(x) !== "submarino");
    if (owner !== state.player && !barcos.some((x) => x.owner === state.player)) continue;
    const k = owner + "|" + p.pid;
    if (!por.has(k)) por.set(k, { owner, pid: p.pid, arma: p.m.weaponId, oculto: p.m.oculto, desde: p.m.oculto ? undefined : p.m.fromId, barcos, ids: [], tiros: [] });
    const g = por.get(k);
    g.ids.push(...p.ids);
    g.tiros.push(...p.tiros);
  }
  for (const g of por.values()) {
    state.parteSeq = (state.parteSeq || 0) + 1;
    const gastados = g.tiros.reduce((s, x) => s + (x.de?.length || 0), 0);
    const recibido = (id) => g.tiros.reduce((s, x) => s + (x.a === id ? x.danio || 0 : 0), 0);
    state.partes = [...(state.partes || []), {
      ...g, id: state.parteSeq, t: state.time, escudo: gastados + escudoListo(state, g.pid, g.owner),
      barcos: g.barcos.map((x) => ({ id: x.id, type: x.type, owner: x.owner, v: valor(x), hp: x.hp + recibido(x.id), max: maxHp(x.type) })),
    }].slice(-MAX_PARTES);
  }
}

// ---------- Salva conjunta ----------

// Los barcos que disparan juntos: la formación o, si no la hay, los sueltos de la celda
export function grupoNaval(state, u) {
  const m = u.formation
    ? formationMembers(state, u.formation)
    : state.units.filter((x) => !x.dead && !x.embarked && !x.formation && x.owner === u.owner && x.pos === u.pos);
  return m.filter((x) => isNaval(x.type));
}

// Quién puede disparar ya contra barcos, y con `pid`, quién llega hasta esa celda:
// los barcos con su antibuque listo y los escuadrones de a bordo que lleven los suyos.
export function listosSalva(state, u, pid = null) {
  const out = { tiros: [], n: 0, barcos: 0, escuadrones: 0, alcance: 0 };
  if (!isNaval(u?.type)) return out;
  const cubiertas = new Map();
  const cabe = (desde, km) => { out.alcance = Math.max(out.alcance, km); return !pid || kmEntre(desde, pid) <= km; };
  for (const x of grupoNaval(state, u)) {
    if (x.edgeLeft) continue;
    if (cat(x) === "portaviones" && !cubiertaRota(x)) cubiertas.set(x.id, x);
    let tira = false;
    for (const sw of strikeWeaponsFor(x.type)) {
      const w = sw.weapon;
      if (w.contra !== "superficie" || (x.mslCd?.[w.id] || 0) > 0) continue;
      const n = Math.min(w.salva || 1, quedan(x, w.id));
      if (!n || !cabe(x.pos, sw.rangoKm)) continue;
      out.tiros.push({ u: x, arma: w.id, n });
      out.n += n;
      tira = true;
    }
    if (tira) out.barcos++;
  }
  if (cubiertas.size) for (const a of state.units) {
    const nave = !a.dead && cubiertas.get(a.embarked);
    if (!nave || !unitArmas(a)) continue;
    const ammo = ensureAmmo(a);
    let tira = false;
    for (const id of Object.keys(unitArmas(a))) {
      const w = AIR_WEAPONS[id];
      if (!w?.antibuque || !ammo[id] || !cabe(nave.pos, effRange(w))) continue;
      out.tiros.push({ u: a, nave, arma: id, n: ammo[id] });
      out.n += ammo[id];
      tira = true;
    }
    if (tira) out.escuadrones++;
  }
  return out;
}

// Todo el grupo dispara para que TODO llegue a la vez: el más lejano marca la hora y
// los demás esperan. Es lo que satura un escudo que, en tandas, lo pararía casi todo.
// Con `escoltas`, los misiles no buscan al portaviones sino a los barcos que lo tapan.
export function salvaConjunta(state, unitId, pid, { escoltas = false } = {}) {
  const u = state.units.find((x) => x.id === unitId && !x.dead);
  if (!u || !S.provinces.get(pid)?.isSea) return { ok: false, msg: "La salva conjunta va contra barcos: elige una celda de mar" };
  if (u.owner === state.player && !visibleProvinces(state).has(pid)) {
    return { ok: false, msg: "Tus radares no llegan ahí: acerca un barco o manda un radar volador" };
  }
  const blancos = state.units.filter((x) => !x.dead && !x.embarked && x.pos === pid && atWar(state, u.owner, x.owner)
    && blancoNaval({ contra: "superficie" }, x) && seVe(state, u.owner, x));
  if (!blancos.length) return { ok: false, msg: "Ahí no hay barcos enemigos" };
  const { tiros } = listosSalva(state, u, pid);
  if (!tiros.length) {
    const max = listosSalva(state, u).alcance;
    return { ok: false, msg: max ? `Demasiado lejos: ${Math.round(kmEntre(u.pos, pid))} km y tu mejor misil llega a ${max}` : "Nadie del grupo tiene misiles antibuque listos" };
  }

  state.missiles = state.missiles || [];
  const antes = state.missiles.length;
  const salva = `s${state.time.toFixed(3)}-${u.id}`;
  const opts = { callado: true, salva, escoltas: escoltas || undefined };
  const joya = (escoltas && masTocada(blancos)) || blancos.reduce((a, b) => (valor(b) > valor(a) ? b : a));
  for (const x of tiros) {
    if (!x.nave) { launchMissile(state, x.u.id, x.arma, pid, opts); continue; }
    // El escuadrón sale, lanza y vuelve: para disparar cuenta como en el aire
    const casa = x.u.embarked;
    x.u.pos = x.nave.pos;
    x.u.embarked = null;
    for (let i = 0; i < x.n && !x.u.dead; i++) fireAirWeapon(state, x.u.id, x.arma, joya.id, { ...opts, sinRespuesta: i > 0 });
    if (!x.u.dead) x.u.embarked = casa;
  }

  // Todo llega a la vez, y los misiles iguales de los barcos viajan en un solo trazo
  const nuevos = state.missiles.splice(antes);
  if (!nuevos.length) return { ok: true, n: 0, msg: "Los cazas enemigos han cortado el ataque: no llegó a salir ningún misil" };
  const minutos = Math.max(...nuevos.map((m) => m.total));
  const n = nuevos.reduce((s, m) => s + (m.air ? 1 : m.n), 0);
  const juntos = new Map();
  for (const m of nuevos) {
    const k = m.air ? `a${m.id}` : `${m.weaponId}|${m.danio}|${m.fromId}`;
    if (juntos.has(k)) { const j = juntos.get(k); j.n += m.n; j.tiran.push(...m.tiran); }
    else juntos.set(k, m);
  }
  const aviso = avisarDisparo(state, u, pid, blancos.map((x) => x.owner), n > 1 ? "misiles antibuque" : "misil antibuque", n, minutos);
  for (const m of juntos.values()) {
    m.minutesLeft = m.total = minutos;
    if (aviso && !aviso.visto) m.oculto = true;
    state.missiles.push(m);
  }
  if (!aviso) log(state, `${S.countries[u.owner].name} lanza una salva conjunta de ${n} misiles antibuque`, "war");
  return { ok: true, n, msg: `${n} misiles en camino: llegan todos juntos en ~${Math.max(1, Math.round(minutos))} min` };
}

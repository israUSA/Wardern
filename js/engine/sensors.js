// Ver y ser visto en el mar (docs/NAVAL.md §Ver y ser visto): radar de los barcos,
// radar volador, sonar y aviso de quién dispara.
//
// Alimenta la misma niebla que ya usan el mapa, el jugador y los bots (intelFor en
// state.js), así que no hay dos verdades. Lo único que se sale de "por celdas" son
// los submarinos: una celda vista no enseña lo que va por debajo, hace falta oírlo.
// Por eso, para saber si se ve una UNIDAD se pregunta a `seVe`, no a la celda.
import { S, unitDef, isNaval, atWar, distKm, intelFor, log } from "./state.js";
import { AIR_LOADOUTS, SAM_RADAR, AIR_RANGE_SCALE } from "../data/air-combat-data.js";
import {
  RADAR_SUPERFICIE, RADAR_IDENTIFICA, RADAR_AEREO, SONAR, ESCUCHA_SUBMARINO,
  RUIDO_SUBMARINO, RUIDO_QUIETO, OJOS_AEREOS, DELATADO_H,
} from "../data/sensors-data.js";
import { RADAR_DELATA, ABIERTA_SENSORES } from "../data/batalla-naval-data.js";
import { anilloAbierto } from "./formations.js";

const porTier = (tabla, T) => tabla?.[T.tier ?? 1] || 0;

export function esSubmarino(type) {
  return unitDef(type)?.category === "submarino";
}

// Aparatos que trabajan para la flota: radar volador y helicóptero antisubmarino
export function esOjoNaval(type) {
  return !!OJOS_AEREOS[type];
}

// Qué sensores lleva ese modelo, en km de mapa. null si no busca nada en el mar.
//   superficie  barcos · identifica  a qué distancia dice cuáles son
//   aereo       aviones · sonar      submarinos (antes de contar su ruido)
export function sensoresDe(type) {
  const T = unitDef(type);
  if (!T) return null;
  const ojo = OJOS_AEREOS[type];
  if (!ojo && !isNaval(type)) return null;
  const superficie = ojo?.superficie
    || (T.category === "submarino" ? porTier(ESCUCHA_SUBMARINO, T) : porTier(RADAR_SUPERFICIE[T.category], T));
  const aereo = ojo ? AIR_LOADOUTS[type]?.radarKm || 0 : porTier(RADAR_AEREO[T.category], T);
  return {
    superficie,
    identifica: Math.round(superficie * RADAR_IDENTIFICA),
    aereo: Math.round(aereo * AIR_RANGE_SCALE),
    sonar: ojo?.sonar || porTier(SONAR[T.category], T),
  };
}

// ¿Lleva radar que apagar? Solo los barcos de superficie: el submarino escucha.
export function llevaRadar(type) {
  return isNaval(type) && !!RADAR_SUPERFICIE[unitDef(type)?.category];
}

// Lo mismo para ESTA ficha: con el radar apagado no busca, y en formación abierta
// llega más lejos (docs/NAVAL.md §Batalla).
export function sensoresDeFicha(state, u) {
  let s = sensoresDe(u.type);
  if (!s || !isNaval(u.type)) return s;
  if (anilloAbierto(state, u)) {
    const k = (n) => Math.round(n * ABIERTA_SENSORES);
    s = { ...s, superficie: k(s.superficie), identifica: k(s.identifica), sonar: k(s.sonar) };
  }
  return u.radarOff && llevaRadar(u.type) ? { ...s, superficie: 0, identifica: 0, aereo: 0 } : s;
}

// Cuánto se oye a ese submarino ahora mismo, de 0 a 1
export function ruidoDe(u) {
  const T = unitDef(u.type);
  return (RUIDO_SUBMARINO[T?.tier ?? 1] || 1) * (u.edgeLeft || u.path?.length ? 1 : RUIDO_QUIETO);
}

// Celda en la que está de verdad: `u.pos` es la de origen hasta acabar el tramo. Se
// redondea a la más cercana de las dos —están a 89 km— para poder reutilizar lo ya
// calculado desde esa celda en vez de medir el mapa entero en cada tick.
// Un aparato embarcado está donde esté su buque.
function celdaDe(u, porId) {
  if (u.embarked) {
    const buque = porId.get(u.embarked);
    return buque && !buque.dead ? celdaDe(buque, porId) : null;
  }
  const e = u.edgeLeft;
  return e && e.minutesLeft / (e.total || 1) < 0.5 ? e.to : u.pos;
}

const kmEntre = (a, b) => {
  const p = S.provinces.get(a);
  const q = S.provinces.get(b);
  return p && q ? distKm([p.cx, p.cy], [q.cx, q.cy]) : Infinity;
};

// Celdas de mar a menos de R km de una celda, con su distancia. El mapa no cambia:
// cada par celda/alcance se calcula una vez. Se vacía si crece demasiado (una
// partida larga pasea la flota por miles de celdas).
const vecindad = new Map();
function marDesde(pid, R) {
  const k = pid + "|" + R;
  let out = vecindad.get(k);
  if (out) return out;
  const c = S.provinces.get(pid);
  out = [];
  if (!c) return out;
  const grados = R / 111 + 0.01;
  for (const p of S.provinceList) {
    if (!p.isSea || Math.abs(p.cy - c.cy) > grados) continue;
    const km = distKm([c.cx, c.cy], [p.cx, p.cy]);
    if (km <= R) out.push([p.id, km]);
  }
  if (vecindad.size > 6000) vecindad.clear();
  vecindad.set(k, out);
  return out;
}

// Lo que añade el mar a la niebla de `iso`: celdas vistas por radar (en `strong` si
// identifica, en `weak` si solo es un contacto) y submarinos oídos. Lo llama
// intelFor; nadie más tiene que hacerlo.
export function verElMar(state, iso, strong, weak) {
  const porId = new Map();
  for (const u of state.units) if (!u.dead) porId.set(u.id, u);
  const sonares = [];
  const presentes = new Set(); // celdas con barco o tropa propia: ahí se pelea, se ve todo
  const hechos = new Set();
  const oyentes = new Set(); // desde dónde se escuchan los radares enemigos
  for (const u of porId.values()) {
    if (u.owner !== iso) continue;
    if (!u.embarked && !unitDef(u.type)?.air) presentes.add(u.pos);
    const s = sensoresDeFicha(state, u);
    if (!s) continue;
    const pid = celdaDe(u, porId);
    if (!pid) continue;
    oyentes.add(pid);
    if (s.sonar) sonares.push([pid, s.sonar]);
    const k = pid + "|" + s.superficie; // ocho fragatas juntas ven lo mismo que una
    if (!s.superficie || hechos.has(k)) continue;
    hechos.add(k);
    for (const [id, km] of marDesde(pid, s.superficie)) (km <= s.identifica ? strong : weak).add(id);
  }

  const subs = new Set();
  for (const x of porId.values()) {
    if (x.owner === iso) continue;
    // Delatado al disparar: su celda sale en el mapa del que recibió el misil
    const delatado = x.delata && x.delata.hasta > state.time && x.delata.a.includes(iso);
    if (delatado) weak.add(x.pos);
    // Un radar encendido se oye más lejos de lo que él ve
    if (!x.radarOff && !x.embarked && oyentes.size && !weak.has(x.pos) && !strong.has(x.pos) && llevaRadar(x.type)) {
      const km = sensoresDeFicha(state, x).superficie * RADAR_DELATA;
      for (const pid of oyentes) if (kmEntre(pid, x.pos) <= km) { weak.add(x.pos); break; }
    }
    if (!esSubmarino(x.type)) continue;
    const celda = celdaDe(x, porId);
    const ruido = ruidoDe(x);
    if (delatado || presentes.has(x.pos) || sonares.some(([pid, km]) => kmEntre(pid, celda) <= km * ruido)) {
      subs.add(x.id);
      weak.add(x.pos);
    }
  }
  return subs;
}

// ¿Ve `iso` a esta unidad? Su celda tiene que estar a la vista y, si es un
// submarino, además hay que tenerlo oído.
export function seVe(state, iso, x) {
  if (x.owner === iso) return true;
  const it = intelFor(state, iso);
  return it.union.has(x.pos) && (!esSubmarino(x.type) || it.subs.has(x.id));
}

// Radares de los barcos y del radar volador, para el enlace de datos de los cazas
// (groundRadars en air-combat.js).
export function radaresNavales(state, iso) {
  const porId = new Map(state.units.map((u) => [u.id, u]));
  const out = [];
  for (const u of state.units) {
    if (u.dead || u.owner !== iso) continue;
    const km = sensoresDeFicha(state, u)?.aereo;
    if (!km) continue;
    const prov = S.provinces.get(celdaDe(u, porId));
    if (prov) out.push({ prov, km, antiStealth: 0 });
  }
  return out;
}

// ¿Tiene `iso` algún radar que cubra esa celda? Es lo que separa "te disparan desde
// allí" de "te ha caído un misil y no sabes de dónde".
export function cubreAire(state, iso, pid) {
  if (radaresNavales(state, iso).some((r) => kmEntre(r.prov.id, pid) <= r.km)) return true;
  return state.units.some((u) => {
    if (u.dead || u.embarked || u.owner !== iso) return false;
    if (unitDef(u.type)?.category !== "antiaereo") return false;
    return kmEntre(u.pos, pid) <= (SAM_RADAR[u.type] || SAM_RADAR.antiaereo).km * AIR_RANGE_SCALE;
  });
}

const RUMBOS = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"];
function rumbo(desde, hacia) {
  const a = S.provinces.get(desde);
  const b = S.provinces.get(hacia);
  const dx = (b.cx - a.cx) * Math.cos((a.cy * Math.PI) / 180);
  const g = (Math.atan2(dx, b.cy - a.cy) * 180) / Math.PI;
  return RUMBOS[Math.round(((g + 360) % 360) / 45) % 8];
}

// Alguien lanza misiles contra `targetPid`. A cada país que los recibe se le marca al
// que dispara si su radar lo ha visto venir. Si el que los recibe es el jugador,
// además se lo dice en el registro (kind "alerta", que la interfaz saca en grande) y
// devuelve { visto } para que el mapa sepa si puede dibujar de dónde sale la estela.
// Devuelve null si el jugador no es el blanco.
export function avisarDisparo(state, quien, targetPid, victimas, arma, n, minutos, callado = false) {
  let mio = null;
  for (const iso of new Set(victimas)) {
    if (iso === quien.owner || !atWar(state, iso, quien.owner)) continue;
    const visto = cubreAire(state, iso, targetPid);
    if (visto) {
      const antes = quien.delata?.hasta > state.time ? quien.delata.a : [];
      quien.delata = { hasta: state.time + DELATADO_H * 60, a: [...new Set([...antes, iso])] };
    }
    if (iso !== state.player) continue;
    mio = { visto };
    if (callado) continue; // salva conjunta: avisa una vez por todos
    const cuantos = n > 1 ? `${n} ${arma}` : arma;
    const en = Math.max(1, Math.round(minutos));
    const donde = S.provinces.get(targetPid)?.isSea ? "tu flota" : S.provinces.get(targetPid)?.name;
    log(state, visto
      ? `⚠ ${unitDef(quien.type)?.name} de ${S.countries[quien.owner].name} dispara ${cuantos} contra ${donde}: está a ${Math.round(kmEntre(targetPid, quien.pos))} km al ${rumbo(targetPid, quien.pos)}. Llegan en ${en} min`
      : `⚠ Misiles contra ${donde}: llegan en ${en} min. Sin radar en la zona no se sabe quién dispara`, "alerta");
  }
  return mio;
}

// Lo que alcanza a ver y oír de verdad un barco, contando a sus aparatos embarcados:
// un portaviones con un Hawkeye a bordo ve lo que ve el Hawkeye. Para el panel y el
// círculo del mapa.
export function sensoresAhora(state, u) {
  const s = sensoresDeFicha(state, u);
  if (!s) return null;
  const out = { ...s, ojo: null, oido: null };
  for (const x of state.units) {
    if (x.dead || x.embarked !== u.id) continue;
    const o = sensoresDe(x.type);
    if (!o) continue;
    if (o.superficie > out.superficie) Object.assign(out, { superficie: o.superficie, identifica: o.identifica, ojo: unitDef(x.type).name });
    if (o.sonar > out.sonar) Object.assign(out, { sonar: o.sonar, oido: unitDef(x.type).name });
    out.aereo = Math.max(out.aereo, o.aereo);
  }
  return out;
}

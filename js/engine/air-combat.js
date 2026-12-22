// Motor de combate aéreo (docs/AIR-COMBAT.md): radar, disparo guiado contra
// UNIDADES concretas, resolución probabilística, reacción antiaérea y rearme.
//
// Convive con js/engine/missiles.js sin mezclarse: aquel dispara contra la
// PROVINCIA con munición infinita y cooldown; este gasta misiles de una carga
// finita y apunta a una unidad. Los vuelos se meten en el MISMO `state.missiles`
// (marcados con `air: true`) para que el render y el tick de vuelo sean únicos.
import { antiaereoDe, nombreProyectil } from "../data/disparos-data.js";
import { apuntaTiro } from "./tiros.js";
import { S, unitDef, controller, atWar, distKm, log, anotarBaja, visibleProvinces, hpFrac, maxHp, intelFor, combatDef, unitGeoPos, isNaval, soloMira, cubiertaRota } from "./state.js";
import { vetLevel } from "./combat.js";
import { canAfford, pay } from "./economy.js";
import { misilesDef, misilesDe, quedan } from "./ship-missiles.js";
import { radaresNavales, seVe, avisarDisparo, esOjoNaval, cubreAire } from "./sensors.js";
import { carrierBerths, orderPatrol, orderBoard, airRangeInfo } from "./movement.js";
import { golpeNaval, anotarGolpe } from "./naval-battle.js";
import * as C from "../data/constants.js";
import { VENTANA_MIN, GUARDIA_KM, GUARDIA_TIROS } from "../data/batalla-naval-data.js";
import {
  AIR_WEAPONS, AIR_LOADOUTS, AIR_CARGAS, MISIONES, GROUND_EVASION, SAM_RANGE_KM, SAM_PK, SAM_PK_POR_TIPO, SAM_DAMAGE,
  PK_RANGE_CURVE, PK_VET_BONUS, REARM_MIN_AEROBASE, AIR_RANGE_SCALE,
  firmaDe, SAM_RADAR, CARRIER_CAPACITY, CARRIER_CAPABLE, SQUADRON_AIRCRAFT, NAVAL_AA, NAVAL_AA_DAMAGE,
} from "../data/air-combat-data.js";

// ---------- Escala y distancias ----------

// Alcance efectivo de un arma sobre ESTE mapa (ver AIR_RANGE_SCALE: el dato del
// arma es el real, la escala lo lleva a la geografía del teatro).
export function effRange(w) {
  return Math.round((w?.rangoKm || 0) * AIR_RANGE_SCALE);
}

// Distancia táctica entre dos provincias. Dentro de la misma provincia la
// distancia es 0: los aparatos comparten sector, que es lo que hace utilizable
// un Sidewinder o un Hellfire sin inflarles el alcance.
function tacticalKm(from, to) {
  if (!from || !to) return Infinity;
  if (from.id === to.id) return 0;
  return distKm([from.cx, from.cy], [to.cx, to.cy]);
}

// ---------- Consultas básicas ----------

export function airLoadout(type) {
  return AIR_LOADOUTS[type] || null;
}

export function isAircraft(type) {
  return !!AIR_LOADOUTS[type];
}

export function radarRangeKm(u) {
  return Math.round((AIR_LOADOUTS[u?.type]?.radarKm || 0) * AIR_RANGE_SCALE);
}

// ---------- Carga de cada escuadrón ----------

// Huecos, armas compatibles y misiones de fábrica de ESE modelo, o null si no
// tiene nada que elegir (un helicóptero de un arma sola, un dron de ojos).
export function cargaDef(type) {
  return AIR_CARGAS[type] || null;
}

// LA función del asunto: con qué armas vuela ESTA ficha. Si el jugador no ha
// tocado nada —y eso incluye cualquier partida guardada de antes—, vuela con la
// dotación de fábrica de su modelo. Todo el motor pregunta por aquí: nadie lee ya
// AIR_LOADOUTS[tipo].armas por su cuenta.
export function unitArmas(u) {
  const L = AIR_LOADOUTS[u?.type];
  if (!L) return null;
  const propia = u?.carga?.armas;
  if (propia && Object.keys(propia).length) return propia;
  return L.armas;
}

// Qué misión lleva montada: una de MISIONES, o "propia" si la armó a mano.
export function cargaMision(u) {
  return u?.carga?.mision || "mixta";
}

// Cuántos huecos ocupa una carga. Un disparo, un hueco: el peso real no se
// modela porque el coste y el tiempo de rearme ya separan un Hellfire de un JDAM.
export function cargaHuecos(armas) {
  let n = 0;
  for (const v of Object.values(armas || {})) n += v;
  return n;
}

// Misiones de fábrica del modelo, la mixta la primera. La mixta NO está en los
// datos de AIR_CARGAS: es la dotación de AIR_LOADOUTS, la que sale de la cadena
// de montaje, y así no hay dos sitios que puedan contradecirse.
export function misionesDe(type) {
  const L = AIR_LOADOUTS[type];
  const C = AIR_CARGAS[type];
  if (!L || !C) return [];
  const out = [{ key: "mixta", ...MISIONES.mixta, armas: L.armas }];
  for (const key of ["aire", "sead", "mar", "tierra"]) {
    if (C.misiones[key]) out.push({ key, ...MISIONES[key], armas: C.misiones[key] });
  }
  return out;
}

// Monta una carga nueva. El tiempo y el dinero no se cobran aquí: al cambiar, los
// raíles de las armas que ENTRAN quedan a cero y es tickRearm quien los va
// llenando misil a misil, pagando cada uno. Rearmar es lo que cuesta, no disparar
// —la regla que lleva el motor desde el principio—, y de paso sale gratis la pega
// realista: cambiar de misión deja al escuadrón horas en tierra.
//
// Lo que ya está cargado y sigue en la carga nueva se queda: pasar de 4 AMRAAM a
// 8 no vacía los cuatro que lleva puestos.
export function setCarga(state, u, mision, armasPropias) {
  if (!u || u.dead) return { ok: false, msg: "La unidad ya no existe" };
  const L = AIR_LOADOUTS[u.type];
  const C = AIR_CARGAS[u.type];
  if (!L) return { ok: false, msg: "No es una aeronave" };
  if (!C) return { ok: false, msg: "Este aparato vuela con una carga fija" };

  const blocker = rearmBlocker(state, u);
  if (blocker) return { ok: false, msg: "Aquí no se puede rearmar: " + blocker.toLowerCase() };

  let armas = null;
  if (mision === "propia") {
    armas = {};
    for (const [id, n] of Object.entries(armasPropias || {})) {
      if (!n) continue;
      if (!C.compatibles.includes(id)) return { ok: false, msg: "Este aparato no puede colgar esa arma" };
      if (!Number.isInteger(n) || n < 0) return { ok: false, msg: "Cantidad inválida" };
      if (n > (C.tope?.[id] ?? n)) return { ok: false, msg: `Como mucho lleva ${C.tope[id]} ${AIR_WEAPONS[id].nombre}` };
      armas[id] = n;
    }
    const huecos = cargaHuecos(armas);
    if (!huecos) return { ok: false, msg: "La carga está vacía" };
    if (huecos > C.plazas) return { ok: false, msg: "No caben: " + huecos + " de " + C.plazas + " huecos" };
  } else {
    const m = misionesDe(u.type).find((x) => x.key === mision);
    if (!m) return { ok: false, msg: "Esa misión no la hace este aparato" };
    armas = { ...m.armas };
  }

  // Lo que había EN LOS RAÍLES antes del cambio, y se mira ANTES de tocar u.carga:
  // en una ficha recién salida de fábrica la munición aún no existe, y si se
  // preguntara después, ensureAmmo la crearía llena con la carga NUEVA, o sea un
  // cambio de armamento gratis e instantáneo.
  const previo = { ...(ensureAmmo(u) || {}) };

  // La dotación de fábrica no se guarda: los guardados siguen pesando lo mismo y
  // unitArmas cae en AIR_LOADOUTS, que es donde vive.
  if (mision === "mixta") delete u.carga;
  else u.carga = { mision, armas };

  const ammo = {};
  for (const [id, n] of Object.entries(armas)) ammo[id] = Math.min(previo[id] ?? 0, n);
  u.ammo = ammo;
  u.rearmT = 0;
  return { ok: true, armas };
}

// Munición actual del avión. Se crea PEREZOSAMENTE en vez de en spawnUnit para
// que las partidas guardadas antes de esta versión carguen con dotación completa
// (y para no meter una dependencia de datos de combate dentro de state.js).
export function ensureAmmo(u) {
  const armas = unitArmas(u);
  if (!armas) return null;
  if (!u.ammo) u.ammo = { ...armas };
  return u.ammo;
}

// Armas del avión con su munición: [{ weapon, left, total }]
export function airWeapons(u) {
  const armas = unitArmas(u);
  if (!armas) return [];
  const ammo = ensureAmmo(u);
  return Object.keys(armas).map((id) => ({
    weapon: AIR_WEAPONS[id],
    left: ammo[id] ?? 0,
    total: armas[id],
  }));
}

// Rumbo geográfico en grados (0 = norte, 90 = este) para el indicador de radar
export function bearingDeg(a, b) {
  const dy = b.cy - a.cy;
  const dx = (b.cx - a.cx) * Math.cos((a.cy * Math.PI) / 180);
  const deg = (Math.atan2(dx, dy) * 180) / Math.PI;
  return (deg + 360) % 360;
}

// Distancia y rumbo ENTRE DOS FICHAS, contando a las que van en marcha por donde
// están de verdad y no por donde salieron.
//
// `u.pos` es la provincia de ORIGEN hasta que la unidad termina de cruzar la
// arista, así que una columna que entra en tu sector seguía midiéndose desde la
// provincia de la que salió: el mapa la dibujaba debajo del avión y el radar la
// daba fuera de alcance. Es el mismo fallo que tenía el reconocimiento de los
// drones, y se arregla igual, con unitGeoPos.
//
// Si las dos están quietas en la misma provincia la distancia sigue siendo 0:
// comparten sector, y de eso vive un Sidewinder o un Hellfire.
function unitKm(a, b) {
  if (a.pos === b.pos && !a.edgeLeft && !b.edgeLeft) return 0;
  const pa = unitGeoPos(a), pb = unitGeoPos(b);
  if (!pa || !pb) return Infinity;
  return distKm(pa, pb);
}
function unitBearing(a, b) {
  const pa = unitGeoPos(a), pb = unitGeoPos(b);
  if (!pa || !pb) return 0;
  return bearingDeg({ cx: pa[0], cy: pa[1] }, { cx: pb[0], cy: pb[1] });
}

// ---------- Furtividad y detección ----------

// Firma radar del blanco: 0 = avión normal, 1 = invisible. Cuenta lo que lleve colgado.
export const rcsOf = firmaDe;

// A qué distancia ve ESTE sensor a ESE blanco. La furtividad recorta el alcance
// de detección, no el del radar: el mismo S-400 que ve un Tu-22M2 a 1.400 km
// coge al RQ-190 a 260. `antiStealth` es cuánto anula el sensor esa ventaja
// (0 en cualquier radar de caza; solo las redes antiaéreas modernas suben de ahí).
function detectionKm(sensorKm, target, antiStealth = 0) {
  const rcs = rcsOf(target);
  if (!rcs) return sensorKm;
  return sensorKm * Math.max(0, 1 - rcs * (1 - antiStealth));
}

// Radares de vigilancia propios: cada antiaéreo, cada barco y cada radar volador
// aportan cobertura a TODO su bando (enlace de datos). Es el contrapeso a la furtividad — tu batería ve al furtivo
// que tu caza no puede ver, y tu caza lo mata con ese dato.
function groundRadars(state, iso) {
  const out = radaresNavales(state, iso);
  for (const u of state.units) {
    if (u.dead || u.embarked || u.owner !== iso) continue;
    if ((unitDef(u.type)?.category || u.type) !== "antiaereo") continue;
    const R = SAM_RADAR[u.type] || SAM_RADAR.antiaereo;
    const p = S.provinces.get(u.pos);
    if (!p || !R) continue;
    out.push({ prov: p, km: R.km * AIR_RANGE_SCALE, antiStealth: R.antiStealth });
  }
  return out;
}

// ---------- Detección ----------

// Aeronaves enemigas dentro del alcance del radar. Detectar NO es poder disparar:
// el radar siempre ve más lejos que el misil más largo del avión, y esa
// diferencia es la que da la tensión del combate más allá del alcance visual.
export function radarContacts(state, u) {
  const L = AIR_LOADOUTS[u?.type];
  const from = S.provinces.get(u?.pos);
  if (!L || !from) return [];
  const radar = radarRangeKm(u);
  const radares = groundRadars(state, u.owner);
  const out = [];
  for (const e of state.units) {
    if (e.dead || e.embarked || e.id === u.id || e.owner === u.owner) continue;
    if (!AIR_LOADOUTS[e.type]) continue; // solo aeronaves
    if (!atWar(state, u.owner, e.owner)) continue;
    const p = S.provinces.get(e.pos);
    if (!p) continue;
    const km = unitKm(u, e);
    // El radar propio ve al blanco a `radar × (1 − rcs)`: contra un furtivo, casi nada
    if (km <= detectionKm(radar, e)) {
      out.push({ unit: e, km, bearing: unitBearing(u, e) });
      continue;
    }
    // Enlace de datos: si una batería antiaérea propia lo tiene marcado, el
    // contacto aparece igual aunque este avión no lo vea con su radar.
    const visto = radares.some(
      (r) => tacticalKm(r.prov, p) <= detectionKm(r.km, e, r.antiStealth)
    );
    if (visto) out.push({ unit: e, km, bearing: unitBearing(u, e), datalink: true });
  }
  return out.sort((a, b) => a.km - b.km);
}

// Blancos de superficie al alcance de alguna de sus armas aire-suelo. El jugador
// solo ve los que tiene reconocidos (misma regla que docs/MISSILES.md §3); la IA
// no sufre niebla, igual que en el resto del motor.
export function groundContacts(state, u) {
  const L = AIR_LOADOUTS[u?.type];
  const from = S.provinces.get(u?.pos);
  if (!L || !from) return [];
  const rangos = Object.keys(unitArmas(u))
    .map((id) => AIR_WEAPONS[id])
    .filter((w) => w?.tipo === "as")
    .map((w) => effRange(w));
  if (!rangos.length) return [];
  const maxKm = Math.max(...rangos);
  // Niebla para TODOS, no solo para el jugador. Antes un bot veía cualquier
  // unidad de tierra dentro del alcance de sus armas —y un HARM llega a 400 km a
  // escala de teatro—, así que disparaba a baterías que nunca había detectado.
  // Las aeronaves no pasan por aquí: esas las ve el radar (radarContacts).
  const fog = intelFor(state, u.owner).union;

  const out = [];
  for (const e of state.units) {
    if (e.dead || e.embarked || e.owner === u.owner) continue;
    if (AIR_LOADOUTS[e.type]) continue; // las aeronaves van por radar
    if (!atWar(state, u.owner, e.owner)) continue;
    if (!fog.has(e.pos) || !seVe(state, u.owner, e)) continue; // un submarino hay que oírlo
    const p = S.provinces.get(e.pos);
    if (!p) continue;
    const km = unitKm(u, e);
    if (km > maxKm) continue;
    out.push({ unit: e, km, bearing: unitBearing(u, e) });
  }
  return out.sort((a, b) => a.km - b.km);
}

// ---------- Probabilidad de impacto ----------

function targetEvasion(t) {
  const L = AIR_LOADOUTS[t.type];
  if (L) return L.evasion;
  const cat = combatDef(t)?.category || t.type;
  return GROUND_EVASION[cat] ?? 0.15;
}

// Pk = base del arma × curva de distancia × (1 − evasión del blanco) + veteranía.
// A quemarropa el blanco no tiene tiempo de reaccionar; al límite de la
// envolvente el misil llega sin energía y falla la mitad de las veces.
export function pkFor(w, shooter, target, km) {
  const norm = Math.min(1, km / Math.max(1, effRange(w)));
  let mult = PK_RANGE_CURVE[PK_RANGE_CURVE.length - 1].mult;
  for (const step of PK_RANGE_CURVE) {
    if (norm <= step.hasta) {
      mult = step.mult;
      break;
    }
  }
  const vet = vetLevel(shooter) * PK_VET_BONUS;
  // Un escuadrón maltrecho acierta menos. Se degrada la PROBABILIDAD, no el
  // daño: el misil explota igual de fuerte, lo que falla es el aparato dañado
  // colocándose para tirar. Hasta ahora un caza con 5 HP disparaba exactamente
  // igual que uno intacto, que era el único sitio del motor donde el estado de
  // la unidad no contaba para nada.
  const est = hpFrac(shooter);
  return Math.max(0.05, Math.min(0.95, (w.pk * mult * (1 - targetEvasion(target)) + vet) * est));
}

// ¿Puede esta arma atacar a ese blanco? Devuelve el motivo si no.
export function weaponCanTarget(w, target) {
  const air = !!AIR_LOADOUTS[target.type];
  if (w.tipo === "aa") {
    return air ? null : `${w.nombre} es aire-aire: no ataca blancos de superficie`;
  }
  if (air) return `${w.nombre} es aire-suelo: no ataca aeronaves`;
  // La tropa embarcada es un transporte a efectos de blanco: el Harpoon la
  // hunde, el Maverick contra blindados en tierra no le hace nada en el mar
  const cat = combatDef(target)?.category || target.type;
  if (!w.clases?.includes(cat)) {
    return `${w.nombre} no sirve contra ${cat} (solo ${w.clases?.join(", ")})`;
  }
  return null;
}

// ---------- Disparo ----------

// `opts` (salva conjunta y andanadas): `callado` sin avisos sueltos, `salva` su marca y
// `sinRespuesta` para que al escuadrón le contesten una vez, no una por misil.
export function fireAirWeapon(state, unitId, weaponId, targetUnitId, opts = {}) {
  const u = state.units.find((x) => x.id === unitId && !x.dead);
  const w = AIR_WEAPONS[weaponId];
  if (!u || !w) return { ok: false, msg: "Arma no disponible" };
  const L = AIR_LOADOUTS[u.type];
  if (!L || !(weaponId in unitArmas(u))) return { ok: false, msg: "Este avión no porta esa arma" };
  if (u.edgeLeft) return { ok: false, msg: "El avión está en tránsito: debe estar en su sector para disparar" };

  const ammo = ensureAmmo(u);
  if ((ammo[weaponId] || 0) <= 0) {
    return { ok: false, msg: `Sin ${w.nombre}: hay que rearmar en una base aérea` };
  }

  const t = state.units.find((x) => x.id === targetUnitId && !x.dead);
  if (!t || t.embarked) return { ok: false, msg: "El blanco ya no existe" };
  if (t.owner === u.owner) return { ok: false, msg: "Ese blanco es tuyo" };
  if (!atWar(state, u.owner, t.owner)) return { ok: false, msg: "No estás en guerra con ese país" };

  const veto = weaponCanTarget(w, t);
  if (veto) return { ok: false, msg: veto };

  const from = S.provinces.get(u.pos);
  const to = S.provinces.get(t.pos);
  if (!from || !to) return { ok: false, msg: "Posición inválida" };

  // Reconocimiento: el radar basta para las aeronaves; contra superficie hace
  // falta ver la provincia (dron o tropas propias cerca), como el resto de misiles.
  //
  // Vale tener reconocida la provincia de la que SALE o aquella a la que ENTRA:
  // una columna a medio camino tiene su `pos` todavía en el origen, así que
  // exigir solo `t.pos` dejaba sin batir a la que se te está metiendo encima por
  // una provincia que no ves.
  if (u.owner === state.player && w.tipo === "as") {
    const ojos = visibleProvinces(state);
    if (!ojos.has(t.pos) && !(t.edgeLeft && ojos.has(t.edgeLeft.to))) {
      return { ok: false, msg: "Sin reconocimiento del objetivo (mándale un dron)" };
    }
    if (!seVe(state, u.owner, t) && ojos.has(t.pos)) return { ok: false, msg: "Has perdido el contacto con ese submarino" };
  }

  const km = unitKm(u, t);
  const alcance = effRange(w);
  if (km > alcance) {
    return { ok: false, msg: `Fuera de alcance: ${Math.round(km)} km > ${alcance} km del ${w.nombre}` };
  }

  // El misil ya está en el raíl: disparar es gratis, lo que cuesta es REPONERLO
  ammo[weaponId] = (ammo[weaponId] || 0) - 1;

  // Los cazas de guardia de la flota cortan el paso antes de que lance
  if (w.antibuque && isNaval(t.type)) {
    const corta = cortarElPaso(state, u, t);
    if (corta) return { ok: true, cortado: true, msg: `${unitDef(corta.type)?.name} enemigos cortan el paso: el ${w.nombre} se pierde` };
  }

  const pk = pkFor(w, u, t, km);
  const minutes = Math.max(0.2, (km / w.velocidadKmH) * 60);
  if (!state.missiles) state.missiles = [];
  state.missiles.push({
    id: `air-${state.time.toFixed(3)}-${Math.random().toString(36).slice(2, 6)}`,
    air: true, weaponId, owner: u.owner, tipo: u.type, shooterId: u.id, tiran: [[u.id, 1]], targetUnitId: t.id, escoltas: opts.escoltas,
    fromId: u.pos, toId: t.pos, pk, minutesLeft: minutes, total: minutes, salva: opts.salva,
  });

  const tn = unitDef(t.type)?.name || t.type;
  // Contra un barco, el aviso es el mismo que con los misiles de otro barco
  const aviso = isNaval(t.type) ? avisarDisparo(state, u, t.pos, [t.owner], w.nombre, 1, minutes, opts.callado) : null;
  if (aviso && !aviso.visto) state.missiles[state.missiles.length - 1].oculto = true;
  if (!aviso && !opts.callado) log(state, `${S.countries[u.owner].name} lanza ${w.nombre} contra ${tn}`, "war");

  // Suprimir defensas antes de atacar tierra no es opcional: la batería responde
  const sam = w.tipo === "as" && !opts.sinRespuesta ? samReaction(state, u) : null;

  return {
    ok: true,
    msg: `${w.nombre} en vuelo: ${Math.round(km)} km · ${Math.round(pk * 100)}% de impacto${sam ? ` · ${sam}` : ""}`,
  };
}

// Cazas de guardia (docs/NAVAL.md §Batalla): los que están a bordo o patrullando cerca
// de la flota, cargados solo de aire-aire y con el fuego AIRE en automático, salen al paso del
// avión que ataca. Un tiro por misil enemigo, y pocos por ventana: también se saturan.
// Devuelve el escuadrón que lo ha parado, o null.
function cortarElPaso(state, u, t) {
  const alli = S.provinces.get(t.pos);
  for (const d of state.units) {
    if (d.dead || d.owner !== t.owner || d.edgeLeft || unitDef(d.type)?.category !== "caza" || !roeOf(d).aire) continue;
    const nave = d.embarked ? state.units.find((x) => x.id === d.embarked && !x.dead) : null;
    if (d.embarked ? !nave || !CARRIER_CAPACITY[nave.type] || cubiertaRota(nave) : d.task?.kind !== "patrol" && state.provinces[d.pos]) continue;
    if (tacticalKm(S.provinces.get((nave || d).pos), alli) > GUARDIA_KM) continue;
    const now = state.time || 0;
    if (!d.guardia || now < d.guardia.t || now - d.guardia.t >= VENTANA_MIN) d.guardia = { t: now, n: 0 };
    if (d.guardia.n >= GUARDIA_TIROS) continue;
    // Cargado de antibuque va pesado y a otra cosa: la guardia es de los reservados
    if (Object.keys(unitArmas(d)).some((id) => AIR_WEAPONS[id]?.antibuque)) continue;
    const ammo = ensureAmmo(d);
    const w = Object.keys(unitArmas(d)).map((id) => AIR_WEAPONS[id])
      .filter((x) => x?.tipo === "aa" && ammo[x.id] > 0).sort((a, b) => b.pk - a.pk)[0];
    if (!w) continue;
    d.guardia.n++;
    ammo[w.id]--;
    const da = Math.random() < w.pk * (1 - targetEvasion(u)) * (1 - rcsOf(u) / 2) * hpFrac(d);
    apuntaTiro(state, w.id, nave ? { id: d.id, pos: nave.pos } : d, u, da);
    if (!da) return null;
    u.hp -= w.danio;
    const quien = `${unitDef(d.type)?.name} de ${S.countries[d.owner].name}`;
    if (u.hp <= 0) {
      u.dead = true;
      anotarBaja(state, u, { por: d.owner, tipo: d.type, arma: w.nombre });
      log(state, `${unitDef(u.type)?.name} DERRIBADO al atacar la flota por ${quien}`, "war");
    } else log(state, `${quien} cortan el paso a ${unitDef(u.type)?.name} (−${w.danio} HP)`, "war");
    return d;
  }
  return null;
}

// Defensa antiaérea de un buque, o null si no la tiene (submarinos) o no es nave.
export function navalAA(type) {
  const aa = NAVAL_AA[type];
  return aa && aa.km > 0 ? aa : null;
}

// Probabilidad REAL de que ese buque toque a ESTE avión, ya descontada su
// furtividad. Es la misma regla que usan los radares terrestres: el furtivo no
// anula el arma, anula que le vean venir. Por eso un B-2 cruza un grupo de
// combate y un B-52 no.
export function navalAAPk(ship, aircraft) {
  const aa = navalAA(ship.type);
  if (!aa) return 0;
  const rcs = rcsOf(aircraft);
  return Math.max(0, aa.pk * (1 - rcs * (1 - aa.antiStealth)));
}

// ¿Derriban el misil que viene hacia el buque? La última barrera, y depende del
// buque: un destructor moderno para más de la mitad, un transporte casi nada.
// Los antirradar son más difíciles de interceptar —vienen rápidos y bajos, y el
// buque tiene que elegir entre apagar el radar o seguir viéndolos—, así que se
// les aplica un descuento.
export function ciwsIntercept(state, ship, weaponId) {
  const aa = NAVAL_AA[ship.type];
  if (!aa || !aa.ciws) return false;
  const w = AIR_WEAPONS[weaponId];
  const dificil = w?.guia === "antirradar" ? 0.6 : 1;
  return Math.random() < aa.ciws * dificil;
}

// El antiaéreo enemigo que cubre al avión atacante le dispara de vuelta. Es el
// motivo de existir de los antirradar (HARM / Kh-31P): callar las baterías antes
// de meter la aviación de ataque.
//
// Dispara la batería TERRESTRE y también cualquier BUQUE con defensa propia.
// Entre todos los que llegan se elige al que más probabilidad tiene de acertar,
// que es como funciona de verdad: el enlace de datos reparte el blanco al que
// mejor tiro tiene, no al primero de la lista.
function samReaction(state, shooter) {
  const from = S.provinces.get(shooter.pos);
  if (!from) return null;
  let mejor = null;
  for (const e of state.units) {
    if (e.dead || e.embarked || e.owner === shooter.owner) continue;
    if (!atWar(state, shooter.owner, e.owner)) continue;
    const p = S.provinces.get(e.pos);
    if (!p) continue;
    const cat = combatDef(e)?.category || e.type; // un antiaéreo embarcado no dispara
    let R, pk, dmg;
    if (cat === "antiaereo") {
      R = (SAM_RANGE_KM[e.type] ?? SAM_RANGE_KM.antiaereo) * AIR_RANGE_SCALE;
      const rad = SAM_RADAR[e.type] || SAM_RADAR.antiaereo;
      pk = (SAM_PK_POR_TIPO[e.type] ?? SAM_PK) * (1 - rcsOf(shooter) * (1 - (rad?.antiStealth || 0)));
      dmg = SAM_DAMAGE;
    } else {
      const aa = navalAA(e.type);
      if (!aa || !quedan(e, "sam")) continue; // sin misiles en las celdas no hay escudo
      R = aa.km * AIR_RANGE_SCALE;
      pk = navalAAPk(e, shooter);
      if (e.radarOff && !cubreAire(state, e.owner, e.pos)) pk /= 2; // sin radar se entera tarde
      dmg = NAVAL_AA_DAMAGE;
    }
    if (!pk || tacticalKm(from, p) > R) continue;
    if (!mejor || pk > mejor.pk) mejor = { unidad: e, pk, dmg, naval: cat !== "antiaereo" };
  }
  if (!mejor) return null;
  if (mejor.naval && misilesDef(mejor.unidad.type)) misilesDe(mejor.unidad).sam--;

  const quien = mejor.naval
    ? `${unitDef(mejor.unidad.type)?.name} de ${S.countries[mejor.unidad.owner].name}`
    : `Antiaéreo de ${S.countries[mejor.unidad.owner].name}`;
  const sam = antiaereoDe(mejor.unidad.type), da = Math.random() < mejor.pk;
  apuntaTiro(state, sam, mejor.unidad, shooter, da);
  if (!da) {
    log(state, `${quien} falla contra el atacante`, "war");
    return `${mejor.naval ? "la defensa del buque" : "el antiaéreo enemigo"} falló el disparo de respuesta`;
  }
  shooter.hp -= mejor.dmg;
  shooter.morale = Math.max(0, shooter.morale - (mejor.dmg / maxHp(shooter.type)) * 100 * C.MORALE_HIT);
  const sn = unitDef(shooter.type)?.name || shooter.type;
  if (shooter.hp <= 0) {
    shooter.dead = true;
    anotarBaja(state, shooter, { por: mejor.unidad.owner, tipo: mejor.unidad.type, arma: sam ? nombreProyectil(sam) : "Cañón antiaéreo" });
    log(state, `${sn} DERRIBADO por ${quien}`, "war");
    return `¡tu avión fue derribado por ${mejor.naval ? "la defensa del buque" : "el antiaéreo"}!`;
  }
  log(state, `${sn} alcanzado por ${quien} (−${mejor.dmg} HP)`, "war");
  return `tu avión recibió ${mejor.dmg} HP de ${mejor.naval ? "la defensa del buque" : "el antiaéreo"}`;
}

// ---------- Impacto ----------

// La llama js/engine/missiles.js cuando expira el vuelo de un misil `air`.
// Devuelve { r, t }: qué fue del misil y a quién le tocó, para que el mapa lo enseñe.
export function resolveAirImpact(state, m, partes = null) {
  const w = AIR_WEAPONS[m.weaponId];
  const t = state.units.find((x) => x.id === m.targetUnitId && !x.dead);
  if (!w) return;
  if (!t) { // el blanco murió antes: el misil se pierde sin ruido, salvo el antibuque, que busca otro barco
    if (w.antibuque && partes) {
      const g = golpeNaval(state, { owner: m.owner, pid: m.toId, w, danio: w.danio, pk: m.pk, m });
      anotarGolpe(partes, m, m.toId, g);
      return g;
    }
    return;
  }

  // El enganche se revalida al llegar: si hubo paz o el blanco se salió de la
  // envolvente huyendo, el misil llega sin energía y falla.
  if (!atWar(state, m.owner, t.owner)) return;
  const from = S.provinces.get(m.fromId);
  // Posición REAL del blanco: si va en marcha, la provincia de origen ya no dice
  // dónde está, y el misil perdía o mantenía el enganche por el sitio equivocado.
  const at = unitGeoPos(t);
  const tn = unitDef(t.type)?.name || t.type;
  if (from && at && distKm([from.cx, from.cy], at) > effRange(w) * 1.15) {
    log(state, `${w.nombre} pierde el enganche: ${tn} salió de la envolvente`, "war");
    return;
  }

  // Antibuque: escudo del grupo, escoltas que se cruzan y cañones (golpeNaval)
  if (w.antibuque) {
    const golpe = golpeNaval(state, { owner: m.owner, pid: t.pos, w, danio: w.danio, pk: m.pk, blanco: t, m });
    if (partes) anotarGolpe(partes, m, t.pos, golpe);
    return golpe;
  }

  // Última barrera del buque: el CIWS intenta derribar el misil en el tramo
  // final. Va DESPUÉS de comprobar el enganche y ANTES de la tirada de impacto,
  // porque interceptar y fallar son cosas distintas y el parte debe distinguirlas.
  if (ciwsIntercept(state, t, m.weaponId)) {
    log(state, `${tn} DERRIBA el ${w.nombre} con su defensa de punto`, "war");
    apuntaTiro(state, null, t, null, true);
    return { r: "derribado", t };
  }

  if (Math.random() >= m.pk) {
    log(state, `${w.nombre} FALLA contra ${tn}`, "war");
    return { r: "falla", t };
  }

  t.hp -= w.danio;
  // Porcentaje de vida perdida, no puntos: 45 de daño es media infantería y un
  // arañazo para un portaviones de 495.
  t.morale = Math.max(0, t.morale - (w.danio / maxHp(t.type)) * 100 * C.MORALE_HIT);
  if (t.hp <= 0) {
    t.dead = true;
    anotarBaja(state, t, { por: m.owner, tipo: m.oculto ? null : m.tipo, arma: w.nombre });
    const verbo = AIR_LOADOUTS[t.type] ? "DERRIBADO" : "destruido";
    log(state, `${w.nombre} impacta: ${tn} de ${S.countries[t.owner].name} ${verbo}`, "war");
  } else {
    log(state, `${w.nombre} impacta en ${tn} (−${w.danio} HP, quedan ${Math.round(t.hp)})`, "war");
  }
  return { r: "impacta", t };
}

// ---------- Rearme ----------

// Motivo por el que un avión NO puede rearmarse, o null si sí puede.
export function rearmBlocker(state, u) {
  if (!AIR_LOADOUTS[u.type]) return "No es una aeronave";
  // A bordo de un portaviones propio: los pañoles del buque hacen de base aérea
  if (u.embarked) {
    const nave = state.units.find((x) => x.id === u.embarked && !x.dead);
    if (nave && CARRIER_CAPACITY[nave.type]) {
      if (cubiertaRota(nave)) return "Cubierta dañada: el portaviones tiene que reparar en puerto";
      return nave.edgeLeft ? "El portaviones está navegando: no hay ciclo de vuelo" : null;
    }
    return "Embarcada en un transporte, no en un portaviones";
  }
  if (u.edgeLeft) return "En tránsito: debe aterrizar en la base";
  const ps = state.provinces[u.pos];
  if (!ps) return "Sobre el mar: no hay base donde rearmar";
  if (controller(ps) !== u.owner) return "La provincia no está bajo tu control";
  if ((ps.buildings.aerobase || 0) < REARM_MIN_AEROBASE) return "La provincia no tiene base aérea";
  return null;
}

// Estado de rearme para la interfaz: qué arma se está reponiendo y cuánto falta.
export function rearmStatus(state, u) {
  const armas = unitArmas(u);
  if (!armas) return null;
  const ammo = ensureAmmo(u);
  const falta = Object.keys(armas).find((id) => (ammo[id] || 0) < armas[id]);
  if (!falta) return { completo: true };
  const blocker = rearmBlocker(state, u);
  const w = AIR_WEAPONS[falta];
  if (blocker) return { completo: false, blocker, weapon: w };
  const restante = Math.max(0, w.rearmeMin - (u.rearmT || 0));
  return {
    completo: false,
    weapon: w,
    minutosRestantes: restante,
    sinRecursos: !canAfford(state, u.owner, w.coste),
  };
}

// Repone munición mientras el avión está parado en una base aérea propia. Cada
// misil tarda lo suyo y se paga al reponerlo: una salida de F-22 con seis AMRAAM
// gastados son horas de pista y 27.000 $ de vuelta a la estantería.
export function tickRearm(state, dt) {
  for (const u of state.units) {
    if (u.dead) continue;
    const armas = unitArmas(u);
    if (!armas) continue; // los embarcados en portaviones SÍ rearman (rearmBlocker decide)
    const ammo = ensureAmmo(u);
    const falta = Object.keys(armas).find((id) => (ammo[id] || 0) < armas[id]);
    if (!falta) {
      u.rearmT = 0;
      continue;
    }
    if (rearmBlocker(state, u)) {
      u.rearmT = 0;
      continue;
    }
    const w = AIR_WEAPONS[falta];
    u.rearmT = (u.rearmT || 0) + dt;
    if (u.rearmT < w.rearmeMin) continue;
    if (!pay(state, u.owner, w.coste)) {
      u.rearmT = w.rearmeMin; // listo para cargar en cuanto haya recursos
      continue;
    }
    ammo[falta] = (ammo[falta] || 0) + 1;
    u.rearmT -= w.rearmeMin;
  }
}

// ---------- Aviación embarcada ----------

export function isCarrier(type) {
  return !!CARRIER_CAPACITY[type];
}

export function carrierCapacity(u) {
  return CARRIER_CAPACITY[u?.type] || 0;
}

export function isCarrierCapable(type) {
  return CARRIER_CAPABLE.has(type);
}

// Fichas a bordo. Se resuelve recorriendo `embarked` en vez de guardar una lista
// en el buque: una sola fuente de verdad, imposible que se desincronicen (y los
// guardados viejos no necesitan campo nuevo).
export function aircraftAboard(state, carrier) {
  if (!carrier || !CARRIER_CAPACITY[carrier.type]) return [];
  return state.units.filter((x) => !x.dead && x.embarked === carrier.id && AIR_LOADOUTS[x.type]);
}

// Cuántas AERONAVES es esa ficha. Un escuadrón de caza son diez aparatos; un
// destacamento de drones o de helicópteros, cinco. Es lo que ocupa en cubierta.
export function squadronSize(type) {
  const cat = unitDef(type)?.category;
  return SQUADRON_AIRCRAFT[cat] || 1;
}

// Aeronaves embarcadas, que es como se mide la cubierta (y como habla cualquiera
// de un portaviones: "lleva 50", no "lleva 5 fichas").
export function carrierLoad(state, carrier) {
  let n = 0;
  for (const a of aircraftAboard(state, carrier)) n += squadronSize(a.type);
  return n;
}

// Sitio libre en cubierta, en aeronaves.
export function carrierFree(state, carrier) {
  return Math.max(0, carrierCapacity(carrier) - carrierLoad(state, carrier));
}

// ¿Cabe ESE escuadrón en ESE portaviones? Un destacamento de drones entra donde
// no entra un escuadrón de caza, y por eso la pregunta no es "¿queda hueco?".
export function carrierFits(state, carrier, type) {
  return carrierFree(state, carrier) >= squadronSize(type);
}

// Aeronaves que vienen de camino a esta cubierta (tarea "board"). No ocupan
// plaza todavía —si al llegar no queda, el motor las deja en el aire y avisa—,
// pero el panel tiene que descontarlas o te ofrecería llenar dos veces el mismo
// sitio y perderías el segundo escuadrón a mitad del océano.
export function carrierInbound(state, carrier) {
  let n = 0;
  for (const a of state.units) {
    if (a.dead || a.embarked) continue;
    if (a.task?.kind === "board" && a.task.carrierId === carrier.id) n += squadronSize(a.type);
  }
  return n;
}

// Plazas que quedarán cuando aterrice todo lo que ya va de camino.
export function carrierFreeEta(state, carrier) {
  return Math.max(0, carrierFree(state, carrier) - carrierInbound(state, carrier));
}

// Escuadrones propios a los que se puede mandar llamar desde la ficha del buque:
// aptos para cubierta, sin embarcar y con el sector del portaviones dentro de su
// radio de acción. `camino` son los que ya van hacia él, que se enseñan aparte
// para no ofrecer dos veces el mismo escuadrón.
//
// El orden importa: primero el que más aporta y, a igualdad, el que menos tiene
// que volar. El botón "Máximo" recorre esta misma lista, así que un portaviones
// se llena de cazas antes que de drones.
export function boardingCandidates(state, carrier) {
  const libres = [], camino = [];
  if (!carrier || !CARRIER_CAPACITY[carrier.type]) return { libres, camino };
  for (const a of state.units) {
    if (a.dead || a.embarked || a.owner !== carrier.owner) continue;
    if (!CARRIER_CAPABLE.has(a.type)) continue;
    if (a.task?.kind === "board" && a.task.carrierId === carrier.id) { camino.push(a); continue; }
    if (a.task?.kind === "board") continue; // ya va a otro portaviones: no se le roba
    if (a.pos !== carrier.pos && !airRangeInfo(state, a, carrier.pos).ok) continue;
    libres.push(a);
  }
  const km = (a) => (a.pos === carrier.pos ? 0 : airRangeInfo(state, a, carrier.pos).km || 0);
  libres.sort((x, y) => squadronSize(y.type) - squadronSize(x.type) || km(x) - km(y));
  return { libres, camino };
}

// "Máximo": manda llamar, por orden, a todo el que quepa. Va descontando lo que
// acaba de ordenar, que si no el segundo escuadrón vería la cubierta igual de
// vacía que el primero y acabarían los dos volando al mismo sitio para uno.
export function boardMax(state, carrier) {
  let libre = carrierFreeEta(state, carrier);
  let fichas = 0, aparatos = 0;
  for (const a of boardingCandidates(state, carrier).libres) {
    const mide = squadronSize(a.type);
    if (mide > libre) continue;
    if (!orderBoard(state, a, carrier)) continue;
    libre -= mide;
    fichas++;
    aparatos += mide;
  }
  return { fichas, aparatos };
}

// Portaviones propios en los que ESTE avión puede tomar cubierta ahora mismo:
// mismo sector de mar, buque parado, plaza libre y aparato apto para cubierta.
// La condición de plaza la define `carrierBerths` (movement.js), que es la misma
// que autoriza el destino al ordenar el vuelo: si el pathfinding te dejó llegar,
// aquí hay botón, sin dos listas de requisitos que se puedan desincronizar.
export function landingOptions(state, u) {
  if (!AIR_LOADOUTS[u?.type] || u.edgeLeft) return [];
  return carrierBerths(state, u, u.pos);
}

// Toma de cubierta. El avión tiene que haber VOLADO hasta la celda de mar del
// portaviones (los aéreos pueden entrar en el mar, ver canEnter en movement.js):
// no hay teletransporte desde tierra.
export function landOnCarrier(state, aircraftId, carrierId) {
  const u = state.units.find((x) => x.id === aircraftId && !x.dead);
  const c = state.units.find((x) => x.id === carrierId && !x.dead);
  if (!u || !c) return { ok: false, msg: "Unidad no encontrada" };
  if (!AIR_LOADOUTS[u.type]) return { ok: false, msg: "No es una aeronave" };
  if (!CARRIER_CAPACITY[c.type]) return { ok: false, msg: "Ese buque no es un portaviones" };
  if (c.owner !== u.owner) return { ok: false, msg: "El portaviones no es tuyo" };
  if (!CARRIER_CAPABLE.has(u.type)) {
    return { ok: false, msg: `${unitDef(u.type)?.name} no está preparado para cubierta (sin gancho ni alas plegables)` };
  }
  if (u.embarked) return { ok: false, msg: "Ya está embarcada" };
  if (cubiertaRota(c)) return { ok: false, msg: "Cubierta dañada: hay que repararla en puerto" };
  if (u.edgeLeft || c.edgeLeft) return { ok: false, msg: "Avión y portaviones deben estar detenidos" };
  if (u.pos !== c.pos) return { ok: false, msg: "El avión debe volar hasta el sector del portaviones" };
  // La cubierta se mide en AERONAVES: un destacamento de drones entra donde ya no
  // cabe un escuadrón de caza.
  const aboard = carrierLoad(state, c);
  const cap = CARRIER_CAPACITY[c.type];
  const mide = squadronSize(u.type);
  if (aboard + mide > cap) {
    return { ok: false, msg: `No cabe: ${mide} aeronaves y quedan ${cap - aboard} plazas de ${cap}` };
  }

  u.embarked = c.id;
  u.path = [];
  u.edgeLeft = null;
  log(state, `${unitDef(u.type)?.name} toma cubierta en ${unitDef(c.type)?.name}`, "info");
  return { ok: true, msg: `Apontaje completado (${aboard + mide}/${cap} aeronaves)` };
}

// Despegue: el aparato aparece en el sector donde esté el buque AHORA, que es lo
// que hace útil llevarlo — el portaviones mueve su aviación con él.
export function launchFromCarrier(state, aircraftId) {
  const u = state.units.find((x) => x.id === aircraftId && !x.dead);
  if (!u || !u.embarked) return { ok: false, msg: "No está embarcada" };
  const c = state.units.find((x) => x.id === u.embarked && !x.dead);
  if (!c || !CARRIER_CAPACITY[c.type]) return { ok: false, msg: "No está en un portaviones" };
  if (cubiertaRota(c)) return { ok: false, msg: "Cubierta dañada: hay que repararla en puerto" };
  if (c.edgeLeft) return { ok: false, msg: "El portaviones navega: no hay ciclo de vuelo" };
  u.embarked = null;
  u.pos = c.pos;
  u.path = [];
  u.edgeLeft = null;
  u.battleMinutes = 0;
  log(state, `${unitDef(u.type)?.name} despega de ${unitDef(c.type)?.name}`, "info");
  return { ok: true, msg: `${unitDef(u.type)?.name} en vuelo desde cubierta` };
}

// ---------- IA ----------

// La IA usa exactamente las mismas reglas: detecta con su radar, prioriza el
// blanco donde su mejor arma tiene más Pk y respeta munición, alcance y tránsito.
export function aiAirCombat(state, iso) {
  for (const u of state.units) {
    if (u.owner !== iso) continue;
    autoEngage(state, u);
  }
}

// Los bots cambian de carga en un solo caso: con barcos enemigos a la vista, hasta un
// tercio de sus cazas parados en base se arma para hundirlos, y no más cazas que
// barcos haya. En paz vuelven a la de fábrica. El resto del tiempo mandan las
// razones de docs/AIR-COMBAT.md §3b para no tocar nada.
export function aiCargas(state, iso, vis) {
  const guerra = !!state.countries[iso]?.wars.length;
  let barcos = 0;
  const cazas = [];
  for (const u of state.units) {
    if (u.dead || u.embarked) continue;
    if (u.owner === iso) {
      if (AIR_CARGAS[u.type]?.misiones.mar) cazas.push(u);
    } else if (guerra && navalAA(u.type) && atWar(state, iso, u.owner) && vis.union.has(u.pos)) barcos++;
  }
  const armados = cazas.filter((u) => cargaMision(u) === "mar");
  if (!guerra) {
    for (const u of armados) if (!rearmBlocker(state, u)) setCarga(state, u, "mixta");
    return;
  }
  let faltan = Math.min(barcos, Math.ceil(cazas.length / 3)) - armados.length;
  for (const u of cazas) {
    if (faltan <= 0) return;
    if (cargaMision(u) === "mar" || u.task || u.standing || u.path.length || rearmBlocker(state, u)) continue;
    const coste = { money: 0, supplies: 0 };
    for (const [id, n] of Object.entries(AIR_CARGAS[u.type].misiones.mar)) {
      const pone = Math.max(0, n - (ensureAmmo(u)[id] || 0));
      coste.money += pone * AIR_WEAPONS[id].coste.money;
      coste.supplies += pone * AIR_WEAPONS[id].coste.supplies;
    }
    if (canAfford(state, iso, coste) && setCarga(state, u, "mar").ok) faltan--;
  }
}

// Apoyo aéreo cercano de los bots: mandar la aviación armada al frente donde
// pelea su propia tropa (docs/AIR-COMBAT.md §11b).
//
// Hasta ahora un bot solo disparaba misiles desde donde estuviera (aiAirCombat)
// y repartía sus aviones por las fronteras como si fueran infantería, así que su
// aviación no aparecía jamás sobre un combate. El jugador sí tenía ese apoyo
// —medido: un bombardero cuadruplica el daño de una batalla— y los bots lo
// estaban regalando.
//
// Se manda al FRENTE, no a la batalla en curso: una batalla dura menos que el
// vuelo de ida (medido: de 8 salidas contra la batalla del momento, las 8
// llegaron con el combate ya terminado). El aparato va a la provincia propia con
// tropa suya y enemigo delante, y orbita ahí sus horas de autonomía, que es donde
// el combate se repite. Exactamente lo que haces tú con una patrulla.
//
// No se marca tarea a propósito: al llegar, tickAirPatrol le pone su reloj de
// autonomía por estar parado fuera de base, pelea en la batalla que le caiga
// encima mientras le dure el depósito y se vuelve solo a repostar. Las mismas
// reglas que las tuyas, incluido el antiaéreo enemigo cobrándole el sobrevuelo.
export function aiAirSupport(state, iso, vis) {
  const enGuerra = !!state.countries[iso]?.wars.length;

  // Un solo repaso a la lista de unidades: de ahí salen el reparto de fuerzas por
  // provincia, los aparatos listos para salir y los que ya tienen cobertura
  // asignada. Con 450 fichas, recorrerla otra vez por cada frente se notaba.
  const prov = new Map(); // pid → { propias, apoyo, enemigo, aire }
  const dato = (pid) => {
    let d = prov.get(pid);
    if (!d) prov.set(pid, (d = { propias: 0, apoyo: 0, enemigo: 0, aire: false }));
    return d;
  };
  const listos = [];
  const conOrden = [];
  for (const u of state.units) {
    if (u.dead || u.embarked) continue;
    const aereo = !!AIR_LOADOUTS[u.type];
    if (u.owner === iso) {
      if (!aereo) {
        if (!u.edgeLeft) dato(u.pos).propias++;
        continue;
      }
      // Cuenta como cobertura donde ESTÁ o a donde VUELA, no el sector que tenga
      // asignado: el que ha vuelto a repostar no está cubriendo nada, y mientras
      // reposta el frente se queda solo (medido: contándolo, la cobertura caía a la
      // mitad). Así el bot manda el relevo y la cobertura es continua, que es
      // justo lo que hacen varias patrullas tuyas turnándose. Los que van de
      // camino sí cuentan, o el bot gotearía aparatos en cada chequeo.
      if (esOjoNaval(u.type)) continue; // el radar volador y el antisubmarino son de la flota (aiOjos)
      if (u.standing?.kind === "patrol") conOrden.push(u);
      dato(u.edgeLeft ? u.path.at(-1) || u.edgeLeft.to : u.pos).apoyo++;
      // Listo para salir: parado, sin misión de ninguna clase y sin ser un dron
      // (los drones no pelean en la batalla). El que ya tiene cobertura asignada
      // NO entra aquí aunque esté en pista: está repostando, y de relanzarlo se
      // encarga standing.js cuando toque, con su escala y con los raíles llenos.
      // Mandarlo desde aquí se saltaría las dos cosas, que es lo que el jugador no
      // puede hacer.
      if (!u.edgeLeft && !u.path.length && !u.task && !u.standing && !soloMira(u.type) && !esOjoNaval(u.type)) {
        listos.push(u);
      }
      continue;
    }
    if (u.edgeLeft || !atWar(state, iso, u.owner)) continue;
    const d = dato(u.pos);
    if (aereo) d.aire = true;
    else d.enemigo += u.hp;
  }

  // El frente: provincias con tropa propia parada y enemigo encima o al otro lado
  // de la raya. Las suyas, que defiende, y TAMBIÉN las del enemigo que su tropa
  // está asaltando: es donde más se pelea, porque aiMilitary ataca sin parar
  // (medido: cubriendo solo lo propio, la aviación pasaba la mitad de horas sobre
  // una batalla que cuando iba de infantería con los asaltos). Sin tropa propia no
  // hay apoyo que dar —bombardear por bombardear ya lo hace aiMissiles— y solo en
  // tierra, que a una celda de mar sin portaviones no se puede ordenar volar. Lo
  // que hay al otro lado pasa por su niebla: la adyacencia da bulto, y con bulto
  // basta para saber que enfrente hay masa. Sin guerra no hay frentes, y entonces
  // esto solo sirve para licenciar las coberturas que quedaran vivas.
  const frentes = [];
  if (enGuerra) {
    for (const [pid, d] of prov) {
      const ps = state.provinces[pid];
      if (!d.propias || !ps) continue;
      const ctrl = controller(ps);
      if (ctrl !== iso && !atWar(state, iso, ctrl)) continue;
      let amenaza = d.enemigo; // enemigo encima: batalla en curso
      let aire = d.aire;
      for (const e of S.edges.get(pid) || []) {
        const vecina = state.provinces[e.to];
        if (!vecina || !atWar(state, iso, controller(vecina))) continue;
        if (vis && !vis.union.has(e.to)) continue;
        const dv = prov.get(e.to);
        if (!dv) continue;
        amenaza += dv.enemigo;
        aire = aire || dv.aire;
      }
      if (amenaza > 0 || aire) frentes.push({ pid, amenaza, aire, apoyo: d.apoyo });
    }
    frentes.sort((a, b) => b.amenaza - a.amenaza); // lo más apretado primero
  }

  // Cobertura que ya no cubre nada: se perdió la provincia, dejó de tocar al
  // enemigo o llegó la paz. Se licencia para que el aparato no siga quemando
  // salidas sobre un sector tranquilo; el que esté en el aire termina su turno y
  // se va a casa. El criterio es más laxo que el de abrir un frente A PROPÓSITO:
  // con el de abrirlo (tropa propia parada delante), cada vez que la guarnición
  // salía un rato la cobertura se cancelaba y el avión se volvía a pista —medido:
  // 17 licencias en 6 días y dos tercios del tiempo de la aviación ocioso—.
  if (conOrden.length) {
    const sigueCaliente = (pid) => {
      const ps = state.provinces[pid];
      if (!enGuerra || !ps) return false;
      const ctrl = controller(ps);
      const d = prov.get(pid);
      // Un asalto sigue vivo mientras haya tropa de alguno de los dos dentro
      if (ctrl !== iso) return atWar(state, iso, ctrl) && (d?.propias > 0 || d?.enemigo > 0);
      if (d?.enemigo > 0) return true;
      return (S.edges.get(pid) || []).some((e) => {
        const v = state.provinces[e.to];
        return v && atWar(state, iso, controller(v));
      });
    };
    for (const u of conOrden) if (!sigueCaliente(u.standing.pid)) u.standing = null;
  }
  if (!listos.length || !frentes.length) return;

  // Con qué cuenta cada aparato. Un caza sin aire-suelo no le hace nada a una
  // columna de carros y un bombardero no derriba cazas: cada frente se lleva lo
  // que le sirve, y el que vuela con los raíles vacíos se queda repostando.
  const util = [];
  for (const u of listos) {
    const ammo = ensureAmmo(u);
    const armas = unitArmas(u);
    const as = maxRange(armas, ammo, "as") > 0;
    const aa = maxRange(armas, ammo, "aa") > 0;
    if (as || aa) util.push({ u, as, aa, usado: false });
  }

  for (const f of frentes) {
    let faltan = C.AI_CAS_PER_BATTLE - f.apoyo;
    if (faltan <= 0) continue;
    const dest = S.provinces.get(f.pid);
    const cola = util
      .filter((x) => !x.usado && ((f.amenaza > 0 && x.as) || (f.aire && x.aa)))
      // Primero los más cercanos: menos vuelo de ida es más depósito sobre el
      // frente, y más posibilidades de estar dentro del radio de acción.
      .sort((a, b) => kmEntre(a.u, dest) - kmEntre(b.u, dest));
    for (const x of cola) {
      if (faltan <= 0) break;
      // Orden PERMANENTE, no una salida suelta: el aparato orbita el frente, y
      // cuando agota el depósito vuelve, reposta y sale otra vez al mismo sector
      // sin que la IA tenga que acordarse de él (js/engine/standing.js). Es el
      // mismo ciclo que tu patrulla en bucle.
      if (!orderPatrol(state, x.u, f.pid)) continue; // sin ruta o fuera de radio
      x.usado = true;
      faltan--;
    }
  }
}

function kmEntre(u, dest) {
  const from = S.provinces.get(u.pos);
  if (!from || !dest) return Infinity;
  return distKm([from.cx, from.cy], [dest.cx, dest.cy]);
}

// Reglas de enfrentamiento de una ficha: contra qué abre fuego sola. El jugador
// las pone con los dos interruptores de su panel (aire y tierra); los bots van
// siempre con los dos en automático. Por defecto, aire en automático y tierra a
// mano: un misil aire-aire es defensa propia, pero un Maverick cuesta 2.500 $ y
// quién se lo lleva es una decisión, no un reflejo.
export const ROE_DEFECTO = { aire: true, tierra: false };
// El helicóptero antisubmarino es la excepción: su único trabajo es soltar el
// torpedo en cuanto oye algo, y para eso lo compraste.
const ROE_ASW = { aire: false, tierra: true };
export const roeOf = (u) => u.roe || (AIR_LOADOUTS[u.type]?.asw ? ROE_ASW : ROE_DEFECTO);

// Los que trabajan desde la cubierta sin que haya que despegarlos uno a uno: el
// helicóptero antisubmarino ataca lo que oiga y los cazas, a los aviones enemigos que
// se acerquen. Al ritmo del turno de IA y para todos los países, igual que el resto
// del fuego automático.
export function guardiaDeCubierta(state) {
  for (const u of state.units) {
    if (u.dead || !u.embarked) continue;
    const asw = AIR_LOADOUTS[u.type]?.asw;
    if (asw ? !roeOf(u).tierra : unitDef(u.type)?.category !== "caza" || !roeOf(u).aire) continue;
    const buque = state.units.find((x) => x.id === u.embarked && !x.dead);
    if (!buque || !CARRIER_CAPACITY[buque.type] || cubiertaRota(buque)) continue;
    const casa = u.embarked;
    u.pos = buque.pos; // embarcado viaja con el buque, y el tiro se mide desde ahí
    u.embarked = null;
    autoEngage(state, u, asw ? roeOf(u) : { aire: true, tierra: false });
    if (!u.dead) u.embarked = casa;
  }
}

// Un aparato elige blanco y dispara por su cuenta: UN misil por ciclo. Es el
// corazón del combate aéreo automático, y lo comparten los bots (aiAirCombat) y
// las patrullas del jugador (js/engine/standing.js): las reglas de detección,
// alcance y munición son exactamente las mismas para los dos bandos.
// Devuelve true si ha disparado.
export function autoEngage(state, u, roe = { aire: true, tierra: true }) {
  if (u.dead || u.edgeLeft || u.embarked) return false;
  const L = AIR_LOADOUTS[u.type];
  if (!L) return false;
  const ammo = ensureAmmo(u);

  // 1) Amenaza aérea primero: un caza enemigo cerca es lo más urgente.
  // El alcance se calcula ANTES de escanear: un avión con los raíles vacíos no
  // recorre la lista de unidades (barato ahora, imprescindible a 400 unidades).
  const rAA = roe.aire ? maxRange(unitArmas(u), ammo, "aa") : 0;
  if (rAA > 0) {
    const aire = radarContacts(state, u).filter((c) => c.km <= rAA);
    const disparo = aire.length ? mejorDisparo(state, u, ammo, aire, "aa") : null;
    if (disparo) {
      fireAirWeapon(state, u.id, disparo.weaponId, disparo.targetId);
      return true; // un misil por avión y por ciclo
    }
  }

  // 2) Si no hay aire, castigar superficie
  const rAS = roe.tierra ? maxRange(unitArmas(u), ammo, "as") : 0;
  if (rAS > 0) {
    const suelo = groundContacts(state, u).filter((c) => c.km <= rAS);
    const disparo = suelo.length ? mejorDisparo(state, u, ammo, suelo, "as") : null;
    if (disparo) {
      fireAirWeapon(state, u.id, disparo.weaponId, disparo.targetId);
      // Contra barcos se suelta la andanada entera: de uno en uno los paran todos
      if (AIR_WEAPONS[disparo.weaponId].antibuque) {
        while (!u.dead && ammo[disparo.weaponId] > 0) {
          if (!fireAirWeapon(state, u.id, disparo.weaponId, disparo.targetId, { callado: true, sinRespuesta: true }).ok) break;
        }
      }
      return true;
    }
  }
  return false;
}

function maxRange(armas, ammo, tipo) {
  let max = 0;
  for (const id of Object.keys(armas)) {
    const w = AIR_WEAPONS[id];
    if (!w || w.tipo !== tipo || (ammo[id] || 0) <= 0) continue;
    if (effRange(w) > max) max = effRange(w);
  }
  return max;
}

// Mejor combinación arma/blanco: se maximiza Pk × daño, así el bot no malgasta
// un AMRAAM en un dron ni tira un Maverick contra infantería atrincherada.
function mejorDisparo(state, u, ammo, contactos, tipo) {
  let best = null;
  let bestScore = 0;
  for (const c of contactos) {
    for (const id of Object.keys(unitArmas(u))) {
      const w = AIR_WEAPONS[id];
      if (!w || w.tipo !== tipo || (ammo[id] || 0) <= 0) continue;
      if (c.km > effRange(w)) continue;
      if (weaponCanTarget(w, c.unit)) continue;
      const score = pkFor(w, u, c.unit, c.km) * w.danio;
      if (score > bestScore) {
        bestScore = score;
        best = { weaponId: id, targetId: c.unit.id };
      }
    }
  }
  return best;
}

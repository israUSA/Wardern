// Misiles de los barcos (docs/MISSILES.md §8): qué lleva cada uno en sus celdas,
// cuántos le quedan y dónde los repone.
//
//   u.celdas  = { tomahawk: 22, … }  reparto ELEGIDO; sin él, el estándar del buque
//   u.misiles = { sam: 50, … }       lo que hay cargado ahora mismo
//   u.mslT    = minutos acumulados hacia el siguiente misil
//
// Funciona como la carga de los aviones (setCarga / tickRearm): elegir es gratis y
// al momento; llenar las celdas cuesta dinero y horas, misil a misil. Un guardado
// anterior no trae ninguno de los tres campos y sale con la dotación completa.
import { antiaereoDe } from "../data/disparos-data.js";
import { apuntaTiro } from "./tiros.js";
import { S, unitDef, controller, atWar, isNaval, aBordo, soloMira } from "./state.js";
import { MISSILES, SHIP_MISSILES, CELDAS_PRESETS, RECARGA_H, SAM_CANALES, SAM_POR_MISIL, SAM_PK_MISIL } from "../data/missiles-data.js";
import { VENTANA_MIN } from "../data/batalla-naval-data.js";
import { canAfford, pay } from "./economy.js";
import { anilloAbierto } from "./formations.js";

export function misilesDef(type) {
  return SHIP_MISSILES[type] || null;
}

export function esSuministro(type) {
  return unitDef(type)?.category === "suministro";
}

// Reparte C celdas según una mezcla de proporciones, sin que sobre ni falte una.
function proporcional(mezcla, C) {
  const out = {};
  let suma = 0;
  let mayor = null;
  for (const [id, q] of Object.entries(mezcla)) {
    suma += out[id] = Math.round(q * C);
    if (!mayor || q > mezcla[mayor]) mayor = id;
  }
  out[mayor] += C - suma;
  return out;
}

// Mezclas hechas que admite ese buque. La primera es la que trae de astillero.
export function presetsCeldas(type) {
  const D = misilesDef(type);
  if (!D?.celdas) return []; // sin celdas que repartir no hay nada que elegir
  return (CELDAS_PRESETS[unitDef(type)?.doctrine] || CELDAS_PRESETS.occidental)
    .map((p) => ({ key: p.key, nombre: p.nombre, ayuda: p.ayuda, celdas: proporcional(p.mezcla, D.celdas) }));
}

// Reparto que tiene ELEGIDO ese barco (solo las celdas, sin los lanzadores fijos)
export function celdasDe(u) {
  return u.celdas || presetsCeldas(u.type)[0]?.celdas || {};
}

// Qué mezcla hecha es la suya, o null si es a su gusto
export function presetDe(type, celdas) {
  const D = misilesDef(type);
  return presetsCeldas(type).find((p) => D.opciones.every((id) => (p.celdas[id] || 0) === (celdas[id] || 0)))?.key || null;
}

// Mover UNA barra: ese misil pasa a `n` y los demás se reparten el resto como estaban.
export function ajustarCeldas(type, celdas, id, n) {
  const D = misilesDef(type);
  n = Math.max(0, Math.min(D.celdas, Math.round(n)));
  const otros = D.opciones.filter((x) => x !== id);
  const suma = otros.reduce((s, x) => s + (celdas[x] || 0), 0);
  const mezcla = Object.fromEntries(otros.map((x) => [x, suma ? (celdas[x] || 0) / suma : 1 / otros.length]));
  return { ...proporcional(mezcla, D.celdas - n), [id]: n };
}

// Dotación completa: celdas elegidas más lo que va en lanzadores propios
export function dotacion(u) {
  return { ...celdasDe(u), ...misilesDef(u.type)?.fijos };
}

export function misilesDe(u) {
  if (!misilesDef(u.type)) return {};
  if (!u.misiles) u.misiles = { ...dotacion(u) };
  return u.misiles;
}

// Cuántos le quedan de un arma; Infinity si esa plataforma no cuenta misiles.
export function quedan(u, id) {
  return misilesDef(u.type) ? misilesDe(u)[id] || 0 : Infinity;
}

// Nombre del misil en ESE barco: "sam" es un SM-2 en un Burke y un Kinzhal en un Udaloy
export function nombreMisil(type, id) {
  if (id === "sam") return misilesDef(type)?.sam || MISSILES.sam.nombre;
  const w = MISSILES[id];
  return misilesDef(type)?.nombres?.[id] || w?.nombrePorDoctrina?.[unitDef(type)?.doctrine] || w?.nombre || id;
}

// --- Dónde se recarga -------------------------------------------------------

export function enPuerto(state, u) {
  return (S.edges.get(u.pos) || []).some((e) => {
    const ps = state.provinces[e.to];
    return ps && (ps.buildings?.puerto || 0) > 0 && controller(ps) === u.owner;
  });
}

// { modo, horas } si puede meter misiles donde está, o { motivo } si no.
// `suministros`: los buques de suministros vivos; quien recorre la flota entera
// los busca una vez y los pasa.
export function sitioRecarga(state, u, suministros = buquesSuministro(state)) {
  const conel = suministros.filter((x) => x.owner === u.owner && x.pos === u.pos);
  if (u.edgeLeft) {
    // En marcha solo si van juntos, en la misma formación
    return u.formation && conel.some((x) => x.formation === u.formation && x.edgeLeft)
      ? { modo: "navegando", horas: RECARGA_H.navegando }
      : { motivo: "navegando no se recarga, salvo en formación con un buque de suministros" };
  }
  const puerto = enPuerto(state, u);
  const apoyo = conel.some((x) => !x.edgeLeft);
  if (!puerto && !apoyo) return { motivo: "en el mar hace falta un buque de suministros al lado" };
  if (enCombate(state, u)) return { motivo: "en pleno combate no se cargan misiles" };
  return puerto ? { modo: "puerto", horas: RECARGA_H.puerto } : { modo: "parado", horas: RECARGA_H.parado };
}

function enCombate(state, u) {
  return state.units.some((x) => x.pos === u.pos && x.owner !== u.owner && !x.dead && !x.embarked && !x.edgeLeft
    && !soloMira(x.type) && atWar(state, u.owner, x.owner));
}

export function buquesSuministro(state) {
  return state.units.filter((x) => !x.dead && esSuministro(x.type));
}

// Minutos por misil: las horas de RECARGA_H son para llenar el barco ENTERO.
function minutosPorMisil(u, horas) {
  const total = Object.values(dotacion(u)).reduce((a, b) => a + b, 0);
  return (horas * 60) / Math.max(1, total);
}

// Lo que costaría (dinero, combustible y horas) llegar a ese reparto desde lo que
// hay cargado. Lo usan el panel para enseñarlo antes de decidir y el propio estado.
export function costeRecarga(state, u, celdas = celdasDe(u)) {
  const hay = misilesDe(u);
  const objetivo = { ...celdas, ...misilesDef(u.type)?.fijos };
  const out = { n: 0, money: 0, fuel: 0, horas: null, motivo: null, modo: null };
  for (const [id, n] of Object.entries(objetivo)) {
    const falta = Math.max(0, n - (hay[id] || 0));
    out.n += falta;
    out.money += falta * (MISSILES[id].costeUd.money || 0);
    out.fuel += falta * (MISSILES[id].costeUd.fuel || 0);
  }
  const sitio = sitioRecarga(state, u);
  out.motivo = sitio.motivo || null;
  out.modo = sitio.modo || null;
  if (sitio.horas) out.horas = (out.n * minutosPorMisil(u, sitio.horas)) / 60;
  return out;
}

// Cambia el reparto. Los misiles que ya no caben se desembarcan sin devolución;
// los nuevos los va metiendo tickMisiles. Devuelve { ok, msg }.
export function setCeldas(state, u, celdas) {
  const D = misilesDef(u?.type);
  if (!D) return { ok: false, msg: "Ese barco no lleva celdas de misiles" };
  const limpio = {};
  let suma = 0;
  for (const id of D.opciones) {
    const n = Math.floor(Number(celdas?.[id]) || 0);
    if (n < 0) return { ok: false, msg: "Reparto no válido" };
    suma += limpio[id] = n;
  }
  if (suma > D.celdas) return { ok: false, msg: `Solo tiene ${D.celdas} celdas` };
  const sitio = sitioRecarga(state, u);
  if (sitio.motivo) return { ok: false, msg: `No se puede cambiar: ${sitio.motivo}` };
  const hay = misilesDe(u);
  u.celdas = limpio;
  for (const id of D.opciones) if ((hay[id] || 0) > limpio[id]) hay[id] = limpio[id];
  u.mslT = 0;
  const c = costeRecarga(state, u);
  return { ok: true, msg: c.n ? `Cargando ${c.n} misiles: ~${Math.max(1, Math.ceil(c.horas))} h` : "Misiles cambiados" };
}

export function tickMisiles(state, dt) {
  let apoyo = null; // se busca solo si algún barco lo necesita
  for (const u of state.units) {
    const D = misilesDef(u.type);
    if (u.dead || !D || !u.misiles) continue; // sin `misiles` nunca ha gastado: está lleno
    const objetivo = dotacion(u);
    let falta = null;
    // Primero la defensa: un barco a medio cargar que no se protege no vuelve
    for (const id of ["sam", ...D.opciones, ...Object.keys(D.fijos || {})]) {
      if ((u.misiles[id] || 0) < (objetivo[id] || 0)) { falta = id; break; }
    }
    if (!falta) { u.mslT = 0; continue; }
    const sitio = sitioRecarga(state, u, (apoyo ||= buquesSuministro(state)));
    if (sitio.motivo) { u.mslT = 0; continue; }
    const min = minutosPorMisil(u, sitio.horas);
    u.mslT = (u.mslT || 0) + dt;
    // Un paso largo mete varios: a 6 h por 98 misiles, cada uno son menos de 4 min
    while (falta && u.mslT >= min) {
      if (!pay(state, u.owner, MISSILES[falta].costeUd)) { u.mslT = min; break; }
      u.misiles[falta] = (u.misiles[falta] || 0) + 1;
      u.mslT -= min;
      if (u.misiles[falta] >= objetivo[falta]) {
        falta = Object.keys(objetivo).find((id) => (u.misiles[id] || 0) < objetivo[id]) || null;
      }
    }
  }
}

// --- Uso en combate -----------------------------------------------------------

// ¿Le sirve ese misil contra esta unidad? El antibuque va al casco que asoma y el
// antisubmarino al que va por debajo; ninguno de los dos alcanza a un avión.
export function blancoNaval(w, x) {
  if (!isNaval(x.type) && !aBordo(x)) return false;
  return (unitDef(x.type)?.category === "submarino") === (w.contra === "submarino");
}

// Tiros que le quedan a ese barco en la ventana actual, que empieza con el primer misil.
function ventana(state, x) {
  const v = ventanaAhora(state, x);
  if (v !== x.escudo) x.escudo = v;
  return v;
}

// La misma cuenta sin abrir la ventana, para quien solo quiere mirar.
function ventanaAhora(state, x) {
  const t = state.time || 0;
  if (x.escudo && t >= x.escudo.t && t - x.escudo.t < VENTANA_MIN) return x.escudo;
  return { t, max: SAM_CANALES - (anilloAbierto(state, x) ? 1 : 0), n: 0 };
}

// El escudo antiaéreo de los barcos que están en esa celda frente a una salva de
// `n` misiles antibuque. Cada barco dispara como mucho a SAM_CANALES misiles por
// ventana, sumando todo lo que le llegue —por eso una salva junta satura y las tandas
// sueltas no—, y cada disparo gasta un misil acierte o no. Devuelve cuántos derriba,
// y en `quien`, si se pasa, deja el id del barco que hizo cada disparo.
export function escudoNaval(state, pid, atacante, w, n, quien = null) {
  let vivos = n;
  let tiros = n * SAM_POR_MISIL;
  for (const x of state.units) {
    if (vivos <= 0 || tiros <= 0) break;
    if (x.dead || x.embarked || x.pos !== pid || !misilesDef(x.type) || !atWar(state, atacante, x.owner)) continue;
    const hay = misilesDe(x);
    if (!(hay.sam > 0)) continue;
    for (const v = ventana(state, x); v.n < v.max && vivos > 0 && tiros > 0 && hay.sam > 0; v.n++, tiros--) {
      hay.sam--;
      quien?.push(x.id);
      const da = Math.random() < SAM_PK_MISIL * (1 - (w.evasion || 0));
      if (da) vivos--;
      apuntaTiro(state, antiaereoDe(x.type), x, null, da);
    }
  }
  return n - vivos;
}

// Disparos que le quedan ahora mismo a ese escudo, sin gastar ninguno.
export function escudoListo(state, pid, atacante) {
  let n = 0;
  for (const x of state.units) {
    if (x.dead || x.embarked || x.pos !== pid || !misilesDef(x.type) || !atWar(state, atacante, x.owner)) continue;
    const v = ventanaAhora(state, x);
    n += Math.max(0, Math.min(v.max - v.n, misilesDe(x).sam || 0));
  }
  return n;
}

// Cómo va de misiles, de 0 a 1: el arma que peor va. Un barco lleno de antibuque y
// sin Tomahawk no pinta nada frente a una costa, y sin antiaéreos en ningún sitio.
export function fraccionMisiles(u) {
  const obj = dotacion(u);
  const hay = misilesDe(u);
  return Object.keys(obj).reduce((min, id) => (obj[id] ? Math.min(min, (hay[id] || 0) / obj[id]) : min), 1);
}

export function puedePagarMisil(state, iso) {
  return canAfford(state, iso, MISSILES.tomahawk.costeUd);
}

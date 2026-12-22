// De la partida a la sala de batalla y de vuelta (docs/NAVAL.md §Sala de batalla).
// Aquí se decide qué flotas pueden pelear, se monta cada una con sus barcos de verdad y,
// al acabar, se escribe lo que le ha pasado a cada uno. Las reglas están en sala-naval.js.
// Las batallas entre bots, y las que el jugador deja a sus oficiales, siguen en el mapa.
import { S, unitDef, isNaval, atWar, distKm, log, maxHp, hpFrac, difficulty, anotarBaja } from "./state.js";
import * as C from "../data/constants.js";
import { SALA_KM, SALA_DESCANSO_H, SALA_AVISO_H, SALA_ESCOLTAS, SALA_SUBS, SALA_DESGASTE, BARCO_EN_SALA, SIN_ANTIBUQUE, NOMBRES } from "../data/sala-naval-data.js";
import { MISSILES } from "../data/missiles-data.js";
import { AIR_WEAPONS } from "../data/air-combat-data.js";
import { grupoNaval } from "./naval-battle.js";
import { esSuministro, misilesDef, misilesDe, dotacion, quedan } from "./ship-missiles.js";
import { aircraftAboard, ensureAmmo, misionesDe, isCarrier } from "./air-combat.js";
import { strikeWeaponsFor } from "./missiles.js";
import { seVe } from "./sensors.js";
import { orderMove } from "./movement.js";
import { pay } from "./economy.js";
import { pruneFormations } from "./formations.js";
import { R } from "./sala-naval.js";

const cat = (u) => unitDef(u.type)?.category;
const pelea = (u) => isCarrier(u.type) || !!BARCO_EN_SALA[cat(u)]; // barco de guerra de superficie
const km = (a, b) => { const p = S.provinces.get(a), q = S.provinces.get(b); return p && q ? distKm([p.cx, p.cy], [q.cx, q.cy]) : Infinity; };
const vivo = (state, id) => state.units.find((x) => x.id === id && !x.dead);

// El nombre propio de un barco. Se queda con él: el que hundes es el mismo que te hundió a ti.
export function nombreBarco(state, u) {
  if (u.barco) return u.barco;
  const usados = new Set(state.units.filter((x) => x.owner === u.owner && x.barco).map((x) => x.barco)), lista = NOMBRES[u.type] || [];
  const base = unitDef(u.type)?.name?.replace(/ \(.*/, "") || u.type;
  let n = lista.find((x) => !usados.has(x));
  for (let k = 2; !n; k++) if (!usados.has(`${base} ${k}`)) n = `${base} ${k}`;
  return (u.barco = n);
}

// La flota de ese barco, con los submarinos y el de suministros que tenga al lado
function flotaDe(state, u) {
  const g = new Set(grupoNaval(state, u).filter((x) => x.pos === u.pos));
  for (const x of state.units) if (!x.dead && !x.embarked && x.owner === u.owner && x.pos === u.pos && (cat(x) === "submarino" || esSuministro(x.type))) g.add(x);
  return [...g].filter((x) => pelea(x) || cat(x) === "submarino" || esSuministro(x.type));
}
const descansa = (state, G) => G.some((x) => x.sala !== undefined && state.time - x.sala < SALA_DESCANSO_H * 60);

// La flota enemiga con la que puede pelear la de `u`, o null: la más cercana que veas
export function encuentroDe(state, u) {
  if (!u || u.dead || u.embarked || !isNaval(u.type)) return null;
  const mia = flotaDe(state, u); if (!mia.some(pelea) || descansa(state, mia)) return null;
  const cerca = state.units.filter((x) => !x.dead && !x.embarked && pelea(x) && x.owner !== u.owner && atWar(state, u.owner, x.owner) && km(u.pos, x.pos) <= SALA_KM && seVe(state, u.owner, x))
    .sort((a, b) => km(u.pos, a.pos) - km(u.pos, b.pos));
  for (const x of cerca) { const suya = flotaDe(state, x); if (!descansa(state, suya)) return { mia: mia.map((a) => a.id), suya: suya.map((a) => a.id), rival: x.owner, a: u.pos, b: x.pos }; }
  return null;
}
// Una batalla de la que aún no se le ha preguntado al jugador
export function encuentroNuevo(state) {
  const vistas = new Set();
  for (const u of state.units) {
    if (u.dead || u.embarked || u.owner !== state.player || !pelea(u) || vistas.has(u.formation || u.pos)) continue;
    vistas.add(u.formation || u.pos);
    if (u.salaAviso !== undefined && state.time - u.salaAviso < SALA_AVISO_H * 60) continue;
    const e = encuentroDe(state, u); if (e) return e;
  }
  return null;
}
export function avisado(state, e) { for (const id of e.mia) { const u = vivo(state, id); if (u) u.salaAviso = state.time; } }

const antibuque = (u) => strikeWeaponsFor(u.type).map((s) => s.weapon).filter((w) => w.contra === "superficie" && w.objetivos === "celda-mar");
// El misil contra barcos que cuelga ese avión, aunque ahora lleve otra cosa
export function antibuqueDeAvion(type) { for (const m of misionesDe(type)) for (const id of Object.keys(m.armas)) if (AIR_WEAPONS[id]?.antibuque) return id; return null; }

function enSala(state, u) {
  const D = BARCO_EN_SALA[cat(u)], q = R.destructor / 224, f = hpFrac(u), tiene = dotacion(u).sam, max = tiene ? Math.max(3, Math.min(12, Math.round(R.aa * Math.sqrt(tiene / 54)))) : D.aa, w = antibuque(u);
  return { id: u.id, tipo: u.type, misil: (w.find((x) => quedan(u, x.id) > 0) || w[0])?.id, nombre: nombreBarco(state, u), hp: maxHp(u.type) * q * f, max: maxHp(u.type) * q, aaMax: max, aa: tiene ? Math.round(max * Math.min(1, quedan(u, "sam") / tiene)) : max,
    peso: D.peso * (w.some((x) => quedan(u, x.id) > 0) ? 1 : SIN_ANTIBUQUE), def: D.def, oido: D.oido, z: D.z };
}
function monta(state, ids) {
  const G = ids.map((id) => vivo(state, id)).filter(Boolean), barcos = G.filter(pelea).sort((a, b) => isCarrier(b.type) - isCarrier(a.type) || maxHp(b.type) - maxHp(a.type) || hpFrac(b) - hpFrac(a));
  const jefe = barcos[0], porta = isCarrier(jefe.type), aBordo = porta ? aircraftAboard(state, jefe) : [], cazas = aBordo.filter((a) => cat(a) === "caza"), atacan = cazas.filter((a) => antibuqueDeAvion(a.type));
  const cv = porta ? { hp: 450 * jefe.hp / 459, max: 450 * maxHp(jefe.type) / 459, cubierta: true, peso: 0, z: 205, id: jefe.id, tipo: jefe.type, nombre: nombreBarco(state, jefe) }
    : (() => { const b = enSala(state, jefe), k = R.solo / R.destructor; return { ...b, hp: b.hp * k, max: b.max * k, cubierta: false }; })(); // un destructor al mando aguanta más que uno de escolta
  const subs = G.filter((x) => cat(x) === "submarino").slice(0, SALA_SUBS), sum = G.find((x) => esSuministro(x.type)), ojos = aBordo.find((a) => cat(a) === "awacs") || aBordo.find((a) => cat(a) !== "caza") || cazas[0];
  const lanza = barcos.map((b) => antibuque(b)[0]?.id).find(Boolean) || ({ oriental: "kalibrAb", europea: "exocet" }[unitDef(jefe.type)?.doctrine] || "harpoon");
  return { cv, naves: barcos.slice(1, 1 + SALA_ESCOLTAS).map((b) => enSala(state, b)), subs: subs.map((x) => ({ id: x.id, tipo: x.type, nombre: nombreBarco(state, x) })),
    sum: sum ? { id: sum.id, tipo: sum.type, nombre: nombreBarco(state, sum), hp: R.sumi * hpFrac(sum), max: R.sumi } : null,
    ataque: atacan.length ? Math.min(6, 2 + atacan.length) : 0, guardia: Math.min(5, cazas.length ? 1 + cazas.length : 0), ojo: !ojos ? 0 : cat(ojos) === "awacs" ? 115 : cat(ojos) === "caza" ? 75 : 90,
    caza: (atacan[0] || cazas[0])?.type, cazaNombre: unitDef((atacan[0] || cazas[0])?.type)?.name, espia: ojos?.type, espiaNombre: ojos && unitDef(ojos.type)?.name, misil: lanza, misilAire: atacan[0] && antibuqueDeAvion(atacan[0].type),
    escuadrones: cazas.map((a) => a.id), fuera: Math.max(0, barcos.length - 1 - SALA_ESCOLTAS), pais: jefe.owner };
}
export function preparaSala(state, e) {
  const punto = (pid) => { const p = S.provinces.get(pid); return [p.cx, p.cy]; };
  return { e, a: punto(e.a), b: punto(e.b), flotas: [monta(state, e.mia), monta(state, e.suya)], experto: difficulty(state) === C.DIFFICULTIES.dificil };
}

// ---- La vuelta: lo que ha pasado en la sala le pasa a los barcos de la partida ----
export function aplicaSala(state, sala, st) {
  const { e, flotas } = sala, bajas = [0, 0];
  const hunde = (u, i, como = "HUNDIDO") => {
    if (!u || u.dead) return; u.dead = true; u.hp = 0;
    bajas[i] += 1 + state.units.filter((a) => a.embarked === u.id && !a.dead).length;
    anotarBaja(state, u, { por: flotas[1 - i].pais, arma: "Batalla naval" }); // sus aviones se van con él
    if (como) log(state, `${u.barco || unitDef(u.type)?.name} de ${S.countries[u.owner].name} ${como}`, "war");
  };
  for (const i of [0, 1]) {
    const L = st.L[i], F = flotas[i], h = L.hechos;
    const queda = (id, hp, antes) => { // la parte de vida que conserva
      const u = vivo(state, id); if (!u) return null; const q = Math.max(0, Math.min(1, hp / (antes || 1)));
      if (q <= 0) { hunde(u, i); return null; }
      u.hp = Math.max(1, u.hp * q); u.morale = Math.max(.2, u.morale - (1 - q) * .5); u.sala = state.time; return u;
    };
    let porUno = 0; // antiaéreos de verdad que vale cada uno de la sala
    const defensa = (id, aa, antes, max) => {
      const u = vivo(state, id), tiene = u && dotacion(u).sam; if (!tiene) return; const hay = misilesDe(u);
      porUno = tiene / max; hay.sam = Math.min(tiene, Math.max(0, Math.round(hay.sam + (aa - antes) * porUno)));
    };
    if (queda(F.cv.id, L.cv.hp, F.cv.hp) && F.cv.aaMax) defensa(F.cv.id, L.cv.aa, F.cv.aa, F.cv.aaMax);
    for (const [k, b] of F.naves.entries()) {
      const n = L.naves[k], p = [L.cebo, L.ala].find((x) => x && x.k === k), aparte = n.fuera; // salió de señuelo o con el segundo grupo
      const hp = aparte ? (p ? p.hp * R.destructor / R.solo : 0) : n.hp;
      if (queda(b.id, hp, b.hp)) defensa(b.id, p ? p.aa : n.aa, b.aa, b.aaMax);
    }
    for (const [k, b] of F.subs.entries()) { const u = vivo(state, b.id); if (!u) continue; if (L.subs[k]?.vivo) u.sala = state.time; else hunde(u, i); }
    if (F.sum) queda(F.sum.id, L.sum?.hp || 0, F.sum.hp);
    for (let k = Math.round(h.repuestos * porUno); k > 0; k--) if (!pay(state, F.pais, MISSILES.sam.costeUd)) break; // lo que repuso el de suministros se paga
    // Los misiles lanzados salen de los lanzadores de verdad, hasta donde haya
    let n = h.lanzados; const tiran = [F.cv, ...F.naves].map((b) => vivo(state, b.id)).filter((u) => u && misilesDef(u.type));
    for (const u of tiran) for (const w of antibuque(u)) { u.mslCd = { ...(u.mslCd || {}), [w.id]: Math.max(u.mslCd?.[w.id] || 0, w.cooldownH * 60) }; }
    for (let sigue = true; n > 0 && sigue;) { sigue = false; for (const u of tiran) for (const w of antibuque(u)) if (n > 0 && quedan(u, w.id) > 0) { misilesDe(u)[w.id]--; n--; sigue = true; } }
    // Los aviones: gastan sus misiles (los que no llevaban puestos se pagan) y vuelven tocados
    if (h.salidas) {
      const V = F.escuadrones.map((id) => vivo(state, id)).filter((a) => a && antibuqueDeAvion(a.type)); let m = h.porAire;
      for (const a of V) { const w = antibuqueDeAvion(a.type), hay = ensureAmmo(a), usa = Math.min(m, hay[w] || 0); if (usa) { hay[w] -= usa; m -= usa; } a.hp = Math.max(1, a.hp - maxHp(a.type) * SALA_DESGASTE * (h.salidas + h.frenados)); }
      if (V[0]) for (; m > 0; m--) if (!pay(state, V[0].owner, AIR_WEAPONS[antibuqueDeAvion(V[0].type)].coste)) break;
    }
  }
  const g = st.fin.gana, yo = S.countries[flotas[0].pais].name, el = S.countries[flotas[1].pais].name;
  log(state, `Batalla naval contra ${el}: ${g === 0 ? "victoria" : g === 1 ? "derrota" : "sin vencedor"}. ${yo} pierde ${bajas[0]} y ${el}, ${bajas[1]}`, "war");
  state.units = state.units.filter((u) => !u.dead); pruneFormations(state);
  separa(state, g === 1 ? e.mia : e.suya, g === 1 ? e.b : e.a);
  return bajas;
}
// El que pierde se aleja una celda (y si no hay vencedor, el enemigo): si no, seguirían a cañonazos en el mapa
function separa(state, ids, de) {
  const G = ids.map((id) => vivo(state, id)).filter(Boolean); if (!G.length) return;
  const va = (S.edges.get(G[0].pos) || []).map((x) => x.to).filter((id) => S.provinces.get(id)?.isSea).sort((a, b) => km(b, de) - km(a, de))[0];
  if (va) for (const u of G) if (!u.edgeLeft) orderMove(state, u, va);
}

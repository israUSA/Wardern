// La sala de batalla de punta a punta, sin pantalla: dos flotas se encuentran, pelean en la
// sala y el resultado vuelve a sus barcos. Uso: node tools/test-sala.mjs [batallas por caso] [parte del nombre del caso]
import assert from "node:assert/strict";
import { MAP } from "../js/data/map-data.js";
import { COUNTRIES } from "../js/data/countries-data.js";
import { S, initStatic, newGame, spawnUnit, declareWar, distKm, maxHp } from "../js/engine/state.js";
import { nueva, paso, ponMapa, PLANES, cabe, tierra } from "../js/engine/sala-naval.js";
import { encuentroDe, encuentroNuevo, preparaSala, aplicaSala, avisado } from "../js/engine/encuentro.js";
import { misilesDe } from "../js/engine/ship-missiles.js";

const N = +process.argv[2] || 24, SOLO = process.argv[3] || "";
initStatic(MAP, COUNTRIES);
const mares = S.provinceList.filter((p) => p.isSea && p.cx > -90 && p.cx < -60 && p.cy > 12 && p.cy < 35);
const km = (a, b) => distKm([a.cx, a.cy], [b.cx, b.cy]);
function partida(mia, suya, lejos = 300) {
  const st = newGame("USA"), otro = "BRA"; st.units = []; declareWar(st, "USA", otro);
  for (;;) {
    const a = mares[Math.floor(Math.random() * mares.length)], b = mares.filter((p) => km(a, p) < lejos && km(a, p) > lejos * .5)[0]; if (!b) continue;
    const pon = (iso, T, p, fid) => T.map((t) => { const c = t.endsWith("+"); const u = spawnUnit(st, iso, c ? t.slice(0, -1) : t, p.id); u.formation = fid; if (c) { u.embarked = "cubierta"; u.formation = null; } return u; });
    const A = pon("USA", mia, a, "f1"), B = pon(otro, suya, b, "f2");
    for (const G of [A, B]) { const cv = G.find((u) => u.type.includes("portaviones")); for (const u of G) if (u.embarked) u.embarked = cv.id; }
    return { st, A, B };
  }
}
const CVN = "occ-2-portaviones", DDG = "occ-2-destructor", FFG = "occ-3-fragata", LCS = "occ-2-corbeta", SSN = "occ-2-submarino", SUM = "occ-2-suministro";
const KUZ = "ori-2-portaviones", UDA = "ori-2-destructor", GOR = "ori-2-fragata", STE = "ori-3-corbeta", AKU = "ori-2-submarino", BER = "ori-2-suministro";
const CASOS = {
  "grupos parejos": [[CVN, DDG, DDG, DDG, SSN, SUM, "occ-2-caza+", "occ-2-caza+", "occ-2-caza+", "occ-2-awacs+"], [KUZ, UDA, UDA, UDA, AKU, BER, "ori-2-caza+", "ori-2-caza+", "ori-2-caza+", "ori-2-awacs+"]],
  "seis escoltas contra dos": [[CVN, DDG, DDG, DDG, DDG, FFG, FFG, SSN, SUM], [KUZ, UDA, GOR, AKU, BER]],
  "sin portaviones": [[DDG, FFG, LCS], [UDA, GOR, STE]],
  "destructor contra grupo": [[DDG], [KUZ, UDA, UDA, UDA, AKU, BER]],
  "duelo de corbetas": [[LCS], [STE]],
  "portaviones solo": [[CVN, "occ-2-caza+"], [UDA, UDA, GOR]],
  "más barcos de los que caben": [[CVN, ...Array(10).fill(DDG), SSN, SSN, SSN], [KUZ, ...Array(9).fill(UDA)]],
};
for (const [nombre, [mia, suya]] of Object.entries(CASOS).filter(([n]) => n.includes(SOLO))) {
  let gana = 0, dur = 0; const h = [0, 0], bajas = [0, 0];
  for (let k = 0; k < N; k++) {
    const { st, A, B } = partida(mia, suya); B.forEach((u) => { u.visto = 1; });
    let e = encuentroDe(st, A[0]);
    if (!e) e = { mia: A.filter((u) => !u.embarked).map((u) => u.id), suya: B.filter((u) => !u.embarked).map((u) => u.id), rival: "BRA", a: A[0].pos, b: B[0].pos }; else h[0]++;
    const sala = preparaSala(st, e); ponMapa(sala.a, sala.b);
    if (!k && SOLO) for (const F of sala.flotas) console.log(JSON.stringify({ cv: F.cv.hp.toFixed(0), naves: F.naves.map((n) => [n.tipo, Math.round(n.hp), n.aa, n.peso]), ataque: F.ataque, guardia: F.guardia, ojo: F.ojo }));
    const planes = sala.flotas.map((F) => { const P = Object.values(PLANES).filter((p) => cabe(p, F)); assert(P.length, "sin planes"); return P[Math.floor(Math.random() * P.length)]; });
    const b = nueva(planes, [true, true], sala.flotas); let n = 0;
    while (!b.fin) { paso(b, .1); assert(++n < 5000, "no acaba"); for (const L of b.L) assert(Number.isFinite(L.x + L.cv.hp), "NaN"); }
    for (const L of b.L) assert(!tierra(L.x, L.y, 0), "barco en tierra");
    const antes = new Map(st.units.map((u) => [u.id, u.hp])), dinero = st.countries.USA.money, vivos = st.units.length, r = aplicaSala(st, sala, b);
    for (const u of st.units) { assert(u.hp > 0 && u.hp <= antes.get(u.id) + 1e-6, "vida mal"); if (u.embarked) assert(st.units.some((x) => x.id === u.embarked), "avión sin portaviones"); for (const v of Object.values(misilesDe(u) || {})) assert(v >= 0, "misiles negativos"); }
    assert.equal(vivos - st.units.length, r[0] + r[1]); assert(!encuentroDe(st, st.units.find((u) => u.owner === "USA") || {}), "vuelve a pelear sin descanso");
    for (const i of [0, 1]) if (b.L[i].cv.hp <= 0) assert(!st.units.some((u) => u.id === sala.flotas[i].cv.id), "hundido que sigue vivo");
    JSON.stringify(st); gana += b.fin.gana === 0 ? 1 : b.fin.gana === 1 ? 0 : .5; dur += b.t; bajas[0] += r[0]; bajas[1] += r[1];
  }
  console.log(`${nombre.padEnd(30)} gana ${String(Math.round(gana / N * 100)).padStart(3)} %  ${Math.round(dur / N)} s  bajas ${(bajas[0] / N).toFixed(1)} / ${(bajas[1] / N).toFixed(1)}  encontradas solas ${h[0]}/${N}`);
}
// El aviso sale una vez, y no vuelve hasta el día siguiente
{ const { st } = partida([CVN, DDG], [KUZ, UDA], 80); const e = encuentroNuevo(st); assert(e, "a 80 km tendrían que verse"); avisado(st, e); assert(!encuentroNuevo(st)); st.time += 25 * 60; assert(encuentroNuevo(st)); }
console.log("sala: bien");

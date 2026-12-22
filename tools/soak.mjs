// Partida larga sin jugador que vigila que el estado no se rompa.
//
//   node tools/soak.mjs [país] [segundos] [semilla] [paso] [escenario] [tier]
//
// No mide equilibrio: cada poco repasa vidas, posiciones, munición, guerras,
// formaciones y guardado, y al final dice qué reglas se han roto y cuántas veces.
// `paso` son minutos por tick: 6 es el ritmo real a 1×, 30 cunde más.
import { MAP } from "../js/data/map-data.js";
import { COUNTRIES } from "../js/data/countries-data.js";
import { S, initStatic, newGame, unitDef, maxHp, isNaval, atWar, spawnUnit, declareWar } from "../js/engine/state.js";
import { tick } from "../js/engine/sim.js";
import { newScenarioGame } from "../js/engine/scenario.js";
import { dotacion } from "../js/engine/ship-missiles.js";
import { unitArmas, airLoadout, isCarrier, carrierLoad, carrierCapacity } from "../js/engine/air-combat.js";
import { MISSILES } from "../js/data/missiles-data.js";
import { AIR_WEAPONS } from "../js/data/air-combat-data.js";

const [pais = "BRA", segundos = "45", semilla = "1", paso = "30", esc = "", tier = "0"] = process.argv.slice(2);
let s = +semilla * 2654435761 >>> 0; // azar repetible: con la misma semilla sale el mismo fallo
Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

initStatic(MAP, COUNTRIES);
const st = esc && esc !== "-" ? newScenarioGame(esc, pais) : newGame(pais);
if (+tier) for (const c of Object.values(st.countries)) { c.researchedTier = +tier; c.resources.money += 3e6; c.resources.supplies += 3e5; c.resources.fuel += 5e5; c.resources.manpower += 5e4; }

const fallos = new Map();
const mal = (regla, detalle) => { const f = fallos.get(regla); if (f) f.n++; else fallos.set(regla, { n: 1, dia: (st.time / 1440).toFixed(1), detalle }); };
const num = Number.isFinite;

function repasa() {
  const ids = new Map();
  for (const u of st.units) {
    if (u.dead) continue; // caída después del último filtro: se va en el siguiente tick
    const q = `${u.owner} ${u.type} #${u.id}`, d = unitDef(u.type);
    if (ids.has(u.id)) mal("id repetido", q); ids.set(u.id, u);
    if (!d) { mal("tipo desconocido", q); continue; }
    if (!num(u.hp) || u.hp <= 0) mal("vida no válida", `${q} hp=${u.hp}`);
    else if (u.hp > maxHp(u.type) + 1e-6) mal("vida por encima del máximo", `${q} ${u.hp}/${maxHp(u.type)}`);
    if (!num(u.morale) || u.morale < 0 || u.morale > 1.0001) mal("moral fuera de 0-1", `${q} ${u.morale}`);
    if (u.exp !== undefined && !num(u.exp)) mal("experiencia no válida", q);
    const p = S.provinces.get(u.pos);
    if (!p) { mal("posición inexistente", `${q} ${u.pos}`); continue; }
    if (st.countries[u.owner]?.eliminated) mal("unidad de un país eliminado", q);
    if (isNaval(u.type) && !p.isSea) mal("barco en tierra", `${q} ${u.pos}`);
    for (const x of u.path || []) if (!S.provinces.get(x)) mal("ruta a la nada", q);
    if (u.edgeLeft && (!num(u.edgeLeft.minutesLeft) || !S.provinces.get(u.edgeLeft.to))) mal("tramo no válido", `${q} ${JSON.stringify(u.edgeLeft)}`);
    for (const [k, n] of Object.entries(u.misiles || {})) if (!num(n) || n < 0 || n > (dotacion(u)[k] ?? 0)) mal("misiles de barco fuera de dotación", `${q} ${k}=${n}/${dotacion(u)[k]}`);
    if (airLoadout(u.type)) { const A = unitArmas(u); for (const [k, n] of Object.entries(u.ammo || {})) if (!num(n) || n < 0 || n > (A[k] ?? 0)) mal("munición de avión fuera de carga", `${q} ${k}=${n}/${A[k]}`); }
  }
  for (const u of st.units) {
    if (u.dead) continue;
    if (u.embarked) { const b = ids.get(u.embarked); if (!b) mal("a bordo de un barco que no existe", `${u.owner} ${u.type}`); else { if (b.owner !== u.owner) mal("a bordo de un barco ajeno", u.type); if (b.pos !== u.pos) mal("a bordo pero en otra celda", `${u.type} en ${b.type}`); } }
    if (isCarrier(u.type) && carrierLoad(st, u) > carrierCapacity(u)) mal("cubierta pasada de aviones", `${u.type} ${carrierLoad(st, u)}/${carrierCapacity(u)}`);
  }
  const grupos = new Map();
  for (const u of st.units) if (u.formation) grupos.set(u.formation, [...(grupos.get(u.formation) || []), u]);
  for (const [f, G] of grupos) { if (G.length < 2) mal("formación de uno", `${f} ${G[0].type}`); if (new Set(G.map((u) => u.owner)).size > 1) mal("formación de dos países", f); if (new Set(G.map((u) => u.pos)).size > 1) mal("formación partida en varias celdas", `${f} ${G.map((u) => u.type + "@" + u.pos).join(" ")}`.slice(0, 200)); }
  for (const [iso, c] of Object.entries(st.countries)) {
    for (const [k, n] of Object.entries(c.resources)) { if (!num(n)) mal("recurso no numérico", `${iso} ${k}=${n}`); else if (n < -0.5) mal("recurso negativo", `${iso} ${k}=${Math.round(n)}`); }
    for (const w of c.wars) { if (!atWar(st, w, iso)) mal("guerra de un solo lado", `${iso}-${w}`); if (st.countries[w].eliminated) mal("guerra con un eliminado", `${iso}-${w}`); }
    if (new Set(c.wars).size !== c.wars.length) mal("guerra repetida", iso);
  }
  for (const m of st.missiles || []) {
    if (!MISSILES[m.weaponId] && !AIR_WEAPONS[m.weaponId] && m.weaponId !== "obus") mal("proyectil de arma desconocida", m.weaponId);
    if (!num(m.minutesLeft) || m.minutesLeft < -1) mal("proyectil sin tiempo", `${m.weaponId} ${m.minutesLeft}`);
    if (!S.provinces.get(m.toId) || (m.fromId && !S.provinces.get(m.fromId))) mal("proyectil a la nada", m.weaponId);
  }
  for (const [pid, p] of Object.entries(st.provinces)) {
    if (p.occupier === p.owner) mal("provincia ocupada por su dueño", pid);
    if (st.countries[p.occupier || p.owner]?.eliminated) mal("provincia de un país eliminado", pid);
    for (const [k, n] of Object.entries(p.buildings)) if (!num(n) || n < 0 || n > 5) mal("edificio con nivel raro", `${pid} ${k}=${n}`);
  }
}

const fin = Date.now() + segundos * 1000; let n = 0, peor = 0;
while (Date.now() < fin && !st.gameOver) {
  const t0 = performance.now();
  try { tick(st, +paso); } catch (e) { mal("EXCEPCIÓN " + e.message, e.stack.split("\n").slice(1, 4).join(" | ")); if (fallos.get("EXCEPCIÓN " + e.message).n > 20) break; }
  peor = Math.max(peor, performance.now() - t0);
  if (++n % 4 === 0) repasa();
}
const txt = JSON.stringify(st), igual = JSON.stringify(JSON.parse(txt)) === txt;
const pesa = Object.entries(st).map(([k, v]) => [k, (JSON.stringify(v) || "").length]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${(v / 1024) | 0}K`).join(", ");
console.log(`${pais} semilla ${semilla} paso ${paso} ${esc} t${tier}: día ${(st.time / 1440).toFixed(1)}, ${n} ticks (peor ${peor.toFixed(0)} ms), ${st.units.length} unidades, guardado ${(txt.length / 1024) | 0}K [${pesa}]${igual ? "" : " NO REPETIBLE"}${st.gameOver ? " FIN " + JSON.stringify(st.gameOver) : ""}`);
for (const [r, f] of fallos) console.log(`  FALLO ${r} ×${f.n} (desde el día ${f.dia}): ${f.detalle}`);
if (!fallos.size) console.log("  sin fallos");
process.exitCode = fallos.size ? 1 : 0;

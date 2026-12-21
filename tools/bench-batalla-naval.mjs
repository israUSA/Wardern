// Banco de batallas navales con el MOTOR DE VERDAD (docs/NAVAL.md §Batalla).
//   node tools/bench-batalla-naval.mjs [batallas por fila, 120 de serie] [solo las filas con este texto]
//
// Dos grupos con portaviones se buscan en alta mar. Cada bando juega con un plan:
//   junta     todo el grupo dispara a la vez (si no, uno detrás de otro)
//   callado   navega con el radar apagado
//   reserva   escuadrones que se quedan con misiles aire-aire en vez de antibuque
//   abierto   formación abierta en vez de cerrada
//   espera    se queda quieto en vez de ir a por el otro
// Gana quien deja sin cubierta al portaviones del otro; si no, a quien más le quede.
import { MAP } from "../js/data/map-data.js";
import { COUNTRIES } from "../js/data/countries-data.js";
import { S, initStatic, newGame, spawnUnit, declareWar, distKm, hpFrac, cubiertaRota } from "../js/engine/state.js";
import { seVe } from "../js/engine/sensors.js";
import { tickMovement, orderMove } from "../js/engine/movement.js";
import { tickCombat } from "../js/engine/combat.js";
import { launchMissile, tickMissiles } from "../js/engine/missiles.js";
import { mergeUnits, pruneFormations, setAnillo } from "../js/engine/formations.js";
import { setCarga, fireAirWeapon, tickRearm, guardiaDeCubierta } from "../js/engine/air-combat.js";
import { listosSalva, salvaConjunta } from "../js/engine/naval-battle.js";

initStatic(MAP, COUNTRIES);
const N = +process.argv[2] || 120;
const km = (a, b) => distKm([S.provinces.get(a).cx, S.provinces.get(a).cy], [S.provinces.get(b).cx, S.provinces.get(b).cy]);
const mares = S.provinceList.filter((p) => p.isSea && (S.edges.get(p.id) || []).every((e) => S.provinces.get(e.to)?.isSea)).map((p) => p.id);
const centro = mares[Math.floor(mares.length / 2)];
const lejos = mares.filter((id) => km(id, centro) > 550 && km(id, centro) < 750);
const base = newGame("GRL");
declareWar(base, "USA", "BRA");
base.units = [];

const DT = 10;
const T0 = base.time || 0;
function flota(st, iso, pos, F) {
  const cv = spawnUnit(st, iso, "occ-2-portaviones", pos);
  const barcos = [cv];
  for (let i = 0; i < F.destructores; i++) barcos.push(spawnUnit(st, iso, "occ-2-destructor", pos));
  mergeUnits(st, barcos.map((u) => u.id));
  if (F.abierto) setAnillo(st, cv.formation, true);
  if (F.callado) for (const u of barcos) u.radarOff = true;
  for (let i = 0; i < F.cazas; i++) {
    const c = spawnUnit(st, iso, "occ-2-caza", pos);
    c.embarked = cv.id;
    setCarga(st, c, i < (F.reserva || 0) ? "aire" : "mar");
    c.ammo = null; // sale con lo suyo ya cargado
  }
  return { iso, cv, barcos, F, turno: Math.random() * 120 }; // decide cada 2 h, como los bots
}

function mandar(st, yo, otro) {
  const cv = yo.barcos.find((u) => !u.dead && u.hp > 0);
  if (!cv || st.time - T0 < yo.turno) return;
  yo.turno += 120;
  const blanco = otro.barcos.find((u) => !u.dead && u.hp > 0 && seVe(st, yo.iso, u));
  const listos = blanco && listosSalva(st, cv, blanco.pos);
  if (listos?.n) {
    if (yo.F.junta) salvaConjunta(st, cv.id, blanco.pos);
    else {
      const x = listos.tiros[0]; // de uno en uno
      if (x.nave) {
        x.u.pos = x.nave.pos; x.u.embarked = null;
        for (let i = 0; i < x.n && !x.u.dead; i++) fireAirWeapon(st, x.u.id, x.arma, blanco.id, { sinRespuesta: i > 0 });
        x.u.embarked = x.nave.id;
      } else launchMissile(st, x.u.id, x.arma, blanco.pos);
      yo.turno = st.time - T0 + 40;
    }
    return;
  }
  if (cv.edgeLeft || cv.path?.length || blanco || yo.F.espera) return;
  const meta = otro.barcos.find((u) => !u.dead)?.pos; // sabe por dónde anda, no dónde está
  const paso = meta && (S.edges.get(cv.pos) || []).map((e) => e.to).filter((id) => S.provinces.get(id).isSea).sort((a, b) => km(a, meta) - km(b, meta))[0];
  if (paso) for (const u of yo.barcos) if (!u.dead) orderMove(st, u, paso);
}

function batalla(FA, FB) {
  const st = structuredClone({ ...base, log: [], provinces: {} });
  st.provinces = base.provinces;
  for (const iso of ["USA", "BRA"]) Object.assign(st.countries[iso].resources, { money: 1e8, fuel: 1e8, supplies: 1e8 });
  st.missiles = [];
  const otra = lejos[Math.floor(Math.random() * lejos.length)];
  const a = flota(st, "USA", centro, FA), b = flota(st, "BRA", otra, FB);
  const roto = (x) => x.cv.dead || x.cv.hp <= 0 || cubiertaRota(x.cv);
  for (let t = 0; t < 72 * 60; t += DT) {
    st.time += DT;
    tickMovement(st, DT); tickCombat(st, DT); tickMissiles(st, DT); tickRearm(st, DT);
    st.units = st.units.filter((u) => !u.dead);
    pruneFormations(st);
    const [x, y] = Math.random() < 0.5 ? [a, b] : [b, a];
    mandar(st, x, y); mandar(st, y, x);
    if (t % 120 === 0) guardiaDeCubierta(st);
    if (roto(a) !== roto(b)) return roto(b) ? 1 : 0;
    if (roto(a)) return 0.5;
  }
  const queda = (x) => x.barcos.reduce((s, u) => s + (u.dead ? 0 : hpFrac(u)), 0) / x.barcos.length;
  return queda(a) > queda(b) + 0.02 ? 1 : queda(b) > queda(a) + 0.02 ? 0 : 0.5;
}

const pct = (A, B) => { let w = 0; for (let i = 0; i < N; i++) w += i % 2 ? batalla(A, B) : 1 - batalla(B, A); return `${Math.round((w / N) * 100)} %`.padStart(6); };
const s = { destructores: 4, cazas: 3 };
const g = { destructores: 6, cazas: 4 };
const plan = { junta: true, callado: true, reserva: 1 };
const t0 = Date.now();
console.log(`${N} batallas por fila; gana el primero:`);
const filtro = new RegExp(process.argv[3] || "", "i");
for (const [n, A, B] of [
  ["iguales, sin plan", s, s],
  ["+50 % de flota, sin plan", g, s],
  ["+50 % de flota, los dos con plan", { ...g, ...plan }, { ...s, ...plan }],
  ["solo salva junta", { ...s, junta: true }, s],
  ["solo radar apagado", { ...s, callado: true }, s],
  ["solo un escuadrón de reserva", { ...s, reserva: 1 }, s],
  ["solo formación abierta", { ...s, abierto: true }, s],
  ["plan completo, igual tamaño", { ...s, ...plan }, s],
  ["PLAN CONTRA +50 % DE FLOTA", { ...s, ...plan }, g],
  ["con plan, abierta contra cerrada", { ...s, ...plan, abierto: true }, { ...s, ...plan }],
  ["con plan, radar apagado contra encendido", { ...s, ...plan }, { ...s, ...plan, callado: false }],
  ["con plan, reserva 1 contra 0", { ...s, ...plan }, { ...s, ...plan, reserva: 0 }],
  ["con plan, reserva 3 contra 1", { ...s, ...plan, reserva: 3 }, { ...s, ...plan }],
]) if (filtro.test(n)) console.log(pct(A, B), n);
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);

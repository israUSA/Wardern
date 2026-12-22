// =====================================================================
// Verificación de variantes terrestres/aéreas por doctrina × tier.
//   node tools/test-variants.mjs
//
// Réplica EXACTA de la fórmula de combate de js/engine/combat.js (importa las
// constantes reales de js/data/constants.js y las definiciones reales de
// js/data/units-data.js a través de unitDef/ALL_UNITS de js/engine/state.js).
// No reimplementa nada "de memoria": cada factor (overstack, moral, veteranía,
// preparación artillera, terreno, fortaleza, retirada) sale del motor.
//
// Secciones:
//   [1] Schema completo de las 90 variantes + 10 alias legacy      (assert d/e)
//   [2] Ancla t2: identidad con el roster legacy + deltas doctrina (assert e)
//   [3] Reglas de balance R1-R12 por doctrina y tier               (assert a)
//   [4] Escalado monótono t1<t2<t3 en duelo espejo                 (assert b)
//   [5] Competitividad occidental vs oriental                      (assert c)
//   [6] Reclutamiento e investigación (recruitBlocker REAL)        (assert f)
//   [7] Smoke E2E: mapa real + newGame + ticks del motor
//   [8] Fuego a distancia de los bots, solo contra lo que ven
//   [9] Encuentros en ruta, cruces, paradas y artillería contra columnas
//  [10] Órdenes permanentes: patrulla en bucle y fuego constante
//  [11] Órdenes de la IA en tierra: la tarea sobrevive a orderMove
//  [12] Apoyo aéreo cercano de los bots: su aviación cubre el frente
//  [13] Suministro de los bots: al ejército, no a la industria
//  [14] Investigación de los bots: ahorran para el siguiente nivel
//  [15] Escenarios: salida, objetivo, plazo y paz
// Sale con código 1 si alguna aserción obligatoria falla.
// Requiere Node >= 22 (detección de sintaxis ESM en .js sin package.json).
// =====================================================================
import * as C from "../js/data/constants.js";
import { UNITS, GROUND_VARIANTS, LEGACY_UNITS, UNIT_CATEGORIES } from "../js/data/units-data.js";
import { DOCTRINES, TIERS } from "../js/data/doctrines-data.js";
import { S, unitDef, availableVariants } from "../js/engine/state.js";
import { recruitBlocker } from "../js/engine/economy.js";
import { esRetaguardia } from "../js/engine/combat.js";

const KEYS = ["infanteria", "motorizada", "mbt", "cazatanques", "artilleria", "antiaereo", "caza", "bombardero", "helicoptero", "drone"];
const TERRAINS = ["llanura", "bosque", "selva", "montaña", "desierto", "tundra", "urbano"];

// ---------- Reportero ----------
let passCount = 0, failCount = 0, warnCount = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) { passCount++; console.log(`  PASS  ${name}${detail ? ` — ${detail}` : ""}`); }
  else { failCount++; failures.push(name); console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`); }
  return ok;
}
function warn(name, ok, detail = "") {
  // verificación informativa: no bloquea el exit code
  if (ok) { console.log(`  pass  ${name}${detail ? ` — ${detail}` : ""}`); }
  else { warnCount++; console.log(`  AVISO ${name}${detail ? ` — ${detail}` : ""}`); }
}
function section(t) { console.log(`\n=== ${t} ===`); }

// ---------- Réplica exacta de tickCombat (js/engine/combat.js) ----------
function vetLevel(u) {
  let lv = 0;
  for (const th of C.VET_LEVELS) if ((u.exp || 0) >= th) lv++;
  return lv;
}

// Un tick de batalla en una provincia. Devuelve el estado tras el tick.
// spec: { sideA: [type], sideB: [type], terrain, fortA, fortB }
function battle(spec, rng = Math.random, maxTicks = 4000) {
  const units = [];
  let nextId = 1;
  const mk = (owner, type) => {
    const def = unitDef(type);
    if (!def) throw new Error(`unitDef(${type}) es null`);
    const hpMax = def.hp || 100;
    units.push({ id: nextId++, owner, type, def, hpMax, hp: hpMax, morale: 1, battleTicks: 0, exp: 0, edgeLeft: null });
  };
  for (const t of spec.sideA) mk("A", t);
  for (const t of spec.sideB) mk("B", t);
  const terrain = spec.terrain || "llanura";
  const dead = new Set();
  const dmgDealt = { A: 0, B: 0 };
  let ticks = 0;

  for (ticks = 1; ticks <= maxTicks; ticks++) {
    const fighting = units.filter((u) => !u.edgeLeft && !dead.has(u.id));
    const owners = [...new Set(fighting.map((u) => u.owner))];
    if (owners.length < 2) break; // fin de batalla (replica isBattle)

    for (const u of fighting) u.battleTicks++;
    const overstack = fighting.length > C.OVERSTACK_FREE
      ? Math.max(0.4, 1 - C.OVERSTACK_PENALTY * (fighting.length - C.OVERSTACK_FREE))
      : 1;

    const dmgMap = new Map();
    for (const u of fighting) {
      if (dead.has(u.id)) continue;
      const enemies = fighting.filter((e) => e.owner !== u.owner && !dead.has(e.id));
      if (!enemies.length) continue;
      // Escudo de retaguardia: réplica de combat.js. El banco es solo terrestre y
      // aéreo, así que la excepción naval no puede darse aquí.
      const tapaFrente = !u.def.air
        ? new Set(enemies.filter((e) => !esRetaguardia(e.type)).map((e) => e.owner))
        : null;
      // selección de objetivo: 65% mayor ataque bruto (empate → primero vivo), 35% azar
      // (réplica exacta de combat.js: las matrices se indexan por CATEGORÍA de la unidad)
      let target;
      if (rng() < 0.65) {
        target = enemies.reduce((best, e) => (u.def.attack[e.def.category] > u.def.attack[best.def.category] ? e : best), enemies[0]);
      } else {
        target = enemies[Math.floor(rng() * enemies.length)];
      }
      const A = u.def, T = target.def;
      const atkPen = A.terrainAtkPenalty?.[terrain] ?? 1;
      const defBonus = T.terrainDefBonus?.[terrain] ?? 1;
      const fortLevel = target.owner === "A" ? (spec.fortA || 0) : (spec.fortB || 0);
      const fort = 1 + C.FORT_DEF_PER_LEVEL * fortLevel;
      const prep = A.rangedTicks && u.battleTicks <= A.rangedTicks ? C.ARTILLERY_PREP_MULT : 1;
      const vetA = 1 + vetLevel(u) * C.VET_BONUS_PER_LEVEL;
      const vetT = 1 + vetLevel(target) * C.VET_BONUS_PER_LEVEL;
      const defVal = T.defense[A.category] * defBonus * fort * vetT;
      const atkVal = A.attack[T.category] || 0;
      let dmg = atkVal * (u.hp / u.hpMax) * u.morale * atkPen * prep * overstack * vetA * C.COMBAT_SCALE;
      dmg *= C.DEF_SOFTENER / (C.DEF_SOFTENER + defVal);
      // spec.sinEscudo es un interruptor SOLO del banco: permite medir la misma
      // batalla con y sin escudo y comprobar que el escudo hace algo.
      if (tapaFrente?.has(target.owner) && esRetaguardia(target.type)) {
        dmg *= spec.sinEscudo ? 1 : C.REAR_COVER_DMG;
      }
      if (u.hp > 0) u.exp = Math.min(C.VET_EXP_MAX, (u.exp || 0) + dmg * C.VET_EXP_PER_DAMAGE);
      dmgMap.set(target, (dmgMap.get(target) || 0) + dmg);
      dmgDealt[u.owner] += dmg;
    }
    for (const [u, dmg] of dmgMap) {
      u.hp -= dmg;
      u.recibido = (u.recibido || 0) + dmg; // solo para medir el escudo de retaguardia
      if (u.hp <= 0 && u.outTick == null) u.outTick = ticks;
      u.morale = Math.max(0, u.morale - (dmg / u.hpMax) * 100 * C.MORALE_HIT);
      if (u.hp <= 0 && !dead.has(u.id)) dead.add(u.id);
    }
    // retiradas (HP < 30 o moral < 20%); se asume destino de retirada disponible
    for (const u of fighting) {
      if (dead.has(u.id) || u.edgeLeft) continue;
      const stillFighting = fighting.some((e) => e.owner !== u.owner && !dead.has(e.id));
      if (!stillFighting) continue;
      if ((u.hp / u.hpMax) * 100 < C.RETREAT_HP || u.morale < C.RETREAT_MORALE) {
        u.edgeLeft = "retirada";
        if (u.outTick == null) u.outTick = ticks;
      }
    }
  }

  const alive = (side) => units.filter((u) => u.owner === side && !dead.has(u.id) && !u.edgeLeft);
  const hpA = alive("A").reduce((s, u) => s + u.hp, 0);
  const hpB = alive("B").reduce((s, u) => s + u.hp, 0);
  const winner = hpA > 0 && hpB <= 0 ? "A" : hpB > 0 && hpA <= 0 ? "B" : "draw";
  const survivors = (side) => alive(side).length;
  // Incluye a las que se RETIRARON: para el escudo de retaguardia, salir de la
  // batalla con casco es justo el desenlace bueno, no una baja.
  const catsA = units
    .filter((u) => u.owner === "A")
    .map((u) => ({ cat: u.def.category, frac: u.hp / u.hpMax, recibido: u.recibido || 0, outTick: u.outTick ?? ticks }));
  return { winner, hpA, hpB, ticks, dmgA: dmgDealt.A, dmgB: dmgDealt.B, survivorsA: survivors("A"), survivorsB: survivors("B"), catsA, maxed: ticks > maxTicks };
}

// Duelo 1v1 (determinista en la práctica; se corre N veces por seguridad)
function duel1v1(idA, idB, opts = {}, n = 30) {
  let wA = 0, wB = 0, draw = 0, hp = 0, hpW = 0, ticks = 0, ratioMin = Infinity;
  for (let i = 0; i < n; i++) {
    const r = battle({ sideA: [idA], sideB: [idB], ...opts }, Math.random);
    if (r.winner === "A") { wA++; hpW += r.hpA; }
    else if (r.winner === "B") wB++;
    else draw++;
    hp += r.hpA; ticks += r.ticks;
    if (r.dmgB > 0) ratioMin = Math.min(ratioMin, r.dmgA / r.dmgB);
  }
  return { winner: wA > wB ? "A" : wB > wA ? "B" : "draw", wA, wB, draw, n, hp: hp / n, hpWinner: wA ? hpW / wA : 0, ticks: ticks / n, ratioMin };
}

function mcBattle(spec, n = 200) {
  let wA = 0, wB = 0, draw = 0, hpA = 0, survA = 0, dmgRatio = 0;
  for (let i = 0; i < n; i++) {
    const r = battle(spec, Math.random);
    if (r.winner === "A") { wA++; hpA += r.hpA; survA += r.survivorsA; }
    else if (r.winner === "B") wB++;
    else draw++;
    dmgRatio += r.dmgB > 0 ? r.dmgA / r.dmgB : r.dmgA;
  }
  return { wA, wB, draw, n, hpA: hpA / Math.max(1, wA), survA: survA / Math.max(1, wA), dmgRatio: dmgRatio / n };
}

const id = (pfx, tier, cat) => `${pfx}-${tier}-${cat}`;

// ---------- [1] Schema ----------
section("[1] Schema completo: 60 variantes + 10 alias legacy (assert d/e)");
{
  check("GROUND_VARIANTS tiene exactamente 90 variantes", Object.keys(GROUND_VARIANTS).length === 90, `${Object.keys(GROUND_VARIANTS).length}`);
  check("LEGACY_UNITS tiene exactamente 10 alias", Object.keys(LEGACY_UNITS).length === 10);
  check("UNITS = 109 definiciones (90 variantes + 9 EXTRA_VARIANTS + 10 legacy)", Object.keys(UNITS).length === 109, `${Object.keys(UNITS).length}`);
  check("UNIT_CATEGORIES: las 10 de combate y el radar volador, que no combate", UNIT_CATEGORIES.map((c) => c.id).join(",") === [...KEYS, "awacs"].join(","));

  let bad = [];
  for (const v of Object.values(GROUND_VARIANTS)) {
    const errs = [];
    if (!/^(occ|ori|eur)-[123]-(infanteria|motorizada|mbt|cazatanques|artilleria|antiaereo|caza|bombardero|helicoptero|drone)$/.test(v.id)) errs.push("id");
    if (!DOCTRINES[v.doctrine]) errs.push("doctrine");
    if (![1, 2, 3].includes(v.tier)) errs.push("tier");
    if (v.category !== v.id.slice(v.id.indexOf("-", 4) + 1) || !KEYS.includes(v.category)) errs.push("category");
    for (const f of ["name", "icon", "cost", "buildHours", "hp", "speed", "captures", "air", "attack", "defense", "terrainDefBonus", "terrainAtkPenalty", "rangedTicks"]) {
      if (v[f] === undefined) errs.push(`falta ${f}`);
    }
    // El HP ya NO es 100 para todos: sale de CATEGORY_HP x doctrina x tier
    // (units-data.js). Lo que se exige es que exista y sea un numero util.
    if (!Number.isFinite(v.hp) || v.hp <= 0) errs.push("hp invalido");
    if (!(v.buildHours > 0) || !(v.speed > 0)) errs.push("buildHours/speed");
    for (const k of ["money", "supplies", "manpower", "fuel"]) {
      if (!Number.isFinite(v.cost?.[k]) || v.cost[k] < 0) errs.push(`cost.${k}`);
    }
    for (const m of ["attack", "defense"]) {
      const keys = Object.keys(v[m] || {});
      if (keys.length !== KEYS.length || !KEYS.every((k) => Number.isFinite(v[m][k]) && v[m][k] >= 0)) errs.push(m);
    }
    if (!TERRAINS.every((t) => Number.isFinite(v.terrainDefBonus?.[t]))) errs.push("terrainDefBonus");
    if (!Object.keys(v.terrainAtkPenalty || {}).every((t) => TERRAINS.includes(t))) errs.push("terrainAtkPenalty");
    if (v.air !== KEYS.slice(6).includes(v.category)) errs.push("air");
    if (errs.length) bad.push(`${v.id}: ${errs.join(",")}`);
  }
  check("las 90 variantes tienen campos completos y claves attack/defense válidas (10 claves)", bad.length === 0, bad.slice(0, 3).join(" | "));

  bad = [];
  for (const [lid, u] of Object.entries(LEGACY_UNITS)) {
    const errs = [];
    if (u.id !== lid) errs.push("id");
    if (u.doctrine !== undefined || u.tier !== undefined) errs.push("no debe tener doctrine/tier");
    if (u.legacy !== true) errs.push("legacy flag");
    if (!Number.isFinite(u.hp) || u.hp <= 0) errs.push("hp invalido");
    for (const m of ["attack", "defense"]) {
      if (!KEYS.every((k) => Number.isFinite(u[m]?.[k]))) errs.push(m);
    }
    if (errs.length) bad.push(`${lid}: ${errs.join(",")}`);
  }
  check("los 10 alias legacy son válidos (sin doctrine/tier, marcados legacy)", bad.length === 0, bad.join(" | "));
}

// ---------- [2] Ancla t2 y deltas ----------
section("[2] Ancla t2: ataque occidental ≡ legacy; defensa oriental ≡ legacy; deltas documentados");
{
  // Deltas de diseño (pinned aquí para detectar derivaciones accidentales)
  const OCC_DEF_AIR = { caza: 1, bombardero: 1, helicoptero: 1, drone: 1 };
  const OCC_DELTAS = {
    infanteria: { attack: {}, defense: OCC_DEF_AIR },
    motorizada: { attack: {}, defense: OCC_DEF_AIR },
    mbt: { attack: {}, defense: OCC_DEF_AIR },
    cazatanques: { attack: {}, defense: OCC_DEF_AIR },
    artilleria: { attack: {}, defense: OCC_DEF_AIR },
    antiaereo: { attack: {}, defense: OCC_DEF_AIR },
    caza: { attack: {}, defense: { caza: 1 } },
    bombardero: { attack: {}, defense: {} },
    helicoptero: { attack: {}, defense: {} },
    drone: { attack: {}, defense: {} },
  };
  // Oriente ya NO lleva deltas de ataque: su ventaja entera es el HP
  // (DOCTRINE_HP_MULT). Antes tenia los +1 en las claves que cazan y eso lo hacia
  // mejor en los dos ejes a la vez.
  const ORI_DELTAS = {
    infanteria: { attack: {}, defense: {} },
    motorizada: { attack: {}, defense: {} },
    mbt: { attack: {}, defense: {} },
    // Las dos unicas excepciones: el anticarro y la artilleria masiva, donde la
    // doctrina sovietica si era superior de forma reconocible.
    cazatanques: { attack: { mbt: 1 }, defense: {} },
    artilleria: { attack: { infanteria: 1 }, defense: {} },
    antiaereo: { attack: {}, defense: {} },
    caza: { attack: {}, defense: {} },
    bombardero: { attack: {}, defense: {} },
    helicoptero: { attack: {}, defense: {} },
    drone: { attack: {}, defense: {} },
  };
  let bad = [];
  for (const cat of KEYS) {
    const base = LEGACY_UNITS[cat];
    const occ = GROUND_VARIANTS[`occ-2-${cat}`];
    const ori = GROUND_VARIANTS[`ori-2-${cat}`];
    for (const k of KEYS) {
      // La pegada occidental va por DOCTRINE_ATK_MULT, asi que el ataque t2 YA NO
      // es identico al ancla legacy: se comprueba que sea >= y que el margen no se
      // dispare (el multiplicador vive entre 1.04 y 1.09).
      const esperado = Math.round(base.attack[k] * 1.0) + (OCC_DELTAS[cat].attack[k] || 0);
      if (occ.attack[k] < esperado || occ.attack[k] > Math.ceil(base.attack[k] * 1.12) + 1) bad.push(`occ-2-${cat}.attack.${k}`);
      if (occ.defense[k] !== base.defense[k] + (OCC_DELTAS[cat].defense[k] || 0)) bad.push(`occ-2-${cat}.defense.${k}`);
      if (ori.attack[k] !== base.attack[k] + (ORI_DELTAS[cat].attack[k] || 0)) bad.push(`ori-2-${cat}.attack.${k}`);
      if (ori.defense[k] !== base.defense[k] + (ORI_DELTAS[cat].defense[k] || 0)) bad.push(`ori-2-${cat}.defense.${k}`);
    }
    for (const k of ["money", "supplies", "manpower", "fuel"]) {
      if (occ.cost[k] !== base.cost[k] || ori.cost[k] !== base.cost[k]) bad.push(`coste t2 ${cat}.${k} difiere del ancla`);
    }
    if (occ.buildHours !== base.buildHours || ori.buildHours !== base.buildHours) bad.push(`buildHours ${cat}`);
    if (occ.speed !== base.speed || ori.speed !== base.speed) bad.push(`speed ${cat}`);
  }
  check("t2 = ancla legacy + deltas de sabor exactos; costes/horas/velocidad idénticos entre doctrinas", bad.length === 0, bad.slice(0, 4).join(" | "));

  // Resolución real de ids legacy vía unitDef (ruta del motor con partidas guardadas)
  const legacyOk = Object.keys(LEGACY_UNITS).every((lid) => {
    const d = unitDef(lid);
    return d && d.attack && d.defense && d.cost && Number.isFinite(d.hp) && d.hp > 0;
  });
  check("unitDef() resuelve las 10 ids planas legacy con campos completos (guardados viejos)", legacyOk);
  check("sample legacy intacto: mbt.atk.mbt=11, mbt.cost=80k, infanteria.captures=true, caza.air=true",
    unitDef("mbt").attack.mbt === 11 && unitDef("mbt").cost.money === 80000 &&
    unitDef("infanteria").captures === true && unitDef("caza").air === true);
}

// ---------- [3] Reglas R1-R12 ----------
// La réplica exacta REPRODUCE los números publicados en docs/UNITS.md
// (R1 59,7 · R2 66,9 · R3 80,9 · R4 72,8 · R9 90,6) → los umbrales del doc se
// mantienen tal cual. R11 mide 1,9:1 en batalla completa (el 2,02 del doc era la
// ventana de salida del bombardero); se acredita ≥ 1,7 en t2 y se informa el resto.
section("[3] Reglas de balance R1-R12 (assert a) — occidental y oriental × t1/t2/t3");
const R1_MIN_HP = 50;
function runRules(pfx, tier, gated) {
  const u = (cat) => id(pfx, tier, cat);
  const tag = `${pfx.toUpperCase()} t${tier}`;
  const gate = (name, ok, detail) => (gated ? check(`${name} [${tag}]`, ok, detail) : warn(`${name} [${tag}]`, ok, detail));

  // R1 MBT > Infantería en llanura
  let r = duel1v1(u("mbt"), u("infanteria"));
  gate("R1 MBT vence a infantería en llanura con margen", r.winner === "A" && r.hpWinner >= R1_MIN_HP, `gana ${r.wA}/${r.n} con ${r.hpWinner.toFixed(1)} HP`);
  // R2 Infantería > MBT en montaña
  r = duel1v1(u("infanteria"), u("mbt"), { terrain: "montaña" });
  gate("R2 infantería vence a MBT en montaña", r.winner === "A" && r.wA === r.n, `gana ${r.wA}/${r.n} con ${r.hpWinner.toFixed(1)} HP`);
  // R3 Cazatanques > MBT en llanura
  r = duel1v1(u("cazatanques"), u("mbt"));
  gate("R3 cazatanques vence a MBT en llanura con ≥50 HP", r.winner === "A" && r.hpWinner >= 50, `${r.hpWinner.toFixed(1)} HP`);
  // R4 Infantería > Cazatanques
  r = duel1v1(u("infanteria"), u("cazatanques"));
  gate("R4 infantería vence claramente al cazatanques", r.winner === "A" && r.hpWinner >= 50, `${r.hpWinner.toFixed(1)} HP`);
  // R5 2 art + 4 inf > 6 inf
  const r5 = mcBattle({ sideA: [u("artilleria"), u("artilleria"), u("infanteria"), u("infanteria"), u("infanteria"), u("infanteria")], sideB: [u("infanteria"), u("infanteria"), u("infanteria"), u("infanteria"), u("infanteria"), u("infanteria")] });
  gate("R5 2 art + 4 inf vencen a 6 inf", r5.wA / r5.n >= 0.95, `${Math.round((r5.wA / r5.n) * 100)}% victorias, ${r5.survA.toFixed(1)} supervivientes`);
  // R6 dominancia (round-robin: cada par una vez → 9 duelos por unidad)
  const wins = {};
  for (const a of KEYS) wins[a] = 0;
  for (let i = 0; i < KEYS.length; i++) for (let j = i + 1; j < KEYS.length; j++) {
    const a = KEYS[i], b = KEYS[j];
    const d = duel1v1(u(a), u(b), {}, 5);
    if (d.winner === "A") wins[a]++;
    else if (d.winner === "B") wins[b]++;
  }
  const maxWins = Math.max(...Object.values(wins));
  gate("R6 nadie domina (máx 8/9 duelos)", maxWins <= 8, JSON.stringify(wins));
  if (tier === 2) gate("R6 el caza es la unidad dominante con 8/9", wins.caza === 8, `caza ${wins.caza}/9`);
  else warn(`R6 caza líder [${tag}]`, wins.caza === maxWins, `caza ${wins.caza}/9`);
  // R7 motorizada 0/9
  gate("R7 motorizada pierde los 9 duelos", wins.motorizada === 0, `0/${9 - wins.motorizada}... ${wins.motorizada} victorias`);
  // R8 economía (estática; el ancla es t2)
  {
    const stack = ["infanteria", "infanteria", "infanteria", "motorizada", "motorizada", "mbt", "cazatanques", "artilleria", "infanteria", "motorizada"];
    const cost = (t) => unitDef(id(pfx, tier, t)).cost;
    const upS = stack.reduce((s, t) => s + cost(t).money, 0) * C.UPKEEP_MONEY_AS_SUPPLIES;
    const daily = { money: 3000 * 24, supplies: 300 * 24, manpower: 250 * 24 };
    const inf = cost("infanteria");
    const perDay = Math.min(daily.money / inf.money, (daily.supplies - upS) / inf.supplies, daily.manpower / inf.manpower);
    if (tier === 2) gate("R8 país mediano recluta 2-4 infanterías/día tras mantenimiento", perDay >= 2 && perDay <= 4, `${perDay.toFixed(2)}/día (suministros limitan)`);
    else warn(`R8 ritmo a t${tier} (informativo)`, true, `${perDay.toFixed(2)} inf/día`);
  }
  // R9 caza > bombardero
  r = duel1v1(u("caza"), u("bombardero"));
  gate("R9 caza vence claramente al bombardero", r.winner === "A" && r.hpWinner >= 60, `${r.hpWinner.toFixed(1)} HP`);
  // R10 AA ≥ 2 cazas
  const r10 = mcBattle({ sideA: [u("antiaereo")], sideB: [u("caza"), u("caza")] });
  const costOk = unitDef(u("antiaereo")).cost.money < 2 * unitDef(u("caza")).cost.money;
  gate("R10 1 antiaéreo vence a 2 cazas con ventaja de coste", r10.wA / r10.n >= 0.95 && costOk, `${Math.round((r10.wA / r10.n) * 100)}% victorias; ${unitDef(u("antiaereo")).cost.money}$ vs ${2 * unitDef(u("caza")).cost.money}$`);
  // R11 bombardero vs 5 inf sin AA
  const r11 = mcBattle({ sideA: [u("bombardero")], sideB: [u("infanteria"), u("infanteria"), u("infanteria"), u("infanteria"), u("infanteria")] });
  if (tier === 2) gate("R11 bombardero sin AA castiga con daño ≥ 1,7:1", r11.dmgRatio >= 1.7, `${r11.dmgRatio.toFixed(2)}:1`);
  else warn(`R11 castigo aéreo a t${tier} (informativo)`, true, `${r11.dmgRatio.toFixed(2)}:1`);
  // R12 5 inf + AA vs bombardero
  const r12 = mcBattle({ sideA: [u("infanteria"), u("infanteria"), u("infanteria"), u("infanteria"), u("infanteria"), u("antiaereo")], sideB: [u("bombardero")] });
  gate("R12 gana el bando con antiaéreo", r12.wA / r12.n >= 0.95, `${Math.round((r12.wA / r12.n) * 100)}% victorias; pierde ${Math.max(0, 600 - r12.hpA).toFixed(0)} de 600 HP`);
}
for (const pfx of ["occ", "ori", "eur"]) {
  for (const tier of [2, 1, 3]) runRules(pfx, tier, true);
}

// ---------- [4] Escalado monótono por tier (assert b) ----------
section("[4] Escalado t1 < t2 < t3: sumas de stats y duelo espejo entre tiers (assert b)");
{
  let badSum = [];
  for (const v of Object.values(GROUND_VARIANTS)) {
    if (v.tier === 1) {
      const t2 = GROUND_VARIANTS[v.id.replace("-1-", "-2-")];
      const t3 = GROUND_VARIANTS[v.id.replace("-1-", "-3-")];
      const sum = (m) => KEYS.reduce((s, k) => s + m[k], 0);
      for (const m of ["attack", "defense"]) {
        if (!(sum(v[m]) < sum(t2[m]) && sum(t2[m]) < sum(t3[m]))) badSum.push(`${v.id}.${m}: ${sum(v[m])}/${sum(t2[m])}/${sum(t3[m])}`);
        for (const k of KEYS) {
          if (!(v[m][k] <= t2[m][k] && t2[m][k] <= t3[m][k])) badSum.push(`${v.id}.${m}.${k} no monótono`);
        }
      }
    }
  }
  check("suma attack/defense estrictamente creciente t1<t2<t3 en las 30 series", badSum.length === 0, badSum.slice(0, 3).join(" | "));

  let badDuel = [];
  for (const pfx of ["occ", "ori", "eur"]) {
    for (const cat of KEYS) {
      for (const [low, high] of [[1, 2], [2, 3]]) {
        // el tier superior debe ganar el duelo espejo en ambos órdenes de inserción
        const ab = duel1v1(id(pfx, high, cat), id(pfx, low, cat), {}, 5);
        const ba = duel1v1(id(pfx, low, cat), id(pfx, high, cat), {}, 5);
        if (ab.winner !== "A" || ba.winner !== "B") {
          badDuel.push(`${pfx} ${cat} t${high} vs t${low}: ${ab.winner}/${ba.winner}`);
        }
      }
    }
  }
  check("duelo espejo: t2 vence a t1 y t3 vence a t2 en las 10 categorías × 3 doctrinas", badDuel.length === 0, badDuel.slice(0, 4).join(" | "));
}

// ---------- [5] Competitividad entre doctrinas (assert c) ----------
section("[5] Occidental t2 vs Oriental t2: sin barrido de doctrina y contadores estables (assert c)");
{
  const winRows = [];
  let occWins = 0, oriWins = 0, draws = 0;
  for (const cat of KEYS) {
    const d1 = duel1v1(`occ-2-${cat}`, `ori-2-${cat}`, {}, 40);
    const d2 = duel1v1(`ori-2-${cat}`, `occ-2-${cat}`, {}, 40);
    // gana quien gane en ambos órdenes (en 1v1 simétrico el orden no importa)
    const w = d1.winner === "A" && d2.winner === "B" ? "occ" : d1.winner === "B" && d2.winner === "A" ? "ori" : "draw";
    if (w === "occ") occWins++; else if (w === "ori") oriWins++; else draws++;
    winRows.push(`${cat}: ${w === "draw" ? "empate" : w}`);
  }
  console.log("  " + winRows.join(" · "));
  check("ninguna doctrina arrasa el 1v1 por categoría (máx 6 de 10)", occWins <= 6 && oriWins <= 6, `occ ${occWins} · ori ${oriWins} · empates ${draws}`);

  // Los contadores clásicos no dependen de la doctrina (4 emparejamientos)
  const counters = [
    ["cazatanques", "mbt", "llanura", "cazatanques > mbt"],
    ["antiaereo", "caza", "llanura", "antiaéreo > caza"],
    ["caza", "bombardero", "llanura", "caza > bombardero"],
    ["helicoptero", "mbt", "llanura", "helicóptero > mbt"],
    ["mbt", "infanteria", "llanura", "mbt > infantería (llanura)"],
    ["infanteria", "mbt", "montaña", "infantería > mbt (montaña)"],
    ["cazatanques", "motorizada", "llanura", "cazatanques > motorizada"],
    ["artilleria", "infanteria", "llanura", "artillería > infantería"],
  ];
  let badCounter = [];
  for (const [a, b, terrain, label] of counters) {
    for (const pa of ["occ", "ori", "eur"]) for (const pb of ["occ", "ori", "eur"]) {
      const d = duel1v1(id(pa, 2, a), id(pb, 2, b), { terrain }, 10);
      if (d.winner !== "A") badCounter.push(`${label} falla con ${pa} vs ${pb}`);
    }
  }
  check("los 8 contadores clásicos se cumplen en los 9 emparejamientos de doctrina", badCounter.length === 0, badCounter.slice(0, 3).join(" | "));

  // La europea contra las otras dos, en los tres niveles
  for (const rival of ["occ", "ori"]) for (const t of [1, 2, 3]) {
    const gana = { eur: [], [rival]: [], empate: [] };
    for (const cat of KEYS) {
      const a = duel1v1(id("eur", t, cat), id(rival, t, cat), {}, 20).winner, b = duel1v1(id(rival, t, cat), id("eur", t, cat), {}, 20).winner;
      gana[a === "A" && b === "B" ? "eur" : a === "B" && b === "A" ? rival : "empate"].push(cat);
    }
    check(`europea vs ${rival} t${t}: nadie gana más de 7 de 10 duelos`, gana.eur.length <= 7 && gana[rival].length <= 7, `eur ${gana.eur.length} (${gana.eur}) · ${rival} ${gana[rival].length} (${gana[rival]})`);
    const pila = (p) => ["infanteria", "infanteria", "infanteria", "infanteria", "mbt", "mbt", "artilleria", "antiaereo"].map((c) => id(p, t, c));
    const m = mcBattle({ sideA: pila("eur"), sideB: pila(rival) }), pct = Math.round((m.wA / m.n) * 100);
    check(`europea vs ${rival} t${t}: ejército mixto competitivo (25-75%)`, pct >= 25 && pct <= 75, `europea gana ${pct}%`);
  }

  // Batalla mixta de stacks: competitividad agregada (30-70%)
  const stack = (p) => [id(p, 2, "infanteria"), id(p, 2, "infanteria"), id(p, 2, "infanteria"), id(p, 2, "infanteria"), id(p, 2, "mbt"), id(p, 2, "mbt"), id(p, 2, "artilleria"), id(p, 2, "antiaereo")];
  const ms = mcBattle({ sideA: stack("occ"), sideB: stack("ori") });
  const oriRate = ms.wB / ms.n;
  check("stack mixto occ vs ori competitivo (oriental gana 25-75%)", oriRate >= 0.25 && oriRate <= 0.75, `oriental gana ${Math.round(oriRate * 100)}% (occ ${ms.wA}, empates ${ms.draw})`);

  // ---- Escudo de retaguardia (REAR_COVER_DMG) ----
  section("[5b] Escudo de retaguardia");
  check("clasificación: artillería y antiaéreo son apoyo; infantería, mbt y caza no",
    esRetaguardia(id("occ", 2, "artilleria")) && esRetaguardia(id("ori", 2, "antiaereo")) &&
    !esRetaguardia(id("occ", 2, "infanteria")) && !esRetaguardia(id("occ", 2, "mbt")) &&
    !esRetaguardia(id("occ", 2, "caza")), "");
  check("REAR_COVER_DMG reduce pero no anula (0 < x < 1)", C.REAR_COVER_DMG > 0 && C.REAR_COVER_DMG < 1, `= ${C.REAR_COVER_DMG}`);

  // Un obús ENCUADRADO con infantería tiene que sobrevivir más a menudo que el
  // mismo obús en la misma batalla sin escudo. Es el punto entero del cambio.
  const conFrente = [id("occ", 2, "infanteria"), id("occ", 2, "infanteria"), id("occ", 2, "infanteria"), id("occ", 2, "artilleria")];
  const rival = [id("ori", 2, "infanteria"), id("ori", 2, "infanteria"), id("ori", 2, "mbt"), id("ori", 2, "mbt")];
  // Métrica: TICKS que aguanta el obús de A antes de morir o de retirarse (si
  // llega vivo al final, los ticks enteros de la batalla). Se descartaron tres
  // métricas peores: la supervivencia pelada satura en 100 % o en 0 % según el
  // rival; la vida restante se pega al umbral de retirada (RETREAT_HP = 30); y
  // el daño total recibido también, porque encajar 70 HP ES el umbral. Lo que
  // cambia el escudo es el TIEMPO que tarda en encajarlos.
  const aguanteObus = (spec, n = 200) => {
    let s = 0;
    for (let i = 0; i < n; i++) {
      const r = battle(spec, Math.random);
      s += r.catsA.find((x) => x.cat === "artilleria")?.outTick ?? 0;
    }
    return s / n;
  };
  const conEscudo = aguanteObus({ sideA: conFrente, sideB: rival });
  const sinEscudo = aguanteObus({ sideA: conFrente, sideB: rival, sinEscudo: true });
  // El margen es del 15 % y no del 75 % que haría pensar REAR_COVER_DMG = 0,25
  // porque el techo lo pone la BATALLA: se acaba antes de que al obús le toque
  // encajar todo lo que podría. El ritmo de daño, que se comprueba justo debajo,
  // sí baja al cuarto. Medido, esto es muy estable: 220-221 contra 185 ticks.
  check("el obús encuadrado aguanta al menos un 15% más con escudo",
    conEscudo > sinEscudo * 1.15, `${conEscudo.toFixed(0)} ticks con escudo, ${sinEscudo.toFixed(0)} sin él`);

  // Comprobación directa de REAR_COVER_DMG: el RITMO de daño que encaja el obús
  // MIENTRAS SIGUE TAPADO tiene que ser el del factor. Se corta la batalla a 40
  // ticks a propósito: más allá, el frente de A ya ha caído, el obús queda al
  // descubierto y encaja a ritmo entero, que es justo como debe ser. Sin ese
  // corte el cociente sale 0,84 y no mide el escudo, mide su caducidad.
  const ritmoObus = (spec, n = 200) => {
    let s = 0;
    for (let i = 0; i < n; i++) {
      const o = battle(spec, Math.random, 40).catsA.find((x) => x.cat === "artilleria");
      if (o?.outTick) s += o.recibido / Math.min(o.outTick, 40);
    }
    return s / n;
  };
  const rCon = ritmoObus({ sideA: conFrente, sideB: rival });
  const rSin = ritmoObus({ sideA: conFrente, sideB: rival, sinEscudo: true });
  const cociente = rCon / rSin;
  check("a cubierto el obús encaja al ritmo de REAR_COVER_DMG (±0,1)",
    Math.abs(cociente - C.REAR_COVER_DMG) < 0.1, `cociente ${cociente.toFixed(2)} contra ${C.REAR_COVER_DMG}`);

  // Una pila de SOLO apoyo no la tapa nadie: el escudo no debe cambiar nada.
  const soloApoyo = [id("occ", 2, "artilleria"), id("occ", 2, "artilleria"), id("occ", 2, "artilleria"), id("occ", 2, "antiaereo")];
  const pilaCon = aguanteObus({ sideA: soloApoyo, sideB: rival });
  const pilaSin = aguanteObus({ sideA: soloApoyo, sideB: rival, sinEscudo: true });
  check("una pila de solo apoyo no está tapada por nadie",
    Math.abs(pilaCon - pilaSin) < pilaSin * 0.15, `${pilaCon.toFixed(0)} vs ${pilaSin.toFixed(0)} ticks`);

  // El aire ignora el escudo: un bombardero contra el mismo obús encuadrado
  // rinde igual con escudo y sin él. Es el contador que mantiene el equilibrio.
  const aire = [id("ori", 2, "bombardero"), id("ori", 2, "bombardero")];
  const aereoCon = aguanteObus({ sideA: conFrente, sideB: aire });
  const aereoSin = aguanteObus({ sideA: conFrente, sideB: aire, sinEscudo: true });
  check("el fuego aéreo ignora el escudo (aguanta lo mismo con y sin él)",
    Math.abs(aereoCon - aereoSin) < aereoSin * 0.15, `${aereoCon.toFixed(0)} vs ${aereoSin.toFixed(0)} ticks`);
}

// ---------- [6] Reclutamiento e investigación (assert f, código REAL del motor) ----------
section("[6] recruitBlocker real: tier, doctrina y base aérea (assert f)");
{
  S.provinces.set("test-p1", { id: "test-p1", isSea: false, terrain: "llanura" });
  S.edges.set("test-p1", []);
  const mkState = (tier, aerobase = 0) => ({
    provinces: { "test-p1": { owner: "USA", buildings: { aerobase, puerto: 0 }, queue: null } },
    countries: { USA: { doctrine: "occidental", researchedTier: tier } },
    units: [],
  });

  const s2 = mkState(2);
  check("researchedTier 2 NO recluta tier 3", recruitBlocker(s2, "test-p1", "occ-3-mbt") === "investigación", recruitBlocker(s2, "test-p1", "occ-3-mbt"));
  check("researchedTier 2 SÍ recluta su doctrina t2", recruitBlocker(s2, "test-p1", "occ-2-mbt") === null);
  check("researchedTier 2 SÍ recluta su doctrina t1", recruitBlocker(s2, "test-p1", "occ-1-mbt") === null);
  check("variante de otra doctrina bloqueada", recruitBlocker(s2, "test-p1", "ori-2-mbt") === "doctrina", recruitBlocker(s2, "test-p1", "ori-2-mbt"));
  check("aéreo t3 con tier 2 → bloqueado por investigación (antes que base)", recruitBlocker(s2, "test-p1", "occ-3-caza") === "investigación");
  check("aéreo t2 sin base aérea suficiente → bloqueado por base", recruitBlocker(s2, "test-p1", "occ-2-caza") === "base aérea");
  const s2b = mkState(2, 2);
  check("aéreo t2 con Base aérea nivel 2 → recluta", recruitBlocker(s2b, "test-p1", "occ-2-caza") === null);
  const s1 = mkState(1);
  check("TIER INICIAL 1: país nuevo recluta t1 de su doctrina", recruitBlocker(s1, "test-p1", "occ-1-mbt") === null);
  check("TIER INICIAL 1: país nuevo NO recluta t2 sin investigar", recruitBlocker(s1, "test-p1", "occ-2-mbt") === "investigación", recruitBlocker(s1, "test-p1", "occ-2-mbt"));

  const list2 = availableVariants(s2, "USA", "infanteria").map((v) => v.id);
  check("availableVariants(tier 2) = occ t1+t2, sin legacy ni doctrina ajena", JSON.stringify(list2) === JSON.stringify(["occ-1-infanteria", "occ-2-infanteria"]), list2.join(","));
  const list1 = availableVariants(s1, "USA", "infanteria").map((v) => v.id);
  check("availableVariants(tier 1) = solo occ t1", JSON.stringify(list1) === JSON.stringify(["occ-1-infanteria"]), list1.join(","));
}

// ---------- [7] Smoke E2E con el mapa real ----------
section("[7] Smoke E2E: mapa de América + newGame + 240 ticks del motor");
try {
  const { MAP } = await import("../js/data/map-data.js");
  const { COUNTRIES } = await import("../js/data/countries-data.js");
  const { initStatic, newGame } = await import("../js/engine/state.js");
  const { tick } = await import("../js/engine/sim.js");

  initStatic(MAP, COUNTRIES);
  const state = newGame("BRA");
  check("newGame asigna doctrina por país (USA occidental, CUB oriental, BRA y CAN europeas)",
    state.countries.USA.doctrine === "occidental" && ["BRA", "CAN"].every((x) => state.countries[x].doctrine === "europea") && state.countries.CUB.doctrine === "oriental",
    `${state.countries.BRA.doctrine}/${state.countries.CUB.doctrine}`);
  check("DOCTRINES cubren todos los países del mapa sin ids desconocidas", (() => {
    const assigned = new Set(Object.values(DOCTRINES).flatMap((d) => d.countries));
    const missing = Object.keys(COUNTRIES).filter((iso) => !assigned.has(iso));
    const unknown = [...assigned].filter((iso) => !COUNTRIES[iso]);
    return missing.length === 0 && unknown.length === 0;
  })(), `faltan: ${Object.keys(COUNTRIES).filter((iso) => !Object.values(DOCTRINES).flatMap((d) => d.countries).includes(iso)).join(",") || "ninguno"}`);
  check("researchedTier inicial = 1 (decisión de diseño: partida completa desde Años 80)",
    Object.values(state.countries).every((c) => c.researchedTier === 1));
  const badStart = state.units.filter((u) => LEGACY_UNITS[u.type] || !/^(occ|ori|eur)-1-/.test(u.type));
  check("ejércitos iniciales usan variantes t1 de la doctrina del país", badStart.length === 0, `${badStart.length} fuera de patrón`);
  const badDoc = state.units.filter((u) => unitDef(u.type).doctrine !== state.countries[u.owner].doctrine);
  check("cada unidad inicial pertenece a la doctrina de su dueño", badDoc.length === 0, `${badDoc.length} discrepan`);

  for (let i = 0; i < 240; i++) tick(state); // ~2,5 días de juego con IA activa
  const unresolvable = state.units.filter((u) => !unitDef(u.type));
  const nanHp = state.units.filter((u) => !Number.isFinite(u.hp));
  check("240 ticks sin crash; todas las unidades resuelven y con HP finita",
    unresolvable.length === 0 && nanHp.length === 0, `${state.units.length} unidades en juego, log ${state.log.length} eventos`);
} catch (e) {
  check("smoke E2E lanza sin excepciones", false, e.message);
}

// ---------- [8] Fuego a distancia de los bots ----------
section("[8] Fuego a distancia de los bots: artillería y aviación, solo contra lo que ven");
try {
  const { initStatic, newGame, spawnUnit, declareWar, S } = await import("../js/engine/state.js");
  const { aiTickAll } = await import("../js/engine/ai.js");
  const { groundContacts } = await import("../js/engine/air-combat.js");

  // Tablero limpio: solo las fichas que pone cada prueba
  const limpio = (...isos) => {
    const st = newGame("GRL");
    st.units = st.units.filter((u) => !isos.includes(u.owner));
    for (const i in st.countries) if (i !== "GRL") st.countries[i].personality = "tortuga";
    return st;
  };
  const vecinoDe = (st, pid, iso) => (S.edges.get(pid) || []).some((e) => st.provinces[e.to]?.owner === iso);

  // --- artillería ---
  const escena = (explorador) => {
    const st = limpio("MEX", "GTM");
    declareWar(st, "MEX", "GTM");
    const pieza = spawnUnit(st, "MEX", "occ-1-artilleria", "mex-chiapas");
    const blanco = spawnUnit(st, "GTM", "occ-1-infanteria", "gtm-alta-verapaz"); // vecina de Chiapas
    if (explorador) spawnUnit(st, "MEX", "occ-1-motorizada", "mex-chiapas"); // explora: identifica
    aiTickAll(st);
    const salva = (st.missiles || []).find((m) => m.arty && m.owner === "MEX");
    return { pieza, blanco, salva };
  };
  {
    const { salva } = escena(false);
    check("un obús bot NO dispara a una ficha que solo intuye (inteligencia débil)", !salva, `salva ${!!salva}`);
  }
  {
    const { pieza, blanco, salva } = escena(true);
    check("con la ficha identificada, el obús bot dispara sin moverse",
      !!salva && salva.targetUnitId === blanco.id && pieza.path.length === 0 && pieza.pos === "mex-chiapas",
      salva ? `salva a ${salva.toId}, pieza en ${pieza.pos}` : `no disparó; pieza en ${pieza.pos} con ruta ${pieza.path.join(">")}`);
  }

  // --- aviación: la niebla también vale para el bot ---
  // Hace falta una batería B a tiro del HARM (400 km) que NADIE de EEUU vea:
  // ni pegada a su territorio, ni a la provincia A sobre la que vuela el
  // avión. Las provincias son grandes, así que se busca en todo el mapa una
  // pareja A-B a dos saltos y, para saber si está a tiro, se pone un dron
  // encima: con él la ve seguro.
  {
    let probado = null;
    const usa = new Set(S.provinceList.filter((p) => p.country === "USA").map((p) => p.id));
    const tocaUSA = (pid) => (S.edges.get(pid) || []).some((e) => usa.has(e.to));
    for (const b of S.provinceList) {
      if (probado || b.isSea || b.country === "USA" || tocaUSA(b.id)) continue;
      const vecinasB = new Set((S.edges.get(b.id) || []).map((e) => e.to));
      for (const m of vecinasB) {
        if (probado) break;
        for (const e of S.edges.get(m) || []) {
          const a = S.provinces.get(e.to);
          if (!a || a.isSea || a.id === b.id || vecinasB.has(a.id) || usa.has(a.id)) continue;
          const st = limpio("USA", b.country, a.country);
          declareWar(st, "USA", b.country);
          if (a.country !== b.country) declareWar(st, "USA", a.country);
          const avion = spawnUnit(st, "USA", "occ-2-caza", a.id); // F/A-18E: lleva HARM
          const sam = spawnUnit(st, b.country, "occ-1-antiaereo", b.id);
          const ojo = spawnUnit(st, "USA", "occ-1-drone", b.id);
          const conVista = groundContacts(st, avion).some((c) => c.unit.id === sam.id);
          if (!conVista) continue; // fuera de alcance: otra pareja
          st.units = st.units.filter((u) => u !== ojo);
          st.time += 0.01; // la visión va en caché por instante de juego
          const sinVista = groundContacts(st, avion).some((c) => c.unit.id === sam.id);
          probado = { a: a.id, b: b.id, sinVista };
          break;
        }
      }
    }
    check("un avión bot solo apunta a blancos de tierra que su país ve",
      probado && !probado.sinVista,
      probado ? `avión en ${probado.a}, batería en ${probado.b}: con dron la ve, sin dron ${probado.sinVista ? "TAMBIÉN (fuga)" : "no"}` : "no hubo pareja de prueba");
  }
} catch (e) {
  check("fuego a distancia de los bots sin excepciones", false, e.stack);
}

// ---------- [9] Encuentros: quien se cruza con el enemigo, pelea ----------
section("[9] Encuentros en ruta: barcos y columnas que se cruzan acaban en batalla");
try {
  const { newGame, spawnUnit, declareWar, S } = await import("../js/engine/state.js");
  const { orderMove, findPath, tickMovement } = await import("../js/engine/movement.js");
  const { tickCombat } = await import("../js/engine/combat.js");
  // Solo movimiento y combate: sin IA que reordene las fichas a mitad del cruce
  const avanzar = (st, dt) => { st.time += dt; tickMovement(st, dt); tickCombat(st, dt); };
  const limpio = () => { const st = newGame("GRL"); st.units = []; return st; };
  const mar = (pid) => (S.edges.get(pid) || []).map((e) => e.to).find((t) => S.provinces.get(t)?.isSea);
  const hayBatalla = (st) => st.units.some((u) => u.battleMinutes > 0);
  const hasta = (st, n = 400) => { let t = 0; for (; t < n && !hayBatalla(st); t++) avanzar(st, 5); return t * 5; };

  {
    const st = limpio();
    declareWar(st, "MEX", "CUB");
    const a0 = mar("mex-yucatan"), b0 = mar("cub-cuba");
    const A = spawnUnit(st, "MEX", "occ-1-destructor", a0);
    const B = spawnUnit(st, "CUB", "ori-1-destructor", b0);
    orderMove(st, A, b0);
    orderMove(st, B, a0);
    const min = hasta(st);
    check("dos flotas enemigas que navegan de frente chocan y combaten",
      hayBatalla(st) && A.pos === B.pos, `batalla a los ${min} min en ${A.pos}`);
  }
  {
    const st = limpio();
    declareWar(st, "MEX", "CUB");
    const a0 = mar("mex-yucatan"), b0 = mar("cub-cuba");
    const A = spawnUnit(st, "MEX", "occ-1-destructor", a0);
    const ruta = findPath(st, A, b0);
    const medio = ruta[Math.floor(ruta.length / 2)];
    spawnUnit(st, "CUB", "ori-1-corbeta", medio);
    orderMove(st, A, b0);
    hasta(st);
    check("un barco que se topa con una flota enemiga fondeada se detiene y combate",
      hayBatalla(st) && A.pos === medio && A.path.length === 0, `se para en ${A.pos} (flota en ${medio})`);
  }
  {
    const st = limpio();
    declareWar(st, "MEX", "GTM");
    const A = spawnUnit(st, "MEX", "occ-1-infanteria", "mex-chiapas");
    const B = spawnUnit(st, "GTM", "occ-1-infanteria", "gtm-alta-verapaz");
    orderMove(st, A, "gtm-alta-verapaz");
    orderMove(st, B, "mex-chiapas");
    const min = hasta(st);
    check("dos columnas enemigas que se cruzan por la misma frontera combaten",
      hayBatalla(st) && A.pos === B.pos, `batalla a los ${min} min en ${A.pos}`);
  }
  {
    // Los aviones sobrevuelan: no chocan con nada
    const st = limpio();
    declareWar(st, "MEX", "GTM");
    const A = spawnUnit(st, "MEX", "occ-1-caza", "mex-chiapas");
    const B = spawnUnit(st, "GTM", "occ-1-infanteria", "gtm-alta-verapaz");
    orderMove(st, A, "gtm-alta-verapaz");
    orderMove(st, B, "mex-chiapas");
    for (let i = 0; i < 400; i++) avanzar(st, 5);
    check("un avión y una columna que se cruzan NO chocan (el avión sobrevuela)",
      A.pos === "gtm-alta-verapaz" && B.pos === "mex-chiapas", `avión en ${A.pos}, columna en ${B.pos}`);
  }
  // --- caminos distintos que pasan por el mismo centro ---
  // Guatemala sale de Alta Verapaz hacia Ciudad de Guatemala justo cuando México
  // llega a Alta Verapaz desde Chiapas: cada uno por su tramo. Antes se cruzaban
  // sin tocarse; ahora la que acaba de salir queda alcanzada y pelean ahí.
  const cruce = (kmFuera) => {
    const st = limpio();
    declareWar(st, "MEX", "GTM");
    const A = spawnUnit(st, "MEX", "occ-1-infanteria", "mex-chiapas");
    const B = spawnUnit(st, "GTM", "occ-1-infanteria", "gtm-alta-verapaz");
    orderMove(st, B, "gtm-guatemala");
    orderMove(st, A, "gtm-alta-verapaz");
    const largo = 118; // Alta Verapaz → Guatemala, km entre centros
    B.edgeLeft.minutesLeft = B.edgeLeft.total * (1 - kmFuera / largo);
    A.edgeLeft.minutesLeft = 1; // a punto de llegar
    avanzar(st, 5);
    tickCombat(st, 5);
    return { st, A, B };
  };
  {
    const { st, A, B } = cruce(30);
    check("la columna que llega a un centro alcanza a la enemiga que acaba de salir de él",
      A.pos === "gtm-alta-verapaz" && B.pos === "gtm-alta-verapaz" && !B.edgeLeft && hayBatalla(st),
      `México en ${A.pos} · Guatemala en ${B.pos}${B.edgeLeft ? " (sigue en marcha)" : ""} · batalla ${hayBatalla(st)}`);
  }
  {
    const { st, B } = cruce(80);
    check(`la que ya se ha alejado más de ${C.CONTACT_KM} km sigue su camino`,
      !!B.edgeLeft && B.edgeLeft.to === "gtm-guatemala" && !hayBatalla(st), `Guatemala hacia ${B.edgeLeft?.to ?? "parada"}`);
  }

  // --- ruta con paradas (Shift + clic) ---
  {
    const { orderAppend } = await import("../js/engine/movement.js");
    const st = limpio();
    const corta = spawnUnit(st, "MEX", "occ-1-infanteria", "mex-distrito-federal");
    const mia = spawnUnit(st, "MEX", "occ-1-infanteria", "mex-distrito-federal");
    orderMove(st, corta, "mex-sonora");
    orderMove(st, mia, "mex-veracruz");
    const ok = orderAppend(st, mia, "mex-sonora");
    const pasa = new Set();
    for (let i = 0; i < 3000 && (mia.path.length || mia.edgeLeft); i++) { avanzar(st, 10); pasa.add(mia.pos); }
    check("con una parada la tropa pasa por ella en vez de ir por el camino más corto",
      ok && !corta.path.includes("mex-veracruz") && pasa.has("mex-veracruz") && mia.pos === "mex-sonora",
      `camino corto por Veracruz: ${corta.path.includes("mex-veracruz")} · la mía pasa: ${pasa.has("mex-veracruz")} · acaba en ${mia.pos}`);
    const aire = spawnUnit(st, "MEX", "occ-1-caza", "mex-distrito-federal");
    orderMove(st, aire, "mex-puebla");
    check("la aviación no admite paradas (su radio se mide desde la base)", !orderAppend(st, aire, "mex-veracruz"));
  }

  // --- cambio de rumbo a mitad de tramo: no se pierde lo andado ---
  {
    const { unitGeoPos, distKm } = await import("../js/engine/state.js");
    const { mergeUnits } = await import("../js/engine/formations.js");
    const DF = "mex-distrito-federal";
    const enRuta = (t, tipos = ["occ-1-infanteria"]) => {
      const st = limpio();
      const us = tipos.map((x) => spawnUnit(st, "MEX", x, DF));
      if (us.length > 1) mergeUnits(st, us.map((u) => u.id));
      for (const u of us) {
        orderMove(st, u, "mex-sonora");
        u.edgeLeft.minutesLeft = u.edgeLeft.total * (1 - t);
      }
      return { st, us, u: us[0] };
    };
    const salto = (u, f) => { const a = unitGeoPos(u); const ok = f(); return { ok, km: distKm(a, unitGeoPos(u)) }; };
    {
      const { st, u } = enRuta(0.6);
      const antes = { ...u.edgeLeft };
      const r = salto(u, () => orderMove(st, u, "mex-sonora"));
      check("repetir la misma orden en marcha no reinicia el tramo",
        r.ok && r.km < 0.01 && u.edgeLeft.to === antes.to && u.edgeLeft.minutesLeft === antes.minutesLeft, `salto ${r.km.toFixed(2)} km`);
    }
    {
      const { st, u } = enRuta(0.25);
      const delante = u.edgeLeft.to, sinVolver = u.edgeLeft.total;
      const r = salto(u, () => orderMove(st, u, DF));
      const min = u.edgeLeft.minutesLeft;
      for (let i = 0; i < 2000 && u.edgeLeft; i++) avanzar(st, 5);
      check("media vuelta a mitad de tramo: vuelve desde donde está, sin saltar en el mapa",
        r.ok && r.km < 1 && min < sinVolver && u.pos === DF && u.pos !== delante, `salto ${r.km.toFixed(2)} km · vuelve en ${Math.round(min)} min · acaba en ${u.pos}`);
    }
    {
      // Destino nuevo: un vecino de la provincia de delante que no lo es de la de atrás
      const { st, u } = enRuta(0.95);
      const delante = u.edgeLeft.to, queda = u.edgeLeft.minutesLeft;
      const deAtras = new Set(S.edges.get(DF).map((e) => e.to));
      const dest = S.edges.get(delante).map((e) => e.to).find((t) => t !== DF && !deAtras.has(t) && S.provinces.get(t).country === "MEX");
      const r = salto(u, () => orderMove(st, u, dest));
      check("a punto de llegar, termina el tramo y sigue desde allí en vez de volver",
        r.ok && r.km < 0.01 && u.edgeLeft.to === delante && u.edgeLeft.minutesLeft === queda && u.path.join() === [delante, dest].join(),
        `${delante} → ${dest}`);
    }
    {
      let juntas = true;
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) for (const dest of [DF, "mex-chiapas", "mex-veracruz", "mex-jalisco"]) {
        const { st, us } = enRuta(t, ["occ-1-infanteria", "occ-1-mbt", "occ-1-motorizada"]);
        for (const u of us) orderMove(st, u, dest);
        if (new Set(us.map((u) => `${u.pos}|${u.edgeLeft?.to}|${u.edgeLeft?.minutesLeft.toFixed(3)}|${u.path}`)).size !== 1 || !us[0].formation) juntas = false;
      }
      check("una formación cambia de rumbo entera: nadie se separa", juntas);
    }
  }

  // --- la artillería bate columnas por su punto real ---
  {
    const { shellUnit } = await import("../js/engine/artillery.js");
    const { tickMissiles } = await import("../js/engine/missiles.js");
    const disparo = (t) => {
      const st = limpio();
      declareWar(st, "MEX", "GTM");
      st.countries.MEX.resources.supplies = 1e6;
      const pieza = spawnUnit(st, "MEX", "occ-1-artilleria", "mex-chiapas"); // 300 km de alcance
      const col = spawnUnit(st, "GTM", "occ-1-mbt", "gtm-alta-verapaz");
      declareWar(st, "GTM", "HND"); // para que pueda entrar en Honduras
      orderMove(st, col, "hnd-cortes"); // se aleja de la pieza
      col.edgeLeft.minutesLeft = col.edgeLeft.total * (1 - t);
      return { st, r: shellUnit(st, pieza, col), col };
    };
    const lejos = disparo(0.9);
    check("una columna que ya se ha alejado queda fuera de alcance aunque su provincia de origen esté a tiro",
      !lejos.r.ok && /alcance/.test(lejos.r.msg), lejos.r.msg);
    const cerca = disparo(0.1);
    const hp0 = cerca.col.hp;
    for (let i = 0; i < 30; i++) tickMissiles(cerca.st, 1);
    check("cerca, la salva cae sobre la columna en marcha",
      cerca.r.ok && cerca.col.hp < hp0 && !!cerca.col.edgeLeft, `${cerca.r.msg} · ${Math.round(hp0)} → ${Math.round(cerca.col.hp)} HP`);
  }
} catch (e) {
  check("encuentros en ruta sin excepciones", false, e.stack);
}

// ---------- [10] Órdenes permanentes ----------
section("[10] Órdenes permanentes: patrulla en bucle y fuego constante (js/engine/standing.js)");
try {
  const { newGame, spawnUnit, declareWar, S } = await import("../js/engine/state.js");
  const { orderPatrol, orderMove, orderReturnToBase, tickMovement, tickAirPatrol } = await import("../js/engine/movement.js");
  const { tickStanding, patrolAutoFire } = await import("../js/engine/standing.js");
  const { roeOf } = await import("../js/engine/air-combat.js");
  const { tickMissiles } = await import("../js/engine/missiles.js");
  const { tickRearm } = await import("../js/engine/air-combat.js");
  const { shellUnit } = await import("../js/engine/artillery.js");

  // Solo los ticks implicados: sin IA ni economía que muevan las fichas por su
  // cuenta a mitad de la comprobación.
  const avanzar = (st, dt) => {
    st.time += dt;
    tickMovement(st, dt);
    tickAirPatrol(st, dt);
    tickStanding(st, dt);
    tickMissiles(st, dt);
    tickRearm(st, dt);
  };

  // --- patrulla que se reanuda sola ---
  const BASE = "mex-chiapas";
  const DESTINO = (S.edges.get(BASE) || []).map((e) => e.to)
    .find((t) => !S.provinces.get(t)?.isSea && S.provinces.get(t)?.country === "MEX");
  const escenaAerea = () => {
    const st = newGame("MEX"); // el jugador es México: valen sus reglas, no las del bot
    st.units = st.units.filter((u) => u.owner !== "MEX");
    Object.assign(st.countries.MEX.resources, { money: 1e6, supplies: 1e5, fuel: 1e5, manpower: 1e5 });
    st.provinces[BASE].buildings.aerobase = 1;
    return { st, caza: spawnUnit(st, "MEX", "occ-1-caza", BASE) };
  };
  {
    const { st, caza } = escenaAerea();
    const ok = orderPatrol(st, caza, DESTINO);
    check("patrullar deja una orden permanente con el sector anotado",
      ok && caza.standing?.kind === "patrol" && caza.standing.pid === DESTINO,
      `standing ${JSON.stringify(caza.standing)}`);
  }
  {
    // El regreso a repostar NO es una orden del jugador: la misión sobrevive
    const { st, caza } = escenaAerea();
    orderPatrol(st, caza, DESTINO);
    let vuelta = false;
    for (let i = 0; i < 400 && !vuelta; i++) {
      avanzar(st, 5);
      vuelta = !caza.task && (!!caza.edgeLeft || caza.path.length > 0); // volviendo sin misión
    }
    check("al agotarse la patrulla vuelve a base SIN perder la orden permanente",
      vuelta && caza.standing?.kind === "patrol", `standing ${caza.standing?.kind ?? "ninguna"}`);
  }
  {
    const { st, caza } = escenaAerea();
    orderPatrol(st, caza, DESTINO);
    let salidas = 0, aterrizajes = 0, prev = null;
    for (let i = 0; i < 700; i++) { // 700 × 5 min ≈ 58 h de juego
      avanzar(st, 5);
      const ahora = caza.task?.kind === "patrol" ? "patrulla"
        : (caza.edgeLeft || caza.path.length) ? "vuelo" : "parada";
      if (ahora === "patrulla" && prev !== "patrulla") salidas++;
      if (ahora === "parada" && prev === "vuelo" && caza.pos === BASE) aterrizajes++;
      prev = ahora;
    }
    check("el ciclo se repite solo: sale, se agota, reposta en base y vuelve a salir",
      salidas >= 2 && aterrizajes >= 1, `${salidas} salidas · ${aterrizajes} aterrizajes en 58 h`);
  }
  {
    const { st, caza } = escenaAerea();
    orderPatrol(st, caza, DESTINO);
    orderMove(st, caza, DESTINO); // una orden de movimiento corriente, no de patrulla
    const trasMover = caza.standing;
    orderPatrol(st, caza, DESTINO);
    orderReturnToBase(st, caza);
    check("una orden nueva o 'Volver a base' cancelan la patrulla permanente",
      !trasMover && !caza.standing, `mover ${!!trasMover} · volver ${!!caza.standing}`);
  }

  // --- fuego constante de la artillería ---
  const escenaArty = () => {
    const st = newGame("MEX");
    st.units = st.units.filter((u) => u.owner !== "MEX" && u.owner !== "GTM");
    declareWar(st, "MEX", "GTM");
    Object.assign(st.countries.MEX.resources, { money: 1e6, supplies: 1e5 });
    const pieza = spawnUnit(st, "MEX", "occ-1-artilleria", BASE);
    spawnUnit(st, "MEX", "occ-1-motorizada", BASE); // ojos: sin observación no hay tiro
    const blanco = spawnUnit(st, "GTM", "occ-1-infanteria", "gtm-alta-verapaz");
    return { st, pieza, blanco };
  };
  // Cuenta las salvas por los saltos de la recarga: el proyectil desaparece al impactar
  const tirar = (st, pieza, min, paso = 5) => {
    let salvas = 0, prevCd = pieza.artyCd || 0;
    for (let i = 0; i < min / paso; i++) {
      avanzar(st, paso);
      const cd = pieza.artyCd || 0;
      if (cd > prevCd) salvas++;
      prevCd = cd;
    }
    return salvas;
  };
  {
    const { st, pieza, blanco } = escenaArty();
    const r = shellUnit(st, pieza, blanco);
    pieza.standing = { kind: "fire", targetId: blanco.id }; // lo que deja el botón ⚔ Atacar
    const salvas = tirar(st, pieza, 200);
    check("con fuego constante, la pieza repite salva cada recarga sin volver a pulsar nada",
      r.ok && salvas >= 3, `primera ${r.ok} · ${salvas} salvas más en 200 min (recarga ${C.ARTY_COOLDOWN_MIN} min)`);
  }
  {
    // Control: sin la orden permanente, una salva es UNA salva
    const { st, pieza, blanco } = escenaArty();
    shellUnit(st, pieza, blanco);
    check("sin la orden permanente, dispara una sola vez", tirar(st, pieza, 200) === 0);
  }
  {
    const { st, pieza, blanco } = escenaArty();
    shellUnit(st, pieza, blanco);
    pieza.standing = { kind: "fire", targetId: blanco.id };
    blanco.dead = true;
    tickStanding(st, 5);
    check("si el blanco desaparece, el fuego se corta solo", !pieza.standing);
  }
  {
    const { st, pieza, blanco } = escenaArty();
    shellUnit(st, pieza, blanco);
    pieza.standing = { kind: "fire", targetId: blanco.id };
    blanco.pos = S.provinceList.find((p) => !p.isSea && p.country === "ARG").id;
    tickStanding(st, 5);
    check("si el blanco sale del alcance, el fuego se corta solo", !pieza.standing, `en ${blanco.pos}`);
  }

  // --- autonomía: un avión parado fuera de su base gasta depósito ---
  {
    const { st, caza } = escenaAerea();
    orderMove(st, caza, DESTINO); // orden normal, NO de patrulla
    let vuelta = null;
    for (let i = 0; i < 400 && vuelta === null; i++) {
      avanzar(st, 5);
      if (caza.pos === DESTINO && !caza.edgeLeft && !caza.path.length && caza.task?.kind === "patrol" && vuelta === null) {
        vuelta = caza.task.minutesLeft; // ya está orbitando: tiene reloj
      }
    }
    check("un avión mandado fuera de su base empieza a gastar autonomía sin orden de patrulla",
      vuelta !== null && vuelta <= C.AIR_PATROL_MINUTES, `le quedan ${Math.round(vuelta ?? -1)} min`);
  }
  {
    const { st, caza } = escenaAerea();
    orderMove(st, caza, DESTINO);
    let enCasa = false;
    for (let i = 0; i < 700 && !enCasa; i++) {
      avanzar(st, 5);
      enCasa = caza.pos === BASE && !caza.edgeLeft && !caza.path.length && !caza.task;
    }
    check("al agotarse vuelve sola a base, y ahí se queda (una salida, no una misión)",
      enCasa && !caza.standing, `en ${caza.pos}, permanente ${caza.standing?.kind ?? "ninguna"}`);
  }
  {
    const { st, caza } = escenaAerea();
    for (let i = 0; i < 300; i++) avanzar(st, 5);
    check("posada en su propia base no gasta nada: sin reloj y sin despegar sola",
      caza.pos === BASE && !caza.task, `tarea ${caza.task?.kind ?? "ninguna"} en ${caza.pos}`);
  }

  // --- tus patrullas disparan solas ---
  {
    const st = newGame("MEX");
    st.units = st.units.filter((u) => u.owner !== "MEX" && u.owner !== "GTM");
    declareWar(st, "MEX", "GTM");
    const caza = spawnUnit(st, "MEX", "occ-2-caza", BASE);
    spawnUnit(st, "GTM", "occ-1-caza", "gtm-alta-verapaz");
    patrolAutoFire(st);
    const aparcado = (st.missiles || []).length;
    caza.task = { kind: "patrol", minutesLeft: 400 };
    patrolAutoFire(st);
    const patrullando = (st.missiles || []).length;
    check("tus cazas disparan solos SOLO con orden de patrulla, un misil por ciclo",
      aparcado === 0 && patrullando === 1, `aparcado ${aparcado} · patrullando ${patrullando}`);
  }

  // --- los interruptores de fuego automático de cada ficha ---
  {
    const escenaRoe = (tipoBlanco) => {
      const st = newGame("MEX");
      st.units = st.units.filter((u) => u.owner !== "MEX" && u.owner !== "GTM");
      declareWar(st, "MEX", "GTM");
      // Sobre la provincia enemiga: el Maverick bate a 25 km, que a escala de
      // teatro es "encima del blanco" (docs/AIR-COMBAT.md)
      const caza = spawnUnit(st, "MEX", "occ-2-caza", "gtm-alta-verapaz"); // F/A-18E: aire y suelo
      caza.task = { kind: "patrol", minutesLeft: 400 };
      spawnUnit(st, "MEX", "occ-1-motorizada", BASE); // ojos: identifica la provincia vecina
      spawnUnit(st, "GTM", tipoBlanco, "gtm-alta-verapaz");
      return { st, caza };
    };
    // aire
    {
      const { st, caza } = escenaRoe("occ-1-caza");
      caza.roe = { aire: false, tierra: false };
      patrolAutoFire(st);
      const conNada = (st.missiles || []).length;
      caza.roe = { aire: true, tierra: false };
      patrolAutoFire(st);
      check("con el interruptor de AIRE en manual no dispara; en automático, sí",
        conNada === 0 && (st.missiles || []).length === 1, `manual ${conNada} · auto ${(st.missiles || []).length}`);
    }
    // tierra
    {
      const { st, caza } = escenaRoe("occ-1-mbt");
      caza.roe = { aire: true, tierra: false }; // el de fábrica: tierra a mano
      patrolAutoFire(st);
      const conManual = (st.missiles || []).length;
      caza.roe = { aire: true, tierra: true };
      patrolAutoFire(st);
      check("con TIERRA en manual no gasta un Maverick solo; en automático lo suelta",
        conManual === 0 && (st.missiles || []).length === 1, `manual ${conManual} · auto ${(st.missiles || []).length}`);
    }
    // por defecto
    {
      const { st, caza } = escenaRoe("occ-1-mbt");
      patrolAutoFire(st); // sin tocar nada
      check("de fábrica: aire en automático y tierra a mano", (st.missiles || []).length === 0);
    }
  }
} catch (e) {
  check("órdenes permanentes sin excepciones", false, e.stack);
}

// ---------- [11] Órdenes de la IA en tierra ----------
section("[11] Órdenes de la IA en tierra: la tarea sobrevive a la orden de movimiento");
try {
  const { newGame, spawnUnit, declareWar, S } = await import("../js/engine/state.js");
  const { aiTickAll } = await import("../js/engine/ai.js");

  // Un bot en guerra, con UNA sola ficha ociosa tierra adentro: la guarnición se
  // la lleva a una frontera. Antes la tarea se asignaba ANTES de orderMove, que
  // la borra, así que se perdía siempre... y la misma ficha podía repartirse
  // entre varias provincias en el mismo turno, valiendo solo el último destino.
  const st = newGame("GRL");
  for (const i in st.countries) if (i !== "GRL") st.countries[i].personality = "tortuga";
  st.units = st.units.filter((u) => u.owner !== "MEX" && u.owner !== "GTM");
  declareWar(st, "MEX", "GTM");
  const interior = S.provinceList.find(
    (p) => !p.isSea && p.country === "MEX" &&
      (S.edges.get(p.id) || []).every((e) => S.provinces.get(e.to)?.country === "MEX")
  );
  const u = spawnUnit(st, "MEX", "occ-1-infanteria", interior.id);
  aiTickAll(st);
  const destino = u.path.at(-1);
  check("la ficha que sale a guarnecer conserva su tarea, y la tarea es su destino",
    u.task?.kind === "defend" && !!destino && u.task.pid === destino,
    `desde ${interior.id} · tarea ${u.task?.kind ?? "ninguna"} → ${u.task?.pid ?? "-"} · ruta a ${destino ?? "ninguna"}`);
  // Una guarnición cuya provincia ya no es frontera caduca en el mismo bucle que
  // revisa los asaltos. aiTickAll se traga las excepciones de cada país con un
  // console.error, así que aquí se espían: un turno que revienta no debe pasar
  // por verde.
  {
    const st2 = newGame("GRL");
    for (const i in st2.countries) if (i !== "GRL") st2.countries[i].personality = "tortuga";
    declareWar(st2, "MEX", "GTM");
    const v = st2.units.find((x) => x.owner === "MEX" && !x.embarked);
    v.task = { kind: "defend", pid: interior.id }; // tierra adentro: ya no es frontera
    const errores = [];
    const orig = console.error;
    console.error = (...a) => errores.push(String(a[0]) + " " + String(a[1] ?? ""));
    try { aiTickAll(st2); } finally { console.error = orig; }
    check("una guarnición que ya no hace falta caduca sin reventar el turno de la IA",
      errores.length === 0 && v.task?.kind !== "defend",
      errores.length ? errores[0] : `tarea ${v.task?.kind ?? "ninguna"}`);
  }
} catch (e) {
  check("órdenes de la IA en tierra sin excepciones", false, e.stack);
}

// ---------- [12] Apoyo aéreo cercano de los bots ----------
section("[12] La aviación de los bots cubre el frente de su tropa");
try {
  const { newGame, spawnUnit, declareWar } = await import("../js/engine/state.js");
  const { aiTickAll } = await import("../js/engine/ai.js");
  const { tickMovement } = await import("../js/engine/movement.js");
  const { tickCombat } = await import("../js/engine/combat.js");
  const { ensureAmmo } = await import("../js/engine/air-combat.js");

  const BASE = "mex-oaxaca";    // pista propia del bot
  const FRENTE = "mex-chiapas"; // vecina: ahí se pelea

  // Tablero limpio con una batalla real dentro de México: tropa mexicana y tropa
  // guatemalteca paradas en la misma provincia. La pista va en otra provincia
  // para poder ver si el avión SALE.
  const escena = ({ batalla = true, propias = true } = {}) => {
    const st = newGame("GRL");
    for (const i in st.countries) if (i !== "GRL") st.countries[i].personality = "tortuga";
    st.units = st.units.filter((u) => u.owner !== "MEX" && u.owner !== "GTM");
    declareWar(st, "MEX", "GTM");
    st.provinces[BASE].buildings.aerobase = 1;
    if (propias) spawnUnit(st, "MEX", "occ-1-infanteria", FRENTE);
    // Sin batalla, el enemigo se queda en su casa: hay guerra y frontera, pero
    // nadie peleando. Es el caso que antes mandaba los cazas a hacer de guarnición.
    spawnUnit(st, "GTM", "occ-1-infanteria", batalla ? FRENTE : "gtm-alta-verapaz");
    return st;
  };
  const vuelaA = (u) => (u.edgeLeft ? u.path.at(-1) || u.edgeLeft.to : null);

  {
    const st = escena();
    const bomb = spawnUnit(st, "MEX", "occ-1-bombardero", BASE);
    aiTickAll(st);
    check("un bot con una batalla en marcha manda su bombardero al frente",
      vuelaA(bomb) === FRENTE, `destino ${vuelaA(bomb) ?? "ninguno: sigue en " + bomb.pos}`);
  }
  {
    const st = escena();
    const flota = [];
    for (let i = 0; i < 4; i++) flota.push(spawnUnit(st, "MEX", "occ-1-bombardero", BASE));
    aiTickAll(st);
    const enviados = flota.filter((u) => vuelaA(u) === FRENTE).length;
    check("no vacía la pista por una sola batalla: manda AI_CAS_PER_BATTLE y para",
      enviados === C.AI_CAS_PER_BATTLE, `${enviados} de 4 con AI_CAS_PER_BATTLE=${C.AI_CAS_PER_BATTLE}`);
  }
  {
    // Con el cupo ya volando sobre el frente, no se manda a nadie más: los que
    // están de camino también cuentan, o el bot iría goteando aparatos cada
    // chequeo mientras los primeros siguen en ruta.
    const st = escena();
    for (let i = 0; i < C.AI_CAS_PER_BATTLE; i++) spawnUnit(st, "MEX", "occ-1-bombardero", FRENTE);
    const reserva = spawnUnit(st, "MEX", "occ-1-bombardero", BASE);
    aiTickAll(st);
    check("si el cupo ya está sobre la batalla, el resto se queda en pista",
      !vuelaA(reserva) && reserva.pos === BASE, `reserva en ${reserva.pos} rumbo ${vuelaA(reserva) ?? "ninguno"}`);
  }
  {
    // Munición: a una columna de infantería no se le tira un aire-aire. El caza
    // con los raíles de aire-suelo vacíos se queda repostando.
    const st = escena();
    const caza = spawnUnit(st, "MEX", "occ-2-caza", BASE);
    aiTickAll(st);
    const conTodo = vuelaA(caza);
    const st2 = escena();
    const seco = spawnUnit(st2, "MEX", "occ-2-caza", BASE);
    const raíles = ensureAmmo(seco);
    raíles.agm65 = 0;
    raíles.agm88 = 0; // le quedan AMRAAM y Sidewinder: aire-aire y nada más
    aiTickAll(st2);
    check("sin aire-suelo no sale contra tropa de tierra; con Maverick, sí",
      conTodo === FRENTE && !vuelaA(seco), `con munición ${conTodo ?? "no sale"} · seco ${vuelaA(seco) ?? "no sale"}`);
  }
  {
    // El apoyo va al FRENTE, no a la batalla del momento: una batalla dura menos
    // que el vuelo de ida. Con el enemigo al otro lado de la raya y tropa propia
    // en la provincia, la cobertura sale antes de que empiece el combate.
    const st = escena({ batalla: false });
    const caza = spawnUnit(st, "MEX", "occ-2-caza", BASE);
    aiTickAll(st);
    check("cubre el frente aunque la batalla no haya empezado todavía",
      vuelaA(caza) === FRENTE, `rumbo ${vuelaA(caza) ?? "ninguno: sigue en " + caza.pos}`);
  }
  {
    // Pero sin tropa propia delante no hay apoyo que dar: bombardear por
    // bombardear ya lo hacen los misiles de crucero (aiMissiles).
    const st = escena({ propias: false });
    const caza = spawnUnit(st, "MEX", "occ-2-caza", BASE);
    aiTickAll(st);
    check("sin tropa propia a la que cubrir, la aviación se queda en pista",
      !vuelaA(caza) && caza.pos === BASE,
      `en ${caza.pos} rumbo ${vuelaA(caza) ?? "ninguno"}`);
  }
  {
    // También acompaña los asaltos: tropa mexicana peleando DENTRO de Guatemala.
    // Cubriendo solo lo propio, la aviación pasaba la mitad de horas sobre una
    // batalla que cuando iba de infantería con los asaltos.
    const st = escena({ batalla: false, propias: false });
    const ASALTO = "gtm-alta-verapaz"; // ahí espera ya la infantería guatemalteca
    spawnUnit(st, "MEX", "occ-1-infanteria", ASALTO);
    const bomb = spawnUnit(st, "MEX", "occ-1-bombardero", BASE);
    aiTickAll(st);
    check("cubre también el asalto de su tropa en suelo enemigo",
      vuelaA(bomb) === ASALTO, `rumbo ${vuelaA(bomb) ?? "ninguno: sigue en " + bomb.pos}`);
  }
  {
    // De punta a punta: sale, llega y PELEA. A partir del envío solo corren
    // movimiento y combate, sin IA que reordene nada a mitad del vuelo.
    const st = escena();
    const bomb = spawnUnit(st, "MEX", "occ-1-bombardero", BASE);
    aiTickAll(st);
    let min = 0;
    for (let i = 0; i < 300 && !(bomb.battleMinutes > 0); i++) {
      st.time += 5; tickMovement(st, 5); tickCombat(st, 5); min += 5;
    }
    check("el aparato llega al frente y entra en la batalla (apoyo aéreo cercano)",
      bomb.pos === FRENTE && bomb.battleMinutes > 0 && !bomb.dead,
      `en ${bomb.pos} tras ${min} min · ${Math.round(bomb.battleMinutes)} min de batalla`);
  }
} catch (e) {
  check("apoyo aéreo de los bots sin excepciones", false, e.stack);
}

// ---------- [13] Suministro de los bots ----------
section("[13] El suministro de los bots va al ejército, no a la industria");
try {
  const { newGame, spawnUnit } = await import("../js/engine/state.js");
  const { aiTickAll } = await import("../js/engine/ai.js");
  const { buildingCost } = await import("../js/engine/economy.js");

  const propias = (st) => S.provinceList.filter((p) => !p.isSea && st.provinces[p.id].owner === "MEX");
  const escena = (supplies) => {
    const st = newGame("GRL");
    for (const i in st.countries) if (i !== "GRL") st.countries[i].personality = "tortuga";
    for (const p of propias(st)) st.provinces[p.id].queue = null;
    Object.assign(st.countries.MEX.resources, { money: 1e6, supplies, fuel: 1e5, manpower: 1e5 });
    return st;
  };
  const obrasIndustria = (st) =>
    propias(st).filter((p) => st.provinces[p.id].queue?.type === "industria").length;
  const mantenimientoH = (st) => st.units
    .filter((u) => u.owner === "MEX")
    .reduce((s, u) => s + ((unitDef(u.type)?.cost.money || 5000) * C.UPKEEP_MONEY_AS_SUPPLIES) / 24, 0);

  {
    // Con suministro para pagar la obra pero no la reserva del ejército: antes
    // la regla "me falta suministro → construyo industria" disparaba justo aquí.
    const st0 = escena(0);
    const reserva = mantenimientoH(st0) * C.AI_SUPPLY_RESERVE_HOURS;
    const justo = buildingCost("industria", 0).supplies + reserva / 2;
    const st = escena(justo);
    aiTickAll(st);
    check("con el suministro por debajo de la reserva, el bot no levanta industria",
      obrasIndustria(st) === 0, `${obrasIndustria(st)} obras con ${Math.round(justo)} de suministro (reserva ${Math.round(reserva)})`);
  }
  {
    const st = escena(1e6);
    aiTickAll(st);
    check("con suministro de sobra, sí la levanta (es un lujo, no está prohibida)",
      obrasIndustria(st) > 0, `${obrasIndustria(st)} obras`);
  }
  {
    // Ahorrando para un carro, sin suministro ni combustible y con caja: lo
    // compra en el mercado en vez de quedarse esperando hasta que caduque el
    // ahorro y vuelva a la infantería.
    const st = escena(0);
    st.countries.MEX.resources.fuel = 0;
    st.units = st.units.filter((u) => u.owner !== "MEX"); // por debajo de su ejército objetivo
    spawnUnit(st, "MEX", "occ-1-infanteria", "mex-distrito-federal");
    st.countries.MEX.aiSaving = { cat: "mbt", until: Infinity };
    aiTickAll(st);
    const cola = propias(st).flatMap((p) => st.provinces[p.id].recruits || []);
    const carros = cola.filter((r) => unitDef(r.type)?.category === "mbt").length;
    check("ahorrando para un carro sin suministro, lo compra en el mercado y lo recluta",
      carros > 0, `${carros} carros en cola de ${cola.length} reclutas`);
  }
} catch (e) {
  check("suministro de los bots sin excepciones", false, e.stack);
}

// ---------- [14] Investigación de los bots ----------
section("[14] Los bots ahorran para investigar");
try {
  const { newGame, spawnUnit } = await import("../js/engine/state.js");
  const { aiTickAll } = await import("../js/engine/ai.js");
  const { personalityOf } = await import("../js/engine/state.js");

  const propias = (st) => S.provinceList.filter((p) => !p.isSea && st.provinces[p.id].owner === "MEX");
  const escena = (money, supplies) => {
    const st = newGame("GRL");
    for (const i in st.countries) if (i !== "GRL") st.countries[i].personality = "tortuga";
    for (const p of propias(st)) Object.assign(st.provinces[p.id], { queue: null, recruits: [] });
    Object.assign(st.countries.MEX.resources, { money, supplies, fuel: 1e5, manpower: 1e5 });
    return st;
  };
  const t2 = TIERS.find((t) => t.id === 2);
  {
    // Caja de sobra y suministro a cero: antes el bot no podía pagar y se
    // quedaba en los años 80; ahora compra lo que falta en el mercado.
    const st = escena(2e6, 0);
    aiTickAll(st);
    check("con caja y sin suministro, el bot compra lo que falta y empieza a investigar",
      st.countries.MEX.researchQueue?.tier === 2,
      `cola ${JSON.stringify(st.countries.MEX.researchQueue?.tier ?? null)}`);
  }
  {
    // Con el ejército ya al tamaño que busca, la caja no se va en obras que
    // pueden esperar: se guarda para el siguiente nivel.
    const ahorro = t2.researchCost.money * personalityOf({ countries: { MEX: { personality: "tortuga" } } }, "MEX").research;
    const st = escena(ahorro - 1000, 1e6);
    for (const p of propias(st)) st.provinces[p.id].buildings.aerobase = 0;
    for (let i = 0; i < 150; i++) spawnUnit(st, "MEX", "occ-1-infanteria", "mex-distrito-federal");
    aiTickAll(st);
    const obras = propias(st).map((p) => st.provinces[p.id].queue?.type).filter(Boolean);
    check("con el ejército cubierto, guarda la caja para investigar en vez de construir",
      obras.length === 0 && !st.countries.MEX.researchQueue,
      `obras: ${obras.join(", ") || "ninguna"} · caja ${Math.round(st.countries.MEX.resources.money)} de ${Math.round(ahorro)}`);
  }
} catch (e) {
  check("investigación de los bots sin excepciones", false, e.stack);
}

// ---------- [15] Escenarios ----------
section("[15] Escenarios: salida, objetivo y final (js/engine/scenario.js)");
try {
  const { S, spawnUnit, controller, atWar, unitDef, newGame, declareWar } = await import("../js/engine/state.js");
  const E = await import("../js/engine/scenario.js");
  const { aiRespondPeace } = await import("../js/engine/ai.js");
  const { tickCombat } = await import("../js/engine/combat.js");
  const { tick } = await import("../js/engine/sim.js");
  const cap = (iso) => S.land.find((p) => p.country === iso && p.capital).id;
  const toma = (st, iso, yo) => { for (const p of S.land) if (p.country === iso) st.provinces[p.id].occupier = yo; };

  {
    const mal = [];
    for (const [id, def] of Object.entries(E.SCENARIOS)) for (const iso of def.paises) {
      const st = E.newScenarioGame(id, iso, "normal");
      const p = E.scenarioProgress(st);
      if (!p || p.estado || !p.partes.length) mal.push(`${id}/${iso}: empieza ${p?.estado}`);
      if (st.units.some((u) => !unitDef(u.type) || !S.provinces.has(u.pos))) mal.push(`${id}/${iso}: tropa mal puesta`);
      for (const [a, b] of def.guerras || []) if (!atWar(st, a === "TU" ? iso : a, b === "TU" ? iso : b)) mal.push(`${id}: falta una guerra`);
      tick(st, 60);
      if (st.gameOver) mal.push(`${id}/${iso}: acaba en la primera hora`);
    }
    check("todos los escenarios arrancan con cada uno de sus países, sin estar ya resueltos", !mal.length, mal.join(" · ") || `${Object.keys(E.SCENARIOS).length} escenarios`);
  }
  {
    const st = E.newScenarioGame("centroamerica", "GTM");
    for (const x of ["SLV", "HND", "NIC"]) toma(st, x, "GTM");
    E.tickScenario(st);
    const antes = st.gameOver;
    const falta = E.scenarioProgress(st).partes.filter((p) => !p.ok).map((p) => p.iso).join();
    toma(st, "CRI", "GTM");
    E.tickScenario(st);
    check("controlar: gana al tener la última provincia y no antes", !antes && falta === "CRI" && st.gameOver?.win === true, `faltaba ${falta}`);
    const sigue = E.seguirTrasEscenario(st);
    tick(st, 60);
    check("tras ganar se puede seguir como campaña libre", sigue && !st.gameOver && !E.scenarioOf(st));
  }
  {
    const st = E.newScenarioGame("monroe", "USA");
    st.time = E.SCENARIOS.monroe.dias * 1440 - 1;
    E.tickScenario(st);
    const antes = st.gameOver;
    st.time += 2;
    E.tickScenario(st);
    check("se pierde al acabar el plazo, no antes", !antes && st.gameOver?.win === false && /plazo/.test(st.gameOver.motivo));
  }
  {
    const st = E.newScenarioGame("caracas", "VEN");
    const firme = !aiRespondPeace(st, "COL") && !aiRespondPeace(st, "BRA");
    const vuelta = JSON.parse(JSON.stringify(st));
    vuelta.time = E.SCENARIOS.caracas.dias * 1440;
    E.tickScenario(vuelta);
    st.provinces[cap("VEN")].occupier = "COL";
    E.tickScenario(st);
    check("aguantar: gana al llegar al plazo y pierde si cae la capital (y sobrevive a guardar)",
      vuelta.gameOver?.win === true && st.gameOver?.win === false, st.gameOver?.motivo);
    check("los invasores de Caracas no negocian la paz", firme);
  }
  {
    const a = E.newScenarioGame("carrera", "ARG"), b = E.newScenarioGame("carrera", "ARG");
    const epoca = a.units.filter((u) => (unitDef(u.type).tier ?? 1) === 2).length / a.units.length;
    a.countries.ARG.researchedTier = 3; E.tickScenario(a);
    b.countries.USA.researchedTier = 3; E.tickScenario(b);
    check("la carrera la gana el primero en investigar", a.gameOver?.win === true && b.gameOver?.win === false, `${b.gameOver?.motivo} · ejércitos de la época: ${Math.round(epoca * 100)} %`);
  }
  {
    const st = newGame("USA");
    st.units = [];
    declareWar(st, "USA", "CUB");
    spawnUnit(st, "USA", "occ-1-mbt", "cub-cuba");
    tickCombat(st, 5); tickCombat(st, 5);
    const avisos = st.log.filter((l) => /hace falta infantería/.test(l.msg)).length;
    const sinTomar = controller(st.provinces["cub-cuba"]) === "CUB";
    spawnUnit(st, "USA", "occ-1-infanteria", "cub-cuba");
    tickCombat(st, 5);
    check("unos carros solos no ocupan, y el juego lo avisa una sola vez",
      sinTomar && avisos === 1 && controller(st.provinces["cub-cuba"]) === "USA", `${avisos} aviso`);
  }
  {
    // Convoyes de Monroe: salen una sola vez, se ven, y la flota los puede cazar
    const { aBordo, isNaval, intelFor } = await import("../js/engine/state.js");
    const { orderAttack } = await import("../js/engine/movement.js");
    let st = E.newScenarioGame("monroe", "USA");
    st.units = st.units.filter((u) => ["USA", "CUB"].includes(u.owner)); // sin el resto del continente: más rápido
    st.time = 1440;
    E.tickScenario(st); E.tickScenario(st);
    const ids = st.scenario.convoyes[0].ids;
    const tropa = st.units.filter((u) => ids.includes(u.id));
    const avisos = st.events.filter((e) => e.type === "escenario").length;
    const visto = intelFor(st, "USA").strong.has(tropa[0].pos);
    st = JSON.parse(JSON.stringify(st));
    E.tickScenario(st);
    check("el convoy sale una sola vez, embarcado, a la vista, y no se repite al cargar",
      avisos === 1 && st.scenario.convoyes.length === 1 && tropa.every(aBordo) && visto, `${tropa.length} unidades`);
    const libre = E.convoyesEnMarcha(st)[0].min;
    const presa = st.units.find((u) => u.id === ids[0]);
    for (const u of st.units) if (u.owner === "USA" && isNaval(u.type)) orderAttack(st, u, presa);
    let contacto = false;
    while (st.time < 1440 * 2.5 && !contacto) {
      tick(st, 10);
      contacto = st.units.some((u) => u.owner === "USA" && isNaval(u.type) && !u.edgeLeft && st.units.some((x) => ids.includes(x.id) && !x.edgeLeft && x.pos === u.pos));
    }
    for (let i = 0; i < 60; i++) tick(st, 10);
    const tocado = st.units.filter((u) => ids.includes(u.id)).some((u) => u.hp < presa.hp || u.hp < 90) || st.units.filter((u) => ids.includes(u.id)).length < ids.length;
    check("la flota da alcance al convoy en alta mar y le hace daño", contacto && tocado, `travesía libre: ${Math.round(libre / 60)} h`);

    const b = E.newScenarioGame("monroe", "USA");
    const dinero = b.countries.USA.resources.money;
    toma(b, "CUB", "USA");
    b.time = 1440;
    E.tickScenario(b); E.tickScenario(b);
    check("tomar una capital trae fondos una vez, y a Cuba ya tomada no zarpa nadie",
      b.countries.USA.resources.money === dinero + 250000 && !b.scenario.convoyes?.length);
  }
} catch (e) {
  check("escenarios sin excepciones", false, e.stack);
}

// ---------- [16] Carga de combate por escuadrón ----------
section("[16] Carga de combate: misiones de fábrica, huecos y rearme (js/engine/air-combat.js)");
try {
  const { newGame, spawnUnit } = await import("../js/engine/state.js");
  const AC = await import("../js/engine/air-combat.js");
  const { AIR_LOADOUTS, AIR_CARGAS, AIR_WEAPONS } = await import("../js/data/air-combat-data.js");
  const suma = (armas) => Object.values(armas || {}).reduce((s, n) => s + n, 0);

  // --- Los datos, antes de tocar el motor ---
  {
    let malas = [];
    for (const [tipo, C2] of Object.entries(AIR_CARGAS)) {
      const L = AIR_LOADOUTS[tipo];
      if (!L) { malas.push(tipo + ": no existe en AIR_LOADOUTS"); continue; }
      const total = suma;
      if (total(L.armas) > C2.plazas) malas.push(tipo + ": la dotación de fábrica no cabe en sus huecos");
      for (const id of Object.keys(L.armas)) {
        if (!C2.compatibles.includes(id)) malas.push(tipo + ": " + id + " de fábrica y no está en compatibles");
      }
      for (const [k, armas] of Object.entries(C2.misiones)) {
        if (total(armas) > C2.plazas) malas.push(tipo + "/" + k + ": no cabe (" + total(armas) + " de " + C2.plazas + ")");
        for (const id of Object.keys(armas)) {
          if (!AIR_WEAPONS[id]) malas.push(tipo + "/" + k + ": arma inexistente " + id);
          else if (!C2.compatibles.includes(id)) malas.push(tipo + "/" + k + ": " + id + " no es compatible");
        }
      }
    }
    check("toda misión de fábrica cabe en sus huecos y solo usa armas compatibles",
      malas.length === 0, malas.slice(0, 3).join(" | ") || `${Object.keys(AIR_CARGAS).length} aparatos revisados`);
  }
  {
    // El bombardero no se defiende solo: ninguna de sus misiones lleva aire-aire.
    const bombas = Object.keys(AIR_CARGAS).filter((t) => t.includes("bombardero"));
    const conAA = bombas.filter((t) =>
      Object.values(AIR_CARGAS[t].misiones).some((a) => Object.keys(a).some((id) => AIR_WEAPONS[id]?.tipo === "aa")));
    check("ningún bombardero tiene misión con misiles aire-aire: se escolta, no se defiende",
      conAA.length === 0, `${bombas.length} bombarderos`);
    // Y el furtivo solo cuelga lo que le cabe dentro: nada de romperle la firma.
    // Un furtivo no tiene ni un hueco POR FUERA: sus plazas son exactamente las de
    // la bahía interna, las mismas que ocupa su dotación de fábrica. Si algún día
    // se le dan más, hay que cobrarle la firma radar con `porFuera` (como al LRASM
    // del F-35: ver firmaDe).
    const furtivos = Object.keys(AIR_CARGAS).filter((t) => (AIR_LOADOUTS[t].rcs || 0) >= 0.6);
    const conCuelgue = furtivos.filter((t) => AIR_CARGAS[t].plazas > suma(AIR_LOADOUTS[t].armas));
    check("ningún furtivo tiene huecos de sobra para colgar nada por fuera",
      furtivos.length >= 3 && conCuelgue.length === 0,
      conCuelgue.length ? conCuelgue.join(", ") : furtivos.length + " furtivos revisados");
  }

  // --- El motor ---
  const BASE = "mex-oaxaca";
  const escena = () => {
    const st = newGame("MEX");
    st.provinces[BASE].buildings.aerobase = 1;
    return st;
  };

  {
    const st = escena();
    const caza = spawnUnit(st, "MEX", "occ-2-caza", BASE);
    const fabrica = { ...AC.unitArmas(caza) };
    check("sin tocar nada, el escuadrón vuela con la dotación de su modelo",
      JSON.stringify(fabrica) === JSON.stringify(AIR_LOADOUTS["occ-2-caza"].armas) && AC.cargaMision(caza) === "mixta");

    const r = AC.setCarga(st, caza, "aire");
    check("montar la misión antiaérea deja solo misiles aire-aire",
      r.ok && Object.keys(AC.unitArmas(caza)).every((id) => AIR_WEAPONS[id].tipo === "aa"),
      r.msg || Object.keys(AC.unitArmas(caza)).join(" "));

    // Los raíles de lo que ENTRA arrancan vacíos; lo que ya estaba puesto se queda.
    const ammo = AC.ensureAmmo(caza);
    check("al cambiar de carga, lo que ya estaba cargado se conserva y lo nuevo entra a cero",
      ammo.aim120 === AIR_LOADOUTS["occ-2-caza"].armas.aim120 && ammo.aim9x === 2 && suma(ammo) < suma(AC.unitArmas(caza)),
      JSON.stringify(ammo));

    // El rearme llena los huecos nuevos, misil a misil y cobrando
    const antes = st.countries.MEX.resources.money;
    for (let i = 0; i < 400; i++) AC.tickRearm(st, 10);
    const lleno = AC.airWeapons(caza).every((x) => x.left === x.total);
    check("el rearme en base propia llena la carga nueva y la paga",
      lleno && st.countries.MEX.resources.money < antes,
      `gastado ${antes - st.countries.MEX.resources.money} $`);

    // Y volver a fábrica no deja rastro en el guardado
    AC.setCarga(st, caza, "mixta");
    check("volver a la carga de fábrica no guarda nada en la ficha", !caza.carga);
  }
  {
    // Lo que el jugador NO puede hacer
    const st = escena();
    const caza = spawnUnit(st, "MEX", "occ-2-caza", BASE);
    const plazas = AIR_CARGAS["occ-2-caza"].plazas;
    check("no caben más disparos que huecos", !AC.setCarga(st, caza, "propia", { aim120: plazas + 1 }).ok);
    check("no se puede colgar un arma que ese aparato no lleva", !AC.setCarga(st, caza, "propia", { r73: 2 }).ok);
    check("la carga no puede quedarse vacía", !AC.setCarga(st, caza, "propia", {}).ok);
    check("un F/A-18 no hace una misión que no tiene", !AC.setCarga(st, caza, "inventada").ok);

    const f35 = spawnUnit(st, "MEX", "occ-3-caza-f35", BASE);
    check("el F-35 no puede colgar un HARM por fuera", !AC.setCarga(st, f35, "propia", { agm88: 2 }).ok);

    const heli = spawnUnit(st, "MEX", "occ-2-helicoptero", BASE);
    check("un aparato de un arma sola no tiene carga que elegir",
      !AC.cargaDef("occ-2-helicoptero") && !AC.setCarga(st, heli, "aire").ok);

    // Fuera de una base no se rearma, así que tampoco se cambia la carga
    const suelto = spawnUnit(st, "MEX", "occ-2-caza", "mex-chiapas");
    const r = AC.setCarga(st, suelto, "aire");
    check("sin base aérea debajo, la carga no se toca", !r.ok, r.msg);
  }
  {
    // La carga manda en TODO el motor, no solo en la ficha: un caza cargado de
    // aire-aire deja de tener alcance contra tierra.
    const st = escena();
    const caza = spawnUnit(st, "MEX", "occ-2-caza", BASE);
    const conMixta = AC.groundContacts(st, caza).length >= 0; // no debe reventar
    AC.setCarga(st, caza, "aire");
    for (let i = 0; i < 400; i++) AC.tickRearm(st, 10);
    const armas = AC.airWeapons(caza);
    check("con la misión antiaérea montada, el escuadrón no tiene ni un arma aire-suelo",
      conMixta && armas.length > 0 && !armas.some((x) => x.weapon.tipo === "as"),
      armas.map((x) => x.weapon.nombre).join(", "));
    check("y el panel de armamento enseña la carga de la FICHA, no la del modelo",
      armas.length === Object.keys(AIR_CARGAS["occ-2-caza"].misiones.aire).length);
  }
} catch (e) {
  check("carga de combate sin excepciones", false, e.stack);
}

// ---------- Fallos de fondo cazados con tools/soak.mjs (v1.41) ----------
console.log("\n== Fallos de fondo (v1.41) ==");
try {
  const { newGame, spawnUnit, declareWar, controller, repararGuardado } = await import("../js/engine/state.js");
  const { economyHour } = await import("../js/engine/economy.js");
  const { findPath } = await import("../js/engine/movement.js");
  const { tick } = await import("../js/engine/sim.js");

  {
    const st = newGame("BRA");
    const r = st.countries.BRA.resources, antes = { ...r };
    economyHour(st);
    check("el mantenimiento se cobra una vez: entra lo que dice la barra",
      ["supplies", "fuel"].every((k) => Math.abs(r[k] - antes[k] - st.flow.BRA[k]) < 0.01),
      `${(r.supplies - antes.supplies).toFixed(1)} contra ${st.flow.BRA.supplies.toFixed(1)}`);
  }
  {
    // Argentina toma una provincia brasileña vacía y Brasil la recupera
    const st = newGame("BRA");
    st.units = [];
    declareWar(st, "BRA", "ARG");
    const pid = S.land.find((p) => p.country === "BRA" && !p.isSea).id;
    const ps = st.provinces[pid];
    ps.recruits = [{ kind: "unit", type: "eur-1-infanteria", minutesLeft: 3000, total: 3000 }];
    const inv = spawnUnit(st, "ARG", "occ-1-infanteria", pid);
    tick(st, 1);
    check("al tomar la provincia se pierde lo que se reclutaba en ella", controller(ps) === "ARG" && ps.recruits.length === 0);
    ps.queue = { kind: "annex", minutesLeft: 3000, total: 3000 };
    st.units = st.units.filter((u) => u.id !== inv.id);
    spawnUnit(st, "BRA", "eur-1-infanteria", pid);
    tick(st, 1);
    check("al recuperarla vuelve a ser suya, sin quedar ocupada por su dueño", controller(ps) === "BRA" && ps.occupier === null);
    check("y la anexión que pagó el otro no la hereda nadie", ps.queue === null);
  }
  {
    const st = newGame("BRA");
    const costa = S.land.find((p) => !p.isSea && p.country === "BRA" && (S.edges.get(p.id) || []).some((e) => S.provinces.get(e.to)?.isSea)).id;
    const barco = spawnUnit(st, "BRA", "eur-1-corbeta", costa);
    st.provinces[costa].occupier = "BRA";
    st.countries.URY.eliminated = true;
    repararGuardado(st);
    check("un guardado viejo se arregla al cargar: barco al agua, provincia libre y sin tropa de eliminados",
      S.provinces.get(barco.pos)?.isSea && st.provinces[costa].occupier === null && !st.units.some((u) => u.owner === "URY"));
  }
  {
    const st = newGame("BRA");
    const u = spawnUnit(st, "BRA", "eur-1-infanteria", S.land.find((p) => p.country === "BRA").id);
    const lejos = S.land.filter((p) => p.country === "CAN");
    const t = performance.now();
    const rutas = lejos.map((p) => findPath(st, u, p.id));
    const ms = (performance.now() - t) / lejos.length;
    check("un destino neutral se descarta sin recorrer el mapa entero", rutas.every((x) => x === null) && ms < 5, `${ms.toFixed(2)} ms por ruta`);
  }
} catch (e) {
  check("fallos de fondo sin excepciones", false, e.stack);
}

// ---------- Resumen ----------
console.log(`\n=============================================`);
console.log(`RESULTADO: ${passCount} PASS · ${failCount} FAIL${warnCount ? ` · ${warnCount} avisos informativos` : ""}`);
if (failCount) {
  console.log("FALLOS:");
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("OK: todas las aserciones obligatorias pasan.");

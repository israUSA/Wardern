// =====================================================================
// Banco de pruebas NAVAL de Wardern.
//   node tools/test-naval.mjs
//
// Hermano de tools/test-variants.mjs, que cubre tierra y aire. Este no existía,
// y su ausencia se notó: el abanico de vida por buque (portaviones 450, corbeta
// 90) y la ventaja de doctrina se metieron sin nada que los midiera, y al
// medirlos por fin resultó que Oriente ganaba el 98 % de las batallas de flota
// justo cuando se quería lo contrario.
//
// Réplica EXACTA de la fórmula de combate de js/engine/combat.js: importa las
// constantes reales y las fichas reales, no reimplementa nada de memoria.
//
// Secciones:
//   [1] Schema de las 54 variantes navales
//   [2] Vida: escalado por tier y margen de doctrina
//   [3] Triángulo naval (quién gana a quién)
//   [4] Competitividad entre doctrinas
//   [5] Defensa antiaérea de los buques (NAVAL_AA)
//   [6] Los aviones contra los buques: furtividad e intercepción
//   [7] IA naval: quién recluta barcos, el carácter Almirante y la maniobra
//   [8] Desembarcos de la IA: planear, reunir, embarcar, navegar, cancelar
// Sale con código 1 si alguna aserción obligatoria falla.
// =====================================================================
import * as C from "../js/data/constants.js";
import { NAVAL_UNITS, NAVAL_CATEGORIES, SEALIFT_CATEGORY } from "../js/data/naval-data.js";
import { NAVAL_AA, AIR_WEAPONS, AIR_LOADOUTS } from "../js/data/air-combat-data.js";
import { unitDef } from "../js/engine/state.js";
import { navalAA, navalAAPk } from "../js/engine/air-combat.js";

// El transporte ya no se recluta, pero sus fichas siguen: son el perfil con el
// que pelea la tropa embarcada, y su balance se comprueba igual que el resto.
const CLASES = [...NAVAL_CATEGORIES.filter((c) => c.id !== "suministro"), SEALIFT_CATEGORY].map((c) => c.id);
const SUPERFICIE = ["corbeta", "fragata", "destructor", "portaviones", "transporte"];
const id = (doc, tier, cat) => `${doc}-${tier}-${cat}`;

// ---------- Reportero ----------
let passCount = 0, failCount = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) { passCount++; console.log(`  PASS  ${name}${detail ? ` — ${detail}` : ""}`); }
  else { failCount++; failures.push(name); console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`); }
  return ok;
}
function info(name, detail) { console.log(`  ....  ${name}${detail ? ` — ${detail}` : ""}`); }
function section(t) { console.log(`\n=== ${t} ===`); }

// ---------- Réplica de tickCombat (js/engine/combat.js) ----------
function vetLevel(u) {
  let lv = 0;
  for (const th of C.VET_LEVELS) if ((u.exp || 0) >= th) lv++;
  return lv;
}

// El mar no tiene terreno ni fortalezas: la batalla naval es la fórmula desnuda,
// sin bonificadores de provincia. Eso hace el banco naval más limpio que el
// terrestre — lo que mide es el roster, sin ruido.
function battle(sideA, sideB, maxTicks = 8000) {
  const units = [];
  let nid = 1;
  const mk = (owner, type) => {
    const def = unitDef(type);
    if (!def) throw new Error(`unitDef(${type}) es null`);
    const hpMax = def.hp || 100;
    units.push({ id: nid++, owner, type, def, hpMax, hp: hpMax, morale: 1, exp: 0, fuera: null });
  };
  sideA.forEach((t) => mk("A", t));
  sideB.forEach((t) => mk("B", t));
  const dead = new Set();
  let ticks = 0;

  for (ticks = 1; ticks <= maxTicks; ticks++) {
    const fighting = units.filter((u) => !u.fuera && !dead.has(u.id));
    if (new Set(fighting.map((u) => u.owner)).size < 2) break;
    const overstack = fighting.length > C.OVERSTACK_FREE
      ? Math.max(0.4, 1 - C.OVERSTACK_PENALTY * (fighting.length - C.OVERSTACK_FREE))
      : 1;

    const dmgMap = new Map();
    for (const u of fighting) {
      if (dead.has(u.id)) continue;
      const enemies = fighting.filter((e) => e.owner !== u.owner && !dead.has(e.id));
      if (!enemies.length) continue;
      const target = Math.random() < 0.65
        ? enemies.reduce((b, e) => (u.def.attack[e.def.category] > u.def.attack[b.def.category] ? e : b), enemies[0])
        : enemies[Math.floor(Math.random() * enemies.length)];
      const A = u.def, T = target.def;
      const defVal = T.defense[A.category] * (1 + vetLevel(target) * C.VET_BONUS_PER_LEVEL);
      let dmg = (A.attack[T.category] || 0) * (u.hp / u.hpMax) * u.morale * overstack
        * (1 + vetLevel(u) * C.VET_BONUS_PER_LEVEL) * C.COMBAT_SCALE;
      dmg *= C.DEF_SOFTENER / (C.DEF_SOFTENER + defVal);
      if (u.hp > 0) u.exp = Math.min(C.VET_EXP_MAX, (u.exp || 0) + dmg * C.VET_EXP_PER_DAMAGE);
      dmgMap.set(target, (dmgMap.get(target) || 0) + dmg);
    }
    for (const [u, dmg] of dmgMap) {
      u.hp -= dmg;
      u.morale = Math.max(0, u.morale - (dmg / u.hpMax) * 100 * C.MORALE_HIT);
      if (u.hp <= 0) dead.add(u.id);
    }
    for (const u of fighting) {
      if (dead.has(u.id) || u.fuera) continue;
      if (!fighting.some((e) => e.owner !== u.owner && !dead.has(e.id))) continue;
      if ((u.hp / u.hpMax) * 100 < C.RETREAT_HP || u.morale < C.RETREAT_MORALE) u.fuera = "retirada";
    }
  }

  const vivos = (s) => units.filter((u) => u.owner === s && !dead.has(u.id) && !u.fuera);
  // Vida final en PORCENTAJE medio: con un abanico de 90 a 495 HP, la suma bruta
  // no compara nada. "Gana con el 60 % de vida" sí significa lo mismo para una
  // corbeta que para un portaviones.
  const pct = (s) => {
    const a = vivos(s);
    return a.length ? (a.reduce((x, u) => x + u.hp / u.hpMax, 0) / a.length) * 100 : 0;
  };
  const pA = pct("A"), pB = pct("B");
  return { winner: pA > 0 && pB <= 0 ? "A" : pB > 0 && pA <= 0 ? "B" : "draw", pA, pB, ticks };
}

// Monte Carlo: el objetivo se elige al azar el 35 % de las veces, así que un solo
// combate no dice nada.
function mc(sideA, sideB, n = 60) {
  let wA = 0, wB = 0, draw = 0, hpA = 0;
  for (let i = 0; i < n; i++) {
    const r = battle(sideA, sideB);
    if (r.winner === "A") { wA++; hpA += r.pA; }
    else if (r.winner === "B") wB++;
    else draw++;
  }
  return { wA, wB, draw, n, hpA: wA ? hpA / wA : 0 };
}

// ---------------------------------------------------------------------
section("[1] Schema de las 54 variantes navales");
{
  const bad = [];
  let n = 0;
  for (const doc of ["occ", "ori", "eur"]) {
    for (let t = 1; t <= 3; t++) {
      for (const cat of CLASES) {
        const v = NAVAL_UNITS[id(doc, t, cat)];
        n++;
        if (!v) { bad.push(`falta ${id(doc, t, cat)}`); continue; }
        const errs = [];
        for (const f of ["name", "icon", "cost", "buildHours", "hp", "speed", "attack", "defense", "minPortLevel"]) {
          if (v[f] === undefined) errs.push(`falta ${f}`);
        }
        if (!Number.isFinite(v.hp) || v.hp <= 0) errs.push("hp inválido");
        if (!(v.speed > 0)) errs.push("speed");
        if (v.minPortLevel !== t) errs.push(`minPortLevel ${v.minPortLevel} ≠ tier ${t}`);
        // Las 16 claves: 10 terrestres/aéreas + 6 navales
        for (const m of ["attack", "defense"]) {
          if (Object.keys(v[m]).length !== 16) errs.push(`${m} no tiene 16 claves`);
        }
        if (errs.length) bad.push(`${v.id}: ${errs.join(", ")}`);
      }
    }
  }
  check("las 54 variantes navales existen y tienen campos completos", bad.length === 0 && n === 54, bad.slice(0, 3).join(" | ") || `${n} variantes`);

  // Costes idénticos entre doctrinas: es la simetría que declara docs/NAVAL.md
  const costBad = [];
  for (let t = 1; t <= 3; t++) {
    for (const cat of CLASES) {
      const o = NAVAL_UNITS[id("occ", t, cat)], r = NAVAL_UNITS[id("ori", t, cat)], e = NAVAL_UNITS[id("eur", t, cat)];
      for (const k of ["money", "supplies", "manpower", "fuel"]) {
        if (o.cost[k] !== r.cost[k] || o.cost[k] !== e.cost[k]) costBad.push(`${cat} t${t}.${k}`);
      }
    }
  }
  check("costes idénticos entre doctrinas (simetría declarada)", costBad.length === 0, costBad.slice(0, 3).join(" | "));
}

// ---------------------------------------------------------------------
section("[2] Vida: escalado por tier y margen de doctrina");
{
  const noMono = [];
  for (const doc of ["occ", "ori", "eur"]) {
    for (const cat of CLASES) {
      const h = [1, 2, 3].map((t) => NAVAL_UNITS[id(doc, t, cat)].hp);
      if (!(h[0] < h[1] && h[1] < h[2])) noMono.push(`${doc}-${cat}: ${h.join("/")}`);
    }
  }
  check("la vida crece estrictamente con el tier en las 18 series", noMono.length === 0, noMono.slice(0, 3).join(" | "));

  // El abanico por desplazamiento es la razón de ser de todo esto: si se
  // aplanara, volveríamos al portaviones que encaja lo mismo que una corbeta.
  const port = NAVAL_UNITS[id("occ", 2, "portaviones")].hp;
  const corb = NAVAL_UNITS[id("occ", 2, "corbeta")].hp;
  check("el portaviones aguanta al menos 4× lo que una corbeta", port / corb >= 4, `${port} vs ${corb} = ×${(port / corb).toFixed(1)}`);

  const ordenEsperado = ["portaviones", "destructor", "transporte", "fragata", "submarino", "corbeta"];
  const orden = [...CLASES].sort((a, b) => NAVAL_UNITS[id("occ", 2, b)].hp - NAVAL_UNITS[id("occ", 2, a)].hp);
  check("orden de vida por desplazamiento", orden.join(">") === ordenEsperado.join(">"), orden.join(" > "));

  // Occidente aguanta más en superficie; Oriente, solo en el submarino.
  const supBad = SUPERFICIE.filter((c) => NAVAL_UNITS[id("occ", 2, c)].hp <= NAVAL_UNITS[id("ori", 2, c)].hp);
  check("Occidente tiene más vida en las 5 clases de superficie", supBad.length === 0, supBad.join(", "));
  const so = NAVAL_UNITS[id("occ", 2, "submarino")].hp, sr = NAVAL_UNITS[id("ori", 2, "submarino")].hp;
  check("el submarino ORIENTAL tiene más vida que el occidental", sr > so, `ori ${sr} vs occ ${so}`);

  // El margen no puede dispararse: medido, por encima del 4 % la flota
  // occidental gana el 100 % de las batallas y deja de haber partida.
  const margenes = SUPERFICIE.map((c) => NAVAL_UNITS[id("occ", 2, c)].hp / NAVAL_UNITS[id("ori", 2, c)].hp);
  const peor = Math.max(...margenes);
  check("el margen de vida occidental no pasa del 4 %", peor <= 1.04, `máximo ×${peor.toFixed(3)}`);
}

// ---------------------------------------------------------------------
section("[3] Triángulo naval (duelos 1v1, t2 occidental)");
{
  const duelo = (a, b) => {
    const r = mc([id("occ", 2, a)], [id("occ", 2, b)], 40);
    return { gana: r.wA > r.wB ? a : r.wB > r.wA ? b : "empate", r };
  };
  const reglas = [
    ["destructor", "corbeta", "el destructor barre a la corbeta"],
    ["destructor", "fragata", "el destructor gana a la fragata"],
    ["destructor", "submarino", "el destructor caza al submarino"],
    ["destructor", "transporte", "el destructor hunde al transporte"],
    ["submarino", "portaviones", "el submarino hunde al portaviones"],
    ["fragata", "corbeta", "la fragata gana a la corbeta"],
    ["fragata", "transporte", "la fragata hunde al transporte"],
    ["portaviones", "transporte", "el portaviones hunde al transporte"],
  ];
  for (const [a, b, label] of reglas) {
    const d = duelo(a, b);
    check(label, d.gana === a, `${d.r.wA}-${d.r.wB} de ${d.r.n}`);
  }
  // Informativo: el resto de la matriz, para ver el mapa completo sin asertar
  for (const [a, b] of [["corbeta", "submarino"], ["portaviones", "destructor"], ["portaviones", "fragata"]]) {
    const d = duelo(a, b);
    info(`${a} vs ${b}`, `gana ${d.gana} (${d.r.wA}-${d.r.wB})`);
  }
}

// ---------------------------------------------------------------------
section("[4] Competitividad entre doctrinas");
{
  const porClase = CLASES.map((c) => {
    const r = mc([id("occ", 2, c)], [id("ori", 2, c)], 40);
    return { c, occ: r.wA, ori: r.wB };
  });
  const occGana = porClase.filter((x) => x.occ > x.ori).map((x) => x.c);
  const oriGana = porClase.filter((x) => x.ori > x.occ).map((x) => x.c);
  info("duelos espejo por clase", porClase.map((x) => `${x.c} ${x.occ}-${x.ori}`).join(" · "));

  check("Occidente domina la superficie (gana al menos 4 de las 5 clases)",
    SUPERFICIE.filter((c) => occGana.includes(c)).length >= 4,
    `gana ${occGana.join(", ") || "ninguna"}`);
  check("Oriente conserva el submarino como su clase", oriGana.includes("submarino"),
    `Oriente gana ${oriGana.join(", ") || "ninguna"}`);

  // La prueba que de verdad importa: una flota completa contra otra. Si una
  // doctrina gana siempre, no hay partida naval. La flota lleva submarino a
  // propósito — sin él se mide solo la superficie, que es el terreno occidental.
  const flota = (p) => [id(p, 2, "destructor"), id(p, 2, "destructor"), id(p, 2, "fragata"), id(p, 2, "submarino"), id(p, 2, "portaviones")];
  // 400 muestras, no 120. Con 120 la estimación oscilaba entre el 26 % y el 37 %
  // en tandas consecutivas —medido— y de vez en cuando cruzaba el límite inferior
  // de la banda, así que el banco fallaba sin que nada hubiera cambiado. Un banco
  // que falla al azar es peor que no tenerlo: enseña a ignorarlo.
  const f = mc(flota("occ"), flota("ori"), 400);
  for (const rival of ["occ", "ori"]) for (const t of [1, 2, 3]) {
    const fl = (p) => ["destructor", "destructor", "fragata", "submarino", "portaviones"].map((c) => id(p, t, c));
    const m = mc(fl("eur"), fl(rival), 200), pct = Math.round((m.wA / m.n) * 100);
    check(`flota europea vs ${rival} t${t} competitiva (20-80 %)`, pct >= 20 && pct <= 80, `europea gana ${pct}%`);
  }
  const oriPct = Math.round((f.wB / f.n) * 100);
  check("flota mixta competitiva (oriental gana entre el 20 % y el 80 %)",
    oriPct >= 20 && oriPct <= 80, `oriental gana ${oriPct}% (occ ${f.wA}, empates ${f.draw})`);
}

// ---------------------------------------------------------------------
section("[5] Defensa antiaérea de los buques");
{
  // El submarino no dispara a aeronaves. Es su gran vulnerabilidad y el motivo
  // de que exista la aviación antisubmarina: si esto deja de ser cero, esa
  // pieza del diseño desaparece sin que nadie se entere.
  const subs = [1, 2, 3].flatMap((t) => ["occ", "ori"].map((d) => id(d, t, "submarino")));
  check("el submarino NO tiene defensa antiaérea en ninguna variante",
    subs.every((s) => navalAA(s) === null), subs.filter((s) => navalAA(s)).join(", "));

  const noMono = [];
  for (const doc of ["occ", "ori", "eur"]) {
    for (const cat of CLASES.filter((c) => c !== "submarino")) {
      const km = [1, 2, 3].map((t) => NAVAL_AA[id(doc, t, cat)].km);
      const pk = [1, 2, 3].map((t) => NAVAL_AA[id(doc, t, cat)].pk);
      if (!(km[0] < km[1] && km[1] < km[2])) noMono.push(`km ${doc}-${cat}: ${km.join("/")}`);
      if (!(pk[0] < pk[1] && pk[1] < pk[2])) noMono.push(`pk ${doc}-${cat}: ${pk.join("/")}`);
    }
  }
  check("alcance y acierto crecen con el tier", noMono.length === 0, noMono.slice(0, 3).join(" | "));

  const dest = NAVAL_AA[id("occ", 2, "destructor")];
  const otras = CLASES.filter((c) => c !== "destructor" && c !== "submarino");
  check("el destructor es el mejor paraguas antiaéreo de la flota",
    otras.every((c) => NAVAL_AA[id("occ", 2, c)].km < dest.km),
    `destructor ${dest.km} km · ${otras.map((c) => `${c} ${NAVAL_AA[id("occ", 2, c)].km}`).join(", ")}`);

  // El portaviones se defiende POCO solo: es la lección central del sistema.
  const port = NAVAL_AA[id("occ", 2, "portaviones")];
  check("el portaviones se defiende poco solo (menos de un tercio del destructor)",
    port.km < dest.km / 3, `${port.km} km frente a ${dest.km} km`);

  // Doctrina: Occidente acierta más (Aegis), Oriente llega más lejos (S-300F)
  const pkBad = [], kmBad = [];
  for (const cat of CLASES.filter((c) => c !== "submarino")) {
    if (NAVAL_AA[id("occ", 2, cat)].pk <= NAVAL_AA[id("ori", 2, cat)].pk) pkBad.push(cat);
    if (NAVAL_AA[id("ori", 2, cat)].km <= NAVAL_AA[id("occ", 2, cat)].km) kmBad.push(cat);
  }
  check("Occidente acierta más con su antiaéreo naval (Aegis)", pkBad.length === 0, pkBad.join(", "));
  check("Oriente llega más lejos con el suyo (S-300F)", kmBad.length === 0, kmBad.join(", "));

  const fuera = Object.entries(NAVAL_AA).filter(([, a]) => a.pk > 0.85 || a.ciws > 0.85 || a.pk < 0 || a.ciws < 0);
  check("ningún buque supera el tope del 85 % de acierto ni de intercepción", fuera.length === 0, fuera.slice(0, 3).map(([k]) => k).join(", "));
}

// ---------------------------------------------------------------------
section("[6] Los aviones contra los buques");
{
  // Sin esto el sistema entero es inerte: hasta v1.6 NINGÚN arma aire-suelo
  // llevaba categorías navales y un avión no podía atacar a un barco.
  const antibuque = Object.values(AIR_WEAPONS).filter(
    (w) => w.tipo === "as" && w.clases?.some((c) => CLASES.includes(c))
  );
  check("hay armas aire-suelo capaces de atacar buques", antibuque.length >= 6, `${antibuque.length} armas`);

  const pesadas = ["gbu", "kab", "agm65", "kh25"];
  const flotan = CLASES.filter((c) => c !== "submarino");
  check("las bombas pesadas y los Maverick alcanzan cualquier casco que flote",
    pesadas.every((k) => flotan.every((c) => AIR_WEAPONS[k].clases.includes(c))),
    pesadas.filter((k) => !flotan.every((c) => AIR_WEAPONS[k].clases.includes(c))).join(", "));
  check("al submarino, desde el aire, solo le llega un torpedo",
    antibuque.filter((w) => w.clases.includes("submarino")).map((w) => w.id).sort().join() === "apr2,mk54,mu90");

  const ligeras = ["tow", "shturm"];
  check("el anticarro ligero de helicóptero NO hunde un destructor",
    ligeras.every((k) => !AIR_WEAPONS[k].clases.includes("destructor")),
    ligeras.filter((k) => AIR_WEAPONS[k].clases.includes("destructor")).join(", "));

  // La furtividad es la llave del grupo de combate: el orden de vulnerabilidad
  // tiene que respetar la firma radar de cada aparato.
  const buque = { type: id("occ", 2, "destructor") };
  const pk = (a) => navalAAPk(buque, { type: a });
  const orden = [
    ["occ-1-bombardero", "B-52G"],
    ["occ-2-caza", "F/A-18E"],
    ["occ-3-caza-f35", "F-35A"],
    ["occ-2-bombardero", "B-2 Spirit"],
    ["occ-3-bombardero", "B-21 Raider"],
    ["occ-3-drone-rq190", "RQ-190"],
  ];
  const pks = orden.map(([t, n]) => ({ n, p: pk(t) }));
  info("acierto del destructor t2 contra cada aparato", pks.map((x) => `${x.n} ${Math.round(x.p * 100)}%`).join(" · "));
  let decreciente = true;
  for (let i = 1; i < pks.length; i++) if (pks[i].p > pks[i - 1].p) decreciente = false;
  check("cuanto más furtivo, menos le acierta el buque", decreciente,
    pks.map((x) => `${x.n} ${Math.round(x.p * 100)}%`).join(" > "));

  check("un bombardero furtivo es al menos 3× más difícil de tocar que uno normal",
    pk("occ-1-bombardero") / pk("occ-3-bombardero") >= 3,
    `B-52 ${Math.round(pk("occ-1-bombardero") * 100)}% vs B-21 ${Math.round(pk("occ-3-bombardero") * 100)}%`);

  // Contra un aparato sin furtividad, el pk es el del buque tal cual.
  const base = NAVAL_AA[buque.type].pk;
  check("sin furtividad, el buque dispara con su probabilidad íntegra",
    Math.abs(pk("occ-1-bombardero") - base) < 1e-9, `${pk("occ-1-bombardero").toFixed(3)} vs ${base}`);
}

// ---------------------------------------------------------------------
section("[7] IA naval (js/engine/ai-naval.js, docs/IA.md §Marina)");
{
  const { MAP } = await import("../js/data/map-data.js");
  const { COUNTRIES } = await import("../js/data/countries-data.js");
  const { initStatic, newGame, spawnUnit, isCoastalCountry, declareWar, intelFor, S } =
    await import("../js/engine/state.js");
  const { PERSONALITIES, rollPersonality } = await import("../js/data/personalities-data.js");
  const AN = await import("../js/engine/ai-naval.js");
  const { battleSet } = await import("../js/engine/combat.js");
  const { aiTickAll } = await import("../js/engine/ai.js");
  initStatic(MAP, COUNTRIES);

  // --- quién tiene costa ---
  const sinCosta = Object.keys(COUNTRIES).filter((i) => !isCoastalCountry(i)).sort();
  check("los países sin salida al mar son exactamente Bolivia y Paraguay",
    sinCosta.join(",") === "BOL,PRY", sinCosta.join(","));

  // --- el sorteo del carácter ---
  let alm = 0;
  for (let i = 0; i < 5000; i++) if (rollPersonality(false) === "almirante") alm++;
  check("un país sin costa NUNCA saca el carácter Almirante (5.000 sorteos)", alm === 0, `${alm}`);
  alm = 0;
  for (let i = 0; i < 5000; i++) if (rollPersonality(true) === "almirante") alm++;
  const esperado = PERSONALITIES.almirante.weight /
    Object.values(PERSONALITIES).reduce((a, p) => a + p.weight, 0);
  check("un país con costa lo saca en la proporción de su peso",
    Math.abs(alm / 5000 - esperado) < 0.03,
    `${(alm / 50).toFixed(1)} % (esperado ${(esperado * 100).toFixed(1)} %)`);
  let malos = 0;
  for (let g = 0; g < 30; g++) {
    const st = newGame("GRL");
    for (const i of sinCosta) if (st.countries[i].personality === "almirante") malos++;
  }
  check("en 30 partidas nuevas, Bolivia y Paraguay no son almirantes nunca", malos === 0, `${malos}`);

  // --- reclutamiento ---
  const rico = (st, iso) => Object.assign(st.countries[iso].resources,
    { money: 2e6, supplies: 2e5, fuel: 2e5, manpower: 2e5 });
  const conPuerto = (st, iso) => {
    const p = AN.coastalProvinces(st, iso)[0];
    st.provinces[p.id].buildings.puerto = 1;
    return p;
  };
  // navy = 1: el intento de barco se hace en cada llamada, sin dado
  const siempre = (base, extra = {}) => ({ ...base, navy: 1, ...extra });
  const enGrada = (st) => Object.values(st.provinces).flatMap((p) => p.recruits || []).filter((r) => r.kind === "naval");
  const celdaDe = (pid) => (S.edges.get(pid) || []).map((e) => e.to).find((t) => S.provinces.get(t)?.isSea);

  {
    const st = newGame("GRL");
    rico(st, "BOL");
    let n = 0;
    for (let i = 0; i < 50; i++) if (AN.aiNavalRecruit(st, "BOL", siempre(PERSONALITIES.almirante), 10)) n++;
    check("un país sin costa no recluta barcos aunque le sobre de todo",
      n === 0 && AN.navalBase(st, "BOL") === null, `${n} barcos, base naval ${AN.navalBase(st, "BOL")}`);
  }
  {
    const st = newGame("GRL");
    rico(st, "MEX");
    conPuerto(st, "MEX");
    const ok = AN.aiNavalRecruit(st, "MEX", siempre(PERSONALITIES.almirante), 30);
    check("un país con costa y puerto recluta barcos", ok && enGrada(st).length === 1,
      `en grada: ${enGrada(st).map((r) => r.type).join(",")}`);
    const sin = { ...PERSONALITIES.almirante, navy: 0 };
    let n = 0;
    for (let i = 0; i < 50; i++) if (AN.aiNavalRecruit(st, "MEX", sin, 30)) n++;
    check("con navy = 0 no recluta ni un barco", n === 0, `${n}`);
  }
  {
    const st = newGame("GRL");
    rico(st, "MEX");
    const p = conPuerto(st, "MEX");
    // Con 2 provincias el tope es pequeño (4): así lo que frena es el tope y no
    // los recursos, que además se reponen en cada vuelta.
    const P = siempre(PERSONALITIES.equilibrado);
    const tope = AN.fleetCap(st, "MEX", P, 2);
    for (let i = 0; i < 200; i++) {
      rico(st, "MEX");
      if (!AN.aiNavalRecruit(st, "MEX", P, 2)) continue;
      // se bota al momento y se vacía la grada: así solo frena el tope
      for (const q of Object.values(st.provinces)) q.recruits = [];
      spawnUnit(st, "MEX", "occ-1-corbeta", celdaDe(p.id));
    }
    check("la flota respeta su tope", AN.navalUnitsOf(st, "MEX").length === tope,
      `${AN.navalUnitsOf(st, "MEX").length} barcos, tope ${tope}`);
  }

  // --- el mercado: comprar lo que falta para el barco elegido ---
  const soloDestructor = siempre(PERSONALITIES.almirante,
    { navyMix: { corbeta: 0, fragata: 0, submarino: 0, portaviones: 0 } });
  {
    const st = newGame("GRL");
    const r = st.countries.MEX.resources;
    Object.assign(r, { money: 600000, supplies: 20000, fuel: 0, manpower: 5000 });
    conPuerto(st, "MEX");
    const ok = AN.aiNavalRecruit(st, "MEX", soloDestructor, 30);
    const tipo = enGrada(st)[0]?.type || "";
    check("sin combustible pero con dinero, compra lo que falta y bota el destructor",
      ok && tipo.endsWith("destructor") && r.money < 600000 - 77000,
      `${tipo} · dinero ${Math.round(r.money)} · fuel ${Math.round(r.fuel)}`);
  }
  {
    const st = newGame("GRL");
    const r = st.countries.MEX.resources;
    Object.assign(r, { money: 90000, supplies: 20000, fuel: 0, manpower: 5000 });
    const p = conPuerto(st, "MEX");
    spawnUnit(st, "MEX", "occ-1-corbeta", celdaDe(p.id));
    spawnUnit(st, "MEX", "occ-1-corbeta", celdaDe(p.id));
    const antes = { ...r };
    const ok = AN.aiNavalRecruit(st, "MEX", soloDestructor, 30);
    check("si ni comprando le llega y ya tiene flota, ESPERA: no gasta ni se conforma",
      !ok && r.money === antes.money && r.fuel === antes.fuel && !enGrada(st).length,
      `dinero ${r.money}, fuel ${r.fuel}, en grada ${enGrada(st).length}`);
  }

  {
    // Con dinero y SIN suministros: su primer barco lo compra igual
    const st = newGame("GRL");
    const r = st.countries.MEX.resources;
    Object.assign(r, { money: 300000, supplies: 0, fuel: 0, manpower: 5000 });
    conPuerto(st, "MEX");
    const ok = AN.aiNavalRecruit(st, "MEX", soloDestructor, 30);
    check("sin suministros ni flota, compra lo necesario y bota su primer barco",
      ok && enGrada(st).length === 1, `${enGrada(st)[0]?.type} · dinero ${Math.round(r.money)}`);
  }
  {
    // Y el puerto: un almirante sin suministros los compra para la obra
    const st = newGame("GRL");
    for (const i in st.countries) if (i !== "GRL") st.countries[i].personality = "equilibrado";
    st.countries.MEX.personality = "almirante";
    Object.assign(st.countries.MEX.resources, { money: 500000, supplies: 0 });
    const base = AN.navalBase(st, "MEX");
    aiTickAll(st);
    const obra = st.provinces[base.id].queue;
    check("un almirante sin suministros los compra y empieza su puerto",
      obra?.type === "puerto", `${base.id}: ${obra ? obra.type : "sin obra"}`);
  }

  // --- maniobra en guerra ---
  // Celda de mar pegada a la costa mexicana y una vecina suya, también de mar
  const costaMex = AN.coastalProvinces(newGame("GRL"), "MEX")[0].id;
  const celdaA = celdaDe(costaMex);
  const celdaB = (S.edges.get(celdaA) || []).map((e) => e.to)
    .find((t) => S.provinces.get(t)?.isSea && t !== celdaA);
  const P = PERSONALITIES.almirante;
  {
    const st = newGame("GRL");
    declareWar(st, "MEX", "CUB");
    const mios = [0, 1, 2].map(() => spawnUnit(st, "MEX", "occ-1-destructor", celdaA));
    spawnUnit(st, "CUB", "ori-1-corbeta", celdaB);
    AN.aiNaval(st, "MEX", intelFor(st, "MEX"), P, battleSet(st));
    const van = mios.filter((u) => u.path.at(-1) === celdaB).length;
    check("una flota más fuerte sale a por la flota enemiga que ve", van === 3, `${van} de 3 en ruta a ${celdaB}`);
  }
  {
    const st = newGame("GRL");
    declareWar(st, "MEX", "CUB");
    const mio = spawnUnit(st, "MEX", "occ-1-corbeta", celdaA);
    for (let i = 0; i < 4; i++) spawnUnit(st, "CUB", "ori-1-destructor", celdaB);
    AN.aiNaval(st, "MEX", intelFor(st, "MEX"), P, battleSet(st));
    check("ante una flota más fuerte, no se lanza", mio.path.length === 0, `ruta de ${mio.path.length} celdas`);
  }
  {
    const st = newGame("GRL");
    const mio = spawnUnit(st, "MEX", "occ-1-destructor", celdaA);
    spawnUnit(st, "CUB", "ori-1-corbeta", celdaB);
    AN.aiNaval(st, "MEX", intelFor(st, "MEX"), P, battleSet(st));
    check("en paz, la flota no se mueve", mio.path.length === 0, `ruta de ${mio.path.length} celdas`);
  }
  {
    // Destructores t2 (con misil de crucero) frente a Florida, en guerra con
    // Venezuela: su costa está a 2.621 km, fuera del Tomahawk (1.200) pero
    // dentro de AI_NAVAL_RANGE_KM. Sin barcos enemigos a la vista, se acercan.
    const st = newGame("GRL");
    declareWar(st, "USA", "VEN");
    const florida = celdaDe("usa-florida");
    const mios = [0, 1].map(() => spawnUnit(st, "USA", "occ-2-destructor", florida));
    AN.aiNaval(st, "USA", intelFor(st, "USA"), P, battleSet(st));
    const destino = mios[0].path.at(-1);
    const junto = !!destino && (S.edges.get(destino) || []).some((e) => st.provinces[e.to]?.owner === "VEN");
    check("sin flota a la vista, los destructores con misil se acercan a la costa enemiga",
      junto && mios[1].path.at(-1) === destino, `destino ${destino}, pegado a Venezuela: ${junto}`);
  }
  {
    // Y al revés: la costa enemiga más cercana, fuera de AI_NAVAL_RANGE_KM
    // (México en el Pacífico contra Venezuela), no justifica cruzar el océano.
    const st = newGame("GRL");
    declareWar(st, "MEX", "VEN");
    const mio = spawnUnit(st, "MEX", "occ-2-destructor", celdaA);
    AN.aiNaval(st, "MEX", intelFor(st, "MEX"), P, battleSet(st));
    check("una costa enemiga fuera de su radio de maniobra no le hace zarpar",
      mio.path.length === 0, `desde ${costaMex}: ruta de ${mio.path.length} celdas`);
  }
  // --- el transporte ya no se recluta ---
  {
    const { availableVariants } = await import("../js/engine/state.js");
    const st = newGame("GRL");
    rico(st, "MEX");
    conPuerto(st, "MEX");
    const P2 = siempre(PERSONALITIES.almirante);
    for (let i = 0; i < 20; i++) AN.aiNavalRecruit(st, "MEX", P2, 30);
    const transportes = enGrada(st).filter((r) => unitDef(r.type)?.category === "transporte").length;
    check("el transporte ya no se recluta: ni lo ofrece la lista ni lo pide el almirante",
      availableVariants(st, "MEX", "transporte").length === 0 && !NAVAL_CATEGORIES.some((c) => c.id === "transporte") && transportes === 0,
      `${availableVariants(st, "MEX", "transporte").length} variantes · ${transportes} en grada`);
  }
  {
    const st = newGame("GRL");
    declareWar(st, "MEX", "GTM");
    const barco = spawnUnit(st, "MEX", "occ-1-corbeta", celdaA);
    const t0 = Date.now();
    aiTickAll(st);
    const ms = Date.now() - t0;
    check("la guerra en tierra no asigna guarniciones a los barcos",
      barco.task?.kind !== "defend" && barco.task?.kind !== "attack",
      `tarea ${barco.task?.kind ?? "ninguna"} · turno completo de IA en ${ms} ms`);
  }
}

// ---------------------------------------------------------------------
section("[8] Desembarcos de la IA (js/engine/ai-landing.js, docs/IA.md §Desembarcos)");
{
  const { newGame, spawnUnit, declareWar, makePeace, intelFor, S, unitDef, distKm } =
    await import("../js/engine/state.js");
  const { PERSONALITIES } = await import("../js/data/personalities-data.js");
  const AL = await import("../js/engine/ai-landing.js");
  const { orderMove } = await import("../js/engine/movement.js");
  const { aBordo, combatDef, hpFrac, migrateSealift } = await import("../js/engine/state.js");
  const { tickCombat } = await import("../js/engine/combat.js");
  const { battleSet } = await import("../js/engine/combat.js");
  const { aiTickAll } = await import("../js/engine/ai.js");
  const { tick } = await import("../js/engine/sim.js");

  // Partida base: todos tortugas (no desembarcan ni buscan guerra) salvo EEUU
  const base = (pers = "almirante") => {
    const st = newGame("GRL");
    for (const i in st.countries) if (i !== "GRL") st.countries[i].personality = "tortuga";
    st.countries.USA.personality = pers;
    Object.assign(st.countries.USA.resources, { money: 3e6, supplies: 3e5, fuel: 3e5, manpower: 3e5 });
    return st;
  };
  const conFlorida = (st) => { st.provinces["usa-florida"].buildings.puerto = 1; return st; };
  const plan = (st, pers) => AL.planLanding(st, "USA", intelFor(st, "USA"), PERSONALITIES[pers], battleSet(st));

  // --- frontera ---
  {
    const st = newGame("GRL");
    check("frontera: EEUU-Venezuela no, EEUU-México sí, EEUU-Cuba sí (estrecho)",
      !AL.landBorderWith(st, "USA", "VEN") && AL.landBorderWith(st, "USA", "MEX") && AL.landBorderWith(st, "USA", "CUB"),
      `VEN ${AL.landBorderWith(st, "USA", "VEN")} · MEX ${AL.landBorderWith(st, "USA", "MEX")} · CUB ${AL.landBorderWith(st, "USA", "CUB")}`);
  }

  // --- planear ---
  {
    const st = conFlorida(base());
    declareWar(st, "USA", "VEN");
    const op = plan(st, "almirante");
    const ok = op && S.provinces.get(op.target)?.country === "VEN" && op.port === "usa-florida" &&
      op.troops.length >= C.AI_LANDING_MIN && op.troops.length <= C.AI_LANDING_MAX &&
      S.provinces.get(op.cell)?.isSea && (S.edges.get(op.cell) || []).some((e) => e.to === op.target);
    check("contra un enemigo sin frontera, planea una playa suya desde el puerto que llega",
      !!ok, op ? `${op.target} desde ${op.port}, ${op.troops.length} tropas, celda ${op.cell}` : "sin plan");
  }
  {
    const st = base();
    declareWar(st, "USA", "VEN");
    check("sin puerto no hay desembarco", plan(st, "almirante") === null);
  }
  {
    const st = conFlorida(base());
    st.provinces["usa-alaska"].buildings.puerto = 3; // costera, pero en la otra punta
    declareWar(st, "USA", "VEN");
    const op = plan(st, "almirante");
    check("elige el puerto que alcanza la playa, no el de más nivel",
      op?.port === "usa-florida", `puerto ${op?.port}`);
  }
  {
    // La playa por su valor, no por lo floja: entre las que puede tomar y le
    // quedan a travesía, la de más puntos de victoria (la capital, doble).
    const st = conFlorida(base());
    declareWar(st, "USA", "VEN");
    const op = plan(st, "almirante");
    const valor = (p) => (p.vp || 1) * (p.capital ? 2 : 1);
    const florida = S.provinces.get("usa-florida");
    const alcance = S.provinceList.filter((p) => !p.isSea && p.country === "VEN" && AL.seaCellOf(p.id) &&
      distKm([florida.cx, florida.cy], [p.cx, p.cy]) <= C.AI_NAVAL_RANGE_KM &&
      AL.sailHours(st, "USA", AL.seaCellOf("usa-florida"), AL.seaCellOf(p.id)) <= C.AI_LANDING_SAIL_HOURS);
    const max = Math.max(...alcance.map(valor));
    const elegida = op && S.provinces.get(op.target);
    check("elige la playa de más valor a su alcance, no la más floja",
      !!elegida && valor(elegida) === max,
      `${op?.target ?? "sin plan"} vale ${elegida ? valor(elegida) : "—"} · la mejor a su alcance ${max}`);
  }
  {
    // Puerto avanzado: desde su base (California) no llega a Venezuela; la
    // costa propia más cercana a la que se llega andando es Florida, no Puerto
    // Rico, que es isla.
    const st = base("equilibrado");
    declareWar(st, "USA", "VEN");
    const sitio = AL.forwardPortSite(st, "USA", PERSONALITIES.equilibrado);
    check("sin playa a alcance desde su base, pide puerto avanzado en su costa más cercana a pie",
      sitio?.id === "usa-florida", `${sitio?.id ?? "ninguno"}`);
    st.provinces["usa-florida"].buildings.puerto = 1;
    check("con ese puerto ya hecho no pide otro",
      AL.forwardPortSite(st, "USA", PERSONALITIES.equilibrado) === null);
  }
  {
    // En guerra por mar, el puerto es lo primero de la lista también para un
    // carácter que no es el almirante. Venezuela: base en Caracas, la capital.
    const st = newGame("GRL");
    for (const i in st.countries) if (i !== "GRL") st.countries[i].personality = "tortuga";
    st.countries.VEN.personality = "equilibrado";
    Object.assign(st.countries.VEN.resources, { money: 1e6, supplies: 1e5, fuel: 1e5, manpower: 1e5 });
    for (const p of S.provinceList) if (!p.isSea && st.provinces[p.id].owner === "VEN") st.provinces[p.id].queue = null;
    declareWar(st, "VEN", "USA");
    aiTickAll(st);
    const obra = st.provinces["ven-distrito-capital"].queue;
    check("en guerra por mar, el bot que desembarca levanta puerto antes que nada",
      obra?.type === "puerto", `en su base: ${obra?.type ?? "nada"}`);
  }
  {
    const st = conFlorida(base("equilibrado"));
    declareWar(st, "USA", "MEX");
    const eq = plan(st, "equilibrado");
    const al = plan(st, "almirante");
    check("con frontera abierta solo desembarca el almirante (de flanco)",
      eq === null && al !== null, `equilibrado ${eq ? eq.target : "no"} · almirante ${al ? al.target : "no"}`);
  }
  {
    const st = conFlorida(base("tortuga"));
    declareWar(st, "USA", "VEN");
    for (let i = 0; i < 60; i++) AL.aiLanding(st, "USA", intelFor(st, "USA"), PERSONALITIES.tortuga, battleSet(st));
    check("la tortuga no desembarca nunca", !st.countries.USA.aiLanding, `${st.countries.USA.aiLanding?.phase ?? "sin operación"}`);
  }
  {
    const st = conFlorida(base());
    check("el almirante con puerto ve como vecino por mar a Venezuela; sin puerto, a nadie",
      AL.seaNeighbors(st, "USA").includes("VEN") && AL.seaNeighbors(base(), "USA").length === 0,
      `${AL.seaNeighbors(st, "USA").length} países al alcance`);
  }

  // --- la tropa se embarca sola (docs/NAVAL.md §Mecánicas, punto 5) ---
  {
    const st = base();
    declareWar(st, "USA", "VEN");
    const inf = spawnUnit(st, "USA", "occ-1-infanteria", "usa-florida");
    const sinPuerto = orderMove(st, inf, "ven-distrito-capital");
    st.provinces["usa-florida"].buildings.puerto = 1;
    const conPuertoOk = orderMove(st, inf, "ven-distrito-capital");
    const mar = inf.path.filter((p) => S.provinces.get(p)?.isSea).length;
    check("sin puerto propio la tropa no sale al mar; con él, se embarca sola",
      !sinPuerto && conPuertoOk && mar > 0 && inf.path.at(-1) === "ven-distrito-capital",
      `sin puerto ${sinPuerto} · con puerto ${conPuertoOk}, ${mar} celdas de mar`);
  }
  {
    // Por tierra cuando hay camino: nadie se embarca para ir al lado
    const st = conFlorida(base());
    const inf = spawnUnit(st, "USA", "occ-1-infanteria", "usa-florida");
    orderMove(st, inf, "usa-alabama");
    check("con camino por tierra no se embarca aunque tenga puerto",
      inf.path.length > 0 && inf.path.every((p) => !S.provinces.get(p)?.isSea), inf.path.join(">"));
  }
  {
    const st = conFlorida(base());
    const carro = spawnUnit(st, "USA", "occ-2-mbt", AL.seaCellOf("usa-florida"));
    check("en el mar pelea como el transporte de su doctrina y su nivel",
      aBordo(carro) && combatDef(carro)?.id === "occ-2-transporte", `${combatDef(carro)?.id}`);
  }
  {
    // Vulnerable: un destructor la destroza en el mar, donde en tierra el
    // fusilero no le habría importado. 12 h de combate en la misma celda.
    const st = conFlorida(base());
    declareWar(st, "USA", "VEN");
    const celda = AL.seaCellOf("usa-florida");
    const inf = spawnUnit(st, "USA", "occ-1-infanteria", celda);
    const dd = spawnUnit(st, "VEN", "ori-1-destructor", celda);
    for (let i = 0; i < 72 && st.units.includes(inf) && !inf.edgeLeft; i++) tickCombat(st, 10);
    const hundida = !st.units.includes(inf);
    check("en el mar la tropa es un blanco: un destructor la hunde o la echa",
      (hundida || !!inf.edgeLeft) && hpFrac(dd) > 0.9,
      hundida ? `hundida · destructor al ${Math.round(hpFrac(dd) * 100)} %`
        : `se retira con ${Math.round(hpFrac(inf) * 100)} % · destructor al ${Math.round(hpFrac(dd) * 100)} %`);
  }
  {
    // Partida guardada con un transporte cargado: la carga sigue navegando sola
    const st = conFlorida(base());
    const celda = AL.seaCellOf("usa-florida");
    const t = spawnUnit(st, "USA", "occ-1-transporte", celda);
    const a = spawnUnit(st, "USA", "occ-1-mbt", "usa-florida");
    Object.assign(a, { embarked: t.id });
    t.cargo = [a.id];
    migrateSealift(st);
    check("una partida vieja con transporte cargado: la carga queda navegando y el buque desaparece",
      !st.units.includes(t) && !a.embarked && a.pos === celda && aBordo(a), `tropa en ${a.pos}`);
  }

  // --- la guerra en tierra no se lleva la fuerza reservada ---
  {
    const st = conFlorida(base());
    declareWar(st, "USA", "VEN");
    declareWar(st, "USA", "MEX"); // frente abierto que pide guarniciones
    const op = plan(st, "almirante");
    st.countries.USA.aiLanding = op;
    aiTickAll(st);
    const fuera = op.troops
      .map((id) => st.units.find((u) => u.id === id))
      .filter((u) => u && u.path.length && u.path.at(-1) !== op.port);
    check("aiMilitary no desvía la fuerza reservada hacia el frente",
      fuera.length === 0, `${fuera.length} de ${op.troops.length} con otra ruta`);
  }

  // --- de principio a fin ---
  {
    const st = conFlorida(base());
    declareWar(st, "USA", "VEN");
    const inicial = new Set(st.units.map((u) => u.id));
    let horas = null;
    let op0 = null;
    for (let t = 0; t < 6 * 48 && horas === null; t++) {
      tick(st, 30);
      const viva = st.countries.USA.aiLanding;
      if (!op0 && viva) op0 = { ...viva, troops: [...viva.troops] }; // foto: al desembarcar se vacía
      if (st.units.some((u) => u.owner === "USA" && !u.embarked && S.provinces.get(u.pos)?.country === "VEN")) horas = (t + 1) / 2;
    }
    const enVen = st.units.filter((u) => u.owner === "USA" && !u.embarked && S.provinces.get(u.pos)?.country === "VEN");
    check("EEUU contra Venezuela: reúne, se embarca sola, navega y desembarca en menos de 6 días",
      horas !== null && enVen.every((u) => op0.troops.includes(u.id)),
      horas !== null ? `${enVen.length} unidades en ${enVen[0].pos} a las ${horas} h` : "no desembarcó");
    const transportes = st.units.filter((u) => u.owner === "USA" && (unitDef(u.type)?.capacity || 0) > 0 && !inicial.has(u.id));
    check("sin comprar ningún transporte", transportes.length === 0, `${transportes.length} nuevo(s)`);
  }

  // --- segunda oleada y cabeza de playa ---
  // Jamaica es una isla de una sola provincia: la "zona" de la cabeza es esa y
  // nada más, así que la cuenta de amenaza es exactamente lo que se ponga ahí.
  const enJamaica = (pers = "almirante") => {
    const st = conFlorida(base(pers));
    declareWar(st, "USA", "JAM");
    const celda = AL.seaCellOf("jam-jamaica");
    const op = {
      phase: "cabeza", enemy: "JAM", target: "jam-jamaica", cell: celda,
      port: "usa-florida", portCell: AL.seaCellOf("usa-florida"),
      troops: [], landed: [], started: st.time, beachAt: st.time, wave: 1,
    };
    st.countries.USA.aiLanding = op;
    return { st, op };
  };
  const avanzar = (st) =>
    AL.aiLanding(st, "USA", intelFor(st, "USA"), PERSONALITIES.almirante, battleSet(st));

  {
    const { st, op } = enJamaica();
    op.landed = [0, 1, 2].map(() => spawnUnit(st, "USA", "occ-1-mbt", "jam-jamaica").id);
    st.time += 1; // la inteligencia va cacheada por state.time
    avanzar(st);
    check("una cabeza de playa sin nadie que la apriete no pide refuerzos",
      st.countries.USA.aiLanding?.phase === "cabeza" && !st.countries.USA.aiLanding.troops.length,
      `fase ${st.countries.USA.aiLanding?.phase}`);
  }
  {
    const { st, op } = enJamaica();
    op.landed = [spawnUnit(st, "USA", "occ-1-infanteria", "jam-jamaica").id];
    for (let i = 0; i < 6; i++) spawnUnit(st, "JAM", "occ-1-mbt", "jam-jamaica"); // la aprietan
    st.time += 1;
    avanzar(st);
    const o = st.countries.USA.aiLanding;
    check("si la cabeza no aguanta, sale una segunda oleada desde el puerto",
      o?.phase === "reunir" && o.wave === 2 && o.troops.length >= C.AI_LANDING_MIN,
      `fase ${o?.phase} · oleada ${o?.wave} · ${o?.troops.length ?? 0} unidades`);
  }
  {
    const { st, op } = enJamaica();
    op.landed = [999999]; // barridos del mapa
    st.time += 1;
    avanzar(st);
    check("si barren la cabeza de playa, la operación se cierra", !st.countries.USA.aiLanding);
  }
  {
    // Al desembarcar NO se cierra la operación: pasa a vigilar la cabeza
    const { st, op } = enJamaica();
    // travesía hecha: la tropa ya ha pisado la playa
    const tropa = [0, 1].map(() => spawnUnit(st, "USA", "occ-1-mbt", "jam-jamaica"));
    Object.assign(op, { phase: "navegar", troops: tropa.map((u) => u.id), landed: undefined });
    st.time += 1;
    avanzar(st);
    const o = st.countries.USA.aiLanding;
    check("al pisar la playa la operación no se cierra: vigila la cabeza",
      o?.phase === "cabeza" && o.landed.length === 2 && tropa.every((u) => u.pos === "jam-jamaica"),
      `fase ${o?.phase ?? "cerrada"} · tropa en ${tropa.map((u) => u.pos).join(",")}`);
  }
  {
    // Y con la última oleada permitida ya gastada, sí se cierra
    const { st, op } = enJamaica();
    const tropa = [0, 1].map(() => spawnUnit(st, "USA", "occ-1-mbt", "jam-jamaica"));
    Object.assign(op, { phase: "navegar", troops: tropa.map((u) => u.id), landed: undefined, wave: C.AI_LANDING_WAVES });
    st.time += 1;
    avanzar(st);
    check("gastadas las oleadas, la playa queda en manos de la guerra de tierra",
      !st.countries.USA.aiLanding && tropa.every((u) => u.pos === "jam-jamaica"),
      `operación ${st.countries.USA.aiLanding?.phase ?? "cerrada"}`);
  }

  // --- cancelar con la tropa a bordo ---
  {
    const st = conFlorida(base());
    declareWar(st, "USA", "VEN");
    const celda = AL.seaCellOf("usa-florida");
    const tropa = [spawnUnit(st, "USA", "occ-1-mbt", "usa-florida"), spawnUnit(st, "USA", "occ-1-mbt", "usa-florida")];
    for (const u of tropa) orderMove(st, u, "ven-zulia");
    const destino = AL.seaCellOf("ven-zulia");
    st.countries.USA.aiLanding = {
      phase: "navegar", enemy: "VEN", target: "ven-zulia", cell: destino,
      port: "usa-florida", portCell: celda, troops: tropa.map((u) => u.id), started: st.time,
    };
    tick(st, 30);
    for (let i = 0; i < 20; i++) tick(st, 30); // ya en camino
    makePeace(st, "USA", "VEN");
    for (let i = 0; i < 6 * 48 && st.countries.USA.aiLanding; i++) tick(st, 30);
    // Vuelve a la costa PROPIA más cercana, que no tiene por qué ser el puerto
    // de salida (a medio camino de Venezuela suele ser Puerto Rico).
    check("si llega la paz a medio camino, vuelve y desembarca en territorio propio",
      !st.countries.USA.aiLanding && tropa.every((u) => !aBordo(u) && st.provinces[u.pos]?.owner === "USA"),
      `operación ${st.countries.USA.aiLanding?.phase ?? "cerrada"} · tropa en ${tropa.map((u) => u.pos).join(",")}`);
  }
}

// ---------------------------------------------------------------------
section("[9] Cubierta de vuelo medida en aeronaves (docs/AIR-COMBAT.md §10)");
{
  const { MAP } = await import("../js/data/map-data.js");
  const { COUNTRIES } = await import("../js/data/countries-data.js");
  const { initStatic, newGame, spawnUnit, S } = await import("../js/engine/state.js");
  const { CARRIER_CAPACITY, SQUADRON_AIRCRAFT, CARRIER_CAPABLE } = await import("../js/data/air-combat-data.js");
  const AC = await import("../js/engine/air-combat.js");
  const { carrierBerths } = await import("../js/engine/movement.js");
  initStatic(MAP, COUNTRIES);

  // Las cifras que cualquiera conoce de un portaviones, no fichas
  check("las plazas son aeronaves: Nimitz 50, Ford 60, Kuznetsov 30",
    CARRIER_CAPACITY["occ-2-portaviones"] === 50 && CARRIER_CAPACITY["occ-3-portaviones"] === 60 &&
    CARRIER_CAPACITY["ori-2-portaviones"] === 30);
  check("un escuadrón de caza son 10 aparatos y un destacamento de drones 5",
    AC.squadronSize("occ-2-caza") === 10 && AC.squadronSize("occ-3-drone-rq190") === 5);
  check("toda cubierta admite al menos dos escuadrones de caza",
    Object.entries(CARRIER_CAPACITY).every(([, n]) => n >= SQUADRON_AIRCRAFT.caza * 2));

  // Un mar donde pueda estar el buque: el sector de la costa este
  const st = newGame("USA");
  const mar = [...S.provinces.values()].find((p) => p.isSea);
  const nave = spawnUnit(st, "USA", "occ-2-portaviones", mar.id);

  // Cuatro escuadrones de caza y un destacamento de drones: 45 de 50
  const subidos = [];
  for (let i = 0; i < 4; i++) {
    const a = spawnUnit(st, "USA", "occ-2-caza", mar.id);
    subidos.push(a);
    AC.landOnCarrier(st, a.id, nave.id);
  }
  const dron = spawnUnit(st, "USA", "occ-3-drone-rq190", mar.id);
  AC.landOnCarrier(st, dron.id, nave.id);
  check("caben 4 escuadrones de caza y un destacamento de drones en el Nimitz",
    AC.carrierLoad(st, nave) === 45 && AC.aircraftAboard(st, nave).length === 5,
    `${AC.carrierLoad(st, nave)} aeronaves en ${AC.aircraftAboard(st, nave).length} fichas`);

  // Con 5 plazas libres entra otro destacamento, pero no un escuadrón de caza
  const quinto = spawnUnit(st, "USA", "occ-2-caza", mar.id);
  const r = AC.landOnCarrier(st, quinto.id, nave.id);
  check("con 5 plazas libres NO entra un escuadrón de caza", !r.ok, r.msg);
  check("y carrierBerths opina lo mismo que el apontaje",
    carrierBerths(st, quinto, mar.id).length === 0 && !AC.carrierFits(st, nave, "occ-2-caza"));
  const dron2 = spawnUnit(st, "USA", "occ-3-drone-rq190", mar.id);
  check("pero sí entra otro destacamento de drones",
    AC.landOnCarrier(st, dron2.id, nave.id).ok && AC.carrierLoad(st, nave) === 50);
  check("y ahí se acaba la cubierta", AC.carrierFree(st, nave) === 0);

  // Lo que va de camino se descuenta: si no, se manda llamar dos veces al mismo hueco
  const st2 = newGame("USA");
  const mar2 = [...S.provinces.values()].find((p) => p.isSea);
  const nave2 = spawnUnit(st2, "USA", "ori-2-portaviones", mar2.id); // 30 plazas
  nave2.owner = "USA";
  const base = [...S.provinces.values()].find((p) => !p.isSea && st2.provinces[p.id].owner === "USA");
  st2.provinces[base.id].buildings.aerobase = 1;
  const alas = [];
  for (let i = 0; i < 4; i++) alas.push(spawnUnit(st2, "USA", "occ-2-caza", base.id));
  const { fichas, aparatos } = AC.boardMax(st2, nave2);
  check("Máximo llama solo a los que caben: 3 escuadrones en 30 plazas",
    fichas === 3 && aparatos === 30, `${fichas} escuadrones · ${aparatos} aeronaves`);
  check("los que van de camino ya no dejan sitio libre",
    AC.carrierInbound(st2, nave2) === 30 && AC.carrierFreeEta(st2, nave2) === 0);
  check("y volver a pulsar Máximo no manda a nadie más", AC.boardMax(st2, nave2).fichas === 0);
}

section("[10] Nombres de grupo y numeración de flotas (js/engine/formations.js)");
{
  const { newGame, spawnUnit, S } = await import("../js/engine/state.js");
  const { tick } = await import("../js/engine/sim.js");
  const F = await import("../js/engine/formations.js");
  const mar = [...S.provinces.values()].find((p) => p.isSea).id;
  const nuevo = () => { const st = newGame("USA"); st.speed = 1; return st; };
  const grupo = (st, naves, escoltas, owner = "USA") => {
    const us = [];
    for (let i = 0; i < naves; i++) us.push(spawnUnit(st, owner, "occ-2-portaviones", mar));
    for (let i = 0; i < escoltas; i++) us.push(spawnUnit(st, owner, "occ-2-destructor", mar));
    return { us, fid: F.mergeUnits(st, us.map((u) => u.id)) };
  };
  const nom = (st, g) => F.formationName(st, g.fid);

  {
    const st = nuevo();
    const a = grupo(st, 1, 2), b = grupo(st, 2, 1), c = grupo(st, 2, 0), d = grupo(st, 1, 1), e = grupo(st, 0, 3);
    const v = grupo(st, 2, 0, "BRA");
    check("un portaviones es un grupo y dos una flota, cada clase con su cuenta",
      [a, b, c, d].map((g) => nom(st, g)).join("|") === "Grupo de Ataque 1|1.ª Flota|2.ª Flota|Grupo de Ataque 2",
      [a, b, c, d].map((g) => nom(st, g)).join(", "));
    check("sin portaviones no hay número", !/\d/.test(nom(st, e)), nom(st, e));
    check("cada país numera las suyas", nom(st, v) === "1.ª Flota");

    F.dissolveFormation(st, b.fid);
    check("deshacer la 1.ª Flota no renombra a la 2.ª", nom(st, c) === "2.ª Flota");
    check("y la siguiente ocupa el número libre", nom(st, grupo(st, 2, 0)) === "1.ª Flota");

    // Por el motor de verdad: se hunde un portaviones y el tick hace la limpieza
    c.us[0].dead = true;
    const extra = spawnUnit(st, "USA", "occ-2-destructor", mar);
    F.mergeUnits(st, [c.us[1].id, extra.id]);
    tick(st, 1);
    check("una flota que se queda con un portaviones pasa a grupo de ataque", nom(st, c) === "Grupo de Ataque 3", nom(st, c));
  }
  {
    const st = nuevo();
    const a = grupo(st, 1, 2);
    F.renombrarFormacion(st, a.fid, "  Los   Halcones ");
    check("el nombre propio manda sobre el automático", nom(st, a) === "Los Halcones" && F.nombreAutomatico(st, a.fid) === "Grupo de Ataque 1");
    F.detachUnit(st, a.us[1].id);
    check("sobrevive a desacoplar un buque", nom(st, a) === "Los Halcones");
    const b = grupo(st, 1, 4); // más grande: es la que absorbe
    const fid = F.mergeUnits(st, [a.us[0].id, b.us[0].id]);
    check("y a que otra formación mayor la absorba", fid === b.fid && F.formationName(st, fid) === "Los Halcones" && F.nombreAutomatico(st, fid) === "1.ª Flota");
    F.renombrarFormacion(st, fid, "   ");
    check("en blanco vuelve al automático", F.formationName(st, fid) === "1.ª Flota");
    F.renombrarFormacion(st, fid, "1.ª Flota");
    check("escribir el automático no lo congela como propio", F.nombrePropio(st, fid) === null);
    F.renombrarFormacion(st, fid, "x".repeat(80));
    check("con tope de longitud", F.formationName(st, fid).length === F.MAX_NOMBRE);

    const copia = JSON.parse(JSON.stringify(st));
    check("se guarda con la partida", F.formationName(copia, fid) === F.formationName(st, fid));
    delete copia.formaciones; // así llega un guardado de antes
    F.pruneFormations(copia);
    check("un guardado viejo recibe número al cargar", F.formationName(copia, fid) === "1.ª Flota");
    F.dissolveFormation(st, fid);
    check("deshecha la formación, no queda rastro en el estado", !Object.keys(st.formaciones).length);
  }
}

section("[11] Misiles de los barcos y buque de suministros (js/engine/ship-missiles.js)");
{
  const { newGame, spawnUnit, declareWar, S, unitDef, distKm, combatDef } = await import("../js/engine/state.js");
  const { tick } = await import("../js/engine/sim.js");
  const M = await import("../js/engine/ship-missiles.js");
  const { launchMissile, tickMissiles, strikeWeaponsFor, salvasDe } = await import("../js/engine/missiles.js");
  const { MISSILES, SHIP_MISSILES, SAM_CANALES } = await import("../js/data/missiles-data.js");
  const { mergeUnits } = await import("../js/engine/formations.js");
  const { aiRecarga } = await import("../js/engine/ai-naval.js");
  const { fireAirWeapon } = await import("../js/engine/air-combat.js");
  const suma = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const km = (a, b) => distKm([S.provinces.get(a).cx, S.provinces.get(a).cy], [S.provinces.get(b).cx, S.provinces.get(b).cy]);
  // Un punto del Atlántico lejos de toda costa, y su vecina
  const mares = [...S.provinces.values()].filter((p) => p.isSea);
  const sinCosta = mares.filter((p) => (S.edges.get(p.id) || []).every((e) => S.provinces.get(e.to)?.isSea));
  const mar = sinCosta[Math.floor(sinCosta.length / 2)].id;
  const vecina = S.edges.get(mar).map((e) => e.to).find((id) => sinCosta.some((p) => p.id === id));
  const nuevo = () => {
    const st = newGame("USA");
    st.units = [];
    for (const iso in st.countries) Object.assign(st.countries[iso].resources, { money: 5e6, supplies: 1e6, fuel: 1e6, manpower: 1e6 });
    return st;
  };
  const guerra = (st) => { declareWar(st, "USA", "BRA"); st.units = st.units.filter((u) => u.owner === "USA" || u.owner === "BRA"); };

  // --- Datos
  const fallos = [];
  for (const [t, D] of Object.entries(SHIP_MISSILES)) {
    if (!unitDef(t)) fallos.push(`${t} no existe`);
    for (const p of M.presetsCeldas(t)) if (suma(p.celdas) !== D.celdas || Object.values(p.celdas).some((n) => n < 0)) fallos.push(`${t}/${p.key} suma ${suma(p.celdas)}`);
    for (const id of [...D.opciones, ...Object.keys(D.fijos)]) if (!MISSILES[id]?.costeUd) fallos.push(`${id} sin coste`);
    for (let n = 0; n <= D.celdas; n++) for (const id of D.opciones) {
      const x = M.ajustarCeldas(t, M.presetsCeldas(t)[0].celdas, id, n);
      if (x[id] !== n || suma(x) !== D.celdas || Object.values(x).some((v) => v < 0)) fallos.push(`barra ${t} ${id}=${n}`);
    }
  }
  check("las mezclas y las barras llenan justo las celdas de cada barco", !fallos.length, fallos.slice(0, 3).join(" | ") || `${Object.keys(SHIP_MISSILES).length} barcos`);
  check("el Harpoon no sale de las celdas de un Burke", !SHIP_MISSILES["occ-2-destructor"].opciones.includes("harpoon"));

  // --- Disparar gasta lo que lleva, y no cobra
  {
    const st = nuevo(); guerra(st);
    const b = spawnUnit(st, "USA", "occ-2-destructor", mar);
    const blanco = spawnUnit(st, "BRA", "ori-1-portaviones", vecina);
    const antes = st.countries.USA.resources.money;
    const r = launchMissile(st, b.id, "harpoon", vecina);
    check("una salva de Harpoon gasta 4 de 8 y no cobra al disparar", r.ok && b.misiles.harpoon === 4 && st.countries.USA.resources.money === antes, r.msg);
    const hp = blanco.hp;
    st.time += 1; tickMissiles(st, 600);
    check("cada misil que pasa quita lo suyo, y ninguno pega dos veces", (hp - blanco.hp) % 35 === 0 && hp - blanco.hp <= 140, `−${hp - blanco.hp}`);
    blanco.hp = hp;
    b.mslCd = {}; launchMissile(st, b.id, "harpoon", vecina); b.mslCd = {};
    const seco = launchMissile(st, b.id, "harpoon", vecina);
    check("sin misiles no dispara y dice dónde recargar", !seco.ok && /suministros/.test(seco.msg), seco.msg);
    check("en alta mar y solo, no se repone nada", (tickMissiles(st, 5000), b.misiles.harpoon === 0));
    b.misiles.harpoon = 2; b.mslCd = {}; st.missiles = [];
    launchMissile(st, b.id, "harpoon", vecina);
    check("media salva son dos misiles, cada uno con su daño", st.missiles[0].n === 2 && st.missiles[0].danio === 35);
  }

  // --- Cada misil a lo suyo
  {
    const st = nuevo(); guerra(st);
    const b = spawnUnit(st, "USA", "occ-2-destructor", mar);
    const sub = spawnUnit(st, "BRA", "ori-2-submarino", vecina);
    sub.path = [mar]; // navegando: un Burke no oye a uno moderno parado ni en la celda de al lado
    check("el antibuque no ataca a un submarino", !launchMissile(st, b.id, "harpoon", vecina).ok && M.quedan(b, "harpoon") === 8);
    const hp = sub.hp;
    check("el ASROC sí", launchMissile(st, b.id, "asroc", vecina).ok, `${Math.round(km(mar, vecina))} km`);
    tickMissiles(st, 600);
    check("y solo él le hace daño", hp - sub.hp === 40);
  }

  // --- El escudo
  {
    let conEscudo = 0, sin = 0, gastados = 0;
    const N = 400;
    for (let i = 0; i < N; i++) for (const sam of [54, 0]) {
      const st = { units: [], countries: {} };
      const d = { id: 1, owner: "BRA", type: "occ-2-destructor", pos: mar, misiles: { sam } };
      const g = nuevoEstadoMini(d);
      const c = M.escudoNaval(g, mar, "USA", MISSILES.harpoon, 4);
      if (sam) { conEscudo += c; gastados += 54 - d.misiles.sam; } else sin += c;
    }
    check("un barco con SM derriba parte de la salva, nunca toda", conEscudo / N > 1.2 && conEscudo / N < 1.8, `${(conEscudo / N).toFixed(2)} de 4`);
    check("cada disparo gasta un SM, como mucho tres por ventana", gastados === N * SAM_CANALES);
    check("sin SM no hay escudo", sin === 0);
  }
  function nuevoEstadoMini(...units) {
    return { units, countries: { USA: { wars: ["BRA"] }, BRA: { wars: ["USA"] } } };
  }
  {
    // El avión que ataca a un Burke sin SM no recibe respuesta
    let tiros = 0;
    for (let i = 0; i < 60; i++) {
      const st = nuevo(); guerra(st);
      const b = spawnUnit(st, "BRA", "occ-2-destructor", mar);
      M.misilesDe(b).sam = i % 2 ? 0 : 10;
      const a = spawnUnit(st, "USA", "occ-2-bombardero", mar);
      const arma = Object.keys((await import("../js/engine/air-combat.js")).unitArmas(a)).find((id) => fireAirWeapon(st, a.id, id, b.id).ok);
      if (!arma) continue;
      if (i % 2 && (a.hp < unitDef(a.type).hp || b.misiles.sam !== 0)) tiros = -1e9;
      if (!(i % 2) && b.misiles.sam === 9) tiros++;
    }
    check("contra aviones: con SM responde y lo gasta; sin SM no responde", tiros > 0, `${tiros} respuestas`);
  }

  // --- Dónde y a qué ritmo se recarga
  const horasHastaLleno = (st, u, tope = 60) => {
    for (let h = 0.5; h <= tope; h += 0.5) { M.tickMisiles(st, 30); if (Object.entries(M.dotacion(u)).every(([id, n]) => u.misiles[id] >= n)) return h; }
    return Infinity;
  };
  const vaciar = (u) => { M.misilesDe(u); for (const id in u.misiles) u.misiles[id] = 0; };
  {
    const st = nuevo();
    const costa = [...S.provinces.values()].find((p) => !p.isSea && st.provinces[p.id].owner === "USA" && S.edges.get(p.id).some((e) => S.provinces.get(e.to)?.isSea));
    st.provinces[costa.id].buildings.puerto = 1;
    const u = spawnUnit(st, "USA", "occ-2-destructor", S.edges.get(costa.id).find((e) => S.provinces.get(e.to)?.isSea).to);
    vaciar(u);
    const previsto = M.costeRecarga(st, u);
    const din = st.countries.USA.resources.money;
    const h = horasHastaLleno(st, u);
    check("en puerto, lleno en 6 h", h >= 5.5 && h <= 6.5, `${h} h`);
    check("y cuesta lo que anunció el panel", Math.abs(din - st.countries.USA.resources.money - previsto.money) < 1, `${previsto.money} $ por ${previsto.n}`);

    const s2 = nuevo();
    const x = spawnUnit(s2, "USA", "occ-2-destructor", mar); vaciar(x);
    const s = spawnUnit(s2, "USA", "occ-2-suministro", mar);
    const h2 = horasHastaLleno(s2, x);
    check("parado junto al de suministros, 18 h", h2 >= 17.5 && h2 <= 18.5, `${h2} h`);
    vaciar(x); x.edgeLeft = { to: vecina, minutesLeft: 9e9, total: 9e9 }; s.edgeLeft = { ...x.edgeLeft };
    check("navegando sin formar, no carga", horasHastaLleno(s2, x) === Infinity);
    x.edgeLeft = s.edgeLeft = null; mergeUnits(s2, [x.id, s.id]);
    x.edgeLeft = { to: vecina, minutesLeft: 9e9, total: 9e9 }; s.edgeLeft = { ...x.edgeLeft };
    const h3 = horasHastaLleno(s2, x);
    check("navegando en la misma formación, 36 h", h3 >= 35.5 && h3 <= 36.5, `${h3} h`);
    // Lo mismo con órdenes y reloj de verdad: cruzar el Atlántico cargando
    {
      const { orderMove } = await import("../js/engine/movement.js");
      const s3 = nuevo();
      const p = spawnUnit(s3, "USA", "occ-2-destructor", mar), q = spawnUnit(s3, "USA", "occ-2-suministro", mar);
      vaciar(p); mergeUnits(s3, [p.id, q.id]);
      const lejos = sinCosta.map((c) => c.id).sort((a, b) => Math.abs(km(mar, a) - 1200) - Math.abs(km(mar, b) - 1200))[0];
      orderMove(s3, p, lejos); orderMove(s3, q, lejos);
      let juntos = true;
      for (let i = 0; i < 120; i++) { tick(s3, 6); if (p.pos !== q.pos) juntos = false; }
      const n = suma(p.misiles);
      check("en una travesía real de 12 h carga un tercio y no se separan", juntos && p.pos !== mar && n >= 28 && n <= 40, `${n} de 98`);
    }
    vaciar(x); s.owner = "BRA";
    check("el de otro país no sirve", (x.edgeLeft = s.edgeLeft = null, horasHastaLleno(s2, x) === Infinity));
    s.owner = "USA"; s2.countries.USA.resources.money = 0;
    check("sin dinero no entra ninguno", horasHastaLleno(s2, x, 20) === Infinity && suma(x.misiles) === 0);
    s2.countries.USA.resources.money = 5e6; declareWar(s2, "USA", "BRA"); spawnUnit(s2, "BRA", "ori-2-corbeta", mar);
    check("en pleno combate tampoco", /combate/.test(M.sitioRecarga(s2, x).motivo || ""));
  }

  // --- Cambiar el reparto
  {
    const st = nuevo();
    const u = spawnUnit(st, "USA", "occ-2-destructor", mar);
    const tierra = M.presetsCeldas(u.type).find((p) => p.key === "tierra").celdas;
    check("en el mar y solo, no se cambia", !M.setCeldas(st, u, tierra).ok && !u.celdas);
    spawnUnit(st, "USA", "occ-2-suministro", mar);
    const r = M.setCeldas(st, u, tierra);
    check("con el de suministros sí: sobra SM, falta Tomahawk", r.ok && u.misiles.sam === tierra.sam && u.misiles.tomahawk < tierra.tomahawk, r.msg);
    horasHastaLleno(st, u);
    check("y acaba con lo elegido", M.presetDe(u.type, u.misiles) === "tierra" && u.misiles.harpoon === 8);
    check("no admite más misiles que celdas, ni negativos", !M.setCeldas(st, u, { sam: 90, tomahawk: 1 }).ok && !M.setCeldas(st, u, { sam: -5, tomahawk: 9 }).ok);
    const viejo = JSON.parse(JSON.stringify(st)); const v = viejo.units[0]; delete v.misiles; delete v.celdas; delete v.mslT;
    check("un guardado viejo sale con la dotación completa", suma(M.misilesDe(v)) === 98 && strikeWeaponsFor(v.type).every((w) => salvasDe(v, w.weapon) > 0));
  }

  // --- Buque de suministros
  {
    const s = unitDef("occ-2-suministro"), o = unitDef("ori-2-suministro");
    check("hay uno por doctrina, a la velocidad de su portaviones", s.speed === unitDef("occ-2-portaviones").speed && o.speed === unitDef("ori-2-portaviones").speed);
    check("pelea como un transporte", combatDef({ type: "occ-2-suministro", pos: mar }).category === "transporte");
    const st = nuevo(); guerra(st);
    const s1 = spawnUnit(st, "USA", "occ-2-suministro", mar); const d1 = spawnUnit(st, "BRA", "ori-2-destructor", mar);
    for (let i = 0; i < 400 && st.units.includes(s1) && !s1.edgeLeft; i++) { st.time += 6; (await import("../js/engine/combat.js")).tickCombat(st, 6); }
    check("un destructor lo echa o lo hunde sin despeinarse", (!st.units.includes(s1) || !!s1.edgeLeft) && d1.hp > unitDef(d1.type).hp * 0.85 && Number.isFinite(d1.hp), `destructor ${Math.round(d1.hp)} HP`);
  }

  // --- Los bots
  {
    const st = nuevo();
    const costa = [...S.provinces.values()].find((p) => !p.isSea && st.provinces[p.id].owner === "BRA" && S.edges.get(p.id).some((e) => S.provinces.get(e.to)?.isSea));
    st.provinces[costa.id].buildings.puerto = 2;
    const lejos = sinCosta.map((p) => p.id).filter((id) => km(id, costa.id) > 300 && km(id, costa.id) < 700)[0];
    const u = spawnUnit(st, "BRA", "ori-2-destructor", lejos);
    aiRecarga(st, "BRA", new Set());
    check("bot: lleno no se mueve", !u.path.length && !u.recarga);
    vaciar(u);
    aiRecarga(st, "BRA", new Set());
    const fin = u.path[u.path.length - 1];
    check("bot: vacío, vuelve a su puerto", u.recarga && !!fin && S.edges.get(fin).some((e) => st.provinces[e.to]?.owner === "BRA" && st.provinces[e.to].buildings.puerto > 0));
    for (let i = 0; i < 48 * 8 && u.recarga; i++) { tick(st, 30); aiRecarga(st, "BRA", new Set()); }
    check("bot: recarga y queda libre", !u.recarga && M.fraccionMisiles(u) >= 0.95, `${Math.round(M.fraccionMisiles(u) * 100)} %`);

    // Regresión: `isSea` es undefined en tierra y los bots descartaban toda la costa
    {
      const { aiTickAll } = await import("../js/engine/ai.js");
      const s = nuevo(); declareWar(s, "BRA", "ARG");
      const playa = S.land.find((p) => !p.isSea && s.provinces[p.id].owner === "ARG" && S.edges.get(p.id).some((e) => S.provinces.get(e.to)?.isSea));
      const d = spawnUnit(s, "BRA", "ori-2-destructor", S.edges.get(playa.id).find((e) => S.provinces.get(e.to)?.isSea).to);
      for (let i = 0; i < 6; i++) spawnUnit(s, "ARG", "ori-2-infanteria", playa.id);
      aiTickAll(s);
      check("bot: su destructor bombardea la tropa de la costa", s.missiles?.some((m) => m.owner === "BRA" && m.weaponId === "tomahawk") && d.misiles.tomahawk === 2);
      const base = S.land.find((p) => !p.isSea && s.provinces[p.id].owner === "BRA" && S.edges.get(p.id).some((e) => S.provinces.get(e.to)?.isSea));
      s.provinces[base.id].buildings.puerto = 2;
      s.missiles = []; d.mslCd = {}; d.misiles.tomahawk = 0; d.path = []; d.edgeLeft = null;
      aiRecarga(s, "BRA", new Set());
      check("bot: agotados los de tierra, se va a recargar aunque le queden antibuque", d.recarga === true);
    }

    const s2 = nuevo();
    const x = spawnUnit(s2, "BRA", "ori-2-destructor", mar); vaciar(x);
    const cerca = S.edges.get(vecina).map((e) => e.to).find((id) => id !== mar && S.provinces.get(id)?.isSea);
    const sum = spawnUnit(s2, "BRA", "ori-2-suministro", cerca);
    aiRecarga(s2, "BRA", new Set());
    check("bot: con suministros cerca, el barco espera y el otro acude", !x.path.length && x.recarga && sum.path[sum.path.length - 1] === mar);
  }
}

// =====================================================================
section("[12] Ver y ser visto: radar, sonar y aviso de quién dispara (js/engine/sensors.js)");
{
  const { newGame, spawnUnit, declareWar, S, unitDef, distKm, intelFor, repararGuardado, availableVariants } = await import("../js/engine/state.js");
  const Z = await import("../js/engine/sensors.js");
  const { RUIDO_QUIETO } = await import("../js/data/sensors-data.js");
  const { launchMissile, tickMissiles } = await import("../js/engine/missiles.js");
  const { tickCombat } = await import("../js/engine/combat.js");
  const { radarContacts, guardiaDeCubierta } = await import("../js/engine/air-combat.js");
  const { aiOjos } = await import("../js/engine/ai-naval.js");
  const { canOverfly, orderAttack, tickHunt } = await import("../js/engine/movement.js");
  const { tick } = await import("../js/engine/sim.js");
  const km = (a, b) => distKm([S.provinces.get(a).cx, S.provinces.get(a).cy], [S.provinces.get(b).cx, S.provinces.get(b).cy]);
  const mares = [...S.provinces.values()].filter((p) => p.isSea);
  const adentro = mares.filter((p) => (S.edges.get(p.id) || []).every((e) => S.provinces.get(e.to)?.isSea));
  const mar = adentro[Math.floor(adentro.length / 2)].id;
  // Celda de mar abierto a entre a y b km
  const aKm = (a, b) => adentro.map((p) => p.id).find((id) => km(mar, id) >= a && km(mar, id) <= b);
  const nuevo = () => {
    const st = newGame("USA");
    declareWar(st, "USA", "BRA");
    st.units = [];
    for (const iso in st.countries) Object.assign(st.countries[iso].resources, { money: 5e6, supplies: 1e6, fuel: 1e6, manpower: 1e6 });
    return st;
  };
  const otra = (st) => { st.time += 1; }; // la niebla se guarda por instante

  // --- Radar de superficie: cerca identifica, lejos solo un contacto, más lejos nada
  {
    const st = nuevo();
    spawnUnit(st, "USA", "occ-2-destructor", mar);
    const s = Z.sensoresDe("occ-2-destructor");
    const it = intelFor(st, "USA");
    const cerca = aKm(100, s.identifica), lejos = aKm(s.identifica + 5, s.superficie), fuera = aKm(s.superficie + 30, 500);
    check("un destructor identifica barcos cerca", it.strong.has(cerca), `${Math.round(km(mar, cerca))} km`);
    check("más lejos solo sabe que hay algo", it.weak.has(lejos) && !it.strong.has(lejos), `${Math.round(km(mar, lejos))} km`);
    check("y fuera de su radar no ve nada", !it.union.has(fuera), `${Math.round(km(mar, fuera))} km`);
    check("ve menos de lo que alcanza un Harpoon", s.superficie < 450);
    check("el radar no descubre lo que hay en tierra", [...it.strong].every((id) => S.provinces.get(id).isSea || st.provinces[id].owner === "USA" || st.provinces[id].occupier === "USA"));
    const e = spawnUnit(st, "USA", "occ-2-awacs", mar);
    otra(st);
    check("con un Hawkeye en el aire, sí ve ese barco", intelFor(st, "USA").union.has(fuera));
    st.units = [spawnUnit(st, "USA", "occ-2-portaviones", mar), Object.assign(e, { embarked: 0 })];
    e.embarked = st.units[0].id;
    otra(st);
    check("a bordo del portaviones trabaja igual", intelFor(st, "USA").union.has(fuera) && Z.sensoresAhora(st, st.units[0]).ojo === "E-2D Hawkeye");
  }

  // --- Submarinos: ver la celda no basta, hay que oírlo
  {
    const st = nuevo();
    const f = spawnUnit(st, "USA", "occ-2-fragata", mar);
    const s = Z.sensoresDe(f.type);
    const pid = aKm(s.sonar * 0.85 * RUIDO_QUIETO + 5, Math.min(s.sonar * 0.85 - 5, s.identifica));
    const sub = spawnUnit(st, "BRA", "ori-2-submarino", pid);
    check("quieto, no se le ve aunque su celda esté a la vista", intelFor(st, "USA").strong.has(pid) && !Z.seVe(st, "USA", sub), `${Math.round(km(mar, pid))} km`);
    check("ni se le puede tirar un ASROC", !launchMissile(st, spawnUnit(st, "USA", "occ-2-destructor", mar).id, "asroc", pid).ok);
    sub.path = [mar]; otra(st);
    check("navegando hace ruido y la fragata lo oye", Z.seVe(st, "USA", sub));
    st.units = [sub, spawnUnit(st, "USA", "occ-2-portaviones", mar)]; otra(st);
    check("un portaviones solo va sordo", !Z.seVe(st, "USA", sub));
    check("y el submarino a él sí lo oye", Z.seVe(st, "BRA", st.units[1]));
    sub.path = []; sub.pos = mar; otra(st);
    check("en la misma celda se descubre siempre", Z.seVe(st, "USA", sub));
    check("vale igual para los dos bandos", (() => {
      const x = nuevo(); spawnUnit(x, "BRA", "ori-2-fragata", mar);
      const o = spawnUnit(x, "USA", "occ-2-submarino", pid);
      const quieto = Z.seVe(x, "BRA", o); o.path = [mar]; otra(x);
      return !quieto && Z.seVe(x, "BRA", o);
    })());
    // Perder el contacto acaba con la persecución
    const p = nuevo();
    const caza = spawnUnit(p, "USA", "occ-2-fragata", mar), huye = spawnUnit(p, "BRA", "ori-2-submarino", pid);
    caza.task = { kind: "hunt", targetId: huye.id };
    tickHunt(p, 1);
    check("si se pierde el contacto, se deja de perseguir", !caza.task);
  }

  // --- Helicóptero antisubmarino
  {
    const st = nuevo();
    const cv = spawnUnit(st, "USA", "occ-2-portaviones", mar);
    const h = spawnUnit(st, "USA", "occ-2-helicoptero-asw", mar); h.embarked = cv.id;
    const pid = aKm(90, 150);
    const sub = spawnUnit(st, "BRA", "ori-2-submarino", pid);
    check("desde la cubierta oye a un submarino parado", Z.seVe(st, "USA", sub), `${Math.round(km(mar, pid))} km`);
    guardiaDeCubierta(st);
    check("y le suelta un torpedo sin que nadie lo mande", st.missiles?.length === 1 && st.missiles[0].weaponId === "mk54" && h.embarked === cv.id);
    let bajo = false;
    for (let i = 0; i < 40 && !bajo; i++) { tickMissiles(st, 600); bajo = sub.hp < unitDef(sub.type).hp || !st.units.includes(sub); if (!bajo) { h.ammo = null; h.rearm = null; st.missiles = []; otra(st); guardiaDeCubierta(st); } }
    check("que le hace daño", bajo);
    const pz = nuevo(); pz.countries.USA.wars = []; pz.countries.BRA.wars = [];
    const c2 = spawnUnit(pz, "USA", "occ-2-portaviones", mar), h2 = spawnUnit(pz, "USA", "occ-2-helicoptero-asw", mar); h2.embarked = c2.id;
    spawnUnit(pz, "BRA", "ori-2-submarino", pid);
    guardiaDeCubierta(pz);
    check("en paz no dispara a nadie", !pz.missiles?.length);
  }

  // --- Quién dispara
  {
    const st = nuevo();
    const yo = spawnUnit(st, "USA", "occ-2-corbeta", mar);
    const pid = aKm(300, 420);
    const el = spawnUnit(st, "BRA", "ori-2-destructor", pid); el.radarOff = true; // callado: solo lo delata disparar
    spawnUnit(st, "BRA", "ori-2-awacs", pid);
    const arma = "harpoon";
    const r = launchMissile(st, el.id, arma, mar);
    const aviso = st.log.at(-1);
    check("te avisan de que te disparan", r.ok && aviso.kind === "alerta", r.msg || aviso.msg);
    const conRadar = Z.sensoresDe(yo.type).aereo > 0;
    check("con radar, dice quién, a qué distancia y por dónde", conRadar && /km al /.test(aviso.msg) && !st.missiles[0].oculto);
    otra(st);
    check("y el que dispara queda en el mapa unas horas", Z.seVe(st, "USA", el));
    st.time += 60 * 5;
    check("pero luego se pierde", !Z.seVe(st, "USA", el));
    const ciego = nuevo();
    spawnUnit(ciego, "USA", "occ-2-suministro", mar);
    const e2 = spawnUnit(ciego, "BRA", "ori-2-destructor", pid); e2.radarOff = true; spawnUnit(ciego, "BRA", "ori-2-awacs", pid);
    launchMissile(ciego, e2.id, arma, mar);
    const a2 = ciego.log.at(-1);
    check("sin radar solo sabes que vienen", /no se sabe quién/.test(a2.msg) && !a2.msg.includes("Brasil") && ciego.missiles[0].oculto === true && !Z.seVe(ciego, "USA", e2), a2.msg);
  }

  // --- El radar de los barcos alimenta a los cazas
  {
    const st = nuevo();
    const pid = aKm(300, 420);
    const c = spawnUnit(st, "USA", "occ-1-caza", aKm(1500, 1700));
    const x = spawnUnit(st, "BRA", "ori-2-caza", pid);
    const antes = radarContacts(st, c).some((k) => k.unit === x);
    spawnUnit(st, "USA", "occ-3-destructor", mar);
    check("un caza lejano ve lo que ve el radar del destructor", !antes && radarContacts(st, c).some((k) => k.unit === x));
  }

  // --- Los aparatos nuevos
  {
    const ids = ["occ-2-awacs", "ori-2-awacs", "occ-2-helicoptero-asw", "ori-2-helicoptero-asw"];
    check("los cuatro son de tier 2, vuelan y caben en un portaviones", ids.every((i) => unitDef(i).tier === 2 && unitDef(i).air && AIR_LOADOUTS[i]));
    check("un radar volador no entra en aguas neutrales gratis", !canOverfly({ type: "occ-2-awacs" }) && !canOverfly({ type: "ori-2-awacs" }));
    const st = nuevo(); st.countries.USA.researchedTier = 3;
    check("quien pide helicópteros para tierra no recibe un Seahawk", availableVariants(st, "USA", "helicoptero").every((v) => !v.aMano) && !availableVariants(st, "USA", "awacs").length);
    const aw = spawnUnit(st, "USA", "occ-2-awacs", mar), d = spawnUnit(st, "BRA", "ori-2-destructor", mar);
    for (let i = 0; i < 20; i++) tickCombat(st, 6);
    check("sobrevuela sin combatir", aw.hp === 100 && d.hp === unitDef(d.type).hp && !aw.edgeLeft);
  }

  // --- Avión y barco en la misma celda: la cuenta daba NaN y eran inmortales
  {
    const st = nuevo();
    const h = spawnUnit(st, "USA", "occ-2-helicoptero", mar), d = spawnUnit(st, "BRA", "ori-2-destructor", mar);
    const a = spawnUnit(st, "USA", "occ-2-caza", mar);
    for (let i = 0; i < 10; i++) tickCombat(st, 6);
    check("avión contra barco da números, no NaN", [h, d, a].every((u) => Number.isFinite(u.hp)), [h, d, a].map((u) => Math.round(u.hp)).join(" · "));
    d.hp = null; h.morale = null;
    const viejo = repararGuardado(JSON.parse(JSON.stringify(st)));
    check("y un guardado con ese fallo se arregla al cargar", viejo.units.every((u) => Number.isFinite(u.hp) && u.hp > 0 && u.morale !== null));
  }

  // --- Los bots
  {
    const st = nuevo();
    const base = S.land.find((p) => !p.isSea && st.provinces[p.id].owner === "BRA" && S.edges.get(p.id).some((e) => S.provinces.get(e.to)?.isSea));
    const orilla = S.edges.get(base.id).find((e) => S.provinces.get(e.to)?.isSea).to;
    st.countries.BRA.researchedTier = 2;
    for (const id in st.provinces) st.provinces[id].buildings.aerobase = 0;
    st.provinces[base.id].buildings.aerobase = 2;
    const encargados = () => Object.values(st.provinces).flatMap((p) => p.recruits || []).map((r) => r.type).join();
    for (let i = 0; i < 2; i++) spawnUnit(st, "BRA", "ori-2-fragata", orilla);
    aiOjos(st, "BRA");
    check("bot: con dos barcos no gasta en ojos", !encargados());
    spawnUnit(st, "BRA", "ori-2-destructor", orilla);
    aiOjos(st, "BRA"); aiOjos(st, "BRA"); aiOjos(st, "BRA");
    check("bot: con flota encarga un radar volador y un antisubmarino, uno de cada", encargados() === "eur-2-awacs,eur-2-helicoptero-asw", encargados());
    const a = spawnUnit(st, "BRA", "occ-2-awacs", base.id);
    aiOjos(st, "BRA");
    check("bot: y los pone a patrullar sobre la flota", a.standing?.kind === "patrol" && a.standing.pid === orilla);
    st.countries.BRA.wars = [];
    aiOjos(st, "BRA");
    check("bot: en paz los recoge", !a.standing);
  }

  // --- Una partida entera con todo dentro
  {
    const st = newGame("USA"); declareWar(st, "USA", "BRA");
    for (const t of ["occ-2-awacs", "occ-2-helicoptero-asw", "occ-3-portaviones", "occ-3-submarino"]) spawnUnit(st, "USA", t, mar);
    for (const t of ["ori-2-awacs", "ori-3-submarino", "ori-2-destructor"]) spawnUnit(st, "BRA", t, aKm(90, 200));
    for (let i = 0; i < 48; i++) tick(st, 30);
    check("un día de simulación sin un solo NaN", st.units.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.morale ?? 1)));
  }
}

// ---------- [13] Antibuque de avión, rumbo al portaviones y escoltas ----------
console.log("\n[13] Antibuque de avión y escoltas a un botón");
{
  const AC = await import("../js/engine/air-combat.js");
  const D = await import("../js/data/air-combat-data.js");
  const M = await import("../js/engine/movement.js");
  const F = await import("../js/engine/formations.js");
  const { S, newGame, spawnUnit, declareWar, distKm } = await import("../js/engine/state.js");
  const { tick } = await import("../js/engine/sim.js");
  const nuevo = () => {
    const st = newGame("USA");
    st.units = [];
    for (const iso in st.countries) st.countries[iso].wars = [];
    declareWar(st, "USA", "BRA");
    Object.assign(st.countries.USA.resources, { money: 9e6, supplies: 9e6 });
    Object.assign(st.countries.BRA.resources, { money: 9e6, supplies: 9e6 });
    return st;
  };
  const esMar = (id) => !!S.provinces.get(id)?.isSea;
  // Una celda de alta mar y las que tiene alrededor, a 1, 2, 3… saltos por agua
  const costa = (iso, st) => S.land.find((p) => !p.isSea && st.provinces[p.id].owner === iso && S.edges.get(p.id).some((e) => esMar(e.to)));
  const saltos = (desde) => {
    const d = new Map([[desde, 0]]), q = [desde];
    while (q.length) { const a = q.shift(); for (const e of S.edges.get(a) || []) if (esMar(e.to) && !d.has(e.to)) { d.set(e.to, d.get(a) + 1); q.push(e.to); } }
    return d;
  };
  const llenar = (st, n = 400) => { for (let i = 0; i < n; i++) AC.tickRearm(st, 10); };

  // --- Los datos
  {
    const cazas = ["occ-2-caza", "occ-3-caza-f35", "ori-2-caza", "ori-3-caza"];
    check("los cuatro cazas de cubierta tienen misión de hundir barcos", cazas.every((t) => AC.misionesDe(t).some((m) => m.key === "mar")));
    check("y respeta sus topes", cazas.every((t) => Object.entries(D.AIR_CARGAS[t].misiones.mar).every(([id, n]) => n <= (D.AIR_CARGAS[t].tope?.[id] ?? n))));
    const { SPRITES } = await import("../js/data/sprites.js");
    const fs = await import("node:fs");
    const anti = Object.values(D.AIR_WEAPONS).filter((w) => w.antibuque);
    check("todo antibuque de avión tiene dibujo", anti.length === 7 && anti.every((w) => fs.existsSync(new URL("../" + SPRITES.proyectiles[w.id], import.meta.url))));
    check("hunde barcos y suministros; ni tierra ni submarinos", anti.every((w) => !AC.weaponCanTarget(w, { type: "ori-2-destructor" }) && !AC.weaponCanTarget(w, { type: "ori-2-suministro" })
      && AC.weaponCanTarget(w, { type: "ori-2-submarino" }) && AC.weaponCanTarget(w, { type: "ori-2-mbt" })));
  }

  // --- Disparar de verdad, y la firma del F-35
  {
    const st = nuevo();
    const cerca = (p) => S.edges.get(p.id).map((e) => S.provinces.get(e.to)).find((m) => m?.isSea && distKm([p.cx, p.cy], [m.cx, m.cy]) < 400);
    const base = S.land.find((p) => !p.isSea && st.provinces[p.id].owner === "USA" && cerca(p));
    st.provinces[base.id].buildings.aerobase = 1;
    const orilla = cerca(base).id;
    const f18 = spawnUnit(st, "USA", "occ-2-caza", base.id);
    const d = spawnUnit(st, "BRA", "ori-2-destructor", orilla);
    check("montar Harpoon en base", AC.setCarga(st, f18, "mar").ok && AC.cargaMision(f18) === "mar" && !f18.ammo.harpoon);
    llenar(st);
    check("se cargan pagando", f18.ammo.harpoon === 4 && st.countries.USA.resources.money <= 9e6 - 32000);
    const r = AC.fireAirWeapon(st, f18.id, "harpoon", d.id);
    check("y se disparan contra un destructor", r.ok && f18.ammo.harpoon === 3 && st.missiles.length === 1, r.msg);
    let dio = 0;
    for (let i = 0; i < 400; i++) { d.hp = 9999; AC.resolveAirImpact(st, st.missiles[0]); if (d.hp < 9999) dio++; }
    check("el destructor derriba parte y otra parte le da", dio > 20 && dio < 300, `${Math.round(dio / 4)} % de impactos`);
    check("no admite más de cuatro", !AC.setCarga(st, f18, "propia", { harpoon: 5 }).ok);

    const f35 = spawnUnit(st, "USA", "occ-3-caza-f35", base.id);
    AC.setCarga(st, f35, "mar");
    check("el F-35 con JSM sigue furtivo", AC.rcsOf(f35) >= 0.6 && M.canOverfly(f35));
    AC.setCarga(st, f35, "propia", { lrasm: 2, aim120: 2 });
    check("con LRASM por fuera se le ve y ya no cruza países neutrales", AC.rcsOf(f35) < 0.2 && !M.canOverfly(f35));
    AC.setCarga(st, f35, "mixta");
    check("al quitarlos vuelve a ser furtivo", AC.rcsOf(f35) >= 0.6 && M.canOverfly(f35));
  }

  // --- Los bots
  {
    const st = nuevo();
    const base = costa("BRA", st);
    st.provinces[base.id].buildings.aerobase = 1;
    const orilla = S.edges.get(base.id).find((e) => esMar(e.to)).to;
    const cazas = [1, 2, 3, 4, 5, 6].map(() => spawnUnit(st, "BRA", "ori-2-caza", base.id));
    const con = () => cazas.filter((u) => AC.cargaMision(u) === "mar").length;
    const vis = { union: new Set([orilla]) };
    AC.aiCargas(st, "BRA", vis);
    check("bot: sin barcos a la vista no toca nada", con() === 0);
    for (let i = 0; i < 5; i++) spawnUnit(st, "USA", "occ-2-destructor", orilla);
    for (let i = 0; i < 5; i++) AC.aiCargas(st, "BRA", vis);
    check("bot: con barcos arma un tercio, no más", con() === 2, `${con()} de 6`);
    st.countries.BRA.wars = [];
    AC.aiCargas(st, "BRA", vis);
    check("bot: en paz vuelve a la de fábrica", con() === 0);
  }

  // --- El avión no pierde el portaviones aunque se mueva
  {
    const st = nuevo();
    st.countries.USA.wars = []; st.countries.BRA.wars = [];
    const base = costa("USA", st);
    st.provinces[base.id].buildings.aerobase = 1;
    const mares = saltos(S.edges.get(base.id).find((e) => esMar(e.to)).to);
    const celda = [...mares].find(([, n]) => n === 3)[0];
    const c = spawnUnit(st, "USA", "occ-2-portaviones", celda), c2 = spawnUnit(st, "USA", "occ-2-portaviones", celda);
    const a = spawnUnit(st, "USA", "occ-2-caza", base.id);
    check("sale hacia el portaviones", M.orderBoard(st, a, c));
    check("y otro portaviones no se lo lleva", !AC.boardingCandidates(st, c2).libres.includes(a) && AC.carrierFreeEta(st, c) === 40);
    st.units = st.units.filter((u) => u !== c2);
    let saltosDados = 0, antes = a.pos;
    for (let i = 0; i < 4000 && !a.embarked && a.task; i++) {
      M.tickMovement(st, 2); M.tickBoard(st);
      if (a.pos !== antes) { antes = a.pos; saltosDados++; }
      if (saltosDados === 1 && c.pos === celda) c.pos = S.edges.get(celda).find((e) => mares.get(e.to) === 2)?.to || c.pos; // zarpa a medio vuelo
    }
    check("el portaviones se mueve a medio vuelo y aun así aponta", a.embarked === c.id && c.pos !== celda, `${saltosDados} saltos`);
  }

  // --- Escoltas
  {
    const st = nuevo();
    st.countries.USA.wars = []; st.countries.BRA.wars = [];
    const mares = saltos(S.edges.get(costa("USA", st).id).find((e) => esMar(e.to)).to);
    const a = (n) => [...mares].find(([, k]) => k === n)[0];
    const c = spawnUnit(st, "USA", "occ-2-portaviones", a(0));
    const cerca = spawnUnit(st, "USA", "occ-2-destructor", a(2)), lejos = spawnUnit(st, "USA", "occ-2-destructor", a(6));
    spawnUnit(st, "BRA", "ori-2-destructor", a(1));
    const libres = M.escoltasLibres(st, c);
    check("salen los barcos propios libres, el más cercano primero", libres.length === 2 && libres[0].km <= libres[1].km);
    check("acuden varios de la misma clase", M.orderJoin(st, cerca, c) && M.orderJoin(st, lejos, c) && M.escoltasEnCamino(st, c).length === 2 && M.sitioEnGrupo(st, c) === F.MAX_MEMBERS - 3);
    check("en camino ya no están libres", !M.escoltasLibres(st, c).length);
    let movido = false;
    for (let i = 0; i < 20000 && !(cerca.formation && lejos.formation); i++) {
      M.tickMovement(st, 5); M.tickJoin(st);
      if (i === 5 && !movido) { movido = true; M.orderMove(st, c, a(1)); } // el portaviones también navega
    }
    check("siguen al portaviones y se unen al llegar", movido && !!c.formation && [cerca, lejos].every((u) => u.formation === c.formation && u.pos === c.pos && !u.task), F.formationName(st, c.formation));

    // Tope y portaviones hundido
    for (let i = 0; i < 14; i++) spawnUnit(st, "USA", "occ-2-fragata", c.pos);
    for (const x of M.escoltasLibres(st, c)) M.orderJoin(st, x.unit, c);
    M.tickJoin(st);
    check("el grupo nunca pasa de su tope", F.formationMembers(st, c.formation).length === F.MAX_MEMBERS && M.sitioEnGrupo(st, c) === 0 && !st.units.some((u) => u.task?.kind === "join"));
    const c3 = spawnUnit(st, "USA", "occ-2-portaviones", a(0)), solo = spawnUnit(st, "USA", "occ-2-fragata", a(6));
    M.orderJoin(st, solo, c3); c3.dead = true;
    for (let i = 0; i < 5000 && solo.task; i++) { M.tickMovement(st, 5); M.tickJoin(st); }
    check("si hunden el portaviones, la escolta queda libre", !solo.task && !solo.formation);

    // Guardar a mitad de viaje
    const c4 = spawnUnit(st, "USA", "occ-2-portaviones", a(0)), viaja = spawnUnit(st, "USA", "occ-2-fragata", a(3));
    M.orderJoin(st, viaja, c4);
    const copia = JSON.parse(JSON.stringify(st));
    const v2 = copia.units.find((u) => u.id === viaja.id);
    for (let i = 0; i < 5000 && v2.task; i++) { M.tickMovement(copia, 5); M.tickJoin(copia); }
    check("una partida guardada a medias sigue el viaje", !!v2.formation);
  }

  // --- Todo junto en el motor de verdad
  {
    const st = newGame("USA"); declareWar(st, "USA", "BRA");
    const mares = saltos(S.edges.get(costa("BRA", st).id).find((e) => esMar(e.to)).to);
    const b = costa("BRA", st); st.provinces[b.id].buildings.aerobase = 2;
    for (let i = 0; i < 3; i++) spawnUnit(st, "BRA", "ori-2-caza", b.id);
    const c = spawnUnit(st, "USA", "occ-3-portaviones", [...mares].find(([, n]) => n === 1)[0]);
    M.orderJoin(st, spawnUnit(st, "USA", "occ-2-destructor", [...mares].find(([, n]) => n === 4)[0]), c);
    for (let i = 0; i < 96; i++) tick(st, 30);
    check("dos días de guerra sin un solo NaN", st.units.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.morale ?? 1)));
  }
}

// =====================================================================
section("[14] Reglas de batalla: salva conjunta, escoltas, radar y cubierta (js/engine/naval-battle.js)");
{
  const { newGame, spawnUnit, declareWar, S, unitDef, distKm, maxHp, cubiertaRota } = await import("../js/engine/state.js");
  const B = await import("../js/engine/naval-battle.js");
  const { seVe, sensoresAhora } = await import("../js/engine/sensors.js");
  const { misilesDe } = await import("../js/engine/ship-missiles.js");
  const { launchMissile, tickMissiles } = await import("../js/engine/missiles.js");
  const { mergeUnits, setAnillo, anilloAbierto, numerarFormaciones } = await import("../js/engine/formations.js");
  const { setCarga, launchFromCarrier, landOnCarrier, rearmBlocker, fireAirWeapon, unitArmas } = await import("../js/engine/air-combat.js");
  const { regenTick } = await import("../js/engine/economy.js");
  const { aiSalvas } = await import("../js/engine/ai-naval.js");
  const { intelFor } = await import("../js/engine/state.js");
  const { tickCombat } = await import("../js/engine/combat.js");
  const { tick } = await import("../js/engine/sim.js");
  const { VENTANA_MIN } = await import("../js/data/batalla-naval-data.js");
  const km = (a, b) => distKm([S.provinces.get(a).cx, S.provinces.get(a).cy], [S.provinces.get(b).cx, S.provinces.get(b).cy]);
  const mares = S.provinceList.filter((p) => p.isSea && (S.edges.get(p.id) || []).every((e) => S.provinces.get(e.to)?.isSea)).map((p) => p.id);
  const mar = mares[Math.floor(mares.length / 2)];
  const aKm = (x, y) => mares.find((id) => km(id, mar) > x && km(id, mar) < y);
  const nuevo = () => {
    const st = newGame("USA");
    declareWar(st, "USA", "BRA");
    st.units = []; st.missiles = [];
    for (const iso in st.countries) Object.assign(st.countries[iso].resources, { money: 5e6, supplies: 1e6, fuel: 1e6, manpower: 1e6 });
    return st;
  };
  const grupo = (st, iso, pos, tipos) => { const us = tipos.map((t) => spawnUnit(st, iso, t, pos)); mergeUnits(st, us.map((u) => u.id)); return us; };
  const cerca = aKm(200, 270);

  // --- Salva conjunta
  {
    const st = nuevo();
    const [cv, d1, d2, d3] = grupo(st, "USA", mar, ["occ-2-portaviones", "occ-2-destructor", "occ-2-destructor", "occ-2-destructor"]);
    const f = spawnUnit(st, "USA", "occ-2-caza", mar); f.embarked = cv.id; setCarga(st, f, "mar"); f.ammo = null;
    const malo = spawnUnit(st, "BRA", "ori-2-portaviones", cerca);
    malo.hp = 1e6; // que no se hunda antes del último misil: entonces llegaban 15 y la prueba fallaba 1 de cada 30 veces
    const L = B.listosSalva(st, cv, cerca);
    check("cuenta los barcos y los escuadrones que pueden tirar", L.barcos === 3 && L.escuadrones === 1 && L.n === 12 + unitArmas(f).harpoon, JSON.stringify([L.barcos, L.escuadrones, L.n]));
    const r = B.salvaConjunta(st, d1.id, cerca);
    check("sale toda junta y llega a la vez", r.ok && r.n === L.n && new Set(st.missiles.map((m) => m.minutesLeft)).size === 1, r.msg);
    check("cada barco gasta los suyos y el avión vuelve a bordo", [d1, d2, d3].every((d) => misilesDe(d).harpoon === 4) && f.embarked === cv.id);
    check("y se cuenta en una sola línea", (tickMissiles(st, 600), st.log.filter((l) => /^Llegan 16 misiles/.test(l.msg)).length === 1), st.log.at(-1)?.msg);
    check("sin nadie enfrente no dispara", !B.salvaConjunta(st, d1.id, aKm(100, 150)).ok);
    check("contra tierra tampoco", !B.salvaConjunta(st, d1.id, S.land.find((p) => !p.isSea).id).ok);
    check("recargando, lo dice", (malo.hp = maxHp(malo.type), /listos/.test(B.salvaConjunta(st, d1.id, cerca).msg)));
  }
  // --- Junta satura, por tandas no
  {
    const pasan = (tandas) => {
      let dan = 0;
      for (let i = 0; i < 150; i++) {
        const st = { time: 0, units: [], log: [], stats: { lost: {} }, countries: { USA: { wars: ["BRA"] }, BRA: { wars: ["USA"] } } };
        for (let k = 0; k < 4; k++) st.units.push({ id: k, owner: "BRA", type: "occ-2-destructor", pos: mar, hp: 1e6, morale: 1, misiles: { sam: 54 } });
        for (let t = 0; t < tandas; t++) { st.time = t * (VENTANA_MIN + 1); for (let n = 0; n < 24 / tandas; n++) if (B.golpeNaval(st, { owner: "USA", pid: mar, w: { id: "harpoon", nombre: "x" }, danio: 1 }).r === "impacta") dan++; }
      }
      return dan / 150;
    };
    const junta = pasan(1), sueltas = pasan(6);
    check("24 misiles juntos dan mucho más que en seis tandas", junta > sueltas * 1.5, `${junta.toFixed(1)} frente a ${sueltas.toFixed(1)}`);
  }
  // --- Escoltas que tapan, y formación
  {
    const alCentro = (abierta, solo) => {
      let n = 0, tot = 0;
      for (let i = 0; i < 600; i++) {
        const st = { time: i * 100, units: [], log: [], stats: { lost: {} }, formaciones: { f1: { abierto: abierta } }, countries: { USA: { wars: ["BRA"] }, BRA: { wars: ["USA"] } } };
        for (const t of solo ? ["occ-2-portaviones"] : ["occ-2-portaviones", "occ-2-corbeta", "occ-2-corbeta"]) st.units.push({ id: st.units.length, owner: "BRA", type: t, pos: mar, hp: 1e6, morale: 1, formation: "f1" });
        const g = B.golpeNaval(st, { owner: "USA", pid: mar, w: { id: "harpoon", nombre: "x" }, danio: 1 });
        tot++; if (g.t?.type === "occ-2-portaviones") n++;
      }
      return n / tot;
    };
    const c = alCentro(false), a = alCentro(true), s = alCentro(false, true);
    check("cerrada tapa más que abierta, y solo no lo tapa nadie", c < 0.4 && a > 0.55 && a < 0.75 && s === 1, `${c.toFixed(2)} · ${a.toFixed(2)} · ${s}`);
    const st = nuevo();
    const [d] = grupo(st, "USA", mar, ["occ-2-destructor", "occ-2-fragata"]);
    const antes = sensoresAhora(st, d).superficie;
    setAnillo(st, d.formation, true); numerarFormaciones(st);
    check("abierta ve más lejos y se guarda con la partida", sensoresAhora(st, d).superficie > antes && anilloAbierto(JSON.parse(JSON.stringify(st)), d));
    setAnillo(st, d.formation, false);
    check("y se puede volver a cerrar", !anilloAbierto(st, d) && sensoresAhora(st, d).superficie === antes);
  }
  // --- Radar apagado
  {
    const pid = aKm(330, 400);
    const st = nuevo();
    const yo = spawnUnit(st, "USA", "occ-2-destructor", mar), el = spawnUnit(st, "BRA", "ori-2-destructor", pid);
    yo.radarOff = true;
    check("callado, oyes al que lleva el radar encendido", seVe(st, "USA", el), `${Math.round(km(mar, pid))} km`);
    check("y él a ti no te ve", !seVe(st, "BRA", yo));
    st.time += 1; el.radarOff = true;
    check("callados los dos, no se ve nadie", !seVe(st, "USA", el) && !seVe(st, "BRA", yo));
    check("sin radar tampoco ves aviones", sensoresAhora(st, yo).aereo === 0 && sensoresAhora(st, yo).sonar > 0);
  }
  // --- Cazas de guardia
  {
    let cortados = 0, conMar = 0;
    for (let i = 0; i < 60; i++) for (const mision of ["aire", "mar"]) {
      const st = nuevo();
      const cv = spawnUnit(st, "BRA", "occ-2-portaviones", cerca);
      const g = spawnUnit(st, "BRA", "occ-2-caza", cerca); g.embarked = cv.id; setCarga(st, g, mision); g.ammo = null;
      const a = spawnUnit(st, "USA", "occ-2-caza", mar); a.embarked = spawnUnit(st, "USA", "occ-2-portaviones", mar).id; setCarga(st, a, "mar"); a.ammo = null; a.embarked = null;
      spawnUnit(st, "USA", "occ-2-awacs", mar);
      if (fireAirWeapon(st, a.id, "harpoon", cv.id).cortado) mision === "aire" ? cortados++ : conMar++;
    }
    check("los cazas reservados cortan el paso; los cargados de antibuque, no", cortados > 5 && conMar === 0, `${cortados} de 60`);
  }
  // --- Cubierta dañada
  {
    const st = nuevo();
    const costa = S.provinceList.find((p) => !p.isSea && st.provinces[p.id].owner === "USA" && S.edges.get(p.id).some((e) => S.provinces.get(e.to)?.isSea));
    st.provinces[costa.id].buildings.puerto = 1;
    const agua = S.edges.get(costa.id).find((e) => S.provinces.get(e.to)?.isSea).to;
    const cv = spawnUnit(st, "USA", "occ-2-portaviones", agua);
    const f = spawnUnit(st, "USA", "occ-2-caza", agua); f.embarked = cv.id;
    const g = spawnUnit(st, "USA", "occ-2-caza", agua);
    cv.hp = maxHp(cv.type) * 0.4;
    check("con la cubierta rota no lanza, ni recoge, ni rearma", cubiertaRota(cv) && !launchFromCarrier(st, f.id).ok && !landOnCarrier(st, g.id, cv.id).ok && /dañada/.test(rearmBlocker(st, f)));
    let n = 0; while (cubiertaRota(cv) && n++ < 100) regenTick(st);
    check("y junto a un puerto propio se repara", !cubiertaRota(cv) && launchFromCarrier(st, f.id).ok, `${n} pasos`);
    const m = spawnUnit(st, "USA", "occ-2-destructor", mar); m.hp = 50; regenTick(st);
    check("en alta mar el casco no se repara solo", m.hp === 50);
  }
  // --- Emboscada
  {
    const danio = (espera) => {
      let t = 0;
      for (let i = 0; i < 60; i++) {
        const st = nuevo(); st.time = 1000;
        const s = spawnUnit(st, "USA", "occ-2-submarino", mar), d = spawnUnit(st, "BRA", "ori-2-destructor", mar);
        s.llego = espera ? 0 : 999; d.llego = espera ? 999 : 0;
        const hp = d.hp; for (let k = 0; k < 4; k++) tickCombat(st, 6); t += hp - d.hp;
      }
      return t;
    };
    const si = danio(true), no = danio(false);
    check("el submarino que esperaba pega casi el doble", si / no > 1.5 && si / no < 2.4, `×${(si / no).toFixed(2)}`);
  }
  // --- Los bots y los guardados
  {
    const st = nuevo();
    const ds = [0, 1, 2].map(() => spawnUnit(st, "BRA", "ori-2-destructor", mar));
    spawnUnit(st, "BRA", "ori-2-awacs", mar);
    spawnUnit(st, "USA", "occ-2-portaviones", cerca);
    aiSalvas(st, "BRA", intelFor(st, "BRA"));
    check("los bots disparan juntos y callan el radar si vigila el volador", ds.every((d) => d.radarOff && misilesDe(d).harpoon < 8) && new Set(st.missiles.map((m) => m.minutesLeft)).size === 1, `${st.missiles.reduce((s, m) => s + (m.n || 1), 0)} misiles`);
    const viejo = JSON.parse(JSON.stringify(st));
    viejo.missiles = [{ id: "v", weaponId: "harpoon", owner: "BRA", fromId: mar, toId: cerca, danio: 25, n: 4, minutesLeft: 1, total: 30 }];
    tick(viejo, 6);
    check("un guardado con misiles ya en vuelo sigue", !viejo.missiles.some((m) => m.id === "v") && viejo.units.every((u) => Number.isFinite(u.hp)));
  }
}

// =====================================================================
console.log("\n§15 — Historial de bajas y parte de la salva");
{
  const B = await import("../js/engine/naval-battle.js");
  const M = await import("../js/engine/ship-missiles.js");
  const { setCarga } = await import("../js/engine/air-combat.js");
  const { S, newGame, spawnUnit, declareWar, distKm, maxHp, anotarBaja, repararGuardado } = await import("../js/engine/state.js");
  const { tick } = await import("../js/engine/sim.js");
  const { tickCombat } = await import("../js/engine/combat.js");
  const km = (a, b) => distKm([S.provinces.get(a).cx, S.provinces.get(a).cy], [S.provinces.get(b).cx, S.provinces.get(b).cy]);
  const mares = S.provinceList.filter((p) => p.isSea && S.edges.get(p.id).every((e) => S.provinces.get(e.to)?.isSea)).map((p) => p.id);
  const a = mares[Math.floor(mares.length / 2)], b = mares.find((id) => km(a, id) > 200 && km(a, id) < 260);
  const nuevo = () => { const st = newGame("USA"); st.units = []; st.missiles = []; declareWar(st, "USA", "BRA"); return st; };
  const volar = (st) => { for (let i = 0; i < 60 && st.missiles.length; i++) tick(st, 2); };
  const batalla = (escoltas) => {
    const st = nuevo();
    const yo = [0, 1, 2, 3].map(() => spawnUnit(st, "USA", "occ-2-destructor", a));
    spawnUnit(st, "USA", "occ-2-awacs", a);
    const cv = spawnUnit(st, "BRA", "ori-2-portaviones", b), e1 = spawnUnit(st, "BRA", "ori-2-destructor", b), e2 = spawnUnit(st, "BRA", "ori-2-destructor", b);
    for (const x of [cv, e1, e2]) M.misilesDe(x).sam = 0;
    e2.hp = 30;
    const r = B.salvaConjunta(st, yo[0].id, b, { escoltas });
    return { st, r, cv, e1, e2 };
  };
  {
    const { st, r, cv, e1, e2 } = batalla(false);
    const antes = { [cv.id]: cv.hp, [e1.id]: e1.hp, [e2.id]: e2.hp };
    volar(st);
    const p = st.partes?.at(-1);
    check("la salva deja un parte con todos sus misiles", r.ok && p?.tiros.length === r.n, `${p?.tiros.length} de ${r.n}`);
    const cuadra = p.barcos.every((x) => {
      const u = { [cv.id]: cv, [e1.id]: e1, [e2.id]: e2 }[x.id];
      const d = p.tiros.reduce((s, t) => s + (t.a === x.id ? t.danio || 0 : 0), 0);
      return Math.abs(x.hp - antes[x.id]) < 0.01 && Math.abs(x.hp - d - u.hp) < 0.01;
    });
    check("vida de antes menos golpes da la de después, barco a barco", cuadra);
  }
  {
    let alCv = 0, muertas = 0;
    for (let i = 0; i < 25; i++) {
      const { st, cv, e2 } = batalla(true);
      volar(st);
      if (cv.hp < maxHp(cv.type) && st.partes.at(-1).barcos.filter((x) => !x.v).some((x) => x.hp - st.partes.at(-1).tiros.reduce((s, t) => s + (t.a === x.id ? t.danio || 0 : 0), 0) > 0)) alCv++;
      if (e2.dead) muertas++;
    }
    check("a por las escoltas: el portaviones no recibe mientras quede una", alCv === 0);
    check("y cae primero la más tocada", muertas >= 20, `${muertas} de 25`);
  }
  {
    const st = nuevo();
    const x = spawnUnit(st, "BRA", "ori-2-destructor", b);
    const n = M.escudoListo(st, b, "USA");
    check("mirar el escudo no lo gasta ni le abre la ventana", n > 0 && !x.escudo && M.escudoListo(st, b, "USA") === n);
  }
  {
    const st = nuevo();
    const cv = spawnUnit(st, "USA", "occ-2-portaviones", a), f = spawnUnit(st, "USA", "occ-2-caza", a), g = spawnUnit(st, "USA", "occ-2-awacs", a);
    f.embarked = g.embarked = cv.id;
    cv.hp = 1; cv.dead = true;
    anotarBaja(st, cv, { por: "BRA", tipo: "ori-2-destructor", arma: "Harpoon" });
    tick(st, 1);
    check("con el portaviones se hunden sus aviones", !st.units.some((u) => u.owner === "USA") && st.bajas.perdidas === 3 && st.stats.lost.USA === 3);
    const viejo = JSON.parse(JSON.stringify(nuevo()));
    viejo.units = [{ ...f, dead: undefined, embarked: 999999 }];
    check("un guardado con aviones de un barco hundido se limpia", repararGuardado(viejo).units.length === 0);
  }
  {
    const st = nuevo();
    const tierra = S.land.find((p) => st.provinces[p.id].owner === "USA").id;
    spawnUnit(st, "USA", "occ-2-mbt", tierra);
    const i = spawnUnit(st, "BRA", "ori-1-infanteria", tierra); i.hp = 0.01;
    for (let k = 0; k < 10 && st.units.includes(i); k++) tickCombat(st, 5);
    const x = st.bajas?.lista[0];
    check("en tierra se apunta quién la destruyó", st.bajas?.hechas === 1 && x.mia && x.tipo === "occ-2-mbt" && x.c === "tierra" && x.pid === tierra);
    const otra = nuevo();
    anotarBaja(otra, spawnUnit(otra, "BRA", "ori-2-caza", a), { por: "COL", tipo: "occ-2-caza", arma: "AIM-9" });
    check("las guerras de otros no salen en tu historial, pero cuentan", !otra.bajas && otra.stats.lost.BRA === 1);
    for (let k = 0; k < 130; k++) anotarBaja(otra, i, { por: "USA" });
    check("la lista no crece sin fin y la cuenta sí", otra.bajas.lista.length === 100 && otra.bajas.hechas === 130);
  }
}

// =========================================================================
console.log("\n§16 — Cada arma con su dibujo, y cada disparo con su autor");
{
  const { SPRITES } = await import("../js/data/sprites.js");
  const DI = await import("../js/data/disparos-data.js");
  const { UNITS } = await import("../js/data/units-data.js");
  const { AIR_WEAPONS, AIR_LOADOUTS } = await import("../js/data/air-combat-data.js");
  const { MISSILES } = await import("../js/data/missiles-data.js");
  const { strikeWeaponsFor } = await import("../js/engine/missiles.js");
  const fs = await import("node:fs");
  const hay = (ruta) => !!ruta && fs.existsSync(new URL("../" + ruta, import.meta.url));
  const rutas = Object.values(SPRITES.proyectiles);
  check("ningún proyectil comparte dibujo con otro", new Set(rutas).size === rutas.length);
  check("todos los dibujos de proyectil y de explosión existen", [...rutas, ...Object.values(SPRITES.efectos)].every(hay));

  const TODAS = Object.fromEntries(Object.entries({ ...UNITS, ...NAVAL_UNITS }).filter(([id]) => /^(occ|ori|eur)-/.test(id)));
  const usados = new Set(), sin = [];
  const usa = (id, quien) => { usados.add(id); if (!SPRITES.proyectiles[id]) sin.push(`${quien}:${id}`); };
  for (const [id, u] of Object.entries(TODAS)) {
    for (const w of Object.keys(AIR_LOADOUTS[id]?.armas || {})) usa(DI.proyectilDe(w, id), id);
    for (const sw of strikeWeaponsFor(id)) usa(DI.proyectilDe(sw.weapon.id, id), id);
    if (DI.antiaereoDe(id)) usa(DI.antiaereoDe(id), id);
    if (u.category === "artilleria") usa(DI.proyectilDe("obus", id), id);
    for (const t of Object.values(TODAS)) { const q = DI.disparoCerca(u, t); if (q?.p) usa(q.p, id); }
  }
  check("toda unidad que dispara tiene el dibujo de lo que dispara", !sin.length, sin.slice(0, 5).join(" · "));
  check("todo proyectil tiene nombre y una explosión de su clase", [...usados].every((id) => DI.nombreProyectil(id) !== id && DI.EXPLOSIONES[DI.claseDe(id)] && SPRITES.efectos[DI.claseDe(id)]),
    [...usados].filter((id) => DI.nombreProyectil(id) === id).join());
  check("cada rama tira su propio crucero, su obús y su flecha de tanque",
    new Set(["occ-2-destructor", "ori-2-destructor", "eur-2-fragata"].map((t) => DI.proyectilDe("tomahawk", t))).size === 3
    && new Set(Object.keys(TODAS).filter((t) => TODAS[t].category === "artilleria").map((t) => DI.proyectilDe("obus", t))).size === 9);
  check("el River tira Tomahawk y no MdCN", DI.proyectilDe("tomahawk", "eur-3-destructor") === "tomahawk");
  const sueltas = Object.keys({ ...AIR_WEAPONS, ...MISSILES }).filter((id) => !SPRITES.proyectiles[id]);
  check("solo se quedan sin dibujo las dos fichas que no vuelan", sueltas.sort().join() === "hellfire,sam", sueltas.join());

  // La batería que contesta queda apuntada con su misil, y caduca
  const { apuntaTiro, caducanTiros } = await import("../js/engine/tiros.js");
  const st = { time: 10 };
  for (let i = 0; i < 60; i++) apuntaTiro(st, "buk", { id: 1, pos: "a" }, { id: 2, pos: "b" }, true);
  check("los disparos sueltos no se acumulan sin fin", st.tiros.length === 40 && st.tiros[0].ap === "b");
  st.time = 20; caducanTiros(st);
  check("y caducan", !st.tiros.length);
}

console.log("\n=============================================");
console.log(`RESULTADO: ${passCount} PASS · ${failCount} FAIL`);
if (failCount) {
  console.log("\nFALLOS:");
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("OK: todas las aserciones obligatorias pasan.");

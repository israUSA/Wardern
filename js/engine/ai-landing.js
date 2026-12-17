// Desembarcos de los bots (docs/IA.md §Desembarcos).
//
// Un desembarco no es una orden sino una OPERACIÓN que dura días y pasa por
// fases. Se guarda en state.countries[iso].aiLanding —viaja con el guardado— y
// cada chequeo de IA la hace avanzar un paso:
//
//   planear   elegir la playa: provincia costera enemiga, al alcance de alguno
//             de sus puertos, la de MÁS VALOR (puntos de victoria; la capital,
//             doble) entre las que su fuerza pueda tomar. Elegir la fuerza.
//   reunir    la fuerza, a la provincia del puerto. Cuando están todos, se
//             manda a la playa: la tropa se embarca sola en el puerto (ya no
//             hay transportes que comprar, docs/NAVAL.md §Mecánicas, punto 5).
//   navegar   la tropa cruza el mar, con la escolta por delante. Al tocar la
//             playa asalta: el combate lo resuelve el motor como cualquier otro.
//   cabeza    ya en tierra. La operación NO se cierra: vigila la cabeza de playa
//             y, si la aprietan más de lo que aguanta, vuelve a "reunir" con una
//             segunda oleada. Sin esto, un bot dejaba tres fichas en una isla y
//             se olvidaba de ellas.
//
// Cuándo se plantea: solo en guerra, solo con puerto, y solo si el enemigo NO
// tiene ninguna provincia pegada a su territorio —ni por tierra ni por
// estrecho, que la tropa cruza andando—. El Almirante es la excepción: lo
// intenta también de flanco, con frontera abierta (P.flank).
//
// Una operación que no termina en AI_LANDING_MAX_DAYS se cancela: la fuerza
// embarcada vuelve al puerto y desembarca en casa.
import * as C from "../data/constants.js";
import { S, unitDef, isNaval, controller, atWar, hpFrac, distKm, log, aBordo } from "./state.js";
import { orderMove, orderStop, findPath, edgeMinutes } from "./movement.js";
import { coastalProvinces, navalUnitsOf, navalBase } from "./ai-naval.js";

const potencia = (u) => hpFrac(u) * ((unitDef(u.type)?.cost.money || 5000) / 5000);

// Poder que un bot SUPONE en una provincia que no ve: el mismo supuesto que
// guessPower (AI_GUESS_PER_PROVINCE unidades), a potencia de fusilero.
const DEFENSA_SUPUESTA = () => C.AI_GUESS_PER_PROVINCE * (14000 / 5000);

export const seaCellOf = (pid) =>
  (S.edges.get(pid) || []).map((e) => e.to).find((t) => S.provinces.get(t)?.isSea) || null;

const libre = (u) => !u.dead && !u.edgeLeft && !u.path.length;

// Unidades comprometidas en la operación en curso: aiMilitary no debe tocarlas
export function landingUnitIds(state, iso) {
  const op = state.countries[iso]?.aiLanding;
  return new Set(op ? op.troops : []);
}

// ¿Tiene el enemigo alguna provincia pegada a mi territorio, por tierra o por
// estrecho? Si la tiene, mis tropas llegan andando y no hace falta barco.
export function landBorderWith(state, iso, enemy) {
  for (const p of S.provinceList) {
    if (p.isSea || controller(state.provinces[p.id]) !== iso) continue;
    for (const e of S.edges.get(p.id) || []) {
      if (controller(state.provinces[e.to]) === enemy) return true;
    }
  }
  return false;
}

// Puertos desde los que puede operar: costeras propias con puerto
export function landingPorts(state, iso) {
  return coastalProvinces(state, iso).filter(
    (p) => (state.provinces[p.id].buildings.puerto || 0) >= 1 && seaCellOf(p.id)
  );
}

// Enemigos a los que solo se llega por mar (o, al almirante, todos: él
// desembarca también de flanco). Vacío si su carácter no desembarca.
export function seaEnemies(state, iso, P) {
  if (!P.landings) return [];
  return state.countries[iso].wars.filter((e) => P.flank || !landBorderWith(state, iso, e));
}

// Costeras enemigas con celda de mar al lado: las playas posibles
const costaDe = (state, enemy) =>
  S.provinceList.filter((p) => !p.isSea && controller(state.provinces[p.id]) === enemy && seaCellOf(p.id));

// Puerto avanzado: si desde ninguno de sus puertos alcanza una playa del
// enemigo, la costera propia más cercana a su costa (si queda a alcance). El
// bot hace un solo puerto, en su base naval, y desde ahí muchas guerras quedan
// fuera de los 3.000 km: medido, EEUU (base en Washington) no llegaba nunca a
// Venezuela, ni Brasil a Cuba. Con Florida, sí. null si no hace falta o no hay.
export function forwardPortSite(state, iso, P) {
  // Su base naval cuenta como puerto aunque aún no lo tenga: ese lo levanta
  // aiEconomy de todas formas, y no hace falta otro si desde ahí ya llega.
  const puertos = [...landingPorts(state, iso), navalBase(state, iso)].filter(Boolean);
  // Solo costa a la que su tropa llegue ANDANDO: si no, salía Puerto Rico como
  // puerto avanzado de EEUU contra Venezuela, una isla a la que no se llega.
  const aPie = tierraConectada(state, iso);
  const propias = coastalProvinces(state, iso).filter((p) => seaCellOf(p.id) && aPie.has(p.id));
  let mejor = null;
  let km = Infinity;
  for (const enemy of seaEnemies(state, iso, P)) {
    const costa = costaDe(state, enemy);
    const alcanza = (q) => costa.some((p) => distKm([q.cx, q.cy], [p.cx, p.cy]) <= C.AI_NAVAL_RANGE_KM);
    if (!costa.length || puertos.some(alcanza)) continue; // ya llega a esta guerra
    for (const q of propias) {
      for (const p of costa) {
        const d = distKm([q.cx, q.cy], [p.cx, p.cy]);
        if (d < km) { km = d; mejor = q; }
      }
    }
  }
  return km <= C.AI_NAVAL_RANGE_KM ? mejor : null;
}

// Provincias propias unidas por tierra (o estrecho) a su capital
function tierraConectada(state, iso) {
  const propia = (pid) => {
    const ps = state.provinces[pid];
    return ps && !S.provinces.get(pid)?.isSea && controller(ps) === iso;
  };
  const inicio =
    S.provinceList.find((p) => p.capital && p.country === iso && propia(p.id)) ||
    S.provinceList.find((p) => propia(p.id));
  const vistas = new Set();
  if (!inicio) return vistas;
  const cola = [inicio.id];
  vistas.add(inicio.id);
  while (cola.length) {
    for (const e of S.edges.get(cola.pop()) || []) {
      if (!vistas.has(e.to) && propia(e.to)) { vistas.add(e.to); cola.push(e.to); }
    }
  }
  return vistas;
}

// Lo que vale una playa: sus puntos de victoria, el doble si es la capital
const valorPlaya = (p) => (p.vp || 1) * (p.capital ? 2 : 1);

const tipoTransporte = (state, iso) =>
  `${state.countries[iso].doctrine === "oriental" ? "ori" : "occ"}-1-transporte`;

// Horas de travesía por la ruta real (a velocidad de transporte, que es a la que
// navega la tropa embarcada), o Infinity sin ruta
export function sailHours(state, iso, fromCell, toCell) {
  if (fromCell === toCell) return 0;
  const tipo = tipoTransporte(state, iso);
  const ruta = findPath(state, { type: tipo, owner: iso, pos: fromCell, path: [] }, toCell);
  if (!ruta) return Infinity;
  let min = 0;
  let prev = fromCell;
  for (const c of ruta) {
    min += edgeMinutes(tipo, S.provinces.get(prev), S.provinces.get(c), false);
    prev = c;
  }
  return min / 60;
}

// Tropa de tierra que se puede embarcar: ociosa, sin tarea, fuera de combate y
// lejos del frente. Con `cerca`, la más próxima a esa provincia primero: la
// operación tiene fecha de caducidad y una división en Alaska no llega a
// embarcar en Florida.
function fuerzaDisponible(state, iso, battles, cerca = null) {
  const out = state.units.filter(
    (u) =>
      u.owner === iso && !u.embarked && !u.task && libre(u) && !isNaval(u.type) &&
      !unitDef(u.type)?.air && !battles.has(u.pos) && !S.provinces.get(u.pos)?.isSea &&
      !enFrente(state, iso, u.pos)
  );
  return cerca ? out.sort((a, b) => dist(a.pos, cerca) - dist(b.pos, cerca)) : out;
}

// Provincia propia con enemigo al lado: su tropa no se lleva a ninguna parte
function enFrente(state, iso, pid) {
  for (const e of S.edges.get(pid) || []) {
    const ctrl = controller(state.provinces[e.to]);
    if (ctrl && ctrl !== iso && atWar(state, iso, ctrl)) return true;
  }
  return false;
}

// ---------- Planear ----------

export function planLanding(state, iso, vis, P, battles) {
  const c = state.countries[iso];
  const puertos = landingPorts(state, iso);
  if (!puertos.length) return null;

  // Fuerza disponible: tropa de tierra ociosa y lejos del frente
  const tropa = fuerzaDisponible(state, iso, battles);
  if (tropa.length < C.AI_LANDING_MIN) return null;

  const playas = [];
  // Playas posibles, cada una con el puerto propio más cercano. Se prueba
  // desde todos: el de más nivel puede estar en la otra punta del país (EEUU:
  // Washington queda fuera de alcance de Venezuela; Florida, no).
  for (const enemy of c.wars) {
    if (!P.flank && landBorderWith(state, iso, enemy)) continue;
    for (const p of S.provinceList) {
      if (p.isSea || controller(state.provinces[p.id]) !== enemy) continue;
      const celda = seaCellOf(p.id);
      if (!celda) continue;
      let puerto = null;
      let km = Infinity;
      for (const q of puertos) {
        const d = distKm([q.cx, q.cy], [p.cx, p.cy]);
        if (d < km) { km = d; puerto = q; }
      }
      if (km > C.AI_NAVAL_RANGE_KM) continue;
      let def;
      if (vis.strong.has(p.id)) {
        def = state.units
          .filter((u) => u.pos === p.id && !u.dead && !u.embarked && atWar(state, iso, u.owner))
          .reduce((s, u) => s + potencia(u), 0);
      } else {
        def = DEFENSA_SUPUESTA();
      }
      playas.push({ enemy, pid: p.id, celda, km, def, puerto, valor: valorPlaya(p) });
    }
  }
  // La de más valor primero; a igual valor, la más floja y luego la más cerca.
  // Antes era solo la más floja: el bot acababa desembarcando en una costa
  // perdida que no le daba nada. Con la playa más valiosa primero, la fuerza
  // que se arma abajo es la que pida ESA defensa, y si ni con todo la toma,
  // pasa a la siguiente.
  playas.sort((a, b) => b.valor - a.valor || a.def - b.def || a.km - b.km);

  let rutasProbadas = 0;
  for (const playa of playas) {
    // La fuerza mínima que supera la defensa con su margen de asalto, tomada
    // de lo más cercano al puerto.
    const cercanas = [...tropa].sort((a, b) => dist(a.pos, playa.puerto.id) - dist(b.pos, playa.puerto.id));
    const fuerza = [];
    let poder = 0;
    for (const u of cercanas) {
      if (fuerza.length >= C.AI_LANDING_MAX) break;
      fuerza.push(u);
      poder += potencia(u);
      if (fuerza.length >= C.AI_LANDING_MIN && poder > playa.def * P.attackRatio) break;
    }
    if (poder <= playa.def * P.attackRatio) continue; // ni con todo: siguiente playa
    // La ruta de verdad, solo para las mejores candidatas (findPath en el mar
    // no es gratis): un puerto en el otro océano no sirve aunque esté cerca
    // en línea recta.
    if (++rutasProbadas > 3) return null;
    if (sailHours(state, iso, seaCellOf(playa.puerto.id), playa.celda) > C.AI_LANDING_SAIL_HOURS) continue;
    return {
      phase: "reunir",
      enemy: playa.enemy,
      target: playa.pid,
      cell: playa.celda,
      port: playa.puerto.id,
      portCell: seaCellOf(playa.puerto.id),
      troops: fuerza.map((u) => u.id),
      started: state.time,
      wave: 1,
    };
  }
  return null;
}

// ---------- Avanzar la operación ----------

export function aiLanding(state, iso, vis, P, battles) {
  const c = state.countries[iso];
  let op = c.aiLanding;

  if (!op) {
    if (!P.landings || !c.wars.length) return;
    if (state.time < (c.aiLandingNext || 0)) return;
    if (Math.random() >= P.landings) return;
    op = planLanding(state, iso, vis, P, battles);
    if (!op) {
      c.aiLandingNext = state.time + C.AI_CHECK_HOURS * 60 * 6; // nada que hacer: medio día sin mirar
      return;
    }
    c.aiLanding = op;
  }

  const tropa = op.troops.map((id) => state.units.find((u) => u.id === id && !u.dead)).filter(Boolean);
  op.troops = tropa.map((u) => u.id);

  // La cabeza de playa lleva su propio reloj —desde que se puso el pie en
  // tierra— y no tiene tropa embarcada que valga: sus plazos son otros.
  const tarde = op.phase === "cabeza"
    ? state.time - op.beachAt > C.AI_BEACHHEAD_DAYS * 1440
    : state.time - op.started > C.AI_LANDING_MAX_DAYS * 1440 ||
      (op.phase === "reunir" && state.time - op.started > C.AI_LANDING_GATHER_DAYS * 1440);
  const sinGuerra = !atWar(state, iso, op.enemy);
  const sinTropa = op.phase !== "cabeza" && !tropa.length;
  if (op.phase !== "regresar" && (tarde || sinGuerra || sinTropa)) {
    abortar(state, iso, op, tropa);
    return;
  }

  if (op.phase === "reunir") reunir(state, iso, op, tropa);
  else if (op.phase === "navegar") navegar(state, iso, op, tropa);
  else if (op.phase === "cabeza") cabeza(state, iso, op, vis, P, battles);
  else if (op.phase === "regresar") regresar(state, iso, op, tropa);
}

// ¿Está en el mar, o entrando o saliendo de él?
function enElMar(u) {
  if (aBordo(u)) return true;
  return !!u.edgeLeft && !!S.provinces.get(u.edgeLeft.to)?.isSea;
}

function reunir(state, iso, op, tropa) {
  // Todos al puerto. La tarea se borra en cada salto (movement.js), así que se
  // vuelve a dar en cada chequeo a quien esté parado fuera de su sitio.
  for (const u of tropa) {
    if (!libre(u) || u.pos === op.port) continue;
    if (!orderMove(state, u, op.port)) op.troops = op.troops.filter((id) => id !== u.id); // no llega: fuera
  }
  const listos = tropa.every((u) => libre(u) && u.pos === op.port);
  if (!listos) return;

  // Al mar: cada uno se embarca solo en el puerto y navega hasta la playa
  const salen = tropa.filter((u) => orderMove(state, u, op.target));
  if (!salen.length) {
    terminar(state, iso);
    return;
  }
  op.troops = salen.map((u) => u.id);
  op.phase = "navegar";

  // Escolta: los barcos de guerra libres más cercanos al puerto, a la playa.
  // Son más rápidos que la tropa embarcada (47 km/h), así que llegan antes y se
  // baten con lo que haya en la celda.
  const escolta = navalUnitsOf(state, iso)
    .filter((u) => libre(u) && !u.task)
    .sort((a, b) => dist(a.pos, op.portCell) - dist(b.pos, op.portCell))
    .slice(0, C.AI_LANDING_ESCORTS);
  for (const u of escolta) {
    if (u.pos !== op.cell && orderMove(state, u, op.cell)) u.task = { kind: "naval", mode: "escolta", pid: op.cell };
  }
}

function navegar(state, iso, op, tropa) {
  if (!tropa.length) {
    terminar(state, iso); // hundida en el mar: la operación se acaba sola
    return;
  }
  const enMar = tropa.filter(enElMar);
  if (enMar.length) {
    // La que paró a pelear con una flota en mitad del mar, otra vez a la playa
    for (const u of enMar) if (libre(u)) orderMove(state, u, op.target);
    return;
  }
  const enPlaya = tropa.filter((u) => u.pos === op.target);
  if (enPlaya.length) enTierra(state, iso, op, enPlaya);
  else terminar(state, iso); // todos de vuelta en tierra propia: no hubo desembarco
}

// Tropa ya en la playa. La operación pasa a vigilarla en vez de cerrarse, salvo
// que no quede nadie —no hay cabeza que reforzar— o que esa fuera la última
// oleada permitida.
function enTierra(state, iso, op, vivos) {
  if (!vivos.length || (op.wave || 1) >= C.AI_LANDING_WAVES) {
    terminar(state, iso);
    return;
  }
  op.phase = "cabeza";
  op.landed = vivos.map((u) => u.id);
  op.troops = []; // dejan de estar reservados: pelean como cualquier tropa (aiMilitary)
  op.beachAt = state.time;
}

// Vigilancia de la cabeza de playa. Mientras aguante sola no se hace nada: la
// segunda oleada sale cuando la aprietan de verdad, con la misma cuenta de
// fuerzas que decide cualquier asalto (P.attackRatio).
function cabeza(state, iso, op, vis, P, battles) {
  const vivos = op.landed
    .map((id) => state.units.find((u) => u.id === id && !u.dead))
    .filter((u) => u && !aBordo(u));
  op.landed = vivos.map((u) => u.id);
  if (!vivos.length) { // barrida del mapa: ya no hay nada que reforzar
    terminar(state, iso);
    return;
  }
  const mio = vivos.reduce((s, u) => s + potencia(u), 0);
  if (amenaza(state, iso, op, vis, vivos) <= mio * P.attackRatio) return; // aguanta sola

  const refuerzo = fuerzaDisponible(state, iso, battles, op.port).slice(0, C.AI_LANDING_MAX);
  if (refuerzo.length < C.AI_LANDING_MIN) return; // hoy no hay tropa suelta: se mira luego

  op.wave = (op.wave || 1) + 1;
  op.phase = "reunir";
  op.started = state.time; // la oleada nueva estrena plazos
  op.troops = refuerzo.map((u) => u.id);
  delete op.landed;
  log(state, `${S.countries[iso].name} manda una segunda oleada a ${S.provinces.get(op.target)?.name}`, "war");
}

// Lo que amenaza a la cabeza: fuerza enemiga en la playa, donde esté la tropa
// desembarcada, y en todo lo que tengan pegado. Con la misma regla de niebla que
// al planear: lo que no ve, lo supone.
function amenaza(state, iso, op, vis, vivos) {
  const zona = new Set([op.target, ...vivos.map((u) => u.pos)]);
  for (const pid of [...zona]) {
    for (const e of S.edges.get(pid) || []) if (!S.provinces.get(e.to)?.isSea) zona.add(e.to);
  }
  let total = 0;
  for (const pid of zona) {
    const ctrl = controller(state.provinces[pid]);
    if (!ctrl || !atWar(state, iso, ctrl)) continue;
    if (!vis.strong.has(pid)) { total += DEFENSA_SUPUESTA(); continue; }
    total += state.units
      .filter((u) => u.pos === pid && !u.dead && !u.embarked && atWar(state, iso, u.owner))
      .reduce((s, u) => s + potencia(u), 0);
  }
  return total;
}

// Vuelta a casa de la tropa que sigue en el mar: a la costa PROPIA más cercana,
// no necesariamente al puerto de salida (desembarcar en casa no exige puerto).
function regresar(state, iso, op, tropa) {
  for (const u of tropa) {
    if (!enElMar(u)) continue;
    // La que va de camino termina su tramo y se para: el siguiente chequeo la
    // devuelve a casa desde donde esté
    if (!libre(u)) { orderStop(state, u); continue; }
    const casa = costaPropiaCercana(state, iso, u.pos);
    if (!casa || !orderMove(state, u, casa)) orderMove(state, u, op.port);
  }
  if (!tropa.some(enElMar)) terminar(state, iso);
}

function costaPropiaCercana(state, iso, cell) {
  let mejor = null;
  let km = Infinity;
  for (const p of coastalProvinces(state, iso)) {
    const d = dist(cell, p.id);
    if (d < km) { km = d; mejor = p.id; }
  }
  return mejor;
}

function abortar(state, iso, op, tropa) {
  if (tropa.some(enElMar)) {
    op.phase = "regresar";
    regresar(state, iso, op, tropa);
    return;
  }
  terminar(state, iso);
}

function terminar(state, iso) {
  const c = state.countries[iso];
  c.aiLanding = null;
  c.aiLandingNext = state.time + C.AI_LANDING_COOLDOWN_DAYS * 1440;
}

function dist(a, b) {
  const p = S.provinces.get(a);
  const q = S.provinces.get(b);
  return p && q ? distKm([p.cx, p.cy], [q.cx, q.cy]) : Infinity;
}

// Países costeros que un almirante puede atacar por mar: su costa está al
// alcance de su puerto. Solo con puerto: sin él no hay forma de llegar.
export function seaNeighbors(state, iso) {
  const puertos = landingPorts(state, iso);
  if (!puertos.length) return [];
  const out = new Set();
  for (const p of S.provinceList) {
    if (p.isSea) continue;
    const ctrl = controller(state.provinces[p.id]);
    if (!ctrl || ctrl === iso || out.has(ctrl) || !seaCellOf(p.id)) continue;
    if (puertos.some((q) => distKm([q.cx, q.cy], [p.cx, p.cy]) <= C.AI_NAVAL_RANGE_KM)) out.add(ctrl);
  }
  return [...out];
}


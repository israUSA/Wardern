// Estado del juego: índice estático del mapa + creación/consulta de partidas.
import * as C from "../data/constants.js";
import { PERSONALITIES, DEFAULT_PERSONALITY, rollPersonality } from "../data/personalities-data.js";
import { UNITS as GROUND_UNITS } from "../data/units-data.js";
import { DOCTRINES, TIERS, prefijo } from "../data/doctrines-data.js";
import { NAVAL_UNITS, NAVAL_CATEGORIES } from "../data/naval-data.js";
import { DRONE_VISION_KM } from "../data/missiles-data.js";
import { verElMar } from "./sensors.js";
import { FUEL_REGIONS, FUEL_FALLBACK } from "../data/fuel-data.js";

export { DOCTRINES, TIERS };

// Roster combinado: variantes terrestres/aéreas + navales. Soporta legacy (sin doctrine).
export const ALL_UNITS = { ...GROUND_UNITS, ...NAVAL_UNITS };
export const NAVAL_IDS = new Set(Object.keys(NAVAL_UNITS));

export function unitDef(type) {
  return ALL_UNITS[type] || null;
}

// Aparatos que solo miran: sobrevuelan la batalla sin entrar en ella (combat.js)
export function soloMira(type) {
  const cat = unitDef(type)?.category;
  return cat === "drone" || cat === "awacs";
}

export function isNaval(type) {
  return NAVAL_IDS.has(type);
}

// ¿Es tropa de tierra cruzando el mar por su cuenta? Ya no hay transportes que
// comprar: la tropa que sale de un puerto propio se embarca sola y navega hasta
// la otra costa (docs/NAVAL.md §Mecánicas, punto 5). Mientras está en una celda de mar
// es un blanco naval como cualquier otro.
export function aBordo(u) {
  if (!u || u.embarked || isNaval(u.type)) return false;
  const d = unitDef(u.type);
  return !!d && !d.air && !!S.provinces.get(u.pos)?.isSea;
}

// Ficha con la que PELEA una unidad: la suya, salvo la tropa embarcada, que
// pelea como el transporte de su doctrina y su nivel (ataque casi nulo, defensa
// de buque de carga). Así la hunden barcos, submarinos, aviones y misiles
// antibuque con las mismas tablas que ya tenían para el transporte.
export function combatDef(u) {
  const def = unitDef(u.type);
  // El buque de suministros es un mercante grande: pelea como un transporte
  if (def?.category === "suministro") return unitDef(u.type.replace("suministro", "transporte"));
  if (!aBordo(u)) return def;
  const d = unitDef(u.type);
  const doc = prefijo(d.doctrine);
  return unitDef(`${doc}-${Math.min(Math.max(d.tier ?? 1, 1), 3)}-transporte`) || unitDef("occ-1-transporte");
}

// Variante por categoría disponible para un país (mayor tier desbloqueado con preferencia).
// `!u.legacy`: las ids planas legacy solo existen para cargar partidas viejas (unitDef),
// nunca se ofrecen como reclutables — las variantes doctrine×tier las sustituyen.
export function availableVariants(state, iso, category) {
  const def = state.countries[iso];
  return Object.values(ALL_UNITS).filter(
    (u) =>
      u.category === category &&
      !u.legacy && !u.aMano && // los `aMano` se piden por su id (aiOjos)
      (!u.doctrine || u.doctrine === def.doctrine) &&
      (u.tier ?? 1) <= (def.researchedTier ?? 1)
  );
}

// Todas las variantes de una categoría para la doctrina del país (incluye bloqueadas)
export function doctrineVariants(state, iso, category) {
  const d = state.countries[iso].doctrine;
  return Object.values(ALL_UNITS)
    .filter((u) => u.category === category && !u.legacy && (!u.doctrine || u.doctrine === d))
    .sort((a, b) => (a.tier ?? 1) - (b.tier ?? 1));
}

// Índice estático (no se serializa; el mapa se recarga del módulo de datos)
export const S = {
  map: null,
  countries: null,        // datos estáticos de países (color, nombre, capital…)
  provinces: new Map(),   // id → provincia estática enriquecida (centroides, bbox)
  provinceList: [],
  land: [],               // solo las de tierra: el mar son ~1.000 celdas sin dueño
  edges: new Map(),       // id → [{to, strait}]
  totalVP: 1,
};

const toRad = (d) => (d * Math.PI) / 180;

// Punto dentro de un anillo (ray casting)
function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = true;
  }
  return inside;
}

// Distancia mínima de un punto a los segmentos de los anillos de una provincia
function ringDistance(px, py, rings) {
  let best = Infinity;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const x1 = ring[j][0], y1 = ring[j][1];
      const x2 = ring[i][0], y2 = ring[i][1];
      const dx = x2 - x1, dy = y2 - y1;
      const len2 = dx * dx + dy * dy;
      let t = len2 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const qx = x1 + t * dx, qy = y1 + t * dy;
      const d = Math.hypot(px - qx, py - qy);
      if (d < best) best = d;
    }
  }
  return best;
}

export function distKm(a, b) {
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

// Distancia en km del punto `a` al punto MÁS CERCANO del contorno de una
// provincia (0 no se devuelve nunca: si `a` cae dentro, sale la distancia a su
// propio borde, que es lo que hace falta).
//
// El tiro a distancia mide con esto y NO de centroide a centroide. Medido sobre
// los 678 pares de provincias vecinas del mapa: de centroide a centroide la
// mediana es 319 km, así que un obús de 300 km no batía ni la mitad de sus
// vecinas y la orden de atacar lo mandaba a pie a pelear cuerpo a cuerpo. De
// centroide a borde la mediana es 140 km y el mismo obús cubre el 84 %. La
// lectura física también es mejor: la batería bate la línea de contacto del
// vecino, no su capital.
//
// La proyección es local: se escala la longitud por el coseno de la latitud del
// tirador antes de proyectar sobre el segmento, porque un grado de longitud en
// Alaska mide la mitad que en Panamá y sin corregir se elegía el vértice
// equivocado.
export function distKmToProvince(a, prov) {
  const rings = prov?.rings;
  if (!rings?.length) return Infinity;
  const k = Math.cos(toRad(a[1])) || 1e-6;
  const px = a[0] * k, py = a[1];
  let best = Infinity, bx = null, by = null;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const x1 = ring[j][0] * k, y1 = ring[j][1];
      const x2 = ring[i][0] * k, y2 = ring[i][1];
      const dx = x2 - x1, dy = y2 - y1;
      const len2 = dx * dx + dy * dy;
      let t = len2 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const qx = x1 + t * dx, qy = y1 + t * dy;
      const d = Math.hypot(px - qx, py - qy);
      if (d < best) { best = d; bx = qx / k; by = qy; }
    }
  }
  return bx === null ? Infinity : distKm(a, [bx, by]);
}

// Proyección Mercator simple; Y se niega para que el norte quede arriba en pantalla
export function mercY(lat) {
  const l = Math.max(-85, Math.min(85, lat));
  return Math.log(Math.tan(Math.PI / 4 + toRad(l) / 2)) * (180 / Math.PI);
}
export function proj(lon, lat) {
  return [lon, -mercY(lat)];
}

// Normaliza `polygon`: acepta un anillo [[lon,lat],…] o un array de anillos [[[lon,lat],…],…]
function normalizeRings(poly) {
  if (!Array.isArray(poly) || !poly.length) return [];
  if (Array.isArray(poly[0][0])) return poly;
  return [poly];
}

export function initStatic(MAP, COUNTRIES) {
  S.map = MAP;
  S.countries = COUNTRIES;
  S.provinces = new Map();
  S.provinceList = [];
  S.edges = new Map();

  for (const p of MAP.provinces) {
    const rings = normalizeRings(p.polygon);
    // centroide desde el anillo principal: las islas pequeñas arrastraban el
    // promedio de todos los vértices hacia el mar (iconos/etiquetas fuera de sitio)
    const mainRing = rings.reduce((a, r) => (!a || r.length > a.length ? r : a), null);
    if (!mainRing || !mainRing.length) continue;
    let cx = 0, cy = 0, n = 0;
    let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    for (const ring of rings) {
      for (const [lo, la] of ring) {
        if (lo < minx) minx = lo; if (lo > maxx) maxx = lo;
        if (la < miny) miny = la; if (la > maxy) maxy = la;
      }
    }
    for (const [lo, la] of mainRing) { cx += lo; cy += la; n++; }
    if (!n) continue;
    cx /= n; cy /= n;
    // provincias cóncavas: si el promedio cae fuera del anillo, busca el punto
    // interior más alejado del borde sobre una rejilla del bbox del anillo
    const pipLL = (x, y, poly) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
        if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) inside = !inside;
      }
      return inside;
    };
    if (!pipLL(cx, cy, mainRing)) {
      let best = null, bestD = -1;
      for (let sx = 1; sx < 14; sx++) {
        for (let sy = 1; sy < 14; sy++) {
          const x = minx + ((maxx - minx) * sx) / 14, y = miny + ((maxy - miny) * sy) / 14;
          if (!pipLL(x, y, mainRing)) continue;
          const d = ringDistance(x, y, [mainRing]);
          if (d > bestD) { bestD = d; best = [x, y]; }
        }
      }
      if (best) { cx = best[0]; cy = best[1]; }
    }
    const st = {
      ...p,
      rings,                        // todos los anillos exteriores (islas/territorios unidos)
      cx, cy,                       // centroide lon/lat (cálculo de distancias)
      bbox: [minx, miny, maxx, maxy],
      projRings: rings.map((ring) => ring.map(([lo, la]) => proj(lo, la))),
    };
    const pj = proj(cx, cy);
    st.pcx = pj[0];                 // centroide proyectado (render alineado al mapa)
    st.pcy = pj[1];
    S.provinces.set(p.id, st);
    S.provinceList.push(st);
  }

  for (const [id, list] of Object.entries(MAP.neighbors || {})) {
    if (!S.provinces.has(id)) continue;
    S.edges.set(id, list.filter((t) => S.provinces.has(t)).map((to) => ({ to, strait: false })));
  }
  for (const [a, b] of MAP.straits || []) {
    if (!S.provinces.has(a) || !S.provinces.has(b)) continue;
    if (!S.edges.has(a)) S.edges.set(a, []);
    if (!S.edges.has(b)) S.edges.set(b, []);
    if (!S.edges.get(a).some((e) => e.to === b)) S.edges.get(a).push({ to: b, strait: true });
    if (!S.edges.get(b).some((e) => e.to === a)) S.edges.get(b).push({ to: a, strait: true });
  }

  S.totalVP = S.provinceList.reduce((s, p) => s + (p.vp || 1), 0) || 1;

  // ---- Rejilla de celdas de mar (solo unidades navales; las aéreas la sobrevuelan) ----
  // Celdas pequeñas (~90 km): suficientes cerca de la costa para puertos e invasiones.
  const SEA_CELL = 0.8;
  const b = MAP.bounds;
  const inWater = (lo, la) => {
    for (const p of S.provinceList) {
      const bb = p.bbox;
      if (lo < bb[0] || lo > bb[2] || la < bb[1] || la > bb[3]) continue;
      for (const ring of p.rings) {
        if (pointInRing(lo, la, ring)) return false;
      }
    }
    return true;
  };
  const cols = Math.ceil((b.maxLon - b.minLon) / SEA_CELL);
  const rows = Math.ceil((b.maxLat - b.minLat) / SEA_CELL);
  const inset = SEA_CELL * 0.25;
  const cells = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x0 = b.minLon + i * SEA_CELL;
      const y0 = b.minLat + j * SEA_CELL;
      const cx = x0 + SEA_CELL / 2, cy = y0 + SEA_CELL / 2;
      // centro en agua y al menos 3 de 4 esquinas (muestreo proporcional a la celda)
      if (!inWater(cx, cy)) continue;
      const corners = [
        inWater(x0 + inset, y0 + inset), inWater(x0 + SEA_CELL - inset, y0 + inset),
        inWater(x0 + inset, y0 + SEA_CELL - inset), inWater(x0 + SEA_CELL - inset, y0 + SEA_CELL - inset),
      ];
      if (corners.filter(Boolean).length < 3) continue;
      const ring = [[x0, y0], [x0 + SEA_CELL, y0], [x0 + SEA_CELL, y0 + SEA_CELL], [x0, y0 + SEA_CELL]];
      const st = {
        id: `sea-${i}-${j}`, i, j, isSea: true, country: null, name: "Mar", terrain: "mar",
        pop: 0, capital: false, vp: 0, prod: { money: 0, supplies: 0, fuel: 0, manpower: 0 },
        rings: [ring], cx, cy,
        bbox: [x0, y0, x0 + SEA_CELL, y0 + SEA_CELL],
        projRings: [ring.map(([lo, la]) => proj(lo, la))],
      };
      st.pcx = cx; st.pcy = -mercY(cy);
      cells.push(st);
    }
  }
  // Enlaces mar-mar (8 direcciones) y costa-mar (por distancia al polígono)
  const seaEdges = new Map();
  const byIJ = new Map(cells.map((c) => [`${c.i},${c.j}`, c]));
  for (const c of cells) {
    const list = [];
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const n = byIJ.get(`${c.i + di},${c.j + dj}`);
        if (n) list.push(n.id);
      }
    }
    seaEdges.set(c.id, list);
  }
  const coastEdges = new Map();
  for (const c of cells) {
    for (const p of S.provinceList) {
      const bb = p.bbox;
      if (c.cx < bb[0] - SEA_CELL || c.cx > bb[2] + SEA_CELL) continue;
      if (c.cy < bb[1] - SEA_CELL || c.cy > bb[3] + SEA_CELL) continue;
      if (ringDistance(c.cx, c.cy, p.rings) < SEA_CELL * 1.3) {
        if (!coastEdges.has(p.id)) coastEdges.set(p.id, []);
        coastEdges.get(p.id).push(c.id);
        seaEdges.get(c.id).push(p.id);
      }
    }
  }
  S.seaCells = cells;
  S.land = S.provinceList.slice(); // aquí aún no se han añadido las de mar
  vistaParada.clear();
  latitudes = null;
  for (const c of cells) {
    S.provinces.set(c.id, c);
    S.provinceList.push(c);
    S.edges.set(c.id, seaEdges.get(c.id).map((to) => ({ to, strait: false })));
  }
  for (const [pid, list] of coastEdges) {
    for (const to of list) {
      if (!S.edges.get(pid).some((e) => e.to === to)) S.edges.get(pid).push({ to, strait: false });
    }
  }

  // Combustible: regiones petroleras reales (js/data/fuel-data.js) sustituyen al
  // valor genérico del mapa; todo país sin región petrolera recibe un productor
  // de red de seguridad en su capital (o provincia más poblada).
  for (const p of S.provinceList) {
    const rate = FUEL_REGIONS[p.id];
    if (rate != null) p.prod.fuel = rate;
  }
  const byCountry = new Map();
  for (const p of S.provinceList) {
    if (!p.country) continue;
    if (!byCountry.has(p.country)) byCountry.set(p.country, []);
    byCountry.get(p.country).push(p);
  }
  for (const [, list] of byCountry) {
    if (list.some((p) => p.prod.fuel > 0)) continue;
    const best = list.find((p) => p.capital) || list.reduce((a, b) => ((b.pop || 0) > (a.pop || 0) ? b : a));
    best.prod.fuel = FUEL_FALLBACK;
  }
}

export function controller(ps) {
  return ps ? (ps.occupier || ps.owner) : null; // tolerante a celdas de mar (sin estado)
}

export function atWar(state, a, b) {
  return a !== b && !!state.countries[a]?.wars.includes(b);
}

export function unitsIn(state, pid) {
  return state.units.filter((u) => u.pos === pid);
}

export function gameDay(state) {
  return state.time / 1440;
}

export function declareWar(state, a, b) {
  if (a === b || atWar(state, a, b)) return false;
  state.countries[a].wars.push(b);
  state.countries[b].wars.push(a);
  // Día de inicio y provincias controladas al empezar, para AMBOS bandos: la IA
  // decide la paz con ellos. Antes solo se anotaban cuando declaraba un bot, así
  // que una guerra iniciada por el jugador nacía "larga" y la IA aceptaba la paz
  // de inmediato; y el conteo inicial quedaba en null, con lo que "perdí el 40 %
  // del territorio" no se cumplía jamás.
  const day = gameDay(state);
  for (const [x, y] of [[a, b], [b, a]]) {
    const c = state.countries[x];
    c.warStartDay = c.warStartDay || {};
    c.warControlStart = c.warControlStart || {};
    c.warStartDay[y] = day;
    c.warControlStart[y] = controlledCount(state, x);
  }
  log(state, `${S.countries[a].name} declara la guerra a ${S.countries[b].name}`, "war");
  return true;
}

export function makePeace(state, a, b) {
  state.countries[a].wars = state.countries[a].wars.filter((w) => w !== b);
  state.countries[b].wars = state.countries[b].wars.filter((w) => w !== a);
  const until = gameDay(state) + 5;
  state.countries[a].peaceUntil[b] = until;
  state.countries[b].peaceUntil[a] = until;
  log(state, `${S.countries[a].name} y ${S.countries[b].name} firman la paz`, "good");
}

export function log(state, msg, kind = "info") {
  // `id` correlativo: la interfaz pinta solo lo NUEVO y antes lo hacía contando
  // entradas. Como la lista se recorta por arriba al pasar de 200, la longitud
  // dejaba de crecer y el panel se quedaba congelado para siempre justo cuando
  // la partida se ponía interesante.
  state.logSeq = (state.logSeq || 0) + 1;
  state.log.push({ id: state.logSeq, t: state.time, msg, kind });
  if (state.log.length > 200) state.log.shift();
}

// Una unidad cae. Lleva la cuenta de siempre (stats.lost) y, si el jugador está de un
// lado o del otro, la apunta en su historial: quién, con qué y dónde. `tipo` es el
// modelo que la destruyó; falta si no se sabe (un misil que el radar no vio salir).
const MAX_BAJAS = 100;
export function anotarBaja(state, v, { por = null, tipo = null, arma = "", nave = null } = {}) {
  state.stats.lost[v.owner] = (state.stats.lost[v.owner] || 0) + 1;
  // Con el portaviones se hunde lo que llevaba dentro. Antes esos escuadrones se quedaban
  // a bordo de un barco que ya no existía: ni volaban, ni morían, ni se podían licenciar.
  if (isNaval(v.type)) for (const x of state.units) {
    if (x.dead || x.embarked !== v.id) continue;
    x.dead = true;
    anotarBaja(state, x, { por, tipo, arma, nave: v.type });
  }
  const mia = por === state.player && v.owner !== state.player;
  if (!mia && v.owner !== state.player) return;
  const h = (state.bajas = state.bajas || { hechas: 0, perdidas: 0, lista: [] });
  h[mia ? "hechas" : "perdidas"]++;
  h.lista.push({
    t: state.time, mia: mia || undefined, por: por || undefined, tipo: tipo || undefined, arma, v: v.type, de: v.owner, pid: v.pos, nave: nave || undefined,
    c: nave ? "mar" : unitDef(v.type)?.air ? "aire" : isNaval(v.type) || aBordo(v) ? "mar" : "tierra",
  });
  if (h.lista.length > MAX_BAJAS) h.lista.shift();
}

export function checkElimination(state, iso) {
  const c = state.countries[iso];
  if (!c || c.eliminated) return;
  const stillControls = S.land.some((p) => controller(state.provinces[p.id]) === iso);
  if (stillControls) return;
  c.eliminated = true;
  c.researchQueue = null;
  // Sus unidades se rinden
  state.units = state.units.filter((u) => {
    if (u.owner !== iso) return true;
    state.stats.lost[iso] = (state.stats.lost[iso] || 0) + 1;
    return false;
  });
  for (const other in state.countries) {
    state.countries[other].wars = state.countries[other].wars.filter((w) => w !== iso);
  }
  c.wars = [];
  if (iso === state.player) {
    state.gameOver = { win: false };
  } else {
    log(state, `${c.name ?? S.countries[iso].name} ha sido eliminado de la partida`, "war");
  }
}

// Perfil de dificultad de la partida (los guardados anteriores no lo traen → normal)
export function difficulty(state) {
  return C.DIFFICULTIES[state?.difficulty] || C.DIFFICULTIES[C.DEFAULT_DIFFICULTY];
}

export function newGame(playerISO, difficultyId = C.DEFAULT_DIFFICULTY) {
  const state = {
    version: 2,
    time: 0,
    speed: 1,
    player: playerISO,
    difficulty: C.DIFFICULTIES[difficultyId] ? difficultyId : C.DEFAULT_DIFFICULTY,
    nextUnitId: 1,
    gameOver: null,
    countries: {},
    provinces: {},
    units: [],
    log: [],
    events: [],
    stats: { lost: {}, taken: {} },
    flow: null,
  };

  // Doctrina por país (desde doctrines-data; fallback occidental)
  const doctrineByCountry = {};
  for (const [did, d] of Object.entries(DOCTRINES)) {
    for (const iso of d.countries || []) doctrineByCountry[iso] = did;
  }

  for (const [iso, c] of Object.entries(S.countries)) {
    const own = S.provinceList.filter((p) => p.country === iso);
    const p0 = { money: 0, supplies: 0, fuel: 0, manpower: 0 };
    for (const p of own) {
      p0.money += p.prod.money || 0;
      p0.supplies += p.prod.supplies || 0;
      p0.fuel += p.prod.fuel || 0;
      p0.manpower += p.prod.manpower || 0;
    }
    state.countries[iso] = {
      doctrine: doctrineByCountry[iso] || "occidental",
      researchedTier: 1,
      researchQueue: null,
      resources: {
        money: Math.round(p0.money * 48 + 2000),
        supplies: Math.round(p0.supplies * 24 + 400),
        fuel: Math.round(p0.fuel * 24 + 150),
        manpower: Math.round(p0.manpower * 12 + 250),
      },
      wars: [],
      peaceUntil: {},
      eliminated: false,
      // Carácter del bot, sorteado en cada partida (js/data/personalities-data.js).
      // El jugador no tiene: sus decisiones las toma él.
      personality: iso === playerISO ? null : rollPersonality(isCoastalCountry(iso)),
    };
  }

  for (const p of S.land) {
    if (p.isSea) continue;
    state.provinces[p.id] = {
      owner: p.country,
      occupier: null,
      buildings: { industria: 0, reclutamiento: 0, fortaleza: 0, aerobase: 0, puerto: 0 },
      queue: null,     // obra: un edificio o una anexión
      recruits: [],    // gradas: hasta C.RECRUIT_SLOTS unidades a la vez
    };
  }

  // Ejércitos iniciales: variantes de la doctrina de cada país, en sus provincias
  const START_CATS = ["infanteria", "infanteria", "infanteria", "motorizada", "motorizada", "mbt", "cazatanques", "artilleria"];
  for (const iso of Object.keys(S.countries)) {
    const own = S.provinceList.filter((p) => p.country === iso);
    if (!own.length) continue;
    own.sort((a, b) => (b.capital ? 1 : 0) - (a.capital ? 1 : 0) || b.pop - a.pop);
    const n = Math.max(3, Math.min(24, Math.round(own.length * 1.2)));
    for (let i = 0; i < n; i++) {
      const variants = availableVariants(state, iso, START_CATS[i % START_CATS.length]);
      const def = variants[variants.length - 1];
      if (def) spawnUnit(state, iso, def.id, own[i % own.length].id);
    }
  }

  log(state, `Comienza la campaña. Lideras ${S.countries[playerISO].name}.`, "info");
  return state;
}

// HP máximo de un tipo de unidad. Única fuente de verdad: todo lo que antes
// dividía entre 100 a pelo tiene que pasar por aquí, o una unidad de 450 HP
// pegaría 4,5 veces más que una de 100 (ver combat.js).
export function maxHp(type) {
  return unitDef(type)?.hp || 100;
}

// Fracción de vida, de 0 a 1. Es lo que escala el daño que HACE una unidad: un
// escuadrón a media vida pega la mitad.
export function hpFrac(u) {
  const m = maxHp(u.type);
  return m > 0 ? Math.max(0, Math.min(1, u.hp / m)) : 0;
}

// Cubierta dañada: un portaviones por debajo de media vida sigue a flote, pero no
// lanza, no recoge y no rearma aviones hasta que lo reparan en puerto.
export function cubiertaRota(u) {
  return unitDef(u?.type)?.category === "portaviones" && hpFrac(u) * 100 < C.DECK_MIN_HP;
}

// Fallos de versiones anteriores que se quedaron dentro de los guardados. Se llama al
// cargar cualquier partida; a una sana no le cambia nada.
export function repararGuardado(state) {
  if (!state?.units) return state;
  // Hasta la v1.35 un avión y un barco en la misma celda acababan con la vida en NaN,
  // que en el guardado es `null`: se les devuelve media para que vuelvan a contar.
  for (const u of state.units) {
    if (!Number.isFinite(u.hp)) u.hp = Math.round(maxHp(u.type) / 2);
    if (!Number.isFinite(u.morale)) u.morale = 0.5;
    if (!Number.isFinite(u.exp)) u.exp = 0;
  }
  // Hasta la v1.40, una provincia recuperada quedaba "ocupada por su dueño" (los bots no volvían
  // a usarla) y un país eliminado seguía sacando la tropa que tenía en gradas
  for (const ps of Object.values(state.provinces || {})) {
    if (ps.occupier && ps.occupier === ps.owner) {
      ps.occupier = null;
      if (ps.queue?.kind === "annex") ps.queue = null;
    }
    if (ps.occupier) ps.recruits = [];
  }
  state.units = state.units.filter((u) => !state.countries?.[u.owner]?.eliminated);
  // …y un barco que se retiraba podía acabar varado en una provincia: vuelve al agua
  for (const u of state.units) {
    if (!isNaval(u.type) || !S.provinces?.get(u.pos) || S.provinces.get(u.pos).isSea) continue;
    const mar = (S.edges.get(u.pos) || []).find((e) => S.provinces.get(e.to)?.isSea);
    if (mar) Object.assign(u, { pos: mar.to, path: [], edgeLeft: null, task: null });
  }
  // Hasta la v1.39, los aviones de un portaviones hundido seguían a bordo de la nada
  const ids = new Set(state.units.map((u) => u.id));
  state.units = state.units.filter((u) => !u.embarked || ids.has(u.embarked));
  return state;
}

// Partidas guardadas con transportes (antes de que la tropa se embarcara sola):
// la carga pasa a navegar por su cuenta en la celda donde estaba el buque, y el
// buque desaparece. Idempotente: una partida sin transportes no cambia.
export function migrateSealift(state) {
  if (!state?.units) return state;
  const transportes = state.units.filter((u) => unitDef(u.type)?.category === "transporte");
  if (!transportes.length) return state;
  const fuera = new Set(transportes.map((t) => t.id));
  for (const t of transportes) {
    for (const u of state.units) {
      if (u.embarked !== t.id) continue;
      Object.assign(u, { embarked: null, pos: t.pos, path: [], edgeLeft: null, task: null, battleMinutes: 0 });
    }
  }
  state.units = state.units.filter((u) => !fuera.has(u.id));
  for (const iso in state.countries || {}) {
    const op = state.countries[iso].aiLanding;
    if (op) op.transports = [];
  }
  return state;
}

// `hp` por defecto = el máximo del tipo. Antes toda unidad construida nacía con
// 50 (economy.js la pasaba a mano) y tardaba 200 horas de juego en curarse: se
// pagaban 350.000 por un portaviones y salía a mitad de vida.
export function spawnUnit(state, iso, type, pos, hp = null) {
  hp = hp ?? maxHp(type);
  const u = {
    id: state.nextUnitId++,
    owner: iso,
    type,
    hp,
    morale: 1,
    battleMinutes: 0,
    pos,
    path: [],
    edgeLeft: null,
    task: null,
  };
  state.units.push(u);
  return u;
}

export function controlledCount(state, iso) {
  let n = 0;
  for (const p of S.land) if (controller(state.provinces[p.id]) === iso) n++;
  return n;
}

export function armyPower(state, iso) {
  // Peso ∝ coste de la unidad, escalado por estado (HP)
  let power = 0;
  for (const u of state.units) {
    if (u.owner !== iso) continue;
    power += hpFrac(u) * ((unitDef(u.type)?.cost.money || 5000) / 5000);
  }
  return power;
}

export function countryVP(state, iso) {
  let vp = 0;
  for (const p of S.land) if (controller(state.provinces[p.id]) === iso) vp += p.vp || 1;
  return vp;
}

// Provincias cuyo centro cae a R km o menos de un punto.
//
// Era el 40 % de toda la simulación: cada explorador medía con trigonometría las
// ~1.300 celdas del mapa, para los 44 países. Dos atajos que dan EXACTAMENTE el
// mismo resultado: la distancia nunca es menor que la diferencia de latitud, así
// que casi todas se descartan con una resta; y como el mapa no cambia, lo que ve
// un explorador parado en el centro de una provincia se calcula una sola vez.
const KM_POR_GRADO = (Math.PI * 6371) / 180;
const vistaParada = new Map(); // "provincia|R" → [ids]
let latitudes = null;          // las de provinceList, seguidas en memoria

function provincesWithin(at, R) {
  const margen = R / KM_POR_GRADO + 1e-6;
  const out = [];
  if (!latitudes) latitudes = Float64Array.from(S.provinceList, (p) => p.cy);
  const lat = at[1];
  for (let i = 0; i < latitudes.length; i++) {
    const d = latitudes[i] - lat;
    if (d > margen || d < -margen) continue;
    const p = S.provinceList[i];
    if (distKm(at, [p.cx, p.cy]) <= R) out.push(p.id);
  }
  return out;
}

function scoutedFrom(u, R) {
  if (u.edgeLeft) {
    const at = unitGeoPos(u);
    return at ? provincesWithin(at, R) : [];
  }
  const k = u.pos + "|" + R;
  let ids = vistaParada.get(k);
  if (!ids) {
    const p = S.provinces.get(u.pos);
    if (!p) return [];
    vistaParada.set(k, (ids = provincesWithin([p.cx, p.cy], R)));
  }
  return ids;
}

// Niebla de guerra con DOS niveles de inteligencia (estilo CoN):
// - fuerte: provincia controlada, con unidad propia presente o dentro del círculo
//   de un dron propio → se ven las unidades enemigas con su tipo exacto.
// - débil: solo adyacente a lo fuerte → las unidades enemigas se ven como
//   "desconocidas" (sin identificar).
// visibleProvinces() conserva su firma: unión de ambos niveles.
const intelCache = new WeakMap(); // state → Map(iso → { time, strong, weak, union })

// Inteligencia de CUALQUIER país, no solo la del jugador: los bots miran por
// esta misma ventana (js/engine/ai.js), así que la niebla de guerra es simétrica
// y nadie puede contar un ejército que no ha visto.
export function intelFor(state, iso) {
  let porPais = intelCache.get(state);
  if (!porPais) intelCache.set(state, (porPais = new Map()));
  const cached = porPais.get(iso);
  if (cached && cached.time === state.time) return cached;
  const strong = new Set();
  const weak = new Set();
  for (const p of S.land) {
    if (controller(state.provinces[p.id]) === iso) {
      strong.add(p.id);
      for (const e of S.edges.get(p.id) || []) weak.add(e.to);
    }
  }
  // Unidad propia presente → inteligencia fuerte de esa provincia
  for (const u of state.units) {
    if (u.dead || u.owner !== iso || u.embarked) continue;
    strong.add(u.pos);
  }
  // Los convoyes de un escenario los sigue el reconocimiento hasta que llegan
  if (iso === state.player && state.scenario?.convoyes?.length) {
    const ids = new Set(state.scenario.convoyes.flatMap((c) => c.ids));
    for (const u of state.units) if (!u.dead && ids.has(u.id)) strong.add(u.pos);
  }
  // Reconocimiento: drones (docs/MISSILES.md §4) y vehículos de exploración
  // terrestres. Los dos hacen lo mismo —convertir en inteligencia FUERTE todo lo
  // que cae en su radio— y el radio es lo único que los separa. Una columna
  // motorizada ve lo que tiene delante, no medio continente.
  //
  // El círculo se centra en la posición INTERPOLADA, no en `u.pos`. Mientras una
  // unidad viaja, `u.pos` sigue siendo la provincia de ORIGEN hasta que llega, así
  // que un dron cruzando medio continente no revelaba nada por el camino: su
  // burbuja se quedaba clavada en el aeródromo del que salió y solo daba el salto
  // al aterrizar. Un aparato de reconocimiento tiene que ir descubriendo mientras
  // vuela, que es su único trabajo.
  for (const u of state.units) {
    if (u.dead || u.owner !== iso || u.embarked) continue;
    const R = scoutRangeKm(u.type);
    if (!R) continue;
    for (const id of scoutedFrom(u, R)) strong.add(id);
  }
  for (const id of strong) {
    for (const e of S.edges.get(id) || []) if (!strong.has(e.to)) weak.add(e.to);
  }
  // El mar aparte: radar de los barcos, radar volador y sonar (sensors.js). Va
  // después de las vecinas, que un radar no asoma a la celda de al lado de lo que ve.
  const subs = verElMar(state, iso, strong, weak);
  for (const id of strong) weak.delete(id);
  const union = new Set(strong);
  for (const id of weak) union.add(id);
  // `subs`: submarinos enemigos oídos. Una celda vista NO los enseña (ver seVe)
  const out = { time: state.time, strong, weak, union, subs };
  porPais.set(iso, out);
  return out;
}

// Dónde está REALMENTE una unidad ahora mismo, en coordenadas geográficas.
//
// `u.pos` es la provincia de origen hasta que el viaje termina, así que para
// cualquier cosa que dependa de dónde está de verdad —el reconocimiento, sin ir
// más lejos— hay que interpolar el tramo en curso. Es la misma fórmula con la que
// el mapa dibuja la ficha viajando (`renderer.js`), solo que allí en coordenadas
// proyectadas y aquí en las geográficas, que son las que mide distKm.
export function unitGeoPos(u) {
  const from = S.provinces.get(u.pos);
  if (!from) return null;
  const e = u.edgeLeft;
  if (!e) return [from.cx, from.cy];
  const to = S.provinces.get(e.to);
  if (!to) return [from.cx, from.cy];
  const t = Math.max(0, Math.min(1, 1 - e.minutesLeft / (e.total || 1)));
  return [from.cx + (to.cx - from.cx) * t, from.cy + (to.cy - from.cy) * t];
}

// Radio de descubrimiento de una unidad, en km. 0 si no explora.
//
// El dron manda de largo, que para eso es su único trabajo. Debajo están los
// vehículos que en la realidad hacen reconocimiento: la motorizada, que va por
// delante de la columna, y el cazatanques, que en ambas doctrinas es literalmente
// un vehículo de caballería (M3 Bradley, BRDM-2). El resto de la tropa no explora
// nada: ve su provincia y las de al lado, como siempre.
export function scoutRangeKm(type) {
  const T = unitDef(type);
  if (!T) return 0;
  if (T.category === "drone") return DRONE_VISION_KM[T.tier ?? 1] || 0;
  return SCOUT_VISION_KM[T.category]?.[T.tier ?? 1] || 0;
}

// Las cifras están atadas a la ESCALA DEL MAPA, no a la óptica real del vehículo.
// La distancia mediana entre dos provincias terrestres vecinas son 324 km (p25
// 206, p75 544), así que un radio "realista" de 30 km no llegaría ni a la
// provincia de al lado y el reconocimiento no existiría. 380 km asoma justo al
// otro lado de la frontera; 560 km ve la segunda línea. Es el mismo ajuste de
// teatro que ya se hizo con los alcances de misil (docs/AIR-COMBAT.md §1).
const SCOUT_VISION_KM = {
  motorizada:  { 1: 380, 2: 470, 3: 560 },
  cazatanques: { 1: 430, 2: 520, 3: 610 },
};

export function intel(state) {
  return intelFor(state, state.player);
}

export function visibleProvinces(state) {
  return intel(state).union;
}

// Perfil de personalidad de un bot. Las partidas guardadas antes de que
// existieran no traen ninguno: se sortea al primer uso y se queda guardado, igual
// que en una partida nueva.
export function personalityOf(state, iso) {
  const c = state.countries[iso];
  if (!c) return PERSONALITIES[DEFAULT_PERSONALITY];
  if (!c.personality || !PERSONALITIES[c.personality]) {
    if (iso === state.player) return PERSONALITIES[DEFAULT_PERSONALITY];
    c.personality = rollPersonality(isCoastalCountry(iso));
  }
  return PERSONALITIES[c.personality];
}

// ¿Tiene el país salida al mar en el mapa de partida? Se mira el territorio
// ORIGINAL, no el actual: decide el carácter, que se sortea una vez al empezar.
export function isCoastalCountry(iso) {
  return S.land.some(
    (p) => p.country === iso && !p.isSea && (S.edges.get(p.id) || []).some((e) => S.provinces.get(e.to)?.isSea)
  );
}

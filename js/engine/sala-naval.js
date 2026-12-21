// Reglas de la batalla naval dirigida (docs/NAVAL.md §Sala de batalla). Sin pantalla: la usan
// js/ui/sala.js y las batallas de prueba en Node. Los dos bandos obedecen lo mismo; cambian la
// flota que traen y el plan. Distancias en píxeles de un mapa de 930 × 790, tiempo en segundos.
// Quién pelea y qué queda después lo pone js/engine/encuentro.js.
import { MAP } from "../data/map-data.js";

export const R = {
  radar: 215, oye: 335, vista: 85, aparte: 175, aparteUno: 120, identifica: 205, alcance: 340,
  porDestructor: 1.5, recarga: 8, sinSum: 2.5, vuelo: 130, danio: 30, // los misiles no se acaban: se recargan
  antiaereos: 2, base: 3.5, baseSin: 2, sinSumNunca: 1.35, solo: 224, sam: .4, samRadar: .68, ventana: 6, canon: .25, canonCebo: .25, dosLados: .2, junta: 3, combinado: .35,
  torpedos: 3, torpedoPk: .6, torpedoDanio: 32, emboscada: 2, quieto: 5, tiroSub: 55, recTorpedo: 9,
  oyeSub: 78, oyeSubQuieto: 26, crece: 9, caduca: 90, busca: 40, fin: 100, satelite: 4, extraPinza: 2, finge: 7, fingeRadar: false, rastro: 25, persigue: 170, cerca: 180, timon: .5, firme: 7, tramo: 170, terco: 1,
  sumi: 170, canonSumi: .15, sumiTorpedo: 1.5, crecesumi: 1.5, destructor: 100, aa: 8, aDestructor: .35, aDestructorApunta: .8, torpedoDestructor: .35, junto: 95, vuelveCon: .2, repone: .7,
  vel: { grupo: 27, cebo: 31, ala: 33, sum: 26, sub: 23, avion: 125, golpe: 120 }, giro: 1.1,
  golpeMisiles: 5, guardia: 4, golpeLejos: 350, recGolpe: 17, recAvion: 6,
};
// Un plan es solo esta lista de decisiones. "A tu gusto" usa exactamente las mismas.
export const PLANES = {
  silencio: { t: "Cazador silencioso", s: "Radar apagado. Escuchas, disparas y te mueves.", radar: false, flota: "junta", sub: "cazar", aire: "guardia", mov: "distancia" },
  muro: { t: "Muro", s: "Todos juntos, con el radar encendido y la defensa lista.", radar: true, flota: "junta", sub: "escoltar", aire: "guardia", mov: "avanza" },
  cebo: { t: "Cebo y emboscada", s: "Un destructor finge ser el portaviones. El submarino espera en un paso.", radar: false, flota: "cebo", sub: "emboscar", aire: "guardia", mov: "distancia" },
  aire: { t: "Golpe aéreo", s: "Tus F/A-18 atacan primero y desde lejos.", radar: false, flota: "junta", sub: "escoltar", aire: "ataque", mov: "distancia" },
  pinza: { t: "Pinza", s: "Partes la flota y disparas desde dos lados a la vez.", radar: false, flota: "pinza", sub: "escoltar", aire: "guardia", mov: "avanza" },
  manada: { t: "Manada", s: "Sales con 2 submarinos y 2 destructores. Los submarinos cazan juntos.", radar: false, flota: "junta", sub: "cazar", aire: "guardia", mov: "distancia", manada: true },
  retirada: { t: "Retirada falsa", s: "Disparas, finges huir y los llevas hasta tu submarino.", radar: false, flota: "junta", sub: "emboscar", aire: "guardia", mov: "finge" },
  bloqueo: { t: "Bloqueo", s: "Hundes su barco de suministros: recargan lento y no reponen antiaéreos.", radar: false, flota: "junta", sub: "bloquear", aire: "guardia", mov: "distancia" },
};

// ---- El mapa ----
// Una ventana del mapa de verdad, centrada entre las dos flotas. Hay una sola batalla a la vez.
const E = 62, merc = (la) => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI;
const G = 8, NX = 125, NY = 115, X0 = 457, Y0 = 395;
let centro = [0, 0], malla = new Uint8Array(NX * NY), lejos = new Float32Array(NX * NY), CASA = [], TRAS = [];
export let PROVINCIAS = [], PASOS = [];
export const aXY = (lo, la) => [X0 + (lo - centro[0]) * E, Y0 - (merc(la) - merc(centro[1])) * E];
const ESTRECHOS = [["Canal de Yucatán", -85.7, 21.75], ["Estrecho de Florida", -81.8, 24.2], ["Paso de los Vientos", -74, 20], ["Canal de la Mona", -67.8, 18.4], ["Paso de Drake", -65, -58], ["Estrecho de Davis", -58, 66], ["Golfo de Panamá", -79.3, 8.2]];
function levanta(lo, la, conTierra = true) { // qué es tierra y a cuántos píxeles queda la costa, casilla a casilla
  centro = [lo, la]; malla = new Uint8Array(NX * NY);
  PROVINCIAS = conTierra ? MAP.provinces.filter((p) => p.polygon.some((r) => r.some(([x, y]) => { const [a, b] = aXY(x, y); return a > -500 && a < 1500 && b > -500 && b < 1400; }))) : [];
  for (const p of PROVINCIAS) for (const o of p.polygon) {
    const r = o.map(([x, y]) => aXY(x, y));
    for (let j = 0; j < NY; j++) {
      const y = j * G + 4, c = [];
      for (let i = 0, k = r.length - 1; i < r.length; k = i++) if (r[i][1] > y !== r[k][1] > y) c.push(r[i][0] + (y - r[i][1]) / (r[k][1] - r[i][1]) * (r[k][0] - r[i][0]));
      c.sort((a, b) => a - b);
      for (let q = 0; q + 1 < c.length; q += 2) for (let i = Math.max(0, Math.floor(c[q] / G)); i <= Math.min(NX - 1, Math.floor(c[q + 1] / G)); i++) malla[j * NX + i] = 1;
    }
  }
  lejos = new Float32Array(NX * NY).map((_, i) => (malla[i] ? 0 : 1e4));
  for (const [de, a, s] of [[0, NX * NY, 1], [NX * NY - 1, -1, -1]]) for (let k = de; k !== a; k += s) {
    const i = k % NX, j = Math.floor(k / NX); for (const [x, y, d] of [[-s, 0, G], [0, -s, G], [-s, -s, G * 1.41], [s, -s, G * 1.41]]) if (i + x >= 0 && i + x < NX && j + y >= 0 && j + y < NY) lejos[k] = Math.min(lejos[k], lejos[(j + y) * NX + i + x] + d);
  }
  PASOS = conTierra ? ESTRECHOS.map(([n, x, y]) => { const [a, b] = aXY(x, y); return { n, x: a, y: b }; }).filter((p) => p.x > 60 && p.x < 860 && p.y > 60 && p.y < 720) : [];
}
export function tierra(x, y, m = 16) {
  for (const [a, b] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) { const i = Math.floor((x + a) / G), j = Math.floor((y + b) / G); if (i >= 0 && j >= 0 && i < NX && j < NY && malla[j * NX + i]) return true; }
  return false;
}
export const costa = (x, y) => lejos[Math.max(0, Math.min(NY - 1, Math.floor(y / G))) * NX + Math.max(0, Math.min(NX - 1, Math.floor(x / G)))];
// El agua con margen `m` más cercana a ese punto, o null si no la hay a mano
function agua(x, y, m, tope = 110) {
  for (let d = 0; d <= tope; d += 10) for (let k = 0; k < (d ? 16 : 1); k++) {
    const a = x + Math.cos(k * Math.PI / 8) * d, b = y + Math.sin(k * Math.PI / 8) * d;
    if (a > 60 && a < 855 && b > 60 && b < 720 && costa(a, b) >= m) return { x: a, y: b };
  }
  return null;
}
function hayRuta(a, b, m) { // de una flota a la otra, sin arrastrar el casco por la playa
  const c = (p) => Math.floor(p.y / G) * NX + Math.floor(p.x / G), fin = c(b), visto = new Uint8Array(NX * NY), cola = [c(a)]; visto[cola[0]] = 1;
  for (let q = 0; q < cola.length; q++) { const k = cola[q]; if (k === fin) return true; const i = k % NX, j = Math.floor(k / NX);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + x, v = j + y, w = v * NX + u; if (u > 5 && v > 5 && u < 109 && v < 92 && !visto[w] && lejos[w] >= m) { visto[w] = 1; cola.push(w); } } }
  return false;
}
// Coloca a los dos bandos en el mar donde se han encontrado (en grados), cada uno por su lado
export function ponMapa(a, b) {
  const lo = (a[0] + b[0]) / 2, la = (a[1] + b[1]) / 2, igual = Math.hypot(a[0] - b[0], a[1] - b[1]) < .3, rumbo = igual ? .35 : Math.atan2(merc(a[1]) - merc(b[1]), b[0] - a[0]);
  for (const [dx, dy, seco] of [[0, 0], [2, 0], [-2, 0], [0, 1.6], [0, -1.6], [3, 2], [-3, 2], [3, -2], [-3, -2], [5, 0], [-5, 0], [0, 4], [0, -4], [0, 0, true]]) { // la última, en mar abierto: junto a la costa no cabían
    levanta(lo + dx, Math.max(-72, Math.min(76, la + dy)), !seco);
    for (const largo of [440, 380, 330]) for (const g of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.57]) {
      const c = Math.cos(rumbo + g) * largo / 2, q = Math.sin(rumbo + g) * largo / 2, A = agua(X0 - c, Y0 - q, 52, 60), B = agua(X0 + c, Y0 + q, 52, 60);
      if (!A || !B || Math.hypot(A.x - B.x, A.y - B.y) < 300 || !hayRuta(A, B, 46)) continue;
      CASA = [A, B]; TRAS = [detras(A, B, -2.7), detras(B, A, 1.95)]; return !seco;
    }
  }
}
const detras = (a, b, g) => { const h = Math.atan2(b.y - a.y, b.x - a.x); for (const [v, d] of [[g, 122], [-g, 122], [Math.PI, 120], [g, 85], [-g, 85]]) { const p = agua(a.x + Math.cos(h + v) * d, a.y + Math.sin(h + v) * d, 24, 30); if (p && hayRuta(p, a, 20)) return p; } return { x: a.x - Math.cos(h) * 20, y: a.y - Math.sin(h) * 20 }; }; // el de suministros espera en la retaguardia
export const SITIOS = [{ a: 44, b: -74 }, { a: 38, b: 76 }, { a: -98, b: 8 }, { a: 118, b: 2 }, { a: -34, b: -112 }, { a: -40, b: 112 }, { a: -172, b: -6 }]; // la escolta, según a dónde mira el portaviones: dos delante, uno detrás y el resto alrededor
export const puesto = (L, k, z = 1) => { const h = Math.atan2(Math.sin(L.forma ?? L.rb) / .707, Math.cos(L.forma ?? L.rb)), { a, b } = SITIOS[k], c = Math.cos(h), q = Math.sin(h); return { x: L.x + (a * c - b * q) * z, y: L.y + .707 * (a * q + b * c) * z }; };

const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), az = Math.random, sorteo = (v) => v[Math.floor(az() * v.length)];
const hacia = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), punto = (a, ang, d) => ({ x: a.x + Math.cos(ang) * d, y: a.y + Math.sin(ang) * d });
export const partes = (L) => [["grupo", L], ["cebo", L.cebo], ["ala", L.ala], ["sum", L.sum]].filter(([, p]) => p);

// La flota de serie: la que se usa para probar y equilibrar. La de una partida la monta encuentro.js.
// `peso`: misiles que suma a cada andanada. `def`: cuánto defiende. `oido`: cuánto oye a un submarino.
export const buque = (mas) => ({ hp: R.destructor, max: R.destructor, aa: R.aa, aaMax: R.aa, peso: R.porDestructor, def: 1, oido: 1, ...mas });
export const DE_SERIE = (manada) => ({ cv: { hp: 450, max: 450, cubierta: true, peso: manada ? R.porDestructor : 0 }, naves: Array.from({ length: manada ? 2 : 3 }, () => buque()), subs: Array.from({ length: manada ? 2 : 1 }, () => ({})), sum: { hp: R.sumi, max: R.sumi }, ataque: R.golpeMisiles, guardia: R.guardia, ojo: 115 });
// ¿Tiene esa flota con qué hacer ese plan?
export const cabe = (P, F) => !((P.flota !== "junta" && F.naves.length < 2) || (P.manada && F.subs.length < 2) || (P.sub !== "escoltar" && !F.subs.length) || (P.aire === "ataque" && !(F.ataque && F.cv.cubierta)));
const adapta = (P, F) => ({ ...P, flota: F.naves.length < 2 ? "junta" : P.flota, aire: F.ataque && F.cv.cubierta ? P.aire : "guardia", manada: P.manada && F.subs.length > 1, mov: P.mov === "finge" && !F.subs.length ? "distancia" : P.mov });

export function nueva(planes, auto = [false, true], flotas = []) {
  if (!CASA.length) ponMapa([-90.8, 26.3], [-84.2, 24.1]);
  const st = { t: 0, salvas: [], sucesos: [], fin: null, L: [] };
  for (const i of [0, 1]) {
    const c = CASA[i], q = agua(c.x + (az() - .5) * 60, c.y + (az() - .5) * 60, 46, 40) || c, { x, y } = q, P = typeof planes[i] === "string" ? PLANES[planes[i]] : planes[i], F = flotas[i] || DE_SERIE(P.manada);
    st.L.push({ i, F, auto: auto[i], x, y, x0: x, y0: y, dest: null, v: 0, rb: hacia(c, CASA[1 - i]), cv: { ...F.cv }, tiros: 0, recarga: 0,
      sum: F.sum ? { ...F.sum, x: TRAS[i].x, y: TRAS[i].y, dest: null } : null, lento: F.sum ? R.sinSum : R.sinSumNunca, recF: 0, golpe: null,
      avion: { rec: 0, vuelo: null }, con: {}, mano: {}, ataca: null, solo: true, duda: az() < .5, ruta: sorteo([0, 1]), piensa: 0, prox: az(), sinContacto: 0,
      hechos: { gastados: 0, alAgua: 0, alCebo: 0, torpedo: 0, dado: 0, parados: 0, aire: 0, guardia: 0, lanzados: 0, salidas: 0, porAire: 0, frenados: 0, repuestos: 0 } });
    Object.defineProperty(st.L[i], "esc", { get() { return vivas(this).length; } });
    ponPlan(st, i, P);
  }
  return st;
}
export const vivas = (L) => L.naves.filter((n) => n.hp > 0 && !n.fuera);
export const defensas = (L) => (L.cv.aaMax && L.cv.hp > 0 ? [...vivas(L), L.cv] : vivas(L)); // sin portaviones, el que manda también se defiende
export const antiaereos = (L) => defensas(L).reduce((n, b) => n + b.aa, 0);
export const antiaereosMax = (L) => defensas(L).reduce((n, b) => n + b.aaMax, 0);
export const rota = (L) => !L.cv.cubierta || L.cv.hp < L.cv.max / 2; // sin cubierta no hay aviones
const barcosDe = (L, id) => (id === "grupo" ? defensas(L).reduce((n, b) => n + b.def, 0) : id === "ala" ? Math.ceil(L.ala.hp / L.ala.max) * L.ala.def : 0);
const sitio = (L, n) => (n === L.cv ? L : puesto(L, n.k));
const nuevoSub = (L, n) => { const d = L.rb + 2.5, p = agua(L.x + Math.cos(d) * 86 + n * 30, L.y + Math.sin(d) * 86 + n * 26, 20, 40) || L; return { n, x: p.x, y: p.y, dest: null, vivo: true, orden: "escoltar", quieto: 0, recarga: 0, oido: 0 }; };
export function ponPlan(st, i, plan) { // solo antes de empezar
  const L = st.L[i], P = adapta(plan, L.F);
  Object.assign(L, { plan: P, radar: !!P.radar, cebo: null, ala: null, mira: "cv", naves: L.F.naves.slice(0, SITIOS.length).map((n, k) => ({ ...n, k })) });
  L.subs = L.F.subs.map((_, n) => nuevoSub(L, n));
  if (P.flota === "cebo") ponCebo(st, i);
  if (P.flota === "pinza") L.ala = suelta(L, .5, 120);
  ordenaSubs(L, P.sub);
}
function suelta(L, giro, d) { // el más duro de los escoltas deja el grupo y navega por su cuenta: aguanta más, porque va prevenido
  const n = vivas(L).reduce((a, b) => (b.hp >= a.hp ? b : a)), p = agua(L.x + Math.cos(L.rb + giro) * d, L.y + Math.sin(L.rb + giro) * d, 26, 60) || L, q = R.solo / R.destructor; n.fuera = true;
  return { x: p.x, y: p.y, rb: L.rb, hp: n.hp * q, max: n.max * q, aa: n.aa, aaMax: n.aaMax, def: n.def, k: n.k, dest: null };
}
const st0 = (L, s) => !s.n || L.plan.manada || L.mano.sub;
// a mitad de camino, a un lado: por donde el rival tendrá que venir
function acecho(L) { const a = { x: L.x0, y: L.y0 }, b = CASA[1 - L.i]; for (let n = 0; n < 20; n++) { const p = punto(a, hacia(a, b) + (az() - .5) * .7, D(a, b) * (.5 + az() * .15)); if (!tierra(p.x, p.y, 30)) return p; } return punto(a, hacia(a, b), 230); }
export function ordenaSubs(L, orden, donde = null) {
  for (const s of L.subs) {
    if (!st0(L, s)) { s.orden = "escoltar"; continue; } // sin "Manada", uno hace el plan y los demás cubren a la flota
    s.orden = orden; s.dest = null;
    if (orden !== "emboscar") continue;
    const p = donde || (L.plan.mov === "finge" ? punto({ x: L.x0, y: L.y0 }, hacia({ x: L.x0, y: L.y0 }, CASA[1 - L.i]), 215) : acecho(L));
    s.dest = { x: p.x + s.n * 46, y: p.y + s.n * 22 };
  }
}
export function ponCebo(st, i) {
  const L = st.L[i]; if (L.cebo || L.esc < 2) return;
  L.cebo = suelta(L, .35, st.t ? 58 : 131);
}
const di = (st, i, clase, txt, x, y, mas) => st.sucesos.push({ t: st.t, i, clase, txt, x, y, ...mas });

// Un barco no se desliza: vira poco a poco, frena en las curvas y tarda en parar
function mueve(u, v, dt, m = 16, giro = R.giro) {
  const d = u.dest ? D(u, u.dest) : 0; if (u.dest && d < 14) u.dest = null;
  u.v ||= 0; let quiero = 0;
  if (u.dest) {
    const a = hacia(u, u.dest), aqui = Math.min(m, costa(u.x, u.y) + 3), holgura = (g) => Math.min(...[16, 36, 58].map((l) => (l > d + 14 ? 1e4 : costa(u.x + Math.cos(a + g) * l, u.y + Math.sin(a + g) * l)))), V = [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.7, -1.7, 2.2, -2.2, 3.1];
    const g = V.find((v) => holgura(v) >= aqui) ?? V.reduce((p, v) => (holgura(v) > holgura(p) ? v : p));
    if (u.rb === undefined) u.rb = a;
    const e = Math.atan2(Math.sin(a + (g || 0) - u.rb), Math.cos(a + (g || 0) - u.rb));
    u.rb += Math.max(-giro * dt, Math.min(giro * dt, e)); quiero = v * Math.max(.25, Math.cos(e)) * Math.min(1, .35 + d / 50);
  }
  u.v += Math.max(-v * dt, Math.min(v * .7 * dt, quiero - u.v));
  const x = Math.max(45, Math.min(870, u.x + Math.cos(u.rb || 0) * u.v * dt)), y = Math.max(45, Math.min(735, u.y + Math.sin(u.rb || 0) * u.v * dt));
  if (costa(x, y) >= Math.min(m, costa(u.x, u.y))) { u.x = x; u.y = y; } else u.v *= 1 - Math.min(1, 3 * dt); // a tierra, nunca
  return u.v > 2;
}

// Los misiles salen de los destructores: cada uno que se hunde son menos en la siguiente andanada
export const andanada = (L) => Math.max(2, Math.round((L.cv.cubierta ? R.base : R.baseSin) + (L.cv.peso || 0) + L.naves.reduce((n, b) => n + (b.hp > 0 ? b.peso : 0), 0)));
// Con los F/A-18 en camino por orden tuya, la flota guarda sus misiles para que todo llegue a la vez
export const guarda = (L, c) => { const g = L.golpe; return !!(c && g?.va && g.mano && g.id === c.id && (D(g, c) - 125) / R.vel.golpe + 1.7 > 1.2 + D(L, c) / R.vuelo); };
export function dispara(st, i, id) {
  const L = st.L[i], c = L.con[id], o = st.L[1 - i];
  if (!c || L.recarga > 0 || D(L, c) > R.alcance || L.cv.hp <= 0) return false;
  L.tiros++; L.recarga = L.recT = R.recarga * (L.sum ? 1 : L.lento);
  const ala = L.ala && D(L.ala, c) < R.alcance ? L.ala : null, n = andanada(L) + (ala ? R.extraPinza : 0), T = 1.2 + Math.max(D(L, c), ala ? D(ala, c) : 0) / R.vuelo;
  const s = { i, id, x0: L.x, y0: L.y, ax: c.x, ay: c.y, t: st.t, n, mira: L.mira, misiles: [], agua: 0, sam: 0, canon: 0, da: 0, a: null, hecha: false, dos: ala && Math.abs(Math.sin((hacia(c, L) - hacia(c, ala)) / 2)) > .42 };
  for (let k = 0; k < n; k++) { const d = ala && k % 2 ? ala : L; s.misiles.push({ k, ala: d === ala, ox: d.x, oy: d.y, sale: st.t + k * .07, llega: st.t + T + k * .12, r: null }); }
  st.salvas.push(s); L.hechos.lanzados += n;
  o.con.grupo = { id: "grupo", x: L.x, y: L.y, r: 22, t: st.t, vivo: false, tipo: "cv" }; // el fogonazo delata
  if (ala) o.con.ala = { id: "ala", x: ala.x, y: ala.y, r: 22, t: st.t, vivo: false, tipo: "ala" };
  di(st, i, "lanza", "", L.x, L.y, { dos: s.dos });
  return true;
}
export function mandaAvion(st, i, x, y) {
  const a = st.L[i].avion; if (a.vuelo || a.rec > 0 || rota(st.L[i]) || !st.L[i].F.ojo) return false;
  a.vuelo = { x: st.L[i].x, y: st.L[i].y, dest: { x, y }, t: 9 }; return true;
}
export function mandaGolpe(st, i, id, mano = false) { // los F/A-18: llegan más lejos y no delatan al portaviones
  const L = st.L[i], c = L.con[id];
  if (!c || L.golpe || L.recF > 0 || rota(L) || !L.F.ataque || D(L, c) > R.golpeLejos) return false;
  if (!st.L[1 - i].con.grupo) st.L[1 - i].con.grupo = { id: "grupo", x: L.x, y: L.y, r: R.rastro, t: st.t, vivo: false, tipo: "?" }; // siguen a los aviones hasta casa
  L.golpe = { x: L.x, y: L.y, id, ax: c.x, ay: c.y, va: true, mano, n: L.F.ataque, rumbo: hacia(L, c) }; L.hechos.salidas++; di(st, i, "despegan", "", L.x, L.y); return true;
}
function aviones(st, L, dt) {
  const g = L.golpe, o = st.L[1 - L.i]; if (!g) return;
  const c = L.con[g.id]; if (g.va && c) { g.ax = c.x; g.ay = c.y; }
  const m = g.va ? { x: g.ax, y: g.ay } : L, a = hacia(g, m), e = Math.atan2(Math.sin(a - g.rumbo), Math.cos(a - g.rumbo));
  g.rumbo += Math.max(-3.4 * dt, Math.min(3.4 * dt, e));
  g.x += Math.cos(g.rumbo) * R.vel.golpe * dt; g.y += Math.sin(g.rumbo) * R.vel.golpe * dt;
  if (!g.va) { if (D(g, L) < 40) { L.golpe = null; L.recF = L.recFT = R.recGolpe * (L.sum ? 1 : L.lento); } return; }
  if (D(g, m) > 125) return;
  if (!o.golpe && !(o.recF > 0) && !rota(o) && o.F.guardia && D(o, g) < 260) { const q = Math.min(g.n - 1, o.F.guardia); g.n -= q; o.hechos.guardia += q; L.hechos.frenados++; di(st, o.i, "guardia", "", g.x, g.y); }
  const s = { i: L.i, id: g.id, aire: true, mano: g.mano, x0: g.x, y0: g.y, ax: g.ax, ay: g.ay, t: st.t, n: g.n, misiles: [], agua: 0, sam: 0, canon: 0, da: 0, a: null, hecha: false };
  for (let k = 0; k < g.n; k++) s.misiles.push({ k, ox: g.x, oy: g.y, sale: st.t + k * .07, llega: st.t + 1.7 + k * .11, r: null });
  st.salvas.push(s); L.hechos.porAire += g.n; g.va = false; di(st, L.i, "sueltan", "", g.x, g.y);
}

function herido(st, L, n, porQue) {
  const antes = L.cv.hp; L.cv.hp = Math.max(0, L.cv.hp - n); st.L[1 - L.i].hechos.dado += antes - L.cv.hp;
  if (L.cv.cubierta && antes >= L.cv.max / 2 && L.cv.hp < L.cv.max / 2 && L.cv.hp > 0) di(st, L.i, "cubierta", "", L.x, L.y);
  if (L.cv.hp <= 0 && !st.fin) { di(st, L.i, "hundido", "", L.x, L.y, { por: porQue }); st.fin = { gana: 1 - L.i, por: "hundido" }; }
}
function toca(st, o, id, n, porQue, nave) { // daño a cualquier parte de la flota
  if (nave) {
    if (nave.hp <= 0) return; nave.hp -= n;
    if (nave.hp <= 0) { nave.aa = 0; di(st, o.i, "escHundido", "", o.x, o.y, { k: nave.k, por: porQue }); }
    return;
  }
  if (id === "grupo") return herido(st, o, n, porQue);
  const p = o[id]; if (!p) return;
  p.hp -= n; if (p.hp <= 0) { di(st, o.i, id + "Hundido", "", p.x, p.y, { por: porQue }); o[id] = null; }
}

const TIPO = { grupo: "cv", cebo: "cebo", ala: "ala", sum: "sum" };
function mira(st, i, dt) { // lo que el bando i sabe del otro
  const L = st.L[i], o = st.L[1 - i], ojos = [{ p: L, radar: L.radar }];
  if (L.cebo) ojos.push({ p: L.cebo, radar: true });
  if (L.ala) ojos.push({ p: L.ala, radar: L.radar });
  for (const s of L.subs) if (s.vivo) ojos.push({ p: s, sub: true });
  if (L.avion.vuelo) ojos.push({ p: L.avion.vuelo, avion: L.F.ojo });
  if (L.golpe) ojos.push({ p: L.golpe, avion: 115 });
  for (const id in TIPO) {
    const p = id === "grupo" ? o : o[id], c = L.con[id];
    if (!p) { delete L.con[id]; continue; }
    const emite = id === "cebo" || (o.radar && id === "grupo"); let ve = 0, sabe = false;
    for (const e of ojos) {
      const d = D(e.p, p);
      if ((e.radar && d < R.radar) || (e.avion && d < e.avion) || (!e.sub && d < R.vista) || (e.sub && d < 60)) ve = 2; else if (emite && d < R.oye && !ve) ve = 1;
      if ((e.avion && d < e.avion) || (!e.sub && d < R.vista) || (e.radar && d < R.identifica)) sabe = true;
    }
    if (ve) {
      const f = ve === 1 ? 16 : 0, n = L.con[id] = { id, x: p.x + Math.sin(st.t * .4 + i) * f, y: p.y + Math.cos(st.t * .33 + i) * f, r: ve === 1 ? 32 : 18, t: st.t, vivo: true, ve, tipo: c?.tipo || "?" };
      if (sabe) { if (n.tipo === "?" && id === "cebo") di(st, i, "descubre", "", p.x, p.y); n.tipo = TIPO[id]; }
      if (!c) di(st, i, "contacto", ve === 1 ? "oído" : "visto", n.x, n.y);
    } else if (c) { c.vivo = false; c.r += (id === "sum" ? R.crecesumi : R.crece) * dt; if (c.r > (id === "sum" ? 150 : R.caduca) || (id === "sum" && ojos.some((e) => !e.sub && D(e.p, c) < R.vista - 10))) delete L.con[id]; } // el de suministros apenas se mueve: su sitio se recuerda
  }
  L.ciego = L.con.grupo || L.con.cebo ? 0 : (L.ciego || 0) + dt; // nadie se esconde para siempre
  if (L.ciego > R.satelite) {
    const id = o.cebo && az() < .5 ? "cebo" : "grupo", p = o[id] || o; L.ciego = 0;
    L.con[id] = { id, x: p.x + (az() - .5) * 60, y: p.y + (az() - .5) * 60, r: 48, t: st.t, vivo: false, tipo: "?" }; di(st, i, "satelite", "", p.x, p.y);
  }
  for (const s of o.subs) { // a los submarinos hay que oírlos
    s.oidoPor = false; if (!s.vivo) continue;
    const mov = s.quieto < .5, k = mov ? 1 : R.oyeSubQuieto / R.oyeSub;
    const oye = D(L, s) < R.oyeSub * k * Math.min(1.4, Math.max(.15, defensas(L).reduce((n, b) => n + b.oido, 0) / 3)) || (L.ala && D(L.ala, s) < R.oyeSub * k * .7) || L.subs.some((m) => m.vivo && m.orden === "escoltar" && D(m, s) < 125 * (mov ? 1 : .5));
    if (oye || s.delatado > st.t) {
      s.oidoPor = true; s.oido += dt;
      if (s.oido > 2.5) { s.oido = .5; if (D(L, s) < 130 && az() < .3) { s.vivo = false; di(st, 1 - i, "subHundido", "", s.x, s.y); } }
    } else s.oido = Math.max(0, s.oido - dt);
  }
}

function submarino(st, i, s, dt) {
  const L = st.L[i], o = st.L[1 - i]; if (!s.vivo) return;
  s.recarga -= dt;
  const lado = s.n ? 40 : 0;
  if (s.orden === "escoltar") { const p = punto(L, L.i ? 2.5 + s.n * .5 : 2.55 + s.n * .5, 86 + s.n * 12); if (D(s, p) > 14) s.dest = p; }
  if (s.orden === "bloquear") { const c = L.con.sum; if (!o.sum) s.orden = "cazar"; else s.dest = c ? { x: c.x, y: c.y } : { ...TRAS[1 - i] }; }
  if (s.orden === "atacar") { // esta presa y ninguna otra
    if (!(s.presa === "grupo" ? o : o[s.presa])) { s.orden = "cazar"; s.presa = null; } else { const c = L.con[s.presa]; if (c) s.dest = { x: c.x + lado * .5, y: c.y - lado * .3 }; }
  }
  if (s.orden === "cazar") { const c = mejor(L); s.dest = c ? { x: c.x + lado, y: c.y - lado * .6 } : s.dest || { x: CASA[1 - i].x + lado, y: CASA[1 - i].y - lado }; }
  if (mueve(s, s.orden === "escoltar" ? R.vel.grupo * 1.15 : R.vel.sub, dt, 16, 1.6)) s.quieto = 0; else s.quieto += dt;
  if (s.recarga > 0) return;
  for (const [id, p] of partes(o)) {
    if (D(s, p) > R.tiroSub || (s.orden === "atacar" ? id !== s.presa : L.con[id]?.tipo === "cebo" || (s.orden === "bloquear" && id !== "sum"))) continue;
    const emb = s.quieto > R.quieto; let n = 0;
    for (let k = 0; k < R.torpedos; k++) if (az() < R.torpedoPk) n++;
    s.recarga = R.recTorpedo; s.delatado = st.t + 6;
    const total = n * R.torpedoDanio * (emb ? R.emboscada : 1) * (id === "sum" ? R.sumiTorpedo : 1);
    const nave = id === "grupo" && az() < R.torpedoDestructor ? sorteo(vivas(o)) : null, q = nave ? sitio(o, nave) : p;
    di(st, i, "torpedo", "", q.x, q.y, { nave: !!nave, n, emb, id, x0: s.x, y0: s.y });
    if (id === "grupo" && !nave) L.hechos.torpedo += Math.round(total); if (id === "cebo") o.hechos.alCebo += n;
    toca(st, o, id, total, "torpedos", nave); return;
  }
}

const llega = (s) => s.misiles[0]?.llega ?? -99;
function vuelan(st) {
  for (const s of st.salvas) {
    if (s.hecha) continue;
    if (!s.combi) { // misiles de los barcos y de los aviones a la vez: la defensa no da abasto
      const j = st.salvas.find((o) => o !== s && o.i === s.i && o.id === s.id && !o.aire !== !s.aire && (o.mano || s.mano) && s.misiles.length && o.misiles.length && Math.abs(llega(o) - llega(s)) < R.junta);
      if (j) { if (!j.combi) di(st, s.i, "combinado", "", s.ax, s.ay); s.combi = j.combi = true; }
    }
    const L = st.L[s.i], o = st.L[1 - s.i], c = L.con[s.id];
    if (c?.vivo) { s.ax = c.x; s.ay = c.y; } // si pierdes el contacto, van a donde estaba
    for (const m of s.misiles) {
      if (!m.r && st.t >= m.llega - 1.1) { // aquí se decide su suerte, y se ve en el último segundo
        const cand = partes(o).map(([id, p]) => ({ id, p, d: D({ x: s.ax, y: s.ay }, p) })).sort((a, b) => a.d - b.d)[0];
        const p = cand.d < 40 ? 1 : 1 - (cand.d - 40) / 60;
        if (az() >= p) { m.r = "agua"; m.x = s.ax + (az() - .5) * 60; m.y = s.ay + (az() - .5) * 50; continue; }
        const e = cand.p; m.id = s.a = cand.id; m.x = e.x; m.y = e.y;
        if (m.id === "grupo" && o.esc && az() < (s.mira === "esc" ? R.aDestructorApunta : R.aDestructor)) { const b = m.nave = sorteo(vivas(o)), p = sitio(o, b); m.x = p.x; m.y = p.y; } // el misil busca un barco, y no siempre encuentra el grande
        const n = barcosDe(o, cand.id) * R.antiaereos * (s.dos ? R.dosLados : s.combi ? R.combinado : 1), arma = cand.id === "ala" ? o.ala : cand.id === "grupo" ? defensas(o).sort((a, b) => b.aa - a.aa)[0] : null;
        if (n && arma?.aa > 0) {
          if (st.t - (e.tEsc || 0) > R.ventana) e.gastado = 0;
          if ((e.gastado || 0) < n) {
            if (!e.gastado) e.tEsc = st.t; e.gastado = (e.gastado || 0) + 1; m.sam = true; arma.aa--; o.hechos.gastados++;
            if (cand.id === "grupo" && !antiaereos(o)) di(st, o.i, "seco", "", o.x, o.y);
            if (az() < (o.radar ? R.samRadar : R.sam)) { m.r = "sam"; continue; }
          }
        }
        m.r = az() < (cand.id === "cebo" ? R.canonCebo : cand.id === "sum" ? R.canonSumi : R.canon) ? "canon" : "da";
      }
      if (m.r && !m.hecho && st.t >= m.llega - (m.r === "sam" ? .45 : m.r === "canon" ? .15 : 0)) {
        m.hecho = st.t; s[m.r]++;
        if (m.r === "agua") o.hechos.alAgua++;
        else {
          if (m.id === "cebo") o.hechos.alCebo++;
          if (m.r === "da") { if (m.nave) s.naves = (s.naves || 0) + 1; else if (s.aire && m.id === "grupo") L.hechos.aire += R.danio; toca(st, o, m.id, R.danio, s.aire ? "aviones" : "misiles", m.nave); } else if (m.id !== "cebo") o.hechos.parados++;
        }
      }
    }
    if (s.misiles.every((m) => m.hecho)) { s.hecha = st.t; di(st, s.i, "salva", "", s.ax, s.ay, { s }); }
  }
}

const VALE = { cv: 3, "?": 2, ala: 1, sum: 0 };
export const mejor = (L) => Object.values(L.con).filter((c) => c.tipo in VALE && c.tipo !== "sum").sort((a, b) => VALE[b.tipo] - VALE[a.tipo] || b.vivo - a.vivo || a.r - b.r)[0];

// Elige rumbo como un capitán: cerca de uno de los que conviene, con agua por delante y sin medias vueltas
const giros = Array.from({ length: 24 }, (_, k) => k * Math.PI / 12), entre = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function derrota(L, conviene, largo = R.tramo) {
  let bien = 1e9, va = L.rb; const foe = mejor(L);
  for (const a of giros) {
    let n = Math.min(...conviene.map((q) => entre(a, q))) * 1.2 + entre(a, L.rb) * R.terco;
    for (const f of [.3, .6, 1]) { const p = punto(L, a, largo * f); if (p.x < 60 || p.x > 860 || p.y < 60 || p.y > 720 || costa(p.x, p.y) < 48) n += 5 - f * 3; else if (foe && D(p, foe) < Math.min(185, D(L, foe) - 4)) n += 1.5; }
    if (n < bien) { bien = n; va = a; }
  }
  L.dest = punto(L, va, largo); L.firme = L.ahora + R.firme;
}
// Órdenes del jugador. Quien recibe una deja el plan; los demás siguen con él.
const quien = (L, id) => (id === "grupo" ? L : L[id]);
export function ordenaMover(st, i, id, x, y) {
  const L = st.L[i]; L.mano[id] = true;
  if (id === "sub") return ordenaSubs(L, "emboscar", { x, y });
  const u = quien(L, id); if (!u) return; if (id === "grupo") { L.pide = L.repone = false; L.va = L.ataca = null; L.guarda = { x, y }; } u.dest = { x, y };
}
export function ordenaAtacar(st, i, id, presa, mira = "cv") {
  const L = st.L[i], c = L.con[presa]; if (!c) return false; L.mano[id] = true;
  if (id === "sub") { ordenaSubs(L, "atacar"); for (const s of L.subs) { s.presa = presa; s.dest = { x: c.x, y: c.y }; } return true; }
  if (id === "ala") { L.alaVa = presa; }
  if (id === "grupo") { L.pide = L.repone = false; L.guarda = null; L.va = { x: c.x, y: c.y }; L.firme = 0; }
  L.ataca = presa; L.mira = mira; return true;
}
export function alPlan(st, i) { const L = st.L[i]; if (L.mano.sub) ordenaSubs(L, L.plan.sub); L.mano = {}; L.guarda = L.ataca = L.va = L.alaVa = null; L.mira = "cv"; L.firme = 0; L.pide = false; }
function persigue(st, i, viene) { // la flota con un blanco marcado: se pone a tiro y no se queda quieta
  const L = st.L[i], c = L.con[L.ataca];
  if (c) L.va = { x: c.x, y: c.y }; const m = L.va; if (!m) return;
  if (viene && D(L, m) < R.alcance) { if (!L.quiebra || st.t - L.quiebra > R.firme) { L.quiebra = L.ahora = st.t; const a = hacia(L, m); derrota(L, [a + 1.4, a - 1.4]); } return; } // a tiro y con misiles encima, esquiva
  const d = D(L, m); if (!c && d < 60) { L.va = L.ataca = null; L.dest = null; di(st, i, "perdido", "", L.x, L.y); return; }
  if (d > R.alcance * (c ? .8 : .1)) L.dest = punto(L, hacia(L, m), Math.min(d, 120));
  else if (!L.dest || st.t > (L.firme || 0)) { L.ahora = st.t; const a = hacia(L, m); derrota(L, d < 200 ? [a + 2, a - 2] : [a + 1.4, a - 1.4]); }
}
// El que manda cuando sigues el plan: el mismo para los dos bandos
function comandante(st, i) {
  st.L[i].ahora = st.t;
  const L = st.L[i], M = L.mano, P = L.plan.mov === "finge" && L.cedo && st.t > L.cedo + R.finge ? { ...L.plan, mov: "distancia" } : L.plan, casa = CASA[1 - i], presa = L.ataca && (L.ataca === "grupo" ? st.L[1 - i] : st.L[1 - i][L.ataca]), c = mejor(L), viene = st.salvas.some((s) => s.i !== i && !s.hecha && D({ x: s.ax, y: s.ay }, L) < 90);
  if (L.ataca === "grupo" && L.mira === "esc" && !st.L[1 - i].esc) L.mira = "cv"; // no le quedan destructores: a por el grande
  if (L.ataca && !presa) { L.ataca = L.va = L.alaVa = null; L.mira = "cv"; if (M.grupo) L.dest = null; }
  L.sinContacto = c ? 0 : L.sinContacto + 1;
  if (P !== L.plan && !L.vuelve) { L.vuelve = true; if (!M.sub) for (const m of L.subs) if (m.orden === "emboscar") { m.orden = "cazar"; m.dest = null; } } // se acabó el teatro: todos a por ellos
  if (P !== L.plan && L.radar && !L.apago) { L.apago = true; L.radar = false; }
  const aa = antiaereos(L), lleno = antiaereosMax(L); if (M.grupo && !L.ataca) L.repone = false; else if (L.sum && lleno && aa <= lleno * R.vuelveCon) L.repone = true; else if (!L.sum || !lleno || aa >= lleno * .85) L.repone = false;
  if (M.grupo && !L.repone && L.ataca !== "grupo") { if (L.ataca) persigue(st, i, viene);
    else if (L.guarda && !L.pide) { // en su puesto: esquiva lo que le tiran y vuelve
      if (viene && !L.dest && (!L.quiebra || st.t - L.quiebra > R.firme)) { L.quiebra = st.t; const a = hacia(L, c || casa); derrota(L, [a + 1.5, a - 1.5], 110); }
      else if (!viene && !L.dest && D(L, L.guarda) > 40) L.dest = { ...L.guarda };
    }
  }
  else if (L.repone) L.dest = D(L, L.sum) > R.junto - 25 ? { x: L.sum.x + (i ? -60 : 60), y: L.sum.y + 45 } : null; // seco: a por más antiaéreos
  else if (viene && !(P.mov === "avanza" && L.radar)) { if (!L.quiebra || st.t - L.quiebra > R.firme) { L.quiebra = st.t; const a = hacia(L, c || casa); derrota(L, [a + 1.5, a - 1.5]); } } // se aparta hacia donde ya va: nada de medias vueltas
  else if (P.mov === "finge" && (L.cedo ? st.t < L.cedo + R.finge : L.tiros || viene)) { // ya lo han visto: vuelve hacia casa
    if (!L.cedo) { L.cedo = st.t; L.radar = R.fingeRadar; di(st, i, "finge", "", L.x, L.y); }
    L.dest = { x: L.x0, y: L.y0 };
  } else if (!L.dest || L.piensa++ % 3 === 0) {
    const m = c || casa, d = D(L, m), o = st.L[1 - i], pica = c && o.cedo && !o.vuelve, quiero = pica ? R.persigue : P.aire === "ataque" ? 330 : P.mov === "distancia" ? 290 : R.cerca;
    if (L.cebo && D(L, L.cebo) < 170 && !c) L.dest = punto(L, hacia(L, casa) + 1.4, 40); // deja que el señuelo se adelante
    else if (d > quiero) L.dest = punto(L, hacia(L, m) + (P.mov === "distancia" && !pica ? (L.ruta ? .45 : -.45) : 0), 80);
    else if (c && L.dest && st.t < L.firme) { /* sigue recto: un barco así no corrige a cada momento */ }
    else if (c) { // ya a tiro: cruza de costado, a su distancia
      const a = hacia(L, m), q = d < quiero - 70 ? 2.2 : d < quiero - 25 ? 1.75 : 1.4; derrota(L, [a + q, a - q]);
    }
    else if (!L.dest) derrota(L, [L.rb + (az() - .5) * 1.4], 130); // busca sin dar bandazos
  }
  if (L.cebo && !M.cebo && !L.cebo.dest) L.cebo.dest = D(L.cebo, casa) > 230 ? punto(L.cebo, hacia(L, casa) + (L.ruta ? -.5 : .5), 70) : punto(L.cebo, az() * 7, 70);
  if (L.ala && M.ala) { const m = L.con[L.alaVa]; if (m) L.ala.dest = D(L.ala, m) > 210 ? { x: m.x, y: m.y } : null; }
  else if (L.ala) { const m = c || casa, lado = L.lado ||= hacia(L, m) < 1.5 && i === 0 ? 1 : -1; L.ala.dest = punto(m, hacia(m, L) - lado * (1.25 + .25 * Math.sin(st.t * .3)), c ? 210 : 300); }
  if (c && !c.vivo && c.r > R.busca && (!M.grupo || L.ataca)) mandaAvion(st, i, c.x, c.y); // se está perdiendo: el avión va a mirar donde lo vieron
  if (L.sinContacto > 4 && (!M.grupo || L.ataca)) mandaAvion(st, i, casa.x + (az() - .5) * 200, casa.y + (az() - .5) * 200);
  if (L.experto) { // el rival experto juega como un buen jugador: combina, y enciende el radar solo para defenderse
    if (c && c.r < 50 && c.tipo !== "?" && L.recarga < 2 && D(L, c) < R.alcance - 5) mandaGolpe(st, i, c.id, true);
    if (!L.plan.radar) L.radar = st.salvas.some((s) => s.i !== i && !s.hecha);
  }
  if (L.ataca) { // con un blanco marcado, solo a ese; los aviones siguen con lo suyo
    const b = L.con[L.ataca]; if (c && c.r < 70 && P.aire === "ataque") mandaGolpe(st, i, c.id); if (b && b.r <= 55 && !guarda(L, b)) dispara(st, i, b.id); return;
  }
  if (!c || !L.solo) return;
  if (c.tipo === "?" && L.duda && mandaAvion(st, i, c.x, c.y)) return;
  if (c.tipo === "?" && L.avion.vuelo && L.duda) return;
  if (c.r < 70 && P.aire === "ataque" && !M.grupo) mandaGolpe(st, i, c.id);
  if (c.r > 55) return;
  if (L.ala && !L.tiros && D(L.ala, c) > R.alcance - 40 && !viene) return; // la primera, a la vez con la otra mitad
  if (!guarda(L, c)) dispara(st, i, c.id);
}

export function paso(st, dt) {
  if (st.fin) { st.t += dt; vuelan(st); return; }
  if (!st.t) for (const L of st.L) for (const s of L.subs) if ((s.orden === "emboscar" && s.dest) || s.orden === "bloquear") for (const f of s.orden === "emboscar" ? [.6, .5, .7, .4] : [.35, .25, .45]) { // salió antes que nadie
    const d = s.dest || CASA[1 - L.i], x = s.x + (d.x - s.x) * f, y = s.y + (d.y - s.y) * f; if (!tierra(x, y)) { s.x = x; s.y = y; break; }
  }
  st.t += dt;
  for (const L of st.L) {
    L.recarga = Math.max(0, L.recarga - dt); if (L.gastado && st.t - L.tEsc > R.ventana) L.gastado = 0;
    L.recF = Math.max(0, L.recF - dt); L.avion.rec = Math.max(0, L.avion.rec - dt);
    mueve(L, R.vel.grupo * (L.cv.hp < L.cv.max / 2 ? .8 : 1), dt, 44, R.timon);
    L.forma ??= L.rb; L.forma += Math.max(-.55 * dt, Math.min(.55 * dt, Math.atan2(Math.sin(L.rb - L.forma), Math.cos(L.rb - L.forma)))); // la escolta tarda más en recolocarse
    if (L.sum && L.mano.sum && !L.pide) mueve(L.sum, R.vel.sum, dt, 22, 1.5);
    else if (L.sum) { // si vas a reponer, sale a tu encuentro; y si no, espera
      if (L.pide && antiaereos(L) >= antiaereosMax(L)) L.pide = false;
      L.sum.dest = (L.repone || L.pide) && D(L, L.sum) > R.junto - 30 ? { x: L.x, y: L.y } : null; mueve(L.sum, R.vel.sum, dt, 22, 1.5);
    }
    L.cargando = false; // junto al de suministros se reponen los antiaéreos, uno a uno
    if (L.sum) for (const [p, bs] of [[L, defensas(L)], [L.ala, [L.ala]]]) {
      const b = p && D(p, L.sum) < R.junto && bs.filter((x) => x.aa < x.aaMax).sort((x, y) => x.aa - y.aa)[0]; if (!b) continue;
      if (p === L) L.cargando = true; p.carga = (p.carga || 0) + dt; if (p.carga >= R.repone) { p.carga = 0; b.aa++; L.hechos.repuestos++; if (p === L && antiaereos(L) === antiaereosMax(L)) di(st, L.i, "lleno", "", L.x, L.y); }
    }
    if (L.cebo) mueve(L.cebo, R.vel.cebo, dt, 24, 1.5);
    if (L.ala) mueve(L.ala, R.vel.ala, dt, 24, 1.5);
    aviones(st, L, dt);
    const v = L.avion.vuelo;
    if (v) {
      v.t -= dt; if (v.t <= 0) v.dest = L; const d = D(v, v.dest), a = hacia(v, v.dest);
      if (v.t <= 0 && d < 40) { L.avion.vuelo = null; L.avion.rec = R.recAvion; }
      v.rumbo ??= a; const e = Math.atan2(Math.sin(a - v.rumbo), Math.cos(a - v.rumbo));
      v.rumbo += d > 40 ? Math.max(-3 * dt, Math.min(3 * dt, e)) : 1.8 * dt; v.x += Math.cos(v.rumbo) * R.vel.avion * (d > 40 ? 1 : .6) * dt; v.y += Math.sin(v.rumbo) * R.vel.avion * (d > 40 ? 1 : .6) * dt;
    }
  }
  for (const [a, p] of partes(st.L[0])) for (const [b, q] of partes(st.L[1])) { // dos flotas no se atraviesan: se abren
    const min = a === "grupo" && b === "grupo" ? R.aparte : R.aparteUno, d = D(p, q), f = Math.min(min - d, 30 * dt) / 2; if (d >= min || !d) continue;
    for (const [u, w] of [[p, q], [q, p]]) { const n = punto(u, hacia(w, u), f); if (costa(n.x, n.y) > 20) { u.x = n.x; u.y = n.y; } }
  }
  for (const i of [0, 1]) mira(st, i, dt);
  for (const L of st.L) for (const s of L.subs) submarino(st, L.i, s, dt);
  vuelan(st);
  for (const L of st.L) if (L.auto && st.t >= (L.prox || 0)) { L.prox = st.t + .5 + az() * .6; comandante(st, L.i); }
  if (!st.fin && st.t > R.fin) st.fin = { por: "tiempo" };
  if (st.fin && st.fin.gana === undefined) { const [a, b] = st.L.map((L) => L.cv.hp / L.cv.max); st.fin.gana = Math.abs(a - b) < .133 ? -1 : a > b ? 0 : 1; }
}

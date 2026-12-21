// Reglas de la maqueta "Cebo y emboscada". Sin pantalla: la usan el HTML y las
// batallas de prueba en Node. No es el motor del juego. Los dos bandos tienen lo
// mismo y obedecen las mismas reglas; solo cambia el plan. Distancias en píxeles
// de un mapa de 930 × 860, tiempo en segundos.
import { MAP } from "../js/data/map-data.js";

export const R = {
  radar: 215, oye: 335, vista: 85, identifica: 205, alcance: 340,
  salva: 12, salvas: 2, recarga: 13, vuelo: 85, danio: 35, repone: 32,
  antiaereos: 3, sam: .4, samRadar: .8, ventana: 11, canon: .25, canonCebo: .25, dosLados: .2,
  torpedos: 3, torpedoPk: .6, torpedoDanio: 42, emboscada: 1.6, quieto: 6, tiroSub: 50,
  oyeSub: 78, oyeSubQuieto: 26, vel: { grupo: 15, cebo: 18, ala: 19, sub: 12, avion: 75, golpe: 62 }, crece: 11, fin: 120,
  finge: 8, fingeRadar: false, rastro: 25, secoSam: 0, golpes: 1, golpeMisiles: 5, guardia: 3, golpeLejos: 350,
};
// Un plan es solo esta lista de decisiones. "A tu gusto" usa exactamente las mismas.
export const PLANES = {
  silencio: { t: "Cazador silencioso", s: "Radar apagado. Escuchas, disparas y te mueves.", radar: false, flota: "junta", sub: "cazar", aire: "guardia", mov: "distancia" },
  muro: { t: "Muro", s: "Todos juntos, con el radar encendido y la defensa lista.", radar: true, flota: "junta", sub: "escoltar", aire: "guardia", mov: "avanza" },
  cebo: { t: "Cebo y emboscada", s: "Un destructor finge ser el portaviones. El submarino espera en un paso.", radar: false, flota: "cebo", sub: "emboscar", aire: "guardia", mov: "distancia" },
  aire: { t: "Golpe aéreo", s: "Tus F/A-18 atacan primero y desde lejos.", radar: false, flota: "junta", sub: "escoltar", aire: "ataque", mov: "distancia" },
  pinza: { t: "Pinza", s: "Partes la flota y disparas desde dos lados a la vez.", radar: false, flota: "pinza", sub: "escoltar", aire: "guardia", mov: "avanza" },
  manada: { t: "Manada", s: "Cambias un destructor por otro submarino. Cazan juntos.", radar: false, flota: "junta", sub: "cazar", aire: "guardia", mov: "distancia", manada: true },
  retirada: { t: "Retirada falsa", s: "Disparas, finges huir y los llevas hasta tu submarino.", radar: false, flota: "junta", sub: "emboscar", aire: "guardia", mov: "finge" },
  bloqueo: { t: "Bloqueo", s: "Hundes su barco de suministros y lo dejas sin recargas.", radar: false, flota: "junta", sub: "bloquear", aire: "guardia", mov: "distancia" },
};

// ---- El mapa ----
const E = 62, merc = (la) => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI;
export const aXY = (lo, la) => [512 + (lo + 85.6) * E, 404 - (merc(la) - merc(24.6)) * E];
export const PROVINCIAS = MAP.provinces.filter((p) => p.polygon.some((r) => r.some(([lo, la]) => lo > -108 && lo < -66 && la > 12 && la < 36)));
const G = 8, NX = 125, NY = 115, malla = new Uint8Array(NX * NY);
{
  const an = PROVINCIAS.flatMap((p) => p.polygon.map((r) => r.map(([lo, la]) => aXY(lo, la))));
  for (const r of an) for (let j = 0; j < NY; j++) {
    const y = j * G + 4, c = [];
    for (let i = 0, k = r.length - 1; i < r.length; k = i++) if (r[i][1] > y !== r[k][1] > y) c.push(r[i][0] + (y - r[i][1]) / (r[k][1] - r[i][1]) * (r[k][0] - r[i][0]));
    c.sort((a, b) => a - b);
    for (let q = 0; q + 1 < c.length; q += 2) for (let i = Math.max(0, Math.floor(c[q] / G)); i <= Math.min(NX - 1, Math.floor(c[q + 1] / G)); i++) malla[j * NX + i] = 1;
  }
}
export function tierra(x, y, m = 16) {
  for (const [a, b] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) { const i = Math.floor((x + a) / G), j = Math.floor((y + b) / G); if (i >= 0 && j >= 0 && i < NX && j < NY && malla[j * NX + i]) return true; }
  return false;
}
export const PASOS = [{ n: "Canal de Yucatán", x: 505, y: 590, sale: [560, 770] }, { n: "Estrecho de Florida", x: 748, y: 432, sale: [905, 440] }];
const CASA = [{ x: 170, y: 290, salidas: [{ x: 75, y: 430, sale: [12, 520] }, { x: 70, y: 190, sale: [12, 150] }] }, { x: 610, y: 440, salidas: PASOS }];
const TRAS = [{ x: -96, y: -36 }, { x: 98, y: 8 }]; // el de suministros navega detrás

const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), az = Math.random, sorteo = (v) => v[Math.floor(az() * v.length)];
const hacia = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), punto = (a, ang, d) => ({ x: a.x + Math.cos(ang) * d, y: a.y + Math.sin(ang) * d });
export const partes = (L) => [["grupo", L], ["cebo", L.cebo], ["ala", L.ala], ["sum", L.sum]].filter(([, p]) => p);
const barcosDe = (L, id) => (id === "grupo" ? L.esc : id === "ala" ? Math.ceil(L.ala.hp / 224) : 0);

export function nueva(planes, auto = [false, true]) {
  const st = { t: 0, salvas: [], sucesos: [], fin: null, L: [] };
  for (const i of [0, 1]) {
    const c = CASA[i], x = c.x + (az() - .5) * 60, y = c.y + (az() - .5) * 60;
    st.L.push({ i, auto: auto[i], x, y, x0: x, y0: y, dest: null, cv: { hp: 450, max: 450 }, salvas: R.salvas, recarga: 0,
      sum: { x: x + TRAS[i].x, y: y + TRAS[i].y, hp: 170, max: 170, dest: null }, golpes: R.golpes, golpe: null,
      avion: { queda: true, vuelo: null }, con: {}, duda: az() < .5, ruta: sorteo([0, 1]), huye: false, piensa: 0, prox: az(), sinContacto: 0,
      hechos: { alAgua: 0, alCebo: 0, torpedo: 0, dado: 0, parados: 0, aire: 0, guardia: 0 } });
    ponPlan(st, i, planes[i]);
  }
  return st;
}
const nuevoSub = (L, n) => ({ n, x: L.x - 72 + n * 30, y: L.y + 48 + n * 26, dest: null, vivo: true, orden: "escoltar", quieto: 0, cargas: 2, recarga: 0, oido: 0 });
export function ponPlan(st, i, plan) { // solo antes de empezar
  const L = st.L[i], P = typeof plan === "string" ? PLANES[plan] : plan;
  Object.assign(L, { plan: P, radar: !!P.radar, cebo: null, ala: null, esc: P.manada ? 2 : 3 });
  L.subs = [nuevoSub(L, 0)]; if (P.manada) L.subs.push(nuevoSub(L, 1));
  if (P.flota === "cebo") ponCebo(st, i);
  if (P.flota === "pinza") { const n = 1; L.esc -= n; L.ala = { x: L.x + (i ? -80 : 80), y: L.y + (i ? -80 : 90), hp: 224 * n, max: 224 * n, dest: null }; }
  ordenaSubs(L, P.sub);
}
export function ordenaSubs(L, orden, donde = null) {
  for (const s of L.subs) {
    s.orden = orden; s.dest = null;
    if (orden !== "emboscar") continue;
    const p = donde || (L.plan.mov === "finge" ? punto({ x: L.x0, y: L.y0 }, hacia({ x: L.x0, y: L.y0 }, CASA[1 - L.i]), 215) : CASA[1 - L.i].salidas[az() < .5 ? 0 : 1]);
    s.dest = { x: p.x + s.n * 46, y: p.y + s.n * 22 };
  }
}
export function ponCebo(st, i) {
  const L = st.L[i]; if (L.cebo || L.esc < 2) return;
  L.esc--; L.cebo = { x: L.x + (i ? -100 : 100), y: L.y + (i ? -75 : 85), hp: 224, max: 224, dest: null };
  if (st.t) Object.assign(L.cebo, { x: L.x + (i ? -50 : 50), y: L.y + 30 });
}
const di = (st, i, clase, txt, x, y, mas) => st.sucesos.push({ t: st.t, i, clase, txt, x, y, ...mas });

function mueve(u, v, dt) {
  if (!u.dest) return false;
  const d = D(u, u.dest);
  if (d < 4) { u.dest = null; return false; }
  const a = hacia(u, u.dest), p = Math.min(d, v * dt);
  for (const g of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) {
    const x = u.x + Math.cos(a + g) * p, y = u.y + Math.sin(a + g) * p;
    if (!tierra(x, y) || tierra(u.x, u.y)) { u.x = x; u.y = y; return true; }
  }
  u.dest = null; return false;
}

export function dispara(st, i, id) {
  const L = st.L[i], c = L.con[id], o = st.L[1 - i];
  if (!c || L.salvas <= 0 || L.recarga > 0 || D(L, c) > R.alcance || L.cv.hp <= 0) return false;
  L.salvas--; L.recarga = R.recarga;
  const ala = L.ala && D(L.ala, c) < R.alcance ? L.ala : null, T = 1.2 + Math.max(D(L, c), ala ? D(ala, c) : 0) / R.vuelo;
  const s = { i, id, x0: L.x, y0: L.y, ax: c.x, ay: c.y, t: st.t, n: R.salva, misiles: [], agua: 0, sam: 0, canon: 0, da: 0, a: null, hecha: false, dos: ala && Math.abs(Math.sin((hacia(c, L) - hacia(c, ala)) / 2)) > .42 };
  for (let k = 0; k < R.salva; k++) { const d = ala && k % 2 ? ala : L; s.misiles.push({ k, ala: d === ala, ox: d.x, oy: d.y, sale: st.t + k * .08, llega: st.t + T + k * .17, r: null }); }
  st.salvas.push(s);
  o.con.grupo = { id: "grupo", x: L.x, y: L.y, r: 22, t: st.t, vivo: false, tipo: "cv" }; // el fogonazo delata
  if (ala) o.con.ala = { id: "ala", x: ala.x, y: ala.y, r: 22, t: st.t, vivo: false, tipo: "ala" };
  di(st, i, "lanza", "", L.x, L.y, { dos: s.dos });
  return true;
}
export function mandaAvion(st, i, x, y) {
  const a = st.L[i].avion; if (!a.queda || st.L[i].cv.hp < 225) return false;
  a.queda = false; a.vuelo = { x: st.L[i].x, y: st.L[i].y, dest: { x, y }, t: 16 }; return true;
}
export function mandaGolpe(st, i, id) { // los F/A-18: llegan más lejos y no delatan al portaviones
  const L = st.L[i], c = L.con[id];
  if (!c || L.golpe || L.golpes <= 0 || L.cv.hp < 225 || D(L, c) > R.golpeLejos) return false;
  if (!st.L[1 - i].con.grupo) st.L[1 - i].con.grupo = { id: "grupo", x: L.x, y: L.y, r: R.rastro, t: st.t, vivo: false, tipo: "?" }; // siguen a los aviones hasta casa
  L.golpes--; L.golpe = { x: L.x, y: L.y, id, ax: c.x, ay: c.y, va: true, n: R.golpeMisiles, rumbo: hacia(L, c) }; di(st, i, "despegan", "", L.x, L.y); return true;
}
function aviones(st, L, dt) {
  const g = L.golpe, o = st.L[1 - L.i]; if (!g) return;
  const c = L.con[g.id]; if (g.va && c) { g.ax = c.x; g.ay = c.y; }
  const m = g.va ? { x: g.ax, y: g.ay } : L, a = hacia(g, m); g.rumbo = a;
  g.x += Math.cos(a) * R.vel.golpe * dt; g.y += Math.sin(a) * R.vel.golpe * dt;
  if (!g.va) { if (D(g, L) < 12) L.golpe = null; return; }
  if (D(g, m) > 125) return;
  if (!o.golpe && o.golpes > 0 && o.cv.hp >= 225 && D(o, g) < 260) { g.n -= R.guardia; o.hechos.guardia += R.guardia; di(st, o.i, "guardia", "", g.x, g.y); }
  const s = { i: L.i, id: g.id, aire: true, x0: g.x, y0: g.y, ax: g.ax, ay: g.ay, t: st.t, n: g.n, misiles: [], agua: 0, sam: 0, canon: 0, da: 0, a: null, hecha: false };
  for (let k = 0; k < g.n; k++) s.misiles.push({ k, ox: g.x, oy: g.y, sale: st.t + k * .07, llega: st.t + 2.2 + k * .13, r: null });
  st.salvas.push(s); g.va = false; di(st, L.i, "sueltan", "", g.x, g.y);
}

function herido(st, L, n, porQue) {
  const antes = L.cv.hp; L.cv.hp = Math.max(0, L.cv.hp - n); st.L[1 - L.i].hechos.dado += antes - L.cv.hp;
  if (antes >= 225 && L.cv.hp < 225 && L.cv.hp > 0) di(st, L.i, "cubierta", "", L.x, L.y);
  if (L.cv.hp <= 0 && !st.fin) { di(st, L.i, "hundido", porQue, L.x, L.y); st.fin = { gana: 1 - L.i, por: "hundido" }; }
}
function toca(st, o, id, n, porQue) { // daño a cualquier parte de la flota
  if (id === "grupo") return herido(st, o, n, porQue);
  const p = o[id]; if (!p) return;
  p.hp -= n; if (p.hp <= 0) { di(st, o.i, id + "Hundido", "", p.x, p.y); o[id] = null; }
}

const TIPO = { grupo: "cv", cebo: "cebo", ala: "ala", sum: "sum" };
function mira(st, i, dt) { // lo que el bando i sabe del otro
  const L = st.L[i], o = st.L[1 - i], ojos = [{ p: L, radar: L.radar }];
  if (L.cebo) ojos.push({ p: L.cebo, radar: true });
  if (L.ala) ojos.push({ p: L.ala, radar: L.radar });
  for (const s of L.subs) if (s.vivo) ojos.push({ p: s, sub: true });
  if (L.avion.vuelo) ojos.push({ p: L.avion.vuelo, avion: true });
  if (L.golpe) ojos.push({ p: L.golpe, avion: true });
  for (const id in TIPO) {
    const p = id === "grupo" ? o : o[id], c = L.con[id];
    if (!p) { delete L.con[id]; continue; }
    const emite = id === "cebo" || (o.radar && id === "grupo"); let ve = 0, sabe = false;
    for (const e of ojos) {
      const d = D(e.p, p);
      if ((e.radar && d < R.radar) || (e.avion && d < 115) || (!e.sub && d < R.vista) || (e.sub && d < 60)) ve = 2; else if (emite && d < R.oye && !ve) ve = 1;
      if ((e.avion && d < 115) || (!e.sub && d < R.vista) || (e.radar && d < R.identifica)) sabe = true;
    }
    if (ve) {
      const f = ve === 1 ? 16 : 0, n = L.con[id] = { id, x: p.x + Math.sin(st.t * .4 + i) * f, y: p.y + Math.cos(st.t * .33 + i) * f, r: ve === 1 ? 32 : 18, t: st.t, vivo: true, ve, tipo: c?.tipo || "?" };
      if (sabe) { if (n.tipo === "?" && id === "cebo") di(st, i, "descubre", "", p.x, p.y); n.tipo = TIPO[id]; }
      if (!c) di(st, i, "contacto", ve === 1 ? "oído" : "visto", n.x, n.y);
    } else if (c) { c.vivo = false; c.r += R.crece * dt; if (c.r > 150) delete L.con[id]; }
  }
  for (const s of o.subs) { // a los submarinos hay que oírlos
    s.oidoPor = false; if (!s.vivo) continue;
    const mov = s.quieto < .5, k = mov ? 1 : R.oyeSubQuieto / R.oyeSub;
    const oye = D(L, s) < R.oyeSub * k * (L.esc / 3) || (L.ala && D(L.ala, s) < R.oyeSub * k * .7) || L.subs.some((m) => m.vivo && m.orden === "escoltar" && D(m, s) < 125 * (mov ? 1 : .5));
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
  if (s.orden === "escoltar") { const p = { x: L.x - 72 + s.n * 30, y: L.y + 48 + s.n * 26 }; if (D(s, p) > 14) s.dest = p; }
  if (s.orden === "bloquear") { const c = L.con.sum; if (!o.sum) s.orden = "cazar"; else s.dest = c ? { x: c.x, y: c.y } : D(s, { x: CASA[1 - i].x + TRAS[1 - i].x, y: CASA[1 - i].y + TRAS[1 - i].y }) > 30 ? { x: CASA[1 - i].x + TRAS[1 - i].x, y: CASA[1 - i].y + TRAS[1 - i].y } : L.con.grupo ? { x: L.con.grupo.x + TRAS[1 - i].x, y: L.con.grupo.y + TRAS[1 - i].y } : s.dest; }
  if (s.orden === "cazar") { const c = mejor(L); s.dest = c ? { x: c.x + lado, y: c.y - lado * .6 } : s.dest || { x: CASA[1 - i].x + lado, y: CASA[1 - i].y - lado }; }
  if (mueve(s, s.orden === "escoltar" ? R.vel.grupo : R.vel.sub, dt)) s.quieto = 0; else s.quieto += dt;
  if (s.cargas <= 0 || s.recarga > 0) return;
  for (const [id, p] of partes(o)) {
    if (D(s, p) > R.tiroSub || L.con[id]?.tipo === "cebo" || (s.orden === "bloquear" && id !== "sum")) continue;
    const emb = s.quieto > R.quieto; let n = 0;
    for (let k = 0; k < R.torpedos; k++) if (az() < R.torpedoPk) n++;
    s.cargas--; s.recarga = 14; s.delatado = st.t + 9;
    const total = n * R.torpedoDanio * (emb ? R.emboscada : 1) * (id === "sum" ? 1.5 : 1);
    di(st, i, "torpedo", "", p.x, p.y, { n, emb, id, x0: s.x, y0: s.y });
    if (id === "grupo") L.hechos.torpedo += Math.round(total); if (id === "cebo") o.hechos.alCebo += n;
    toca(st, o, id, total, "torpedos"); return;
  }
}

function vuelan(st) {
  for (const s of st.salvas) {
    if (s.hecha) continue;
    const L = st.L[s.i], o = st.L[1 - s.i], c = L.con[s.id];
    if (c?.vivo) { s.ax = c.x; s.ay = c.y; } // si pierdes el contacto, van a donde estaba
    for (const m of s.misiles) {
      if (!m.r && st.t >= m.llega - 1.1) { // aquí se decide su suerte, y se ve en el último segundo
        const cand = partes(o).map(([id, p]) => ({ id, p, d: D({ x: s.ax, y: s.ay }, p) })).sort((a, b) => a.d - b.d)[0];
        const p = cand.d < 40 ? 1 : 1 - (cand.d - 40) / 60;
        if (az() >= p) { m.r = "agua"; m.x = s.ax + (az() - .5) * 60; m.y = s.ay + (az() - .5) * 50; continue; }
        const e = cand.p; m.id = s.a = cand.id; m.x = e.x; m.y = e.y;
        const n = barcosDe(o, cand.id) * R.antiaereos * (s.dos ? R.dosLados : 1) * (o.sum ? 1 : R.secoSam); // sin suministros, menos antiaéreos
        if (n) {
          if (st.t - (e.tEsc || 0) > R.ventana) e.gastado = 0;
          if ((e.gastado || 0) < n) { if (!e.gastado) e.tEsc = st.t; e.gastado = (e.gastado || 0) + 1; m.sam = true; if (az() < (o.radar ? R.samRadar : R.sam)) { m.r = "sam"; continue; } }
        }
        m.r = az() < (cand.id === "cebo" ? R.canonCebo : cand.id === "sum" ? .15 : R.canon) ? "canon" : "da";
      }
      if (m.r && !m.hecho && st.t >= m.llega - (m.r === "sam" ? .45 : m.r === "canon" ? .15 : 0)) {
        m.hecho = st.t; s[m.r]++;
        if (m.r === "agua") o.hechos.alAgua++;
        else {
          if (m.id === "cebo") o.hechos.alCebo++;
          if (m.r === "da") { if (s.aire && m.id === "grupo") L.hechos.aire += R.danio; toca(st, o, m.id, R.danio, "misiles"); } else if (m.id !== "cebo") o.hechos.parados++;
        }
      }
    }
    if (s.misiles.every((m) => m.hecho)) { s.hecha = st.t; di(st, s.i, "salva", "", s.ax, s.ay, { s }); }
  }
}

const VALE = { cv: 3, "?": 2, ala: 1, sum: 0 };
export const mejor = (L) => Object.values(L.con).filter((c) => c.tipo in VALE && c.tipo !== "sum").sort((a, b) => VALE[b.tipo] - VALE[a.tipo] || b.vivo - a.vivo || a.r - b.r)[0];
const volando = (st, i) => st.salvas.some((s) => s.i === i && !s.hecha);

// El que manda cuando sigues el plan: el mismo para los dos bandos
function comandante(st, i) {
  const L = st.L[i], P = L.plan.mov === "finge" && L.cedo && st.t > L.cedo + R.finge ? { ...L.plan, mov: "distancia" } : L.plan, casa = CASA[1 - i], c = mejor(L), viene = st.salvas.some((s) => s.i !== i && !s.hecha && D({ x: s.ax, y: s.ay }, L) < 90);
  L.sinContacto = c ? 0 : L.sinContacto + 1;
  const seco = L.salvas === 0 && !volando(st, i) && L.golpes === 0 && !L.golpe && !(L.sum && st.t < R.repone);
  if (!L.huye && (L.cv.hp < 225 || seco)) { L.huye = true; L.paso = 0; L.radar = false; di(st, i, "huye", "", L.x, L.y); }
  if (P !== L.plan && L.radar && !L.apago) { L.apago = true; L.radar = false; }
  if (L.huye) { const s = CASA[i].salidas[L.ruta]; if (!L.paso && D(L, s) < 25) L.paso = 1; L.dest = L.paso ? { x: s.sale[0], y: s.sale[1] } : { x: s.x, y: s.y }; }
  else if (viene && !(P.mov === "avanza" && L.radar)) { if (!L.quiebra || st.t - L.quiebra > 6) { L.quiebra = st.t; L.dest = punto(L, hacia(L, casa) + (L.ruta ? 1.6 : -1.6), 110); } }
  else if (P.mov === "finge" && (L.cedo ? st.t < L.cedo + R.finge : L.salvas < R.salvas || viene)) { // ya lo han visto: vuelve hacia casa con el radar encendido
    if (!L.cedo) { L.cedo = st.t; L.radar = R.fingeRadar; di(st, i, "finge", "", L.x, L.y); }
    L.dest = D(L, { x: L.x0, y: L.y0 }) > 12 ? { x: L.x0, y: L.y0 } : null;
  } else if (!L.dest || L.piensa++ % 4 === 0) {
    const m = c || casa, d = D(L, m), quiero = P.aire === "ataque" && L.golpes > 0 ? 420 : P.mov === "distancia" ? (P.flota === "cebo" ? 330 : 300) : 190;
    if (L.cebo && D(L, L.cebo) < 170 && !c) L.dest = null; // deja que el señuelo se adelante
    else if (P.sub === "bloquear" && L.subs[0].orden === "bloquear" && L.subs[0].vivo && st.t < 40 && !c) L.dest = null;
    else if (d > quiero) L.dest = punto(L, hacia(L, m) + (P.mov === "distancia" ? (L.ruta ? .45 : -.45) : 0), 60);
    else if (!c) L.dest = { x: L.x + (az() - .5) * 120, y: L.y + (az() - .5) * 120 };
  }
  if (L.cebo && !L.cebo.dest && D(L.cebo, casa) > 230) L.cebo.dest = punto(L.cebo, hacia(L, casa) + (L.ruta ? -.5 : .5), 70);
  if (L.ala) { const m = c || casa, lado = L.lado ||= hacia(L, m) < 1.5 && i === 0 ? 1 : -1; L.ala.dest = L.huye ? { x: L.x + 60, y: L.y } : punto(m, hacia(m, L) - lado * 1.25, c ? 210 : 300); }
  if (L.avion.queda && L.sinContacto > 9) mandaAvion(st, i, casa.x + (az() - .5) * 160, casa.y + (az() - .5) * 160);
  if (!c || (L.huye && L.cv.hp < 225)) return;
  if (c.tipo === "?" && L.duda && L.avion.queda) { mandaAvion(st, i, c.x, c.y); return; }
  if (c.tipo === "?" && L.avion.vuelo && L.duda) return;
  if (c.r < 70 && (P.aire === "ataque" || (L.salvas === 0 && !volando(st, i))) && L.golpes) mandaGolpe(st, i, c.id);
  if (c.r > 55) return;
  if (L.ala && L.salvas && D(L.ala, c) > R.alcance - 40 && !viene) return; // espera a que la otra mitad llegue
  dispara(st, i, c.id);
}

export function paso(st, dt) {
  if (st.fin) { st.t += dt; vuelan(st); return; }
  if (!st.t) for (const L of st.L) for (const s of L.subs) if ((s.orden === "emboscar" && s.dest) || s.orden === "bloquear") for (const f of s.orden === "emboscar" ? [.6, .5, .7, .4] : [.35, .25, .45]) { // salió antes que nadie
    const d = s.dest || CASA[1 - L.i], x = s.x + (d.x - s.x) * f, y = s.y + (d.y - s.y) * f; if (!tierra(x, y)) { s.x = x; s.y = y; break; }
  }
  const antes = st.t; st.t += dt;
  for (const L of st.L) {
    L.recarga = Math.max(0, L.recarga - dt); if (L.gastado && st.t - L.tEsc > R.ventana) L.gastado = 0;
    if (antes < R.repone && st.t >= R.repone && L.sum) { L.salvas++; di(st, L.i, "repone", "", L.x, L.y); }
    mueve(L, R.vel.grupo * (L.cv.hp < 225 ? .8 : 1), dt);
    if (L.sum) { const p = { x: L.x + TRAS[L.i].x, y: L.y + TRAS[L.i].y }; if (D(L.sum, p) > 10) L.sum.dest = p; mueve(L.sum, R.vel.grupo * 1.1, dt); }
    if (L.cebo) mueve(L.cebo, R.vel.cebo, dt);
    if (L.ala) mueve(L.ala, R.vel.ala, dt);
    aviones(st, L, dt);
    const v = L.avion.vuelo; if (v) { v.t -= dt; const d = D(v, v.dest), a = hacia(v, v.dest); if (d > 26) { v.x += Math.cos(a) * R.vel.avion * dt; v.y += Math.sin(a) * R.vel.avion * dt; v.rumbo = a; } else { v.rumbo = (v.rumbo || 0) + dt * 1.6; v.x += Math.cos(v.rumbo) * 40 * dt; v.y += Math.sin(v.rumbo) * 40 * dt; } if (v.t <= 0) L.avion.vuelo = null; }
  }
  for (const i of [0, 1]) mira(st, i, dt);
  for (const L of st.L) for (const s of L.subs) submarino(st, L.i, s, dt);
  vuelan(st);
  for (const L of st.L) if (L.auto && st.t >= (L.prox || 0)) { L.prox = st.t + .6 + az() * .8; comandante(st, L.i); }
  for (const L of st.L) if (!st.fin && (L.x < 22 || L.y < 22 || L.y > 755 || L.x > 890)) st.fin = { por: "escapa", quien: L.i };
  if (!st.fin && st.t > R.fin) st.fin = { por: "tiempo" };
  if (st.fin && st.fin.gana === undefined) { const [a, b] = st.L.map((L) => L.cv.hp); st.fin.gana = Math.abs(a - b) < 60 ? -1 : a > b ? 0 : 1; }
}

// Reglas de la maqueta "Cebo y emboscada". Sin pantalla: la usan el HTML y las
// batallas de prueba en Node. No es el motor del juego. Los dos bandos tienen lo
// mismo y obedecen las mismas reglas; solo cambia el plan. Distancias en píxeles
// de un mapa de 930 × 860, tiempo en segundos.
import { MAP } from "../js/data/map-data.js";

export const R = {
  radar: 215, oye: 350, vista: 85, identifica: 205, alcance: 340,
  salva: 12, salvas: 2, recarga: 13, vuelo: 85, danio: 35,
  antiaereos: 3, sam: .4, samRadar: .72, ventana: 11, canon: .25, canonCebo: .4,
  torpedos: 3, torpedoPk: .6, torpedoDanio: 42, emboscada: 1.6, quieto: 6, tiroSub: 50,
  oyeSub: 78, oyeSubQuieto: 26, vel: { grupo: 15, cebo: 18, sub: 12, avion: 75 }, crece: 11, fin: 120,
};
export const PLANES = {
  silencio: { t: "Cazador silencioso", s: "Radar apagado: los oyes sin que te oigan. El submarino sale a cazar.", radar: false, cebo: false, sub: "cazar" },
  muro: { t: "Muro", s: "Todos juntos y radar encendido. Ves venir todo, pero te oyen.", radar: true, cebo: false, sub: "escoltar" },
  cebo: { t: "Cebo y emboscada", s: "Un destructor finge ser el portaviones. El submarino espera en un paso.", radar: false, cebo: true, sub: "emboscar" },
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

const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), az = Math.random, sorteo = (v) => v[Math.floor(az() * v.length)];

export function nueva(planes, auto = [false, true]) {
  const st = { t: 0, salvas: [], sucesos: [], fin: null, L: [] };
  for (const i of [0, 1]) {
    const c = CASA[i], x = c.x + (az() - .5) * 60, y = c.y + (az() - .5) * 60;
    st.L.push({ i, auto: auto[i], x, y, dest: null, cv: { hp: 450, max: 450 }, esc: 3, salvas: R.salvas, recarga: 0, gastado: 0, tEsc: 0, cebo: null,
      sub: { x: x - 72, y: y + 48, dest: null, vivo: true, orden: "escoltar", quieto: 0, cargas: 2, recarga: 0, oido: 0 },
      avion: { queda: true, vuelo: null }, con: {}, duda: az() < .5, ruta: sorteo([0, 1]), huye: false, piensa: 0, prox: az(), sinContacto: 0,
      hechos: { alAgua: 0, alCebo: 0, torpedo: 0, dado: 0, parados: 0 } });
    ponPlan(st, i, planes[i]);
  }
  return st;
}
export function ponPlan(st, i, plan) {
  const L = st.L[i], P = PLANES[plan];
  L.plan = plan; L.radar = P.radar; ponCebo(st, i, P.cebo); L.sub.orden = P.sub; L.sub.dest = null;
  if (P.sub === "emboscar") { // el enemigo elegirá uno de sus dos caminos de vuelta
    L.sub.dest = { ...CASA[1 - i].salidas[az() < .5 ? 0 : 1] };
  }
}
export function ponCebo(st, i, si) {
  const L = st.L[i];
  if (si && !L.cebo && L.esc > 1) { L.esc--; L.cebo = { x: L.x + (i ? -100 : 100), y: L.y + (i ? -75 : 85), hp: 224, max: 224, dest: null }; }
  else if (!si && L.cebo && st.t === 0) { L.esc++; L.cebo = null; }
}
const di = (st, i, clase, txt, x, y) => st.sucesos.push({ t: st.t, i, clase, txt, x, y });

function mueve(u, v, dt) {
  if (!u.dest) return false;
  const d = D(u, u.dest);
  if (d < 4) { u.dest = null; return false; }
  const a = Math.atan2(u.dest.y - u.y, u.dest.x - u.x), p = Math.min(d, v * dt);
  for (const g of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) {
    const x = u.x + Math.cos(a + g) * p, y = u.y + Math.sin(a + g) * p;
    if (!tierra(x, y) || tierra(u.x, u.y)) { u.x = x; u.y = y; u.rumbo = a + g; return true; }
  }
  u.dest = null; return false;
}

export function dispara(st, i, id) {
  const L = st.L[i], c = L.con[id];
  if (!c || L.salvas <= 0 || L.recarga > 0 || D(L, c) > R.alcance || L.cv.hp <= 0) return false;
  L.salvas--; L.recarga = R.recarga;
  const T = 1.2 + D(L, c) / R.vuelo, s = { i, id, x0: L.x, y0: L.y, ax: c.x, ay: c.y, t: st.t, misiles: [], agua: 0, sam: 0, canon: 0, da: 0, a: null, hecha: false };
  for (let k = 0; k < R.salva; k++) s.misiles.push({ k, sale: st.t + k * .08, llega: st.t + T + k * .17, r: null });
  st.salvas.push(s);
  const o = st.L[1 - i]; // el fogonazo delata al que dispara, y solo dispara el grupo de verdad
  o.con.grupo = { id: "grupo", x: L.x, y: L.y, r: 22, t: st.t, vivo: false, tipo: "cv" };
  di(st, i, "lanza", "", L.x, L.y);
  return true;
}
export function mandaAvion(st, i, x, y) {
  const a = st.L[i].avion; if (!a.queda || st.L[i].cv.hp < 225) return false;
  a.queda = false; a.vuelo = { x: st.L[i].x, y: st.L[i].y, dest: { x, y }, t: 16 }; return true;
}

function herido(st, L, n, porQue) {
  const antes = L.cv.hp; L.cv.hp = Math.max(0, L.cv.hp - n); st.L[1 - L.i].hechos.dado += antes - L.cv.hp;
  if (antes >= 225 && L.cv.hp < 225 && L.cv.hp > 0) di(st, L.i, "cubierta", "", L.x, L.y);
  if (L.cv.hp <= 0) { di(st, L.i, "hundido", porQue, L.x, L.y); st.fin = { gana: 1 - L.i, por: "hundido" }; }
}

function mira(st, i, dt) { // lo que el bando i sabe del otro
  const L = st.L[i], o = st.L[1 - i], ojos = [];
  ojos.push({ p: L, radar: L.radar });
  if (L.cebo) ojos.push({ p: L.cebo, radar: true });
  if (L.sub.vivo) ojos.push({ p: L.sub, sub: true });
  if (L.avion.vuelo) ojos.push({ p: L.avion.vuelo, avion: true });
  for (const id of ["grupo", "cebo"]) {
    const p = id === "grupo" ? o : o.cebo, c = L.con[id];
    if (!p || p.hp <= 0) { delete L.con[id]; continue; }
    const emite = id === "cebo" || o.radar; let ve = 0, sabe = false;
    for (const e of ojos) {
      const d = D(e.p, p);
      if ((e.radar && d < R.radar) || (e.avion && d < 115) || (!e.sub && d < R.vista) || (e.sub && d < 60)) ve = 2; else if (emite && d < R.oye && !ve) ve = 1;
      if ((e.avion && d < 115) || (!e.sub && d < R.vista) || (e.radar && d < R.identifica)) sabe = true;
    }
    if (ve) {
      const f = ve === 1 ? 16 : 0, n = L.con[id] = { id, x: p.x + Math.sin(st.t * .4 + i) * f, y: p.y + Math.cos(st.t * .33 + i) * f, r: ve === 1 ? 32 : 18, t: st.t, vivo: true, ve, tipo: c?.tipo || "?" };
      if (sabe) { if (n.tipo === "?" && id === "cebo") di(st, i, "descubre", "", p.x, p.y); n.tipo = id === "grupo" ? "cv" : "cebo"; }
      if (!c) di(st, i, "contacto", ve === 1 ? "oído" : "visto", n.x, n.y);
    } else if (c) { c.vivo = false; c.r += R.crece * dt; if (c.r > 150) delete L.con[id]; }
  }
  // Submarinos: hay que oírlos
  const s = o.sub; s.oidoPor = false;
  if (s.vivo) {
    const mov = s.quieto < .5, k = mov ? 1 : R.oyeSubQuieto / R.oyeSub;
    const oye = D(L, s) < R.oyeSub * k * (L.esc / 3) || (L.sub.vivo && L.sub.orden === "escoltar" && D(L.sub, s) < 125 * (mov ? 1 : .5));
    if (oye || s.delatado > st.t) {
      s.oidoPor = true; s.oido += dt;
      if (s.oido > 2.5) { s.oido = .5; if (D(L, s) < 130 && az() < .3) { s.vivo = false; di(st, 1 - i, "subHundido", "", s.x, s.y); } }
    } else s.oido = Math.max(0, s.oido - dt);
  }
}

function submarino(st, i, dt) {
  const L = st.L[i], s = L.sub, o = st.L[1 - i]; if (!s.vivo) return;
  s.recarga -= dt;
  if (s.orden === "escoltar") { if (D(s, { x: L.x - 72, y: L.y + 48 }) > 14) s.dest = { x: L.x - 72, y: L.y + 48 }; }
  if (s.orden === "cazar") { const c = mejor(L); s.dest = c ? { x: c.x, y: c.y } : s.dest || { x: CASA[1 - i].x, y: CASA[1 - i].y }; }
  if (mueve(s, s.orden === "escoltar" ? R.vel.grupo : R.vel.sub, dt)) s.quieto = 0; else s.quieto += dt;
  if (s.cargas <= 0 || s.recarga > 0) return;
  for (const id of ["grupo", "cebo"]) {
    const p = id === "grupo" ? o : o.cebo; if (!p || D(s, p) > R.tiroSub || L.con[id]?.tipo === "cebo") continue;
    const emb = s.quieto > R.quieto; let n = 0;
    for (let k = 0; k < R.torpedos; k++) if (az() < R.torpedoPk) n++;
    s.cargas--; s.recarga = 14; s.delatado = st.t + 9;
    const total = n * R.torpedoDanio * (emb ? R.emboscada : 1);
    st.sucesos.push({ t: st.t, i, clase: "torpedo", n, emb, id, x: p.x, y: p.y, x0: s.x, y0: s.y });
    if (id === "grupo") { L.hechos.torpedo += total; herido(st, o, total, "torpedos"); }
    else { o.cebo.hp -= total; o.hechos.alCebo += n; if (o.cebo.hp <= 0) { di(st, 1 - i, "ceboHundido", "", p.x, p.y); o.cebo = null; } }
    return;
  }
}

function vuelan(st) {
  for (const s of st.salvas) {
    if (s.hecha) continue;
    const L = st.L[s.i], o = st.L[1 - s.i], c = L.con[s.id];
    if (c?.vivo) { s.ax = c.x; s.ay = c.y; } // si pierdes el contacto, van a donde estaba
    for (const m of s.misiles) {
      if (!m.r && st.t >= m.llega - 1.1) { // aquí se decide su suerte, y se ve en el último segundo
        const cand = [["grupo", o], ["cebo", o.cebo]].filter(([, p]) => p).map(([id, p]) => ({ id, p, d: D({ x: s.ax, y: s.ay }, p) })).sort((a, b) => a.d - b.d)[0];
        const p = cand && cand.d < 40 ? 1 : cand ? 1 - (cand.d - 40) / 60 : 0;
        if (az() >= p) { m.r = "agua"; m.x = s.ax + (az() - .5) * 60; m.y = s.ay + (az() - .5) * 50; continue; }
        m.id = s.a = cand.id; m.x = cand.p.x; m.y = cand.p.y;
        if (cand.id === "grupo") {
          if (st.t - o.tEsc > R.ventana) { o.gastado = 0; }
          if (o.gastado < o.esc * R.antiaereos) { if (!o.gastado) o.tEsc = st.t; o.gastado++; m.sam = true; if (az() < (o.radar ? R.samRadar : R.sam)) { m.r = "sam"; continue; } }
          m.r = az() < R.canon ? "canon" : "da";
        } else m.r = az() < R.canonCebo ? "canon" : "da";
      }
      if (m.r && !m.hecho && st.t >= m.llega - (m.r === "sam" ? .45 : m.r === "canon" ? .15 : 0)) {
        m.hecho = st.t; s[m.r]++;
        if (m.r === "agua") o.hechos.alAgua++;
        else if (m.id === "cebo") {
          o.hechos.alCebo++;
          if (m.r === "da" && o.cebo) { o.cebo.hp -= R.danio; if (o.cebo.hp <= 0) { di(st, o.i, "ceboHundido", "", m.x, m.y); o.cebo = null; } }
        } else if (m.r === "da") herido(st, o, R.danio, "misiles"); else o.hechos.parados++;
      }
    }
    if (s.misiles.every((m) => m.hecho)) { s.hecha = st.t; di(st, s.i, "salva", "", s.ax, s.ay); st.sucesos.at(-1).s = s; }
  }
}

export const mejor = (L) => Object.values(L.con).filter((c) => c.tipo !== "cebo").sort((a, b) => (b.tipo === "cv") - (a.tipo === "cv") || b.vivo - a.vivo || a.r - b.r)[0];

// El que manda cuando sigues el plan: el mismo para los dos bandos
function comandante(st, i) {
  const L = st.L[i], o = CASA[1 - i], c = mejor(L), viene = st.salvas.some((s) => s.i !== i && !s.hecha && D({ x: s.ax, y: s.ay }, L) < 90);
  L.sinContacto = c ? 0 : L.sinContacto + 1;
  if (!L.huye && (L.cv.hp < 225 || (L.salvas === 0 && !st.salvas.some((s) => s.i === i && !s.hecha)))) { L.huye = true; L.paso = 0; L.radar = false; di(st, i, "huye", "", L.x, L.y); }
  if (L.huye) { const s = CASA[i].salidas[L.ruta]; if (!L.paso && D(L, s) < 25) L.paso = 1; L.dest = L.paso ? { x: s.sale[0], y: s.sale[1] } : { x: s.x, y: s.y }; }
  else if (viene && L.plan !== "muro") { const a = Math.atan2(o.y - L.y, o.x - L.x) + (L.ruta ? 1.6 : -1.6); if (!L.quiebra || st.t - L.quiebra > 6) { L.quiebra = st.t; L.dest = { x: L.x + Math.cos(a) * 110, y: L.y + Math.sin(a) * 110 }; } }
  else if (!L.dest || L.piensa++ % 4 === 0) {
    const m = c || o, d = D(L, m), quiero = L.plan === "muro" ? 190 : L.plan === "cebo" ? 330 : 300;
    if (L.cebo && D(L, L.cebo) < 170 && !c) L.dest = null; // deja que el señuelo se adelante
    else if (d > quiero) { const a = Math.atan2(m.y - L.y, m.x - L.x) + (L.plan === "muro" ? 0 : L.ruta ? .45 : -.45); L.dest = { x: L.x + Math.cos(a) * 60, y: L.y + Math.sin(a) * 60 }; }
    else if (!c) L.dest = { x: L.x + (az() - .5) * 120, y: L.y + (az() - .5) * 120 };
  }
  if (L.cebo && !L.cebo.dest) { const a = Math.atan2(o.y - L.y, o.x - L.x) + (L.ruta ? -.5 : .5), d = D(L.cebo, o); if (d > 230) L.cebo.dest = { x: L.cebo.x + Math.cos(a) * 70, y: L.cebo.y + Math.sin(a) * 70 }; }
  if (L.avion.queda && L.sinContacto > 9) mandaAvion(st, i, o.x + (az() - .5) * 160, o.y + (az() - .5) * 160);
  if (!c || L.huye) return;
  if (c.tipo === "?" && L.duda && L.avion.queda) { mandaAvion(st, i, c.x, c.y); return; }
  if (c.tipo === "?" && L.avion.vuelo && L.duda) return;
  if (c.r < 55) dispara(st, i, c.id);
}

export function paso(st, dt) {
  if (st.fin) { st.t += dt; vuelan(st); return; }
  if (!st.t) for (const { sub: s } of st.L) if (s.orden === "emboscar" && s.dest) for (const f of [.6, .5, .7, .4]) { // salió antes que nadie: ya va por medio camino
    const x = s.x + (s.dest.x - s.x) * f, y = s.y + (s.dest.y - s.y) * f; if (!tierra(x, y)) { s.x = x; s.y = y; break; }
  }
  st.t += dt;
  for (const L of st.L) {
    L.recarga = Math.max(0, L.recarga - dt); if (L.gastado && st.t - L.tEsc > R.ventana) L.gastado = 0;
    mueve(L, R.vel.grupo * (L.cv.hp < 225 ? .8 : 1), dt);
    if (L.cebo) mueve(L.cebo, R.vel.cebo, dt);
    const v = L.avion.vuelo; if (v) { v.t -= dt; const d = D(v, v.dest), a = Math.atan2(v.dest.y - v.y, v.dest.x - v.x); if (d > 26) { v.x += Math.cos(a) * R.vel.avion * dt; v.y += Math.sin(a) * R.vel.avion * dt; v.rumbo = a; } else { v.rumbo = (v.rumbo || 0) + dt * 1.6; v.x += Math.cos(v.rumbo) * 40 * dt; v.y += Math.sin(v.rumbo) * 40 * dt; } if (v.t <= 0) L.avion.vuelo = null; }
  }
  for (const i of [0, 1]) { mira(st, i, dt); }
  for (const i of [0, 1]) submarino(st, i, dt);
  vuelan(st);
  for (const L of st.L) if (L.auto && st.t >= (L.prox || 0)) { L.prox = st.t + .6 + az() * .8; comandante(st, L.i); }
  for (const L of st.L) if (!st.fin && L.huye !== false && (L.x < 22 || L.y < 22 || L.y > 755 || L.x > 890)) st.fin = { por: "escapa", quien: L.i };
  if (!st.fin && st.t > R.fin) st.fin = { por: "tiempo" };
  if (st.fin && st.fin.gana === undefined) { const [a, b] = st.L.map((L) => L.cv.hp); st.fin.gana = Math.abs(a - b) < 60 ? -1 : a > b ? 0 : 1; }
}

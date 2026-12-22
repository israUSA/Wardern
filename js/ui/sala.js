// Sala de batalla naval (docs/NAVAL.md §Sala de batalla): la pantalla donde diriges tu flota.
// Reglas en js/engine/sala-naval.js. `abreSala` la pone encima del mapa y avisa al terminar.
import { play, unlockAudio, toggleMute, isMuted, ajusta, oleaje } from "./sonidos-navales.js";
import { COUNTRIES } from "../data/countries-data.js";
import { SPRITES } from "../data/sprites.js";
import { proyectilDe, antiaereoDe } from "../data/disparos-data.js";
import { nueva, paso, ponMapa, cabe, DE_SERIE, ponCebo, ordenaSubs, ordenaMover, ordenaAtacar, alPlan, dispara, guarda as aguanta, mandaAvion, mandaGolpe, mejor, tierra, costa, aXY, PROVINCIAS, PASOS, PLANES, SITIOS, puesto, vivas, antiaereos, antiaereosMax, defensas, rota, R } from "../engine/sala-naval.js";

const RAIZ = new URL("../../", import.meta.url).href; // sirve igual desde el juego y desde tools/
let raiz = null, O = null, abierta = false, oye = null; // O: la partida que se juega (ver abreSala)
export const salaAbierta = () => abierta;
const $ = (id) => raiz.querySelector("#" + id), S = (id) => RAIZ + (SPRITES.variantes[id] || `assets/sprites/v-${id}.svg`), imgs = {};
let T = 0; // el reloj de la batalla; `reloj` sigue andando en pausa
// ---- Dibujo: lo mismo que maqueta-combate.html ----
// Cada SVG se pasa una vez a mapa de bits: redibujarlo en cada fotograma iba a tirones
// (y a imagen, no a lienzo: si la tarjeta gráfica se reinicia, los lienzos se quedan en blanco)
const aImagen = (c) => Object.assign(new Image(), { src: c.toDataURL() });
function carga(clave, src, alto) {
  if (imgs[clave]) return imgs[clave];
  const im = imgs[clave] = Object.assign(new Image(), { src });
  im.onload = () => {
    const c = document.createElement("canvas"); c.height = alto; c.width = Math.round(alto * (im.naturalWidth / im.naturalHeight || 1));
    c.getContext("2d").drawImage(im, 0, 0, c.width, alto);
    const lista = aImagen(c); lista.onload = () => { imgs[clave] = lista; };
  };
  return im;
}
const misil = (id) => carga("m-" + id, RAIZ + SPRITES.proyectiles[id], 72);

const img = (id) => carga(id, S(id), 256);

const azar = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function borla(c) { // mancha suave de humo o de fuego
  const k = document.createElement("canvas"); k.width = k.height = 64;
  const g = k.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${c},.9)`); r.addColorStop(.45, `rgba(${c},.45)`); r.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return aImagen(k);
}
const HUMO = borla("236,240,244"), NEGRO = borla("38,36,36"), FUEGO = borla("255,150,40"), LUZ = borla("255,240,190"), ESPUMA = borla("225,240,250");
const pon = (g, b, x, y, r, a) => { if (a <= 0 || r <= 0 || !b.complete) return; g.globalAlpha = Math.min(1, a); g.drawImage(b, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };

const curva = (a, c, b, p) => { const q = 1 - p; return [q * q * a[0] + 2 * q * p * c[0] + p * p * b[0], q * q * a[1] + 2 * q * p * c[1] + p * p * b[1]]; };

// Cinta continua que se ensancha y se apaga: `f(t)` dice dónde estaba el proyectil
function cinta(g, f, t0, t1, vida, ancho, alfa, n = 30) {
  const desde = Math.max(t0, T - vida), hasta = Math.min(t1, T);
  if (hasta <= desde) return;
  const P = [];
  for (let i = 0; i <= n; i++) {
    const t = desde + (hasta - desde) * i / n, [x, y] = f(t), [x0, y0] = f(Math.max(t, t0 + .04) - .03), e = Math.min(1, (T - t) / vida), l = Math.hypot(x - x0, y - y0) || 1;
    P.push({ x, y: y - e * ancho * .5, nx: -(y - y0) / l, ny: (x - x0) / l, e });
  }
  for (const [k, a, col] of [[1, .3, "226,234,242"], [.42, .85, "255,255,255"]]) for (let i = 0; i < n; i++) { // humo ancho, y nervio claro
    const p = P[i], q = P[i + 1], w1 = ancho * k * (.22 + p.e * .78) / 2, w2 = ancho * k * (.22 + q.e * .78) / 2;
    g.fillStyle = `rgba(${col},${alfa * a * Math.min(1, i / 5) * (1 - p.e) ** 1.4})`;
    g.beginPath(); g.moveTo(p.x + p.nx * w1, p.y + p.ny * w1); g.lineTo(q.x + q.nx * w2, q.y + q.ny * w2); g.lineTo(q.x - q.nx * w2, q.y - q.ny * w2); g.lineTo(p.x - p.nx * w1, p.y - p.ny * w1); g.fill();
  }
  if (T <= t1) for (let i = n - 1; i >= 0 && P[i].e < .13; i--) { // recién quemado, todavía al rojo
    const c = 1 - P[i].e / .13; g.strokeStyle = `rgba(255,${150 + 90 * c | 0},${60 + 120 * c | 0},${c * alfa})`; g.lineWidth = ancho * .26 * c + .6; g.lineCap = "round";
    g.beginPath(); g.moveTo(P[i].x, P[i].y); g.lineTo(P[i + 1].x, P[i + 1].y); g.stroke();
  }
}


function proyectil(g, id, f, t, alto) {
  const [x, y] = f(t), [x0, y0] = f(t - .03), ang = Math.atan2(y - y0, x - x0), im = id && misil(id);
  const cx = x - Math.cos(ang) * alto * .5, cy = y - Math.sin(ang) * alto * .5;
  const v = .8 + azar(Math.floor(t * 40)) * .4; // llama corta, detrás de la tobera
  for (let k = 0; k < 3; k++) pon(g, FUEGO, cx - Math.cos(ang) * alto * .16 * k * v, cy - Math.sin(ang) * alto * .16 * k * v, alto * (.2 - k * .045), .95);
  pon(g, LUZ, cx, cy, alto * .12, 1);
  if (!im || !im.complete || !im.naturalWidth) return; // sin id: es un barco que se defiende a cañonazos
  const ar = im.naturalWidth / im.naturalHeight, w = ar > 1 ? alto : alto * ar, h = ar > 1 ? alto / ar : alto; // el Tomahawk está dibujado tumbado
  g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2 + (SPRITES.rotProyectil[id] || 0) * Math.PI / 180); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
}


let reloj = 0;
const tope = (v, m) => Math.max(-m, Math.min(m, v)), vira = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// Láminas con cada barco visto desde 48 rumbos (tools/barcos-360.py). El mar se ve a 45°:
// por eso un rumbo de la pantalla no es el mismo ángulo sobre el agua.
const LADO = 176, laminas = {};
// La rama europea tiene los 19 modelos. En las otras dos, fragatas y corbetas aún usan el del destructor de su bando y nivel, más pequeño
const DE_LAMINA = (id) => { const [doc, nivel, clase] = id.split("-"); return doc === "eur" ? id : clase === "submarino" || clase === "suministro" ? `${doc}-2-${clase}` : `${doc}-${nivel}-${clase === "portaviones" ? clase : "destructor"}`; };
const lamina = (id) => laminas[id = DE_LAMINA(id)] ||= Object.assign(new Image(), { src: `${RAIZ}assets/giro/${id}.png` });
const enAgua = (rb) => Math.atan2(Math.sin(rb) / .707, Math.cos(rb));
// Cada barco recuerda por dónde ha pasado: de ahí salen el viraje y la estela.
function navega(n, x, y, k, rb) {
  const dt = reloj - (n.rt ?? -9), salto = dt > .5 || Math.hypot(x - n.ux, y - n.uy) > 60 * k + 12; n.rt = reloj;
  if (salto) { n.vx = n.vy = 0; n.hue = []; }
  else if (dt > 0) { const a = Math.min(1, dt * 4); n.vx += ((x - n.ux) / dt - n.vx) * a; n.vy += ((y - n.uy) / dt - n.vy) * a; }
  n.ux = x; n.uy = y; n.sp = Math.hypot(n.vx, n.vy);
  const suyo = rb !== undefined; if (!suyo) rb = n.sp > 9 * k ? Math.atan2(n.vy, n.vx) : (!salto && n.rb) || (n.i ? Math.PI + .35 : -.35); n.rb = rb;
  const h = enAgua(rb); n.h = salto || n.h === undefined ? h : n.h + (suyo ? vira(n.h, h) * Math.min(1, dt * 9) : tope(vira(n.h, h) * Math.min(1, dt * 3), dt * 1.5));
  const u = n.hue.at(-1); if (!u || Math.hypot(u[0] - x, u[1] - y) > 9 * k) n.hue.push([x, y, reloj]);
  while (n.hue.length && reloj - n.hue[0][2] > 5) n.hue.shift();
}
function barcoEn(g, n, px, py, k = 1, rb) {
  navega(n, px, py, k, rb);
  const z = (n.z || (n.cv ? 205 : 150)) * k, P = [...n.hue, [px, py, reloj]]; g.lineCap = "round";
  for (const l of [-1, 0, 1]) for (let j = 1; j < P.length; j++) { // dos bigotes que se abren y el agua batida en medio
    const a = P[j - 1], b = P[j], e = (reloj - b[2]) / 5; if (e >= 1) continue;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * l, ny = (b[0] - a[0]) / d * l, w = z * (.05 + e * .3), w0 = z * (.05 + Math.min(1, (reloj - a[2]) / 5) * .3);
    g.strokeStyle = `rgba(226,242,252,${(l ? .34 : .17) * (1 - e) ** 1.6})`; g.lineWidth = l ? Math.max(.7, z * .018) : z * (.1 + e * .22);
    g.beginPath(); g.moveTo(a[0] + nx * w0, a[1] + ny * w0 * .75); g.lineTo(b[0] + nx * w, b[1] + ny * w * .75); g.stroke();
  }
  g.save(); g.translate(px, py + Math.sin(reloj * 1.7 + (n.y || n.k || 0) * 9) * 1.6 * k); g.scale(k, k); casco(g, n); g.restore();
}
function casco(g, n) {
  const z = n.z || (n.cv ? 205 : 150), s = n.hundeT === undefined ? 0 : Math.min(1, (reloj - n.hundeT) / 4.5), im = lamina(n.t), h = n.h;
  if (n.hp <= 0 && n.hundeT === undefined) return;
  // de metros de barco (a lo largo, a lo ancho, en alto) a la pantalla
  const ch = Math.cos(h), sh = Math.sin(h), mundo = (a, b, c = 0) => [a * ch - b * sh, .707 * (a * sh + b * ch) - c], brio = Math.min(1, n.sp / 20), op = (n.alfa ?? 1) * (1 - s * s);
  if (!s && brio > .1) for (let k = 0; k < 12; k++) { // espuma: hierve en la popa y se abre desde la proa
    const q = (k + (reloj * 1.6) % 1) / 12, [x, y] = mundo(-z * (.46 + q * .3 * brio), (azar(k) - .5) * z * (.08 + q * .1)); pon(g, ESPUMA, x, y, z * (.035 + q * .05), .5 * brio * (1 - q));
    for (const l of [-1, 1]) { const [u, v] = mundo(z * (.47 - q * .5), l * z * (.02 + q * .13)); pon(g, ESPUMA, u, v, z * (.02 + q * .03), .42 * brio * (1 - q)); }
  }
  if (im.complete && im.naturalWidth) {
    const i = ((Math.round(h / (Math.PI / 24)) % 48) + 48) % 48, resto = vira(i * Math.PI / 24, h), t = z * 1.2;
    g.save(); g.translate(0, s * z * .1); g.rotate(resto * .8 + s * .25); g.globalAlpha = op;
    g.drawImage(im, i % 8 * LADO, Math.floor(i / 8) * LADO, LADO, LADO, -t / 2, -t / 2, t, t); g.restore(); g.globalAlpha = 1;
  }
  if (s) for (let k = 0; k < 9; k++) { const [x, y] = mundo((azar(k + 9) - .5) * z * .8, (azar(k + 30) - .5) * z * .15); pon(g, ESPUMA, x, y, 10 + 16 * Math.sin(Math.min(1, s * 1.3) * Math.PI), .5 * Math.sin(s * Math.PI)); }
  for (const [i, p] of (n.fuegos || []).slice(0, 4).entries()) {
    const [hx, hy] = mundo(p[0], p[1] * .4, 9);
    for (let k = 0; k < 9; k++) { const q = (k / 9 + reloj * .32) % 1; pon(g, NEGRO, hx + q * q * 46 + (azar(k + i * 5) - .5) * 10, hy - 6 - q * 88, 7 + q * 24, .6 * (1 - q) * (1 - s)); }
    for (let k = 0; k < 3; k++) { const v = azar(Math.floor(reloj * 14) + k * 7 + i * 31); pon(g, FUEGO, hx + (k - 1) * 6, hy - 4 - v * 7, 9 + v * 6, .85 * (1 - s)); }
    pon(g, LUZ, hx, hy - 2, 6, .9 * (1 - s));
  }
}

const bajo = (L) => Math.max(L.y + 44, ...vivas(L).map((e) => (humos[L.i].esc[e.k].py ?? puesto(L, e.k).y) + 36));
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
// ---- La partida ----
const FLOTAS = { occidental: ["occ-2-portaviones", "occ-2-destructor", "occ-2-submarino", "occ-2-awacs", "harpoon", "occ-2-caza"], oriental: ["ori-2-portaviones", "ori-2-destructor", "ori-2-submarino", "ori-2-awacs", "kalibrAb", "ori-2-caza"], europea: ["eur-2-portaviones", "eur-2-destructor", "eur-2-submarino", "eur-2-awacs", "exocet", "eur-2-caza"] };
const bando = (i) => ({ occ: "occidental", ori: "oriental", eur: "europea" })[O.flotas?.[i].cv.tipo.slice(0, 3) ?? (i ? "ori" : "occ")], DE = (i) => FLOTAS[bando(i)];
// La batalla de práctica: un Nimitz contra un Kuznetsov, con lo mismo cada uno
const PRACTICA = [["USS Nimitz", ["USS Mason", "USS Laboon", "USS Cole"], "F/A-18E", "USNS Supply"], ["Almirante Kuznetsov", ["Udaloy", "Almirante Levchenko", "Almirante Kulakov"], "Su-27", "Berezina"]];
const practica = (i, P) => { const F = DE_SERIE(P.manada), t = DE(i), N = PRACTICA[i]; Object.assign(F.cv, { tipo: t[0], nombre: N[0] }); F.naves.forEach((n, k) => Object.assign(n, { tipo: t[1], nombre: N[1][k] })); F.subs.forEach((s) => { s.tipo = t[2]; }); Object.assign(F.sum, { tipo: i ? "ori-2-suministro" : "occ-2-suministro", nombre: N[3] }); return Object.assign(F, { caza: t[5], cazaNombre: N[2], espia: t[3], espiaNombre: "avión radar", misil: t[4], misilAire: i ? "kh35" : "harpoon" }); };
// Los textos están escritos para dos grupos de portaviones; aquí toman el nombre de lo que haya de verdad §A y §B son los dos barcos principales, y §C tus cazas.
let voces = {};
const dice = (t) => String(t).replace(/<[^>]*>|§[ABC]|[Pp]ortaviones|[Dd]estructor(?:es)?|avión radar/g, (m) => (m[0] === "<" ? m.replace(/§[ABC]/g, (x) => voces[x]) : voces[m] ?? m)); // las etiquetas no: llevan nombres de archivo
function ponVoces() {
  const [a, b] = st.L.map((L) => L.F), dos = a.cv.cubierta && b.cv.cubierta, igual = [a, b].every((F) => F.naves.every((n) => n.tipo.includes("destructor")));
  voces = { "§C": a.cazaNombre || "aviones", "§A": a.cv.nombre, "§B": b.cv.nombre, "avión radar": (a.espia || "").includes("awacs") ? "avión radar" : "avión de exploración", ...(dos ? {} : { portaviones: "barco principal", Portaviones: "Barco principal" }), ...(igual ? {} : { destructor: "escolta", destructores: "escoltas", Destructor: "Escolta", Destructores: "Escoltas" }) };
}
let experto = false; try { experto = localStorage.getItem("wardern-rival-naval") === "experto"; } catch { /* normal */ }
let st, plan = "cebo", sel = "sub", enMarcha = false, pausa = false, conAvion = false, conCaza = false, visto = 0, humos, desde = 0;
const yo = () => st.L[0], el = () => st.L[1];
function empieza() {
  const claves = Object.keys(PLANES).filter((k) => !O.flotas || cabe(PLANES[k], O.flotas[1])); // el rival, siempre uno de los suyos y siempre en secreto
  const suyo = PLANES[new URLSearchParams(location.search).get("rival")] || PLANES[claves[Math.floor(Math.random() * claves.length)]], P = elegido();
  st = nueva([P, suyo], [true, true], O.flotas || [practica(0, P), practica(1, suyo)]);
  st.L[1].experto = O.flotas ? O.experto : experto; ponVoces(); window.__sala = st; enMarcha = pausa = conAvion = conCaza = seguro = false; visto = 0; sel = "grupo"; marca = null; sacude = 0;
  humos = [0, 1].map((i) => {
    const b = (t, mas) => ({ t, i, hp: 1, fuegos: [], ...mas }), L = st.L[i], F = L.F, s = (() => { const n = F.naves[Math.min(F.naves.length, SITIOS.length) - 1]; return n && { t: n.tipo, z: n.z }; })() || { t: F.cv.tipo };
    return { cv: b(F.cv.tipo, { cv: true, z: F.cv.z || 205 }), esc: L.naves.map((n, k) => b(n.tipo, { k, z: n.z })), cebo: b(s.t, { z: s.z }), ala: b(s.t, { z: s.z }), sum: b(F.sum?.tipo || DE(i)[1], { z: 136 }), subs: F.subs.map((x) => b(x.tipo, { z: 118 })) };
  });
  usadas = false; encima = null; voz(""); pinta(true);
}
// Cada orden saca del plan solo a quien la recibe. El resto sigue peleando.
const QUIEN = { grupo: "Tu flota", sub: "Tu submarino", ala: "Tu segundo grupo", cebo: "Tu señuelo", sum: "Tu barco de suministros" };
const QUE = { cv: "su portaviones", esc: "sus destructores", sum: "sus suministros", ala: "su segundo grupo", cebo: "su señuelo" };
let usadas = false, encima = null, seguro = false;
const queEs = (c, mira) => (c.id === "grupo" && c.tipo === "cv" ? QUE[mira || "cv"] : QUE[c.tipo] || "ese contacto");
function mueveA(id, x, y) { usadas = true; ordenaMover(st, 0, id, x, y); }
function ataca(id, presa, mira = "cv") {
  if (id === "cebo" || id === "sum") { voz(`${QUIEN[id]} no lleva misiles`); return; }
  if (!ordenaAtacar(st, 0, id, presa, mira)) return; usadas = true;
  const c = yo().con[presa]; voz(`${QUIEN[id]} va a por ${queEs(c, id === "sub" ? "cv" : mira)}`, ORO); marca = { x: c.x, y: c.y, t: reloj, mal: true }; play("radio");
}

// ---- Panel ----
const VER = { cv: "Portaviones", cebo: "Señuelo", ala: "Destructor", sum: "Suministros" };
const ORDENES = { emboscar: ["Emboscar", "Espera quieto donde lo mandes. Si pasan cerca, pega mucho más fuerte."], cazar: ["Cazar", "Va hacia el último contacto. Moviéndose hace ruido."], escoltar: ["Escoltar", "Va con tu flota y busca submarinos enemigos."], bloquear: ["Suministros", "Rodea su flota para hundir el barco que los recarga."] };
const presaDe = (id) => (id === "sub" ? (yo().subs.find((x) => x.vivo)?.orden === "atacar" ? yo().subs.find((x) => x.vivo).presa : null) : yo().mano[id] ? (id === "ala" ? yo().alaVa : id === "grupo" ? yo().ataca : null) : null);
function haciendo(id) { // qué está haciendo, en una frase
  const L = yo(), u = id === "grupo" ? L : L[id], p = presaDe(id), c = p && L.con[p];
  if (p) return `<em>Va a por ${c ? queEs(c, id === "sub" ? "cv" : L.mira) : "su blanco"}</em>`;
  if (id === "grupo" && (L.pide || L.repone)) return L.cargando ? "Reponiendo antiaéreos" : "Va a reponer";
  return L.mano[id] ? `<em>${u?.dest ? "Va donde le dijiste" : "Espera tus órdenes"}</em>` : "Con el plan";
}
const alcanzan = (c) => c && c.tipo !== "cebo" && Math.hypot(c.x - yo().x, c.y - yo().y) < R.golpeLejos;
function cazas(presa, mira) { // los §C pueden ir a por uno mientras la flota pelea con otro
  const L = yo(), c = L.con[presa]; conCaza = false;
  if (!c) { voz("Aún no lo has visto. Búscalo con el avión radar"); return; } if (!alcanzan(c)) { voz("Los §C no llegan tan lejos. Acerca la flota", MAL); return; }
  usadas = true; if (mandaGolpe(st, 0, presa, true)) { voz(`Tus §C van a por ${queEs(c, "cv")}`, ORO); marca = { x: c.x, y: c.y, t: reloj, mal: true }; }
}
function blancos(id) { // a quién se puede atacar, con su botón
  const L = yo(), p = conCaza ? null : presaDe(id), B = []; if (conCaza) id = "sub";
  for (const c of Object.values(L.con)) {
    if (c.id === "sum" || c.tipo === "cebo") continue;
    if (c.id === "grupo" && c.tipo === "cv") { B.push([c.id, "cv", "Portaviones", c]); if (id !== "sub") B.push([c.id, "esc", "Destructores", c]); } else B.push([c.id, "cv", nombre(c), c]);
  }
  const s = L.con.sum;
  return `<div class="titulo">${conCaza ? "<b>¿A quién atacan los §C?</b>" : `Atacar con ${{ grupo: "tu flota", sub: "el submarino", ala: "el segundo grupo" }[id]}`}</div><div class="blancos">${B.map(([k, m, t, c]) => `<button data-presa="${k}" data-por="${m}" class="${p === k && (id === "sub" || c.tipo !== "cv" || L.mira === m) ? "on" : ""}"><b>${t}</b><small>${conCaza && !alcanzan(c) ? "no llegan" : hace(c)}</small></button>`).join("")}${st.L[1].sum || s || !st.L[1].F.sum ? `<button data-presa="sum" data-por="cv" class="${p === "sum" ? "on" : ""} ${s ? "" : "falta"}"><b>Suministros</b><small>${s ? conCaza && !alcanzan(s) ? "no llegan" : hace(s) : "sin localizar"}</small></button>` : `<div class="caido"><b>Suministros</b><small>hundidos</small></div>`}</div>`;
}
let firma = "", apretado = false;
function cargas() { // las barras se llenan solas, sin repintar el panel
  const L = yo(), v = { fuego: L.recarga > 0 ? 1 - L.recarga / L.recT : 1, golpe: L.golpe ? 0 : L.recF > 0 ? 1 - L.recF / L.recFT : 1, avion: L.avion.vuelo ? 0 : 1 - L.avion.rec / R.recAvion };
  const q = Math.max(0, Math.ceil(R.fin - st.t)), qt = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, "0")}`, e = $("queda"); if (e && e.textContent !== qt) { e.textContent = qt; e.className = q <= 20 ? "poco" : ""; }
  for (const b of raiz.querySelectorAll(".carga")) { const x = v[b.dataset.c]; b.style.transform = `scaleX(${x})`; b.style.opacity = x < 1 ? 1 : 0; }
}
const hace = (c) => c.vivo ? (c.ve === 1 ? "lo oyes ahora" : "lo ves ahora") : `visto hace ${Math.max(1, Math.round(st.t - c.t))} s`;
const nombre = (c) => VER[c.tipo] || "¿Portaviones?";
const apuntado = () => yo().con[yo().ataca] || mejor(yo());
function estado() {
  const g = el().con.grupo, c = el().con.cebo;
  if (g?.vivo) return ["mal", "Te tienen localizado"];
  if (c && c.tipo === "?") return ["bien", "Siguen a tu señuelo, no a ti"];
  return g ? ["ojo", "Saben por dónde andabas"] : ["bien", "No saben dónde estás"];
}
function fila(id, im, nom, sub, hp, max) {
  return `<button class="nave ${sel === id ? "on" : ""}" data-sel="${id}" ${hp <= 0 ? "disabled" : ""}><img src="${S(im)}" alt=""><span><b>${nom}</b><small>${hp <= 0 ? "Hundido" : sub}</small>${max ? `<i class="vida"><u style="width:${Math.max(0, hp / max * 100)}%;background:var(--${hp / max > .5 ? "ok" : "danger"})"></u></i>` : ""}</span></button>`;
}
function escolta(L) { // cada destructor, con su vida y lo que le queda para defender
  return `<div class="escolta">${L.naves.filter((n) => !n.fuera).map((n) => `<div class="${n.hp <= 0 ? "hundido" : ""}"><b>${n.nombre.replace(/^(USS|HSwMS) /, "").replace("Almirante ", "")}</b><i class="vida"><u style="width:${Math.max(0, n.hp / n.max * 100)}%;background:var(--${n.hp / n.max > .5 ? "ok" : "danger"})"></u></i><small class="${n.hp > 0 && n.aa < n.aaMax * .35 ? "poco" : ""}">${n.hp <= 0 ? "Hundido" : `${n.aa}/${n.aaMax} antiaéreos`}</small></div>`).join("")}</div>`;
}
function pinta(ya) {
  const L = yo(), c = apuntado(), lejos = c && Math.hypot(c.x - L.x, c.y - L.y) > R.alcance;
  let h = "";
  if (st.fin && !finVisto()) return;
  if (st.fin) h = final();
  else {
    const [k, txt] = estado(), barra = (c) => `<i class="carga" data-c="${c}"></i>`;
    if (!enMarcha) { pintaPlan(ya); return; }
    const vivos = L.subs.filter((x) => x.vivo), sb = vivos[0] || L.subs[0], cvAa = L.cv.aaMax ? ` · ${L.cv.aa}/${L.cv.aaMax} antiaéreos` : "";
    h = `<div class="aviso ${k}"><span id="queda"></span>${txt}</div><div class="naves">${fila("grupo", L.F.cv.tipo, L.F.cv.nombre, (L.cv.cubierta && rota(L) ? "Sin aviones · " : "") + haciendo("grupo") + cvAa, L.cv.hp, L.cv.max)}${L.naves.length ? escolta(L) : ""}
      ${L.cebo || L.hubo ? fila("cebo", humos[0].cebo.t, "Señuelo: " + suelto(0), haciendo("cebo"), L.cebo?.hp || 0, L.cebo?.max || 1) : ""}
      ${L.plan.flota === "pinza" ? fila("ala", humos[0].ala.t, "Segundo grupo", `${haciendo("ala")} · ${L.ala?.aa} antiaéreos`, L.ala?.hp || 0, L.ala?.max || 1) : ""}
      ${sb || L.F.sum ? `<div class="par">${sb ? fila("sub", L.F.subs[0].tipo, vivos.length > 1 ? "Submarinos (2)" : "Submarino", sb.orden === "atacar" ? haciendo("sub") : ORDENES[sb.orden][0] + (sb.recarga > 0 ? " · recarga" : ""), vivos.length) : ""}${L.F.sum ? fila("sum", L.F.sum.tipo, "Suministros", haciendo("sum"), L.sum?.hp || 0, R.sumi) : ""}</div>` : ""}</div>`;
    if (sel === "sub" && vivos.length) h += `<div class="tres">${Object.entries(ORDENES).map(([id, [t]]) => `<button data-orden="${id}" class="${sb.orden === id ? "on" : ""}">${t}</button>`).join("")}</div><p class="pista">${ORDENES[sb.orden]?.[1] || "Se acerca sin parar y le lanza torpedos."} <b>Toca el mapa</b> para colocarlo.</p>`;
    if (sel === "grupo") h += `<div class="tres dos"><button data-radar class="${L.radar ? "on" : ""}">Radar ${L.radar ? "encendido" : "apagado"}</button>${!L.cebo && L.esc > 1 && !L.hubo ? `<button data-cebo>Enviar señuelo</button>` : ""}${L.sum && antiaereosMax(L) ? `<button data-repone class="${L.cargando || L.pide ? "on" : ""}">${L.cargando ? "Reponiendo…" : "Ir a reponer"}</button>` : ""}<button data-solo class="${L.solo ? "on" : ""}" title="Si está puesto, tu flota dispara en cuanto tiene un blanco a tiro">${L.solo ? "Dispara sola" : "Espera tu orden"}</button></div><p class="pista">${L.radar ? "Ves lejos y tus antiaéreos aciertan más, pero te oyen." : "No te oyen, pero ves poco y tus antiaéreos aciertan menos."} <b>Toca el mapa</b> para moverlo, o un enemigo para atacarlo.</p>`;
    if (sel === "ala") h += `<p class="pista">Si queda en otro lado del enemigo, los dos disparos le parten la defensa. <b>Toca el mapa</b> para moverlo.</p>`;
    if (sel === "cebo") h += `<p class="pista">Emite como un portaviones. Cuanto más lejos de ti, mejor engaña. <b>Toca el mapa</b> para moverlo.</p>`;
    if (sel === "sum" && L.sum) h += `<p class="pista">Repone los antiaéreos de quien se le acerque. No sabe defenderse. <b>Toca el mapa</b> para moverlo.</p>`;
    if (conCaza || sel === "grupo" || (sel === "sub" && vivos.length) || (sel === "ala" && L.ala)) h += blancos(sel);
    {
      const no = !c ? "Sin contacto: aún no los ves" : L.recarga > 0 ? "Recargando misiles" : lejos ? "Demasiado lejos: acércate" : "", junto = !no && L.solo && aguanta(L, c), sin = rota(L);
      const f18 = sin ? "Cubierta dañada" : L.golpe ? "§C en vuelo" : L.recF > 0 ? "Rearmando §C" : conCaza ? "Toca un enemigo (o aquí para dejarlo)" : !Object.values(L.con).some((x) => x.tipo !== "cebo") ? "§C: sin blancos" : !Object.values(L.con).some(alcanzan) ? "§C: demasiado lejos" : "Atacar con §C", av = sin ? "Cubierta dañada" : conAvion ? "Toca el mapa: ¿dónde miro?" : L.avion.vuelo ? "Avión radar en vuelo" : L.avion.rec > 0 ? "Repostando avión radar" : "Enviar avión radar";
      h += `<button class="btn primary grande tiro" data-fuego ${no ? "disabled" : ""}>${barra("fuego")}<span>${no || junto && "Esperando a los §C" || `${c.r > 55 ? "Disparar a ciegas a" : "Misiles a por"} ${queEs(c, L.mira)}`}</span><kbd>1</kbd></button>
        ${L.sum || !L.F.sum ? "" : `<p class="pista">Sin suministros: recargas lento y no repones antiaéreos.</p>`}
        ${!L.F.ataque || !L.cv.cubierta ? "" : `<button class="btn tiro ${conCaza ? "on" : ""}" data-golpe ${!sin && !L.golpe && !(L.recF > 0) && Object.values(L.con).some(alcanzan) ? "" : "disabled"}>${barra("golpe")}<span>${f18}</span><kbd>2</kbd></button>`}
        ${!L.F.ojo || !L.cv.cubierta ? "" : `<button class="btn tiro" data-avion ${sin || L.avion.vuelo || L.avion.rec > 0 ? "disabled" : ""}>${barra("avion")}<span>${av}</span><kbd>3</kbd></button>`}
        <div class="tres pie"><button data-pausa>${pausa ? "Seguir" : "Pausa"}</button><button data-rapido class="${rapido ? "on" : ""}" aria-pressed="${rapido}" title="Velocidad doble">×2</button><button data-auto ${Object.keys(L.mano).length ? "" : "disabled"}>Al plan</button><button data-sonido aria-pressed="${!isMuted()}">${isMuted() ? "Sin sonido" : "Sonido"}</button>${O.flotas ? `<button data-huye class="${seguro ? "huye" : ""}" title="Das la batalla por perdida, pero salvas lo que te quede">${seguro ? "¿Seguro?" : "Retirada"}</button>` : ""}</div>`;
    }
  }
  h = dice(h); if (h === firma && !ya) return;
  firma = h; const p = $("ficha"), y = p.scrollTop, foco = document.activeElement?.closest?.("#ficha button"), n = foco && [...p.querySelectorAll("button")].indexOf(foco);
  p.innerHTML = h; p.scrollTop = y; if (foco) p.querySelectorAll("button")[n]?.focus({ preventScroll: true });
  if (!st.fin) cargas();
}
function pintaPlan(ya) {
  const L = yo(), P = elegido(), falta = (p) => (O.flotas && !cabe(p, O.flotas[0]) ? leFalta(p) : ""), boton = (id, t, p) => { const f = falta(p); return `<button data-plan="${id}" class="${plan === id ? "on" : ""}" aria-pressed="${plan === id}" ${f ? `disabled title="${f}"` : ""}>${t}${f ? `<small>${f}</small>` : ""}</button>`; };
  const h = dice(`<h2>${plan === "gusto" ? `A tu gusto<button data-planes class="volver">Ver los planes</button>` : "Tu plan de batalla"}</h2>§F
    <div class="cine"><canvas id="video" width="584" height="300"></canvas><div id="subtitulo"></div><div class="barra"><i id="avance"></i></div></div>
    <div class="rotulo"><b>${limpio(P.t)}</b><span>${P.s}</span></div>
    ${plan === "gusto" ? editor() : `<div class="rejilla">${Object.entries(PLANES).map(([id, p]) => boton(id, p.t, p)).join("")}${guardados.map((p, j) => `<div class="mio">${boton("mio" + j, limpio(p.nombre), p)}<button data-borra="${j}" aria-label="Borrar ${limpio(p.nombre)}" title="Borrar">×</button></div>`).join("")}<button data-plan="gusto" class="gusto">+ A tu gusto</button></div>`}
    ${L.subs[0]?.orden === "emboscar" ? `<p class="pista"><b>Toca el mapa</b> para elegir dónde espera el submarino.</p>` : ""}
    ${O.flotas ? "" : `<div class="op rival"><span>Rival</span><div><button data-rival="0" class="${experto ? "" : "on"}" aria-pressed="${!experto}">Normal</button><button data-rival="1" class="${experto ? "on" : ""}" aria-pressed="${experto}">Experto</button></div></div>`}
    <button class="btn primary grande" data-go>Empezar la batalla</button><p class="pista">El enemigo también ha elegido un plan. No sabrás cuál hasta el final.</p>${O.flotas ? `<button class="btn" data-dejar>Volver al mapa sin pelear</button>` : marcas()}`).replace("§F", O.flotas ? fuerzas() : ""); // con sus nombres de verdad: esto no pasa por dice()
  if (h === firma && !ya) return; firma = h;
  const p = $("ficha"), y = p.scrollTop, foco = document.activeElement?.closest?.("#ficha button")?.dataset, q = foco && Object.entries(foco).map(([a, b]) => `[data-${a}="${b}"]`).join("");
  p.innerHTML = h; p.scrollTop = y; if (q) p.querySelector(q)?.focus({ preventScroll: true });
  $("nombre")?.addEventListener("input", (e) => { gusto.nombre = e.target.value; firma = ""; });
}
const FALTA = { esc: "Hacen falta 2 escoltas", sub: "Hace falta un submarino", subs: "Hacen falta 2 submarinos", aire: "Hacen falta aviones contra barcos" };
function leFalta(P) { const F = O.flotas[0]; return P.flota !== "junta" && F.naves.length < 2 ? FALTA.esc : P.manada && F.subs.length < 2 ? FALTA.subs : P.sub !== "escoltar" && !F.subs.length ? FALTA.sub : FALTA.aire; }
function fuerzas() { // con qué sales; de ellos, solo que están ahí
  const F = O.flotas[0], n = {}; for (const b of F.naves) n[b.tipo.split("-")[2]] = (n[b.tipo.split("-")[2]] || 0) + 1;
  const PL = { destructor: "destructores", fragata: "fragatas", corbeta: "corbetas" }, t = [F.cv.nombre, ...Object.entries(n).map(([k, c]) => `${c} ${c > 1 ? PL[k] : k}`)];
  if (F.subs.length) t.push(F.subs.length > 1 ? "2 submarinos" : "1 submarino"); if (F.sum) t.push("barco de suministros"); if (F.ataque) t.push(`aviones ${F.cazaNombre}`);
  return `<p class="pista">Sales con: <b>${t.join(", ")}</b>.${F.fuera ? ` ${F.fuera === 1 ? "Otro barco no cabe y espera" : `Otros ${F.fuera} barcos no caben y esperan`} fuera.` : ""} Enfrente, ${COUNTRIES[O.flotas[1].pais]?.name || "el enemigo"}.</p>`;
}
let marcador = { g: 0, p: 0, e: 0, r: 0 }; try { marcador = { ...marcador, ...JSON.parse(localStorage.getItem("wardern-marcador-naval") || "{}") }; } catch { /* de cero */ }
function apunta() { // victorias, derrotas y racha; nunca con qué plan
  const g = st.fin.gana; marcador[g === 0 ? "g" : g === 1 ? "p" : "e"]++; marcador.r = g === 0 ? marcador.r + 1 : 0;
  try { localStorage.setItem("wardern-marcador-naval", JSON.stringify(marcador)); } catch { /* solo esta visita */ }
}
const cuantas = (n, t) => `${n} ${t}${n === 1 ? "" : "s"}`;
const marcas = () => marcador.g + marcador.p + marcador.e ? `<p class="pista marcador">${cuantas(marcador.g, "victoria")}, ${cuantas(marcador.p, "derrota")}${marcador.e ? `, ${cuantas(marcador.e, "empate")}` : ""}${marcador.r > 1 ? `. <b>${marcador.r} seguidas</b>` : ""}</p>` : "";
function final() {
  const a = yo(), b = el(), g = st.fin.gana, H = a.hechos, V = b.hechos, por = [];
  por.push(`Su plan era <b>${b.plan.t}</b>${experto ? ", con un rival experto" : ""}. El tuyo, ${limpio(a.plan.t)}${usadas ? ", con tus órdenes" : ""}.`);
  if (H.alCebo) por.push(`<i class="b">+</i>Tu señuelo se llevó <b>${H.alCebo}</b> golpes que iban al §A.`);
  if (H.alAgua) por.push(`<i class="b">+</i><b>${H.alAgua}</b> de sus misiles cayeron al agua: ya no estabas ahí.`);
  if (H.parados) por.push(`<i class="b">+</i>Tus defensas pararon <b>${H.parados}</b> misiles.`);
  if (H.torpedo) por.push(`<i class="b">+</i>Tu submarino hizo <b>${H.torpedo}</b> de daño.`);
  if (H.aire) por.push(`<i class="b">+</i>Tus §C hicieron <b>${H.aire}</b> de daño.`);
  if (antiaereosMax(a) && !antiaereos(a)) por.push(`<i class="m">−</i>Acabaste sin antiaéreos.`);
  if (V.aire) por.push(`<i class="m">−</i>Sus aviones te hicieron <b>${V.aire}</b> de daño.`);
  if (V.alCebo) por.push(`<i class="m">−</i>Gastaste <b>${V.alCebo}</b> golpes en su señuelo.`);
  if (V.alAgua) por.push(`<i class="m">−</i><b>${V.alAgua}</b> de tus misiles cayeron al agua.`);
  if (V.torpedo) por.push(`<i class="m">−</i>Su submarino te hizo <b>${V.torpedo}</b> de daño.`);
  const t = { hundido: g === 0 ? "Hundiste el §B" : "Hundieron el §A", tiempo: "Se acabó el tiempo", retirada: "Te retiraste a tiempo de salvar el resto" }[st.fin.por];
  return `<h2 class="${g === 0 ? "gana" : g === 1 ? "pierde" : ""}">${g === 0 ? "Ganas tú" : g === 1 ? "Gana el enemigo" : "Empate"}</h2><p class="pista">${t}${st.fin.por === "tiempo" ? ". Gana quien conserva mejor su portaviones" : st.fin.por === "retirada" ? "" : ` en ${reloj2(bajas().find((s) => s.clase === "hundido")?.t ?? st.t)}`}.</p>
    <div class="duelo"><div><b>${Math.max(0, Math.round(a.cv.hp / a.cv.max * 100))}%</b>§A</div><div><b>${Math.max(0, Math.round(b.cv.hp / b.cv.max * 100))}%</b>§B</div></div>
    <ul class="porque">${por.map((x) => `<li>${x}</li>`).join("")}</ul>${historial()}${O.flotas ? `<button class="btn primary grande" data-salir>Volver al mapa</button>` : `<button class="btn primary grande" data-otra>Otra batalla</button>${marcas()}`}<p class="pista">En el mapa ves ahora dónde estaba todo.</p>`;
}
function pulsa(e) {
  const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset, L = yo(); if (st.fin && !("otra" in d) && !("salir" in d) && !("sonido" in d)) return;
  if ("salir" in d || "dejar" in d) { cierra("salir" in d ? st : null); return; }
  if ("planes" in d) { plan = deSerie(); empieza(); return; }
  if (d.plan) { plan = d.plan; empieza(); return; }
  if ("huye" in d) { if (!seguro) { seguro = true; clearTimeout(pulsa.t); pulsa.t = setTimeout(() => { seguro = false; }, 3000); } else st.fin = { por: "retirada", gana: 1 }; pinta(true); return; }
  if (d.rival) { experto = d.rival === "1"; st.L[1].experto = experto; try { localStorage.setItem("wardern-rival-naval", experto ? "experto" : "normal"); } catch { /* solo esta visita */ } voz(experto ? "Combina ataques y usa el radar con cabeza" : "Sigue su plan y ya está"); pinta(true); return; }
  if (d.op) { gusto[d.op] = OPCIONES.find(([k]) => k === d.op)[2][+d.v][0]; empieza(); return; }
  if ("guarda" in d) {
    const n = limpio(gusto.nombre).trim() || `Mi plan ${guardados.length + 1}`, g = { ...gusto, nombre: n }; let j = guardados.findIndex((p) => p.nombre === n);
    if (j < 0 && guardados.length >= 6) { voz("Ya tienes 6 planes. Borra uno primero", MAL); return; }
    if (j < 0) j = guardados.push(g) - 1; else guardados[j] = g;
    guarda(); plan = "mio" + j; gusto.nombre = ""; empieza(); voz(`Plan guardado: ${n}`, BIEN); return;
  }
  if (d.borra) { guardados.splice(+d.borra, 1); guarda(); if (plan.startsWith("mio")) plan = "gusto"; empieza(); return; }
  if ("go" in d) { enMarcha = true; play("sirena"); voz(L.cebo ? "Tu señuelo empieza a emitir" : L.radar ? "Radares encendidos" : "Silencio total. Escuchando"); }
  if (d.sel) { sel = d.sel; conAvion = conCaza = false; }
  if ("solo" in d) { L.solo = !L.solo; voz(L.solo ? "Tu flota dispara en cuanto puede" : "Tu flota espera tu orden para disparar"); }
  if (d.presa && conCaza && L.con[d.presa]) cazas(d.presa); else if (d.presa) { conCaza = false; if (L.con[d.presa]) ataca(sel, d.presa, d.por); else { conAvion = !rota(L) && !!L.F.ojo && !L.avion.vuelo && !(L.avion.rec > 0); voz(conAvion ? "Aún no lo has visto. Toca el mapa: ¿dónde lo busca tu avión radar?" : "Aún no lo has visto. Búscalo con el avión radar o acércate"); } }
  if (d.orden) { usadas = L.mano.sub = true; ordenaSubs(L, d.orden); }
  if ("radar" in d) { usadas = true; L.radar = !L.radar; }
  if ("cebo" in d) { usadas = true; ponCebo(st, 0); L.hubo = true; sel = "cebo"; }
  if ("repone" in d) { usadas = L.mano.grupo = true; L.ataca = L.va = L.guarda = null; L.pide = true; L.dest = { x: L.sum.x + 55, y: L.sum.y + 45 }; voz("Vas a por antiaéreos. El de suministros sale a tu encuentro"); }
  if ("fuego" in d) { usadas = true; dispara(st, 0, apuntado().id); }
  if ("golpe" in d) { const V = Object.values(L.con); if (V.length === 1 && !conCaza) cazas(V[0].id); else { conCaza = !conCaza; conAvion = false; } }
  if ("avion" in d) { conAvion = !conAvion; conCaza = false; }
  if ("pausa" in d) pausa = !pausa;
  if ("rapido" in d) rapido = !rapido;
  if ("sonido" in d) toggleMute();
  if ("auto" in d) { alPlan(st, 0); voz("Todos vuelven al plan"); }
  if ("otra" in d) { empieza(); return; }
  if (L.cebo) L.hubo = true;
  pinta(true);
}
let k = 1, ox = 0, oy = 0;
// Lo que hay bajo el dedo: el barco más cercano, tuyo o suyo
function bajoDedo(x, y) {
  const L = yo(), o = el(), H = [], m = Math.max(26, 22 / k), pon1 = (d, r, q) => { if (d < r) H.push({ ...q, d: d / r }); }, dist = (p) => Math.hypot(p.x - x, p.y - y);
  for (const c of Object.values(L.con)) {
    const claro = c.vivo && c.ve === 2 && c.tipo !== "?"; pon1(dist(c), Math.max(m, Math.min(40, c.r)), { presa: c.id, mira: "cv", c });
    if (claro && c.id === "grupo") for (const e of vivas(o)) { const v = humos[1].esc[e.k]; if (v.px !== undefined) pon1(Math.hypot(v.px - x, v.py - y), m * .9, { presa: "grupo", mira: "esc", c }); }
  }
  for (const s of o.subs) if (s.vivo && s.oidoPor) pon1(dist(s), m, { caza: s });
  for (const [id, p] of [["cebo", L.cebo], ["ala", L.ala], ["sum", L.sum], ...L.subs.map((s) => ["sub", s.vivo && s]), ["grupo", L]]) if (p) pon1(dist(p), m, { id });
  for (const e of vivas(L)) { const v = humos[0].esc[e.k]; if (v.px !== undefined) pon1(Math.hypot(v.px - x, v.py - y), m * .8, { id: "grupo" }); }
  return H.sort((a, b) => a.d - b.d)[0];
}
const enMapa = (e) => [(e.clientX - ox) / k, (e.clientY - oy) / k];
function toca(x, y, orden) {
  if (st.fin) return; const L = yo();
  if (conAvion) { usadas = true; mandaAvion(st, 0, x, y); conAvion = false; pinta(true); return; }
  const h = enMarcha && bajoDedo(x, y);
  if (conCaza) { if (h?.presa) cazas(h.presa); else { conCaza = false; voz(""); } pinta(true); return; }
  if (h?.presa) { if (sel === "cebo" || sel === "sum") sel = "grupo"; ataca(sel, h.presa, h.mira); pinta(true); return; }
  if (h?.caza) { mueveA(sel, h.caza.x, h.caza.y); voz(`${QUIEN[sel]} se acerca a ese submarino`, ORO); pinta(true); return; }
  if (h?.id && !orden) { sel = h.id; pinta(true); return; }
  if (tierra(x, y, 6)) { voz("Ahí hay tierra"); return; }
  if (!enMarcha) { if (L.subs[0]?.orden !== "emboscar") return; ordenaSubs(L, "emboscar", { x, y }); }
  else mueveA(sel, x, y);
  marca = { x, y, t: reloj }; play("radio"); pinta(true);
}
let rapido = false, marca = null, tv = 0, sacude = 0;
let cola = [], peso = 0, vozT = -9;
function voz(t, col = "#fff", p = 1) { // cada aviso dura lo justo para leerlo: lo menor no tapa lo importante
  if (!t) { cola = []; peso = 0; } else if (reloj - vozT < (peso > 1 ? 1.9 : 1.1) && p <= peso) { if (p > 1) cola.push([t, col, p]); return; } else if (peso > p && cola.length) return;
  const v = $("voz"); v.textContent = dice(t); v.style.color = col; v.style.opacity = t ? 1 : 0; tv = reloj + 3.2; vozT = reloj; peso = p; v.classList.toggle("gordo", p > 1);
}
const BIEN = "#a8e6b4", MAL = "#ff9a8a", ORO = "#ffd27a";
const lado = (x) => (x === undefined ? 0 : (x - 460) / 460); // cada sonido viene de su lado del mapa
let ayuda = 0; try { ayuda = localStorage.getItem("wardern-ayuda-naval") ? 9 : 0; } catch { /* se vuelve a contar */ }
const AYUDA = [[6, "Toca un barco tuyo para elegirlo"], [10, "Luego toca a quién atacar, o el mar para moverlo"], [14, "Manda los §C: tus misiles llegarán a la vez que ellos"], [18, "Los demás siguen con el plan. Con espacio, pausa"]];
function ensena() { // tres frases, una sola vez, y solo si no has dado ya una orden
  if (ayuda > 3 || !AYUDA[ayuda] || st.t < AYUDA[ayuda][0]) return; if (usadas && ayuda < 2) ayuda = 2;  $("pista").textContent = dice(AYUDA[ayuda][1]);
  ayuda++; clearTimeout(ensena.t); ensena.t = setTimeout(() => { $("pista").textContent = ""; }, 3800);
  if (ayuda > 3) { ayuda = 9; try { localStorage.setItem("wardern-ayuda-naval", "1"); } catch { /* igual */ } }
}
function cuenta(s) {
  const m = s.i === 0, son = { lanza: m ? "misil" : "lejos", despegan: m && "reactor", guardia: m && "reactor", sueltan: m ? "misil" : "lejos", contacto: m && "sonar", satelite: m && "sonar", torpedo: "torpedo", subHundido: "hundido", sumHundido: "hundido", escHundido: "hundido", alaHundido: "hundido", ceboHundido: "hundido", hundido: "hundido" }[s.clase];
  if (son) play(son, lado(s.x));
  if (s.clase === "lanza") voz(m ? "Misiles fuera. Ahora saben dónde estás" : "¡Disparan! Y su fogonazo los delata", m ? "#fff" : ORO);
  if (s.clase === "contacto" && m) voz(s.txt === "oído" ? "Oyes un radar enemigo" : "Contacto en el radar", ORO);
  if (s.clase === "descubre") voz(m ? "¡Es un señuelo! No dispares ahí" : "Han descubierto tu señuelo", m ? BIEN : MAL);
  if (s.clase === "combinado") voz(m ? "¡Ataque combinado! No dan abasto" : "¡Te atacan con misiles y aviones a la vez!", m ? BIEN : MAL, 2);
  if (s.clase === "cubierta") voz(m ? "¡Cubierta dañada! El §A no puede lanzar aviones" : "¡Cubierta enemiga rota! Se quedan sin aviones", m ? MAL : BIEN, 2);
  if (s.clase === "subHundido") voz(m ? "Has perdido el submarino" : "¡Submarino enemigo hundido!", m ? MAL : BIEN, 2);
  if (s.clase === "despegan" && m) voz(st.L[0].golpe?.mano ? "Tus §C despegan. La flota guarda sus misiles para llegar a la vez" : "Tus §C despegan");
  if (s.clase === "sueltan" && !m) voz("¡Aviones enemigos atacan!", MAL);
  if (s.clase === "guardia") voz(m ? "Tus cazas frenan parte del ataque" : "Sus cazas frenan parte de tu ataque", m ? BIEN : MAL);
  if (s.clase === "sumHundido") voz(m ? "Has perdido tus suministros: ya no repones antiaéreos" : "¡Suministros enemigos hundidos! Ya no reponen antiaéreos", m ? MAL : BIEN, 2);
  if (s.clase === "escHundido") voz(m ? `Han hundido el ${yo().naves[s.k].nombre}` : "¡Destructor enemigo hundido!", m ? MAL : BIEN, 2);
  if (s.clase === "satelite" && m) voz("Un satélite los ha visto: ahí puede estar", ORO);
  if (s.clase === "perdido" && m) voz("Ya no están ahí. Tu flota espera órdenes", ORO);
  if (s.clase === "seco") voz(m ? "¡Sin antiaéreos! Ve con el barco de suministros" : "¡Se han quedado sin antiaéreos! Aprovecha", m ? MAL : BIEN);
  if (s.clase === "lleno" && m) voz("Antiaéreos llenos", BIEN);
  if (s.clase === "alaHundido") voz(m ? "Has perdido el segundo grupo" : "¡Destructor enemigo hundido!", m ? MAL : BIEN, 2);
  if (s.clase === "finge" && m) voz("Finges huir. A ver si te siguen", ORO);
  if (s.clase === "ceboHundido") { if (m) voz("Tu señuelo se hunde, pero cumplió", ORO, 2); }
  if (s.clase === "torpedo") { const q = ["fallan los torpedos", "da un torpedo", `dan ${s.n} torpedos`][Math.min(2, s.n)]; voz(m ? s.emb && s.n ? `¡Emboscada! ${q}` : `Tu submarino ataca: ${q}` : `¡Submarino enemigo! ${q}`, m === !!s.n ? BIEN : MAL, s.n ? 2 : 1); };
  if (s.clase === "salva") {
    const q = s.s; if (!m && q.da) sacude = Math.min(7, q.da * 1.6); if (q.a === "cebo" && m && el().cebo) yo().con.cebo && (yo().con.cebo.tipo = "cebo");
    if (q.agua > q.n / 2) voz(m ? "Al agua: ya no estaban ahí" : "Sus misiles caen al agua: te habías movido", m ? MAL : BIEN);
    else if (q.a === "cebo") voz(m ? "Era un destructor haciendo de portaviones" : `¡Han picado! Gastaron ${q.n} misiles en tu señuelo`, m ? MAL : BIEN);
    else if (!q.da) voz(m ? "Han parado todos tus misiles" : "¡Tus defensas los paran todos!", m ? MAL : BIEN);
    else voz(`${q.da} de ${q.n} dan en ${q.a === "grupo" ? m ? "su flota" : "tu flota" : q.a === "sum" ? "los suministros" : "un destructor"}${q.naves && q.a === "grupo" ? ` (${q.naves} en destructores)` : ""}`, m ? BIEN : MAL);
  }
}

// ---- Bajas: quién, cuándo y con qué ----
const reloj2 = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const suelto = (i) => st.L[i].naves.find((n) => n.fuera)?.nombre || "un escolta"; // el destructor que va de señuelo o de segundo grupo
const caido = (s) => ({ hundido: st.L[s.i].F.cv.nombre, escHundido: st.L[s.i].naves[s.k]?.nombre, ceboHundido: suelto(s.i), alaHundido: suelto(s.i), sumHundido: "Suministros", subHundido: "Submarino" }[s.clase]);
const bajas = () => st.sucesos.filter((s) => caido(s));
function historial() {
  const con = (s) => s.clase === "subHundido" ? "lo oyeron tus destructores".replace("tus", s.i ? "tus" : "sus") : { torpedos: s.i ? "tu submarino" : "su submarino", misiles: s.i ? "tus misiles" : "sus misiles", aviones: s.i ? "tus §C" : "sus aviones" }[s.por];
  const B = bajas(); return B.length ? `<div class="titulo">Hundidos, por orden</div><ul class="bajas">${B.map((s) => `<li class="${s.i ? "b" : "m"}"><time>${reloj2(s.t)}</time><b>${caido(s)}</b><small>${con(s)}</small></li>`).join("")}</ul>` : "";
}
function restos(g, letra) { // donde se hundió un barco queda la mancha, y al final su nombre
  for (const s of bajas()) {
    if (s.wx === undefined) { const v = s.clase === "escHundido" && humos[s.i].esc[s.k]; s.wx = v?.px ?? s.x; s.wy = v?.py ?? s.y; s.wr = reloj; }
    const e = Math.min(1, (reloj - s.wr) / 5), z = s.clase === "hundido" ? 1.8 : 1; if (e < .2) continue;
    g.save(); g.translate(s.wx, s.wy); g.scale(1, .6); g.fillStyle = `rgba(12,24,36,${.3 * e})`; for (const [x, y, q] of [[0, 0, 17], [11, 6, 11], [-12, 5, 10], [4, -9, 9]]) { g.beginPath(); g.arc(x * z, y * z, q * z * (.5 + e * .5), 0, 7); g.fill(); } g.restore();
    g.fillStyle = `rgba(214,220,226,${.55 * e})`; for (let k = 0; k < 6; k++) g.fillRect(s.wx + (azar(k + s.t) - .5) * 34 * z, s.wy + (azar(k + 7 + s.t) - .5) * 16 * z + Math.sin(reloj * 1.3 + k), 3.2, 1.4);
    if (st.fin && finVisto()) letra(g, caido(s) + ", hundido", s.wx, s.wy + 20 * z, s.i ? "#ffb3a6aa" : "#cfe3ffaa", 10);
  }
}
const finVisto = () => st.fin && (st.fin.por === "retirada" || reloj - st.finR > 2.6); // primero se ve hundirse, luego el resultado

// ---- El mapa y lo que se ve en él ----
let fondo, medida = "";
function encaja() {
  const d = devicePixelRatio || 1, m = [innerWidth, innerHeight, d].join(); if (m === medida) return; medida = m;
  const movil = innerWidth < 760, W = innerWidth - (movil ? 0 : 344), H = innerHeight * (movil ? .44 : 1); k = Math.min(W / 920, H / 790); ox = Math.max(0, (W - 920 * k) / 2); oy = (H - 790 * k) / 2;
  const c = $("mar"); c.width = innerWidth * d; c.height = innerHeight * d;
  const f = document.createElement("canvas"); f.width = c.width; f.height = c.height; const g = f.getContext("2d");
  g.scale(d, d); g.fillStyle = "#204e78"; g.fillRect(0, 0, innerWidth, innerHeight); g.translate(ox, oy); g.scale(k, k); g.lineJoin = "round";
  const traza = (p) => { g.beginPath(); for (const r of p.polygon) { r.forEach(([lo, la], i) => g[i ? "lineTo" : "moveTo"](...aXY(lo, la))); g.closePath(); } };
  for (const [ancho, borra, col] of [[150, 46, "#2f678f"], [60, 24, "#38749b"], [14, 8, "#4888ac"]]) { // mar: hondo lejos de la costa, claro en los bajíos
    const m = document.createElement("canvas"); m.width = f.width >> 2; m.height = f.height >> 2; const q = m.getContext("2d"), e = d * k / 4;
    q.setTransform(e, 0, 0, e, ox * d / 4, oy * d / 4); q.lineJoin = "round"; q.strokeStyle = q.fillStyle = col; q.lineWidth = ancho; q.beginPath();
    for (const p of PROVINCIAS) for (const a of p.polygon) { a.forEach(([lo, la], n) => q[n ? "lineTo" : "moveTo"](...aXY(lo, la))); q.closePath(); } q.stroke(); q.fill();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = "high"; g.filter = `blur(${borra * k * d}px)`; g.globalAlpha = .65; g.drawImage(m, 0, 0, f.width, f.height); g.restore();
  }
  for (const p of PROVINCIAS) { traza(p); g.strokeStyle = "#a9d2ea40"; g.lineWidth = 5; g.stroke(); }
  for (const p of PROVINCIAS) { traza(p); g.fillStyle = COUNTRIES[p.country].color; g.fill(); g.strokeStyle = "#10141a88"; g.lineWidth = 1.2; g.stroke(); }
  fondo = aImagen(f); fondo.id = "tierra"; fondo.alt = ""; $("tierra")?.remove(); c.before(fondo);
}
const escribe = (g, t, x, y, col, n = 12, e = k) => { g.font = `600 ${n / e}px system-ui, sans-serif`; g.textAlign = "center"; g.lineWidth = 3.5 / e; g.strokeStyle = "#0a1420cc"; g.lineJoin = "round"; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
const aro = (g, x, y, r, col, trazo = [], w = 1.6) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(trazo); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]); };
const ES = .44;
function flota(g, i, x, y) {
  const L = st.L[i], v = humos[i]; v.cv.hp = L.cv.hp;
  if (L.cv.hp <= 0 && v.cv.hundeT === undefined) v.cv.hundeT = reloj;
  const n = Math.min(L.cv.cubierta ? 4 : 2, Math.floor((1 - L.cv.hp / L.cv.max) * 6.4)), zf = v.cv.z / 205; while (v.cv.fuegos.length < n) v.cv.fuegos.push([(azar(v.cv.fuegos.length + i) - .5) * 90 * zf, (.5 - azar(v.cv.fuegos.length + i)) * 32 * zf]);
  const dt = Math.min(.1, reloj - (v.rt || 0)), nuevo = v.rt === undefined || reloj - v.rt > .5; v.rt = reloj;
  const mios = L.naves.filter((n) => !n.fuera).map((n) => Object.assign(v.esc[n.k], { n }));
  for (const e of mios) { // los destructores siguen al portaviones cada uno a su aire
    if (e.n.hp <= 0 && e.hundeT === undefined) { e.hundeT = reloj; } if (e.hundeT !== undefined && !nuevo) continue; // el que se hunde se queda atrás
    e.fuegos = e.n.hp < e.n.max * .45 ? [[0, 0], [-22, 8]] : e.n.hp < e.n.max ? [[0, 0]] : [];
    let { x: tx, y: ty } = puesto(L, e.k); if (tierra(tx, ty, 14)) { tx = x + (tx - x) * .55; ty = y + (ty - y) * .55; }
    if (nuevo) { e.px = tx; e.py = ty; } const a = 1 - Math.exp(-dt * 1.3); e.px += (tx - e.px) * a; e.py += (ty - e.py) * a;
  }
  const t = [[v.cv, x, y, L.rb], ...mios.map((e) => [e, e.px, e.py, e.sp > 6 ? undefined : L.rb])].sort((a, b) => a[2] - b[2]);
  for (const [b, bx, by, rb] of t) barcoEn(g, b, bx, by, ES, rb);
  for (const e of mios) if (e.n.hp > 0 && e.n.hp < e.n.max) vida(g, e.px, e.py + 19, e.n.hp / e.n.max, 28, i);
  if (L.cv.hp > 0 && L.cv.hp < L.cv.max) vida(g, x, y + 27, L.cv.hp / L.cv.max, 46, i);
}
function vida(g, x, y, q, w = 28, i = 0) { g.fillStyle = "#0a1420cc"; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); g.fillStyle = i ? "#ff7a66" : q > .5 ? "#6fcf86" : "#ffd27a"; g.fillRect(x - w / 2, y, w * q, 3); }
function sumiEn(g, i, p) { barcoEn(g, humos[i].sum, p.x, p.y, ES, p.rb); }
function alaEn(g, i, p) { const b = humos[i].ala; b.fuegos = p.hp < p.max * .67 ? [[0, 0]] : []; barcoEn(g, b, p.x, p.y, ES, p.rb); }
function ceboEn(g, i, p) { const b = humos[i].cebo; b.fuegos = p.hp < p.max * .67 ? [[0, 0], [-20, 8]] : p.hp < p.max ? [[0, 0]] : []; barcoEn(g, b, p.x, p.y, ES, p.rb); }
function submarinoEn(g, i, s, a) { const b = humos[i].subs[s.n]; b.alfa = a; barcoEn(g, b, s.x, s.y, ES, s.rb); }
const sitioEsc = (L, j, i) => { const v = vivas(L), n = v.length ? v[j % v.length] : L.naves[0]; if (!n || (!v.length && !L.cv?.cubierta)) return [L.x, L.y - 5]; const e = humos[i].esc[n.k]; return e.px !== undefined && reloj - humos[i].rt < .3 ? [e.px, e.py - 5] : (({ x, y }) => [x, y - 5])(puesto({ ...L, rb: L.rb ?? 0 }, n.k)); };

let OLAS = []; const siembra = () => { OLAS = Array.from({ length: 150 }, (_, j) => [azar(j) * 920, azar(j + 400) * 790, .5 + azar(j + 800)]).filter(([x, y]) => costa(x, y) > 26); };
function olas(g) { // crestas que nacen, corren un poco con el viento y se deshacen
  g.lineWidth = 1.3; for (const [x0, y0, v] of OLAS) { const u = calma ? .5 : (reloj * .16 * v + v * 7) % 1, a = Math.sin(u * Math.PI), x = x0 + u * 16, y = y0 + u * 5, l = 5 + v * 5; g.strokeStyle = `rgba(205,230,246,${.2 * a})`; g.beginPath(); g.moveTo(x - l, y + 1.5); g.quadraticCurveTo(x, y - 2.5, x + l, y + 1.5); g.stroke(); }
}

function dibuja() {
  const pend = [], letra = (...a) => pend.push(a); // los rótulos van los últimos, encima de todo y sin pisarse
  encaja(); const c = $("mar"), g = c.getContext("2d"), d = devicePixelRatio || 1, L = yo(), o = el(), todo = !!st.fin; T = st.t;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); sacude *= .9; const tx = calma ? 0 : Math.sin(reloj * 61) * sacude, ty = calma ? 0 : Math.cos(reloj * 53) * sacude; g.setTransform(d * k, 0, 0, d * k, d * (ox + tx), d * (oy + ty)); g.lineCap = "round";
  olas(g);
  for (const p of PASOS) letra(g, p.n, p.x + (p.x > 700 ? 20 : 0), p.y + 34, "#ffffff88", 11);
  // hasta dónde ves y hasta dónde te oyen
  if (!todo && enMarcha) {
    if (L.radar) { aro(g, L.x, L.y, R.radar, "#ffffff40"); aro(g, L.x, L.y, R.oye, "#ff9a8a44", [4, 9]); }
    if (L.cebo) { aro(g, L.cebo.x, L.cebo.y, R.radar, "#ffffff2e"); aro(g, L.cebo.x, L.cebo.y, R.oye, "#ffd27a44", [4, 9]); }
    if (sel === "grupo") aro(g, L.x, L.y, R.alcance, "#d9a44133", [14, 8]);
  }
  for (const [id, p] of [["grupo", L], ["cebo", L.cebo], ["ala", L.ala], ["sum", L.sum], ...L.subs.map((s) => ["sub", s.vivo && s])]) if (p?.dest && !todo && (id === "sub" ? p.orden === "emboscar" || (sel === id && enMarcha) : id === sel && !presaDe(id))) {
    g.strokeStyle = "#ffffff66"; g.lineWidth = 1.4; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.dest.x, p.dest.y); g.stroke(); g.setLineDash([]); aro(g, p.dest.x, p.dest.y, 5, "#ffffffaa");
  }
  if (!todo && enMarcha) {
    const u = sel === "grupo" ? L : sel === "sub" ? L.subs.find((s) => s.vivo) : L[sel];
    if (u) { g.strokeStyle = "#ffd27a"; g.lineWidth = 1.8; g.setLineDash([9, 7]); g.lineDashOffset = -reloj * 9; g.beginPath(); const w = sel === "grupo" ? 58 : 38; g.ellipse(u.x, u.y, w, w * .7, 0, 0, 7); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
    for (const [id, p] of [["grupo", L], ["ala", L.ala], ["sub", L.subs.find((s) => s.vivo)]]) { const c = p && L.con[presaDe(id)]; if (!c) continue; g.strokeStyle = "#ff8a78aa"; g.lineWidth = 1.8; g.setLineDash([3, 7]); g.lineDashOffset = -reloj * 22; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(c.x, c.y); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
    if (L.golpe?.va) aro(g, L.golpe.ax, L.golpe.ay, 24 + 3 * Math.sin(reloj * 6), "#ffd27a", [6, 5], 2);
    if (conCaza) for (const c of Object.values(L.con)) aro(g, c.x, c.y, 40 + 3 * Math.sin(reloj * 5), alcanzan(c) ? "#ffd27a" : "#ffffff44", [], 2.2);
    if (encima?.c) aro(g, encima.c.x, encima.c.y, 46, "#ff8a78", [], 2.2);
  }
  restos(g, letra);
  // los míos
  for (const s of L.subs) if (s.vivo) { submarinoEn(g, 0, s, .92); if (!s.n || Math.hypot(s.x - L.subs[0].x, s.y - L.subs[0].y) > 60) letra(g, "Submarino", s.x, s.y + 27, sel === "sub" ? "#ffd27a" : "#cfe3ff", 11); }
  if (L.sum) { if (!todo && enMarcha) aro(g, L.sum.x, L.sum.y, R.junto, L.cargando ? "#a8e6b4aa" : "#a8e6b433", [3, 7]); sumiEn(g, 0, L.sum); letra(g, "Suministros", L.sum.x, L.sum.y - 20, sel === "sum" ? "#ffd27a" : "#cfe3ffbb", 10); if (L.sum.hp < L.sum.max) vida(g, L.sum.x, L.sum.y + 17, L.sum.hp / L.sum.max); }
  if (L.ala) { alaEn(g, 0, L.ala); letra(g, "Segundo grupo", L.ala.x, L.ala.y + 31, sel === "ala" ? "#ffd27a" : "#cfe3ff", 11); }
  if (L.cebo) { ceboEn(g, 0, L.cebo); letra(g, "Señuelo", L.cebo.x, L.cebo.y + 31, sel === "cebo" ? "#ffd27a" : "#cfe3ff", 11); }
  flota(g, 0, L.x, L.y); if (L.cv.hp > 0 || L.esc) letra(g, "Tu flota", L.x, bajo(L), sel === "grupo" ? "#ffd27a" : "#cfe3ff");
  // el enemigo: solo lo que sabes de él
  if (todo) {
    flota(g, 1, o.x, o.y); if (o.cv.hp > 0 || o.esc) letra(g, "Flota enemiga", o.x, bajo(o), "#ffb3a6");
    if (o.cebo) { ceboEn(g, 1, o.cebo); letra(g, "Su señuelo", o.cebo.x, o.cebo.y + 31, "#ffb3a6", 11); }
    for (const s of o.subs) if (s.vivo) { submarinoEn(g, 1, s, 1); letra(g, "Su submarino", s.x, s.y + 27, "#ffb3a6", 11); }
    if (o.sum) { sumiEn(g, 1, o.sum); letra(g, "Suministros", o.sum.x, o.sum.y - 20, "#ffb3a6", 10); }
    if (o.ala) { alaEn(g, 1, o.ala); letra(g, "Segundo grupo", o.ala.x, o.ala.y + 31, "#ffb3a6", 11); }
  } else {
    const marcado = apuntado();
    for (const q of Object.values(L.con)) {
      const real = q.id === "grupo" ? o : o[q.id], claro = q.vivo && q.ve === 2 && q.tipo !== "?";
      if (claro && real) { if (q.id === "grupo") flota(g, 1, real.x, real.y); else if (q.id === "sum") sumiEn(g, 1, real); else if (q.id === "ala") alaEn(g, 1, real); else ceboEn(g, 1, real); }
      else {
        g.globalAlpha = q.vivo ? 1 : Math.max(.35, 1 - Math.max(0, q.r - 40) / 75); const u = q.vivo ? .16 + .08 * Math.sin(reloj * 4) : .1; g.fillStyle = `rgba(224,85,69,${u})`; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill();
        aro(g, q.x, q.y, q.r, q.vivo ? "#ff8a78" : "#ff8a7899", q.vivo ? [] : [6, 6], 2); g.globalAlpha = 1; letra(g, q.tipo === "?" ? "?" : q.tipo === "cebo" ? "×" : "!", q.x, q.y + 7, "#ffd9d2", 21);
      }
      const y = (claro && q.id === "grupo" ? bajo(real) : q.y + (claro ? 31 : q.r + 15)); letra(g, dice(nombre(q)), q.x, y, "#ffb3a6"); letra(g, hace(q), q.x, y + 14 / k, "#ffffffb0", 10.5);
      if (q === marcado && enMarcha) { const r = Math.max(30, q.r + 7), v = 4; g.strokeStyle = "#ffd27a"; g.lineWidth = 2.4; for (let a = 0; a < 4; a++) { g.beginPath(); g.arc(q.x, q.y, r + v * Math.sin(reloj * 3) * .5, a * Math.PI / 2 + .55, a * Math.PI / 2 + 1.02); g.stroke(); } }
    }
    for (const s of o.subs) if (s.vivo && s.oidoPor) { submarinoEn(g, 1, s, .85); aro(g, s.x, s.y, 28 + 3 * Math.sin(reloj * 5), "#ff8a78"); letra(g, "Submarino enemigo", s.x, s.y + 42, "#ffb3a6", 11); }
  }
  for (const [i, F] of st.L.entries()) { const v = F.avion.vuelo, im = v && img(F.F.espia); if (!v || !im.complete || (i && !todo && Math.min(Math.hypot(v.x - L.x, v.y - L.y), L.cebo ? Math.hypot(v.x - L.cebo.x, v.y - L.cebo.y) : 1e9) > 200)) continue; aro(g, v.x, v.y, F.F.ojo, i ? "#ff8a7844" : "#ffffff55"); g.save(); g.translate(v.x, v.y); g.rotate((v.rumbo || 0) + Math.PI / 2); g.drawImage(im, -24, -24, 48, 48); g.restore(); }
  for (const [i, F] of st.L.entries()) { // los §C en ataque
    const v = F.golpe, im = v && img(F.F.caza); if (!v || !im.complete || (i && !todo && Math.min(...[L, L.cebo, L.ala].filter(Boolean).map((p) => Math.hypot(v.x - p.x, v.y - p.y))) > 230)) continue;
    for (const [dx, dy] of [[0, 0], [-20, 15], [-20, -15]]) { g.save(); g.translate(v.x, v.y); g.rotate(v.rumbo); g.translate(dx, dy); g.rotate(Math.PI / 2); g.drawImage(im, -13, -13, 26, 26); g.restore(); }
  }
  for (const s of st.sucesos) if (s.clase === "torpedo") dibujaTorpedo(g, s);
    else if (s.clase === "guardia" && T - s.t < 3.4 && (s.i === 0 || todo || Math.hypot(s.x - L.x, s.y - L.y) < 230)) { // los cazas de guardia salen a su encuentro
      const B = st.L[s.i], im = img(B.F.caza), lugar = (u) => curva([B.x, B.y], [s.x + 40, s.y - 60], [B.x, B.y], u), u = (T - s.t) / 3.4, [x, y] = lugar(u), [x1, y1] = lugar(Math.min(1, u + .02)); if (!im.complete) continue;
      for (const l of [-13, 13]) { g.save(); g.translate(x, y); g.rotate(Math.atan2(y1 - y, x1 - x) + Math.PI / 2); g.drawImage(im, l - 12, -12, 24, 24); g.restore(); }
      if (u < .35) aro(g, s.x, s.y, 14 + u * 60, `rgba(255,232,140,${.8 - u * 2.2})`);
    }
  for (const s of st.salvas) if (!s.hecha || T - s.hecha < 2.5) misiles(g, s);
  if (marca && reloj - marca.t < .6) { const e = (reloj - marca.t) / .6; aro(g, marca.x, marca.y, marca.mal ? 44 - e * 26 : 4 + e * 20, `rgba(${marca.mal ? "255,138,120" : "255,255,255"},${1 - e})`, [], 2); }
  const cajas = [];
  for (const [, t, x, y0, col, n = 12] of pend) {
    if (n > 20) { escribe(g, t, x, y0, col, n); continue; }
    g.font = `600 ${n / k}px system-ui, sans-serif`; const w = g.measureText(t).width / 2 + 3, h = (n + 1) / k; let y = y0;
    for (let v = 0, c; v < 6 && (c = cajas.find((c) => Math.abs(c.x - x) < c.w + w && Math.abs(c.y - y) < Math.max(c.h, h))); v++) y = c.y + Math.max(c.h, h);
    cajas.push({ x, y, w, h }); escribe(g, t, x, y, col, n);
  }
}
function dibujaTorpedo(g, s, z = 1) {
  if (T < s.t || T - s.t > 2.4) return;
  for (let j = 0; j < 3; j++) {
    const e = Math.min(1, (T - s.t) / .9 - j * .08), off = (j - 1) * 9 * z, q = (u) => [s.x0 + (s.x - s.x0) * u, s.y0 + (s.y - s.y0) * u + off]; if (e <= 0) continue;
    g.strokeStyle = `rgba(235,246,255,${.8 * (1 - (T - s.t) / 2.4)})`; g.lineWidth = 3 * z; g.beginPath(); g.moveTo(...q(0)); g.lineTo(...q(e)); g.stroke();
    const f = (T - s.t - 1) / 1.4; if (j < s.n && f > 0 && f < 1) { pon(g, ESPUMA, s.x + off * 2, s.y + off - 26 * z * Math.sin(f * 3.1), (20 + f * 10) * z, 1 - f); pon(g, FUEGO, s.x + off * 2, s.y + off, 18 * z * (1 - f), 1 - f); }
  }
}
function estalla(g, r, x, y, t, z = 1) {
  const e = t / (r === "da" ? 1.1 : .7), w = (r === "da" ? 1.5 : 1) * z; if (e >= 1) return;
  if (r === "agua") for (let j = -1; j < 2; j++) pon(g, ESPUMA, x + j * 4 * z, y - Math.sin(e * 3.1) * (18 - Math.abs(j) * 7) * z, (6 + e * 5) * z, .9 * (1 - e));
  else { pon(g, r === "da" ? NEGRO : HUMO, x + e * 5 * z, y - e * 12 * z, (6 + e * 13) * w, .65 * (1 - e)); pon(g, FUEGO, x, y, (6 + e * 9) * w, 1.2 * (1 - e)); pon(g, LUZ, x, y, 9 * w, 1 - e * 2.6); }
}
// Cada barco tira el suyo: en un mismo grupo puede ir un Harpoon junto a un NSM
function armaDe(L, s, m) {
  if (s.aire) return proyectilDe(L.F.misilAire, L.F.caza);
  const v = vivas(L), n = v.length ? v[m.k % v.length] : null, id = n?.misil || L.F.misil;
  return proyectilDe(id, n?.misil ? n.tipo : L.F.cv.tipo);
}
function misiles(g, s) {
  const de = st.L[s.i], a = st.L[1 - s.i], L = yo();
  for (const m of s.misiles) {
    if (T < m.sale) continue;
    m.o ||= s.aire || m.ala ? [m.ox, m.oy] : sitioEsc({ naves: de.naves, cv: de.cv, rb: de.rb, x: m.ox, y: m.oy }, m.k, s.i);
    const eb = m.nave && humos[1 - s.i].esc[m.nave.k]; if (eb && !m.hecho && reloj - humos[1 - s.i].rt < .3 && eb.px !== undefined) { m.x = eb.px; m.y = eb.py; }
    const tx = m.x ?? s.ax + (azar(m.k + 3) - .5) * 26, ty = m.y ?? s.ay + (azar(m.k + 8) - .5) * 18; m.ex = m.ex === undefined ? tx : m.ex + (tx - m.ex) * .12; m.ey = m.ey === undefined ? ty : m.ey + (ty - m.ey) * .12;
    const b = [m.ex, m.ey], dx = b[0] - m.o[0], dy = b[1] - m.o[1], cu = (azar(m.k + s.t) - .5) * .5, ctl = [m.o[0] + dx * .45 - dy * cu, m.o[1] + dy * .45 + dx * cu - 34];
    const q = (t) => curva(m.o, ctl, b, Math.max(0, Math.min(1, (t - m.sale) / (m.llega - m.sale)))), fin = m.hecho || m.llega, p = q(Math.min(T, fin));
    if (s.i && !st.fin && !m.v) { const d = Math.min(Math.hypot(p[0] - L.x, p[1] - L.y), L.cebo ? Math.hypot(p[0] - L.cebo.x, p[1] - L.cebo.y) : 1e9); if (d > 235 && T - m.sale > .9) continue; if (T - m.sale > .9) m.v = T; }
    cinta(g, q, Math.max(m.sale, m.v || 0), fin, 2, 5.5, .85, 14);
    if (m.sam) { const t0 = m.llega - 1.1, tc = m.r === "sam" ? m.hecho || m.llega - .45 : m.llega - .5, h = q(tc), u = m.id === "ala" && a.ala ? [a.ala.x, a.ala.y - 5] : sitioEsc(a, m.k, 1 - s.i), z = (t) => { const e = Math.max(0, Math.min(1, (t - t0) / (tc - t0))); return curva(u, [u[0], Math.min(u[1], h[1]) - 30], h, e); }; cinta(g, z, t0, tc, .8, 3.4, .8, 9); if (T > t0 && T < tc) proyectil(g, antiaereoDe((vivas(a)[m.k % (vivas(a).length || 1)] || a.F.cv).tipo), z, T, 11); }
    if (T < fin) { proyectil(g, m.arma ||= armaDe(de, s, m), q, T, 25); if (m.r === "canon" && T > m.llega - .7) { g.strokeStyle = "#ffe88c"; g.lineWidth = 1.3; for (let j = 0; j < 3; j++) { const e = (reloj * 5 + j / 3) % 1; g.beginPath(); g.moveTo(b[0] + (p[0] - b[0]) * e, b[1] + (p[1] - b[1]) * e); g.lineTo(b[0] + (p[0] - b[0]) * Math.min(1, e + .15), b[1] + (p[1] - b[1]) * Math.min(1, e + .15)); g.stroke(); } } }
    else estalla(g, m.r, ...q(fin), T - fin);
  }
}
// ---- Mini vídeos: cada plan, contado en tres frases ----
// Guiones de 9 s en un mar de 292 × 150. Enseñan lo que hace el plan, no quién gana.
const DUR = 9, VW = 292, VH = 150;
const lleva = (p, t) => { let a = p[0]; for (const b of p) { if (b[0] > t) { const u = (t - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; } a = b; } return [a[1], a[2]]; };
const G0 = [[0, 62, 70], [9, 74, 70]], H0 = [[0, 236, 76], [9, 224, 76]];
const mio = (p = G0, n = 3) => ({ q: "flota", i: 0, n, p }), suyo = (p = H0, n = 3) => ({ q: "flota", i: 1, n, p });
const sub = (p, i = 0) => ({ q: "sub", i, p }), uno = (p, i = 0, txt) => ({ q: "uno", i, p, txt }), avion = (p, i = 0) => ({ q: "avion", i, p });
const tiro = (t, de, a, T = 1.8, n = 5, r = "da", i = 0) => ({ q: "tiro", t, de, a, T, n, r, i }), torp = (t, de, a) => ({ q: "torp", t, de, a });
const onda = (t, f, p, r, col) => ({ q: "onda", t, f, p, r, col }), sumi = (p, f = 99) => ({ q: "sumi", i: 1, p, f });
const ROJO = "255,138,120", CLARO = "255,255,255", AMAR = "255,210,122", CEBO = [[0, 70, 100], [3, 118, 108], [9, 122, 108]];
const VIDEOS = {
  silencio: { txt: ["Apagas el radar y escuchas", "Su radar te dice dónde está", "Disparas y te mueves de sitio"], v: [onda(0, 6, H0, 190, ROJO), mio([[0, 60, 92], [5.6, 66, 88], [9, 78, 42]]), suyo(), sub([[0, 104, 118], [9, 178, 112]]), tiro(4.2, [70, 88], [230, 76], 2)] },
  muro: { txt: ["Todos juntos y radar encendido", "Ves llegar los misiles de lejos", "Tus antiaéreos aciertan más"], v: [onda(0, 9, G0, 120, CLARO), mio(), suyo(), sub([[0, 40, 112], [9, 52, 112]]), tiro(3.2, [230, 74], [82, 68], 3, 6, "sam", 1)] },
  cebo: { txt: ["Un destructor finge ser el portaviones", "Atrae los disparos hacia él", "Tu submarino espera donde pasarán"], v: [mio([[0, 44, 40], [9, 48, 40]], 2), uno(CEBO, 0, "Señuelo"), onda(.5, 6.5, CEBO, 95, AMAR), suyo([[0, 244, 50], [4, 236, 54], [9, 196, 62]]), tiro(3.2, [234, 54], [124, 106], 1.8, 5, "da", 1), sub([[0, 178, 104], [9, 178, 104]]), torp(7, [178, 104], [198, 66])] },
  aire: { txt: ["Tu portaviones se queda lejos", "Los §C vuelan hasta el blanco", "Sueltan sus misiles y vuelven"], v: [mio([[0, 46, 84], [9, 46, 84]]), suyo(), ...[0, 1, 2].map((k) => avion([[1.2 + k * .15, 52, 80], [4.6 + k * .15, 172, 44 + k * 22], [5.2 + k * .15, 176, 30 + k * 22], [8.8, 52, 80]])), tiro(4.7, [176, 62], [228, 76], 1.2, 5)] },
  pinza: { txt: ["La flota se parte en dos", "Cada mitad se coloca a un lado", "Disparan a la vez desde los dos"], v: [mio([[0, 50, 76], [4.5, 92, 34], [9, 92, 34]], 2), uno([[0, 66, 96], [4.5, 110, 116], [9, 110, 116]]), suyo([[0, 236, 78], [9, 230, 78]]), tiro(5, [98, 34], [230, 74], 1.9, 5), tiro(5, [114, 114], [230, 80], 1.9, 5)] },
  manada: { txt: ["Sales con 2 submarinos", "Los dos cazan en silencio", "Atacan juntos, por dos lados"], v: [mio([[0, 46, 76], [9, 50, 76]], 2), suyo([[0, 236, 76], [9, 232, 76]]), sub([[0, 84, 48], [6, 194, 34], [9, 194, 34]]), sub([[0, 84, 108], [6, 192, 114], [9, 192, 114]]), torp(6.3, [194, 34], [228, 70]), torp(6.5, [192, 114], [228, 82])] },
  retirada: { txt: ["Disparas y te das la vuelta", "Creen que huyes y te persiguen", "Pasan por encima de tu submarino"], v: [mio([[0, 128, 62], [2.4, 134, 62], [6.5, 46, 72], [9, 44, 72]]), tiro(1, [138, 60], [240, 74], 1.5, 4, "agua"), suyo([[0, 250, 76], [3, 246, 76], [7.4, 150, 76], [9, 144, 76]]), sub([[0, 128, 112], [9, 128, 112]]), torp(7.3, [128, 112], [148, 80])] },
  bloqueo: { txt: ["Su barco de suministros va detrás", "Tu submarino da un rodeo y lo hunde", "Sin él, no reponen antiaéreos"], v: [mio([[0, 46, 70], [9, 48, 70]]), suyo([[0, 192, 60], [9, 188, 60]], 2), sumi([[0, 260, 88], [9, 258, 88]], 7), sub([[0, 78, 112], [5.6, 216, 114], [9, 210, 114]]), torp(6, [216, 114], [256, 90])] },
};
function guionPropio(o) { // "A tu gusto" se cuenta solo, con lo que hayas elegido
  const finge = o.mov === "finge", dos = o.manada, n = 3 - (dos ? 1 : 0) - (o.flota === "junta" ? 0 : 1), v = [], h = [[0, 238, 72], [9, finge ? 172 : 228, 72]];
  const g = finge ? [[0, 100, 62], [3, 104, 62], [7, 46, 72], [9, 46, 72]] : o.mov === "avanza" ? [[0, 46, 70], [9, 104, 70]] : [[0, 52, 70], [9, 64, 70]];
  if (o.radar) v.push(onda(0, 9, g, 110, CLARO));
  v.push(mio(g, n), suyo(h));
  if (o.flota === "cebo") v.push(uno(CEBO, 0, "Señuelo"), onda(0, 9, CEBO, 80, AMAR));
  if (o.flota === "pinza") v.push(uno([[0, 66, 100], [4.5, 128, 116], [9, 132, 116]]), tiro(5.4, [134, 114], [230, 74], 1.6, 4));
  if (o.aire === "ataque") v.push(...[0, 1].map((k) => avion([[1 + k * .2, 60, 66], [4 + k * .2, 178, 40 + k * 30], [4.6 + k * .2, 180, 28 + k * 30], [8.4, 60, 66]])), tiro(4.2, [180, 48], [230, 70], 1.2, 4));
  else v.push(tiro(finge ? 1 : 5.4, [finge ? 108 : g.at(-1)[1] + 6, 66], [230, 72], 1.8, 5));
  const s = { emboscar: [[0, 170, 110], [9, 170, 110]], cazar: [[0, 84, 112], [7, 200, 106], [9, 200, 106]], escoltar: g.map(([t, x, y]) => [t, x - 18, y + 40]), bloquear: [[0, 84, 112], [6, 224, 114], [9, 224, 114]] }[o.sub];
  for (let k = 0; k < (dos ? 2 : 1); k++) v.push(sub(s.map(([t, x, y]) => [t, x + k * 16, y - (o.sub === "cazar" ? k * 74 : k * 12)])));
  if (o.sub === "bloquear") v.push(sumi([[0, 264, 92], [9, 262, 92]]));
  const S1 = { emboscar: ["El submarino espera escondido", "Los submarinos esperan escondidos"], cazar: ["El submarino sale a cazar", "Los submarinos salen a cazar"], escoltar: ["El submarino te protege", "Los submarinos te protegen"], bloquear: ["El submarino busca sus suministros", "Los submarinos buscan sus suministros"] };
  return { v, txt: [
    { avanza: "Avanzas hacia ellos", distancia: "Guardas la distancia", finge: "Disparas y finges huir" }[o.mov] + (o.radar ? ", radar encendido" : ", en silencio"),
    { junta: "Tu flota va junta", cebo: "Un destructor hace de señuelo", pinza: "Partes la flota en dos" }[o.flota] + (o.aire === "ataque" ? " y atacan los §C" : ""),
    S1[o.sub][dos ? 1 : 0]] };
}
let videoDe = "", videoT0 = 0, guion;
function pintaVideo() {
  const c = $("video"); if (!c || enMarcha) return;
  const id = PLANES[plan] ? plan : JSON.stringify({ ...propio(), nombre: "" }); if (id !== videoDe) { videoDe = id; videoT0 = reloj; guion = VIDEOS[plan] || guionPropio(propio()); }
  const V = guion, t = calma ? 6 : (reloj - videoT0) % (DUR + .8), g = c.getContext("2d"), e = c.width / VW, antesT = T; T = t;
  g.setTransform(e, 0, 0, e, 0, 0); const f = g.createLinearGradient(0, 0, 0, VH); f.addColorStop(0, "#3a73a0"); f.addColorStop(1, "#234e72"); g.fillStyle = f; g.fillRect(0, 0, VW, VH);
  g.strokeStyle = "#d6eaf822"; g.lineWidth = .8; for (let j = 0; j < 40; j++) { const x = (azar(j) * VW - t * 2 + VW) % VW, y = azar(j + 90) * VH; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 5, y - 2, x + 10, y); g.stroke(); }
  for (const a of V.v) if (a.q === "onda" && t > a.t && t < a.f) { const [x, y] = lleva(a.p, t); for (let j = 0; j < 3; j++) { const u = (t * .45 + j / 3) % 1; aro(g, x, y, u * a.r, `rgba(${a.col},${.55 * (1 - u)})`, [], 1.5); } }
  const dan = (i, x, y) => V.v.some((s) => s.a && Math.hypot(s.a[0] - x, s.a[1] - y) < 26 && (s.q === "torp" ? i === 1 && t > s.t + 1 : s.r === "da" && s.i !== i && t > s.t + s.T));
  for (const a of V.v) {
    if (a.q === "flota") {
      const [x, y] = lleva(a.p, t);
      a.b ||= [{ t: DE(a.i)[0], i: a.i, cv: true, hp: 1, x: 0, y: 0 }, ...SITIOS.slice(0, a.n).map((_, k) => ({ t: DE(a.i)[1], i: a.i, hp: 1, k, ...puesto({ x: 0, y: 0, rb: a.i ? Math.PI + .1 : -.1 }, k, .56) }))].sort((p, q) => p.y - q.y);
      for (const n of a.b) { if (n.cv) n.fuegos = dan(a.i, x, y) ? [[0, 0], [-34, 14]] : []; barcoEn(g, n, x + n.x, y + n.y, .25); }
    }
    if (a.q === "uno") { const [x, y] = lleva(a.p, t); a.b ||= { t: DE(a.i)[1], i: a.i, hp: 1 }; a.b.fuegos = dan(a.i, x, y) ? [[0, 0]] : []; barcoEn(g, a.b, x, y, .28); if (a.txt) escribe(g, a.txt, x, y - 14, "#ffd27a", 9.5, 1); }
    if (a.q === "sub") { const [x, y] = lleva(a.p, t); a.b ||= { t: DE(a.i)[2], i: a.i, hp: 1, z: 128, alfa: .92 }; barcoEn(g, a.b, x, y, .25); }
    if (a.q === "sumi") { const [x, y] = lleva(a.p, t), h = Math.max(0, (t - a.f) / 1.6); a.b ||= { t: "ori-2-suministro", i: 1, hp: 1, z: 144 }; if (h < 1) { a.b.alfa = 1 - h; barcoEn(g, a.b, x, y + h * 6, .25); if (h) pon(g, FUEGO, x, y, 13, 1 - h); } }
    if (a.q === "avion" && t > a.p[0][0] && t < a.p.at(-1)[0]) { const [x, y] = lleva(a.p, t), [x1, y1] = lleva(a.p, t + .05), im = img(DE(a.i)[5]); if (im.complete) { g.save(); g.translate(x, y); g.rotate(Math.atan2(y1 - y, x1 - x) + Math.PI / 2); g.drawImage(im, -10, -10, 20, 20); g.restore(); } }
  }
  for (const a of V.v) {
    if (a.q === "torp") dibujaTorpedo(g, { t: a.t, x0: a.de[0], y0: a.de[1], x: a.a[0], y: a.a[1], n: 3 }, .55);
    if (a.q === "tiro") for (let j = 0; j < a.n; j++) {
      const para = a.r === "sam" && j !== 2, k = para ? .62 + azar(j) * .16 : 1, t0 = a.t + j * .1, fin = t0 + a.T * k; if (t < t0) continue;
      const b = [a.a[0] + (azar(j + 4) - .5) * 14, a.a[1] + (azar(j + 9) - .5) * 9 + (a.r === "agua" ? 26 : 0)], dx = b[0] - a.de[0], dy = b[1] - a.de[1], w = (azar(j + 2) - .5) * .4, ctl = [a.de[0] + dx * .45 - dy * w, a.de[1] + dy * .45 + dx * w - 22];
      const q = (u) => curva(a.de, ctl, b, Math.max(0, Math.min(1, (u - t0) / a.T)));
      cinta(g, q, t0, fin, 1.5, 4, .9, 12); if (t < fin) proyectil(g, proyectilDe(DE(a.i)[4], DE(a.i)[1]), q, t, 12);
      if (para) { const h = q(fin), z = (u) => curva([a.a[0], a.a[1]], [a.a[0] + 8, h[1] - 26], h, Math.max(0, Math.min(1, (u - fin + .9) / .9))); cinta(g, z, fin - .9, fin, .8, 2.6, .8, 8); }
      if (t >= fin) estalla(g, para ? "sam" : a.r === "agua" ? "agua" : "da", ...q(fin), t - fin, .62);
    }
  }
  if (t > DUR) { g.fillStyle = `rgba(18,34,50,${Math.min(1, (t - DUR) * 1.4)})`; g.fillRect(0, 0, VW, VH); }
  T = antesT;
  const n = Math.min(2, Math.floor(t / (DUR / 3))), s = $("subtitulo"), v = dice(V.txt[n]); if (s.textContent !== v) s.textContent = v;
  $("avance").style.width = Math.min(100, t / DUR * 100) + "%";
}

// ---- A tu gusto ----
const OPCIONES = [
  ["mov", "Tu flota", [["distancia", "Guarda distancia"], ["avanza", "Avanza"], ["finge", "Finge huir"]]],
  ["flota", "Formación", [["junta", "Junta"], ["cebo", "Con señuelo"], ["pinza", "En dos grupos"]]],
  ["radar", "Radar", [[false, "Apagado"], [true, "Encendido"]]],
  ["aire", "§C", [["guardia", "Protegen la flota"], ["ataque", "Atacan primero"]]],
  ["sub", "Submarino", [["emboscar", "Embosca"], ["cazar", "Caza"], ["escoltar", "Protege"], ["bloquear", "Suministros"]]],
  ["manada", "Barcos que llevas", [[false, "3 destructores, 1 submarino"], [true, "2 destructores, 2 submarinos"]]],
];
let guardados = [], gusto = { nombre: "", radar: false, flota: "junta", sub: "cazar", aire: "guardia", mov: "distancia", manada: false };
const vale = (p) => p && typeof p.nombre === "string" && OPCIONES.every(([k, , v]) => v.some(([x]) => x === p[k]));
try { guardados = JSON.parse(localStorage.getItem("wardern-planes") || "[]").filter(vale).slice(0, 6); } catch { /* sin almacenamiento: los planes duran lo que la página */ }
const guarda = () => { try { localStorage.setItem("wardern-planes", JSON.stringify(guardados)); } catch { /* igual */ } };
const propio = () => { const p = (plan.startsWith("mio") && guardados[+plan.slice(3)]) || gusto, F = O.flotas?.[0]; return F ? { ...p, sub: F.subs.length ? p.sub : "escoltar", manada: p.manada && F.subs.length > 1, flota: puede("flota", p.flota) ? p.flota : "junta", aire: puede("aire", p.aire) ? p.aire : "guardia" } : p; };
const elegido = () => PLANES[plan] || { ...propio(), t: propio().nombre || "A tu gusto", s: plan === "gusto" ? "Decide cada cosa. El vídeo cambia contigo." : "Tu plan guardado." };
const limpio = (t) => String(t).replace(/[<>&"]/g, "").slice(0, 24);
const puede = (k, x) => { const F = O.flotas?.[0]; return !F || !((k === "flota" && x !== "junta" && F.naves.length < 2) || (k === "aire" && x === "ataque" && !F.ataque)); };
function editor() {
  return OPCIONES.filter(([k]) => !O.flotas || k !== "manada" || O.flotas[0].subs.length > 1).filter(([k]) => !O.flotas || k !== "sub" || O.flotas[0].subs.length).map(([k, t, v]) => O.flotas && k === "manada" ? ["manada", "Tus dos submarinos", [[false, "Uno va, otro protege"], [true, "Van juntos"]]] : [k, t, v]).map(([k, t, v]) => `<div class="op"><span>${t}</span><div>${v.map(([x, n], j) => `<button data-op="${k}" data-v="${j}" ${puede(k, x) ? "" : "disabled"} class="${gusto[k] === x ? "on" : ""}" aria-pressed="${gusto[k] === x}">${n}</button>`).join("")}</div></div>`).join("")
    + `<div class="guarda"><input id="nombre" maxlength="24" placeholder="Ponle nombre" aria-label="Nombre de tu plan" value="${limpio(gusto.nombre)}"><button class="btn" data-guarda>Guardar</button></div>`;
}
let antes = performance.now(), acum = 0;
function cuadro(ahora) {
  if (!abierta) return;
  const dt = Math.min(.1, (ahora - antes) / 1000); antes = ahora; reloj += dt;
  if (enMarcha && !pausa) { const f = st.fin; for (let v = rapido && !f ? 2 : 1; v--;) paso(st, f && !finVisto() ? dt * .4 : dt); if (!f && st.fin) { st.finR = reloj; if (!O.flotas) apunta(); cola = []; peso = 0; const g = st.fin.gana; voz(st.fin.por === "tiempo" ? "Se acabó el tiempo" : st.fin.por === "retirada" ? "Tu flota se retira" : g === 0 ? "¡El §B se hunde!" : "El §A se hunde", g === 0 ? BIEN : g === 1 ? MAL : ORO, 3); } if (yo().cebo) yo().hubo = true; for (; visto < st.sucesos.length; visto++) if (!f) cuenta(st.sucesos[visto]); if (!f && st.fin) $("ficha").scrollTop = 0; }
  if (cola.length && reloj - vozT > 1.9) { peso = 0; voz(...cola.shift()); }
  if (reloj > tv) { $("voz").style.opacity = 0; peso = 0; }
  $("pausado").hidden = !(pausa && enMarcha && !st.fin);
  if (enMarcha) { cargas(); if (!st.fin && !pausa) ensena(); }
  if (reloj - acum > .2 && !apretado) { acum = reloj; pinta(); }
  if (enMarcha) for (const s of st.salvas) for (const m of s.misiles) if (m.sam && !m.sale2) { m.sale2 = 1; play("sam", lado(st.L[1 - s.i].x)); } else if (m.hecho && !m.suena) { m.suena = 1; play(m.r === "da" && s.i === 1 && (m.id === "grupo" || !m.id) ? "casco" : { da: "impacto", agua: "agua", canon: "canon" }[m.r] || "derribo", lado(m.x)); }
  if (st.fin && !st.sono && enMarcha) { st.sono = 1; if (st.fin.por === "hundido") play("hundido"); if (st.fin.gana === 0) setTimeout(play, 1800, "sirena"); }
  oleaje(enMarcha && !pausa && !st.fin);
  dibuja(); pintaVideo(); requestAnimationFrame(cuadro);
}

// ---- Abrir y cerrar ----
const deSerie = () => ["cebo", "silencio", "pinza", "muro"].find((k) => !O.flotas || cabe(PLANES[k], O.flotas[0]));
// `sala`: { a, b, flotas, experto } de preparaSala (encuentro.js); sin ella, una batalla de práctica.
// `alCerrar(st)` recibe la batalla terminada, o null si el jugador se echó atrás antes de empezar.
export function abreSala(sala, alCerrar) {
  if (abierta) return; O = { ...sala, alCerrar }; abierta = true;
  raiz = Object.assign(document.createElement("div"), { id: "sala", innerHTML: `<canvas id="mar"></canvas><div id="voz" aria-live="polite"></div><div id="pausado" hidden>En pausa. Puedes dar órdenes con calma</div><div id="pista"></div><div id="ficha"></div>` });
  document.body.append(raiz); oye = new AbortController(); const { signal } = oye, mar = $("mar");
  $("ficha").addEventListener("click", pulsa);
  mar.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || !enMarcha || st.fin) { encima = null; return; } const h = encima = bajoDedo(...enMapa(e)); $("mar").style.cursor = conAvion ? "crosshair" : h ? "pointer" : "crosshair"; });
  mar.addEventListener("pointerleave", () => { encima = null; });
  mar.addEventListener("contextmenu", (e) => { e.preventDefault(); if (enMarcha) toca(...enMapa(e), true); }); // botón derecho: ordena siempre, nunca elige
  mar.addEventListener("click", (e) => toca(...enMapa(e)));
  addEventListener("pointerdown", (e) => { apretado = !!e.target.closest("#ficha"); }, { signal }); for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { apretado = false; }, { signal });
  addEventListener("keydown", (e) => {
  e.stopImmediatePropagation(); // debajo está el mapa, con sus propias teclas
  if (e.key === "Escape" && (conCaza || conAvion)) { conCaza = conAvion = false; pinta(true); } if (e.code === "Space" && enMarcha && !st.fin && !e.target.closest("button")) { e.preventDefault(); pausa = !pausa; pinta(true); } const b = { 1: "fuego", 2: "golpe", 3: "avion" }[e.key]; if (b && enMarcha && !st.fin && e.target.tagName !== "INPUT") raiz.querySelector(`[data-${b}]`)?.click(); }, { signal, capture: true });
  for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, unlockAudio, { signal, capture: true });
  ponMapa(sala?.a || [-90.8, 26.3], sala?.b || [-84.2, 24.1]); siembra(); medida = firma = videoDe = ""; rapido = false; ajusta();
  if (!PLANES[plan] ? plan !== "gusto" && !guardados[+plan.slice(3)] : O.flotas && !cabe(PLANES[plan], O.flotas[0])) plan = deSerie();
  empieza(); for (const L of st.L) { for (const t of [L.F.cv, ...L.F.naves, ...L.F.subs, L.F.sum]) if (t) { img(t.tipo); lamina(t.tipo); } for (const t of [L.F.caza, L.F.espia]) if (t) img(t); for (const t of [L.F.misil && proyectilDe(L.F.misil, L.F.cv.tipo), L.F.misilAire, ...L.F.naves.flatMap((x) => [antiaereoDe(x.tipo), x.misil && proyectilDe(x.misil, x.tipo)])]) if (t) misil(t); }
  for (const i of [0, 1]) DE(i).slice(0, 3).forEach(lamina);
  antes = performance.now(); requestAnimationFrame(cuadro);
}
function cierra(fin) { const { alCerrar } = O; abierta = false; oye.abort(); oleaje(false); raiz.remove(); alCerrar?.(fin); }

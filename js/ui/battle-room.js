// Sala de combate (docs/NAVAL.md §Sala de combate): mientras una salva antibuque vuela
// hacia tu flota, o la tuya hacia la suya, ocupa el sitio de la ficha y la enseña.
//
// No decide nada. En el aire enseña los misiles que hay en state.missiles; al llegar,
// reproduce el parte del motor (state.partes, naval-battle.js) misil a misil: cuál paró
// un antiaéreo, cuál el cañón y en qué barco dio cada uno de los demás.
import * as C from "../data/constants.js";
import { S, unitDef, isNaval, aBordo, atWar, maxHp } from "../engine/state.js";
import { seVe } from "../engine/sensors.js";
import { escudoListo } from "../engine/ship-missiles.js";
import { valor } from "../engine/naval-battle.js";
import { MISSILES } from "../data/missiles-data.js";
import { AIR_WEAPONS } from "../data/air-combat-data.js";
import { SPRITES } from "../data/sprites.js";
import { proyectilDe, antiaereoDe } from "../data/disparos-data.js";
import { spriteReady, flatReady } from "../render/sprite-cache.js";

const MIN_MISILES = 4;  // con menos no se abre sola: sería un sobresalto por cada caza
const MAX_BARCOS = 7;   // los que caben en la escena
const MAX_TRAZOS = 40;  // misiles dibujados; los que pasen de ahí cuentan igual
const SALIDA = 1.9;     // segundos del plano de tu grupo disparando
const LLEGADA = [1.5, 4.5]; // el primero y el último, desde que llega el parte
const CIERRE = 7;       // segundos con el resultado a la vista
const CERCA = 0.42;     // tramo del camino que se ve en vuelo; el resto es la llegada
const AN = 584, AL = 476;

const $ = (id) => document.getElementById(id);
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Azar repetible: la misma bocanada cae en el mismo sitio en todos los fotogramas
const azar = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const X = (x) => AN / 2 + x * 232;
const Y = (y) => AL / 2 - 8 + y * 190;

let sala = null;
let ultimoParte = 0;
let velocidad = 1;         // la de la partida: con ella avanza la cuenta atrás entre ticks
const cerradas = new Set(); // misiles de los ataques que el jugador ha cerrado
let cola = [];             // partes que llegan mientras se ve otro

// ---------- Qué ataque se enseña ----------

const antibuque = (m) => (m.air ? AIR_WEAPONS[m.weaponId]?.antibuque : MISSILES[m.weaponId]?.contra === "superficie");
const flotaEn = (state, pid, iso) => state.units.filter((x) => !x.dead && !x.embarked && x.pos === pid
  && atWar(state, iso, x.owner) && (isNaval(x.type) || aBordo(x)) && unitDef(x.type)?.category !== "submarino");

// Ataques en el aire que tocan al jugador. Lo que llega a la vez al mismo sitio es uno.
function ataques(state) {
  const por = new Map();
  for (const m of state.missiles || []) {
    if (!antibuque(m) || !(m.minutesLeft > 0)) continue;
    const mio = m.owner === state.player;
    if (!mio && !flotaEn(state, m.toId, m.owner).some((x) => x.owner === state.player)) continue;
    const k = `${m.owner}|${m.toId}|${Math.round((state.time + m.minutesLeft) / 5)}`;
    if (!por.has(k)) por.set(k, { owner: m.owner, mio, pid: m.toId, desde: m.oculto ? null : m.fromId, arma: proyectilDe(m.weaponId, m.tipo), armas: [], n: 0, ids: [], falta: Infinity, total: 1 });
    const g = por.get(k);
    g.n += m.air ? 1 : m.n || 1;
    for (let i = m.air ? 1 : m.n || 1; i > 0; i--) g.armas.push(proyectilDe(m.weaponId, m.tipo)); // cada barco y cada avión tira el suyo
    g.ids.push(m.id);
    g.falta = Math.min(g.falta, m.minutesLeft);
    g.total = Math.max(g.total, m.total || 1);
  }
  return [...por.values()];
}

// "Udaloy (Proy. 1155)" no cabe bajo un dibujo de 46 px: basta con "Udaloy"
const nombreDe = (b) => (unitDef(b.type)?.name || "").replace(/ \(.*|^USN?S /g, "");
const mismo = (a, b) => a.ids.some((id) => b.ids.includes(id));

// La llama la interfaz con cada refresco (4 veces por segundo).
export function actualizarSala(state) {
  velocidad = state.gameOver ? 0 : state.speed || 0;
  const vuelo = ataques(state);
  for (const p of state.partes || []) {
    if (p.id <= ultimoParte) continue;
    ultimoParte = p.id;
    if (p.ids.some((id) => cerradas.has(id))) continue;
    if (sala?.fase === "vuelo" && mismo(sala, p)) llegar(p);
    else if (p.tiros.length >= MIN_MISILES) cola.push(p);
  }
  if (sala?.fase === "vuelo") {
    const g = vuelo.find((x) => mismo(sala, x));
    if (g && sala.barcos.length && !sala.barcos.some((b) => state.units.some((u) => u.id === b.id && !u.dead))) {
      for (const id of g.ids) cerradas.add(id); // ya los hundió otro, por ejemplo la batalla que diriges tú
      cerrar();
    } else if (g) {
      Object.assign(sala, { n: g.n, ids: g.ids, pid: g.pid, real: g.falta, total: g.total });
      if (sala.falta - g.falta > 3 || g.falta - sala.falta > 0.5) sala.falta = g.falta;
      if (!sala.mio) sala.escudo = escudoListo(state, sala.pid, sala.owner);
      while (sala.misiles.length < Math.min(sala.n, MAX_TRAZOS)) sala.misiles.push(nuevoMisil());
    } else cerrar(); // paz, o la flota ya no estaba: el ataque se ha perdido
  }
  if (!sala) {
    cola = cola.filter((p) => state.time - p.t < 60);
    const p = cola.shift();
    if (p) {
      abrir(state, { ...p, mio: p.owner === state.player, n: p.tiros.length, falta: 0, total: 1 });
      llegar(p);
    } else {
      const g = vuelo.filter((x) => x.n >= MIN_MISILES && !x.ids.some((id) => cerradas.has(id))).sort((a, b) => a.falta - b.falta)[0];
      if (g) abrir(state, g);
    }
  }
}

// Partida nueva o cargada: nada de lo anterior se reproduce.
export function reiniciarSala(state) {
  cerrar();
  cola = [];
  cerradas.clear();
  ultimoParte = Math.max(0, ...(state?.partes || []).map((p) => p.id));
}

function cerrar() {
  sala = null;
  $("battle-room").classList.add("hidden");
  $("game-ui").classList.remove("sala-abierta");
}

// ---------- Abrir, llegar y terminar ----------

const ficha = (x) => ({ id: x.id, type: x.type, owner: x.owner, v: valor(x), hp: x.hp, max: maxHp(x.type) });

// Lo valioso en el centro y las escoltas alrededor, como navega un grupo
function colocar(barcos) {
  const centro = barcos.filter((b) => b.v), fuera = barcos.filter((b) => !b.v);
  if (!centro.length && fuera.length) centro.push(fuera.shift());
  centro.forEach((b, i) => { b.x = (i - (centro.length - 1) / 2) * 0.42; b.y = (i % 2) * 0.24 - (centro.length > 1 ? 0.12 : 0); });
  fuera.forEach((b, i) => {
    const a = -2.35 + (i / fuera.length) * Math.PI * 2;
    b.x = Math.cos(a) * 0.6; b.y = Math.sin(a) * 0.52;
  });
  return barcos;
}

// Los que se dibujan: primero lo valioso, luego lo tocado, luego lo grande
function elegir(barcos, tiros = []) {
  const golpes = (b) => tiros.filter((t) => t.r === "impacta" && t.a === b.id).length;
  return [...barcos].sort((a, b) => b.v - a.v || golpes(b) - golpes(a) || b.max - a.max).slice(0, MAX_BARCOS);
}

function abrir(state, g) {
  const misma = flotaEn(state, g.pid, g.owner).filter((x) => seVe(state, state.player, x)).map(ficha);
  // De qué lado vienen, tal como queda en el mapa. Si no se sabe quién tira, no se
  // insinúa: la escena los saca de un lado cualquiera y el texto no lo nombra.
  const a = S.provinces.get(g.desde), b = S.provinces.get(g.pid);
  const rumbo = a && b && g.desde !== g.pid ? Math.atan2(b.cy - a.cy, a.cx - b.cx) : azar(state.time) * 6.28;
  sala = {
    ...g, fase: "vuelo", real: g.falta, rumbo, t: 0, reloj: 0, chispas: [], misiles: [], der: 0, imp: 0, voz: 0, peso: 0,
    escudo: g.mio ? null : g.escudo ?? escudoListo(state, g.pid, g.owner), barcos: colocar(elegir(g.barcos ? g.barcos.map((x) => ({ ...x })) : misma)),
    mios: [],
  };
  if (g.mio && g.falta > 0) { // el plano de salida, con los barcos que disparan
    const ids = state.units.filter((x) => !x.dead && !x.embarked && x.owner === g.owner && x.pos === g.desde && isNaval(x.type) && unitDef(x.type)?.category !== "submarino");
    sala.mios = colocar(elegir(ids.map(ficha)));
  }
  for (let i = 0; i < Math.min(g.n, MAX_TRAZOS); i++) sala.misiles.push(nuevoMisil());
  pintar();
  di(g.mio ? "Misiles fuera" : g.desde ? "¡Misiles hacia tu flota!" : "¡Misiles! No se sabe de dónde vienen");
  let antes = performance.now();
  const yo = sala;
  requestAnimationFrame(function paso(ahora) {
    if (sala !== yo) return;
    const dt = Math.min(0.1, Math.max(0, (ahora - antes) / 1000));
    antes = ahora;
    avanzar(dt);
    if (sala === yo) requestAnimationFrame(paso);
  });
}

function nuevoMisil() {
  const id = (sala.serie = (sala.serie || 0) + 1);
  // Mientras vuela no se sabe a quién va: apunta al centro del grupo
  return { id, a: sala.rumbo + (azar(id * 3) - 0.5) * 1.3, retraso: azar(id * 7) * 0.05, u: 0, hacia: [azar(id) * 0.5 - 0.25, azar(id + 50) * 0.4 - 0.2] };
}

// Ha llegado: cada misil dibujado se queda con lo que le pasó a uno de verdad.
function llegar(p) {
  sala.fase = "llega";
  sala.tp = sala.t;
  sala.pid = p.pid;
  sala.n = p.tiros.length;
  sala.quedaEscudo = sala.escudo = p.escudo;
  const antes = new Map(sala.barcos.map((b) => [b.id, b]));
  const elegidos = elegir(p.barcos, p.tiros).map((b) => ({ ...b }));
  // Si son los mismos, cada uno sigue en su sitio
  if (elegidos.length === antes.size && elegidos.every((b) => antes.has(b.id))) {
    const orden = [...antes.keys()];
    elegidos.sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id));
    for (const b of elegidos) { b.x = antes.get(b.id).x; b.y = antes.get(b.id).y; }
  } else colocar(elegidos);
  sala.barcos = elegidos;
  sala.hundidos = [];
  while (sala.misiles.length < p.tiros.length) sala.misiles.push(nuevoMisil());
  sala.misiles.length = p.tiros.length;
  const u0 = sala.total > 1 || sala.falta ? CERCA : 0.1;
  sala.misiles.forEach((m, i) => {
    const t = p.tiros[i];
    m.u0 = m.u || u0;
    m.arma = t.p;
    m.llega = sala.tp + LLEGADA[0] + (LLEGADA[1] - LLEGADA[0]) * ((i + azar(m.id) * 0.6) / p.tiros.length);
    m.r = t.r === "derribado" ? "sam" : t.r;
    m.danio = t.danio;
    m.blanco = sala.barcos.find((b) => b.id === t.a) || null;
    const a = m.blanco || sala.barcos[i % Math.max(1, sala.barcos.length)] || { x: 0, y: 0 };
    m.va = [a.x, a.y];
    // Quién le tira antiaéreos y en qué punto del camino se cruzan
    m.de = (t.de || []).map((id) => sala.barcos.find((b) => b.id === id) || a);
    m.citas = m.de.map((_, k) => 0.62 + 0.12 * k + azar(m.id + k) * 0.08);
    m.fin = m.r === "sam" ? m.citas.at(-1) ?? 0.7 : m.r === "canon" ? 0.93 : 1;
  });
  pintar();
}

// Todo lo que depende del tiempo que pasa entre fotogramas
function avanzar(dt) {
  sala.t += dt;
  sala.reloj += dt;
  if (sala.fase === "vuelo") {
    // El motor avanza a saltos de 250 ms; aquí se rellena a su mismo ritmo
    const porSegundo = (C.MINUTES_PER_TICK_BASE * 1000 / C.TICK_MS) * velocidad;
    sala.falta = Math.max(0, Math.max(sala.real - porSegundo * 0.5, sala.falta - dt * porSegundo));
    const hecho = 1 - sala.falta / sala.total;
    for (const m of sala.misiles) m.u = Math.max(m.u, CERCA * Math.max(0, Math.min(1, hecho) - m.retraso));
  } else for (const m of sala.misiles) if (!m.hecho) {
    m.u = m.u0 + (1 - m.u0) * Math.min(1, (sala.t - sala.tp) / (m.llega - sala.tp));
    if (m.u >= m.fin) resolver(m);
  }
  if (sala.fase === "llega" && sala.misiles.every((m) => m.hecho)) terminar();
  if (sala.fase === "fin" && sala.t - sala.tf > CIERRE) { cerrar(); return; }
  dibujar();
}

function resolver(m) {
  m.hecho = true;
  m.tFin = sala.t;
  const [x, y] = ruta(m)(m.fin);
  sala.chispas.push({ x, y, t: sala.t, n: m.id, clase: m.r === "impacta" ? "da" : m.r === "falla" ? "agua" : "aire" });
  if (m.r !== "impacta") { if (m.r !== "falla") sala.der++; return; }
  sala.imp++;
  const b = m.blanco;
  if (!b || b.hp <= 0) return;
  const rota = (b.hp / b.max) * 100 < C.DECK_MIN_HP;
  b.hp -= m.danio || 0;
  (b.fuegos ||= []).push([x - X(b.x), y - Y(b.y)]);
  const mal = sala.mio ? "#ffd27a" : "#ff8a78";
  const nombre = nombreDe(b);
  if (b.hp <= 0) {
    b.hunde = sala.reloj;
    sala.hundidos.push(nombre);
    di(`¡${nombre} se hunde!`, 5, mal);
  } else if (unitDef(b.type)?.category === "portaviones" && !rota && (b.hp / b.max) * 100 < C.DECK_MIN_HP) {
    b.averia = "Cubierta dañada";
    di(sala.mio ? "¡Cubierta dañada! Se quedan sin aviones" : "¡Cubierta dañada! Te quedas sin aviones", 4, mal);
  }
  vidas(b);
}

function terminar() {
  sala.fase = "fin";
  sala.tf = sala.t;
  const n = sala.misiles.length;
  const parte = sala.mio
    ? `Han dado <b>${sala.imp} de ${n}</b>.${sala.der ? ` Su defensa ha parado ${sala.der}.` : ""} `
    : `Has parado <b>${sala.der} de ${n}</b>. ${sala.imp ? `${sala.imp === 1 ? "Ha dado 1" : `Han dado ${sala.imp}`}. ` : ""}`;
  $("br-parte").innerHTML = parte + (sala.hundidos.length ? `${sala.hundidos.length > 1 ? "Hundidos" : "Hundido"}: <b>${sala.hundidos.join(", ")}</b>.`
    : sala.mio ? "No se ha hundido ninguno." : "No has perdido ningún barco.");
}

// ---------- El panel ----------

function pintar() {
  const el = $("battle-room");
  const donde = S.provinces.get(sala.pid);
  const quien = sala.mio ? sala.barcos[0]?.owner : sala.owner;
  el.classList.remove("hidden");
  $("game-ui").classList.add("sala-abierta");
  el.innerHTML = `<div class="br-t"><strong id="br-titulo"></strong><span id="br-reloj"></span>
      <button id="br-cerrar" title="Cerrar y volver a la ficha" aria-label="Cerrar la sala de combate">✕</button></div>
    <div class="br-sub">${[quien && S.countries[quien]?.name, donde && !donde.isSea && donde.name].filter(Boolean).join(" · ")}</div>
    <div class="br-sala"><canvas id="br-mar" width="${AN}" height="${AL}"></canvas><div id="br-voz" aria-live="polite"></div></div>
    <div class="br-escudo" id="br-escudo"></div>
    <div class="br-cuenta"><div><b id="br-c1"></b>en el aire</div><div><b id="br-c2"></b>derribados</div><div><b id="br-c3"></b>impactos</div></div>
    <div class="br-parte" id="br-parte"></div>
    <div class="br-fila">${sala.barcos.map((b) => `<div class="br-barco" data-b="${b.id}"><canvas width="92" height="68" data-t="${b.type}"></canvas>
      <div class="br-n">${nombreDe(b)}</div><div class="br-vida"><i></i></div><em></em></div>`).join("")}</div>`;
  $("br-cerrar").addEventListener("click", () => { for (const id of sala?.ids || []) cerradas.add(id); cerrar(); });
  sala.barcos.forEach((b) => vidas(b, false));
  sala.escudoPintado = null;
  el.scrollTop = 0;
}

function vidas(b, golpe = true) {
  const el = $("battle-room").querySelector(`[data-b="${b.id}"]`);
  if (!el) return;
  const p = Math.max(0, b.hp / b.max) * 100;
  const v = el.querySelector("i");
  v.style.width = p + "%";
  v.style.background = p > 60 ? "var(--ok)" : p > 30 ? "var(--accent)" : "var(--danger)";
  el.querySelector("em").textContent = b.hp <= 0 ? "Hundido" : b.averia || "";
  el.classList.toggle("hundido", b.hp <= 0);
  if (golpe) { el.classList.remove("tocado"); void el.offsetWidth; el.classList.add("tocado"); }
}

// Una frase cada vez; la importante pisa a la menor
function di(txt, peso = 1, color = "#fff") {
  if (sala.t < sala.voz && peso < sala.peso) return;
  const v = $("br-voz");
  v.textContent = txt;
  v.style.color = color;
  v.style.opacity = 1;
  sala.voz = sala.t + 1.6;
  sala.peso = peso;
}

const texto = (id, t) => { const e = $(id); if (e.textContent !== String(t)) e.textContent = t; };

function rotulos(saliendo) {
  const quedan = sala.misiles.filter((m) => !m.hecho).length;
  texto("br-titulo", sala.fase === "fin" ? "Resultado" : saliendo ? "Tu grupo dispara" : sala.mio ? "Tu salva va hacia su flota" : "Misiles hacia tu flota");
  let reloj = "";
  if (sala.fase === "vuelo") {
    const s = Math.ceil(sala.falta / ((C.MINUTES_PER_TICK_BASE * 1000 / C.TICK_MS) * (velocidad || 1)));
    reloj = velocidad ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "Pausa";
  } else if (quedan) reloj = "Impacto";
  texto("br-reloj", reloj);
  texto("br-c1", sala.fase === "vuelo" ? sala.n : quedan);
  texto("br-c2", sala.der);
  texto("br-c3", sala.imp);
  if (sala.t > sala.voz) $("br-voz").style.opacity = 0;
  // Del escudo enemigo no se sabe nada hasta que dispara
  const hay = sala.fase === "vuelo" ? sala.escudo : sala.quedaEscudo;
  const k = `${sala.escudo}|${hay}`;
  if (k === sala.escudoPintado) return;
  sala.escudoPintado = k;
  const tope = Math.min(24, sala.escudo || 0);
  $("br-escudo").innerHTML = sala.escudo == null ? "" : `<span>${sala.mio ? "Su escudo" : "Tu escudo"}${hay ? "" : ": vacío"}</span>${
    Array.from({ length: tope }, (_, i) => `<i class="${i < Math.ceil((hay / (sala.escudo || 1)) * tope) ? "" : "no"}"></i>`).join("")}`;
}

// ---------- La escena ----------

function borla(c) { // mancha suave de humo o de fuego
  const k = document.createElement("canvas");
  k.width = k.height = 64;
  const g = k.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${c},.9)`); r.addColorStop(0.45, `rgba(${c},.45)`); r.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return k;
}
const HUMO = borla("236,240,244"), NEGRO = borla("38,36,36"), FUEGO = borla("255,150,40"), LUZ = borla("255,240,190"), ESPUMA = borla("225,240,250");
const pon = (g, b, x, y, r, a) => {
  if (a <= 0 || r <= 0) return;
  g.globalAlpha = Math.min(1, a);
  g.drawImage(b, x - r, y - r, r * 2, r * 2);
  g.globalAlpha = 1;
};
const curva = (a, c, b, p) => { const q = 1 - p; return [q * q * a[0] + 2 * q * p * c[0] + p * p * b[0], q * q * a[1] + 2 * q * p * c[1] + p * p * b[1]]; };

// Camino de un misil, de fuera del cuadro al costado del barco. Al saberse a quién va,
// el final se corre hasta él poco a poco para que no dé un salto.
function ruta(m) {
  const k = m.va ? Math.min(1, (sala.t - sala.tp) / 1.2) : 0, s = k * k * (3 - 2 * k), va = m.va || m.hacia;
  const e = (azar(m.id) - 0.5) * 44 * (m.r === "falla" ? 3.2 : 1);
  const b = [X(m.hacia[0] + (va[0] - m.hacia[0]) * s) + e, Y(m.hacia[1] + (va[1] - m.hacia[1]) * s) - e * 0.36 + (m.r === "falla" ? 34 : 0)];
  const a = [X(Math.cos(m.a) * 1.55), Y(Math.sin(m.a) * 1.55)];
  const dx = b[0] - a[0], dy = b[1] - a[1], v = (azar(m.id + 9) - 0.5) * 0.55;
  const c = [a[0] + dx * 0.55 - dy * v, a[1] + dy * 0.55 + dx * v];
  return (u) => curva(a, c, b, u);
}

// Estela: cinta que se ensancha y se apaga hacia atrás. `f(u)` es el camino, `u` por
// dónde va, `largo` cuánto camino abarca y `gastada` lo que lleva deshaciéndose.
function cinta(g, f, u, largo, ancho, alfa, gastada = 0, n = 26) {
  const u0 = Math.max(0, u - largo);
  if (u <= u0 || gastada >= 1) return;
  const P = [];
  for (let i = 0; i <= n; i++) {
    const v = u0 + ((u - u0) * i) / n, [x, y] = f(v), [x0, y0] = f(Math.max(0, v - 0.01)), [x1, y1] = f(v + 0.01);
    const e = Math.min(1, (u - v) / largo + gastada), l = Math.hypot(x1 - x0, y1 - y0) || 1;
    P.push({ x, y: y - e * ancho * 0.5, nx: -(y1 - y0) / l, ny: (x1 - x0) / l, e });
  }
  for (const [k, a, col] of [[1, 0.3, "226,234,242"], [0.42, 0.85, "255,255,255"]]) for (let i = 0; i < n; i++) { // humo ancho, y nervio claro
    const p = P[i], q = P[i + 1], w1 = (ancho * k * (0.22 + p.e * 0.78)) / 2, w2 = (ancho * k * (0.22 + q.e * 0.78)) / 2;
    g.fillStyle = `rgba(${col},${alfa * a * Math.min(1, i / 5) * (1 - p.e) ** 1.4})`;
    g.beginPath();
    g.moveTo(p.x + p.nx * w1, p.y + p.ny * w1); g.lineTo(q.x + q.nx * w2, q.y + q.ny * w2);
    g.lineTo(q.x - q.nx * w2, q.y - q.ny * w2); g.lineTo(p.x - p.nx * w1, p.y - p.ny * w1);
    g.fill();
  }
}

function proyectil(g, arma, f, u, alto) {
  const [x, y] = f(u), [x0, y0] = f(u - 0.01), ang = Math.atan2(y - y0, x - x0), im = arma && flatReady("proyectiles", arma);
  const cx = x - Math.cos(ang) * alto * 0.5, cy = y - Math.sin(ang) * alto * 0.5, v = 0.8 + azar(Math.floor(sala.reloj * 40)) * 0.4;
  for (let k = 0; k < 3; k++) pon(g, FUEGO, cx - Math.cos(ang) * alto * 0.16 * k * v, cy - Math.sin(ang) * alto * 0.16 * k * v, alto * (0.2 - k * 0.045), 0.95);
  pon(g, LUZ, cx, cy, alto * 0.12, 1);
  if (!im) return;
  const ar = im.width / im.height, w = ar > 1 ? alto : alto * ar, h = ar > 1 ? alto / ar : alto; // el Tomahawk está dibujado tumbado
  g.save();
  g.translate(x, y);
  g.rotate(ang + Math.PI / 2 + ((SPRITES.rotProyectil[arma] || 0) * Math.PI) / 180);
  g.drawImage(im, -w / 2, -h / 2, w, h);
  g.restore();
}

const olas = Array.from({ length: 150 }, (_, i) => ({ x: azar(i) * AN, y: azar(i + 200) * AL, l: 7 + azar(i + 400) * 20, f: azar(i + 600) * 6.3 }));
function agua(g) {
  const f = g.createLinearGradient(0, 0, 0, AL);
  f.addColorStop(0, "#3a73a0"); f.addColorStop(1, "#234e72");
  g.fillStyle = f;
  g.fillRect(-20, -20, AN + 40, AL + 40);
  g.lineCap = "round";
  g.lineWidth = 1.6;
  for (const o of olas) {
    const x = (((o.x - sala.reloj * 5) % AN) + AN) % AN, a = 0.07 + 0.1 * Math.sin(sala.reloj * 1.3 + o.f);
    if (a <= 0.02) continue;
    g.strokeStyle = `rgba(214,234,248,${a})`;
    g.beginPath(); g.moveTo(x, o.y); g.quadraticCurveTo(x + o.l / 2, o.y - 3.5, x + o.l, o.y); g.stroke();
  }
}

const dibujo = (b) => spriteReady(unitDef(b.type)?.icon, S.countries[b.owner]?.color, b.type);

function barco(g, b, n) {
  const z = (b.v === 3 ? 205 : 150) * (n > 5 ? 0.82 : 1), x = X(b.x), y = Y(b.y), t = sala.reloj;
  const s = b.hunde === undefined ? 0 : Math.min(1, (t - b.hunde) / 4.5);
  if (!s) for (let k = 0; k < 13; k++) { // la espuma sale por la popa
    const q = (k + ((t * 1.6) % 1)) / 13, d = z * (0.4 + q * 0.5);
    for (const l of [-1, 1]) pon(g, ESPUMA, x - d * 0.92 + l * q * z * 0.05, y + d * 0.34 + l * q * z * 0.12, 5 + q * 9, 0.38 * (1 - q));
  }
  pon(g, NEGRO, x, y + z * 0.05, z * 0.4, 0.3 * (1 - s));
  const im = dibujo(b);
  if (im) {
    g.save();
    g.translate(x, y + s * z * 0.12);
    g.rotate(s * 0.3);
    g.globalAlpha = 1 - s * s;
    g.drawImage(im, -z / 2, -z / 2, z, z);
    g.restore();
  }
  if (s) for (let k = 0; k < 9; k++) pon(g, ESPUMA, x + (azar(k + b.x * 9) - 0.5) * z * 0.6, y + (azar(k + 30) - 0.3) * z * 0.22, 10 + 16 * Math.sin(Math.min(1, s * 1.3) * Math.PI), 0.5 * Math.sin(s * Math.PI));
  (b.fuegos || []).slice(0, 4).forEach(([dx, dy], i) => {
    const hx = x + dx, hy = y + dy;
    for (let k = 0; k < 9; k++) { const q = (k / 9 + t * 0.32) % 1; pon(g, NEGRO, hx + q * q * 46 + (azar(k + i * 5) - 0.5) * 10, hy - 6 - q * 88, 7 + q * 24, 0.6 * (1 - q) * (1 - s)); }
    for (let k = 0; k < 3; k++) { const v = azar(Math.floor(t * 14) + k * 7 + i * 31); pon(g, FUEGO, hx + (k - 1) * 6, hy - 4 - v * 7, 9 + v * 6, 0.85 * (1 - s)); }
  });
}

// Trazadoras del cañón automático: lo último que separa al misil del barco
function canones(g, m, f) {
  const [mx, my] = f(m.u), ox = X(m.va[0]), oy = Y(m.va[1]) - 14, dx = mx - ox, dy = my - oy, l = Math.hypot(dx, dy) || 1;
  g.lineWidth = 2.2;
  for (let k = 0; k < 7; k++) {
    const r = sala.t * 5 + k / 7, q = r % 1, j = (azar(k + Math.floor(r) * 13 + m.id) - 0.5) * 26 * q;
    const x = ox + dx * q - (dy / l) * j, y = oy + dy * q + (dx / l) * j;
    g.strokeStyle = `rgba(255,232,140,${1 - q * 0.4})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (dx / l) * 11, y + (dy / l) * 11); g.stroke();
  }
  pon(g, LUZ, ox, oy, 6 + azar(Math.floor(sala.t * 30)) * 6, 0.9);
}

function estallido(g, k) {
  const da = k.clase === "da", e = (sala.t - k.t) / (da ? 1.7 : 1.15), z = da ? 1.75 : 1;
  if (e < 0 || e > 1) return;
  if (k.clase === "agua") { // se fue al mar: solo levanta agua
    for (let i = 0; i < 9; i++) pon(g, ESPUMA, k.x + (azar(i + k.n) - 0.5) * 26 * (0.4 + e), k.y - Math.sin(e * Math.PI) * 34 * azar(i + k.n + 9), 6 + 9 * e, 0.8 * (1 - e));
    return;
  }
  for (let i = 0; i < 7; i++) { // humo
    const a = azar(i + k.n) * 6.3, d = (8 + 20 * Math.sqrt(e)) * z * azar(i + k.n + 5);
    pon(g, da ? NEGRO : HUMO, k.x + Math.cos(a) * d + e * 8, k.y + Math.sin(a) * d - e * 16, (8 + 20 * e) * z, 0.6 * (1 - e));
  }
  const b = Math.min(1, e * 3.4);
  for (let i = 0; i < 6; i++) { const a = azar(i + k.n * 2) * 6.3, d = 13 * z * b * azar(i + k.n + 60); pon(g, FUEGO, k.x + Math.cos(a) * d, k.y + Math.sin(a) * d, (7 + 13 * b) * z, 1.1 * (1 - b)); }
  pon(g, LUZ, k.x, k.y, 30 * z * (1 - b * 0.4), 1 - e * 5);
  g.lineWidth = 2;
  for (let i = 0; i < (da ? 16 : 9); i++) { // metralla
    const a = azar(i + k.n + 100) * 6.3, v = (30 + 62 * azar(i + k.n + 130)) * z, l = Math.max(0, 1 - e * 1.5);
    const x = k.x + Math.cos(a) * v * e, y = k.y + Math.sin(a) * v * e + 70 * e * e;
    g.strokeStyle = `rgba(255,${(170 + 60 * l) | 0},90,${l})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6 - 6 * e); g.stroke();
  }
}

function salida(g) { // tu grupo disparando, antes de pasar a los misiles
  const tiran = sala.mios.filter((b) => b.v !== 3), n = Math.min(12, sala.n);
  if (!tiran.length) tiran.push(...sala.mios);
  for (let i = 0; i < n; i++) {
    const b = tiran[i % tiran.length], t0 = 0.15 + i * 0.085, u = (sala.t - t0) / 1.5;
    if (u < 0) continue;
    const a = [X(b.x) + ((i % 4) - 1.5) * 9, Y(b.y) - 12], z = [AN + 90, AL * 0.55 + i * 24 - 120];
    const f = (v) => curva(a, [a[0] + 26, a[1] - 190], z, v * v * 0.55 + v * 0.45);
    cinta(g, f, Math.min(1, u), 0.8, 20, 0.95, Math.max(0, u - 1));
    if (u < 0.2) { pon(g, FUEGO, a[0], a[1], 24, 1 - u / 0.2); pon(g, LUZ, a[0], a[1], 15, 1 - u / 0.2); }
    if (u < 1) proyectil(g, sala.armas?.[i % sala.armas.length] || sala.arma, f, Math.max(0.01, u), 32);
  }
}

function enVuelo(g) {
  sala.misiles.forEach((m, i) => {
    const f = ruta(m), ve = i < MAX_TRAZOS;
    if (ve && m.u > 0) cinta(g, f, Math.min(m.u, m.fin ?? 1), 0.3, 16, 0.85, m.hecho ? (sala.t - m.tFin) / 1.6 : 0);
    // Los antiaéreos que salen a buscarlo; el último, si lo derriba, es el que acierta
    (m.de || []).forEach((b, k) => {
      const cita = m.citas[k], tc = sala.tp + ((cita - m.u0) / (1 - m.u0)) * (m.llega - sala.tp), dura = Math.min(1.35, tc - sala.tp), q = (sala.t - (tc - dura)) / dura;
      if (q < 0) return;
      if (!m.gasto?.[k]) {
        (m.gasto ||= [])[k] = true;
        if (--sala.quedaEscudo === 0) di(sala.mio ? "¡Su escudo está vacío!" : "¡Escudo vacío! Solo quedan los cañones", 3, "#ffd27a");
      }
      if (!ve) return;
      const da = m.r === "sam" && k === m.de.length - 1, a = [X(b.x), Y(b.y) - 10], z = f(cita);
      if (!da) { z[0] += 20; z[1] -= 16; }
      const s = (v) => curva(a, [a[0] + (z[0] - a[0]) * 0.12, Math.min(a[1], z[1]) - 85], z, v * v * 0.5 + v * 0.5);
      cinta(g, s, Math.min(1, q), 0.8, 11, 0.85, Math.max(0, q - 1), 16);
      if (q < 0.18) pon(g, FUEGO, a[0], a[1], 22, 1 - q / 0.18);
      if (q < 1) proyectil(g, antiaereoDe(b.type), s, Math.max(0.01, q), 21);
      else if (!da && !m.pasado?.[k]) { (m.pasado ||= [])[k] = true; sala.chispas.push({ x: z[0], y: z[1], t: sala.t, n: m.id, clase: "aire" }); }
    });
    if (!ve || m.hecho || m.u <= 0) return;
    if (m.va && m.u > 0.84 && m.r !== "sam") canones(g, m, f);
    proyectil(g, m.arma || sala.armas?.[i % sala.armas.length] || sala.arma, f, Math.max(0.01, m.u), 34);
  });
}

function dibujar() {
  const g = $("br-mar").getContext("2d");
  const saliendo = sala.fase === "vuelo" && sala.mios.length > 0 && sala.t < SALIDA;
  const barcos = saliendo ? sala.mios : sala.barcos;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const ult = sala.chispas.filter((k) => k.clase === "da").at(-1);
  const tiembla = ult && !calma ? Math.max(0, 1 - (sala.t - ult.t) / 0.35) * 7 : 0;
  g.translate((azar(Math.floor(sala.t * 60)) - 0.5) * tiembla, (azar(Math.floor(sala.t * 60) + 7) - 0.5) * tiembla);
  agua(g);
  for (const b of [...barcos].sort((p, q) => p.y - q.y)) barco(g, b, barcos.length);
  if (saliendo) salida(g);
  else { enVuelo(g); for (const k of sala.chispas) estallido(g, k); }
  const corte = sala.mios.length ? Math.abs(sala.t - SALIDA) : 9; // fundido entre los dos planos
  if (corte < 0.22 && sala.fase === "vuelo") { g.fillStyle = `rgba(12,20,28,${1 - corte / 0.22})`; g.fillRect(-20, -20, AN + 40, AL + 40); }
  rotulos(saliendo);
  // Los dibujos de la fila llegan cuando se descargan
  for (const c of $("battle-room").querySelectorAll("canvas[data-t]:not([data-ok])")) {
    const b = sala.barcos.find((x) => String(x.id) === c.parentElement.dataset.b), im = b && dibujo(b);
    if (!im) continue;
    c.dataset.ok = 1;
    c.getContext("2d").drawImage(im, 12, 0, 68, 68);
  }
}

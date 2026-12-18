// Ventana del grupo de portaviones y editor de armas (docs/GRUPO-PORTAVIONES.md).
//
// El editor es UNO: `editor()` sirve para un caza posado en una base y para uno
// a bordo. La ventana tiene dos modos: "grupo" (se abre desde un portaviones) y
// "avion" (se abre desde la ficha de un caza).
import { S, unitDef } from "../engine/state.js";
import { SPRITES } from "../data/sprites.js";
import { AIR_WEAPONS, CARRIER_CAPACITY, squadronSize } from "../data/air-combat-data.js";
import { HUECOS, ARMA_INFO, BLANCOS, armasDeCarga, cargaDe, llevaFuera } from "../data/cargas-data.js";
import { setCarga, costeDeCarga, rearmBlocker, rearmStatus } from "../engine/air-combat.js";
import { carrierGroupName, renameCarrierGroup, MAX_MEMBERS } from "../engine/formations.js";
import {
  carrierGroup, deckTypes, squadronsAshore, addSquadron, removeSquadron,
  shipTypes, freeShips, addShip, removeShip, groupStrength,
} from "../engine/carrier-group.js";

let state = null;
let hooks = null;
let V = null; // lo que se está viendo; null = cerrada
let pintado = "";

const raiz = () => document.getElementById("group-panel");
const num = (x) => x.toLocaleString("es-ES");
const dur = (m) => {
  m = Math.ceil(m);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
};
const foto = (type, cls = "gp-foto") => `<img class="${cls}" src="${SPRITES.variantes[type] || SPRITES.unidades[unitDef(type)?.category]}" alt="">`;
const misil = (w) => `<img class="gp-mis" src="${SPRITES.proyectiles[w] || SPRITES.proyectiles.generico}" alt="">`;
const corto = (w) => AIR_WEAPONS[w].nombre.replace(/ (Sidewinder|AMRAAM|\(.*\))$/, "");
const unidad = (id) => state?.units.find((u) => u.id === id && !u.dead);
const grupoNombre = (g) => carrierGroupName(state, g.barcos);

// ---- Abrir, cerrar y refrescar ----

export function initGroupPanel(h) {
  hooks = h;
  const r = raiz();
  r.addEventListener("click", (e) => {
    if (e.target === r) return closeGroupPanel();
    const b = e.target.closest("button[data-a]");
    if (b && V) accion(b);
  });
  r.addEventListener("change", (e) => {
    if (e.target.id !== "gp-nombre" || !V) return;
    renameCarrierGroup(state, unidad(V.id), e.target.value);
    hooks.onChange();
    pinta(true);
  });
  // Escribir un nombre no es mandar al juego: el espacio pausaría la partida
  r.addEventListener("keydown", (e) => {
    if (e.target.id !== "gp-nombre") return;
    e.stopPropagation();
    if (e.key === "Enter" || e.key === "Escape") e.target.blur();
  });
}

export const groupPanelOpen = () => !!V;

export function openGroupPanel(st, unitId) {
  state = st;
  const u = unidad(unitId);
  if (!u) return;
  V = CARRIER_CAPACITY[u.type]
    ? { modo: "grupo", id: u.id, tab: "aviones", tipo: null, uid: null }
    : { modo: "avion", id: u.id, tipo: u.type, uid: u.id };
  if (V.modo === "grupo") {
    const g = carrierGroup(state, u);
    V.tipo = [...g.aBordo, ...g.volando].find((x) => HUECOS[x.type])?.type || deckTypes(state, u.owner)[0];
  }
  empezarHueco();
  raiz().classList.remove("hidden");
  pinta(true);
  raiz().querySelector(".gp-cerrar")?.focus({ preventScroll: true });
}

export function closeGroupPanel() {
  V = null;
  pintado = "";
  raiz().classList.add("hidden");
  raiz().innerHTML = "";
}

// Lo llama updateUI cuatro veces por segundo
export function updateGroupPanel(st) {
  state = st;
  if (!V) return;
  const u = unidad(V.id);
  if (!u || u.owner !== state.player) return closeGroupPanel();
  pinta(false);
}

// Solo reescribe si algo cambió, y nunca con el ratón sobre un botón o el nombre
// a medio escribir: es la misma regla que setPanelHTML en panels.js.
function pinta(fuerza) {
  const html = V.modo === "grupo" ? vistaGrupo(unidad(V.id)) : vistaAvion(unidad(V.id));
  if (html === pintado) return;
  const r = raiz();
  if (!fuerza && (r.querySelector("button:hover") || document.activeElement?.id === "gp-nombre")) return;
  const arriba = r.querySelector(".gp-caja")?.scrollTop || 0;
  const foco = r.contains(document.activeElement) ? document.activeElement.dataset : null;
  const sel = foco?.a ? `[data-a="${foco.a}"]${foco.k != null ? `[data-k="${CSS.escape(foco.k)}"]` : ""}` : null;
  pintado = html;
  r.innerHTML = `<div class="gp-caja${V.modo === "avion" ? " una" : ""}" role="dialog" aria-modal="true" aria-label="${V.modo === "grupo" ? "Grupo de portaviones" : "Armas del avión"}">${html}</div>`;
  r.firstChild.scrollTop = arriba;
  if (sel) r.querySelector(sel)?.focus({ preventScroll: true });
}

// ---- Editor de armas ----

const misiones = (type) => ({ ...HUECOS[type].misiones, ...(state.cargas?.[type] || {}) });
const nombreCarga = (type, c) => Object.entries(misiones(type)).find(([, x]) => x.join() === c.join())?.[0] || "A tu gusto";
const esMia = (type, nombre) => !!state.cargas?.[type]?.[nombre];
const borrador = (u) => (V.prueba?.uid === u.id ? V.prueba.c : cargaDe(u));

// Se empieza por el hueco que más deja elegir
function empezarHueco() {
  const h = HUECOS[V.tipo]?.huecos;
  V.hueco = h ? h.reduce((m, x, i) => (x.op.length > h[m].op.length ? i : m), 0) : 0;
  V.abre = null;
  V.prueba = null;
}

function ayuda(w, id) {
  if (V.abre !== id) return "";
  const A = ARMA_INFO[w];
  const r = AIR_WEAPONS[w].rangoKm;
  const n = r <= 25 ? 1 : r <= 50 ? 2 : r <= 110 ? 3 : 4;
  return `<div class="gp-info"><p>${A.info}</p>
    <div class="gp-contra"><span class="gp-dim">Sirve contra:</span>${A.contra.map((b) => `<span>${foto(BLANCOS[b][1], "")}${BLANCOS[b][0]}</span>`).join("")}</div>
    <div class="gp-lejos"><span class="gp-dim">Alcance ${["", "muy corto", "corto", "medio", "largo"][n]}</span>${barras(n, 4, "m")}</div></div>`;
}
const barras = (n, de, cls) => `<span class="gp-niv ${cls}" role="img" aria-label="${n} de ${de}">${Array.from({ length: de }, (_, i) => `<i${i < n ? ' class="s"' : ""}></i>`).join("")}</span>`;

const precio = (p) => (p.money ? `<b>${num(p.money)} $</b> y <b>${num(p.supplies)}</b> suministros` : "nada: los tienes en el almacén");

function pieEditor(u, c, cambia, hermanos) {
  const veto = rearmBlocker(state, u);
  if (cambia) {
    if (veto) return `<span class="gp-mal">Aquí no puedes cambiar las armas. ${veto}.</span><button class="btn small" data-a="deshacer">Deshacer</button>`;
    const p = costeDeCarga(state, u, armasDeCarga(u.type, c));
    const otros = hermanos.filter((x) => x.id !== u.id && cargaDe(x).join() !== c.join() && !rearmBlocker(state, x));
    return `<span>${p.misiles ? `Tarda <b>${dur(p.minutos)}</b> y cuesta ${precio(p)}. Si despega antes, sale con lo que lleve montado.` : "El cambio es inmediato: solo quitas armas."}</span>
      <button class="btn small" data-a="deshacer">Deshacer</button>
      ${otros.length ? `<button class="btn small" data-a="todos">Cambiar en los ${otros.length + 1} escuadrones</button>` : ""}
      <button class="btn primary" data-a="montar">Cambiar armas</button>`;
  }
  const st = rearmStatus(state, u);
  if (st.completo) return `<span class="gp-dim">Armas montadas. Elige otra para cambiarlas.</span>`;
  const p = costeDeCarga(state, u);
  const falta = `${p.misiles === 1 ? "Falta 1 arma" : `Faltan ${p.misiles} armas`} por montar`;
  if (st.blocker) return `<span class="gp-mal">${falta}. ${st.blocker}.</span>`;
  if (st.sinRecursos) return `<span class="gp-mal">${falta}. No te alcanza el dinero o los suministros para el siguiente.</span>`;
  return `<span>${falta}: listo en <b>${dur(Math.max(1, p.minutos - (u.rearmT || 0)))}</b>.</span>`;
}

function editor(u, hermanos) {
  const H = HUECOS[u.type];
  const c = borrador(u);
  const cambia = c.join() !== cargaDe(u).join();
  const m = nombreCarga(u.type, c);
  const h = H.huecos[V.hueco];
  const puntos = H.huecos.flatMap((z, i) => [-1, 1].map((s) => {
    const [w] = z.op[c[i]];
    return `<button class="gp-col${i === V.hueco ? " on" : ""}" tabindex="-1" style="left:${50 + s * z.x}%;top:${z.y}%" data-a="hueco" data-k="${i}" aria-label="${z.n}">${w ? misil(w) : "<i></i>"}</button>`;
  })).join("");
  const fuera = llevaFuera(u.type, c);
  const puedeFuera = H.huecos.some((z) => z.fuera);
  return `<h4>¿Para qué lo quieres?</h4>
    <div class="gp-seg">${Object.keys(misiones(u.type)).map((x) => `<button class="btn small${x === m ? " on" : ""}" data-a="mision" data-k="${x}">${x}</button>`).join("")}</div>
    ${m === "A tu gusto" ? `<div class="gp-seg"><span class="gp-dim">Carga a tu gusto.</span><button class="btn small" data-a="guardar">Guardar esta carga</button></div>` : esMia(u.type, m) ? `<div class="gp-seg"><button class="btn small" data-a="borrar" data-k="${m}">Borrar ${m}</button></div>` : ""}
    <div class="gp-ed"><div><div class="gp-av">${foto(u.type, "")}${puntos}</div>
      ${puedeFuera ? `<small class="${fuera ? "gp-mal" : "gp-bien"}">${fuera ? "Armas por fuera: los radares lo ven" : "Armas por dentro: sigue furtivo"}</small>` : ""}</div>
    <div><h4>Dónde va cada arma</h4>${H.huecos.map((z, i) => {
      const [w, n] = z.op[c[i]];
      return `<button class="gp-hue${i === V.hueco ? " on" : ""}" data-a="hueco" data-k="${i}"><span>${z.n}</span><span>${w ? `<b>${n}</b> ${corto(w)}` : "Vacío"}</span></button>`;
    }).join("")}</div></div>
    <div class="gp-ops"><h4>${h.n}: elige el arma</h4>${h.op.map(([w, n], j) => {
      const id = `${V.hueco}-${j}`;
      return `<div class="gp-op${c[V.hueco] === j ? " on" : ""}"><button class="gp-pon" data-a="arma" data-k="${j}" aria-pressed="${c[V.hueco] === j}">${w
        ? `${misil(w)}<span><b>${ARMA_INFO[w].para}</b><small>${n} ${corto(w)}</small></span>`
        : `<span><b>Nada</b><small>Deja el hueco vacío</small></span>`}</button>${w
        ? `<button class="gp-q${V.abre === id ? " on" : ""}" data-a="ayuda" data-k="${id}" aria-expanded="${V.abre === id}" aria-label="Qué hace ${corto(w)}">?</button>` : ""}</div>${w ? ayuda(w, id) : ""}`;
    }).join("")}</div>
    <div class="gp-pie">${pieEditor(u, c, cambia, hermanos)}</div>`;
}

// Escuadrones del mismo avión, para elegir cuál se toca
function escuadrones(L, u) {
  if (L.length < 2) return "";
  return `<div class="gp-seg">${L.map((x, i) => `<button class="btn small${x.id === u.id ? " on" : ""}" data-a="escuadron" data-k="${x.id}">Escuadrón ${i + 1}<small>${x.task?.kind === "board" ? "En camino" : nombreCarga(x.type, cargaDe(x))}</small></button>`).join("")}</div>`;
}

const cerrar = `<button class="gp-cerrar" data-a="cerrar" aria-label="Cerrar" title="Cerrar (Esc)">✕</button>`;

// ---- Modo avión: un caza en su base (o a bordo, desde su ficha) ----

function vistaAvion(u0) {
  const L = state.units.filter((x) => !x.dead && x.type === u0.type && x.owner === u0.owner && x.pos === u0.pos && x.embarked === u0.embarked && !x.edgeLeft === !u0.edgeLeft);
  const u = L.find((x) => x.id === V.uid) || u0;
  const donde = u.embarked ? `A bordo del ${unitDef(unidad(u.embarked)?.type)?.name}` : u.edgeLeft ? "En vuelo" : `En ${S.provinces.get(u.pos)?.name || "el mar"}`;
  return `<header>${foto(u.type, "gp-cab")}<div class="gp-id"><h3>${unitDef(u.type).name}</h3><p class="gp-dim">${donde}, ${L.length * squadronSize(u.type)} aviones</p></div>${cerrar}</header>
    <main>${escuadrones(L, u)}${editor(u, L)}</main>`;
}

// ---- Modo grupo ----

const COLOR = ["#d9a441", "#b4b9c2", "#6fa8dc", "#6fc080", "#c58be0", "#e8705f"];
const QUE_ES = {
  "occ-3-drone-rq190": "Dron espía furtivo. Explora por delante del grupo sin arriesgar pilotos. No lleva armas.",
  "ori-3-drone": "Dron armado. Explora por delante del grupo y puede atacar blancos ligeros.",
};
const CLASE = { portaviones: "Portaviones", destructor: "Destructor", fragata: "Fragata", corbeta: "Corbeta", submarino: "Submarino", transporte: "Transporte" };

const paso = (que, k, n, menos, mas, max) => `<div class="gp-paso">
  <button class="btn" data-a="${que}menos" data-k="${k}" aria-label="Quitar ${unitDef(k).name}" ${menos ? "" : "disabled"}>−</button>
  <output>${n}</output>
  <button class="btn" data-a="${que}mas" data-k="${k}" aria-label="Añadir ${unitDef(k).name}" ${mas ? "" : "disabled"}>+</button>
  ${max ? `<button class="btn mx" data-a="${que}max" data-k="${k}" ${mas ? "" : "disabled"}>Máximo</button>` : ""}</div>`;

function tabAviones(c, g) {
  const tipos = deckTypes(state, c.owner);
  const cuenta = (L, t) => L.filter((u) => u.type === t).length * squadronSize(t);
  const filas = tipos.map((t) => {
    const vienen = cuenta(g.volando, t);
    const n = cuenta(g.aBordo, t) + vienen;
    const tierra = squadronsAshore(state, c, t).length * squadronSize(t);
    const cabe = tierra && g.ocupadas + squadronSize(t) <= g.plazas;
    const nota = [vienen ? `${vienen} en camino` : "", tierra ? `Quedan ${tierra} en tus bases` : n ? "No quedan en tus bases" : "No tienes en tus bases"].filter(Boolean).join(". ");
    return `<div class="gp-fila${V.tipo === t ? " sel" : ""}">${foto(t)}<button class="gp-n" data-a="tipo" data-k="${t}"><b>${unitDef(t).name}</b><small>${nota}</small></button>${paso("a", t, n, n > 0, cabe, true)}</div>`;
  }).join("");
  const barra = tipos.map((t, i) => `<span style="width:${((cuenta(g.aBordo, t) + cuenta(g.volando, t)) / g.plazas) * 100}%;background:${COLOR[i % COLOR.length]}"></span>`).join("");

  const t = V.tipo;
  const L = [...g.aBordo, ...g.volando].filter((u) => u.type === t);
  const u = L.find((x) => x.id === V.uid) || L[0];
  let der = `<h3>${unitDef(t).name}</h3>`;
  if (!HUECOS[t]) der += `<p class="gp-dim">${QUE_ES[t] || ""} Sus armas son fijas.</p>`;
  if (!L.length) der += `<p class="gp-dim">No llevas ninguno. Pulsa + y un escuadrón de ${squadronSize(t)} volará hasta aquí con las armas que ya tenga.</p>`;
  else if (HUECOS[t]) der += escuadrones(L, u) + editor(u, L);
  return `<div class="gp-cols"><section><div class="gp-cap"><span>Aeronaves</span><b>${g.ocupadas} de ${g.plazas}</b></div>
    <div class="gp-barra">${barra}</div>${filas}
    <small class="gp-dim">Solo salen los aviones que pueden usar un portaviones. Se compran en tus provincias con base aérea.</small></section><section>${der}</section></div>`;
}

function tabBarcos(c, g) {
  const total = g.barcos.length + g.navegando.length;
  const tipos = shipTypes(state, c);
  const filas = tipos.map((t) => {
    const vienen = g.navegando.filter((u) => u.type === t).length;
    const n = g.barcos.filter((u) => u.type === t && u.id !== c.id).length + vienen;
    const libres = freeShips(state, c, t).length;
    const nota = [CLASE[unitDef(t).category], vienen ? `${vienen} en camino` : "", libres ? `Tienes ${libres} libre${libres > 1 ? "s" : ""}` : "No te quedan libres"].filter(Boolean).join(". ");
    return `<div class="gp-fila">${foto(t)}<div class="gp-n"><b>${unitDef(t).name}</b><small>${nota}</small></div>${paso("b", t, n, n > 0, libres && total < MAX_MEMBERS, false)}</div>`;
  }).join("");
  const lento = g.barcos.reduce((m, u) => (unitDef(u.type).speed < unitDef(m.type).speed ? u : m));
  return `<div class="gp-cols"><section><div class="gp-cap"><span>Barcos del grupo</span><b>${total} de ${MAX_MEMBERS}</b></div>
    ${filas || `<p class="gp-dim">No tienes más barcos. Cómpralos en un puerto y aparecerán aquí.</p>`}</section>
    <section><h3>Cómo funciona</h3>
      <p class="gp-dim">Pulsa + y el barco más cercano navega hasta el portaviones. Se une solo en cuanto llega y el portaviones está quieto.</p>
      <p class="gp-dim">El grupo va al paso del más lento: ahora el ${unitDef(lento.type).name}, a ${unitDef(lento.type).speed} km/h.</p>
      <p class="gp-dim">Con dos o más portaviones pasa a ser una flota, y caben más aeronaves.</p></section></div>`;
}

function vistaGrupo(c) {
  const g = carrierGroup(state, c);
  const f = groupStrength(state, c);
  const escoltas = g.barcos.length - g.portaviones.length;
  const nv = g.portaviones.length - 1;
  return `<header>${foto(c.type, "gp-cab")}<div class="gp-id">
      <label class="gp-nom"><input id="gp-nombre" aria-label="Nombre del grupo" maxlength="32" autocomplete="off" value="${grupoNombre(g)}"><span aria-hidden="true">✎</span></label>
      <p class="gp-dim">${unitDef(c.type).name}${nv ? ` y ${nv} portaviones más` : ""}, ${escoltas} ${escoltas === 1 ? "escolta" : "escoltas"}, ${g.aBordo.reduce((s, u) => s + squadronSize(u.type), 0)} aeronaves a bordo</p></div>
    <div class="gp-listo">${[["Contra aviones", f.aire], ["Contra barcos", f.barcos], ["Contra tierra", f.tierra], ["Contra submarinos", f.submarinos]].map(([t, n]) => `<div><span class="gp-dim">${t}</span>${barras(n, 5, n < 2 ? "b" : n < 4 ? "m" : "")}</div>`).join("")}</div>${cerrar}</header>
    <nav>${[["aviones", "Aviones"], ["barcos", "Barcos"]].map(([k, t]) => `<button class="${V.tab === k ? "on" : ""}" data-a="tab" data-k="${k}">${t}</button>`).join("")}</nav>
    <main>${V.tab === "aviones" ? tabAviones(c, g) : tabBarcos(c, g)}</main>`;
}

// ---- Acciones ----

// Escuadrón que se está editando ahora mismo, y sus hermanos
function actual() {
  const c = unidad(V.id);
  const L = V.modo === "grupo"
    ? (({ aBordo, volando }) => [...aBordo, ...volando])(carrierGroup(state, c)).filter((u) => u.type === V.tipo)
    : state.units.filter((x) => !x.dead && x.type === c.type && x.owner === c.owner && x.pos === c.pos && x.embarked === c.embarked && !x.edgeLeft === !c.edgeLeft);
  return { L, u: L.find((x) => x.id === V.uid) || (V.modo === "grupo" ? L[0] : c) };
}

const elegirTipo = (t) => {
  if (V.tipo === t) return;
  V.tipo = t;
  V.uid = null;
  empezarHueco();
};
const probar = (c) => { V.prueba = { uid: actual().u.id, c }; };
const orden = (r) => { hooks.onToast(r.msg, r.ok); hooks.onChange(); };

const ACC = {
  cerrar: closeGroupPanel,
  tab(k) { V.tab = k; },
  tipo: elegirTipo,
  escuadron(k) { V.uid = +k; V.prueba = null; },
  hueco(k) { V.hueco = +k; V.abre = null; },
  ayuda(k) { V.abre = V.abre === k ? null : k; },
  mision(k) { probar([...misiones(V.tipo)[k]]); },
  arma(k) {
    const c = [...borrador(actual().u)];
    c[V.hueco] = +k;
    probar(c);
  },
  deshacer() { V.prueba = null; },
  montar() {
    const { u } = actual();
    const r = setCarga(state, u, borrador(u));
    if (r.ok) V.prueba = null;
    orden({ ok: r.ok, msg: r.ok ? (r.misiles ? `Cambiando armas: ${dur(r.minutos)}` : "Armas cambiadas") : r.msg });
  },
  todos() {
    const { u, L } = actual();
    const c = borrador(u);
    const n = L.filter((x) => setCarga(state, x, c).ok).length;
    V.prueba = null;
    orden({ ok: n > 0, msg: `Cambiando armas en ${n} de ${L.length} escuadrones` });
  },
  guardar() {
    const m = ((state.cargas ||= {})[V.tipo] ||= {});
    let n = 1;
    while (m[`Mi carga ${n}`]) n++;
    m[`Mi carga ${n}`] = [...borrador(actual().u)];
  },
  borrar(k) { delete state.cargas[V.tipo][k]; },
  amas(k) { elegirTipo(k); orden(addSquadron(state, unidad(V.id), k)); },
  amenos(k) { elegirTipo(k); orden(removeSquadron(state, unidad(V.id), k, V.uid)); },
  amax(k) {
    elegirTipo(k);
    let n = 0, r;
    while ((r = addSquadron(state, unidad(V.id), k)).ok) n++;
    orden(n ? { ok: true, msg: `${n * squadronSize(k)} aviones en camino al portaviones` } : r);
  },
  bmas(k) { orden(addShip(state, unidad(V.id), k)); },
  bmenos(k) { orden(removeShip(state, unidad(V.id), k)); },
};

function accion(b) {
  ACC[b.dataset.a](b.dataset.k);
  if (V) pinta(true);
}

// Resumen de una línea para la ficha de la unidad
export function loadoutName(st, u) {
  state = st;
  return HUECOS[u.type] ? nombreCarga(u.type, cargaDe(u)) : null;
}
export const hasLoadout = (type) => !!HUECOS[type];

// UI DOM: pantallas, barra superior, panel de provincia, registro y modales.
import { ICONS } from "./icons.js";
import { isMuted, toggleMute } from "./sound.js";
import { reiniciarSala } from "./battle-room.js";
import { SCENARIOS, scenarioProgress, convoyesEnMarcha } from "../engine/scenario.js";
import { flagCss } from "../data/flags-data.js";
import * as C from "../data/constants.js";
import { artilleryRange, canShell } from "../engine/artillery.js";
import { UNIT_CATEGORIES } from "../data/units-data.js";
import { NAVAL_CATEGORIES, SEALIFT_CATEGORY } from "../data/naval-data.js";
import {
  S, unitDef, isNaval, controller, unitsIn, atWar, visibleProvinces, intel,
  availableVariants, doctrineVariants, scoutRangeKm, maxHp, TIERS, DOCTRINES, personalityOf, aBordo, combatDef,
  unitGeoPos, distKm, soloMira, cubiertaRota,
} from "../engine/state.js";
import { seVe, sensoresAhora, ruidoDe, esSubmarino, llevaRadar } from "../engine/sensors.js";
import { grupoNaval, listosSalva } from "../engine/naval-battle.js";
import { encuentroDe } from "../engine/encuentro.js";
import { vetLevel, esRetaguardia } from "../engine/combat.js";
import { strikeWeaponsFor, weaponName, salvasDe } from "../engine/missiles.js";
import { MISSILES, RECARGA_H } from "../data/missiles-data.js";
import {
  misilesDef, misilesDe, celdasDe, dotacion, presetsCeldas, presetDe, ajustarCeldas,
  nombreMisil, costeRecarga, esSuministro,
} from "../engine/ship-missiles.js";
import {
  airLoadout, airWeapons, radarContacts, groundContacts, pkFor, weaponCanTarget,
  rearmStatus, radarRangeKm, bearingDeg, effRange, rcsOf, roeOf, rearmBlocker,
  isCarrier, carrierCapacity, aircraftAboard, landingOptions, navalAA,
  squadronSize, carrierLoad, carrierFreeEta, boardingCandidates,
  cargaDef, cargaMision, cargaHuecos, misionesDe, unitArmas,
} from "../engine/air-combat.js";
import { AIR_WEAPONS } from "../data/air-combat-data.js";
import { formationSummary, leadRank, domainOf, mergeBlocker, MAX_MEMBERS, MAX_NOMBRE, anilloAbierto } from "../engine/formations.js";
import { airRangeKm, canOverfly, escoltasLibres, escoltasEnCamino, sitioEnGrupo } from "../engine/movement.js";
import { buildingCost, canAfford } from "../engine/economy.js";
import { drawUnitSymbol } from "../render/symbols.js";
import { buildingReady, spriteReady } from "../render/sprite-cache.js";
import { ANNEX_COST } from "../data/constants.js";

let hooks = null;
let lastLogId = 0;
let toastTimer = null;

const $ = (id) => document.getElementById(id);

// Texto libre del jugador (el nombre de un grupo) camino de un innerHTML. También
// llega de una partida importada, que es un archivo de cualquiera.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Reescribe el panel SOLO si su contenido cambió de verdad.
//
// updateUI() corre cada 250 ms y los paneles se armaban con `innerHTML = html`
// sin condición, así que cada refresco destruía y recreaba todos los botones
// aunque no hubiera cambiado nada. Eso rompía la interacción de dos maneras:
//
//   - El `click` solo se dispara si el mousedown y el mouseup caen en el mismo
//     elemento. Al reemplazarse el botón entre ambos, el click no llegaba nunca
//     y había que insistir hasta acertar dentro de la misma ventana de 250 ms.
//   - El `:hover` se reiniciaba en cada refresco, de ahí el parpadeo al pasar
//     el puntero por encima.
//
// `key` distingue de qué provincia o unidad es el panel: dos selecciones pueden
// generar el mismo HTML, pero los listeners capturan el id en su clausura, así
// que reaprovechar el DOM sin comparar la clave dejaría los botones apuntando a
// la selección anterior.
//
// Devuelve true solo si reconstruyó; quien llama debe volver a enganchar los
// listeners únicamente en ese caso, o los duplicaría.
function setPanelHTML(panel, key, html) {
  if (panel.__key === key && panel.__html === html) {
    redrawPendingIcons(panel);
    return false;
  }
  // Con un contador en pantalla (una obra en curso, por ejemplo) el texto sí
  // cambia cada minuto de juego, así que la comparación de arriba no basta para
  // proteger el click. Si el puntero está encima de un botón, el jugador está a
  // punto de pulsarlo: se aplaza la reescritura hasta que lo suelte. El panel se
  // refresca 4 veces por segundo, así que en cuanto el puntero se mueva se
  // aplica sola; lo único que se pospone es el texto, nunca una acción.
  // Solo cuando la CLAVE es la misma: si cambia (otra pestaña, otra categoría,
  // otra provincia) es el jugador quien lo ha pedido, y el puntero está justo
  // encima del botón que acaba de pulsar. Antes la guarda frenaba también eso,
  // y el cambio no se veía hasta mover el ratón fuera del botón.
  if (panel.__key === key && panel.querySelector("button:hover")) {
    redrawPendingIcons(panel);
    return false;
  }
  // Y lo mismo si se está escribiendo dentro: rehacer el panel se llevaría el
  // campo por delante a mitad de palabra. Una barra solo cuenta mientras se
  // arrastra: con el foco puesto y suelta, el panel tiene que seguir vivo.
  const foco = document.activeElement;
  if (panel.__key === key && panel.contains(foco) && foco.tagName === "INPUT" && (foco.type !== "range" || foco.matches(":active"))) {
    redrawPendingIcons(panel);
    return false;
  }
  panel.__key = key;
  panel.__html = html;
  panel.innerHTML = html;
  return true;
}

// Banderita en línea para acompañar al nombre de un país (docs: flags-data.js)
const flagSpan = (iso, color) =>
  `<span class="cc-flag sm" style="background:${flagCss(iso, color)}"></span>`;

export function initUI(h) {
  hooks = h;

  document.querySelectorAll(".tb-speeds button").forEach((b) => {
    b.addEventListener("click", () => hooks.onSpeed(parseInt(b.dataset.speed, 10)));
  });
  $("btn-save").addEventListener("click", () => hooks.onSave());
  $("btn-export").addEventListener("click", () => hooks.onExport());
  $("btn-newgame").addEventListener("click", () => hooks.onNewGame());
  $("btn-import").addEventListener("click", () => $("file-import").click());
  $("file-import").addEventListener("change", (e) => {
    if (e.target.files[0]) hooks.onImport(e.target.files[0]);
    e.target.value = "";
  });
  $("btn-continue").addEventListener("click", () => hooks.onContinue());
  $("btn-research").addEventListener("click", () => hooks.openResearch());
  $("btn-market").addEventListener("click", () => hooks.openMarket());
  $("btn-sound").addEventListener("click", switchSound);
  document.querySelectorAll("[data-log]").forEach((b) => b.addEventListener("click", () => verLog(b.dataset.log)));
  for (const [id, ico] of [["btn-save", "save"], ["btn-export", "export"], ["btn-import", "load"]]) $(id).innerHTML = ICONS[ico];
  paintSound();
  $("cc-play").addEventListener("click", () => {
    if (hooks.selCountry) hooks.onPlayCountry(hooks.selCountry);
  });
  renderDifficulty();
  renderScenarios();
}

function paintSound() {
  const b = $("btn-sound");
  b.innerHTML = isMuted() ? ICONS.sound_off : ICONS.sound_on;
  b.title = isMuted() ? "Sonido apagado · clic o M para encenderlo" : "Sonido encendido · clic o M para silenciar";
  b.setAttribute("aria-pressed", String(!isMuted()));
}

export function switchSound() {
  toast(toggleMute() ? "Sonido apagado" : "Sonido encendido");
  paintSound();
}

// Selector de dificultad de la ficha de país (pantalla de inicio)
function renderDifficulty() {
  const box = $("cc-difficulty");
  if (!box) return;
  const cur = hooks.difficulty || C.DEFAULT_DIFFICULTY;
  box.innerHTML = Object.entries(C.DIFFICULTIES)
    .map(([id, d]) => `<button data-diff="${id}" class="${id === cur ? "active" : ""}" title="${d.desc}">${d.name}</button>`)
    .join("");
  let desc = box.nextElementSibling;
  if (!desc || !desc.classList.contains("cc-diff-desc")) {
    desc = document.createElement("div");
    desc.className = "cc-diff-desc";
    box.after(desc);
  }
  desc.textContent = C.DIFFICULTIES[cur]?.desc || "";
  box.querySelectorAll("[data-diff]").forEach((b) =>
    b.addEventListener("click", () => {
      hooks.setDifficulty(b.dataset.diff);
      renderDifficulty();
    })
  );
}

// Campaña libre y escenarios, en la pantalla de inicio
export function renderScenarios() {
  const box = $("scenario-list");
  const cur = hooks.scenario || "";
  const card = (id, name, tag, meta) =>
    `<button class="sc-card${id === cur ? " active" : ""}" data-sc="${id}" aria-pressed="${id === cur}">
      <span class="sc-top"><span class="sc-name">${name}</span><span class="sc-tag">${tag}</span></span>
      <div class="sc-meta">${meta}</div></button>`;
  box.innerHTML = card("", "Campaña libre", "Larga", `Cualquier país. Ganas con el ${Math.round(C.VICTORY_VP_SHARE * 100)} % de los puntos de victoria`)
    + Object.entries(SCENARIOS).map(([id, s]) => card(id, s.name, s.reto, s.meta + (s.dias ? ` · ${s.dias} días` : ""))).join("");
  box.querySelectorAll("[data-sc]").forEach((b) => b.addEventListener("click", () => hooks.selectScenario(b.dataset.sc || null)));
}

function renderCardScenario(iso) {
  const box = $("cc-scenario");
  const s = SCENARIOS[hooks.scenario];
  box.classList.toggle("hidden", !s);
  $("cc-stats").classList.toggle("hidden", !!s);
  $("cc-play").textContent = s ? "Empezar escenario" : "Jugar como este país";
  if (!s) return;
  box.innerHTML = `${s.desc}<br><b>${s.meta}${s.dias ? ` en ${s.dias} días` : ""}.</b>
    ${s.paises.length > 1 ? `<div class="sc-lados">${s.paises.map((x) =>
      `<button data-lado="${x}" class="${x === iso ? "active" : ""}"><span class="cc-flag sm" style="background:${flagCss(x, S.countries[x].color)}"></span>${S.countries[x].name}</button>`).join("")}</div>` : ""}`;
  box.querySelectorAll("[data-lado]").forEach((b) => b.addEventListener("click", () => hooks.selectCountry(b.dataset.lado)));
}

// Presentación del escenario al empezar, y recordatorio al pulsar su nombre
export function showBriefing(state, onStart) {
  const s = SCENARIOS[state.scenario?.id];
  if (!s) return;
  showModal(s.name, `<p>${s.desc}</p>
    <p style="margin-top:10px;color:var(--text)"><b>${s.meta}${s.dias ? ` en ${s.dias} días` : ""}.</b></p>
    ${s.consejo ? `<p style="margin-top:10px">${s.consejo}</p>` : ""}`,
  [{ label: onStart ? "Empezar" : "Cerrar", cls: onStart ? "primary" : "", cb: onStart }]);
}

// Algo que pasa en mitad de un escenario
export function showScenarioEvent(ev, verEnMapa) {
  const premio = ev.recursos
    ? `<p class="ev-premio">${Object.entries(ev.recursos).map(([k, v]) => `<span>${ICONS[k]}+${C.fmtInt(v)}</span>`).join("")}</p>` : "";
  showModal(ev.titulo, `<p>${ev.texto}</p>${premio}`, [
    { label: "Cerrar" },
    ...(ev.pid ? [{ label: "Ver en el mapa", cls: "primary", cb: verEnMapa }] : []),
  ]);
}

const enDias = (min) => (min >= 1440 ? `${Math.floor(min / 1440)} d ${Math.floor((min % 1440) / 60)} h` : `${Math.max(0, Math.ceil(min / 60))} h`);
const turno = {}; // país → por qué provincia pendiente va el salto de cámara

export function updateObjective(state) {
  const box = $("objective");
  const p = scenarioProgress(state);
  box.classList.toggle("hidden", !p);
  if (!p) { box.dataset.key = ""; return; }
  const plazo = p.quedan === null ? "" : `Quedan ${enDias(p.quedan * 1440)}`;
  const car = p.carrera;
  const convoyes = convoyesEnMarcha(state);
  const carrera = car
    ? `<span class="ob-plazo">Tú: ${car.mia == null ? "sin empezar" : enDias(car.mia)}</span>
       <span class="ob-plazo${car.suya != null && (car.mia == null || car.suya < car.mia) ? " poco" : ""}">${car.rival ? `${S.countries[car.rival].name}: ${enDias(car.suya)}` : "Ningún rival ha empezado"}</span>`
    : "";
  const html = `<button class="ob-name" title="${p.def.meta} · clic para ver la misión">${p.def.name}</button>
    ${car ? "" : `<span class="ob-partes">${p.partes.map((x) =>
      `<button class="ob-p${x.ok ? " ok" : ""}" data-ob="${x.iso}" title="${S.countries[x.iso].name}${x.faltan?.length ? " · clic: ir a lo que falta" : ""}"><span class="cc-flag sm" style="margin:0;background:${flagCss(x.iso, S.countries[x.iso].color)}"></span>${x.ok ? "✓" : `${x.hecho}/${x.total}`}</button>`).join("")}</span>`}
    ${convoyes.map((c, i) =>
      `<button class="ob-p convoy" data-convoy="${i}" title="Convoy rumbo a ${S.provinces.get(c.hasta).name}: quedan ${c.vivos} de ${c.n} barcos · clic para verlo"><span class="cc-flag sm" style="margin:0;background:${flagCss(c.pais, S.countries[c.pais].color)}"></span>Convoy ${c.vivos}/${c.n} · ${enDias(c.min)}</button>`).join("")}
    ${carrera}${plazo ? `<span class="ob-plazo${p.quedan < 2 ? " poco" : ""}">${plazo}</span>` : ""}`;
  if (box.dataset.key === html) return; // sin cambios: no se rehace bajo el ratón
  box.dataset.key = html;
  box.innerHTML = html;
  box.querySelector(".ob-name").addEventListener("click", () => showBriefing(state));
  box.querySelectorAll("[data-convoy]").forEach((b) => b.addEventListener("click", () => {
    const c = convoyesEnMarcha(state)[b.dataset.convoy];
    if (c) hooks.onCenterProvince(c.pos);
  }));
  box.querySelectorAll("[data-ob]").forEach((b) => b.addEventListener("click", () => {
    const parte = p.partes.find((x) => x.iso === b.dataset.ob);
    if (!parte.faltan?.length) return hooks.onCenterCountry(parte.iso);
    turno[parte.iso] = ((turno[parte.iso] ?? -1) + 1) % parte.faltan.length;
    hooks.onCenterProvince(parte.faltan[turno[parte.iso]]);
  }));
}

// ---------- Pantalla de inicio ----------

export function showStart(hasSave) {
  $("start-screen").classList.remove("hidden");
  $("game-ui").classList.add("hidden");
  $("country-card").classList.add("hidden");
  $("btn-continue").classList.toggle("hidden", !hasSave);
}

export function showStartError(msg) {
  const el = $("start-error");
  el.textContent = msg;
  el.classList.remove("hidden");
}

export function updateCountryCard(iso) {
  const c = S.countries[iso];
  if (!c) return;
  const own = S.provinceList.filter((p) => p.country === iso);
  const pop = own.reduce((s, p) => s + (p.pop || 0), 0);
  const vp = own.reduce((s, p) => s + (p.vp || 0), 0);
  const totalVP = S.provinceList.reduce((s, p) => s + (p.vp || 0), 0) || 1;
  const capital = own.find((p) => p.capital);
  $("cc-flag").style.background = flagCss(iso, c.color);
  $("cc-name").textContent = c.name;
  $("cc-stats").innerHTML = `
    <div>Provincias: <b>${own.length}</b></div>
    <div>Población: <b>${(pop / 1e6).toFixed(1)} M</b></div>
    <div>Puntos de victoria: <b>${((vp / totalVP) * 100).toFixed(1)}%</b> del continente</div>
    <div>Capital: <b>${capital ? capital.name : "—"}</b></div>`;
  renderCardScenario(iso);
  $("country-card").classList.remove("hidden");
}

export function hideStart() {
  $("start-screen").classList.add("hidden");
}

export function showGame(state) {
  $("game-ui").classList.remove("hidden");
  lastLogId = 0;
  $("log-list").innerHTML = "";
  bajasVistas = null;
  reiniciarSala(state);
}

// ---------- Barra superior ----------

export function updateTopBar(state) {
  const c = S.countries[state.player];
  $("tb-flag").style.background = flagCss(state.player, c.color);
  $("tb-name").textContent = c.name;
  $("tb-date").textContent = C.fmtGameDate(state.time);

  const r = state.countries[state.player].resources;
  const flow = state.flow?.[state.player] || {};
  $("tb-resources").innerHTML = C.RES_INFO.map(({ key, name, icon }) => {
    const f = flow[key] || 0;
    const cls = f < 0 ? "delta neg" : "delta";
    const sign = f >= 0 ? "+" : "";
    return `<div class="res" title="${name}">${ICONS[key] || ""}<span>${C.fmtInt(r[key])}</span><span class="${cls}">${sign}${C.fmtInt(f)}/h</span></div>`;
  }).join("");

  document.querySelectorAll(".tb-speeds button").forEach((b) => {
    b.classList.toggle("active", parseInt(b.dataset.speed, 10) === state.speed);
  });

  // Guerras abiertas: antes no había ningún sitio que dijera contra quién luchas
  const wars = state.countries[state.player].wars.filter((iso) => !state.countries[iso]?.eliminated);
  const box = $("tb-wars");
  const key = wars.join(",");
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = wars.length
      ? `⚔ ${wars.map((iso) => `<span class="cc-flag" data-war-iso="${iso}" title="En guerra con ${S.countries[iso].name} · clic: ir a su capital" style="background:${flagCss(iso, S.countries[iso].color)}"></span>`).join("")}`
      : "";
    box.querySelectorAll("[data-war-iso]").forEach((el) =>
      el.addEventListener("click", () => hooks.onCenterCountry(el.dataset.warIso))
    );
  }
}

// ---------- Mercado de recursos ----------

export function showMarketPanel(state, onTrade) {
  const r = state.countries[state.player].resources;
  let body = `<p>Precio fijo en dinero. Comprar sale caro: el mercado sirve para salir de un apuro o colocar el excedente, no para sustituir a la industria.</p>
    <div class="mk-stock">Tesorería: <b>${C.fmtInt(r.money)}$</b></div>`;
  for (const [res, price] of Object.entries(C.MARKET)) {
    const info = C.RES_INFO.find((x) => x.key === res);
    body += `<div class="mk-row">${ICONS[res] || ""}<div class="mk-name">${info?.name ?? res}
        <span class="cost">Tienes ${C.fmtInt(r[res])} · compra ${price.buy}$ · venta ${price.sell}$ por unidad</span></div>
      <div class="mk-btns">
        ${C.MARKET_LOTS.map((q) => `<button class="btn small" data-mk="buy:${res}:${q}" ${r.money >= q * price.buy ? "" : "disabled"} title="Cuesta ${C.fmtInt(q * price.buy)}$">+${C.fmtInt(q)}</button>`).join("")}
        ${C.MARKET_LOTS.map((q) => `<button class="btn small" data-mk="sell:${res}:${q}" ${r[res] >= q ? "" : "disabled"} title="Ingresa ${C.fmtInt(q * price.sell)}$">−${C.fmtInt(q)}</button>`).join("")}
      </div></div>`;
  }
  showModal("💱 Mercado de recursos", body, [{ label: "Cerrar" }]);
  document.querySelectorAll("[data-mk]").forEach((b) =>
    b.addEventListener("click", () => {
      const [dir, res, q] = b.dataset.mk.split(":");
      onTrade(res, parseInt(q, 10), dir);
      showMarketPanel(state, onTrade); // se queda abierto con las cifras al día
    })
  );
}

// ---------- Panel de provincia ----------

// Dibuja TODOS los canvas de icono del panel con nitidez: el canvas se rasteriza
// a devicePixelRatio (si no, el navegador lo estira y se ve pixelado en pantallas
// con escala 125-150%) y el sprite se centra según el tamaño lógico de cada uno.
// Un icono cuyo dibujo aún se estaba cargando sale como símbolo OTAN (la caja
// con la X). Como el panel solo se reescribe si cambia su texto, se quedaba así
// para siempre. Se marca y se repinta en cuanto el dibujo esté listo.
function redrawPendingIcons(panel) {
  if (!panel.querySelector("canvas[data-pendiente]")) return;
  drawPanelIcons(panel, true);
}

function drawPanelIcons(panel, soloPendientes = false) {
  const dpr = window.devicePixelRatio || 1;
  panel.querySelectorAll(soloPendientes ? "canvas[data-pendiente]" : "canvas[data-symbol], canvas[data-building]").forEach((cv) => {
    const edificio = cv.dataset.building;
    const img = edificio
      ? buildingReady(edificio, cv.dataset.color)
      : spriteReady(cv.dataset.symbol, cv.dataset.color, cv.dataset.variant);
    const listo = !!img;
    if (soloPendientes && !listo) return;
    if (listo) delete cv.dataset.pendiente;
    else cv.dataset.pendiente = "1";
    const w = parseInt(cv.getAttribute("width"), 10) || 34;
    const h = parseInt(cv.getAttribute("height"), 10) || 28;
    cv.style.width = w + "px";
    cv.style.height = h + "px";
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const g = cv.getContext("2d");
    g.scale(dpr, dpr);
    g.imageSmoothingQuality = "high";
    if (edificio) {
      if (!img) return;
      const k = Math.min(w / img.width, h / img.height) * 0.9;
      g.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
      return;
    }
    drawUnitSymbol(g, cv.dataset.symbol, w / 2, h / 2, Math.round(Math.min(w, h) * 0.74), cv.dataset.color, {
      variant: cv.dataset.variant,
    });
  });
}

// Un coste con su icono; en rojo lo que no te alcanza.
const costChip = (ico, v, falta) =>
  `<span class="rc-c${falta ? " falta" : ""}">${ICONS[ico]}${C.fmtInt(v)}</span>`;

const unitCanvas = (def, color, w, h) =>
  `<canvas width="${w}" height="${h}" data-symbol="${def.icon}" data-variant="${def.id}" data-color="${color}"></canvas>`;

// Tarjeta de una unidad, la misma en Tropas, en el mar de al lado y en Alta mar.
// Pinchar la tarjeta abre la ficha; los botones conservan lo suyo.
function unitCard(state, u, { moveUnitId = null, ordenes = false, nota = "" } = {}) {
  const un = unitDef(u.type);
  if (!un) return "";
  const mine = u.owner === state.player;
  const pais = S.countries[u.owner];
  const vet = vetLevel(u);
  const max = maxHp(u.type);
  const pct = Math.max(0, Math.min(100, (u.hp / max) * 100));
  // La tropa que cruza el mar se dibuja como el transporte que la lleva
  const dibujo = aBordo(u) ? combatDef(u) : un;
  const sub = [mine ? "" : `<span style="color:${pais.color}">${pais.name}</span>`, aBordo(u) ? "embarcada" : "", nota]
    .filter(Boolean).join(" · ");
  const acts = ordenes && mine
    ? `<button class="btn small primary" data-move="${u.id}" ${moveUnitId === u.id ? "disabled" : ""}>Mover</button>${u.edgeLeft ? "" : strikeButtonsFor(state, u)}`
    : "";
  return `<div class="rc-card tr-card" data-unit="${u.id}" title="Abrir la ficha de la unidad">
    ${unitCanvas(dibujo, pais.color, 54, 42)}
    <div class="rc-info">
      <div class="rc-name">${un.name}${un.tier ? `<span class="rc-tier t${un.tier}">T${un.tier}</span>` : ""}${vet ? `<span class="up-chev">${"▲".repeat(vet)}</span>` : ""}</div>
      ${sub ? `<div class="tr-sub">${sub}</div>` : ""}
      <div class="tr-hp"><span class="tr-bar"><i style="width:${pct}%;background:${hpColor(pct)}"></i></span>
        <span title="Vida">${Math.round(u.hp)}/${max}</span><span title="Moral">${Math.round((u.morale ?? 1) * 100)} %</span></div>
    </div>
    ${acts ? `<div class="tr-acts">${acts}</div>` : ""}
  </div>`;
}

// Botón de golpe con misiles en filas de unidad propia (docs/MISSILES.md)
function strikeButtonsFor(state, u) {
  const sws = strikeWeaponsFor(u.type);
  if (!sws.length) return "";
  return sws
    .map(({ weapon }) => {
      const cd = u.mslCd?.[weapon.id] || 0;
      const nombre = weaponName(weapon, u.type); // el Tu-160M tira Kh-101, no JASSM
      if (cd > 0) {
        return `<button class="btn small" disabled title="${nombre}: siguiente disparo en ${Math.ceil(cd / 60)} h">${weapon.etiqueta || "🚀"} ${Math.ceil(cd / 60)}h</button>`;
      }
      // La etiqueta la pone el arma: una salva de artillería no es "un misil"
      const et = weapon.etiqueta || "🚀 Misil";
      const donde = weapon.objetivos === "celda-mar" ? "la CELDA DE MAR" : "la PROVINCIA";
      if (misilesDef(u.type)) {
        // Un barco dispara lo que lleva: se enseñan las salvas que le quedan
        const n = salvasDe(u, weapon);
        return `<button class="btn small" data-strike="${u.id}" data-strike-arma="${weapon.id}" ${n ? "" : "disabled"}
          title="${nombre}: ${n ? `salva de ${weapon.salva}, te quedan ${n}. Clic y elige ${donde} a batir` : "no le queda ninguno. Recarga en puerto o junto a un buque de suministros"}">${et} ×${n}</button>`;
      }
      return `<button class="btn small" data-strike="${u.id}" data-strike-arma="${weapon.id}" title="${nombre}: listo — ${C.fmtInt(weapon.coste.money)}$ + ${C.fmtInt(weapon.coste.fuel)} fuel. Clic y elige ${donde} a batir">${et}</button>`;
    })
    .join("");
}

// Pestaña abierta del panel de provincia. Vive fuera de la función porque el
// panel se repinta cuatro veces por segundo: si no, cada refresco te devolvería
// al resumen mientras intentas reclutar.
let ppTab = "resumen";
let ppProv = null;
let ppCat = null; // categoría abierta dentro de Reclutar (60 variantes no caben de una)

export function updateProvincePanel(state, selId, moveUnitId) {
  const panel = $("province-panel");
  // las celdas de mar no tienen entrada dinámica, pero sí panel (flota anclada)
  if (!selId || (!state.provinces[selId] && !S.provinces.get(selId)?.isSea)) {
    panel.classList.add("hidden");
    return;
  }
  panel.classList.remove("hidden");
  const p = S.provinces.get(selId);
  const ps = state.provinces[selId];

  // Celda de mar: panel mínimo con las naves ancladas
  if (p.isSea) {
    const units = unitsIn(state, selId).filter((u) => !u.embarked);
    let html = `<div class="pp-head"><span class="pp-name">Alta mar</span></div>`;
    html += `<div class="pp-body"><div class="pp-sub">Sector naval · las flotas viajan entre celdas de mar.</div>`;
    html += `<div class="pp-section"><h4>Flota (${units.length})</h4>`;
    if (!units.length) html += `<div class="garrison-note">Sin naves a la vista.</div>`;
    for (const u of units) html += unitCard(state, u, { moveUnitId, ordenes: true });
    html += `</div></div>`;
    if (!setPanelHTML(panel, `mar:${selId}:${moveUnitId}`, html)) return;
    drawPanelIcons(panel);
    panel.querySelectorAll("[data-move]").forEach((b) =>
      b.addEventListener("click", () => hooks.onMove(parseInt(b.dataset.move, 10)))
    );
    panel.querySelectorAll("[data-strike]").forEach((b) =>
      b.addEventListener("click", () => hooks.onStrike(parseInt(b.dataset.strike, 10), b.dataset.strikeArma))
    );
    panel.querySelectorAll(".tr-card[data-unit]").forEach((row) =>
      row.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        hooks.onSelectUnit(parseInt(row.dataset.unit, 10));
      })
    );
    return;
  }

  const ownerC = S.countries[ps.owner];
  const ctrl = controller(ps);
  const mine = ps.owner === state.player && (!ps.occupier || ps.occupier === state.player);
  const occupiedByMe = ps.occupier === state.player && ps.owner !== state.player;
  const vis = visibleProvinces(state);
  const it = intel(state); // niveles: strong = identifica unidades, union = al menos las cuenta
  const strongIntel = it.strong.has(selId);
  const anyIntel = it.union.has(selId);
  const ocupada = ps.occupier && ps.occupier !== ps.owner;

  const prod = {
    money: Math.round((p.prod.money || 0) * (ocupada ? C.OCCUPY_SHARE : 1)),
    supplies: Math.round(((p.prod.supplies || 0) + ps.buildings.industria * C.INDUSTRY_SUPPLIES) * (ocupada ? C.OCCUPY_SHARE : 1)),
    fuel: Math.round((p.prod.fuel || 0) * (ocupada ? C.OCCUPY_SHARE : 1)),
    manpower: Math.round(((p.prod.manpower || 0) + ps.buildings.reclutamiento * C.RECRUIT_MANPOWER) * (ocupada ? C.OCCUPY_SHARE : 1)),
  };

  // ---- Cabecera fija: lo que se quiere ver SIEMPRE, mires la pestaña que mires
  const cabecera = `
    <div class="pp-head">
      <span class="pp-name">${p.name}</span>
      <span class="pp-owner" style="color:${ownerC.color}">${flagSpan(ps.owner, ownerC.color)}${ownerC.name}</span>
    </div>
    <div class="pp-meta">${[
      C.TERRAIN_NAMES[p.terrain] || p.terrain,
      p.capital ? `<b class="star">★ Capital</b>` : "",
      `${(p.pop / 1e6).toFixed(1)} M hab.`,
      `<span title="Puntos de victoria">${p.vp} PV</span>`,
    ].filter(Boolean).join("<i>·</i>")}</div>
    <div class="pp-prod" title="Producción por hora de juego">
      ${C.RES_INFO.map(({ key, name }) =>
        `<div class="pp-res" title="${name} por hora">${ICONS[key] || ""}<b>${C.fmtInt(prod[key])}</b></div>`
      ).join("")}
    </div>
    ${ocupada ? `<div class="pp-warn">Ocupada por ${S.countries[ps.occupier].name} · rinde el ${Math.round(C.OCCUPY_SHARE * 100)} %</div>` : ""}`;

  // Trabajos en curso. Son DOS colas independientes: la obra (un edificio o una
  // anexión) y las gradas de reclutamiento. Construir ya no bloquea reclutar.
  const trabajo = (q) => {
    const esUnidad = q.kind === "unit" || q.kind === "naval";
    const label = esUnidad
      ? unitDef(q.type)?.name ?? q.type
      : q.kind === "annex"
        ? "Anexión"
        : C.BUILDINGS[q.type].name;
    const pct = Math.round((1 - q.minutesLeft / q.total) * 100);
    // miniatura del sprite de la unidad en construcción (variante real)
    const colorMio = S.countries[state.player].color;
    const thumb = esUnidad && unitDef(q.type)
      ? unitCanvas(unitDef(q.type), colorMio, 54, 42)
      : C.BUILDINGS[q.type]
        ? `<canvas width="54" height="42" data-building="${q.type}" data-color="${colorMio}"></canvas>`
        : "";
    return `<div class="rc-card job">${thumb}<div class="rc-info">
      <div class="rc-name">${label}<span class="job-pct">${pct} %</span></div>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="tr-sub">Quedan ${etaText(q.minutesLeft)}</div></div></div>`;
  };
  // Lo que se está construyendo en una provincia AJENA no es pública: hace falta
  // inteligencia fuerte (un dron, tropa al lado) para verla, igual que las
  // unidades. Antes se enseñaba la grada de cualquiera sin haber mirado nunca.
  const enObra = mine || occupiedByMe || strongIntel
    ? [ps.queue, ...(ps.recruits || [])].filter(Boolean)
    : [];

  // ---- Pestaña RESUMEN: en qué anda la provincia y qué hacer con el vecino
  let resumen = "";
  if (enObra.length) {
    resumen += `<div class="pp-section"><h4>En marcha (${enObra.length})</h4>${enObra.map(trabajo).join("")}</div>`;
  }
  if (occupiedByMe && !ps.queue) {
    const cost = ANNEX_COST(p.pop);
    resumen += `<div class="pp-section"><h4>Integración</h4>
      <div class="rc-card"><div class="rc-info"><div class="rc-name">Anexionar</div>
        <div class="rc-costs">${costChip("money", cost, state.countries[state.player].resources.money < cost)}<span class="rc-c">⏱ 5 días</span></div></div>
      <button class="rc-btn" id="pp-annex" ${state.countries[state.player].resources.money >= cost ? "" : "disabled"}>Anexionar</button></div></div>`;
  }
  // Diplomacia con el controlador extranjero
  if (ctrl !== state.player) {
    const war = atWar(state, state.player, ctrl);
    // El carácter se enseña: es su postura pública (discursos, desfiles,
    // presupuesto), no un secreto militar. Saber quién tienes al lado es parte
    // de la partida.
    const P = personalityOf(state, ctrl);
    resumen += `<div class="pp-section"><h4>Diplomacia — ${S.countries[ctrl].name}</h4>
      <div class="rc-card diplo-pers" title="${P.desc}"><span class="diplo-pers-ico">${P.icon}</span>
        <div class="rc-info"><div class="rc-name">${P.name}</div><div class="diplo-pers-desc">${P.desc}</div></div></div>
      <div class="diplo-row">
        ${war
          ? `<button class="btn small" id="pp-peace">Proponer paz</button>`
          : `<button class="btn small danger" id="pp-war">Declarar guerra</button>`}
      </div></div>`;
  }
  if (!resumen) {
    resumen = `<div class="garrison-note">Provincia tranquila: sin obras, sin gradas ocupadas y en casa.</div>`;
  }

  // ---- Pestaña CONSTRUIR
  let construir = "";
  if (mine) {
    const hasCoast = (S.edges.get(selId) || []).some((e) => S.provinces.get(e.to)?.isSea);
    for (const [key, b] of Object.entries(C.BUILDINGS)) {
      const level = (ps.buildings[key] || 0);
      // Nivel como tramos de una barra: de un vistazo, cuánto hay y cuánto cabe
      const niveles = `<div class="ob-lv" title="Nivel ${level} de ${b.max}">${Array.from({ length: b.max }, (_, i) => `<i${i < level ? ' class="on"' : ""}></i>`).join("")}</div>`;
      const tarjeta = (cls, abajo, boton) => `<div class="rc-card ${cls}">
          <canvas width="62" height="50" data-building="${key}" data-color="${S.countries[state.player].color}"></canvas>
          <div class="rc-info"><div class="rc-name">${b.name}</div>${niveles}
            <div class="tr-sub">${b.desc}</div>${abajo}</div>${boton}</div>`;
      if (key === "puerto" && !hasCoast) {
        construir += tarjeta("locked", `<div class="rc-lock">Requiere costa</div>`,
          `<button class="rc-btn" disabled title="${b.name}: esta provincia no tiene salida al mar">Construir</button>`);
        continue;
      }
      const maxed = level >= b.max;
      // El coste del SIGUIENTE nivel, con su `costGrowth`. Antes se pintaba el
      // coste base de nivel 0 para todo salvo la fortaleza (y a esa se le aplicaba
      // una fórmula lineal que tampoco era la del motor): el panel ofrecía un
      // puerto de nivel 3 por 30.000 $ cuando el motor cobraba 240.000, así que el
      // botón salía habilitado, el cobro fallaba y parecía que no se construía nada.
      const cost = buildingCost(key, level);
      const r = state.countries[state.player].resources;
      const afford = canAfford(state, state.player, cost);
      const obraOcupada = !!ps.queue;
      let why = "";
      if (maxed) why = "Nivel máximo alcanzado";
      else if (obraOcupada) why = "Ya hay una obra en curso en esta provincia (los edificios van de uno en uno)";
      else if (!afford) {
        const falta = [];
        if (r.money < cost.money) falta.push(`${C.fmtInt(cost.money - r.money)}$`);
        if (r.supplies < cost.supplies) falta.push(`${C.fmtInt(cost.supplies - r.supplies)} suministros`);
        why = "Recursos insuficientes: faltan " + falta.join(", ");
      }
      const abajo = maxed ? "" : `<div class="rc-costs">${costChip("money", cost.money, r.money < cost.money)}${
        cost.supplies ? costChip("supplies", cost.supplies, r.supplies < cost.supplies) : ""}</div>`;
      construir += tarjeta("", abajo,
        `<button class="rc-btn" data-build="${key}" ${maxed || obraOcupada || !afford ? "disabled" : ""} ${why ? `title="${why}"` : ""}>${maxed ? "Máx." : level ? "Mejorar" : "Construir"}</button>`);
    }
    if (ps.queue) construir = `<div class="pp-section">${trabajo(ps.queue)}</div>` + construir;
  }

  const enGradas = ps.recruits?.length || 0;

  function recruitSection(state, selId, ps) {
    const iso = state.player;
    const r = state.countries[iso].resources;
    const researched = state.countries[iso].researchedTier ?? 1; // tier inicial de toda partida (newGame)
    const gradasLlenas = enGradas >= C.RECRUIT_SLOTS;
    let html = "";
    if (enGradas) html += `<div class="pp-section">${(ps.recruits || []).map(trabajo).join("")}</div>`;
    if (gradasLlenas) {
      html += `<div class="garrison-note">Las ${C.RECRUIT_SLOTS} gradas están ocupadas. En cuanto salga una unidad se libera sitio.</div>`;
    }
    // Las categorías, como casillas con el dibujo de la unidad: 60 variantes de
    // una tirada eran diez pantallas de rueda para llegar a los barcos. Se abre
    // una y se ven sus tres tiers como tarjetas.
    const coastalP = (S.edges.get(selId) || []).some((e) => S.provinces.get(e.to)?.isSea);
    const color = S.countries[iso].color;
    const corto = { "Tanque (MBT)": "Tanque", "Buque de suministros": "Suministros", "Radar volador": "Radar aéreo" };
    const cats = [
      ...UNIT_CATEGORIES.map((c) => ({ ...c, label: corto[c.name] || c.name, marca: c.air ? "✈" : "" })),
      ...(coastalP ? NAVAL_CATEGORIES.map((c) => ({ ...c, label: corto[c.name] || c.name, marca: "⚓" })) : []),
    ].map((c) => ({ ...c, vs: doctrineVariants(state, iso, c.id) })).filter((c) => c.vs.length);
    if (!cats.some((c) => c.id === ppCat)) ppCat = cats[0]?.id ?? null;
    html += `<div class="rc-cats">${cats.map((c) => {
      const muestra = c.vs[0];
      return `<button class="rc-cat${c.id === ppCat ? " active" : ""}" data-ppcat="${c.id}" title="${c.name}">
        <canvas width="38" height="30" data-symbol="${muestra.icon}" data-variant="${muestra.id}" data-color="${color}"></canvas>
        <span>${c.label}</span>${c.marca ? `<i>${c.marca}</i>` : ""}</button>`;
    }).join("")}</div>`;

    const rowsFor = (variants) => {
      for (const u of variants) {
        const tier = u.tier ?? 1;
        const lockedTier = tier > researched;
        const lockedBase = u.air && (ps.buildings.aerobase || 0) < tier;
        const lockedPort = isNaval(u.id) && (ps.buildings.puerto || 0) < (u.minPortLevel ?? 1);
        const afford = r.money >= u.cost.money && r.supplies >= u.cost.supplies
          && r.manpower >= u.cost.manpower && r.fuel >= (u.cost.fuel || 0);
        let req = "";
        if (lockedTier) req = ` · 🔒 investigación T${tier}`;
        else if (lockedBase) req = ` · 🔒 Base aérea nivel ${tier}`;
        else if (lockedPort) req = ` · 🔒 Puerto nivel ${u.minPortLevel ?? 1}`;
        // Motivo(s) completo(s) para el tooltip al pasar el cursor
        const why = [];
        if (u.doctrine && u.doctrine !== state.countries[iso].doctrine) why.push("⚠ Doctrina incompatible con tu país");
        if (lockedTier) why.push(`🔒 Requiere investigación: ${TIERS.find((t) => t.id === tier)?.name ?? "nivel " + tier} (tier ${tier})`);
        if (lockedBase) why.push(`✈ Requiere Base aérea nivel ${tier} construida en ESTA provincia`);
        if (lockedPort) why.push(`⚓ Requiere Puerto nivel ${u.minPortLevel ?? 1} en esta provincia`);
        if (gradasLlenas) why.push(`🏭 Las ${C.RECRUIT_SLOTS} gradas de la provincia están ocupadas`);
        if (!afford) {
          const falta = [];
          if (r.money < u.cost.money) falta.push(`${C.fmtInt(u.cost.money - r.money)}$`);
          if (r.supplies < u.cost.supplies) falta.push(`${C.fmtInt(u.cost.supplies - r.supplies)} suministros`);
          if (r.manpower < u.cost.manpower) falta.push(`${C.fmtInt(u.cost.manpower - r.manpower)} MO`);
          if (r.fuel < (u.cost.fuel || 0)) falta.push(`${C.fmtInt(u.cost.fuel - r.fuel)} combustible`);
          why.push("Recursos insuficientes: faltan " + falta.join(", "));
        }
        const bloqueada = lockedTier || lockedBase || lockedPort;
        html += `<div class="rc-card${bloqueada ? " locked" : ""}" ${why.length ? `title="${why.join("&#10;")}"` : ""}>
          <canvas width="70" height="54" data-symbol="${u.icon}" data-variant="${u.id}" data-color="${color}"></canvas>
          <div class="rc-info">
            <div class="rc-name">${u.name}<span class="rc-tier t${tier}">T${tier}</span></div>
            <div class="rc-costs">${costChip("money", u.cost.money, r.money < u.cost.money)}${costChip("supplies", u.cost.supplies, r.supplies < u.cost.supplies)}${costChip("manpower", u.cost.manpower, r.manpower < u.cost.manpower)}<span class="rc-c">⏱ ${etaText(u.buildHours * 60 * C.BUILD_TIME_MULT)}</span></div>
            ${u.nota ? `<div class="tr-sub">${u.nota}</div>` : ""}
            ${req ? `<div class="rc-lock">${req.replace(/^ · /, "")}</div>` : ""}
          </div>
          <button class="rc-btn" data-recruit="${u.id}" ${bloqueada || gradasLlenas || !afford ? "disabled" : ""}>Reclutar</button>
        </div>`;
      }
    };
    const abierta = cats.find((c) => c.id === ppCat);
    if (abierta) rowsFor(abierta.vs);
    return html;
  }

  // ---- Pestaña TROPAS: guarnición y mar de al lado
  // Guarnición con niveles de inteligencia (estilo CoN): con inteligencia fuerte
  // se ven las unidades exactas; débil (solo adyacencia) muestra contactos "?".
  const units = anyIntel ? unitsIn(state, selId).filter((u) => !u.embarked && seVe(state, state.player, u)) : [];
  const shownUnits = strongIntel ? units : units.filter((u) => u.owner === state.player);
  const desconocidos = units.length - shownUnits.length;
  let tropas = "";
  // Mover toda la guarnición propia de golpe (las paradas; las que viajan siguen su ruta)
  const movable = units.filter((u) => u.owner === state.player && !u.edgeLeft);
  if (movable.length > 1) {
    tropas += `<button class="rc-btn tr-all" id="pp-move-all" title="Elige el destino para las ${movable.length} unidades paradas">Mover todas (${movable.length})</button>`;
  }
  if (!anyIntel) tropas += `<div class="garrison-note">Sin inteligencia: provincia fuera de tu zona de visión.</div>`;
  else if (desconocidos > 0) {
    tropas += `<div class="garrison-note">❓ Contactos sin identificar: ${desconocidos} unidad(es). Envía un dron o entra con tus tropas para identificarlas.</div>`;
  }
  if (anyIntel && !units.length) tropas += `<div class="garrison-note">Sin unidades.</div>`;
  for (const u of shownUnits) {
    tropas += unitCard(state, u, {
      moveUnitId, ordenes: !u.edgeLeft, nota: u.edgeLeft && u.owner === state.player ? "en marcha" : "",
    });
  }

  // Flota en las celdas de mar adyacentes. Los barcos se botan AL MAR, no dentro
  // de la provincia, así que sin esto construías un portaviones, mirabas el puerto
  // y no veías nada: el barco estaba en el océano de al lado, sin que nada lo dijera.
  const seaEdges = (S.edges.get(selId) || []).map((e) => e.to).filter((id) => S.provinces.get(id)?.isSea);
  let flota = [];
  if (seaEdges.length) {
    for (const seaId of seaEdges) {
      for (const u of unitsIn(state, seaId)) {
        if (u.embarked) continue;
        if (u.owner !== state.player && !vis.has(seaId)) continue;
        flota.push(u);
      }
    }
    if (flota.length) {
      tropas += `<div class="pp-section"><h4>Mar adyacente (${flota.length})</h4>`;
      for (const u of flota) tropas += unitCard(state, u, { nota: "en alta mar" });
      tropas += `</div>`;
    }
  }

  // ---- Pestañas. Antes iba todo en una tira: para reclutar un barco había que
  // pasar por los diez edificios y las sesenta variantes de tierra. Cada cosa en
  // la suya, y el panel no crece más que su caja.
  const pestanas = [
    { id: "resumen", ico: ICONS.flag, label: "Resumen", badge: enObra.length || "" },
    mine ? { id: "construir", ico: ICONS.build, label: "Obras", badge: ps.queue ? 1 : "" } : null,
    mine ? { id: "reclutar", ico: ICONS.war, label: "Reclutar", badge: `${enGradas}/${C.RECRUIT_SLOTS}` } : null,
    { id: "tropas", ico: ICONS.unit, label: "Tropas", badge: units.length + flota.length || "" },
  ].filter(Boolean);
  if (ppProv !== selId) { ppTab = "resumen"; ppProv = selId; } // provincia nueva, pestaña de siempre
  if (!pestanas.some((t) => t.id === ppTab)) ppTab = "resumen";

  const cuerpos = { resumen, construir, reclutar: mine ? recruitSection(state, selId, ps) : "", tropas };
  const html = cabecera +
    `<div class="pp-tabs">${pestanas.map((t) =>
      `<button class="pp-tab${t.id === ppTab ? " active" : ""}" data-pptab="${t.id}" title="${t.label}">
        <span class="pp-tab-ico">${t.ico}</span><span class="pp-tab-lab">${t.label}</span>${t.badge ? `<span class="pp-tab-badge">${t.badge}</span>` : ""}
      </button>`).join("")}</div>` +
    `<div class="pp-body">${cuerpos[ppTab] || ""}</div>`;

  if (!setPanelHTML(panel, `prov:${selId}:${moveUnitId}:${ppTab}:${ppCat}`, html)) return;

  // Iconos de unidad en los canvas del panel
  drawPanelIcons(panel);

  // La pestaña se recuerda mientras la provincia siga seleccionada, y el cambio
  // se pinta al momento en vez de esperar al refresco del bucle.
  panel.querySelectorAll("[data-pptab]").forEach((b) =>
    b.addEventListener("click", () => {
      ppTab = b.dataset.pptab;
      updateProvincePanel(state, selId, moveUnitId);
    })
  );
  panel.querySelectorAll("[data-ppcat]").forEach((b) =>
    b.addEventListener("click", () => {
      ppCat = b.dataset.ppcat;
      updateProvincePanel(state, selId, moveUnitId);
    })
  );
  panel.querySelectorAll("[data-build]").forEach((b) =>
    b.addEventListener("click", () => hooks.onBuild(selId, b.dataset.build))
  );
  panel.querySelectorAll("[data-recruit]").forEach((b) =>
    b.addEventListener("click", () => hooks.onRecruit(selId, b.dataset.recruit))
  );
  panel.querySelectorAll("[data-move]").forEach((b) =>
    b.addEventListener("click", () => hooks.onMove(parseInt(b.dataset.move, 10)))
  );
  panel.querySelectorAll("[data-strike]").forEach((b) =>
    b.addEventListener("click", () => hooks.onStrike(parseInt(b.dataset.strike, 10), b.dataset.strikeArma))
  );
  // La fila entera abre la ficha de la unidad; los botones internos conservan lo suyo.
  panel.querySelectorAll(".tr-card[data-unit]").forEach((row) =>
    row.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      hooks.onSelectUnit(parseInt(row.dataset.unit, 10));
    })
  );
  const annex = panel.querySelector("#pp-annex");
  if (annex) annex.addEventListener("click", () => hooks.onAnnex(selId));
  panel.querySelector("#pp-move-all")?.addEventListener("click", () =>
    hooks.onMove(movable[0].id, movable.map((u) => u.id))
  );
  const war = panel.querySelector("#pp-war");
  if (war) war.addEventListener("click", () => hooks.onWarDecl(ctrl));
  const peace = panel.querySelector("#pp-peace");
  if (peace) peace.addEventListener("click", () => hooks.onPeacePropose(ctrl));
}

// ---- Panel de unidad (clic en una ficha del mapa, estilo CoN) ----

// Nombre legible de una categoría del motor ("caza" → "Caza", "destructor" → "Destructor")
const CAT_NAMES = Object.fromEntries(
  [...UNIT_CATEGORIES, ...NAVAL_CATEGORIES, SEALIFT_CATEGORY].map((c) => [c.id, c.name])
);

// Barra horizontal etiquetada (HP, moral, experiencia)
function meter(label, pct, text, color) {
  const w = Math.max(0, Math.min(100, pct));
  return `<div class="up-meter"><span class="up-mlabel">${label}</span>
    <span class="up-mbar"><i style="width:${w}%;background:${color}"></i></span>
    <span class="up-mval">${text}</span></div>`;
}

// Color de la barra de HP: verde → ámbar → rojo. Por debajo de RETREAT_HP la
// unidad se retira sola del combate, así que ese umbral ya se marca en rojo.
function hpColor(hp) {
  if (hp <= C.RETREAT_HP) return "var(--danger)";
  if (hp < 60) return "var(--accent)";
  return "var(--ok)";
}

function etaText(mins) {
  const m = Math.max(0, mins);
  return m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.max(1, Math.round(m))} min`;
}

function provName(pid) {
  const p = S.provinces.get(pid);
  if (!p) return "—";
  return p.isSea ? "Alta mar" : p.name;
}

// ¿Hay enemigos en guerra en la misma celda? Mismo criterio que el motor: las
// unidades en tránsito no combaten (ver tickCombat en js/engine/combat.js).
// Parte de combate: contra quién pelea esta unidad, con cuánta vida le queda a
// cada bando y a qué ritmo se están haciendo daño. Antes la batalla era una "X"
// en el mapa y nada más: no había forma de saber quién ganaba ni cuánto faltaba.
//
// El ritmo NO se recalcula aquí: sale de lo que el motor midió en el último paso
// de combate (`dmgInPerH` / `dmgOutPerH` en js/engine/combat.js). Rehacer la
// fórmula en la interfaz habría creado una segunda verdad que se separa de la
// primera al primer cambio de balance.
// Unidades de la provincia con las que ESTA puede formar: mismo dueño, mismo
// dominio (tierra, aire o mar nunca se mezclan), quietas y libres. Se ofrece una
// por una, igual que se desacopla una por una, y con un botón para meterlas
// todas de golpe cuando ya se sabe lo que se quiere.
// Ficha compacta de una unidad dentro de una pila o formación. Enseña el % de
// vida, NO los puntos: desde que cada unidad tiene su propio máximo, un "95"
// suelto no se puede comparar con nada — puede ser 95/100 (sano) o 95/115
// (tocado), y en una pila naval convivirían un 92 de corbeta con un 459 de
// portaviones. El número absoluto sigue estando en el tooltip.
function unitChip(o, activa) {
  const max = maxHp(o.type);
  const pct = Math.round((o.hp / max) * 100);
  const nombre = unitDef(o.type)?.name ?? o.type;
  return `<button class="up-chip${activa ? " active" : ""}" data-up-pick="${o.id}"
    title="${nombre} · ${Math.round(o.hp)} de ${max} HP">${pct}%</button>`;
}

function formarSection(state, u) {
  const dom = domainOf(u.type);
  const cand = state.units.filter(
    (x) => !x.dead && x.id !== u.id && x.owner === u.owner && x.pos === u.pos &&
      !x.embarked && !x.edgeLeft && !x.path?.length && !x.formation && domainOf(x.type) === dom
  );
  const propia = u.embarked || u.edgeLeft || u.path?.length;
  if (propia) {
    return `<div class="up-stack"><span class="up-mlabel">Formación</span>
      <div class="up-hint">Tiene que estar quieta y desembarcada para formar.</div></div>`;
  }
  if (!cand.length) {
    return `<div class="up-stack"><span class="up-mlabel">Formación</span>
      <div class="up-hint">No hay ninguna otra unidad ${dom === "aire" ? "aérea" : dom === "naval" ? "naval" : "terrestre"} libre en esta provincia con la que formar.</div></div>`;
  }
  let h = `<div class="up-stack"><span class="up-mlabel">Formar unidad (hasta ${MAX_MEMBERS})</span><div class="up-chips">`;
  for (const o of cand.slice(0, 12)) {
    h += `<button class="btn small" data-up-merge="${o.id}" title="Une ${unitDef(o.type)?.name} a esta unidad">⊞ ${unitDef(o.type)?.name}</button>`;
  }
  h += `</div>`;
  if (cand.length > 1) {
    const todos = [u.id, ...cand.map((x) => x.id)].slice(0, MAX_MEMBERS);
    h += `<button class="btn small primary" data-up-merge-all="${todos.join(",")}">⊞ Formar con ${todos.length - 1} más</button>`;
  }
  h += `<div class="up-hint">Tierra, aire y mar no se mezclan. La columna avanza al paso del más lento.</div></div>`;
  return h;
}

function battleSection(state, u) {
  const enLaCelda = state.units.filter(
    (x) => !x.dead && !x.embarked && !x.edgeLeft && x.pos === u.pos &&
      !soloMira(x.type) // drones y radar volador no combaten (combat.js)
  );
  const enemigos = enLaCelda.filter((x) => atWar(state, u.owner, x.owner));
  const propios = enLaCelda.filter((x) => !atWar(state, u.owner, x.owner));
  if (!enemigos.length) return "";

  const suma = (list, campo) => list.reduce((s, x) => s + (x[campo] || 0), 0);
  const hpEnemigo = suma(enemigos, "hp");
  const hpPropio = suma(propios, "hp");
  const pegamos = suma(propios, "dmgOutPerH");
  const pegan = suma(enemigos, "dmgOutPerH");
  // Pronóstico simple: HP del bando ÷ daño por hora que recibe. No cuenta
  // retiradas ni refuerzos, y se dice, para que nadie lo lea como una promesa.
  const horas = (hp, dph) => (dph > 0 ? etaText((hp / dph) * 60) : "—");

  const fila = (x) => {
    const T = unitDef(x.type);
    const c = S.countries[x.owner];
    const hp = Math.max(0, Math.round(x.hp));
    const caida = x.dmgInPerH > 0 ? ` · cae en ${horas(x.hp, x.dmgInPerH)}` : "";
    return `<div class="bt-row${x.id === u.id ? " bt-me" : ""}">
      <span class="bt-name">${flagSpan(x.owner, c.color)}${T?.name || x.type}${T?.air ? " ✈" : ""}</span>
      <span class="bt-bar"><i style="width:${Math.max(0, Math.min(100, hp))}%;background:${hpColor(hp)}"></i></span>
      <span class="bt-val">${hp}<span class="cost">${caida}</span></span>
    </div>`;
  };

  // APOYO AÉREO. Una aeronave parada sobre una batalla pelea en ella como una
  // ficha más, y pega fuerte (un bombardero bate a infantería a 23, más que un
  // carro). Eso ya funcionaba, pero no lo decía nadie: había que descubrirlo por
  // accidente. Aquí se cuenta quién apoya, cuánto suma y —lo que de verdad
  // decide— si hay antiaéreo enfrente, que es lo único que derriba aviones en
  // una batalla (ataque 24 contra el 1 de la infantería).
  const esAire = (x) => !!unitDef(x.type)?.air;
  const aireMio = propios.filter(esAire);
  const aireSuyo = enemigos.filter(esAire);
  const aa = (list) => list.filter((x) => unitDef(x.type)?.category === "antiaereo");
  let apoyo = "";
  if (aireMio.length || aireSuyo.length) {
    const linea = (list, quien) => list.length
      ? `${quien} <b>${list.length}</b> (${Math.round(suma(list, "dmgOutPerH"))} HP/h)`
      : "";
    apoyo += `<div class="bt-line">✈ <b>Apoyo aéreo</b>: ${
      [linea(aireMio, "tuyo:"), linea(aireSuyo, "enemigo:")].filter(Boolean).join(" · ")
    }. Una aeronave parada sobre la batalla pelea en ella; si se va o despega, deja de sumar.</div>`;
  }
  // Si la ficha abierta es la que apoya, lo que le interesa es si la pueden tocar
  if (unitDef(u.type)?.air) {
    const aaSuyo = aa(enemigos);
    apoyo += aaSuyo.length
      ? `<div class="bt-line">⚠ <b>Antiaéreo enfrente</b> (${aaSuyo.length}): te bate a
         ${Math.round(u.dmgInPerH || 0)} HP/h. Es lo único que derriba aviones en una batalla; sal o
         cállalo con un antirradar.</div>`
      : `<div class="bt-line">🛡 <b>Sin antiaéreo enfrente</b>: la tropa de tierra apenas puede
         dispararte (ataque 1 contra aviones), así que apoyas casi sin encajar.</div>`;
  }

  // Escudo de retaguardia (docs/UNITS.md): al jugador hay que DECIRLE por qué su
  // obús encaja poco, o no entiende qué le protege ni cuándo deja de hacerlo.
  let cobertura = "";
  if (esRetaguardia(u.type)) {
    const frente = enLaCelda.some((x) => x.owner === u.owner && !esRetaguardia(x.type));
    cobertura = frente
      ? `<div class="bt-line">🛡 <b>A cubierto</b>: es apoyo y tiene primera línea delante, así que
         encaja solo el ${Math.round(C.REAR_COVER_DMG * 100)} % del fuego terrestre. El fuego aéreo y las
         salvas de artillería sí le llegan enteros.</div>`
      : `<div class="bt-line">⚠ <b>Sin frente delante</b>: es apoyo peleando al descubierto y encaja el
         fuego terrestre entero. Métele una unidad de línea en la provincia.</div>`;
  }

  return `<div class="pp-section bt-sec"><h4>⚔ Combate en ${provName(u.pos)}</h4>
    ${cobertura}
    ${apoyo}
    <div class="bt-line">Lleva <b>${etaText(u.battleMinutes || 0)}</b> de pelea.
      El daño es continuo: no hay turnos, las dos partes se desgastan a la vez.</div>
    <div class="bt-line">Esta unidad recibe <b>${Math.round(u.dmgInPerH || 0)} HP/h</b>
      e inflige <b>${Math.round(u.dmgOutPerH || 0)} HP/h</b>.</div>
    <div class="bt-side">Enemigo · ${Math.round(hpEnemigo)} HP · cae en <b>${horas(hpEnemigo, pegamos)}</b></div>
    ${enemigos.map(fila).join("")}
    <div class="bt-side">Tu bando · ${Math.round(hpPropio)} HP · aguanta <b>${horas(hpPropio, pegan)}</b></div>
    ${propios.map(fila).join("")}
    <div class="garrison-note">Por debajo de ${C.RETREAT_HP} HP o ${Math.round(C.RETREAT_MORALE * 100)} % de moral, una unidad se retira sola a una provincia vecina.</div>
  </div>`;
}

function inBattle(state, u) {
  if (u.edgeLeft) return false;
  return state.units.some(
    (e) => !e.dead && !e.embarked && !e.edgeLeft && e.pos === u.pos && e.owner !== u.owner && atWar(state, e.owner, u.owner)
  );
}

// Las 3 categorías contra las que esta unidad pega más fuerte: lectura rápida
// de "para qué sirve", como la ficha de unidad de CoN.
function topAttacks(T) {
  return Object.entries(T.attack || {})
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, v]) => `${CAT_NAMES[k] || k} <b>${v}</b>`)
    .join(" · ");
}

function avgDefense(T) {
  const vals = Object.values(T.defense || {});
  if (!vals.length) return "—";
  return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
}

export function updateUnitPanel(state, ui) {
  const panel = $("unit-panel");
  if (!state || (!ui.selUnit && !ui.selUnknownPid)) {
    panel.classList.add("hidden");
    return;
  }

  // Contacto sin identificar: se puede seleccionar, pero no revela nada
  if (!ui.selUnit) {
    panel.classList.remove("hidden");
    const html = `<div class="up-head">
        <div class="up-title"><span class="up-name">Contacto sin identificar</span>
        <span class="up-sub">${provName(ui.selUnknownPid)} · ${ui.selUnknownCount || 1} unidad(es)</span></div>
        <button class="up-close" id="up-close" title="Cerrar">✕</button>
      </div>
      <div class="garrison-note">Inteligencia insuficiente: solo detectas su presencia. Envía un dron o acerca tus tropas para identificar el material.</div>`;
    if (!setPanelHTML(panel, `desconocido:${ui.selUnknownPid}`, html)) return;
    panel.querySelector("#up-close").addEventListener("click", () => hooks.onCloseUnit());
    return;
  }

  const u = state.units.find((x) => x.id === ui.selUnit && !x.dead);
  const T = u && unitDef(u.type);
  // Se ha perdido de vista al submarino: la ficha abierta no puede seguir diciendo dónde está
  if (!T || (esSubmarino(u.type) && !seVe(state, state.player, u))) {
    panel.classList.add("hidden");
    return;
  }

  panel.classList.remove("hidden");
  const mine = u.owner === state.player;
  const color = S.countries[u.owner].color;
  const vet = vetLevel(u);
  const exp = Math.round(u.exp || 0);
  const nextVet = C.VET_LEVELS[vet]; // undefined en el nivel máximo
  const hp = Math.max(0, u.hp);
  const morale = Math.round((u.morale ?? 1) * 100);

  // Estado operativo: en marcha (con destino y llegada) > en combate > embarcada > lista
  let estado, estadoCls;
  if (u.embarked) {
    estado = "A bordo de un portaviones";
    estadoCls = "up-st-sea";
  } else if (u.edgeLeft) {
    const dest = u.path?.length ? u.path[u.path.length - 1] : u.edgeLeft.to;
    // Tropa de tierra cruzando el mar: va embarcada y pelea como un transporte
    const mar = !isNaval(u.type) && !unitDef(u.type)?.air && (aBordo(u) || S.provinces.get(u.edgeLeft.to)?.isSea);
    estado = `${mar ? "⚓ Embarcada" : "En marcha"} → <b>${provName(dest)}</b> · llega en ${etaText(u.edgeLeft.minutesLeft)}`;
    estadoCls = "up-st-move";
  } else if (inBattle(state, u)) {
    estado = "⚔ En combate";
    estadoCls = "up-st-fight";
  } else if (u.task?.kind === "patrol") {
    // Patrulla CON ORDEN (a diferencia de la órbita visual de cualquier avión
    // parado fuera de base): tiene cuenta atrás y vuelve sola a base al agotarse.
    estado = `🎯 Patrullando ${provName(u.pos)} · vuelve en ${etaText(u.task.minutesLeft)}`;
    estadoCls = "up-st-move";
  } else if (airLoadout(u.type)) {
    // Para una aeronave, estar quieta no es un estado único: o está en pista o
    // está gastando horas de vuelo dando vueltas sobre la posición SIN orden.
    const psU = state.provinces[u.pos];
    const enBase = psU && controller(psU) === u.owner && (psU.buildings?.aerobase || 0) >= 1;
    estado = enBase ? "🛬 En base · lista para despegar" : "✈ En patrulla sobre la posición";
    estadoCls = enBase ? "up-st-idle" : "up-st-move";
  } else {
    estado = "Lista · sin órdenes";
    estadoCls = "up-st-idle";
  }

  // La caza se añade a CUALQUIER estado: marchando dice a dónde y a por quién,
  // y parada explica por qué sigue moviéndose sola cuando el blanco se retira.
  if (u.task?.kind === "hunt") {
    const presa = state.units.find((x) => x.id === u.task.targetId && !x.dead);
    if (presa) estado += ` · ⚔ a por <b>${unitDef(presa.type)?.name}</b> en ${provName(presa.pos)}`;
  }

  // Orden permanente (js/engine/standing.js): lo que la unidad va a seguir
  // haciendo sola. Se dice SIEMPRE, también con el aparato posado en pista, que
  // es justo cuando el jugador se pregunta por qué no hace nada.
  if (u.standing?.kind === "patrol") {
    const en = provName(u.standing.pid);
    estado += u.task?.kind === "patrol"
      ? " · 🔁 patrulla permanente"
      : ` · 🔁 repostando: volverá a patrullar <b>${en}</b>`;
  } else if (u.standing?.kind === "fire") {
    const blanco = state.units.find((x) => x.id === u.standing.targetId && !x.dead);
    if (blanco) estado += ` · 🔁 batiendo a <b>${unitDef(blanco.type)?.name}</b> hasta nueva orden`;
  }

  const doc = T.doctrine ? DOCTRINES[T.doctrine]?.name.replace("Doctrina ", "") : null;
  const meta = [CAT_NAMES[T.category] || T.category, T.tier ? `T${T.tier}` : null, doc].filter(Boolean).join(" · ");

  let html = `<div class="up-head">
      ${unitCanvas(T, color, 84, 66)}
      <div class="up-title">
        <span class="up-name">${T.name}${T.air ? " ✈" : ""}${isNaval(u.type) ? " ⚓" : ""}</span>
        <span class="up-sub" style="color:${color}">${flagSpan(u.owner, color)}${S.countries[u.owner].name}</span>
        <span class="up-sub">${meta}</span>
      </div>
      <button class="up-close" id="up-close" title="Cerrar (Esc)">✕</button>
    </div>
    <div class="up-status ${estadoCls}">${estado}</div>
    <div class="up-where">Posición: <b>${provName(u.pos)}</b></div>`;

  // Pertenece a una formación: se dice arriba del todo, porque cambia el sentido
  // de todo lo que viene debajo (las órdenes van a la columna entera).
  const F = u.formation ? formationSummary(state, u.formation) : null;
  if (F) html += formationHead(state, F, mine);

  const hpMax = maxHp(u.type);
  html += meter("HP", (hp / hpMax) * 100, `${Math.round(hp)} / ${hpMax}`, hpColor((hp / hpMax) * 100));
  html += meter("Moral", morale, `${morale} %`, morale < 30 ? "var(--danger)" : "#6fa8d9");
  html += meter("Exp", nextVet ? (exp / nextVet) * 100 : 100, nextVet ? `${exp} / ${nextVet}` : "máx", "#c9a227");
  html += `<div class="up-vet">Veteranía: ${
    vet
      ? `<span class="up-chev">${"▲".repeat(vet)}</span> nivel ${vet} <span class="cost">(+${vet * Math.round(C.VET_BONUS_PER_LEVEL * 100)}% ataque y defensa)</span>`
      : "sin experiencia"
  }</div>`;

  // Aeronaves: se muestra la velocidad REAL del aparato (F-16A a 2.120 km/h), no
  // la cifra con la que el motor lo mueve. El mapa no está a escala de vuelo —lo
  // mismo que pasa con los alcances de misil, ver docs/AIR-COMBAT.md— así que el
  // ritmo de tablero se enseña aparte y etiquetado, sin fingir que son lo mismo.
  const L = airLoadout(u.type);
  const velReal = L?.velocidadKmH;
  html += `<div class="up-stats">
      <div><span>Velocidad</span><b>${velReal ? velReal.toLocaleString("es-ES") + " km/h" : aBordo(u) ? `${C.SEALIFT_SPEED} km/h (en el mar)` : T.speed + " km/h"}</b></div>
      ${velReal ? `<div title="El mapa no está a escala de vuelo: este es el ritmo con el que cruza provincias"><span>Ritmo en mapa</span><b>${T.speed}</b></div>` : ""}
      <div><span>Captura</span><b>${T.captures ? "sí" : "no"}</b></div>
      ${navalAA(u.type) ? `<div title="Alcance al que su misil de zona engancha a un avión atacante. La cifra es la probabilidad de tocarlo; la furtividad del atacante la recorta"><span>Antiaéreo propio</span><b>${navalAA(u.type).km} km · ${Math.round(navalAA(u.type).pk * 100)} %</b></div>
      <div title="Probabilidad de DERRIBAR un misil que ya viene hacia el buque. Es la última barrera: Phalanx, Kashtan, ESSM"><span>Intercepta misiles</span><b>${Math.round(navalAA(u.type).ciws * 100)} %</b></div>` : isNaval(u.type) ? `<div title="Un submarino no dispara a aeronaves ni sumergido ni en superficie: es su gran vulnerabilidad"><span>Antiaéreo propio</span><b>ninguno</b></div>` : ""}
      ${!airLoadout(u.type) && scoutRangeKm(u.type) ? `<div title="Descubre unidades enemigas a esta distancia aunque el territorio no sea tuyo. El círculo verde del mapa lo enseña"><span>Reconocimiento</span><b>${scoutRangeKm(u.type)} km</b></div>` : ""}
      ${airRangeKm(u.type) ? `<div title="Distancia máxima en línea recta desde su base (aeródromo propio o portaviones). El disco del mapa la enseña centrada en la base"><span>Radio de acción</span><b>${airRangeKm(u.type).toLocaleString("es-ES")} km</b></div>
      <div title="${canOverfly(u) ? "Entra en espacio aéreo y aguas ajenas sin que cuente como declaración de guerra" : "Entrar en espacio aéreo neutral exige declarar la guerra: solo los drones y los furtivos pasan sin más"}"><span>Sobrevuelo sin guerra</span><b>${canOverfly(u) ? "sí" : "no"}</b></div>` : ""}
      <div><span>Defensa media</span><b>${avgDefense(T)}</b></div>
      ${artilleryRange(u.type) ? `<div title="Con ⚔ Atacar bate fichas enemigas a esta distancia sin moverse del sitio"><span>Alcance de tiro</span><b>${artilleryRange(u.type)} km</b></div>
      <div title="Minutos de juego hasta la próxima salva"><span>Recarga</span><b>${u.artyCd > 0 ? Math.ceil(u.artyCd) + " min" : "lista"}</b></div>` : ""}
    </div>
    <div class="up-atk"><span class="up-mlabel">Mejor ataque</span> ${topAttacks(T)}</div>`;

  // En combate: el parte de la batalla va lo primero, que es lo que urge
  if (inBattle(state, u)) html += battleSection(state, u);
  // Aeronaves: sensores y carga de misiles (docs/AIR-COMBAT.md)
  if (airLoadout(u.type)) html += airSection(state, u, mine);
  // Con qué sale a volar: misiones de fábrica y ajuste hueco a hueco
  if (mine && airLoadout(u.type)) html += cargaSection(state, u);
  // Sus interruptores de fuego automático, solo en las propias
  if (mine && airLoadout(u.type) && T.category !== "awacs") html += roeSection(state, u);
  // Portaviones: cubierta de vuelo con su ala embarcada
  if (isCarrier(u.type)) html += carrierSection(state, u, mine);
  if (mine) html += batallaSection(state, u);
  if (mine) html += sensoresSection(state, u);
  if (mine) html += misilesSection(state, u);
  html += suministroSection(state, u, mine);

  // Órdenes: solo sobre unidades propias (las enemigas son ficha informativa)
  if (mine) {
    const moving = !!u.edgeLeft || !!u.path?.length;
    const puedePatrullar = airLoadout(u.type) && !u.embarked;
    // Los drones NO entran en el combate de provincia (combat.js los salta), así
    // que la orden de atacar no haría nada: el aparato volaría hasta el enemigo y
    // se quedaría ahí mirando. Los armados sí disparan, pero desde el panel de
    // radar, no con este botón.
    const esDron = soloMira(u.type);
    html += `<div class="up-actions">
      <button class="btn small primary" data-up-move="${u.id}" ${u.embarked ? 'disabled title="Está embarcada: desembárcala primero"' : ""}>Mover</button>
      <button class="btn small danger" data-up-attack="${u.id}" ${u.embarked || esDron ? "disabled" : ""}
        title="${esDron
          ? T.category === "awacs" ? "Va DESARMADO: es el radar de la flota. Ponlo a patrullar o embárcalo."
            : (Object.keys(unitArmas(u) || {}).length
              ? "Los drones no entran en el combate de provincia. Este va ARMADO: dispara desde el panel de radar, eligiendo arma y contacto."
              : "Este dron va DESARMADO: es un sensor, no un cazador. Su trabajo es descubrir enemigos con su radio de reconocimiento.")
          : canShell(u.type)
            ? `Elige una ficha enemiga en el mapa: si está a menos de ${artilleryRange(u.type)} km le dispara SIN moverse. Si está más lejos, avanza hacia ella.`
            : "Elige una ficha enemiga en el mapa: esta unidad irá a por ella y la seguirá si se mueve"}">${canShell(u.type) ? `⚔ Atacar (${artilleryRange(u.type)} km)` : "⚔ Atacar"}</button>
      ${puedePatrullar ? `<button class="btn small" data-up-patrol="${u.id}"
        title="Vuela a la provincia elegida y patrulla ahí durante ${Math.round(C.AIR_PATROL_MINUTES / 60)} h de juego; al agotarse vuelve sola a base">🎯 Patrullar</button>` : ""}
      <button class="btn small" data-up-stop="${u.id}" ${moving || airLoadout(u.type) ? "" : "disabled"}
        title="${airLoadout(u.type) ? "Cancela la misión y vuelve al aeródromo propio más cercano" : "Termina el tramo actual y se detiene"}">${airLoadout(u.type) ? "🛬 Volver a base" : "Detener"}</button>
      ${u.standing ? `<button class="btn small" data-up-cease="${u.id}"
        title="${u.standing.kind === "patrol"
          ? "Deja de relanzar la patrulla: cuando vuelva a base se queda en pista"
          : "La pieza deja de batir el blanco, sin moverse del sitio"}">✋ ${u.standing.kind === "patrol" ? "Fin de patrulla" : "Alto el fuego"}</button>` : ""}
      <button class="btn small" data-up-center="${u.pos}">Centrar</button>
      ${u.edgeLeft ? "" : strikeButtonsFor(state, u)}
      <button class="btn small danger" data-up-disband="${u.id}" title="Licencia la unidad: deja de pagar su mantenimiento. Sin reembolso.">Desbandar</button>
    </div>
    <div class="up-hint">Con la unidad seleccionada, <b>clic derecho</b> en una provincia la envía allí.</div>`;
  }

  // Formación: sustituye a la pila cuando la unidad pertenece a una. Enseña el
  // total sumado (que es lo que se pidió al seleccionar el carro) y cada miembro
  // con su botón de desacoplar, de uno en uno.
  if (F) {
    html += `<div class="up-stack">
      <span class="up-mlabel">${esc(F.name)} (${F.n})</span>
      <div class="up-stats">
        <div><span>HP del conjunto</span><b>${Math.round(F.hp)} / ${F.hpMax}</b></div>
        <div title="Va al paso del miembro más lento: ese es el precio de mezclar armas"><span>Ritmo de la columna</span><b>${F.speed} ${unitDef(F.speedType)?.name ? `(${unitDef(F.speedType).name})` : ""}</b></div>
        <div title="Solo la infantería y la motorizada toman provincias"><span>Puede capturar</span><b>${F.captures ? "sí" : "no"}</b></div>
        ${F.rangoKm ? `<div title="Con ⚔ Atacar, las piezas con alcance abren fuego sin moverse y el resto de la columna mantiene posición"><span>Alcance de tiro</span><b>${F.rangoKm} km</b></div>` : ""}
      </div>
      <div class="up-chips">`;
    for (const o of F.members) {
      const act = o.id === u.id ? " active" : "";
      html += unitChip(o, o.id === u.id);
    }
    html += `</div>`;
    if (mine) {
      html += `<div class="up-chips">`;
      for (const o of F.members) {
        html += `<button class="btn small" data-up-detach="${o.id}" title="Saca ${unitDef(o.type)?.name} de la formación">⊟ ${unitDef(o.type)?.name}</button>`;
      }
      html += `</div><button class="btn small danger" data-up-dissolve="${F.id}">Deshacer formación</button>`;
    }
    html += `</div>`;
  } else {
    // Resto de la pila: las demás unidades del mismo tipo apiladas en la celda
    const stack = (ui.selStackIds || []).filter((id) => id !== u.id);
    if (stack.length) {
      html += `<div class="up-stack"><span class="up-mlabel">Pila (${stack.length + 1})</span><div class="up-chips">`;
      html += unitChip(u, true);
      for (const id of stack) {
        const o = state.units.find((x) => x.id === id && !x.dead);
        if (!o) continue;
        html += unitChip(o, false);
      }
      html += `</div>`;
      if (mine) html += `<button class="btn small" id="up-move-all">Mover toda la pila (${stack.length + 1})</button>`;
      html += `</div>`;
    }
    // Formar con lo que haya en la provincia. Se ofrece SIEMPRE que haya con
    // quién, aunque sean de tipos distintos —que es el caso interesante: carro
    // más infantería—, y el motivo del veto se dice antes de intentarlo.
    if (mine) html += formarSection(state, u);
  }

  // La clave lleva la pila seleccionada porque `onAttack` la captura en su clausura.
  if (!setPanelHTML(panel, `unidad:${ui.selUnit}:${(ui.selStackIds || []).join(",")}`, html)) return;
  drawPanelIcons(panel);

  panel.querySelector("#up-close").addEventListener("click", () => hooks.onCloseUnit());
  panel.querySelectorAll("[data-up-move]").forEach((b) =>
    b.addEventListener("click", () => hooks.onMove(parseInt(b.dataset.upMove, 10)))
  );
  panel.querySelectorAll("[data-up-patrol]").forEach((b) =>
    b.addEventListener("click", () => hooks.onPatrol(parseInt(b.dataset.upPatrol, 10)))
  );
  panel.querySelectorAll("[data-up-attack]").forEach((b) =>
    b.addEventListener("click", () => hooks.onAttack(parseInt(b.dataset.upAttack, 10), ui.selStackIds))
  );
  panel.querySelectorAll("[data-up-stop]").forEach((b) =>
    b.addEventListener("click", () => hooks.onStop(parseInt(b.dataset.upStop, 10)))
  );
  panel.querySelectorAll("[data-roe]").forEach((b) =>
    b.addEventListener("click", () => hooks.onRoe(parseInt(b.dataset.unit, 10), b.dataset.roe))
  );
  // Misiles del barco: las barras y las mezclas solo tocan el borrador
  const probar = (celdas) => { mslBorrador = { id: u.id, celdas }; panel.__key = null; updateUnitPanel(state, ui); };
  panel.querySelectorAll("[data-msl-preset]").forEach((b) => b.addEventListener("click", () =>
    probar(presetsCeldas(u.type).find((p) => p.key === b.dataset.mslPreset).celdas)));
  panel.querySelectorAll("[data-msl-barra]").forEach((b) => {
    const base = mslBorrador?.celdas || celdasDe(u);
    b.addEventListener("input", () => {
      // Mientras se arrastra se mueven las cifras y las otras barras, sin rehacer nada
      const x = ajustarCeldas(u.type, base, b.dataset.mslBarra, +b.value);
      panel.querySelectorAll("[data-msl-barra]").forEach((o) => {
        if (o !== b) o.value = x[o.dataset.mslBarra];
        o.nextElementSibling.textContent = x[o.dataset.mslBarra];
      });
    });
    b.addEventListener("change", () => {
      probar(ajustarCeldas(u.type, base, b.dataset.mslBarra, +b.value));
      panel.querySelector(`[data-msl-barra="${b.dataset.mslBarra}"]`)?.focus({ preventScroll: true }); // para seguir con las flechas
    });
  });
  panel.querySelector("[data-msl-cancela]")?.addEventListener("click", () => probar(celdasDe(u)));
  panel.querySelector("[data-msl-ok]")?.addEventListener("click", () => {
    const { celdas } = mslBorrador;
    mslBorrador = null;
    panel.__key = null; // que se rehaga aunque el puntero siga sobre el botón
    hooks.onCeldas([u.id], celdas);
  });
  panel.querySelector("[data-msl-copia]")?.addEventListener("click", () =>
    hooks.onCeldas(state.units.filter((o) => !o.dead && o.id !== u.id && o.formation === u.formation && o.type === u.type).map((o) => o.id), celdasDe(u)));
  const campo = panel.querySelector("#form-nombre");
  if (campo) {
    const antes = campo.value;
    campo.addEventListener("focus", () => campo.select());
    campo.addEventListener("keydown", (e) => {
      if (e.key === "Escape") campo.value = antes;
      if (e.key === "Enter" || e.key === "Escape") campo.blur();
    });
    campo.addEventListener("change", () => {
      if (campo.value === antes) return;
      // Que se rehaga aunque el HTML salga igual: al borrar un nombre automático
      // el resultado es el mismo y el campo se quedaría vacío.
      panel.__html = null;
      hooks.onRename(campo.dataset.fid, campo.value);
    });
  }
  panel.querySelectorAll("[data-deck-board]").forEach((b) =>
    b.addEventListener("click", () =>
      hooks.onBoard(parseInt(b.dataset.deckBoard, 10), parseInt(b.dataset.deckCarrier, 10))
    )
  );
  panel.querySelectorAll("[data-join-type]").forEach((b) =>
    b.addEventListener("click", () => hooks.onJoin(b.dataset.joinType, parseInt(b.dataset.joinCarrier, 10)))
  );
  panel.querySelectorAll("[data-join-cancel]").forEach((b) =>
    b.addEventListener("click", () => hooks.onJoinCancel(parseInt(b.dataset.joinCancel, 10)))
  );
  panel.querySelectorAll("[data-deck-max]").forEach((b) =>
    b.addEventListener("click", () => hooks.onBoardMax(parseInt(b.dataset.deckMax, 10)))
  );
  panel.querySelectorAll("[data-carga-mision]").forEach((b) =>
    b.addEventListener("click", () => hooks.onCargaMision(parseInt(b.dataset.cargaUnit, 10), b.dataset.cargaMision))
  );
  panel.querySelectorAll("[data-carga-arma]").forEach((b) =>
    b.addEventListener("click", () =>
      hooks.onCargaArma(parseInt(b.dataset.cargaUnit, 10), b.dataset.cargaArma, parseInt(b.dataset.cargaDelta, 10))
    )
  );
  panel.querySelectorAll("[data-up-cease]").forEach((b) =>
    b.addEventListener("click", () => hooks.onCease(parseInt(b.dataset.upCease, 10)))
  );
  panel.querySelectorAll("[data-up-center]").forEach((b) =>
    b.addEventListener("click", () => hooks.onCenter(b.dataset.upCenter))
  );
  panel.querySelectorAll("[data-strike]").forEach((b) =>
    b.addEventListener("click", () => hooks.onStrike(parseInt(b.dataset.strike, 10), b.dataset.strikeArma))
  );
  panel.querySelector("[data-dirigir]")?.addEventListener("click", () => hooks.onDirigir(u.id));
  panel.querySelector("[data-salva]")?.addEventListener("click", () => hooks.onSalva(u.id, apunta === "escoltas"));
  panel.querySelectorAll("[data-apunta]").forEach((b) => b.addEventListener("click", () => {
    apunta = b.dataset.apunta;
    panel.__key = null; // que se rehaga aunque el puntero siga sobre el botón
    updateUnitPanel(state, ui);
  }));
  panel.querySelector("[data-radar-off]")?.addEventListener("click", () => hooks.onRadarBarco(u.id));
  panel.querySelector("[data-anillo]")?.addEventListener("click", (e) => hooks.onAnillo(e.currentTarget.dataset.anillo));
  panel.querySelectorAll("[data-up-pick]").forEach((b) =>
    b.addEventListener("click", () => hooks.onSelectUnit(parseInt(b.dataset.upPick, 10)))
  );
  panel.querySelectorAll("[data-up-disband]").forEach((b) =>
    b.addEventListener("click", () => hooks.onDisband(parseInt(b.dataset.upDisband, 10)))
  );
  panel.querySelectorAll("[data-up-radar]").forEach((b) =>
    b.addEventListener("click", () => hooks.onRadar(parseInt(b.dataset.upRadar, 10)))
  );
  panel.querySelectorAll("[data-up-land]").forEach((b) =>
    b.addEventListener("click", () =>
      hooks.onLand(parseInt(b.dataset.upLand, 10), parseInt(b.dataset.upCarrier, 10))
    )
  );
  panel.querySelectorAll("[data-up-launch]").forEach((b) =>
    b.addEventListener("click", () => hooks.onLaunchAir(parseInt(b.dataset.upLaunch, 10)))
  );
  panel.querySelectorAll("[data-up-merge]").forEach((b) =>
    b.addEventListener("click", () => hooks.onMerge([u.id, parseInt(b.dataset.upMerge, 10)]))
  );
  panel.querySelectorAll("[data-up-merge-all]").forEach((b) =>
    b.addEventListener("click", () =>
      hooks.onMerge(b.dataset.upMergeAll.split(",").map((x) => parseInt(x, 10)))
    )
  );
  panel.querySelectorAll("[data-up-detach]").forEach((b) =>
    b.addEventListener("click", () => hooks.onDetach(parseInt(b.dataset.upDetach, 10)))
  );
  panel.querySelectorAll("[data-up-dissolve]").forEach((b) =>
    b.addEventListener("click", () => hooks.onDissolve(b.dataset.upDissolve))
  );
  panel.querySelector("#up-move-all")?.addEventListener("click", () => hooks.onMove(u.id, ui.selStackIds));
}

// ---- Aeronaves: sensores, armamento y radar (docs/AIR-COMBAT.md) ----

// Bloque de la ficha de unidad: alcance del radar, munición por arma y rearme.
// Interruptores de cabina: contra qué abre fuego sola esta ficha. Dos palancas,
// aire y tierra, como las de un panel de verdad — arriba automático, abajo a
// mano. Es lo que decide qué hace patrolAutoFire con ella cada chequeo.
// Ojos y oídos de un barco, del radar volador o del helicóptero antisubmarino.
// Primero para qué sirve y a qué distancia; el nombre del aparato, detrás. Los dos
// puntos de color son los de los círculos del mapa.
function sensoresSection(state, u) {
  const s = sensoresAhora(state, u);
  if (!s) return "";
  const km = (n) => `<b>${n.toLocaleString("es-ES")} km</b>`;
  const linea = (color, texto, nombre) => `<div class="up-radarline">${
    color ? `<span style="color:${color}">◯</span> ` : ""}${texto} <span class="cost">· ${nombre}</span></div>`;
  const sub = esSubmarino(u.type);
  let html = "";
  if (s.superficie) {
    html += linea("#78beff", `${sub ? "Oye" : "Ve"} barcos a ${km(s.superficie)} y dice cuáles son a ${km(s.identifica)}`,
      s.ojo ? `gracias al ${s.ojo} de a bordo` : sub ? "sonar pasivo" : "radar de superficie");
  }
  if (s.aereo && !airLoadout(u.type)) html += linea("", `Ve aviones a ${km(s.aereo)} y se lo dice a tus cazas`, "radar aéreo");
  if (s.sonar) html += linea("#c88cff", `Oye submarinos a ${km(s.sonar)}; quietos o modernos, a menos`, s.oido ? `gracias al ${s.oido} de a bordo` : "sonar");
  else if (isNaval(u.type)) html += `<div class="garrison-note">No oye submarinos: llévalo con una fragata, un destructor o un helicóptero antisubmarino.</div>`;
  if (sub) {
    const quieto = !u.edgeLeft && !u.path?.length;
    html += `<div class="up-radarline">🔇 Te oyen al <b>${Math.round(ruidoDe(u) * 100)} %</b> de la distancia normal <span class="cost">· ${
      quieto ? "quieto: así es como se tiende una emboscada" : "navegando; parado harías la mitad de ruido"}</span></div>`;
  }
  return html ? `<div class="pp-section"><h4>Qué ve y qué oye</h4>${html}</div>` : "";
}

function roeSection(state, u) {
  const roe = roeOf(u);
  const armas = airWeapons(u); // { weapon, left, total }
  const tieneAA = armas.some((a) => a.weapon?.tipo === "aa");
  const tieneAS = armas.some((a) => a.weapon?.tipo === "as");
  const palanca = (campo, etiqueta, activo, hay, ayuda) => `
    <button class="cockpit${activo ? " on" : ""}${hay ? "" : " vacia"}" data-roe="${campo}" data-unit="${u.id}"
      title="${hay ? ayuda : "Esta aeronave no lleva armas de ese tipo"}" ${hay ? "" : "disabled"}>
      <span class="ck-label">${etiqueta}</span>
      <span class="ck-body"><span class="ck-bat"></span><span class="ck-nut"></span></span>
      <span class="ck-state">${!hay ? "—" : activo ? "AUTO" : "MANUAL"}</span>
    </button>`;
  return `<div class="pp-section"><h4>Fuego automático</h4>
    <div class="roe-panel">
      ${palanca("aire", "AIRE", roe.aire && tieneAA, tieneAA,
        "AUTO: dispara sola a las aeronaves enemigas que detecte a tiro. MANUAL: solo disparas tú, desde el panel de radar.")}
      ${palanca("tierra", "TIERRA", roe.tierra && tieneAS, tieneAS,
        "AUTO: castiga sola blancos de tierra y barcos que tu país vea. MANUAL: eliges tú el blanco y el arma (un Maverick cuesta 2.500 $).")}
    </div>
    <div class="garrison-note">${airLoadout(u.type)?.asw
      ? "En TIERRA/AUTO suelta el torpedo en cuanto oye un submarino, en vuelo o embarcado: a bordo se turnan solos alrededor del portaviones."
      : "Solo dispara sola cuando está EN VUELO: parada en su base, no gasta nada."}</div>
  </div>`;
}

// Carga de combate del escuadrón: con qué sale a volar. Cuatro misiones de
// fábrica y el ajuste a mano, hueco por hueco. Solo aparece en las fichas propias
// que tengan algo que elegir (AIR_CARGAS), y solo se puede tocar donde se rearma:
// base aérea propia o cubierta de un portaviones parado.
function cargaSection(state, u) {
  const C = cargaDef(u.type);
  if (!C) return "";
  const armas = unitArmas(u);
  const actual = cargaMision(u);
  const huecos = cargaHuecos(armas);
  const blocker = rearmBlocker(state, u);
  const bloqueado = !!blocker;

  const chips = misionesDe(u.type).map((m) => {
    const on = actual === m.key;
    const resumen = Object.entries(m.armas)
      .map(([id, n]) => (AIR_WEAPONS[id]?.nombre || id) + " ×" + n)
      .join(", ");
    return `<button class="carga-mision${on ? " on" : ""}" data-carga-unit="${u.id}" data-carga-mision="${m.key}"
      ${bloqueado && !on ? "disabled" : ""} title="${m.ayuda}&#10;&#10;${resumen}">${m.nombre}</button>`;
  }).join("");

  let html = `<div class="pp-section"><h4>Carga de combate</h4>
    <div class="carga-misiones">${chips}
      <button class="carga-mision${actual === "propia" ? " on" : ""}" data-carga-unit="${u.id}" data-carga-mision="propia"
        ${bloqueado && actual !== "propia" ? "disabled" : ""}
        title="Tu propia mezcla, hueco a hueco, con los botones de abajo">A mano</button>
    </div>
    <div class="carga-huecos">Ocupa <b>${huecos}</b> de ${C.plazas} huecos</div>`;

  // Ajuste fino: una fila por arma compatible. Cada toque monta la carga nueva en
  // el acto —el escuadrón está en su base, no hay nada que esperar para decidir—
  // y es el rearme quien cobra y tarda lo suyo en llenar los raíles.
  html += `<div class="carga-editor">`;
  for (const id of C.compatibles) {
    const w = AIR_WEAPONS[id];
    if (!w) continue;
    const n = armas[id] || 0;
    const tope = C.tope?.[id] ?? Infinity;
    const lleno = huecos >= C.plazas || n >= tope;
    const clase = w.tipo === "aa" ? "aire-aire" : w.antibuque ? "antibuque" : "aire-suelo";
    const fuera = C.porFuera?.includes(id);
    html += `<div class="carga-row${n ? "" : " vacio"}"
      title="${w.nombre} · ${clase} · ${effRange(w)} km · −${w.danio} HP · reponer uno: ${w.rearmeMin} min y ${w.coste.money} $${fuera ? " · no cabe dentro: el avión deja de ser furtivo" : ""}">
      <span class="up-wname">${w.nombre}</span>
      <span class="up-wtag">${clase} · ${effRange(w)} km${fuera ? " · por fuera" : ""}</span>
      <button class="carga-pm" data-carga-unit="${u.id}" data-carga-arma="${id}" data-carga-delta="-1"
        ${bloqueado || n <= 0 ? "disabled" : ""} title="Quitar uno">−</button>
      <span class="carga-n">${n}</span>
      <button class="carga-pm" data-carga-unit="${u.id}" data-carga-arma="${id}" data-carga-delta="1"
        ${bloqueado || lleno ? "disabled" : ""} title="${n >= tope ? `Como mucho lleva ${tope}` : lleno ? "No quedan huecos libres" : "Añadir uno"}">+</button>
    </div>`;
  }
  html += `</div>`;

  if (C.porFuera?.some((id) => armas[id])) {
    html += `<div class="garrison-note">Con armas por fuera <b>no es furtivo</b>: los radares lo ven de lejos y no puede cruzar países neutrales.</div>`;
  }
  if (bloqueado) {
    html += `<div class="garrison-note">La carga se cambia en tierra: ${blocker.toLowerCase()}.</div>`;
  } else {
    html += `<div class="garrison-note">Las armas que entran salen del pañol: cada misil cuesta su dinero y sus minutos de pista.</div>`;
  }
  return html + `</div>`;
}

function airSection(state, u, mine) {
  const armas = airWeapons(u);
  const radar = radarRangeKm(u);
  const rcs = rcsOf(u);
  let html = `<div class="pp-section"><h4>Sensores y armamento</h4>
    <div class="up-radarline">📡 Radar de detección: <b>${radar} km</b></div>`;
  if (rcs > 0) {
    // Lo que de verdad importa del furtivo: a qué distancia lo cogen. Se ilustra
    // con un radar de caza moderno (1.000 km, el del F-22) como vara de medir.
    html += `<div class="up-radarline">🛡 Firma radar: <b>−${Math.round(rcs * 100)}%</b>
      <span class="cost">· un radar de caza puntero (1.000 km) te vería a ${Math.round(1000 * (1 - rcs))} km</span></div>`;
  }

  if (!armas.length && unitDef(u.type)?.category === "awacs") {
    html += `<div class="garrison-note">Sin armamento: lo que ve lo ven tus barcos y tus cazas.</div></div>`;
    return html;
  }
  if (!armas.length) {
    html += `<div class="garrison-note">Aparato de reconocimiento puro: sin armamento.</div></div>`;
    return html;
  }

  for (const { weapon: w, left, total } of armas) {
    const vacio = left <= 0;
    html += `<div class="up-wrow${vacio ? " vacio" : ""}" title="${w.nombre} · guía ${w.guia} · ${Math.round(w.pk * 100)}% de impacto base · alcance real ${w.rangoKm} km (${effRange(w)} en escala de teatro)">
      <span class="up-wname">${w.nombre}</span>
      <span class="up-wtag">${w.tipo === "aa" ? "aire-aire" : w.antibuque ? "antibuque" : "aire-suelo"} · ${effRange(w)} km · −${w.danio} HP</span>
      <span class="up-wammo">${left}<span class="cost">/${total}</span></span>
    </div>`;
  }

  if (mine) {
    const st = rearmStatus(state, u);
    if (st && !st.completo) {
      if (st.blocker) {
        html += `<div class="up-rearm warn">Rearme detenido: ${st.blocker}</div>`;
      } else if (st.sinRecursos) {
        html += `<div class="up-rearm warn">Sin recursos para reponer ${st.weapon.nombre}</div>`;
      } else {
        html += `<div class="up-rearm">Rearmando ${st.weapon.nombre} · ${Math.ceil(st.minutosRestantes)} min</div>`;
      }
    } else if (st?.completo) {
      html += `<div class="up-rearm ok">Carga completa</div>`;
    }
    html += `<button class="btn small primary" data-up-radar="${u.id}" style="margin-top:8px">📡 Abrir radar</button>`;
    // Apontaje: solo si hay un portaviones propio con plaza en ESTE sector de mar
    for (const c of landingOptions(state, u)) {
      const libre = carrierCapacity(c) - aircraftAboard(state, c).length;
      html += `<button class="btn small" data-up-land="${u.id}" data-up-carrier="${c.id}" style="margin-top:6px">
        🛬 Aterrizar en ${unitDef(c.type)?.name} <span class="cost">(${libre} ${libre === 1 ? "libre" : "libres"})</span></button>`;
    }
  }
  html += `</div>`;
  return html;
}

// Cubierta de vuelo de un portaviones: plazas y ala embarcada. El buque mueve
// su aviación con él, así que esta lista viaja con el grupo de combate.
// Misiles de un barco propio (docs/MISSILES.md §8). Arriba lo que LLEVA; debajo, el
// reparto que se está probando. Mover una barra no toca nada: el cambio se paga y
// tarda, así que se confirma con un botón que enseña antes cuánto cuesta.
//
// El borrador vive fuera del panel, que se rehace cuatro veces por segundo.
let mslBorrador = null; // { id, celdas }
const CELDA_COLOR = { sam: "#6fa8dc", tomahawk: "#d9a441", asroc: "#6fc080", kalibrAb: "#e8705f", kalibrAs: "#6fc080" };

function misilesSection(state, u) {
  const D = misilesDef(u.type);
  if (!D) return "";
  const hay = misilesDe(u);
  const elegido = celdasDe(u);
  if (mslBorrador?.id !== u.id) mslBorrador = null;
  const x = mslBorrador?.celdas || elegido;
  const cambia = D.opciones.some((id) => (x[id] || 0) !== (elegido[id] || 0));
  const total = dotacion(u);
  const linea = (id, n) => `<b>${hay[id] || 0}</b>/${n} ${nombreMisil(u.type, id)}`;
  const cargando = Object.keys(total).some((id) => (hay[id] || 0) < total[id]);

  let html = `<div class="pp-section"><h4>Misiles</h4>
    <div class="msl-hay">${Object.entries(total).filter(([, n]) => n > 0).map(([id, n]) => `<span>${linea(id, n)}</span>`).join("")}</div>`;
  if (cargando) {
    const c = costeRecarga(state, u);
    html += c.motivo
      ? `<div class="garrison-note">Faltan ${c.n} y no se reponen: ${c.motivo}.</div>`
      : `<div class="garrison-note">⏳ ${{ puerto: "Cargando en puerto", parado: "Cargando del buque de suministros", navegando: "Cargando sobre la marcha" }[c.modo]}: faltan ${c.n}, ~${Math.max(1, Math.ceil(c.horas))} h y ${C.fmtInt(c.money)}$.</div>`;
  }

  // Reparto de las celdas
  const actual = presetDe(u.type, x);
  if (D.celdas) html += `<div class="carga-huecos"><b>${D.celdas}</b> celdas para repartir. Cada cuadro es un misil.</div>
    <div class="msl-celdas">${D.opciones.map((id) => `<i style="background:${CELDA_COLOR[id]}"></i>`.repeat(x[id] || 0)).join("")}</div>
    <div class="carga-misiones">${presetsCeldas(u.type).map((p) =>
      `<button class="carga-mision${actual === p.key ? " on" : ""}" data-msl-preset="${p.key}" title="${p.ayuda}">${p.nombre}</button>`).join("")}</div>`;
  for (const id of D.opciones) {
    const w = MISSILES[id];
    html += `<label class="msl-row" style="border-left-color:${CELDA_COLOR[id]}" title="${w.ayuda}&#10;Reponer uno: ${C.fmtInt(w.costeUd.money)}$">
      <span><b>${w.para}</b><small>${nombreMisil(u.type, id)}</small></span>
      <input type="range" min="0" max="${D.celdas}" value="${x[id] || 0}" data-msl-barra="${id}" aria-label="${w.para}" style="accent-color:${CELDA_COLOR[id]}">
      <b class="msl-n">${x[id] || 0}</b></label>`;
  }
  const fijos = Object.entries(D.fijos);
  if (fijos.length) {
    html += `<div class="carga-huecos">${D.celdas ? "En su propio lanzador, sin quitar sitio" : "Todo va en lanzadores fijos, no hay nada que repartir"}: ${fijos.map(([id, n]) =>
      `<span title="${MISSILES[id].ayuda}">${n} ${nombreMisil(u.type, id)}</span>`).join(" · ")}</div>`;
  }

  // Avisos y confirmación
  if (D.opciones.includes("sam") && (x.sam || 0) < D.celdas * 0.25) {
    html += `<div class="msl-aviso">${x.sam ? "Lleva pocos antiaéreos: que otro barco lo cubra." : "Sin antiaéreos no puede proteger al grupo ni a sí mismo."}</div>`;
  }
  if (cambia) {
    const c = costeRecarga(state, u, x);
    if (c.motivo) html += `<div class="msl-aviso">No se puede cambiar aquí: ${c.motivo}.</div>`;
    const tira = D.opciones.reduce((s, id) => s + Math.max(0, (hay[id] || 0) - (x[id] || 0)), 0);
    html += `<div class="msl-pie"><span>${c.motivo ? "" : `${c.n ? `Cargar ${c.n}: <b>~${Math.max(1, Math.ceil(c.horas))} h</b> y <b>${C.fmtInt(c.money)}$</b>.` : ""}${tira ? ` Desembarca ${tira} sin devolución.` : ""}`}</span>
      <button class="btn small" data-msl-cancela>Dejarlo</button>
      <button class="btn small primary" data-msl-ok ${c.motivo ? "disabled" : ""}>Cambiar misiles</button></div>`;
  }
  const iguales = u.formation && !cambia
    ? state.units.filter((o) => o.id !== u.id && !o.dead && o.formation === u.formation && o.type === u.type
        && D.opciones.some((id) => (celdasDe(o)[id] || 0) !== (elegido[id] || 0)))
    : [];
  if (iguales.length) {
    html += `<button class="btn small" data-msl-copia title="Cada uno paga y tarda lo suyo">Lo mismo en los otros ${unitDef(u.type).name} del grupo (${iguales.length})</button>`;
  }
  return html + `</div>`;
}

// Qué hace el buque de suministros, y a quién está sirviendo
function suministroSection(state, u, mine) {
  if (!esSuministro(u.type) || !mine) return "";
  const aqui = state.units.filter((o) => !o.dead && o.owner === u.owner && o.pos === u.pos && misilesDef(o.type));
  const faltan = aqui.map((o) => costeRecarga(state, o)).filter((c) => c.n > 0);
  return `<div class="pp-section"><h4>Suministros</h4>
    <div class="garrison-note">${aqui.length
      ? `Con ${aqui.length} ${aqui.length === 1 ? "barco" : "barcos"} de misiles al lado. ${faltan.length ? `Reponiendo a ${faltan.filter((c) => !c.motivo).length} de ${faltan.length}.` : "Todos llenos."}`
      : "No hay barcos de misiles en su celda."}
      Llena un barco en ${RECARGA_H.parado} h parados juntos, o en ${RECARGA_H.navegando} h navegando en la misma formación. En puerto son ${RECARGA_H.puerto} h y no hace falta. No se defiende: protégelo.</div></div>`;
}

// A qué va la salva conjunta. Es una preferencia del jugador, no del barco.
let apunta = "valioso";
const APUNTA = {
  valioso: { t: "Al portaviones", s: "Lo deja sin aviones", ayuda: "Todos los misiles buscan al barco más valioso. Las escoltas se cruzan y se comen buena parte" },
  escoltas: { t: "A las escoltas", s: "Hunde más barcos", ayuda: "Todos los misiles van a la escolta más dañada, y luego a la siguiente. Al portaviones no le das mientras quede una" },
};

// Órdenes de batalla del grupo (docs/NAVAL.md §Batalla): disparar todos a la vez,
// callar el radar y navegar juntos o separados. Valen para todo el grupo.
function batallaSection(state, u) {
  if (!isNaval(u.type) || u.embarked) return "";
  const grupo = grupoNaval(state, u);
  const conRadar = grupo.filter((x) => llevaRadar(x.type));
  const L = listosSalva(state, u);
  const antibuque = grupo.some((x) => isCarrier(x.type) || strikeWeaponsFor(x.type).some((s) => s.weapon.contra === "superficie"));
  if (!conRadar.length && !antibuque) return "";
  const palanca = (attr, etiqueta, on, texto, hay, ayuda) => `
    <button class="cockpit${on ? " on" : ""}${hay ? "" : " vacia"}" ${attr} title="${ayuda}" ${hay ? "" : "disabled"}>
      <span class="ck-label">${etiqueta}</span>
      <span class="ck-body"><span class="ck-bat"></span><span class="ck-nut"></span></span>
      <span class="ck-state">${texto}</span>
    </button>`;
  let html = `<div class="pp-section"><h4>Órdenes de batalla</h4>`;
  if (u.owner === state.player && encuentroDe(state, u)) html += `<button class="btn primary" data-dirigir title="Eliges un plan y mandas tus barcos, submarinos y aviones en la batalla">Dirigir la batalla</button>
      <div class="garrison-note">Hay una flota enemiga cerca. Lo que pase ahí les pasa a tus barcos.</div>`;
  if (antibuque) {
    const quien = [L.barcos && `${L.barcos} ${L.barcos === 1 ? "barco" : "barcos"}`,
      L.escuadrones && `${L.escuadrones} ${L.escuadrones === 1 ? "escuadrón" : "escuadrones"} de a bordo`].filter(Boolean).join(" y ");
    html += `<div class="apunta">${Object.entries(APUNTA).map(([k, v]) => `<button data-apunta="${k}" class="${apunta === k ? "on" : ""}" title="${v.ayuda}"><b>${v.t}</b>${v.s}</button>`).join("")}</div>
      <button class="btn primary btn-salva" data-salva="${u.id}" ${L.n ? "" : "disabled"}
        title="Todos disparan para que los misiles lleguen a la vez: el escudo enemigo no da abasto. De uno en uno, los derriba casi todos">🚀 Salva conjunta${L.n ? ` · ${L.n} misiles` : ""}</button>
      <div class="garrison-note">${L.n ? `Listos: ${quien}. Llega a ${L.alcance.toLocaleString("es-ES")} km.`
        : grupo.some((x) => x.edgeLeft) ? "Navegando no se dispara: detén el grupo."
          : "Nadie tiene misiles contra barcos listos: están recargando, o los aviones de a bordo no llevan la carga «Hundir barcos»."}</div>`;
  }
  const encendido = conRadar.some((x) => !x.radarOff);
  const cerrada = !anilloAbierto(state, u);
  html += `<div class="roe-panel">
      ${palanca(`data-radar-off="${u.id}"`, "RADAR", encendido, !conRadar.length ? "—" : encendido ? "ENCENDIDO" : "APAGADO", conRadar.length > 0,
        "Encendido ve barcos y aviones, pero los barcos enemigos lo oyen desde más lejos. Apagado navegas a escondidas y solo oyes a quien lo lleve encendido")}
      ${palanca(`data-anillo="${u.formation || ""}"`, "FORMACIÓN", cerrada, !u.formation ? "—" : cerrada ? "PROTEGER" : "EXPLORAR", !!u.formation,
        u.formation ? "Proteger: los barcos van pegados y entre todos derriban más misiles. Para pelear contra otra flota. Explorar: van repartidos, ven y oyen un 25 % más lejos y un submarino hace menos daño por sorpresa, pero se cubren menos"
          : "Une varios barcos en un grupo para elegir cómo navegan")}
    </div>
    <div class="garrison-note">${conRadar.length ? encendido ? "Radar encendido: ves lejos y te oyen de más lejos todavía. " : "Radar apagado: les cuesta encontrarte, pero tú tampoco ves lejos. Un radar volador puede ver por ti. " : ""}${
      u.formation ? cerrada ? "Proteger: van pegados y paran más misiles." : "Explorar: ves más lejos, pero el portaviones va menos cubierto." : ""}</div>`;
  return html + `</div>`;
}

// Cabecera de la formación: su nombre —editable en las propias— y, si lleva
// portaviones, de qué se compone. El automático se enseña debajo cuando hay uno
// propio, para que "Los Halcones" no esconda que son la 1.ª Flota.
function formationHead(state, F, mine) {
  const linea = [];
  if (F.propio) linea.push(esc(F.auto));
  if (F.clase) {
    const naves = F.members.filter((m) => isCarrier(m.type));
    const apoyo = F.members.filter((m) => esSuministro(m.type)).length;
    const escoltas = F.n - naves.length - apoyo;
    const alas = naves.reduce((s, m) => s + carrierLoad(state, m), 0);
    linea.push(`${naves.length} portaviones`);
    if (escoltas) linea.push(`${escoltas} ${escoltas === 1 ? "escolta" : "escoltas"}`);
    if (apoyo) linea.push(`${apoyo} de suministros`);
    linea.push(`${alas} aeronaves`);
  }
  const sub = linea.length ? `<div class="form-sub">${linea.join(" · ")}</div>` : "";
  if (!mine) return `<div class="up-where">Encuadrada en: <b>${esc(F.name)}</b>${sub}</div>`;
  return `<div class="form-head">
    <label class="form-nombre" title="Cambia el nombre de la formación. En blanco vuelve al automático">
      <input id="form-nombre" data-fid="${F.id}" type="text" maxlength="${MAX_NOMBRE}" value="${esc(F.name)}"
        placeholder="${esc(F.auto)}" aria-label="Nombre de la formación" autocomplete="off" spellcheck="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>
    </label>${sub}</div>`;
}

// El grupo de ataque visto desde el buque: qué lleva encima, qué viene de camino
// y qué puede mandar a llamar. La cubierta se mide en AERONAVES, que es la cifra
// que cualquiera conoce de un portaviones ("el Nimitz lleva unos 50"), no en
// fichas: un escuadrón de caza son diez aparatos y un destacamento de drones cinco.
function carrierSection(state, u, mine) {
  const cap = carrierCapacity(u);
  const aboard = aircraftAboard(state, u);
  const dentro = carrierLoad(state, u);
  const libre = carrierFreeEta(state, u);
  const pct = cap ? Math.round((dentro / cap) * 100) : 0;
  const rota = cubiertaRota(u);

  let html = `<div class="pp-section"><h4>Ala embarcada</h4>
    ${rota ? `<div class="deck-rota"><b>Cubierta dañada.</b> No puede lanzar, recoger ni rearmar aviones hasta pasar de ${C.DECK_MIN_HP} % de vida. ${mine ? "Llévalo junto a un puerto tuyo para repararlo." : ""}</div>` : ""}
    <div class="up-radarline">✈ <b>${dentro} / ${cap}</b> aeronaves
      <span class="cost">· ${aboard.length} ${aboard.length === 1 ? "escuadrón" : "escuadrones"} · ${libre} plazas libres</span></div>
    <div class="deck-bar"><span style="width:${pct}%"></span></div>`;

  if (!aboard.length) {
    html += `<div class="garrison-note">Cubierta vacía.</div>`;
  }
  for (const a of aboard) {
    const T = unitDef(a.type);
    const municion = airWeapons(a).reduce((s, x) => s + x.left, 0);
    const st = rearmStatus(state, a);
    const nota = st && !st.completo && !st.blocker ? ` · rearmando ${st.weapon.nombre}` : "";
    html += `<div class="up-wrow">
      <span class="up-wname">${T?.name || a.type} <span class="cost">×${squadronSize(a.type)}</span></span>
      <span class="up-wtag">${Math.round(a.hp)} HP · ${T?.category === "awacs" ? "radar" : `${municion} ${airLoadout(a.type)?.asw ? "torpedos" : "misiles"}`}${nota}</span>
      ${mine ? `<button class="btn small" data-up-launch="${a.id}" ${rota ? 'disabled title="Cubierta dañada: hay que repararla en puerto"' : u.edgeLeft ? 'disabled title="El portaviones navega: no hay ciclo de vuelo"' : ""}>Lanzar</button>` : ""}
    </div>`;
  }

  if (!mine) return html + `</div>`;

  // ---- Armar el ala: a quién mandar llamar ----
  const { libres, camino } = boardingCandidates(state, u);
  for (const a of camino) {
    const T = unitDef(a.type);
    html += `<div class="up-wrow vacio">
      <span class="up-wname">${T?.name || a.type} <span class="cost">×${squadronSize(a.type)}</span></span>
      <span class="up-wtag">✈ en camino</span>
    </div>`;
  }

  if (rota) {
    html += `<div class="garrison-note">Nadie puede tomar cubierta mientras esté dañada.</div>`;
  } else if (libre <= 0) {
    html += `<div class="garrison-note">Cubierta completa.</div>`;
  } else if (!libres.length) {
    html += `<div class="garrison-note">Ningún escuadrón apto para cubierta, libre y con este sector dentro de su radio de acción. Solo embarcan los que llevan gancho y alas plegables.</div>`;
  } else {
    const cabenTodos = libres.filter((a) => squadronSize(a.type) <= libre);
    html += `<div class="deck-call">
      <span class="up-mlabel">Mandar llamar</span>
      ${cabenTodos.length > 1 ? `<button class="btn small" data-deck-max="${u.id}"
        title="Manda llamar, por orden, a todos los que quepan en la cubierta">Máximo</button>` : ""}
    </div>`;
    for (const a of libres) {
      const T = unitDef(a.type);
      const mide = squadronSize(a.type);
      const prov = S.provinces.get(a.pos);
      const cabe = mide <= libre;
      html += `<div class="up-wrow${cabe ? "" : " vacio"}">
        <span class="up-wname">${T?.name || a.type} <span class="cost">×${mide}</span></span>
        <span class="up-wtag">${prov?.name || a.pos}</span>
        <button class="btn small primary" data-deck-board="${a.id}" data-deck-carrier="${u.id}" ${cabe ? "" : "disabled"}
          title="${cabe ? "Vuela hasta el portaviones y aponta; si el buque navega, lo sigue" : `No caben sus ${mide} aparatos en las ${libre} plazas libres`}">+</button>
      </div>`;
    }
  }
  html += `</div>`;
  return html + escortSection(state, u);
}

// Escoltas que el portaviones puede llamar, por clase, y las que ya vienen.
function escortSection(state, u) {
  const camino = escoltasEnCamino(state, u);
  const sitio = sitioEnGrupo(state, u);
  const clases = new Map();
  for (const x of escoltasLibres(state, u)) {
    if (!clases.has(x.unit.type)) clases.set(x.unit.type, { n: 0, km: x.km });
    clases.get(x.unit.type).n++;
  }
  let html = `<div class="pp-section"><h4>Llamar escoltas</h4>`;
  for (const e of camino) {
    html += `<div class="up-wrow">
      <span class="up-wname">${unitDef(e.type)?.name}</span>
      <span class="up-wtag">en camino</span>
      <button class="btn small" data-join-cancel="${e.id}" title="Que se detenga y no se una al grupo">Cancelar</button>
    </div>`;
  }
  for (const [tipo, x] of [...clases].sort((a, b) => leadRank(a[0]) - leadRank(b[0]))) {
    html += `<div class="up-wrow">
      <span class="up-wname">${unitDef(tipo)?.name} <span class="cost">×${x.n}</span></span>
      <span class="up-wtag">${x.km ? `a ${Math.round(x.km).toLocaleString("es-ES")} km` : "aquí mismo"}</span>
      <button class="btn small primary" data-join-type="${tipo}" data-join-carrier="${u.id}" ${sitio > 0 ? "" : "disabled"}
        title="${sitio > 0 ? "El más cercano navega hasta aquí y se une al grupo" : `Un grupo no pasa de ${MAX_MEMBERS} barcos`}">+</button>
    </div>`;
  }
  if (!clases.size) html += `<div class="garrison-note">No tienes más barcos libres y parados.</div>`;
  else if (sitio <= 0) html += `<div class="garrison-note">Grupo completo: ${MAX_MEMBERS} barcos.</div>`;
  return html + `</div>`;
}

// Panel de radar: barrido con los contactos, selector de arma y disparo.
// Se refresca con el resto de la UI, así que los contactos se mueven en vivo.
// El armazón del panel (cabecera, barrido, contenedores) se construye UNA vez por
// aparato; después solo se refrescan las partes que cambian. Reconstruir todo el
// innerHTML cada 250 ms creaba un `.rp-sweep` nuevo en cada refresco y la
// animación CSS volvía a empezar: la aguja del radar llegaba a las 2 en punto y
// saltaba de vuelta a las 12 en vez de dar la vuelta completa.
let radarShellUnit = null;

export function updateRadarPanel(state, ui) {
  const panel = $("radar-panel");
  const u = state?.units.find((x) => x.id === ui.radarUnit && !x.dead);
  if (!u || !airLoadout(u.type) || u.owner !== state.player) {
    panel.classList.add("hidden");
    $("game-ui").classList.remove("radar-open");
    radarShellUnit = null;
    return;
  }
  panel.classList.remove("hidden");
  $("game-ui").classList.add("radar-open"); // el panel de provincia le hace sitio

  const T = unitDef(u.type);
  const armas = airWeapons(u);
  const radar = radarRangeKm(u);
  const modo = ui.radarMode === "as" ? "as" : "aa";

  if (radarShellUnit !== u.id) {
    radarShellUnit = u.id;
    panel.innerHTML = `<div class="rp-head">
        <span class="rp-title">📡 ${T?.name || u.type}<span class="cost"> · radar ${radar} km</span></span>
        <button class="up-close" id="rp-close" title="Cerrar">✕</button>
      </div>
      <div class="rp-modes" id="rp-modes"></div>
      <div class="rp-scope"><canvas id="rp-canvas" width="208" height="208"></canvas><div class="rp-sweep"></div></div>
      <div class="rp-weapons" id="rp-weapons"></div>
      <div id="rp-note"></div>
      <div class="rp-contacts" id="rp-contacts"></div>`;
    panel.querySelector("#rp-close").addEventListener("click", () => hooks.onCloseRadar());
  }

  // Arma activa: la elegida si sigue siendo válida, si no la primera del modo con munición
  const delModo = armas.filter((a) => a.weapon.tipo === modo);
  const sel = delModo.find((a) => a.weapon.id === ui.radarWeapon) || delModo.find((a) => a.left > 0) || delModo[0];

  const contactosAA = radarContacts(state, u);
  const contactosAS = armas.some((a) => a.weapon.tipo === "as") ? groundContacts(state, u) : [];
  const contactos = modo === "aa" ? contactosAA : contactosAS;
  const enTransito = !!u.edgeLeft;

  // Cada bloque se reescribe por separado y solo si cambió: los contactos se
  // mueven en vivo, pero los botones de modo y de arma no tienen por qué
  // recrearse con ellos y perder el click y el :hover.
  const modosHtml =
    `<button class="rp-mode${modo === "aa" ? " active" : ""}" data-rmode="aa">Aire-aire <b>${contactosAA.length}</b></button>
     <button class="rp-mode${modo === "as" ? " active" : ""}" data-rmode="as">Aire-suelo <b>${contactosAS.length}</b></button>`;
  if (setPanelHTML($("rp-modes"), `modos:${u.id}`, modosHtml)) {
    panel.querySelectorAll("[data-rmode]").forEach((b) =>
      b.addEventListener("click", () => hooks.onRadarMode(b.dataset.rmode))
    );
  }

  let wHtml = "";
  if (!delModo.length) {
    wHtml = `<div class="garrison-note">Este aparato no lleva armas ${modo === "aa" ? "aire-aire" : "aire-suelo"}.</div>`;
  }
  for (const a of delModo) {
    const act = sel && a.weapon.id === sel.weapon.id;
    wHtml += `<button class="rp-wchip${act ? " active" : ""}${a.left <= 0 ? " vacio" : ""}" data-rweapon="${a.weapon.id}"
      title="${a.weapon.nombre} · guía ${a.weapon.guia} · ${effRange(a.weapon)} km · ${a.weapon.danio} HP por impacto · ${Math.round(a.weapon.pk * 100)}% base">
      ${a.weapon.nombre.split(" ")[0]} <b>${a.left}</b></button>`;
  }
  if (setPanelHTML($("rp-weapons"), `armas:${u.id}:${modo}`, wHtml)) {
    panel.querySelectorAll("[data-rweapon]").forEach((b) =>
      b.addEventListener("click", () => hooks.onRadarWeapon(b.dataset.rweapon))
    );
  }

  // Qué hace el arma elegida. El DAÑO no estaba a la vista en ninguna parte: se
  // veía el alcance y la munición, pero no lo que quita un impacto, que es
  // justo lo que hace falta para decidir si merece la pena gastar el misil.
  const resumenArma = (w) => {
    const clases = w.clases?.length ? w.clases.map((k) => CAT_NAMES[k] || k).join(", ") : null;
    return `<div class="rp-wsum"><b>${w.nombre}</b> · <b>−${w.danio} HP</b> por impacto ·
      ${Math.round(w.pk * 100)} % base · ${effRange(w)} km${clases ? ` · solo contra ${clases}` : ""}</div>`;
  };
  $("rp-note").innerHTML =
    (sel ? resumenArma(sel.weapon) : "") +
    (enTransito ? `<div class="up-rearm warn">En tránsito: el avión debe estar en su sector para disparar.</div>` : "");

  // Lista de contactos
  let cHtml = "";
  if (!contactos.length) {
    cHtml = `<div class="garrison-note">${emptyRadarReason(state, u, modo)}</div>`;
  }
  for (const c of contactos.slice(0, 12)) {
    const e = c.unit;
    const eT = unitDef(e.type);
    const color = S.countries[e.owner].color;
    const enAlcance = sel && c.km <= effRange(sel.weapon) && sel.left > 0;
    const veto = sel ? weaponCanTarget(sel.weapon, e) : "sin arma seleccionada";
    const pk = sel && !veto ? Math.round(pkFor(sel.weapon, u, e, c.km) * 100) : null;
    const activo = ui.radarTarget === e.id;
    let motivo = "";
    if (!sel) motivo = "Elige un arma";
    else if (veto) motivo = veto;
    else if (sel.left <= 0) motivo = `Sin ${sel.weapon.nombre}`;
    else if (!enAlcance) motivo = `Fuera de alcance (${Math.round(c.km)} > ${effRange(sel.weapon)} km)`;
    else if (enTransito) motivo = "El avión está en tránsito";

    cHtml += `<div class="rp-contact${activo ? " sel" : ""}${enAlcance && !veto ? " tiro" : ""}" data-rtarget="${e.id}">
      <span class="rp-blip${c.datalink ? " dl" : ""}" style="background:${c.datalink ? "transparent" : color};border-color:${color}"></span>
      <div class="rp-cinfo">
        <b>${eT?.name || e.type}</b> <span class="cost">${S.countries[e.owner].name}</span>${c.datalink ? ` <span class="rp-dl" title="Fuera del alcance de tu radar: lo marca una batería antiaérea propia">ENLACE</span>` : ""}
        <div class="cost">${Math.round(c.km)} km · rumbo ${Math.round(c.bearing)}° · ${Math.round(e.hp)} HP${pk !== null ? ` · <span class="rp-pk">Pk ${pk}%</span> · −${sel.weapon.danio} HP${e.hp <= sel.weapon.danio ? ` <b class="rp-kill">lo mata</b>` : ""}` : ""}</div>
      </div>
      <button class="btn small" data-rfire="${e.id}" ${motivo ? `disabled title="${motivo}"` : ""}>Disparar</button>
    </div>`;
  }
  // El arma elegida entra en la clave porque `onFireAir` la captura en su clausura.
  const contactosEl = $("rp-contacts");
  if (setPanelHTML(contactosEl, `contactos:${u.id}:${modo}:${sel?.weapon.id || ""}`, cHtml)) {
    contactosEl.querySelectorAll("[data-rtarget]").forEach((row) =>
      row.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        hooks.onRadarTarget(parseInt(row.dataset.rtarget, 10));
      })
    );
    contactosEl.querySelectorAll("[data-rfire]").forEach((b) =>
      b.addEventListener("click", () => hooks.onFireAir(sel.weapon.id, parseInt(b.dataset.rfire, 10)))
    );
  }

  drawRadarScope(panel, state, ui, u, contactos, sel, radar);
}

// Por qué el radar no marca nada. "Sin contactos" a secas es engañoso cuando hay
// un blindado enemigo debajo del avión y lo único que falta es declarar la guerra.
function emptyRadarReason(state, u, modo) {
  const paises = new Set();
  const yo = unitGeoPos(u);
  for (const e of state.units) {
    if (e.dead || e.embarked || e.owner === u.owner) continue;
    // Cerca DE VERDAD, no "en la misma provincia": una columna a medio camino
    // tiene su pos en la provincia de la que salió, y el aviso no saltaba
    // justo cuando el jugador la está viendo pasar por debajo del avión.
    const suyo = unitGeoPos(e);
    if (!yo || !suyo || distKm(yo, suyo) > C.AVISO_SECTOR_KM) continue;
    if (atWar(state, u.owner, e.owner)) continue;
    const esAire = !!airLoadout(e.type);
    if ((modo === "aa") !== esAire) continue;
    paises.add(S.countries[e.owner].name);
  }
  if (paises.size) {
    return `Hay fuerzas de ${[...paises].join(", ")} en este sector, pero NO estás en guerra con ${paises.size > 1 ? "esos países" : "ese país"}: el radar solo marca objetivos hostiles.`;
  }
  return modo === "aa"
    ? "Sin aeronaves hostiles en el radar."
    : "Sin blancos de superficie hostiles reconocidos. El aire-suelo exige además tener la provincia reconocida (dron o tropas propias cerca).";
}

// Indicador panorámico (PPI): norte arriba, anillos de distancia, burbuja del
// arma seleccionada y un blip por contacto en su rumbo real.
function drawRadarScope(panel, state, ui, u, contactos, sel, radarKm) {
  const cv = panel.querySelector("#rp-canvas");
  if (!cv) return;
  const size = 208;
  const dpr = window.devicePixelRatio || 1;
  cv.style.width = size + "px";
  cv.style.height = size + "px";
  cv.width = Math.round(size * dpr);
  cv.height = Math.round(size * dpr);
  const g = cv.getContext("2d");
  g.scale(dpr, dpr);
  const c = size / 2;
  const R = c - 14;

  g.fillStyle = "#08130d";
  g.fillRect(0, 0, size, size);

  // Anillos de distancia con su etiqueta en km
  g.font = "9px monospace";
  g.textAlign = "center";
  for (let i = 1; i <= 4; i++) {
    const r = (R * i) / 4;
    g.strokeStyle = i === 4 ? "rgba(90,220,140,0.55)" : "rgba(90,220,140,0.22)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(c, c, r, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "rgba(120,220,160,0.55)";
    g.fillText(Math.round((radarKm * i) / 4) + "", c, c - r + 10);
  }
  // Cruz de rumbos
  g.strokeStyle = "rgba(90,220,140,0.18)";
  g.beginPath();
  g.moveTo(c - R, c); g.lineTo(c + R, c);
  g.moveTo(c, c - R); g.lineTo(c, c + R);
  g.stroke();
  g.fillStyle = "rgba(120,220,160,0.7)";
  g.fillText("N", c, 10);

  // Burbuja del arma seleccionada: dentro de ella SÍ se puede disparar
  if (sel) {
    const rr = Math.min(R, (effRange(sel.weapon) / Math.max(1, radarKm)) * R);
    g.fillStyle = "rgba(90,220,140,0.09)";
    g.beginPath();
    g.arc(c, c, rr, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(255,233,160,0.75)";
    g.setLineDash([4, 3]);
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(c, c, rr, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  }

  // Contactos
  for (const ct of contactos) {
    const d = Math.min(1, ct.km / radarKm);
    const ang = (ct.bearing * Math.PI) / 180;
    const x = c + Math.sin(ang) * d * R;
    const y = c - Math.cos(ang) * d * R;
    const color = S.countries[ct.unit.owner]?.color || "#e05545";
    const esAire = !!airLoadout(ct.unit.type);
    g.fillStyle = color;
    g.strokeStyle = "rgba(255,255,255,0.85)";
    g.lineWidth = 1;
    g.beginPath();
    if (esAire) {
      // Aeronave: rombo
      g.moveTo(x, y - 5); g.lineTo(x + 5, y); g.lineTo(x, y + 5); g.lineTo(x - 5, y);
      g.closePath();
    } else {
      g.rect(x - 4, y - 4, 8, 8); // superficie: cuadrado
    }
    // Contacto por enlace de datos (lo ve un antiaéreo propio, no este radar):
    // se dibuja hueco para distinguirlo de lo que el aparato ve por sí mismo.
    if (ct.datalink) {
      g.strokeStyle = color;
      g.lineWidth = 1.6;
      g.stroke();
      g.setLineDash([2, 2]);
      g.strokeStyle = "rgba(255,255,255,0.7)";
      g.stroke();
      g.setLineDash([]);
    } else {
      g.fill();
      g.stroke();
    }
    if (ui.radarTarget === ct.unit.id) {
      g.strokeStyle = "#ffe9a0";
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // Aparato propio en el centro
  g.fillStyle = "#eaffe9";
  g.beginPath();
  g.moveTo(c, c - 6); g.lineTo(c + 4, c + 5); g.lineTo(c, c + 2); g.lineTo(c - 4, c + 5);
  g.closePath();
  g.fill();
}

// ---------- Registro de eventos ----------

export function updateLog(state) {
  const el = $("log-list");
  // Guardados anteriores a los ids: se les pone uno ahora, en orden
  state.logSeq = state.logSeq || 0;
  for (const e of state.log) if (e.id == null) e.id = ++state.logSeq;

  // ¿Estaba el jugador mirando el final? Si se ha desplazado hacia arriba para
  // leer algo, NO se le arrastra abajo: antes se forzaba el scroll en cada
  // refresco (4 veces por segundo) y era imposible leer el historial.
  const pegadoAbajo = el.scrollHeight - el.scrollTop - el.clientHeight < 24;

  for (const e of state.log) {
    if (e.id <= lastLogId) continue;
    lastLogId = e.id;
    const div = document.createElement("div");
    div.className = "log-entry " + (e.kind || "info");
    div.innerHTML = `<span class="t">${C.fmtGameDate(e.t).split("·")[0]}</span>${e.msg}`;
    el.appendChild(div);
    // Te están disparando: además del registro, en grande (salvo lo ya pasado al cargar)
    if (e.kind === "alerta" && state.time - e.t < 60) toast(e.msg);
  }
  // El DOM no crece sin fin: el motor guarda 200 entradas, el panel 300
  while (el.childElementCount > 300) el.removeChild(el.firstChild);
  if (pegadoAbajo) el.scrollTop = el.scrollHeight;
}

// ---------- Historial de bajas ----------
// La otra vista del registro: lo que has destruido y lo que has perdido, con qué y dónde.
// Lo apunta el motor (anotarBaja, state.js).

let bajasVistas = null; // lo último pintado, para no rehacer la lista en cada refresco
let filtroBajas = "todo";

function verLog(cual) {
  document.querySelectorAll("[data-log]").forEach((b) => {
    b.classList.toggle("on", b.dataset.log === cual);
    b.setAttribute("aria-selected", b.dataset.log === cual);
  });
  $("log-list").classList.toggle("hidden", cual !== "sucesos");
  $("bajas-list").classList.toggle("hidden", cual !== "bajas");
}

const VERBO = { mar: "hundió a", aire: "derribó a", tierra: "destruyó a" };

function filaBaja(b) {
  const dib = (type, iso, clase = "") => {
    const T = unitDef(type);
    if (!T && iso) return `<span class="bj-nadie">${flagSpan(iso, S.countries[iso]?.color)}</span>`; // toda la flota, no un barco
    return T ? `<canvas class="${clase}" width="34" height="34" data-symbol="${T.icon}" data-variant="${type}" data-color="${S.countries[iso]?.color || "#888"}"></canvas>` : `<span class="bj-nadie">?</span>`;
  };
  const p = S.provinces.get(b.pid);
  const victima = unitDef(b.v)?.name || "Unidad";
  const quien = b.tipo ? unitDef(b.tipo)?.name : b.por ? S.countries[b.por]?.name : null;
  const frase = b.nave ? `${victima} se hunde con el ${unitDef(b.nave)?.name}`
    : !quien ? `Pierdes ${victima}`
    : b.arma === "Rendición" ? `${victima} se rinde ante <span class="${b.mia ? "mia" : "suya"}">${quien}</span>`
      : `<span class="${b.mia ? "mia" : "suya"}">${quien}</span> ${VERBO[b.c]} ${victima}`;
  const pie = [b.arma !== "Rendición" && b.arma, p && (p.isSea ? "alta mar" : p.name), C.fmtGameDate(b.t).split("·")[0].trim().replace(/ \d{4}$/, "")].filter(Boolean).join(" · ");
  return `<button class="baja" data-pid="${b.pid}" title="Ver el sitio en el mapa">${dib(b.tipo, b.por)}<i>›</i>${dib(b.v, b.de, "caido")}<div class="bj-q">${frase}<small>${pie}</small></div></button>`;
}

export function updateBajas(state) {
  const h = state.bajas || { hechas: 0, perdidas: 0, lista: [] };
  const el = $("bajas-list");
  const clave = `${h.hechas}|${h.perdidas}|${filtroBajas}`;
  if (clave === bajasVistas) { redrawPendingIcons(el); return; }
  bajasVistas = clave;
  $("log-marcador").textContent = h.hechas || h.perdidas ? `${h.hechas}–${h.perdidas}` : "";
  const lista = h.lista.filter((b) => filtroBajas === "todo" || b.c === filtroBajas).reverse();
  el.innerHTML = `<div class="bj-marcador"><div><b class="mia">${h.hechas}</b>has destruido</div><div><b class="suya">${h.perdidas}</b>has perdido</div></div>
    <div class="bj-filtros">${["todo", "tierra", "mar", "aire"].map((c) => `<button data-bj="${c}" class="${filtroBajas === c ? "on" : ""}">${c[0].toUpperCase() + c.slice(1)}</button>`).join("")}</div>
    ${lista.map(filaBaja).join("") || `<div class="garrison-note">${h.lista.length ? "Ninguna baja de este tipo." : "Aún no hay bajas."}</div>`}`;
  drawPanelIcons(el);
  el.querySelectorAll("[data-bj]").forEach((b) => b.addEventListener("click", () => { filtroBajas = b.dataset.bj; updateBajas(state); }));
  el.querySelectorAll(".baja").forEach((b) => b.addEventListener("click", () => hooks.onCenterProvince(b.dataset.pid)));
}

// Panel de investigación y doctrina (estilo CoN: tiers ordenados)
export function showResearchPanel(state, onResearch) {
  const iso = state.player;
  const c = state.countries[iso];
  const doc = DOCTRINES[c.doctrine];
  let body = `<p style="margin-bottom:12px">Doctrina: <b style="color:var(--accent)">${doc?.name ?? c.doctrine}</b> — define las variantes de tus unidades. Cada tier desbloquea equipos más modernos.</p>`;
  for (const tier of TIERS) {
    const done = c.researchedTier >= tier.id;
    const active = c.researchQueue?.tier === tier.id;
    const next = tier.id === (c.researchedTier ?? 1) + 1;
    let status;
    if (done) status = `<div class="tr-sub">Investigado</div>`;
    else if (active) status = `<div class="tr-sub">Quedan ${Math.ceil(c.researchQueue.minutesLeft / 1440)} días</div>`;
    else status = `<div class="rc-costs">${costChip("money", tier.researchCost.money, c.resources.money < tier.researchCost.money)}${
      costChip("supplies", tier.researchCost.supplies, c.resources.supplies < tier.researchCost.supplies)}<span class="rc-c">⏱ ${tier.researchDays} días</span></div>`;
    body += `<div class="rc-card${done || active || next ? "" : " locked"}"><span class="rs-tier t${tier.id}">T${tier.id}</span>
      <div class="rc-info"><div class="rc-name">${tier.name}</div>${status}</div>
      <button class="rc-btn" data-research="${tier.id}" ${done || active || !next ? "disabled" : ""}>${done ? "Listo" : active ? "En curso" : next ? "Investigar" : "Bloqueado"}</button></div>`;
  }
  showModal("Investigación y doctrina", body, [{ label: "Cerrar" }]);
  document.querySelectorAll("[data-research]").forEach((b) =>
    b.addEventListener("click", () => {
      hideModal();
      onResearch(parseInt(b.dataset.research, 10));
    })
  );
}

// ---------- Toast y modales ----------

export function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}

export function showModal(title, bodyHTML, buttons) {
  $("modal-title").textContent = title;
  $("modal-body").innerHTML = bodyHTML;
  const box = $("modal-buttons");
  box.innerHTML = "";
  for (const b of buttons) {
    const btn = document.createElement("button");
    btn.className = "btn " + (b.cls || "");
    btn.textContent = b.label;
    btn.addEventListener("click", () => {
      hideModal();
      b.cb?.();
    });
    box.appendChild(btn);
  }
  $("modal").classList.remove("hidden");
}

export function hideModal() {
  $("modal").classList.add("hidden");
}

export function showEnd(win, state, onRestart, onContinue) {
  const st = state.stats;
  const days = Math.max(1, Math.ceil(state.time / 1440));
  const sc = SCENARIOS[state.gameOver.scenario ?? (state.scenario?.cumplido ? null : state.scenario?.id)];
  const div = document.createElement("div");
  div.className = "end-screen";
  div.innerHTML = `
    <h1 class="${win ? "win" : "lose"}">${win ? "VICTORIA" : "DERROTA"}</h1>
    <div class="stats">
      ${sc ? `<b>${sc.name}</b> · ${win ? `misión cumplida en <b>${days}</b> ${days === 1 ? "día" : "días"}.` : state.gameOver.motivo || "Tu país ha sido eliminado."}` : win ? `Controlas el continente tras <b>${days}</b> días de campaña.` : `Tu país ha sido eliminado tras <b>${days}</b> días de campaña.`}<br>
      Provincias tomadas: <b>${st.taken[state.player] || 0}</b> · Unidades perdidas: <b>${st.lost[state.player] || 0}</b>
    </div>`;
  const btn = document.createElement("button");
  btn.className = "btn primary";
  btn.textContent = "Volver al inicio";
  btn.addEventListener("click", onRestart);
  const fila = document.createElement("div");
  fila.className = "end-btns";
  // Cumplido el escenario, la partida puede seguir como campaña libre
  if (sc && win && onContinue) {
    const seguir = document.createElement("button");
    seguir.className = "btn";
    seguir.textContent = "Seguir jugando";
    seguir.addEventListener("click", () => { div.remove(); onContinue(); });
    fila.appendChild(seguir);
  }
  fila.appendChild(btn);
  div.appendChild(fila);
  document.getElementById("app").appendChild(div);
}

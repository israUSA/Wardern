// Render del mapa en canvas: proyección Mercator, provincias, unidades, órdenes y batallas.
import { S, atWar, visibleProvinces, intel, unitDef, controller, scoutRangeKm, aBordo, combatDef, isNaval } from "../engine/state.js";
import { DRONE_VISION_KM } from "../data/missiles-data.js";
import { strikeWeaponsFor } from "../engine/missiles.js";
import { radarRangeKm } from "../engine/air-combat.js";
import { CARRIER_CAPACITY, SQUADRON_AIRCRAFT } from "../data/air-combat-data.js";
import { vetLevel } from "../engine/combat.js";
import { drawUnitSymbol, drawBattleMarker, drawOrderPath } from "./symbols.js";
import { buildingReady, flatReady } from "./sprite-cache.js";
import { SPRITES } from "../data/sprites.js";
import { proyectilDe, claseDe, tallaDe, disparoCerca, EXPLOSIONES } from "../data/disparos-data.js";
import { BUILDINGS, FERRY_MULT } from "../data/constants.js";
import { airRangeKm, airBaseFor } from "../engine/movement.js";
import { leadRank, formationName, nombrePropio } from "../engine/formations.js";
import { esSubmarino, sensoresAhora } from "../engine/sensors.js";

const calma = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export class MapRenderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.view = { cx: 0, cy: 0, scale: 1 };
    this.paths = new Map();
    // Fondo ya pintado (provincias, fronteras, nombres). Ver fondo().
    this.base = null;
    this.patterns = new Map();
    this.mapBounds = null;
    // Rumbo dibujado de cada unidad, para que virar sea un giro y no un salto
    this.headings = new Map();
    this.vuelos = new Map(); // salvas en vuelo, para moverlas sin saltos entre ticks
    this.golpes = new Map(); // impactos que se están dibujando
    this.tirosVistos = new Map(); // antiaéreos y cañonazos que se están dibujando
    this.fichas = new Map(); // unidad → su ficha en ESTE frame
    this.lugar = new Map(); // unidad → dónde estuvo su ficha, desde el centro de su provincia
    // Hacia dónde cae el mar desde cada provincia costera (para plantar el puerto
    // en la orilla). El mapa es estático: se calcula una vez y se guarda.
    this.seaDir = new Map();
    // Dónde quedó el icono de aeródromo de cada provincia en ESTE frame, para
    // posar encima los aviones que estén en base. Lo llena el paso de edificios,
    // que corre antes que el de unidades.
    this.airstrip = new Map();
    this.lastDrawT = 0;
    this.resize();
    window.addEventListener("resize", () => {
      this.resize();
      if (!this.mapBounds) return;
      // Cambiar el tamaño de la ventana no puede devolverte al mapa entero: se
      // recalcula el 1x y se conserva a dónde mirabas y con cuánto zoom
      const { cx, cy, scale } = this.view;
      const zoom = scale / this.baseScale;
      this.fit();
      if (zoom > 1.01) Object.assign(this.view, { cx, cy, scale: this.baseScale * zoom });
    });
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    // Una pestaña abierta en segundo plano mide 0×0: con un tamaño de reserva el
    // dibujo no da error en cada fotograma y la cámara no se pierde al mostrarla
    this.w = this.cv.clientWidth || window.innerWidth || 1280;
    this.h = this.cv.clientHeight || window.innerHeight || 720;
    this.cv.width = Math.round(this.w * dpr);
    this.cv.height = Math.round(this.h * dpr);
    this.dpr = dpr;
  }

  setMap() {
    let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    for (const p of S.provinceList) {
      for (const ring of p.projRings) {
        for (const [x, y] of ring) {
          if (x < minx) minx = x;
          if (x > maxx) maxx = x;
          if (y < miny) miny = y;
          if (y > maxy) maxy = y;
        }
      }
    }
    this.mapBounds = { minx, miny, maxx, maxy };
    this.paths.clear();
    this.base = null;
    for (const p of S.provinceList) {
      if (p.isSea) continue;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const ring of p.projRings) for (const [x, y] of ring) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      p.projBox = [x0, y0, x1, y1];
    }
    // Orden de pintado: provincias grandes primero, pequeñas encima. Los
    // solapes del pipeline de datos (p. ej. el anillo de Texas invadía México)
    // quedan tapados por la provincia precisa que corresponde.
    this.paintList = [...S.provinceList]
      .filter((p) => !p.isSea)
      .sort(
        (a, b) =>
          (b.bbox[2] - b.bbox[0]) * (b.bbox[3] - b.bbox[1]) -
          (a.bbox[2] - a.bbox[0]) * (a.bbox[3] - a.bbox[1])
      );
    this.fit();
  }

  fit() {
    const b = this.mapBounds;
    const dx = Math.max(1, b.maxx - b.minx);
    const dy = Math.max(1, b.maxy - b.miny);
    this.view.scale = Math.min(this.w / dx, this.h / dy) * 0.95;
    this.view.cx = (b.minx + b.maxx) / 2;
    this.view.cy = (b.miny + b.maxy) / 2;
    this.baseScale = this.view.scale; // referencia del "zoom 1x" (mapa completo)
  }

  // Tamaño en px de pantalla de los iconos de unidad: crece con el zoom de la
  // cámara (antes quedaba fijo y, al acercar el mapa, se veían relativamente
  // más chicos) pero acotado para no rebasar el detalle real de los sprites
  // (256x256, ver sprite-cache.js) ni saturar la vista al alejar del todo.
  unitIconSize() {
    const ratio = this.view.scale / (this.baseScale || this.view.scale);
    return Math.max(16, Math.min(46, 27 * Math.sqrt(ratio)));
  }

  // Tamaño de la ficha ajustado por categoría. Todas se dibujaban al mismo
  // tamaño, así que un B-52 y un Orlan-10 ocupaban lo mismo en el mapa y no se
  // distinguían de un caza sin mirar el sprite de cerca. El ajuste es
  // deliberadamente suave: da jerarquía de un vistazo sin romper la retícula ni
  // el radio clicable, que sigue saliendo del tamaño base.
  unitIconSizeFor(type) {
    return this.unitIconSize() * (CATEGORY_ICON_SCALE[unitDef(type)?.category] || 1);
  }

  w2s(x, y) {
    return [
      (x - this.view.cx) * this.view.scale + this.w / 2,
      (y - this.view.cy) * this.view.scale + this.h / 2,
    ];
  }

  s2w(px, py) {
    return [
      (px - this.w / 2) / this.view.scale + this.view.cx,
      (py - this.h / 2) / this.view.scale + this.view.cy,
    ];
  }

  // Contorno de la provincia con el detalle que se aprecia a este zoom. El mapa
  // trae ~200.000 puntos y, con el continente entero en pantalla, la mayoría caen
  // en el mismo píxel: se saltan los que están a menos de 0,8 píxeles del último.
  // Hay un contorno por nivel (dos por cada doble de zoom), hecho una sola vez.
  pathFor(p) {
    const nivel = Math.max(0, Math.ceil(Math.log2(this.view.scale * this.dpr) * 2) / 2);
    const k = p.id + "|" + nivel;
    let path = this.paths.get(k);
    if (!path) {
      path = new Path2D();
      const tol2 = (0.8 / 2 ** nivel) ** 2;
      for (const ring of p.projRings) {
        let lx = Infinity, ly = Infinity;
        ring.forEach(([x, y], i) => {
          if (i === 0) path.moveTo(x, y);
          else if ((x - lx) ** 2 + (y - ly) ** 2 < tol2) return;
          else path.lineTo(x, y);
          lx = x; ly = y;
        });
        path.closePath();
      }
      this.paths.set(k, path);
    }
    return path;
  }

  // Fondo del mapa: mar, provincias, fronteras, ciudades y nombres.
  //
  // Pintarlo costaba 16-35 ms de gráfica por fotograma (1080p, gráfica integrada)
  // y casi nunca cambia. Se pinta en un lienzo aparte, con margen alrededor, y
  // cada fotograma solo lo copia. Se rehace cuando una provincia cambia de manos,
  // al salirse del margen arrastrando, o al acabar un zoom: mientras gira la
  // rueda se estira el que hay, que es lo que hacen todos los mapas.
  fondo(state, ui, timeMs) {
    const v = this.view;
    let b = this.base;
    let sucio = !b || b.w !== this.w || b.h !== this.h || b.dpr !== this.dpr || b.partida !== state?.player;
    // ¿Ha cambiado alguna provincia de manos? Son 270 comparaciones.
    const lista = this.paintList || S.provinceList;
    const manos = b?.manos || [];
    for (let i = 0; i < lista.length; i++) {
      const ps = state?.provinces[lista[i].id];
      const dueno = ps?.owner, ocupa = ps?.occupier;
      if (manos[i * 2] !== dueno || manos[i * 2 + 1] !== ocupa) {
        manos[i * 2] = dueno;
        manos[i * 2 + 1] = ocupa;
        sucio = true;
      }
    }
    if (!sucio) {
      const k = v.scale / b.scale;
      const cubre =
        Math.abs(v.cx - b.cx) * v.scale + this.w / 2 <= (b.W / 2) * k + 1 &&
        Math.abs(v.cy - b.cy) * v.scale + this.h / 2 <= (b.H / 2) * k + 1;
      if (v.scale !== this.ultimaEscala) this.tZoom = timeMs;
      if (!cubre || k > 2 || k < 0.5) sucio = true;
      else if (k !== 1 && timeMs - this.tZoom > 120) sucio = true;
    }
    this.ultimaEscala = v.scale;
    if (sucio) {
      const W = Math.round(this.w * 1.6), H = Math.round(this.h * 1.6);
      const cv = b?.cv || document.createElement("canvas");
      const cw = Math.round(W * this.dpr), ch = Math.round(H * this.dpr);
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      b = this.base = {
        cv, g: b?.g || cv.getContext("2d", { alpha: false }), manos,
        w: this.w, h: this.h, dpr: this.dpr, partida: state?.player,
        W, H, cx: v.cx, cy: v.cy, scale: v.scale,
      };
      // w2s() y los nombres miden sobre this.w/h: durante el pintado, el lienzo es este
      const { w, h } = this;
      this.w = W;
      this.h = H;
      this.pintarFondo(b.g, state, ui, b);
      this.w = w;
      this.h = h;
    }
    return b;
  }

  pintarFondo(ctx, state, ui, b) {
    const { dpr } = this;
    const v = this.view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#2e5f8a"; // azul de mar más claro (estilo CoN)
    ctx.fillRect(0, 0, b.cv.width, b.cv.height);
    ctx.setTransform(dpr * v.scale, 0, 0, dpr * v.scale, dpr * (b.W / 2 - v.cx * v.scale), dpr * (b.H / 2 - v.cy * v.scale));

    // Solo lo que cae dentro del lienzo
    const mx = b.W / 2 / v.scale, my = b.H / 2 / v.scale;
    const visibles = (this.paintList || S.provinceList).filter((p) => {
      const q = p.projBox;
      return !p.isSea && q && q[2] >= v.cx - mx && q[0] <= v.cx + mx && q[3] >= v.cy - my && q[1] <= v.cy + my;
    });
    for (const p of visibles) {
      const ps = state?.provinces[p.id];
      const path = this.pathFor(p);
      ctx.fillStyle = this.countryColor(ps ? ps.occupier || ps.owner : p.country);
      ctx.fill(path);
      if (ps?.occupier && ps.occupier !== ps.owner) {
        ctx.fillStyle = this.hatchPattern(this.countryColor(ps.owner));
        ctx.fill(path);
      }
    }
    ctx.strokeStyle = "rgba(8,12,16,0.55)";
    ctx.lineWidth = 1 / v.scale;
    for (const p of visibles) ctx.stroke(this.pathFor(p));

    // Capitales y grandes ciudades
    for (const p of visibles) {
      if (!p.capital && (p.pop || 0) < 5000000) continue;
      ctx.fillStyle = p.capital ? "#f0d488" : "rgba(240,212,136,0.6)";
      const r = (p.capital ? 3.2 : 2) / v.scale;
      ctx.beginPath();
      ctx.arc(p.pcx, p.pcy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Productores de combustible (js/data/fuel-data.js): gota negra con borde claro
    if (v.scale > 3) {
      for (const p of visibles) {
        if ((p.prod?.fuel || 0) < 10) continue;
        const r = 2.8 / v.scale;
        ctx.beginPath();
        ctx.moveTo(p.pcx, p.pcy - r * 1.9); // punta de la gota
        ctx.arc(p.pcx, p.pcy, r, 0.8 * Math.PI, 0.2 * Math.PI, true); // bulbo por abajo
        ctx.closePath();
        ctx.fillStyle = "#14181d";
        ctx.strokeStyle = "rgba(240,240,220,0.85)";
        ctx.lineWidth = 0.8 / v.scale;
        ctx.fill();
        ctx.stroke();
      }
    }

    // Nombres de país sobre su territorio: son fondo, no interfaz. Cualquier
    // ficha o edificio queda por encima.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawCountryLabels(ctx, state, ui);
  }

  // Nombres de país escritos sobre su territorio, como en un mapa de verdad.
  // El ancla y el tamaño salen del territorio que CONTROLA ahora mismo (no del
  // que posee), así que al conquistarle provincias a un vecino su nombre se
  // desplaza y crece solo, sin datos que mantener.
  drawCountryLabels(ctx, state, ui) {
    // Una sola pasada por provincia: centro medio y caja del territorio de cada país
    const acc = new Map();
    for (const p of this.paintList || S.provinceList) {
      if (p.isSea) continue;
      const iso = state ? controller(state.provinces[p.id]) : p.country;
      if (!iso) continue;
      let a = acc.get(iso);
      if (!a) acc.set(iso, (a = { n: 0, x: 0, y: 0, minx: Infinity, maxx: -Infinity, miny: Infinity, maxy: -Infinity }));
      a.n++;
      a.x += p.pcx;
      a.y += p.pcy;
      if (p.pcx < a.minx) a.minx = p.pcx;
      if (p.pcx > a.maxx) a.maxx = p.pcx;
      if (p.pcy < a.miny) a.miny = p.pcy;
      if (p.pcy > a.maxy) a.maxy = p.pcy;
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [iso, a] of acc) {
      const c = S.countries[iso];
      if (!c) continue;
      const anchoPx = (a.maxx - a.minx) * this.view.scale;
      // Demasiado pequeño en pantalla: el nombre no cabría y solo ensuciaría.
      // Esto es lo que hace que al alejar el mapa solo queden los países grandes.
      if (anchoPx < 70) continue;
      const [sx, sy] = this.w2s(a.x / a.n, a.y / a.n);
      if (sx < 0 || sx > this.w || sy < 0 || sy > this.h) continue; // centro fuera de la vista
      const size = Math.max(11, Math.min(30, anchoPx / 9));
      ctx.font = `bold ${size.toFixed(1)}px system-ui, sans-serif`;
      const txt = c.name.toUpperCase();
      // Contorno oscuro: el nombre tiene que leerse igual sobre el amarillo de
      // Brasil que sobre el azul de Estados Unidos.
      ctx.lineWidth = Math.max(2, size / 6);
      ctx.strokeStyle = "rgba(8,12,16,0.7)";
      ctx.strokeText(txt, sx, sy);
      // El país del jugador va en claro; el resto, algo más apagado.
      ctx.fillStyle = state && iso === state.player ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.6)";
      ctx.fillText(txt, sx, sy);
    }
    ctx.textBaseline = "alphabetic"; // el resto del render cuenta con el valor por defecto
  }

  // Vector unitario (en coordenadas de mundo, que a escala uniforme valen también
  // para pantalla) desde el centro de la provincia hacia la celda de mar vecina
  // más cercana. null si no tiene costa.
  seaDirFor(p) {
    let d = this.seaDir.get(p.id);
    if (d !== undefined) return d;
    d = null;
    let best = Infinity;
    for (const e of S.edges.get(p.id) || []) {
      const q = S.provinces.get(e.to);
      if (!q?.isSea) continue;
      const dx = q.pcx - p.pcx, dy = q.pcy - p.pcy;
      const len = Math.hypot(dx, dy);
      if (!len || len >= best) continue;
      best = len;
      d = [dx / len, dy / len];
    }
    this.seaDir.set(p.id, d);
    return d;
  }

  countryColor(iso) {
    return S.countries[iso]?.color || "#7a8088";
  }

  hatchPattern(color) {
    let pat = this.patterns.get(color);
    if (!pat) {
      const c = document.createElement("canvas");
      c.width = c.height = 8;
      const g = c.getContext("2d");
      g.strokeStyle = color;
      g.globalAlpha = 0.55;
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(-2, 10); g.lineTo(10, -2);
      g.moveTo(-2, 4); g.lineTo(4, -2);
      g.moveTo(4, 10); g.lineTo(10, 4);
      g.stroke();
      pat = this.ctx.createPattern(c, "repeat");
      this.patterns.set(color, pat);
    }
    return pat;
  }

  draw(state, ui, timeMs = performance.now()) {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const v = this.view;
    const unitSize = this.unitIconSize();
    const dtMs = Math.min(120, Math.max(0, timeMs - (this.lastDrawT || timeMs)));
    this.lastDrawT = timeMs;
    // Registro de zonas clicables de unidad de ESTE frame (lo consume pickUnit):
    // el hit-test va contra lo que realmente se ve, incluidas las órbitas aéreas
    // y las unidades interpoladas en marcha, que no están en el centro de su provincia.
    this.unitHits = [];
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const mapT = () =>
      ctx.setTransform(dpr * v.scale, 0, 0, dpr * v.scale, dpr * (this.w / 2 - v.cx * v.scale), dpr * (this.h / 2 - v.cy * v.scale));
    const screenT = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // ---- Fondo: copia del lienzo ya pintado, desplazado (y estirado si hay zoom) ----
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const b = this.fondo(state, ui, timeMs);
    const k = v.scale / b.scale;
    const bw = b.cv.width * k, bh = b.cv.height * k;
    const bx = this.cv.width / 2 - (v.cx - b.cx) * v.scale * dpr - bw / 2;
    const by = this.cv.height / 2 - (v.cy - b.cy) * v.scale * dpr - bh / 2;
    if (k === 1) {
      ctx.drawImage(b.cv, Math.round(bx), Math.round(by)); // al píxel: sin emborronar
    } else {
      ctx.fillStyle = "#2e5f8a";
      ctx.fillRect(0, 0, this.cv.width, this.cv.height);
      ctx.imageSmoothingQuality = "low"; // dura un instante, hasta que acaba el zoom
      ctx.drawImage(b.cv, bx, by, bw, bh);
      ctx.imageSmoothingQuality = "high";
    }

    // ---- Capas en coordenadas de mundo ----
    mapT();
    if (state && ui.sel && state.provinces[ui.sel]) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2 / v.scale;
      ctx.stroke(this.pathFor(S.provinces.get(ui.sel)));
    }
    if (state && ui.hover && ui.hover !== ui.sel && S.provinces.get(ui.hover)) {
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 1.4 / v.scale;
      ctx.stroke(this.pathFor(S.provinces.get(ui.hover)));
    }
    if (!state && ui.selCountry) {
      ctx.strokeStyle = "#ffe9a0";
      ctx.lineWidth = 2.5 / v.scale;
      for (const p of S.provinceList) {
        if (p.country === ui.selCountry) ctx.stroke(this.pathFor(p));
      }
    }

    // ---- Capas en píxeles de pantalla ----
    screenT();

    if (state) {
      // Niebla de guerra: solo se ven unidades propias y las de provincias visibles
      const vis = visibleProvinces(state);

      // Edificios construidos: fila compacta bajo el centro de la provincia. Se
      // dibujan antes que las unidades para que la pila quede por encima, y solo
      // con el mapa acercado (igual que las gotas de combustible): a zoom de
      // continente serían mil iconos ilegibles.
      // Umbral alto a propósito: a escala 8 caben pocas provincias en pantalla, y
      // este bloque cuesta ~9 ms/frame si se deja dibujar medio continente.
      if (v.scale > 8) {
        // Tipografía y tamaño se fijan UNA vez por frame, no por provincia:
        // asignar ctx.font invalida el estado del contexto y es de lo más caro
        // que se puede hacer en un bucle de 200+ iteraciones.
        // Más grandes que la ficha de unidad: son el "pueblo" de la provincia y
        // antes quedaban como adornos diminutos debajo de las tropas.
        const bSize = Math.max(26, Math.min(54, unitSize * 1.25));
        this.airstrip.clear();
        ctx.font = `bold ${Math.max(8, bSize * 0.42)}px monospace`;
        ctx.textAlign = "center";
        for (const p of this.paintList || S.provinceList) {
          const psB = state.provinces[p.id];
          if (!psB || !vis.has(p.id)) continue;
          const b = psB.buildings;
          if (!b) continue;
          // Salidas baratas ANTES de asignar nada: este bucle recorre las ~1.300
          // provincias en cada frame, y un filter() por provincia serían 1.300
          // arrays nuevos 60 veces por segundo.
          let any = false;
          for (const k of BUILDING_KEYS) if (b[k] > 0) { any = true; break; }
          if (!any) continue;
          const [bx, by] = this.w2s(p.pcx, p.pcy);
          if (bx < -80 || bx > this.w + 80 || by < -80 || by > this.h + 80) continue; // fuera de pantalla
          const keys = BUILDING_KEYS.filter((k) => b[k] > 0);
          this.drawBuildings(ctx, keys, psB, p, bx, by, this.countryColor(psB.occupier || psB.owner), bSize, unitSize);
        }
      }

      // Radio de acción del aparato seleccionado: disco semitransparente centrado
      // en SU BASE, no en él. Lo que limita a un avión es la distancia a la pista
      // de la que despega, así que el círculo tiene que quedarse quieto mientras
      // el aparato se mueve por dentro; si siguiera a la ficha el jugador no
      // podría ver nunca hasta dónde le da.
      this.drawAirRange(ctx, state, ui);

      // Alcance de tiro de la unidad seleccionada (artillería y cualquier otra
      // que bata a distancia). Este SÍ va centrado en la pieza, no en una base:
      // lo que limita a un obús es dónde está plantado.
      this.drawShellRange(ctx, state, ui);

      // Círculos de visión de drones propios y anillo de alcance del misil seleccionado
      for (const u of state.units) {
        if (u.dead || u.embarked) continue;
        let rDeg = 0;
        let color = "rgba(255,140,80,0.55)";
        const T = unitDef(u.type);
        if (ui.radarUnit === u.id) {
          // Burbuja del radar del avión con el panel abierto (docs/AIR-COMBAT.md)
          rDeg = radarRangeKm(u) / 111;
          color = "rgba(90,220,140,0.55)";
        } else if (u.owner === state.player && T?.category === "drone") {
          rDeg = DRONE_VISION_KM[T.tier ?? 1] / 111;
          color = "rgba(140,200,255,0.4)";
        } else if (u.owner === state.player && ui.selStackIds?.includes(u.id) && scoutRangeKm(u.type)) {
          // Exploración terrestre: solo con la unidad SELECCIONADA. Los drones
          // enseñan su burbuja siempre porque son pocos y es su razón de ser;
          // pintar la de cada vehículo motorizado del frente llenaría el mapa de
          // círculos y no se vería nada.
          rDeg = scoutRangeKm(u.type) / 111;
          color = "rgba(150,225,180,0.45)";
        } else if (ui.strike?.unitId === u.id) {
          const sw = ui.strike.salva ? ui.strike : strikeWeaponsFor(u.type).find((x) => x.weapon.id === ui.strike.weaponId);
          rDeg = sw ? sw.rangoKm / 111 : 0;
        }
        if (!rDeg) continue;
        const p = S.provinces.get(u.pos);
        if (!p) continue;
        // El círculo viaja CON la unidad: mientras vuela, `u.pos` sigue siendo la
        // provincia de la que salió, así que dibujarlo ahí dejaría la burbuja
        // clavada en el aeródromo mientras la ficha se aleja. Misma interpolación
        // que usa el motor para la inteligencia (unitGeoPos en state.js), aquí en
        // coordenadas proyectadas.
        let wx = p.pcx, wy = p.pcy;
        if (u.edgeLeft) {
          const hacia = S.provinces.get(u.edgeLeft.to);
          if (hacia) {
            const t = Math.max(0, Math.min(1, 1 - u.edgeLeft.minutesLeft / (u.edgeLeft.total || 1)));
            wx = p.pcx + (hacia.pcx - p.pcx) * t;
            wy = p.pcy + (hacia.pcy - p.pcy) * t;
          }
        }
        const [cx0, cy0] = this.w2s(wx, wy);
        const [, cy1] = this.w2s(wx, wy - rDeg); // punto al norte: radio proyectado
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(cx0, cy0, Math.abs(cy0 - cy1), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      this.drawNavalSensors(ctx, state, ui);

      // Ruta de la unidad en modo movimiento, o de la propia seleccionada. Sale
      // de donde va la ficha (en mitad del tramo si está en marcha) y marca con
      // su número cada parada que le queda (Shift + clic, ver orderAppend).
      const rutaId = ui.moveUnitId || ui.selUnit;
      const ru = rutaId && state.units.find((x) => x.id === rutaId && !x.dead);
      if (ru && (ru.owner === state.player || ui.moveUnitId) && (ru.path.length || ru.edgeLeft)) {
        const p0 = S.provinces.get(ru.pos);
        const p1 = ru.edgeLeft && S.provinces.get(ru.edgeLeft.to);
        const t0 = p1 ? Math.max(0, Math.min(1, 1 - ru.edgeLeft.minutesLeft / (ru.edgeLeft.total || 1))) : 0;
        const inicio = p1 ? [p0.pcx + (p1.pcx - p0.pcx) * t0, p0.pcy + (p1.pcy - p0.pcy) * t0] : [p0.pcx, p0.pcy];
        const pts = [this.w2s(...inicio), ...ru.path.map((id) => S.provinces.get(id)).filter(Boolean).map((p) => this.w2s(p.pcx, p.pcy))];
        if (pts.length >= 2) drawOrderPath(ctx, pts);
      }

      // Unidades estilo CoN: pilas dispersas alrededor del centro de la provincia
      // (sin panel oscuro), aéreos patrullando en órbita propia, enemigos con
      // inteligencia débil como contactos "?" sin identificar.
      const it = intel(state);
      const AIR_CATS = new Set(["caza", "bombardero", "helicoptero", "drone", "awacs"]);
      // Aeronaves en cubierta por buque. Un aparato embarcado no se dibuja (está
      // dentro del portaviones), así que sin este recuento el ala desaparecía del
      // mapa sin más y no había forma de saber que el buque la llevaba.
      // Un solo barrido por frame, en vez de filtrar state.units por portaviones.
      // La chapa de cubierta cuenta AERONAVES, que es la cifra del buque ("40 de
      // 50"), no fichas. Ver SQUADRON_AIRCRAFT en js/data/air-combat-data.js.
      const aboardBy = new Map();
      for (const u of state.units) {
        if (u.dead || !u.embarked || !unitDef(u.type)?.air) continue;
        const mide = SQUADRON_AIRCRAFT[unitDef(u.type)?.category] || 1;
        aboardBy.set(u.embarked, (aboardBy.get(u.embarked) || 0) + mide);
      }
      const groups = new Map(); // pid → [unidades]
      const movingUnits = [];
      for (const u of state.units) {
        if (u.owner !== state.player && (!vis.has(u.pos) || (esSubmarino(u.type) && !it.subs.has(u.id)))) continue;
        if (u.embarked) continue;
        if (u.edgeLeft) { movingUnits.push(u); continue; }
        let a = groups.get(u.pos);
        if (!a) groups.set(u.pos, (a = []));
        a.push(u);
      }

      for (const [pid, units] of groups) {
        const p = S.provinces.get(pid);
        if (!p) continue;
        const [cx, cy] = this.w2s(p.pcx, p.pcy);
        const strongIntel = it.strong.has(pid);

        const byType = new Map();
        for (const u of units) {
          const T = unitDef(u.type);
          // Una formación es UNA ficha aunque lleve tipos distintos dentro, y el
          // sprite que enseña es el del miembro que manda (el carro por delante
          // de la infantería que lo acompaña, ver formations.js).
          const k = u.formation ? u.owner + "|F|" + u.formation : u.owner + "|" + u.type;
          let g = byType.get(k);
          if (!g) {
            byType.set(k, (g = { owner: u.owner, type: u.type, n: 0, hp: 0, level: 0, ids: [], air: AIR_CATS.has(T?.category || u.type), hpMax: 0, aboard: 0, deck: 0, patrulla: false, formation: u.formation || null }));
          }
          if (u.formation && leadRank(u.type) < leadRank(g.type)) g.type = u.type;
          // Tropa cruzando el mar: se ve el transporte que la lleva
          if (aBordo(u)) g.barco = combatDef(u).id;
          g.ids.push(u.id);
          g.n++;
          g.hp += u.hp;
          g.hpMax += unitDef(u.type)?.hp || 100;
          if (u.task?.kind === "patrol") g.patrulla = true;
          g.level = Math.max(g.level, vetLevel(u));
          // Portaviones: plazas y aparatos de TODA la pila, que es lo que se dibuja
          const cap = CARRIER_CAPACITY[u.type] || 0;
          if (cap) {
            g.deck += cap;
            g.aboard += aboardBy.get(u.id) || 0;
          }
        }
        const all = [...byType.values()];

        // Contacto enemigo sin inteligencia fuerte: insignia "?" con el total
        if (!strongIntel && !all.some((g) => g.owner === state.player)) {
          let total = 0;
          for (const g of all) total += g.n;
          this.drawUnknownContact(ctx, cx, cy, total);
          this.unitHits.push({ x: cx, y: cy, r: 15, ids: [], pid, unknown: total });
          continue;
        }

        const ground = all.filter((g) => !g.air);
        const air = all.filter((g) => g.air);

        // Terrestres y navales: abanico alrededor del centro de la provincia
        // En combate, dos frentes cara a cara y con hueco en medio: apilados no se
        // veía quién disparaba a quién. Los tuyos (o el primero que haya), a la izquierda.
        const yo = ground.find((g) => g.owner === state.player)?.owner || ground[0]?.owner;
        const contra = ground.filter((g) => atWar(state, yo, g.owner));
        const frentes = contra.length ? [ground.filter((g) => !contra.includes(g)).slice(0, 3), contra.slice(0, 3)] : null;
        const shownG = frentes ? frentes.flat() : ground.slice(0, 5);
        shownG.forEach((g, i) => {
          const n = shownG.length;
          const ang = n > 1 ? -Math.PI / 2 + (i * 2 * Math.PI) / n : 0;
          const rad = n > 1 ? 18 : 0;
          let gx = cx + Math.cos(ang) * rad;
          let gy = cy + Math.sin(ang) * rad;
          if (frentes) {
            const lado = i < frentes[0].length ? 0 : 1, fila = lado ? i - frentes[0].length : i;
            const centro = fila - (frentes[lado].length - 1) / 2;
            gx = cx + (lado ? 1 : -1) * unitSize * (1.05 + (fila % 2) * 0.18);
            gy = cy + centro * unitSize * 0.72;
          }
          this.drawUnitGroup(ctx, g, gx, gy);
          if (g.owner === state.player) this.drawFormationLabel(ctx, state, g.formation, g.deck, gx, gy + unitSize / 2 + 13);
          this.unitHits.push({ x: gx, y: gy, r: hitRadius(unitSize), ids: g.ids, pid });
        });
        if (ground.length > shownG.length) {
          this.drawOverflowChip(ctx, cx + 24, cy + (frentes ? unitSize * 1.3 : 12), ground.length - shownG.length);
        }

        // Aéreos: patrullan en órbita salvo cuando están EN SU BASE, donde se
        // quedan aparcados en pista. Un caza dando vueltas eternamente sobre su
        // propio aeródromo no tenía sentido y era lo que se veía raro al aterrizar.
        const psProv = state.provinces[pid];
        // Pista de la provincia (la dejó el paso de edificios de este frame).
        // Si el mapa está muy alejado no se dibujan edificios y no hay pista:
        // entonces los aparcados se quedan junto al centro, como antes.
        const pista = this.airstrip.get(pid);
        air.slice(0, 4).forEach((g, i) => {
          // "En base" = posado en pista. Un aparato CON MISIÓN de patrulla no lo
          // está aunque la provincia tenga aeródromo: está dando vueltas encima.
          // Sin el segundo término, mandar a patrullar tu propia base aceptaba la
          // orden —la cuenta atrás corría— pero el mapa lo dibujaba aparcado, así
          // que parecía que la orden no hubiera hecho nada.
          const enBase =
            !g.patrulla &&
            psProv && controller(psProv) === g.owner && (psProv.buildings?.aerobase || 0) >= 1;
          let bx, by, tang;
          if (enBase && pista) {
            // POSADOS EN LA PISTA: en fila A LA DERECHA del icono del aeródromo
            // (debajo caería encima del siguiente edificio de la columna), con el
            // morro al norte. Es donde estarían de verdad, y de paso libera el
            // centro de la provincia para las tropas de tierra.
            const [ax, ay, aSize] = pista;
            bx = ax + aSize * 0.5 + unitSize * 0.72 + i * unitSize * 0.72;
            by = ay;
          } else {
            const phase = hashStr(g.owner + "|" + g.type) % 628 / 100;
            // En base la posición es FIJA (sin el término del reloj): no se mueve.
            const ang = enBase ? -Math.PI / 2 + (i * Math.PI) / 2 : timeMs / 2400 + phase + (i * Math.PI) / 2;
            const lift = enBase ? 3 : 12; // aparcado se posa; en vuelo va elevado
            bx = cx + Math.cos(ang) * 27;
            by = cy + Math.sin(ang) * 16 - lift;
            // Morro en la TANGENTE de la órbita: derivando la elipse (27, 16) sale
            // (−sin·27, cos·16). Sin esto el avión daba vueltas mirando siempre al
            // norte, como arrastrado de lado, que es lo que se veía robótico.
            tang = enBase ? undefined : Math.atan2(Math.cos(ang) * 16, -Math.sin(ang) * 27) + Math.PI / 2;
          }
          this.drawUnitGroup(ctx, g, bx, by, { airborne: !enBase, angle: tang });
          if (g.owner === state.player) this.drawFormationLabel(ctx, state, g.formation, 0, bx, by + unitSize / 2 + 13);
          this.unitHits.push({ x: bx, y: by - (enBase ? 0 : 7), r: hitRadius(unitSize), ids: g.ids, pid });
        });
        if (air.length > 4) {
          this.drawOverflowChip(ctx, cx + 30, cy - 20, air.length - 4);
        }
      }

      // Unidades en marcha: viajan interpoladas, ORIENTADAS hacia su rumbo,
      // con sombra y (las propias) etiqueta de llegada estilo CoN
      // Formaciones en marcha: todos sus miembros comparten tramo y minutos, así
      // que se dibujarían N sprites clavados en el mismo píxel. Solo pinta el que
      // manda, y su ficha lleva el recuento entero.
      const enMarchaPorForm = new Map();
      for (const u of movingUnits) {
        if (!u.formation) continue;
        const prev = enMarchaPorForm.get(u.formation);
        if (!prev || leadRank(u.type) < leadRank(prev.type)) enMarchaPorForm.set(u.formation, u);
      }
      const nEnMarcha = new Map();
      for (const u of movingUnits) {
        if (u.formation) nEnMarcha.set(u.formation, (nEnMarcha.get(u.formation) || 0) + 1);
      }

      for (const u of movingUnits) {
        if (u.formation && enMarchaPorForm.get(u.formation) !== u) continue;
        const from = S.provinces.get(u.pos);
        const to = S.provinces.get(u.edgeLeft.to);
        if (!from || !to) continue;
        const t = Math.max(0, Math.min(1, 1 - u.edgeLeft.minutesLeft / (u.edgeLeft.total || 1)));
        const wx = from.pcx + (to.pcx - from.pcx) * t;
        const wy = from.pcy + (to.pcy - from.pcy) * t;
        const [sx, sy] = this.w2s(wx, wy);
        const ang = Math.atan2(to.pcy - from.pcy, to.pcx - from.pcx);
        // Tropa en un tramo de mar (embarcando, navegando o desembarcando): se
        // dibuja el transporte que la lleva, no el carro flotando
        const enMar = (from.isSea || to.isSea) && !isNaval(u.type) && !unitDef(u.type)?.air;
        const T = enMar ? combatDef({ ...u, pos: from.isSea ? u.pos : u.edgeLeft.to }) : unitDef(u.type);
        const air = AIR_CATS.has(T?.category || u.type);
        const mine = u.owner === state.player;

        // Enemigo en zona de inteligencia débil: solo un contacto "?"
        if (!mine && !it.strong.has(u.pos)) {
          this.drawUnknownContact(ctx, sx, sy, 1);
          this.unitHits.push({ x: sx, y: sy, r: 15, ids: [], pid: u.pos, unknown: 1 });
          continue;
        }

        if (air) {
          // sombra en el suelo: la unidad "vuela" por encima
          ctx.fillStyle = "rgba(0,0,0,0.28)";
          ctx.beginPath();
          ctx.ellipse(sx + 5, sy + 9, 11, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // ROTAR SOLO LOS AÉREOS. Los sprites de aire son cenitales y miran al
        // norte, así que +90° les alinea el morro con el rumbo y el giro
        // interpolado los hace VIRAR al encadenar tramos. Los de tierra y mar
        // están dibujados en 3/4 de cámara: rotarlos los dejaba tumbados o boca
        // abajo. A esos el rumbo se les marca con una flecha por delante.
        if (!air) this.drawHeadingArrow(ctx, sx, sy, ang, unitSize);
        drawUnitSymbol(ctx, T?.icon || "infanteria", sx, sy - (air ? 7 : 0), this.unitIconSizeFor(u.type), this.countryColor(u.owner), {
          hp: Math.max(0, Math.min(1, u.hp / (unitDef(u.type)?.hp || 100))),
          level: vetLevel(u),
          angle: air ? this.smoothHeading(u.id, ang + Math.PI / 2, dtMs) : undefined,
          variant: T?.id || u.type,
        });
        const nForm = u.formation ? nEnMarcha.get(u.formation) || 1 : 1;
        this.unitHits.push({
          x: sx, y: sy - (air ? 7 : 0), r: hitRadius(unitSize), pid: u.pos,
          ids: u.formation ? movingUnits.filter((x) => x.formation === u.formation).map((x) => x.id) : [u.id],
        });
        this.drawFlagBadge(
          ctx, sx + 12, sy - (air ? 7 : 0) + 8, this.countryColor(u.owner),
          nForm > 1 ? "×" + nForm : null
        );
        // El ala embarcada viaja con el buque: el recuento también, mientras navega
        // —el de TODOS los portaviones, que una flota en marcha se dibuja con uno—
        let deck = 0, aboard = 0;
        for (const x of u.formation ? movingUnits.filter((x) => x.formation === u.formation) : [u]) {
          deck += CARRIER_CAPACITY[x.type] || 0;
          if (CARRIER_CAPACITY[x.type]) aboard += aboardBy.get(x.id) || 0;
        }
        if (deck) {
          this.drawDeckChip(ctx, sx, sy - unitSize / 2 - 3, aboard, deck, deckScale(unitSize));
        }
        if (mine) {
          const mins = Math.max(0, u.edgeLeft.minutesLeft);
          const eta = mins >= 60 ? `${Math.floor(mins / 60)} h ${Math.round(mins % 60)} min` : `${Math.max(1, Math.round(mins))} min`;
          this.drawEtaLabel(ctx, sx, sy + 22, "Llega en " + eta);
          this.drawFormationLabel(ctx, state, u.formation, deck, sx, sy + 34);
        }
      }

      // Línea de enganche del radar: del avión al contacto marcado
      if (ui.radarUnit && ui.radarTarget) {
        const shooter = state.units.find((x) => x.id === ui.radarUnit && !x.dead);
        const target = state.units.find((x) => x.id === ui.radarTarget && !x.dead);
        const pa = shooter && S.provinces.get(shooter.pos);
        const pb = target && S.provinces.get(target.pos);
        if (pa && pb) {
          const [ax, ay] = this.w2s(pa.pcx, pa.pcy);
          const [bx, by] = this.w2s(pb.pcx, pb.pcy);
          ctx.strokeStyle = "rgba(255,233,160,0.8)";
          ctx.lineWidth = 1.4;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Anillo de la unidad/pila seleccionada (se dibuja al final: nunca lo tapa otra ficha)
      if (ui.selUnit || ui.selUnknownPid) {
        const h = ui.selUnit
          ? this.unitHits.find((x) => x.ids.includes(ui.selUnit))
          : this.unitHits.find((x) => x.unknown && x.pid === ui.selUnknownPid);
        if (h) {
          ctx.strokeStyle = "#ffe9a0";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.lineDashOffset = -((timeMs / 55) % 9); // giro lento: marca la selección viva
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r + 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineDashOffset = 0;
        }
      }

      this.apuntaFichas(state);
      this.combates(ctx, state, vis, unitSize, timeMs);
      this.impactos(ctx, state, vis, unitSize, timeMs);
      this.tirosSueltos(ctx, state, vis, unitSize, timeMs);

      // Marcadores de batalla (solo en zonas visibles)
      for (const pid of battleProvinces(state)) {
        if (vis && !vis.has(pid)) continue;
        const p = S.provinces.get(pid);
        if (!p) continue;
        const [sx, sy] = this.w2s(p.pcx, p.pcy);
        drawBattleMarker(ctx, sx, sy - 20, timeMs);
      }

      // Paradas de la ruta (Shift + clic), numeradas y por ENCIMA de las fichas:
      // la parada es el centro de una provincia, justo donde se apilan.
      if (ru && (ru.owner === state.player || ui.moveUnitId)) {
        const paradas = (ru.paradas || []).filter((id) => ru.path.includes(id));
        if (paradas.length > 1) {
          ctx.save();
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          paradas.forEach((id, i) => {
            const p = S.provinces.get(id);
            const [x, y] = this.w2s(p.pcx, p.pcy);
            ctx.fillStyle = "rgba(20,24,30,0.9)";
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.fillText(String(i + 1), x, y + 0.5);
          });
          ctx.restore();
        }
      }

      // Punto de captura de la provincia seleccionada: su centro. Ahí van y
      // vienen todas las rutas, ahí se pelea y la provincia cambia de manos
      // cuando tu tropa llega a él sin nadie enemigo plantado.
      const selP = ui.sel && S.provinces.get(ui.sel);
      if (selP && !selP.isSea) {
        const [x, y] = this.w2s(selP.pcx, selP.pcy);
        const pulso = 1 + 0.25 * Math.sin(timeMs / 300);
        ctx.save();
        ctx.fillStyle = "rgba(230,40,40,0.25)";
        ctx.beginPath();
        ctx.arc(x, y, 9 * pulso, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e62828";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      for (const m of state.missiles || []) this.salvo(ctx, state, m, unitSize, timeMs);
    }
  }

  // ---- De dónde sale y a dónde va cada disparo ----
  // Las fichas no están en el centro de su provincia: se reparten en abanico, orbitan, esperan
  // en la pista. Un disparo sale de la suya. Se guarda también la última posición conocida,
  // porque cuando el derribo se dibuja el avión ya no está en la lista.
  apuntaFichas(state) {
    this.fichas.clear();
    for (const h of this.unitHits) for (const id of h.ids) {
      this.fichas.set(id, h);
      const c = this.centro(h.pid);
      if (c) this.lugar.set(id, { pid: h.pid, dx: h.x - c[0], dy: h.y - c[1] });
    }
    if (this.lugar.size > 4000) this.lugar.clear();
    // Lo que va a bordo sale de su barco
    this.nodriza = new Map(state.units.filter((u) => u.embarked).map((u) => [u.id, u.embarked]));
  }
  centro(pid) { const p = S.provinces.get(pid); return p ? this.w2s(p.pcx, p.pcy) : null; }
  sitio(id, pid) {
    const h = this.fichas.get(id) || this.fichas.get(this.nodriza?.get(id));
    if (h) return [h.x, h.y];
    const c = this.centro(pid), l = this.lugar.get(id);
    return c && l?.pid === pid ? [c[0] + l.dx, c[1] + l.dy] : c;
  }
  // Fichas a las que ese país puede tirar en esa provincia
  blancosEn(state, pid, iso) {
    const quien = new Map(state.units.map((u) => [u.id, u.owner]));
    return this.unitHits.filter((h) => h.pid === pid && h.ids.length && atWar(state, iso, quien.get(h.ids[0])));
  }

  // Una salva en vuelo: se ven todos sus misiles, cada uno con su dibujo, su curva y su
  // estela de humo. Cada uno sale de la ficha que lo tira, uno detrás de otro, y llegan casi a
  // la vez, que es de lo que va una salva. Por muchos que sean se pintan seis como mucho.
  salvo(ctx, state, m, unitSize, ms) {
    const b = S.provinces.get(m.toId), ca = this.centro(m.fromId), cb = this.centro(m.toId);
    if (!ca || !cb) return;
    // El motor avanza a saltos de un tick: entre uno y otro se sigue a la misma velocidad
    let v = this.vuelos.get(m.id);
    if (!v) this.vuelos.set(m.id, (v = { queda: m.minutesLeft, ms, ritmo: 0, fin: [] }));
    if (v.queda !== m.minutesLeft) {
      v.ritmo = Math.max(0, (v.queda - m.minutesLeft) / Math.max(16, ms - v.ms));
      v.queda = m.minutesLeft; v.ms = ms;
    }
    const n = Math.max(1, Math.min(6, m.n || 1));
    if (!v.de) { // la salida se fija al lanzar: el avión sigue su camino y el humo se queda
      const ids = (m.tiran || [[m.shooterId, 1]]).flatMap(([id, k]) => Array(k).fill(id));
      v.de = Array.from({ length: n }, (_, i) => { const p = m.oculto ? ca : this.sitio(ids[Math.floor((i * ids.length) / n)], m.fromId); return [p[0] - ca[0], p[1] - ca[1]]; });
    }
    const total = m.total || 1, T = Math.max(0, Math.min(1, 1 - (m.minutesLeft - v.ritmo * Math.min(260, ms - v.ms)) / total));
    // A quién va: a su blanco si tiene uno, o repartida entre las fichas enemigas de alli
    const uno = m.targetUnitId || m.sigue, fijo = m.aim ? this.w2s(...puntoBlanco(m.aim, b)) : null;
    const alli = fijo || (uno && n === 1) ? [] : this.blancosEn(state, m.toId, m.owner);
    v.fin = Array.from({ length: n }, (_, i) => {
      const h = alli[i % (alli.length || 1)], p = fijo || (h ? [h.x, h.y] : this.sitio(uno, m.toId));
      return [p[0] - cb[0], p[1] - cb[1]];
    });
    if (m.oculto && T < 0.7) return; // sin radar que lo haya visto salir: aparece ya encima
    const id = proyectilDe(m.weaponId, m.tipo), img = flatReady("proyectiles", id), rot = (SPRITES.rotProyectil?.[id] || 0) * (Math.PI / 180);
    const cohete = claseDe(id) !== "obus" || m.weaponId !== "obus", bomba = claseDe(id) === "bomba"; // obuses y bombas no llevan motor
    for (let i = 0; i < n; i++) {
      const ax = ca[0] + v.de[i][0], ay = ca[1] + v.de[i][1], bx = cb[0] + v.fin[i][0], by = cb[1] + v.fin[i][1];
      const dist = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / dist, ny = (bx - ax) / dist;
      const largo = Math.max(16, Math.min(36, unitSize * 0.8, dist * 0.2)) * tallaDe(id);
      const t = T - i * 0.03 * (1 - T);
      if (t <= 0) continue;
      if (!m.oculto && t < 0.12 && !bomba) resplandor(ctx, ax, ay, largo * (0.7 + t * 5), 1 - t / 0.12, "255,190,110");
      const lado = Math.min(dist * 0.12, 60) + (i - (n - 1) / 2) * Math.min(largo * 0.62, dist * 0.08) * 2; // al medio van abiertos; en las puntas, juntos
      const en = (q) => { const k = Math.sin(Math.PI * q) * lado; return [ax + (bx - ax) * q + nx * k, ay + (by - ay) * q + ny * k]; };
      const [x, y] = en(t), [qx, qy] = en(Math.min(1, t + 0.01)), [rx, ry] = en(Math.max(0, t - 0.01)), ang = Math.atan2(qy - ry, qx - rx);
      if (cohete && !bomba) {
        const cola = Math.max(m.oculto ? 0.7 : 0, t - Math.min(0.3, 130 / dist)), PASOS = 9;
        let [px, py] = [x, y];
        ctx.lineCap = "round";
        for (let k = 1; k <= PASOS; k++) { // el humo: se ensancha y se deshace al quedar atrás
          const [hx, hy] = en(t + (cola - t) * k / PASOS), f = 1 - k / PASOS;
          ctx.strokeStyle = `rgba(238,240,243,${(0.62 * f).toFixed(3)})`;
          ctx.lineWidth = largo * (0.09 + 0.16 * (1 - f));
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(hx, hy); ctx.stroke();
          px = hx; py = hy;
        }
        resplandor(ctx, x - Math.cos(ang) * largo * 0.5, y - Math.sin(ang) * largo * 0.5, largo * (0.26 + 0.06 * Math.sin(ms / 45 + i * 2)), 0.95, "255,170,70");
      }
      pintaProyectil(ctx, img, x, y, ang + rot, largo);
    }
    if (this.vuelos.size > 400) this.vuelos.clear();
  }

  // Impactos: una explosión por misil, la de su arma, donde llegó cada uno, y el humo que
  // queda. El estado solo guarda dónde y cuándo (impact() en missiles.js); aquí se recuerdan
  // en tiempo real para que se vean igual a cualquier velocidad de juego.
  impactos(ctx, state, vis, unitSize, ms) {
    const vivos = new Set(state.fx || []);
    for (const f of vivos) {
      const k = f.m || f.pid + "|" + f.t;
      if (this.golpes.has(k)) continue;
      const c = this.centro(f.pid), mar = S.provinces.get(f.pid)?.isSea, clase = f.w ? claseDe(f.w) : "crucero", n = Math.max(1, Math.min(6, f.n || 1));
      const fin = this.vuelos.get(f.m)?.fin || [], de = this.vuelos.get(f.m)?.de?.[0];
      const donde = Array.from({ length: n }, (_, i) => {
        const [r, a] = f.rs?.[i] || [];
        const p = a && c ? this.sitio(a, f.pid).map((q, j) => q - c[j]) : fin[i] || [Math.cos(i * 2.4) * (n > 1 ? unitSize * 0.34 : 0), Math.sin(i * 2.4) * (n > 1 ? unitSize * 0.24 : 0)];
        // Derribado: revienta antes de llegar. Fallado: cae al lado, en el agua o en la tierra
        if (r === "derribado") return [p[0] + (i % 2 ? 1 : -1) * unitSize * 0.35, p[1] - unitSize * 0.7, "aire"];
        if (r === "falla") return [p[0] + (i % 2 ? -1 : 1) * unitSize * 0.55, p[1] + unitSize * 0.2, clase === "aire" ? "aire" : mar ? "agua" : "obus", 0.7];
        return [...p, clase === "obus" && mar ? "agua" : clase, 1];
      });
      this.golpes.set(k, { f, ms, donde, de });
    }
    for (const [k, g] of this.golpes) {
      const c = this.centro(g.f.pid), edad = ms - g.ms;
      if (!c || edad > 3600 + g.donde.length * 170 || edad < 0) { if (!vivos.has(g.f)) this.golpes.delete(k); continue; }
      if (vis && !vis.has(g.f.pid)) continue;
      const [ax, ay] = g.f.aim ? this.w2s(...puntoBlanco(g.f.aim, S.provinces.get(g.f.pid))) : c;
      g.donde.forEach(([dx, dy, clase, q = 1], i) => {
        const base = g.f.aim ? [ax, ay] : [c[0] + dx, c[1] + dy];
        explosion(ctx, clase, ...base, unitSize * q * (g.donde.length > 1 ? 0.75 : 1), edad - i * 170);
      });
    }
  }

  // Lo que se resuelve al momento (js/engine/tiros.js): la batería que contesta, la escolta que
  // para un misil, el caza que corta el paso. Sale de quien tira y va a su blanco.
  tirosSueltos(ctx, state, vis, unitSize, ms) {
    for (const x of state.tiros || []) {
      if (this.tirosVistos.has(x.id)) continue;
      const cd = this.centro(x.dp), ca = this.centro(x.ap);
      if (!cd || !ca) continue;
      const de = this.sitio(x.de, x.dp), k = x.id % 7;
      const a = x.a ? this.sitio(x.a, x.ap) : [de[0] + (k - 3) * unitSize * 0.18, de[1] - unitSize * (0.9 + (k % 3) * 0.15)];
      this.tirosVistos.set(x.id, { x, ms: ms + (x.a ? 0 : (k % 4) * 90), de: [de[0] - cd[0], de[1] - cd[1]], a: [a[0] - ca[0] + (x.da || !x.a ? 0 : unitSize * 0.5), a[1] - ca[1] - (x.da || !x.a ? 0 : unitSize * 0.4)] });
    }
    for (const [k, v] of this.tirosVistos) {
      const { x } = v, cd = this.centro(x.dp), ca = this.centro(x.ap), edad = ms - v.ms;
      const de = [cd[0] + v.de[0], cd[1] + v.de[1]], a = [ca[0] + v.a[0], ca[1] + v.a[1]];
      const dur = Math.max(420, Math.min(1300, Math.hypot(a[0] - de[0], a[1] - de[1]) * 5));
      if (edad > dur + 2600) { if (!(state.tiros || []).some((t) => t.id === k)) this.tirosVistos.delete(k); continue; }
      if (edad < 0 || (vis && !vis.has(x.dp) && !vis.has(x.ap))) continue;
      // Si no ves de dónde sale, el misil aparece ya cerca de tu avión
      this.disparo(ctx, x.p ? { p: x.p } : { bala: 3 }, de, a, unitSize, edad / dur, ms, vis && !vis.has(x.dp) ? 0.7 : 0);
      if (edad >= dur) explosion(ctx, "aire", ...a, unitSize * (x.da ? 1 : 0.55), edad - dur);
    }
  }

  // Un disparo corto de `de` a `a`: `e` va de 0 a 1. Con balas, una ráfaga de trazadoras
  disparo(ctx, q, [ax, ay], [bx, by], unitSize, e, ms, desde = 0) {
    if (e < desde || e >= 1) return;
    const ang = Math.atan2(by - ay, bx - ax), dist = Math.hypot(bx - ax, by - ay);
    if (q.bala) {
      const largo = 4 + q.bala * 1.6;
      ctx.lineCap = "round"; ctx.lineWidth = 0.7 + q.bala * 0.4;
      for (let k = 0; k < (q.bala === 4 ? 2 : 4); k++) {
        const f = e * 1.5 - k * 0.15;
        if (f <= 0 || f >= 1) continue;
        const x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
        ctx.strokeStyle = `rgba(255,${200 + 10 * q.bala},120,${0.95 - f * 0.3})`;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang) * largo, y - Math.sin(ang) * largo); ctx.stroke();
      }
      if (e < 0.35) resplandor(ctx, ax + Math.cos(ang) * unitSize * 0.25, ay + Math.sin(ang) * unitSize * 0.25, 2 + q.bala * 1.5, 0.9 * (1 - e / 0.35), "255,220,130");
      return;
    }
    const clase = claseDe(q.p), motor = clase !== "obus" && clase !== "flecha" && clase !== "bomba" && clase !== "torpedo";
    const largo = Math.max(14, Math.min(34, unitSize * 0.82)) * tallaDe(q.p), f = motor ? e * e * 0.5 + e * 0.5 : e;
    const alto = clase === "obus" ? Math.min(26, dist * 0.35) : motor ? Math.min(16, dist * 0.12) : 0;
    const en = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(Math.PI * t) * alto];
    const [x, y] = en(f), [x0, y0] = en(Math.max(0, f - 0.04)), a = Math.atan2(y - y0, x - x0);
    if (e < 0.3 && clase !== "bomba") resplandor(ctx, ax + Math.cos(ang) * unitSize * 0.2, ay + Math.sin(ang) * unitSize * 0.2, unitSize * 0.28 * (1 + e), 0.9 * (1 - e / 0.3), clase === "torpedo" ? "225,240,250" : "255,190,100");
    if (motor || clase === "torpedo") { // estela: humo, o burbujas si va por el agua
      for (let k = 1; k <= 6; k++) {
        const t = f - k * 0.05; if (t < desde) break;
        const [hx, hy] = en(t); ctx.fillStyle = `rgba(238,242,246,${0.5 * (1 - k / 7)})`;
        ctx.beginPath(); ctx.arc(hx, hy, largo * (0.07 + k * 0.018), 0, Math.PI * 2); ctx.fill();
      }
      if (motor) resplandor(ctx, x - Math.cos(a) * largo * 0.5, y - Math.sin(a) * largo * 0.5, largo * 0.26, 0.95, "255,170,70");
    }
    pintaProyectil(ctx, flatReady("proyectiles", q.p), x, y, a + (SPRITES.rotProyectil?.[q.p] || 0) * (Math.PI / 180), largo);
  }

  // El combate dentro de una provincia: cada unidad dispara lo suyo a un enemigo que tiene
  // delante. Es solo dibujo: el daño lo lleva combat.js por minutos, no por disparo.
  combates(ctx, state, vis, unitSize, ms) {
    if (calma) return;
    const de = new Map(state.units.map((u) => [u.id, u]));
    for (const pid of battleProvinces(state)) {
      if (vis && !vis.has(pid)) continue;
      const ahi = this.unitHits.filter((h) => h.pid === pid && h.ids.length && !de.get(h.ids[0])?.edgeLeft);
      for (const h of ahi) {
        const jefe = de.get(h.ids[0]), enemigos = ahi.filter((x) => atWar(state, jefe.owner, de.get(x.ids[0]).owner));
        if (!enemigos.length) continue;
        const semilla = hashStr(String(h.ids[0])), per = 1900 + (semilla % 7) * 160, reloj = ms + (semilla % 1900), vez = Math.floor(reloj / per);
        const u = de.get(h.ids[vez % h.ids.length]), b = enemigos[(vez + semilla) % enemigos.length], t = de.get(b.ids[vez % b.ids.length]);
        const q = disparoCerca(combatDef(u) || {}, combatDef(t) || {});
        if (!q) continue;
        const edad = reloj % per, dur = q.bala ? 520 : 820, hasta = [b.x + ((vez % 3) - 1) * 5, b.y + ((vez % 2) * 6 - 2)];
        this.disparo(ctx, q, [h.x, h.y], hasta, unitSize, edad / dur, ms);
        if (edad >= dur && (!q.bala || q.bala > 2)) explosion(ctx, q.p ? claseDe(q.p) : "flecha", ...hasta, unitSize * 0.7, edad - dur);
      }
    }
  }

  // Rumbo interpolado hacia `target` por el camino corto. Suavizado exponencial
  // con constante de tiempo ~220 ms: rápido de seguir, sin tirones.
  smoothHeading(id, target, dtMs) {
    const cur = this.headings.get(id);
    if (cur === undefined || !dtMs) {
      this.headings.set(id, target);
      return target;
    }
    let diff = target - cur;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const next = cur + diff * (1 - Math.exp(-dtMs / 220));
    this.headings.set(id, next);
    return next;
  }

  // Ficha de unidad bajo el cursor (px de pantalla), o null. Recorre el registro
  // del último frame en orden INVERSO: gana la última dibujada, que es la que se
  // ve encima cuando dos fichas se solapan.
  pickUnit(px, py) {
    const hits = this.unitHits || [];
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if ((px - h.x) ** 2 + (py - h.y) ** 2 <= h.r * h.r) return h;
    }
    return null;
  }

  // Centra la cámara en una provincia (botón "Centrar" del panel de unidad)
  // `zoom`: mínimo al que acercarse, por si se estaba viendo el mapa entero
  centerOn(pid, zoom = 1) {
    const p = S.provinces.get(pid);
    if (!p) return;
    this.view.scale = Math.max(this.view.scale, this.baseScale * zoom);
    this.view.cx = p.pcx;
    this.view.cy = p.pcy;
  }

  // Encuadra unas provincias con aire alrededor, sin acercarse más de 7x
  frame(pids) {
    const cajas = pids.map((id) => S.provinces.get(id)?.projBox).filter(Boolean);
    if (!cajas.length) return;
    const x0 = Math.min(...cajas.map((b) => b[0])), y0 = Math.min(...cajas.map((b) => b[1]));
    const x1 = Math.max(...cajas.map((b) => b[2])), y1 = Math.max(...cajas.map((b) => b[3]));
    this.view.cx = (x0 + x1) / 2;
    this.view.cy = (y0 + y1) / 2;
    const s = Math.min(this.w / (x1 - x0 || 1), this.h / (y1 - y0 || 1)) * 0.6;
    this.view.scale = Math.max(this.baseScale, Math.min(this.baseScale * 7, s));
  }

  // Fila de iconos de edificio con su nivel. El tamaño acompaña al zoom como el
  // de las unidades, pero más pequeño: son decorado informativo, no fichas.
  // Edificios de una provincia. Las UNIDADES mandan en el centro; los edificios
  // van en columna A UN LADO, fuera del abanico de la pila, para que no se pisen.
  // El PUERTO es la excepción: se planta hacia la costa, que es donde estaría.
  drawBuildings(ctx, keys, ps, prov, cx, cy, color, size, unitSize) {
    const gap = size + 4;
    // Columna a la derecha del centro, despejando el abanico de unidades (radio
    // 18 + media ficha) y centrada en vertical sobre la provincia.
    const colX = cx + 22 + unitSize * 0.6 + size / 2;
    const enColumna = keys.filter((k) => k !== "puerto");
    let y = cy - ((enColumna.length - 1) * gap) / 2;
    // SIN panel oscuro detrás y SIN sombra de canvas (misma decisión que las
    // fichas de unidad, ver docs/ROADMAP.md v1.3): la chapa semitransparente
    // ensuciaba el mapa y convertía cada provincia en una caja. Los sprites ya
    // traen su propio sombreado, y `shadowBlur` se midió en x2,4 el coste de
    // dibujar la fila (3,9 ms frente a 1,6 ms con 133 iconos en pantalla) — caro
    // para algo que corre en CADA frame.
    ctx.save();
    for (const k of keys) {
      let x;
      if (k === "puerto") {
        // A la orilla: en la dirección del mar vecino. Sin costa (no debería
        // pasar, el motor no deja construirlo) cae a la columna.
        const d = this.seaDirFor(prov);
        const r = 26 + unitSize * 0.7;
        x = d ? cx + d[0] * r : colX;
        y = d ? cy + d[1] * r : y;
      } else {
        x = colX;
      }
      if (k === "aerobase") this.airstrip.set(prov.id, [x, y, size]);
      const img = buildingReady(k, color);
      if (img) {
        ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
      } else {
        // Aún cargando: cuadro sobrio para que no "parpadee" el hueco
        rrect(ctx, x - size / 2, y - size / 2, size, size, 3);
        ctx.fillStyle = "rgba(12,16,20,0.55)";
        ctx.fill();
      }
      const lvl = ps.buildings[k] || 0;
      if (lvl > 1) {
        // font/textAlign ya vienen fijados por el frame (ver draw)
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "rgba(8,12,16,0.85)";
        ctx.strokeText(lvl, x + size * 0.34, y + size * 0.52);
        ctx.fillStyle = "#ffe9a0";
        ctx.fillText(lvl, x + size * 0.34, y + size * 0.52);
      }
      if (k !== "puerto") y += gap; // el puerto vive fuera de la columna
    }
    ctx.restore();
  }

  // ---- Ayudas de dibujo de unidades (estilo CoN) ----

  // Unidad estacionaria: sprite con sombra suave, SIN panel oscuro; barra de HP
  // y chevrons las pinta drawUnitSymbol. Los aéreos van elevados con sombra en el suelo.
  drawUnitGroup(ctx, g, x, y, opts = {}) {
    const lift = opts.airborne ? 7 : 0;
    const angle = opts.angle;
    if (opts.airborne) {
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.ellipse(x + 5, y + 9, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const visto = g.barco || g.type; // la tropa embarcada se ve como su transporte
    drawUnitSymbol(ctx, unitDef(visto)?.icon || "infanteria", x, y - lift, this.unitIconSizeFor(visto), this.countryColor(g.owner), {
      hp: Math.max(0, Math.min(1, g.hpMax ? g.hp / g.hpMax : 0)),
      level: g.level,
      angle,
      variant: visto, // sprite del vehículo real (F-16A, Abrams, Arleigh Burke...)
    });
    if (g.n > 1) this.drawFlagBadge(ctx, x + 13, y - lift + 9, this.countryColor(g.owner), "×" + g.n);
    if (g.deck) {
      const size = this.unitIconSize();
      this.drawDeckChip(ctx, x, y - lift - size / 2 - 3, g.aboard, g.deck, deckScale(size));
    }
  }

  // Cubierta de vuelo de un portaviones: siluetita de avión y plazas ocupadas.
  // Se dibuja SIEMPRE que el buque tenga cubierta (aunque esté vacía) para que se
  // entienda de un vistazo que ese barco es el que puede llevar aviación.
  // `k` acompaña al zoom igual que la ficha: con el mapa alejado del todo el
  // icono baja a 16 px y una chapa de tamaño fijo sería más ancha que el barco.
  drawDeckChip(ctx, x, y, aboard, cap, k = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);

    rrect(ctx, -15, -7, 30, 14, 4);
    ctx.fillStyle = aboard ? "rgba(16,40,58,0.92)" : "rgba(12,16,20,0.78)";
    ctx.fill();
    ctx.strokeStyle = aboard ? "rgba(127,212,255,0.85)" : "rgba(159,176,192,0.45)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Avioncito visto en planta, mirando arriba: fuselaje, alas y estabilizador
    const px = -8.5;
    ctx.fillStyle = aboard ? "#7fd4ff" : "#6d7a86";
    ctx.beginPath();
    ctx.moveTo(px, -4.5);
    ctx.lineTo(px + 1.5, -1);
    ctx.lineTo(px + 1.5, 2.5);
    ctx.lineTo(px, 4.5);
    ctx.lineTo(px - 1.5, 2.5);
    ctx.lineTo(px - 1.5, -1);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(px - 4.5, -0.6, 9, 1.5); // ala
    ctx.fillRect(px - 2.4, 2.8, 4.8, 1.3); // estabilizador

    ctx.fillStyle = aboard ? "#dff1ff" : "#9fb0c0";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${aboard}/${cap}`, 5.5, 3.5);
    ctx.restore();
  }

  // Rumbo de una unidad de tierra o mar: punta de flecha por delante de la ficha.
  // Sustituye a la rotación del sprite, que con las cámaras en 3/4 no vale.
  drawHeadingArrow(ctx, x, y, ang, size) {
    const d = size * 0.52;
    ctx.save();
    ctx.translate(x + Math.cos(ang) * d, y + Math.sin(ang) * d);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-3, -5);
    ctx.lineTo(-0.5, 0);
    ctx.lineTo(-3, 5);
    ctx.closePath();
    ctx.fillStyle = "rgba(233,239,245,0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(8,12,16,0.8)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Insignia pequeña con el color del país y un texto (recuento/carga)
  // Insignia de recuento de la ficha ("×3" al apilar, "+2" de carga).
  //
  // Antes era una chapa de 22×12 con texto de 9 px RELLENA del color del país y
  // letra oscura encima. Dos problemas: se perdía a simple vista, y la
  // legibilidad dependía del país — sobre un país oscuro (azul marino, verde
  // botella) el texto oscuro desaparecía del todo.
  //
  // Disco del alcance de tiro. Si lo seleccionado es una formación, se busca la
  // pieza de MÁS alcance que lleve dentro: es la que dice hasta dónde puede
  // castigar el grupo sin moverse, y así el jugador ve de un vistazo que meter
  // un obús en una columna le sirve para algo.
  //
  // El radio es el alcance real en km, pero el tiro se mide al BORDE de la
  // provincia enemiga (docs/UNITS.md), así que la regla de lectura es: si el
  // contorno de una provincia TOCA el anillo, esa provincia está a tiro aunque
  // su centro quede fuera.
  drawShellRange(ctx, state, ui) {
    const ids = ui.selStackIds?.length ? ui.selStackIds : ui.selUnit ? [ui.selUnit] : [];
    let pieza = null;
    for (const id of ids) {
      const u = state.units.find((x) => x.id === id && !x.dead);
      if (!u || u.owner !== state.player || u.embarked) continue;
      const r = unitDef(u.type)?.rangoKm || 0;
      if (r && (!pieza || r > (unitDef(pieza.type)?.rangoKm || 0))) pieza = u;
    }
    if (!pieza) return;
    const km = unitDef(pieza.type).rangoKm;
    const cel = S.provinces.get(pieza.pos);
    if (!cel) return;

    const [x, y] = this.w2s(cel.pcx, cel.pcy);
    const [, yN] = this.w2s(cel.pcx, cel.pcy - km / 111);
    const r = Math.abs(y - yN);
    if (r < 4) return;

    // Rojo: es un anillo de AMENAZA, no de movilidad. Se distingue a propósito
    // de los discos aéreos, que son de alcance propio y van en frío.
    const rgb = "255,110,90";
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${rgb},0.09)`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${rgb},0.8)`;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    const listo = !(pieza.artyCd > 0);
    const txt = `${km} km${listo ? "" : " · recargando"}`;
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(txt).width + 14;
    // Círculo grande: la etiqueta cabe por dentro, pegada al borde de arriba.
    // Círculo pequeño (un obús de 300 km con el mapa alejado): por dentro caería
    // justo encima de la ficha y taparía la unidad, así que se saca por fuera.
    const ty = labelY(y, r);
    rrect(ctx, x - w / 2, ty - 10, w, 20, 6);
    ctx.fillStyle = "rgba(10,14,18,0.85)";
    ctx.fill();
    ctx.strokeStyle = `rgba(${rgb},0.85)`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = listo ? "#ffffff" : "#ffbcae";
    ctx.fillText(txt, x, ty + 1);
    ctx.restore();
  }

  // Disco del radio de acción del aparato seleccionado. Un color por categoría
  // para que no se confunda con los otros anillos que ya pinta el mapa (visión
  // del dron, burbuja de radar, alcance del misil), y muy poca opacidad: tapa
  // media pantalla, así que tiene que dejar leer el mapa que hay debajo.
  // Hasta dónde ve y oye el barco (o el radar volador) seleccionado: azul para barcos,
  // violeta para submarinos. Solo el seleccionado: con el de cada barco de la flota el
  // mar sería una mancha de círculos.
  drawNavalSensors(ctx, state, ui) {
    const u = ui.selUnit && state.units.find((x) => x.id === ui.selUnit && !x.dead);
    if (!u || u.owner !== state.player) return;
    const s = sensoresAhora(state, u);
    if (!s) return;
    const barco = u.embarked ? state.units.find((x) => x.id === u.embarked) || u : u;
    const p = S.provinces.get(barco.pos);
    if (!p) return;
    let wx = p.pcx, wy = p.pcy;
    const hacia = barco.edgeLeft && S.provinces.get(barco.edgeLeft.to);
    if (hacia) {
      const t = Math.max(0, Math.min(1, 1 - barco.edgeLeft.minutesLeft / (barco.edgeLeft.total || 1)));
      wx += (hacia.pcx - p.pcx) * t;
      wy += (hacia.pcy - p.pcy) * t;
    }
    const [cx, cy] = this.w2s(wx, wy);
    ctx.save();
    ctx.lineWidth = 1.5;
    for (const [km, color] of [[s.superficie, "rgba(120,190,255,0.75)"], [s.sonar, "rgba(200,140,255,0.8)"]]) {
      if (!km) continue;
      const [, cyN] = this.w2s(wx, wy - km / 111);
      ctx.strokeStyle = color;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.abs(cy - cyN), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawAirRange(ctx, state, ui) {
    const u = ui.selUnit && state.units.find((x) => x.id === ui.selUnit && !x.dead);
    if (!u || u.owner !== state.player) return;
    const radioKm = airRangeKm(u.type);
    if (!radioKm) return;
    const base = airBaseFor(state, u);
    if (!base) return;
    // airBaseFor trabaja en coordenadas geográficas (cx/cy, las que mide distKm);
    // el mapa dibuja en las proyectadas (pcx/pcy). Hay que releer la provincia.
    const cel = S.provinces.get(base.pid);
    if (!cel) return;

    const [bx, by] = this.w2s(cel.pcx, cel.pcy);
    const [, byN] = this.w2s(cel.pcx, cel.pcy - radioKm / 111); // radio proyectado
    const r = Math.abs(by - byN);
    if (r < 4) return;

    const col = AIR_RANGE_COLOR[unitDef(u.type)?.category] || [120, 190, 255];
    const rgb = col.join(",");
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${rgb},0.10)`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${rgb},0.75)`;
    ctx.lineWidth = 2;
    ctx.setLineDash([9, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Anillo exterior: hasta dónde llega un TRASLADO a otra base propia. Como es
    // solo de ida, el depósito cunde el doble (FERRY_MULT). Va muy tenue y sin
    // relleno a propósito: no es donde puede COMBATIR, solo hasta dónde puede
    // mudarse. Con el mismo peso visual que el disco de combate se leería como el
    // doble de alcance operativo, que es justo lo contrario de lo que significa.
    const rFerry = r * FERRY_MULT;
    if (rFerry < Math.max(this.w, this.h) * 3) {
      ctx.beginPath();
      ctx.arc(bx, by, rFerry, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rgb},0.3)`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Marca de la base y cifra, arriba del disco: sin esto el jugador ve un
    // círculo enorme sin saber de dónde sale ni cuánto mide.
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${rgb},0.9)`;
    ctx.fill();
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const txt = `${radioKm} km${base.carrier ? " · desde portaviones" : ""}`;
    const w = ctx.measureText(txt).width + 14;
    const ty = labelY(by, r);
    rrect(ctx, bx - w / 2, ty - 10, w, 20, 6);
    ctx.fillStyle = "rgba(10,14,18,0.85)";
    ctx.fill();
    ctx.strokeStyle = `rgba(${rgb},0.8)`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(txt, bx, ty + 1);
    ctx.restore();
  }

  // Ahora: plato oscuro fijo, borde del color del país y texto BLANCO. El color
  // sigue identificando al dueño pero ya no manda sobre el contraste, así que se
  // lee igual de bien en los 29 países. Escala con el zoom como la chapa de
  // cubierta, o con el mapa alejado la insignia sería más ancha que la ficha.
  drawFlagBadge(ctx, x, y, color, text) {
    if (!text) return;
    const k = deckScale(this.unitIconSize());
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);

    const w = 15 + text.length * 6;
    rrect(ctx, -w / 2, -10, w, 20, 6);
    ctx.fillStyle = "rgba(10,14,18,0.92)";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 1);
    ctx.restore();
  }

  // Contacto enemigo sin identificar: chapa "?" gris con el total.
  // El recuento iba DENTRO de la chapa a 9 px y se perdía. Ahora cuelga como
  // insignia propia en la esquina, con el mismo tamaño y contraste que el
  // recuento de las fichas propias (drawFlagBadge): un "×3" tiene que leerse
  // igual de bien sea tuyo o del enemigo.
  drawUnknownContact(ctx, x, y, total) {
    rrect(ctx, x - 12, y - 12, 24, 24, 6);
    ctx.fillStyle = "rgba(28,34,42,0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(159,176,192,0.8)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#cfd9e4";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", x, y + 1);
    ctx.textBaseline = "alphabetic";
    if (total > 1) this.drawFlagBadge(ctx, x + 13, y + 13, "rgba(159,176,192,0.9)", "×" + total);
  }

  drawOverflowChip(ctx, x, y, n) {
    rrect(ctx, x - 9, y - 7, 18, 14, 4);
    ctx.fillStyle = "rgba(12,16,20,0.7)";
    ctx.fill();
    ctx.fillStyle = "#c9d2dc";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("+" + n, x, y + 3.5);
  }

  // Nombre de una formación propia bajo su ficha. Solo las que llevan portaviones
  // y las que el jugador ha bautizado: rotular también cada "Pelotón de Infantería"
  // llenaría el mapa de texto. Con el mapa alejado tampoco sale.
  drawFormationLabel(ctx, state, fid, deck, x, y) {
    if (!fid || this.unitIconSize() < LABEL_MIN_ICON) return;
    if (!deck && !nombrePropio(state, fid)) return;
    const nombre = formationName(state, fid);
    if (nombre) this.drawEtaLabel(ctx, x, y, nombre);
  }

  // Etiqueta de llegada ("Llega en 3 h 20 min") con contorno oscuro
  drawEtaLabel(ctx, x, y, text) {
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(8,12,16,0.8)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#e8eef4";
    ctx.fillText(text, x, y);
  }
}

// Orden fijo de los iconos de edificio, para que no bailen de sitio entre frames
const BUILDING_KEYS = Object.keys(BUILDINGS);

function resplandor(ctx, x, y, r, alfa, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${alfa})`); g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

// Un proyectil con el morro hacia `ang`. El lado largo del dibujo mide `largo` esté de pie o
// tumbado (el Tomahawk lo está)
function pintaProyectil(ctx, img, x, y, ang, largo) {
  if (!img) return; // se está cargando
  const ar = img.naturalWidth / img.naturalHeight || 0.5, w = ar >= 1 ? largo : largo * ar, h = ar >= 1 ? largo / ar : largo;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + Math.PI / 2); // los dibujos llevan el morro al norte
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// La explosión de esa clase de arma a los `edad` ms, y el humo que deja
function explosion(ctx, clase, x, y, lado, edad) {
  const E = EXPLOSIONES[clase], e = edad / E.ms;
  if (e < 0 || e > 3) return;
  if (E.humo) resplandor(ctx, x, y - e * lado * 0.18, lado * E.tam * (0.26 + e * 0.15), 0.5 * E.humo * (1 - e / 3), "52,50,50");
  const img = e < 1 && flatReady("efectos", clase);
  if (!img) return;
  const tam = lado * E.tam * (0.55 + 0.75 * Math.sqrt(e));
  if (e < 0.18 && clase !== "agua" && clase !== "torpedo") resplandor(ctx, x, y, tam * 0.7, 0.8 * (1 - e / 0.18), "255,235,180");
  ctx.save();
  ctx.globalAlpha = 1 - e * e;
  ctx.drawImage(img, x - tam / 2, y - tam / 2, tam, tam);
  ctx.restore();
}

// Tamaño de la chapa de cubierta respecto al de la ficha, con topes: ni ilegible
// con el mapa alejado ni desproporcionada encima del barco con el mapa cerca.
// Escala de la ficha por categoría (ver unitIconSizeFor). Un bombardero es un
// avión enorme y un drone de reconocimiento es pequeño: que se note en el mapa
// sin tener que acercarse a mirar el sprite. Se toca solo el AIRE, donde las
// cuatro categorías comparten silueta y se confundían entre sí; en tierra y mar
// la silueta ya las separa sola.
// Dónde poner la cifra de un disco de alcance: por dentro del borde superior si
// el círculo es grande, por fuera si es pequeño —si no, taparía la propia ficha
// que está en el centro—.
function labelY(cy, r) {
  return r > 46 ? cy - r + 14 : cy - r - 13;
}

// Color del disco de radio de acción, por categoría (ver drawAirRange). En RGB
// suelto porque el disco y su borde usan la misma tinta con dos opacidades.
const AIR_RANGE_COLOR = {
  drone:       [120, 190, 255], // azul: el mismo idioma que su círculo de visión
  caza:        [110, 230, 170], // verde
  bombardero:  [255, 165,  90], // naranja
  helicoptero: [235, 215, 110], // amarillo
  awacs:       [150, 210, 225],
};

const CATEGORY_ICON_SCALE = {
  bombardero: 1.22,
  drone: 0.78,
  helicoptero: 1.1, // con rotor y cola el cuerpo ocupa poco: menos y no se lee
};

// Tamaño de ficha a partir del cual se rotulan las formaciones: con el continente
// entero en pantalla (27 px) los nombres se pisarían unos a otros.
const LABEL_MIN_ICON = 32;

function deckScale(size) {
  return Math.max(0.72, Math.min(1.1, size / 27));
}

// Radio clicable de una ficha: la mitad del sprite, con un mínimo cómodo para
// que las fichas sigan siendo fáciles de acertar con el mapa alejado del todo.
function hitRadius(size) {
  return Math.max(15, size * 0.5);
}

// Rectángulo redondeado (ruta) compatible con todos los navegadores
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Hash estable para fases de órbita por grupo
function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Provincias con combate (duplicado ligero de combat.battleSet para no importar el motor aquí)
function battleProvinces(state) {
  const byProv = new Map();
  for (const u of state.units) {
    let a = byProv.get(u.pos);
    if (!a) byProv.set(u.pos, (a = []));
    a.push(u);
  }
  const out = new Set();
  for (const [pid, units] of byProv) {
    const owners = [...new Set(units.map((u) => u.owner))];
    for (let i = 0; i < owners.length && !out.has(pid); i++)
      for (let j = i + 1; j < owners.length; j++)
        if (atWar(state, owners[i], owners[j])) {
          out.add(pid);
          break;
        }
  }
  return out;
}

// Punto-en-polígono (ray casting) sobre el polígono lon/lat original
export function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = true;
  }
  return inside;
}

export function hitProvince(lon, lat) {
  // Varios polígonos pueden contener el punto (solapes del pipeline de datos,
  // p. ej. el anillo de Texas invadía el norte de México): gana el candidato de
  // MENOR área de bbox — las provincias pequeñas son siempre las precisas.
  let best = null;
  let bestArea = Infinity;
  for (const p of S.provinceList) {
    const b = p.bbox;
    if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
    let hit = false;
    for (const ring of p.rings) {
      if (pointInPolygon(lon, lat, ring)) { hit = true; break; }
    }
    if (!hit) continue;
    const area = (b[2] - b[0]) * (b[3] - b[1]);
    if (area < bestArea) { bestArea = area; best = p.id; }
  }
  return best;
}

// Inversa de la proyección Mercator (y en "grados proyectados" negados → latitud)
export function inverseMercY(y) {
  const a = Math.exp((-y * Math.PI) / 180);
  return ((2 * Math.atan(a) - Math.PI / 2) * 180) / Math.PI;
}

// Punto proyectado donde cae un disparo. Contra una columna en marcha es su punto
// del tramo (`aim`, ver artillery.js); si no, el centro de la provincia.
function puntoBlanco(aim, prov) {
  const a = aim && S.provinces.get(aim.from);
  const b = aim && S.provinces.get(aim.to);
  if (!a || !b) return [prov.pcx, prov.pcy];
  return [a.pcx + (b.pcx - a.pcx) * aim.t, a.pcy + (b.pcy - a.pcy) * aim.t];
}

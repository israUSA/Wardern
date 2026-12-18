// Caché de sprites ilustrados — docs/ARTE.md. Los SVG se tiñen por país; los PNG
// y WebP se dibujan tal cual.
// Cada SVG se DESCARGA UNA SOLA VEZ (textCache); las variantes teñidas por país
// se generan localmente inyectando un <style> que sobreescribe las clases
// tintables (.base/.shade/.light/.hi) y se rasterizan vía Blob → Image.
// Si un Blob falla, la entrada se libera para reintentar en el siguiente frame.
import { SPRITES } from "../data/sprites.js";

const textCache = new Map(); // ruta → Promise<string> (texto SVG crudo)
const failedAt = new Map(); // ruta → timestamp del último fallo de descarga
const RETRY_MS = 5000; // un SVG ausente (404) se reintenta como mucho cada 5 s
const cache = new Map(); // "icono|color" → Image | undefined (en carga)

function hexRgb(hex) {
  const h = String(hex || "").replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  if (!/^[0-9a-f]{6}$/i.test(v)) return null;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

function tintStyle(color) {
  const rgb = hexRgb(color);
  if (!rgb) return "";
  const mix = (t, toWhite) => {
    const f = (c) => Math.round(toWhite ? c + (255 - c) * t : c * (1 - t));
    return `rgb(${f(rgb[0])},${f(rgb[1])},${f(rgb[2])})`;
  };
  return (
    `<style>.base{fill:${color}}.shade{fill:${mix(0.4, false)}}` +
    `.light{fill:${mix(0.28, true)}}.hi{fill:${mix(0.45, true)}}</style>`
  );
}

function svgText(path) {
  if (!textCache.has(path)) {
    if (Date.now() - (failedAt.get(path) || 0) < RETRY_MS) return Promise.resolve(null);
    const p = fetch(path)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .catch(() => {
        failedAt.set(path, Date.now());
        textCache.delete(path); // reintento diferido (RETRY_MS)
        return null;
      });
    textCache.set(path, p);
  }
  return textCache.get(path);
}

// Arte en mapa de bits (PNG, WebP). Se descarga y reduce UNA vez por archivo: no
// admite tinte, así que el mismo dibujo vale para todos los países.
const bitmaps = new Map(); // ruta → Promise<canvas | null>
const esBitmap = (path) => /\.(png|webp|jpe?g)$/i.test(path || "");

function bitmap(path) {
  if (!bitmaps.has(path)) {
    if (Date.now() - (failedAt.get(path) || 0) < RETRY_MS) return Promise.resolve(null);
    bitmaps.set(path, new Promise((res) => {
      const img = new Image();
      img.onload = () => res(rasterizar(img));
      img.onerror = () => { failedAt.set(path, Date.now()); bitmaps.delete(path); res(null); };
      img.src = path;
    }));
  }
  return bitmaps.get(path);
}

// Deja en la caché el dibujo de `path`, sea SVG o mapa de bits. false si no está.
async function cargar(path, key, color) {
  if (!path) return false;
  if (esBitmap(path)) {
    const c = await bitmap(path);
    if (c) cache.set(key, c);
    return !!c;
  }
  const txt = await svgText(path);
  if (txt) buildImage(txt, key, color);
  return !!txt;
}

export function spriteReady(icon, color, variant) {
  const key = (variant || icon) + "|" + (color || "");
  const img = cache.get(key);
  if (img?.tagName === "CANVAS") return img;
  if (!img && !cache.has(key)) loadSprite(icon, color, key, variant);
  return null;
}

// Sprite de EDIFICIO teñido por país (SPRITES.edificios). El arte existía desde
// v1.3 pero nada lo consumía: los edificios no se dibujaban en el mapa.
export function buildingReady(key, color) {
  const ck = "b:" + key + "|" + (color || "");
  const img = cache.get(ck);
  if (img?.tagName === "CANVAS") return img;
  if (!img && !cache.has(ck)) {
    const path = SPRITES.edificios?.[key];
    if (path) buildFromPath(path, ck, color);
  }
  return null;
}

// Proyectil en vuelo o efecto de impacto. Sin tinte por país: un misil es del
// color de su fabricante, no de quien lo dispara.
export function flatReady(tabla, key) {
  const ck = tabla + ":" + key;
  const img = cache.get(ck);
  if (img?.tagName === "CANVAS") return img;
  if (!img && !cache.has(ck)) {
    const path = SPRITES[tabla]?.[key];
    if (path) buildFromPath(path, ck, null);
  }
  return null;
}

async function loadSprite(icon, color, key, variant) {
  cache.set(key, undefined);
  // Prioridad: sprite POR VARIANTE (el vehículo real, p. ej. v-occ-1-caza = F-16A);
  // si el archivo aún no existe, fallback al sprite de la categoría.
  const propio = variant && (await cargar(SPRITES.variantes?.[variant], key, color));
  if (!propio && !(await cargar(SPRITES.unidades[icon], key, color))) cache.delete(key); // todo falló: se reintenta después
}

async function buildFromPath(path, key, color) {
  cache.set(key, undefined);
  if (!(await cargar(path, key, color))) cache.delete(key); // 404 o red: se reintenta pasado RETRY_MS
}

// Tiñe el SVG, le fija tamaño intrínseco y lo rasteriza en una Image cacheada.
function buildImage(txt, key, color) {
  const tint = tintStyle(color);
  let svg = txt.replace("</svg>", tint + "</svg>");
  // tamaño intrínseco explícito: drawImage lo necesita en todos los navegadores.
  // Se toma del propio viewBox (256x256 en el set v1.4) en vez de un valor fijo:
  // si se fuerza un tamaño menor al viewBox, el navegador rasteriza con menos
  // detalle del disponible y el sprite se ve borroso/pixelado al ampliarlo.
  const openTag = svg.match(/<svg[^>]*>/)?.[0] || "";
  if (!/\swidth=/.test(openTag)) {
    const vb = openTag.match(/viewBox=["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)/);
    const size = vb ? vb[1] : "128";
    const sizeH = vb ? vb[2] : "128";
    svg = svg.replace("<svg", `<svg width="${size}" height="${sizeH}"`);
  }
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  img.onerror = () => { URL.revokeObjectURL(url); cache.delete(key); }; // reintento en el siguiente frame
  img.onload = () => {
    URL.revokeObjectURL(url);
    cache.set(key, rasterizar(img));
  };
  img.src = url;
  cache.set(key, img);
}

// RENDIMIENTO. Una Image que viene de un SVG se vuelve a rasterizar en CADA
// drawImage: con 500 fichas en el mapa el dibujo pasaba de 0,8 ms sin unidades
// a 53 ms con ellas, y a 109 ms con zoom (más píxeles que rasterizar). Se pasa
// UNA vez a un lienzo de mapa de bits y se dibuja ese, que es una copia de
// píxeles. RASTER_PX es el lado largo: de sobra para la ficha más grande en
// pantalla, incluso con zoom y en pantallas de alta densidad.
const RASTER_PX = 160;
function rasterizar(img) {
  const w0 = img.naturalWidth || RASTER_PX;
  const h0 = img.naturalHeight || RASTER_PX;
  const k = RASTER_PX / Math.max(w0, h0);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w0 * k));
  c.height = Math.max(1, Math.round(h0 * k));
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, c.width, c.height);
  // Mismos nombres que una Image: hay quien lee la proporción del dibujo
  c.naturalWidth = c.width;
  c.naturalHeight = c.height;
  return c;
}

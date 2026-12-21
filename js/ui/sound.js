// Sonidos de la partida, generados por código (Web Audio): ni archivos que
// descargar ni licencias que mirar.
//
// El motor no sabe que existe el sonido. En cada refresco de la interfaz,
// `soundTick` compara la partida con cómo estaba en el refresco anterior y suena
// lo que haya cambiado. Solo lo que te toca: lo tuyo, o lo que tienes a la vista.
import { S, controller, visibleProvinces } from "../engine/state.js";
import { battleSet } from "../engine/combat.js";

const KEY = "wardern-silencio";
let mudo = leerMudo();
let ac = null;      // AudioContext: solo puede nacer tras un gesto del jugador
let salida = null;
let ruido = null;   // un segundo de ruido blanco, la base de todo lo que explota

function leerMudo() {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}

export const isMuted = () => mudo;

export function toggleMute() {
  mudo = !mudo;
  try { localStorage.setItem(KEY, mudo ? "1" : "0"); } catch { /* sin almacenamiento: dura la sesión */ }
  if (salida) salida.gain.setTargetAtTime(mudo ? 0 : VOLUMEN, ac.currentTime, 0.02);
  if (!mudo) play("lista");
  return mudo;
}

const VOLUMEN = 0.4;

// El navegador no deja sonar nada hasta que el jugador toca la página
export function unlockAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!ac) {
    ac = new Ctx();
    salida = ac.createGain();
    salida.gain.value = mudo ? 0 : VOLUMEN;
    // Compresor: diez impactos a la vez no pueden sonar diez veces más fuerte
    salida.connect(ac.createDynamicsCompressor()).connect(ac.destination);
    ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
}

// ---------- Piezas ----------

// Golpe de volumen: sube casi al instante y se apaga en `dur` segundos
function envolvente(t, vol, dur, ataque = 0.005) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + dur);
  g.connect(salida);
  return g;
}

// Ruido filtrado que barre de f0 a f1: explosiones, disparos, estelas
function soplo(t, { f0, f1, dur, vol, tipo = "lowpass", ataque }) {
  const src = ac.createBufferSource();
  src.buffer = ruido;
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = tipo;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  src.connect(f).connect(envolvente(t, vol, dur, ataque));
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + (ataque || 0) + 0.05);
}

function nota(t, { f0, f1 = f0, dur, vol, tipo = "sine", ataque }) {
  const o = ac.createOscillator();
  o.type = tipo;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  o.connect(envolvente(t, vol, dur, ataque));
  o.start(t);
  o.stop(t + dur + (ataque || 0) + 0.05);
}

// ---------- Catálogo ----------
// `cada`: segundos mínimos entre dos iguales, para que un frente entero
// disparando sea un frente y no una ametralladora de avisos.
const SONIDOS = {
  obus: { cada: 0.18, f(t) {
    nota(t, { f0: 130, f1: 38, dur: 0.28, vol: 0.8 });
    soplo(t, { f0: 2400, f1: 180, dur: 0.22, vol: 0.5 });
  } },
  misil: { cada: 0.25, f(t) {
    soplo(t, { f0: 500, f1: 3800, dur: 0.9, vol: 0.32, tipo: "bandpass", ataque: 0.08 });
    nota(t, { f0: 90, f1: 55, dur: 0.5, vol: 0.3, ataque: 0.04 });
  } },
  explosion: { cada: 0.15, f(t) {
    nota(t, { f0: 95, f1: 26, dur: 0.7, vol: 0.9 });
    soplo(t, { f0: 1500, f1: 70, dur: 1.0, vol: 0.7 });
  } },
  combate: { cada: 4, f(t) { // ráfaga corta y lejana
    for (let i = 0; i < 6; i++) soplo(t + i * 0.085 + Math.random() * 0.02, { f0: 3200, f1: 700, dur: 0.06, vol: 0.34, tipo: "bandpass" });
    soplo(t + 0.62, { f0: 900, f1: 80, dur: 0.5, vol: 0.4 });
  } },
  captura: { cada: 1, f(t) { // tres notas que suben
    [392, 523, 659].forEach((f0, i) => nota(t + i * 0.13, { f0, dur: i === 2 ? 0.55 : 0.2, vol: 0.24, tipo: "triangle", ataque: 0.015 }));
  } },
  perdida: { cada: 1, f(t) { // y tres que bajan
    [392, 330, 247].forEach((f0, i) => nota(t + i * 0.17, { f0, dur: i === 2 ? 0.65 : 0.25, vol: 0.24, tipo: "triangle", ataque: 0.015 }));
  } },
  guerra: { cada: 2, f(t) { // sirena
    for (let i = 0; i < 2; i++) {
      nota(t + i * 0.75, { f0: 330, f1: 620, dur: 0.7, vol: 0.13, tipo: "sawtooth", ataque: 0.08 });
    }
    nota(t, { f0: 62, dur: 1.6, vol: 0.35, ataque: 0.05 });
  } },
  paz: { cada: 2, f(t) {
    [523, 659, 784].forEach((f0, i) => nota(t + i * 0.05, { f0, dur: 1.2, vol: 0.14, ataque: 0.05 }));
  } },
  sonar: { cada: 1.5, f(t) { // el pitido y su eco
    nota(t, { f0: 1180, f1: 1120, dur: 0.7, vol: 0.16, ataque: 0.01 });
    nota(t + 0.42, { f0: 1150, f1: 1110, dur: 0.6, vol: 0.05, ataque: 0.02 });
  } },
  torpedo: { cada: 1, f(t) { // golpe sordo bajo el agua
    soplo(t, { f0: 260, f1: 520, dur: 0.8, vol: 0.25, ataque: 0.1 });
    nota(t + 0.9, { f0: 70, f1: 24, dur: 1, vol: 0.9 });
    soplo(t + 0.9, { f0: 600, f1: 60, dur: 1.1, vol: 0.6 });
  } },
  alarma: { cada: 3, f(t) { // misiles en camino
    for (let i = 0; i < 3; i++) nota(t + i * 0.24, { f0: 880, f1: 660, dur: 0.16, vol: 0.12, tipo: "square", ataque: 0.01 });
  } },
  orden: { cada: 0.08, f(t) { // clic seco de radio
    soplo(t, { f0: 2600, f1: 1500, dur: 0.035, vol: 0.22, tipo: "bandpass" });
    nota(t + 0.03, { f0: 740, dur: 0.05, vol: 0.1, tipo: "triangle" });
  } },
  obra: { cada: 1, f(t) { // dos martillazos
    for (const d of [0, 0.16]) {
      nota(t + d, { f0: 1250, f1: 900, dur: 0.09, vol: 0.14, tipo: "triangle" });
      soplo(t + d, { f0: 3000, f1: 1200, dur: 0.05, vol: 0.2, tipo: "bandpass" });
    }
  } },
  investigacion: { cada: 1, f(t) {
    [523, 784, 1047, 1319].forEach((f0, i) => nota(t + i * 0.09, { f0, dur: 0.3 + i * 0.12, vol: 0.13, ataque: 0.01 }));
  } },
  victoria: { cada: 3, f(t) { // fanfarria
    [[392, 0], [392, 0.16], [392, 0.32], [523, 0.48], [659, 0.78], [784, 1.08]].forEach(([f0, d], i) => {
      const dur = i === 5 ? 1.5 : i > 2 ? 0.32 : 0.13;
      nota(t + d, { f0, dur, vol: 0.22, tipo: "triangle", ataque: 0.015 });
      nota(t + d, { f0: f0 / 2, dur, vol: 0.09, tipo: "sawtooth", ataque: 0.02 });
    });
  } },
  derrota: { cada: 3, f(t) {
    [[294, 0], [277, 0.4], [262, 0.8], [196, 1.25]].forEach(([f0, d], i) => nota(t + d, { f0, dur: i === 3 ? 1.8 : 0.45, vol: 0.24, tipo: "triangle", ataque: 0.04 }));
    nota(t + 1.25, { f0: 49, dur: 2, vol: 0.35, ataque: 0.05 });
  } },
  lista: { cada: 0.6, f(t) {
    nota(t, { f0: 660, dur: 0.1, vol: 0.2, tipo: "triangle" });
    nota(t + 0.1, { f0: 880, dur: 0.22, vol: 0.2, tipo: "triangle" });
  } },
};

const ultimo = {}; // nombre → cuándo sonó

export function play(nombre) {
  if (mudo || !ac || ac.state !== "running") return false;
  const s = SONIDOS[nombre];
  const t = ac.currentTime;
  if (t - (ultimo[nombre] ?? -Infinity) < s.cada) return false;
  ultimo[nombre] = t;
  s.f(t);
  return true;
}

// ---------- Qué ha cambiado ----------

let previo = null;

function retrato(state) {
  const yo = state.player;
  const mias = new Set();    // provincias que controlo
  const obras = new Map();   // provincia mía → niveles construidos
  for (const p of S.land) {
    const ps = state.provinces[p.id];
    if (controller(ps) !== yo) continue;
    mias.add(p.id);
    let n = 0;
    for (const k in ps.buildings) n += ps.buildings[k];
    obras.set(p.id, n);
  }
  const tropas = new Set();  // mis unidades
  const presentes = new Set(); // dónde las tengo paradas
  for (const u of state.units) {
    if (u.dead || u.owner !== yo) continue;
    tropas.add(u.id);
    if (!u.edgeLeft && !u.embarked) presentes.add(u.pos);
  }
  const batallas = new Set();
  for (const pid of battleSet(state)) if (presentes.has(pid)) batallas.add(pid);
  return {
    state, mias, tropas, batallas, obras,
    nivel: state.countries[yo].researchedTier ?? 1,
    guerras: new Set(state.countries[yo].wars),
    misiles: new Set((state.missiles || []).map((m) => m.id)),
    fx: new Set((state.fx || []).map((f) => f.pid + "|" + f.t)),
  };
}

// Devuelve los nombres de lo que tocaría sonar (y lo hace sonar). Una partida
// recién empezada o cargada solo se mira: no suena todo lo que ya había.
export function soundTick(state) {
  if (!state) return [];
  const antes = previo;
  const ahora = (previo = retrato(state));
  if (antes?.state !== state) return [];

  const out = new Set();
  const nuevo = (a, b) => { for (const x of a) if (!b.has(x)) return true; return false; };
  const veo = visibleProvinces(state);

  for (const m of state.missiles || []) {
    if (antes.misiles.has(m.id)) continue;
    if (m.owner === state.player || veo.has(m.fromId) || veo.has(m.toId)) out.add(m.arty ? "obus" : "misil");
  }
  for (const f of state.fx || []) {
    if (!antes.fx.has(f.pid + "|" + f.t) && veo.has(f.pid)) out.add("explosion");
  }
  if (nuevo(ahora.batallas, antes.batallas)) out.add("combate");
  if (nuevo(ahora.mias, antes.mias)) out.add("captura");
  if (nuevo(antes.mias, ahora.mias)) out.add("perdida");
  if (nuevo(ahora.guerras, antes.guerras)) out.add("guerra");
  // Una guerra que acaba porque el enemigo ha caído no es una paz
  else for (const iso of antes.guerras) if (!ahora.guerras.has(iso) && !state.countries[iso]?.eliminated) out.add("paz");
  if (nuevo(ahora.tropas, antes.tropas)) out.add("lista");
  for (const [pid, n] of ahora.obras) if (antes.obras.has(pid) && n > antes.obras.get(pid)) out.add("obra");
  if (ahora.nivel > antes.nivel) out.add("investigacion");

  for (const n of out) play(n);
  return [...out];
}

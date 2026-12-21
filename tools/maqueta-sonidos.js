// Sonidos de la batalla naval, sin archivos. Nada de notas: todo sale de ruido filtrado,
// graves y un eco de mar abierto, para que suene a guerra y no a juego de móvil.
const KEY = "wardern-silencio", VOLUMEN = .8;
let mudo = false, mesa = null; try { mudo = localStorage.getItem(KEY) === "1"; } catch { /* sin almacenamiento */ }
export const isMuted = () => mudo;
export function toggleMute() { mudo = !mudo; try { localStorage.setItem(KEY, mudo ? "1" : "0"); } catch { /* dura la sesión */ } mesa?.salida.gain.setTargetAtTime(mudo ? 0 : VOLUMEN, mesa.ac.currentTime, .05); }

export function monta(ac) { // la mesa de mezclas: directo + eco, saturado como un altavoz al límite
  const sr = ac.sampleRate, hace = (s, f) => { const b = ac.createBuffer(1, sr * s, sr), d = b.getChannelData(0); f(d); return b; };
  const blanco = hace(3, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  const pardo = hace(6, (d) => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; } const n = sr >> 1; for (let i = 0; i < n; i++) { const q = i / n; d[i] = d[i] * q + d[d.length - n + i] * (1 - q); } }); // graves de verdad
  const eco = ac.createBuffer(2, sr * 3.2, sr); for (let c = 0; c < 2; c++) { const d = eco.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { const q = i / d.length; v += ((Math.random() * 2 - 1) - v) * (.5 - .44 * Math.sqrt(q)); d[i] = v * (1 - q) ** 3.2; } }
  const salida = ac.createGain(), prensa = ac.createDynamicsCompressor(), sala = ac.createConvolver(), curva = ac.createWaveShaper(), directo = ac.createGain();
  curva.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.8)); curva.oversample = "2x"; sala.buffer = eco;
  prensa.threshold.value = -16; prensa.ratio.value = 5; prensa.attack.value = .004; prensa.release.value = .3;
  directo.connect(curva).connect(prensa); sala.connect(prensa); prensa.connect(salida).connect(ac.destination); salida.gain.value = mudo ? 0 : VOLUMEN;
  return { ac, blanco, pardo, salida, directo, sala };
}
// Una capa de ruido: qué ruido, por qué filtro pasa y cómo crece y se apaga
function capa(m, d, t, { de = m.blanco, tipo = "lowpass", f0, f1 = f0, q = .7, vol, sube = .004, dura, ritmo = 1, tiembla }) {
  const s = m.ac.createBufferSource(), f = m.ac.createBiquadFilter(), g = m.ac.createGain(), fin = t + sube + dura; s.buffer = de; s.loop = true; s.playbackRate.value = ritmo * (.92 + Math.random() * .16);
  f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, fin);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + sube); g.gain.exponentialRampToValueAtTime(.0001, fin);
  s.connect(f).connect(g); let u = g;
  if (tiembla) { const o = m.ac.createOscillator(), p = m.ac.createGain(), w = m.ac.createGain(); o.type = "square"; o.frequency.value = tiembla; w.gain.value = .5; p.gain.value = .5; o.connect(w).connect(p.gain); g.connect(p); u = p; o.start(t); o.stop(fin); }
  u.connect(d); s.start(t, Math.random() * 2); s.stop(fin + .02);
}
function golpe(m, d, t, f0, f1, vol, dura) { // el empujón en el pecho
  const o = m.ac.createOscillator(), g = m.ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura * .6);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(g).connect(d); o.start(t); o.stop(t + dura + .02);
}
// cada: segundos mínimos entre dos iguales · eco: cuánto suena a lejos
export const SONIDOS = {
  misil: { cada: .5, eco: .35, f(m, d, t) { // encendido, rugido y se va
    capa(m, d, t, { f0: 5000, f1: 400, vol: .7, dura: .22 });
    capa(m, d, t, { de: m.pardo, f0: 900, f1: 160, vol: 1.1, sube: .07, dura: 2.6 });
    capa(m, d, t + .03, { tipo: "bandpass", f0: 1500, f1: 260, q: .6, vol: .42, sube: .12, dura: 2.2 });
  } },
  impacto: { cada: .16, eco: .6, f(m, d, t) {
    capa(m, d, t, { f0: 7000, f1: 900, vol: .9, dura: .09 }); golpe(m, d, t, 78, 27, 1, .9);
    capa(m, d, t, { tipo: "bandpass", f0: 1900, f1: 320, q: .5, vol: 1.3, sube: .006, dura: 1.5 }); capa(m, d, t, { f0: 3200, f1: 140, vol: .9, dura: 1.6 }); capa(m, d, t + .04, { de: m.pardo, f0: 420, f1: 60, vol: 1.1, sube: .03, dura: 3.2 });
    for (let i = 0; i < 7; i++) capa(m, d, t + .25 + Math.random() * 1.1, { tipo: "bandpass", f0: 900 + Math.random() * 2600, q: 3, vol: .05 + Math.random() * .1, dura: .05 + Math.random() * .08 }); // restos
  } },
  derribo: { cada: .14, eco: .8, f(m, d, t) { // revienta en el aire, lejos
    capa(m, d, t, { f0: 3600, f1: 380, vol: .75, dura: .45 }); capa(m, d, t, { de: m.pardo, f0: 500, f1: 90, vol: .7, dura: 1.1 });
  } },
  canon: { cada: .7, eco: .3, f(m, d, t) { // la ráfaga continua del cañón antimisil
    capa(m, d, t, { tipo: "bandpass", f0: 1300, f1: 1000, q: .5, vol: 1.1, sube: .02, dura: 1.1, tiembla: 72 }); capa(m, d, t, { de: m.pardo, f0: 380, f1: 260, vol: .6, sube: .02, dura: 1, tiembla: 72 });
  } },
  agua: { cada: .3, eco: .4, f(m, d, t) { golpe(m, d, t, 60, 30, .3, .4); capa(m, d, t + .03, { tipo: "bandpass", f0: 900, f1: 2400, q: .4, vol: .6, sube: .16, dura: 1.3 }); } },
  torpedo: { cada: .8, eco: .7, f(m, d, t) { // golpe sordo, y la columna de agua que cae
    golpe(m, d, t + .9, 52, 20, 1, 1.5); capa(m, d, t + .9, { de: m.pardo, f0: 240, f1: 45, vol: 1.8, sube: .03, dura: 3 });
    capa(m, d, t + 1.15, { tipo: "bandpass", f0: 700, f1: 2600, q: .4, vol: .3, sube: .5, dura: 1.9 });
  } },
  hundido: { cada: 1.5, eco: .7, f(m, d, t) { // dos explosiones y el casco que cede
    SONIDOS.impacto.f(m, d, t); SONIDOS.impacto.f(m, d, t + .55);
    for (const [q, f] of [[1.3, 190], [2.1, 140]]) capa(m, d, t + q, { de: m.pardo, tipo: "bandpass", f0: f, f1: f * .6, q: 16, vol: 2.6, sube: .5, dura: 1.6 });
  } },
  reactor: { cada: 2, eco: .3, f(m, d, t) { capa(m, d, t, { tipo: "bandpass", f0: 700, f1: 2300, q: .7, vol: .3, sube: 1.1, dura: 1.7 }); capa(m, d, t, { de: m.pardo, f0: 300, f1: 700, vol: .9, sube: 1.2, dura: 2.2 }); } },
  sonar: { cada: 8, eco: 5, seco: .7, f(m, d, t) { golpe(m, d, t, 1050, 1035, .22, .7); capa(m, d, t, { tipo: "bandpass", f0: 1040, q: 30, vol: 1.2, sube: .02, dura: .5 }); } }, // casi todo eco
  zafarrancho: { cada: 14, eco: .5, f(m, d, t) { // bocina ronca de cubierta
    for (const q of [0, .62]) for (const f of [207, 311, 415]) {
      const o = m.ac.createOscillator(), b = m.ac.createBiquadFilter(), g = m.ac.createGain(), u = t + q; o.type = "sawtooth"; o.frequency.setValueAtTime(f * .93, u); o.frequency.linearRampToValueAtTime(f, u + .08); b.type = "bandpass"; b.frequency.value = 750; b.Q.value = .8;
      g.gain.setValueAtTime(.0001, u); g.gain.exponentialRampToValueAtTime(.15, u + .03); g.gain.setValueAtTime(.15, u + .36); g.gain.exponentialRampToValueAtTime(.0001, u + .46); o.connect(b).connect(g).connect(d); o.start(u); o.stop(u + .5);
    }
  } },
};
export function unlockAudio() { // el navegador no deja sonar nada hasta el primer toque
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  mesa ||= monta(new A()); if (mesa.ac.state === "suspended") mesa.ac.resume();
}
const ultimo = {};
export function suena(m, nombre, lado = 0, t = m.ac.currentTime) {
  const s = SONIDOS[nombre], d = m.ac.createStereoPanner(), seco = m.ac.createGain(), e = m.ac.createGain(); d.pan.value = Math.max(-.8, Math.min(.8, lado)); seco.gain.value = s.seco ?? 1; e.gain.value = s.eco * .5;
  d.connect(seco).connect(m.directo); d.connect(e).connect(m.sala); s.f(m, d, t);
}
export function play(nombre, lado) {
  if (mudo || !mesa || mesa.ac.state !== "running") return false;
  const t = mesa.ac.currentTime; if (t - (ultimo[nombre] ?? -99) < SONIDOS[nombre].cada) return false;
  ultimo[nombre] = t; suena(mesa, nombre, lado); return true;
}
let mar = null;
export function oleaje(si) { // fondo muy bajo mientras dura la batalla
  if (!mesa) return;
  if (!mar) { const { ac } = mesa, s = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createOscillator(), w = ac.createGain(); mar = ac.createGain(); mar.gain.value = 0; s.buffer = mesa.pardo; s.loop = true; f.type = "lowpass"; f.frequency.value = 420; o.frequency.value = .13; w.gain.value = 170; o.connect(w).connect(f.frequency); s.connect(f).connect(mar).connect(mesa.salida); s.start(); o.start(); }
  if (mar.si !== si) { mar.si = si; mar.gain.setTargetAtTime(si ? .16 : 0, mesa.ac.currentTime, .8); }
}

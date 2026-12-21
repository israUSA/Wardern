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
function bocina(m, d, t, fs, dura, vol) { // la sirena de un buque: aire a presión por una trompa enorme
  const b = m.ac.createBiquadFilter(), g = m.ac.createGain(); b.type = "lowpass"; b.Q.value = 1.2; b.frequency.setValueAtTime(120, t); b.frequency.linearRampToValueAtTime(620, t + .3); b.frequency.setValueAtTime(620, t + dura - .3); b.frequency.linearRampToValueAtTime(150, t + dura);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .22); g.gain.setValueAtTime(vol, t + dura - .25); g.gain.exponentialRampToValueAtTime(.0001, t + dura); b.connect(g).connect(d);
  for (const f of fs) for (const e of [.996, 1, 1.005]) { const o = m.ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f * e * .9, t); o.frequency.exponentialRampToValueAtTime(f * e, t + .25); o.connect(b); o.start(t); o.stop(t + dura + .02); }
  capa(m, d, t, { tipo: "bandpass", f0: 420, q: .6, vol: vol * .7, sube: .2, dura: dura - .2 });
}
// Un misil que sale: sopla el encendido, ruge mientras quema y se apaga al alejarse. Sin golpe: no es un cañón
function cohete(m, d, t, { vol = 1, quema = 1.5, cola = 1.8, brillo = 1 } = {}) {
  const { ac } = m, fin = t + quema + cola, g = ac.createGain(), aire = ac.createBiquadFilter(), crepita = ac.createGain(), a = 1 + (Math.random() - .5) * .25;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * .35, t + .05); g.gain.linearRampToValueAtTime(vol, t + .28); g.gain.setTargetAtTime(vol * .55, t + .4, .5); g.gain.setTargetAtTime(.0001, t + quema, cola / 4.5);
  aire.type = "lowpass"; aire.frequency.setValueAtTime(900, t); aire.frequency.exponentialRampToValueAtTime(6500 * brillo, t + .2); aire.frequency.exponentialRampToValueAtTime(420, fin); // cuanto más lejos, menos agudos llegan
  crepita.gain.value = .62; const n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(); n.buffer = m.blanco; n.loop = true; n.playbackRate.value = .5; nf.type = "lowpass"; nf.frequency.value = 38; ng.gain.value = 7; n.connect(nf).connect(ng).connect(crepita.gain); n.start(t, Math.random() * 2); n.stop(fin);
  for (const [de, tipo, f, q, v] of [[m.blanco, "bandpass", 420, .5, .75], [m.blanco, "bandpass", 1500, .45, .42], [m.blanco, "highpass", 3600, .3, .14], [m.pardo, "lowpass", 210, .5, .8]]) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), w = ac.createGain(); s.buffer = de; s.loop = true; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f * a, t); if (tipo === "bandpass") b.frequency.exponentialRampToValueAtTime(f * a * .6, fin); // baja de tono al irse
    w.gain.value = v; s.connect(b).connect(w).connect(crepita); s.start(t, Math.random() * 2); s.stop(fin);
  }
  crepita.connect(aire).connect(g).connect(d);
}
// cada: segundos mínimos entre dos iguales · eco: cuánto suena a lejos
export const SONIDOS = {
  misil: { cada: .8, eco: .5, f(m, d, t) { for (let i = 0; i < 4; i++) cohete(m, d, t + i * (.26 + Math.random() * .1), { vol: .62 - i * .09 }); } }, // la andanada, uno detrás de otro
  sam: { cada: .3, eco: .5, f(m, d, t) { cohete(m, d, t, { vol: .34, quema: .45, cola: .9, brillo: 1.3 }); } }, // el antiaéreo, más corto y agudo
  lejos: { cada: .8, eco: 2.2, seco: .3, f(m, d, t) { for (let i = 0; i < 3; i++) cohete(m, d, t + i * (.34 + Math.random() * .14), { vol: .6, quema: 1.7, cola: 2.4, brillo: .2 }); } }, // los suyos, al otro lado del agua
  impacto: { cada: .16, eco: .6, f(m, d, t) {
    capa(m, d, t, { f0: 7000, f1: 900, vol: .9, dura: .09 }); golpe(m, d, t, 78, 27, 1, .9);
    capa(m, d, t, { tipo: "bandpass", f0: 1900, f1: 320, q: .5, vol: 1.3, sube: .006, dura: 1.5 }); capa(m, d, t, { f0: 3200, f1: 140, vol: .9, dura: 1.6 }); capa(m, d, t + .04, { de: m.pardo, f0: 420, f1: 60, vol: 1.1, sube: .03, dura: 3.2 });
    for (let i = 0; i < 7; i++) capa(m, d, t + .25 + Math.random() * 1.1, { tipo: "bandpass", f0: 900 + Math.random() * 2600, q: 3, vol: .05 + Math.random() * .1, dura: .05 + Math.random() * .08 }); // restos
  } },
  derribo: { cada: .14, eco: .8, f(m, d, t) { // revienta en el aire, lejos
    capa(m, d, t, { f0: 3600, f1: 380, vol: .75, dura: .45 }); capa(m, d, t, { de: m.pardo, f0: 500, f1: 90, vol: .7, dura: 1.1 });
  } },
  canon: { cada: 2.5, eco: .5, f(m, d, t) { // el cañón de última defensa: una ráfaga breve, por debajo de los misiles
    capa(m, d, t, { tipo: "bandpass", f0: 1000, f1: 800, q: .5, vol: .4, sube: .02, dura: .7, tiembla: 72 }); capa(m, d, t, { de: m.pardo, f0: 340, f1: 240, vol: .3, sube: .02, dura: .7, tiembla: 72 });
  } },
  agua: { cada: .3, eco: .4, f(m, d, t) { golpe(m, d, t, 60, 30, .3, .4); capa(m, d, t + .03, { tipo: "bandpass", f0: 900, f1: 2400, q: .4, vol: .6, sube: .16, dura: 1.3 }); } },
  torpedo: { cada: .8, eco: .7, f(m, d, t) { // golpe sordo, y la columna de agua que cae
    capa(m, d, t, { tipo: "bandpass", f0: 620, f1: 1500, q: 2.5, vol: .5, sube: .5, dura: .42, tiembla: 31 }); // la hélice que se acerca
    golpe(m, d, t + .9, 52, 20, 1, 1.5); capa(m, d, t + .9, { de: m.pardo, f0: 240, f1: 45, vol: 1.8, sube: .03, dura: 3 });
    capa(m, d, t + 1.15, { tipo: "bandpass", f0: 700, f1: 2600, q: .4, vol: .3, sube: .5, dura: 1.9 });
  } },
  hundido: { cada: 1.5, eco: .7, f(m, d, t) { // dos explosiones y el casco que cede
    SONIDOS.impacto.f(m, d, t); SONIDOS.impacto.f(m, d, t + .55);
    for (const [q, f] of [[1.3, 190], [2.1, 140]]) capa(m, d, t + q, { de: m.pardo, tipo: "bandpass", f0: f, f1: f * .6, q: 16, vol: 2.6, sube: .5, dura: 1.6 });
  } },
  reactor: { cada: 2, eco: .3, f(m, d, t) { capa(m, d, t, { tipo: "bandpass", f0: 700, f1: 2300, q: .7, vol: .3, sube: 1.1, dura: 1.7 }); capa(m, d, t, { de: m.pardo, f0: 300, f1: 700, vol: .9, sube: 1.2, dura: 2.2 }); } },
  sonar: { cada: 6, eco: 5, seco: .8, f(m, d, t) { // sale el pulso, y al rato vuelve del casco enemigo
    for (const [q, v] of [[0, .4], [1.25, .13]]) { golpe(m, d, t + q, 1240, 1225, v, 1.1); golpe(m, d, t + q, 2482, 2450, v * .16, .5); }
  } },
  sirena: { cada: 6, eco: 1.4, f(m, d, t) { bocina(m, d, t, [73, 110, 146.5], 2.6, .2); } },
  casco: { cada: .7, eco: .9, f(m, d, t) { // te han dado: el golpe se siente por dentro y el acero cruje
    SONIDOS.impacto.f(m, d, t); golpe(m, d, t, 46, 24, .9, 1.4);
    for (const [f, q, v] of [[87, 9, 2.2], [143, 11, 1.5], [236, 12, .8]]) capa(m, d, t + .03, { de: m.pardo, tipo: "bandpass", f0: f, f1: f * .93, q, vol: v, sube: .01, dura: 1.1 });
    capa(m, d, t + .5, { de: m.pardo, tipo: "bandpass", f0: 210, f1: 120, q: 18, vol: 3, sube: .4, dura: 1.3 });
  } },
  radio: { cada: .12, eco: .1, f(m, d, t) { capa(m, d, t, { tipo: "bandpass", f0: 1900, q: 1.2, vol: .5, sube: .002, dura: .05 }); capa(m, d, t + .09, { tipo: "bandpass", f0: 1500, q: 1.4, vol: .3, sube: .002, dura: .035 }); } }, // el chasquido al soltar el micro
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
// Fondo de la batalla: olas que rompen contra el casco, y las máquinas del barco muy abajo
let mar = null;
export function fondo(m) {
  const { ac } = m, g = ac.createGain(), baja = ac.createGain(); baja.gain.value = .38; g.connect(baja).connect(m.salida);
  const onda = (hz, a, donde) => { const o = ac.createOscillator(), w = ac.createGain(); o.frequency.value = hz; w.gain.value = a; o.connect(w).connect(donde); o.start(); };
  const lecho = (de, tipo, f, vol, lado) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), p = ac.createStereoPanner(); s.buffer = de; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = .5; v.gain.value = vol; p.pan.value = lado; s.connect(b).connect(v).connect(p).connect(g); s.start(0, Math.random() * 2); return { v, b }; };
  for (const [lado, a, c] of [[-.6, .11, .043], [.6, .083, .031]]) { const o = lecho(m.blanco, "bandpass", 620, .055, lado); onda(a, .034, o.v.gain); onda(c, .018, o.v.gain); onda(a, 260, o.b.frequency); } // cada costado con su ritmo de olas
  lecho(m.pardo, "lowpass", 260, .5, 0); const mq = lecho(m.pardo, "bandpass", 72, .9, 0); onda(2.3, .32, mq.v.gain); // la hélice, a golpes lentos
  return g;
}
export function oleaje(si) {
  if (!mesa) return; if (!mar) { mar = fondo(mesa); mar.gain.value = 0; }
  if (mar.si !== si) { mar.si = si; mar.gain.setTargetAtTime(si ? 1 : 0, mesa.ac.currentTime, .8); }
}

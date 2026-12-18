// Modelo de salvas (idea de Hughes) para contrastar diseño, NO el motor del juego.
// Cada ronda: quien ve primero dispara primero. La defensa para como mucho
// `canales` misiles por barco y salva, y gasta munición. Lo que pasa, pega.
const R = Math.random;
const flota = (o) => ({
  n: o.n, vida: Array(o.n).fill(3), sam: Math.round(o.celdas * o.escudo), canales: 8,
  anti: o.n * 8, cazas: o.cazas, radar: o.radar, junta: o.junta, concentra: o.concentra, capa: o.capa, cv: 6,
});
const vivos = (f) => f.vida.filter((v) => v > 0).length;
function salva(a, b) {
  const listos = vivos(a); if (!listos && a.cv <= 0) return;
  // ataque: cazas no reservados (2 Harpoon cada uno llegan a distancia) + antibuque de los barcos
  const at = a.cv > 0 ? Math.round(a.cazas * (1 - a.capa)) : 0;
  const cub = b.cv > 0 ? Math.round(b.cazas * b.capa) : 0;
  const pasan = Math.max(0, at - Math.round(cub * .5 * (b.radar ? 1 : .5)));
  const der = Math.round((at - pasan) * .5); a.cazas = Math.max(0, a.cazas - der);
  const propios = Math.min(a.anti, listos * 4); a.anti -= propios;
  let m = pasan * 2 + propios;
  // reparto: concentrar en una salva junta, o soltarlos en tres tandas sueltas
  const tandas = a.concentra ? [m] : [m / 3, m / 3, m / 3].map(Math.round);
  for (const t of tandas) {
    const cubren = b.junta ? vivos(b) : Math.max(1, Math.ceil(vivos(b) / 3));
    const tiros = Math.min(cubren * b.canales, b.sam, t * 2); b.sam -= tiros;
    let parados = 0; for (let i = 0; i < tiros; i++) if (R() < .6) parados++;
    for (let i = 0; i < t - Math.min(t, parados); i++) {
      if (R() > .5) continue; // señuelos y cañones
      const esc = b.vida.map((v, j) => [v, j]).filter((x) => x[0] > 0);
      if (esc.length && (b.junta ? R() < .75 : R() < .4)) b.vida[esc[Math.floor(R() * esc.length)][1]]--; else b.cv--;
    }
  }
}
function batalla(A, B) {
  const a = flota(A), b = flota(B);
  for (let r = 0; r < 8; r++) {
    const pa = a.radar ? 3 : 1, pb = b.radar ? 3 : 1, primero = R() < pa / (pa + pb);
    const [x, y] = primero ? [a, b] : [b, a];
    salva(x, y); if (y.cv <= 0) return x === a ? 1 : 0;
    salva(y, x); if (x.cv <= 0) return y === a ? 1 : 0;
  }
  const f = (z) => z.cv / 6 + vivos(z) / z.n; return f(a) > f(b) ? 1 : f(a) < f(b) ? 0 : .5;
}
const N = 20000, pct = (A, B) => { let w = 0; for (let i = 0; i < N; i++) w += batalla(A, B); return Math.round(w / N * 100) + " %"; };
const base = { n: 6, celdas: 540, escudo: .6, cazas: 20, radar: 0, junta: 0, concentra: 0, capa: 0 };
const lista = { radar: 1, junta: 1, concentra: 1, capa: .3 };
console.log("iguales, sin plan los dos      ", pct(base, base));
console.log("+50 % celdas, sin plan los dos ", pct({ ...base, celdas: 810 }, base));
console.log("+50 % barcos y celdas, sin plan", pct({ ...base, n: 9, celdas: 810 }, base));
for (const k of Object.keys(lista)) console.log("solo " + k.padEnd(25), pct({ ...base, [k]: lista[k] }, base));
const p = { ...base, ...lista };
console.log("con plan, igual tamaño         ", pct(p, base));
console.log("con plan contra +50 % celdas   ", pct(p, { ...base, celdas: 810 }));
console.log("con plan contra +50 % barcos   ", pct(p, { ...base, n: 9, celdas: 810 }));
console.log("con plan contra doble de barcos", pct(p, { ...base, n: 12, celdas: 1080 }));
console.log("doble de barcos y aviones      ", pct(p, { ...base, n: 12, celdas: 1080, cazas: 40 }));
console.log("los dos con plan               ", pct(p, p));
console.log("plan los dos, rival +50 % barcos", pct(p, { ...p, n: 9, celdas: 810 }));

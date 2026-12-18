// Pone unidades en el mapa real para ver los dibujos a su tamaño de juego. En la pestaña del juego:
//   (await import("/.claude/skills/redibujar-unidades/mapa.js")).prueba(["occ-1-artilleria", ...])
// Son partidas de usar y tirar: no guarda nada.
const espera = ms => new Promise(r => setTimeout(r, ms));
export async function prueba(tipos, zoom = 9) {
  document.querySelector("[data-sc=monroe]").click();
  document.getElementById("cc-play").click();
  await espera(800);
  document.querySelector("#modal-buttons .btn")?.click();
  document.querySelector('[data-speed="0"]').click();
  const { spawnUnit, S } = await import("/js/engine/state.js");
  const st = window.__wardern;
  const L = S.provinceList.filter(p => !p.isSea && p.cx > -118 && p.cx < -85 && p.cy > 30 && p.cy < 48);
  const cerca = (x, y) => L.reduce((a, b) => Math.hypot(a.cx - x, a.cy - y) < Math.hypot(b.cx - x, b.cy - y) ? a : b).id;
  tipos.forEach((t, i) => spawnUnit(st, "USA", t, cerca(-113 + (i % 4) * 7, 45 - Math.floor(i / 4) * 5)));
  st.time += 0.001;
  window.__wardernUI.renderer.centerOn(cerca(-102, 41), zoom);
  return tipos.length + " unidades puestas";
}

// Disparos que se resuelven en el acto —el antiaéreo que responde, la escolta que para un
// misil, el caza que corta el paso—. No vuelan como los de state.missiles: aquí solo se
// apunta quién tiró, con qué y a quién, para que el mapa lo enseñe. Caducan como las explosiones.
import * as C from "../data/constants.js";

const MAX = 40;
// `p`: proyectil, o null si fue a cañonazos. `a`: la unidad a la que va, o null si es un misil
// que venía hacia `de`. `da`: si acertó.
export function apuntaTiro(state, p, de, a, da) {
  const l = (state.tiros ||= []);
  state.tiroSeq = (state.tiroSeq || 0) + 1;
  l.push({ id: state.tiroSeq, t: state.time || 0, p: p || undefined, de: de.id, dp: de.pos, a: a?.id, ap: a?.pos ?? de.pos, da: da || undefined });
  if (l.length > MAX) l.splice(0, l.length - MAX);
}
export function caducanTiros(state) {
  if (state.tiros?.length) state.tiros = state.tiros.filter((x) => (state.time || 0) - x.t < C.FX_MINUTES);
}

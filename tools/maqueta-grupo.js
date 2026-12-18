// MAQUETA para aprobar el diseño del grupo de portaviones. No la carga el juego.
// El editor de armas (editor()) es UNO solo: lo usan la base aérea y el portaviones.
const S = "../assets/sprites/";

// ---- Datos ----
// Blancos: se enseña "contra qué sirve" con dibujos en vez de jerga
const BL = {
  aire: ["Aviones", "v-ori-2-caza"], radar: ["Antiaéreos", "v-ori-3-antiaereo"],
  tierra: ["Edificios y tropas", "b-industria"], barco: ["Barcos", "v-ori-2-destructor"],
  sub: ["Submarinos", "v-ori-2-submarino"],
};
const LEJ = ["", "muy corto", "corto", "medio", "largo"];
const T_CRUCERO = "Es un misil de crucero: un avioncito sin piloto que vuela bajo cientos de kilómetros y se estrella contra su blanco.";
const T_ESCUDO = "El escudo del grupo: sale hacia arriba y destruye lo que venga volando hacia tus barcos.";
const T_SUB = "Un cohete que lleva un torpedo: lo suelta cerca del submarino y el torpedo lo persigue bajo el agua.";
const T_MAR = "Vuela pegado al agua para que lo vean tarde y golpea el costado del barco.";
const T_SOLO = "Se guía solo con su propio radar: disparas y te vas.";
// id: [nombre, dibujo, $, minutos de montaje, para qué, explicación, blancos, alcance 1-4]
const W = {
  a120: ["AIM-120", "m-aim120", 4500, 24, "Derribar aviones lejanos", T_SOLO, ["aire"], 3],
  a9: ["AIM-9X", "m-aim9x", 2600, 14, "Derribar aviones cercanos", "Persigue el calor del motor enemigo. Muy certero, pero hay que acercarse.", ["aire"], 2],
  harm: ["AGM-88 HARM", "m-agm88", 5000, 26, "Destruir antiaéreos", "Sigue la señal del radar enemigo. Se lanza primero, para abrir camino a los demás.", ["radar"], 3],
  harp: ["AGM-84 Harpoon", "m-harpoon", 8000, 30, "Hundir barcos", T_MAR, ["barco"], 4],
  gbu: ["GBU-31 JDAM", "m-gbu", 800, 12, "Bombardear tierra", "Bomba barata y precisa guiada por GPS. Hay que volar casi encima del blanco.", ["tierra", "radar"], 1],
  aargm: ["AARGM-ER", "m-agm88", 7000, 28, "Destruir antiaéreos", "El sucesor del HARM: llega más lejos y cabe dentro del F-35C.", ["radar"], 4],
  jsm: ["JSM", "m-misil", 9000, 30, "Hundir barcos", "Viaja dentro del F-35C, así el avión sigue furtivo.", ["barco", "tierra"], 3],
  lrasm: ["LRASM", "m-jassm", 12000, 40, "Hundir barcos grandes", "Muy potente. No cabe dentro: el F-35C pierde la furtividad.", ["barco"], 4],
  r27: ["R-27", "m-r27", 3200, 20, "Derribar aviones lejanos", "El avión debe seguir apuntando al enemigo hasta que impacta.", ["aire"], 3],
  r73: ["R-73", "m-r73", 2400, 14, "Derribar aviones cercanos", "Persigue el calor del motor y gira muy cerrado.", ["aire"], 2],
  r77: ["R-77", "m-r77", 4300, 24, "Derribar aviones lejanos", T_SOLO, ["aire"], 3],
  k31p: ["Kh-31P", "m-kh31p", 4800, 26, "Destruir antiaéreos", "Sigue la señal del radar enemigo. Muy rápido: deja poco tiempo para reaccionar.", ["radar"], 3],
  k31a: ["Kh-31A", "m-kh31p", 8000, 30, "Hundir barcos", "Más rápido que el sonido: al barco le queda muy poco tiempo para defenderse.", ["barco"], 3],
  k58: ["Kh-58UShKE", "m-kh31p", 6000, 28, "Destruir antiaéreos", "Sigue la señal del radar enemigo. Pliega las alas para caber dentro del Su-57.", ["radar"], 4],
  k35: ["Kh-35", "m-harpoon", 8000, 30, "Hundir barcos", T_MAR, ["barco"], 4],
  kab: ["KAB-500", "m-kab", 700, 12, "Bombardear tierra", "Bomba guiada por satélite, barata y precisa.", ["tierra", "radar"], 1],
  sm: ["SM", "m-aire", 300, 0, "Derribar aviones y misiles", T_ESCUDO, ["aire"], 3],
  tom: ["Tomahawk", "m-tomahawk", 600, 0, "Atacar tierra desde muy lejos", T_CRUCERO, ["tierra"], 4],
  hb: ["Harpoon", "m-harpoon", 450, 0, "Hundir barcos", T_MAR, ["barco"], 4],
  nsm: ["NSM", "m-misil", 500, 0, "Hundir barcos", "Difícil de ver en el radar y vuela pegado al agua hasta el barco.", ["barco"], 3],
  kinz: ["Kinzhal", "m-aire", 200, 0, "Derribar aviones y misiles", "Escudo de corto alcance: protege al propio barco y a los que tenga pegados.", ["aire"], 2],
  redut: ["Redut", "m-aire", 300, 0, "Derribar aviones y misiles", T_ESCUDO, ["aire"], 3],
  kalb: ["Kalibr antibuque", "m-tomahawk", 600, 0, "Hundir barcos", "Vuela bajo y acelera al final, cuando al barco ya casi no le queda tiempo para defenderse.", ["barco"], 4],
  kals: ["Kalibr antisubmarino", "m-misil", 450, 0, "Cazar submarinos", T_SUB, ["sub"], 2],
  hb35: ["Kh-35", "m-harpoon", 450, 0, "Hundir barcos", T_MAR, ["barco"], 4],
  asroc: ["ASROC", "m-misil", 250, 0, "Cazar submarinos", T_SUB, ["sub"], 1],
  s300: ["S-300F", "m-aire", 300, 0, "Derribar aviones y misiles", T_ESCUDO, ["aire"], 4],
  kal: ["Kalibr", "m-tomahawk", 600, 0, "Atacar tierra desde muy lejos", T_CRUCERO, ["tierra"], 4],
  rast: ["Rastrub", "m-misil", 250, 0, "Cazar submarinos", T_SUB, ["sub"], 1],
};
const AIRE = "Derribar aviones", SEAD = "Destruir antiaéreos (SEAD)", MAR = "Hundir barcos", TIERRA = "Atacar tierra";
const V = ["", 0]; // hueco vacío
// Huecos por parejas: [nombre, % desde el eje, % desde el morro, opciones [arma, cantidad], ¿por fuera?]
const P = {
  f18: {
    n: "F/A-18E Super Hornet", img: "v-occ-2-caza",
    h: [["Puntas de las alas", 35, 57, [["a9", 2], V]], ["Ala, por fuera", 27, 59, [["a9", 2], ["a120", 2], V]],
      ["Ala, en medio", 19, 57, [["a120", 4], ["harm", 2], ["harp", 2], ["gbu", 2], V]],
      ["Ala, por dentro", 11.5, 55, [["harm", 2], ["harp", 2], ["gbu", 2], ["a120", 4], V]],
      ["Costados", 4.5, 45, [["a120", 2], ["a120", 1], V]]],
    m: { [AIRE]: [0, 0, 0, 4, 1], [SEAD]: [0, 2, 1, 0, 0], [MAR]: [0, 2, 2, 1, 0], [TIERRA]: [0, 2, 3, 2, 0] },
  },
  f35: {
    n: "F-35C Lightning II", img: "v-occ-3-caza-f35", furt: 1,
    h: [["Dentro, en la puerta", 4.5, 42, [["a120", 2], V]], ["Dentro, el grande", 10.5, 52, [["a120", 2], ["aargm", 2], ["jsm", 2], ["gbu", 2], V]],
      ["Por fuera, en las alas", 22, 58, [V, ["lrasm", 2], ["gbu", 4]], 1]],
    m: { [AIRE]: [0, 0, 0], [SEAD]: [0, 1, 0], [MAR]: [0, 2, 0], [TIERRA]: [0, 3, 0] },
  },
  su33: {
    n: "Su-33", img: "v-ori-2-caza",
    h: [["Puntas de las alas", 34, 64, [["r73", 2], V]], ["Ala, por fuera", 26.5, 61, [["r73", 2], ["r27", 2], V]],
      ["Ala, por dentro", 19, 59, [["r27", 2], ["k31p", 2], ["k31a", 2], ["kab", 2], V]],
      ["Bajo los motores", 11, 62, [["r27", 4], ["k31p", 2], ["k31a", 2], ["kab", 2], V]], ["Vientre", 4.5, 44, [["r27", 2], V]]],
    m: { [AIRE]: [0, 0, 0, 0, 0], [SEAD]: [0, 0, 1, 1, 0], [MAR]: [0, 0, 2, 2, 0], [TIERRA]: [0, 0, 3, 3, 0] },
  },
  su57: {
    n: "Su-57", img: "v-ori-3-caza", furt: 1,
    h: [["Dentro, a los lados", 15, 52, [["r73", 2], V]], ["Dentro, delante", 4.5, 38, [["r77", 2], V]],
      ["Dentro, detrás", 4.5, 62, [["r77", 2], ["k58", 2], ["k35", 2], ["kab", 2], V]]],
    m: { [AIRE]: [0, 0, 0], [SEAD]: [0, 0, 1], [MAR]: [0, 0, 2], [TIERRA]: [0, 0, 3] },
  },
};
const T_RADAR = "Ve mucho más lejos que cualquier barco. Es quien te dice qué barco te está disparando.";
const T_HELI = "Baja un sonar al agua para oír submarinos y los ataca con torpedos.";
const T_SUBM = "Ataca barcos sin que lo vean y caza a otros submarinos. Sus torpedos van fijos: no hay nada que elegir.";
const T_SUM = "Lleva misiles de repuesto para cambiar las armas lejos de puerto. No se defiende: protégelo, porque sin él no recargas en el mar.";
const T_POR = "Con dos o más portaviones el grupo pasa a ser una flota. Cada uno suma sitio para más aeronaves.";
const TOPE = 16; // barcos por grupo: el mismo tope de formación que ya tiene el juego
const D = {
  occ: {
    cap: 60, mas: 50, buque: "USS Gerald R. Ford", img: "v-occ-3-portaviones",
    base: "Virginia", caza: ["f18", "f35"], no: "El F-16, el F-22 y el MQ-9 no salen aquí: no pueden usar un portaviones.",
    ap: [["E-2D Hawkeye", null, "Avión radar", T_RADAR], ["MH-60R", null, "Helicóptero cazasubmarinos", T_HELI],
      ["RQ-190", "v-occ-3-drone-rq190", "Dron espía furtivo", "Explora por delante del grupo sin arriesgar pilotos. No lleva armas."]],
    // [nombre, dibujo, clase, misiles que carga, cuántos tienes comprados, explicación]
    nv: [["USS Arleigh Burke", "v-occ-2-destructor", "Destructor", 90, 5, "", [["hb", 8]]], ["USS Zumwalt", "v-occ-3-destructor", "Destructor furtivo", 80, 3, "", []],
      ["USS Constellation", "v-occ-3-fragata", "Fragata", 32, 4, "", [["nsm", 16]]], ["USS Virginia", "v-occ-2-submarino", "Submarino", 0, 3, T_SUBM],
      ["Buque de suministros", null, "Apoyo", 0, 2, T_SUM], ["USS Nimitz", "v-occ-2-portaviones", "Portaviones", 0, 2, T_POR]], vl: ["sm", "tom", "hb", "asroc"], lib: [0, 1, 3], malo: "v-ori-2-destructor",
  },
  ori: {
    cap: 50, mas: 30, buque: "Shtorm", img: "v-ori-3-portaviones",
    base: "La Habana", caza: ["su33", "su57"], no: "El MiG-23 y el Mi-28 no salen aquí: no pueden usar un portaviones.",
    ap: [["Ka-31", null, "Helicóptero radar", T_RADAR], ["Ka-27", null, "Helicóptero cazasubmarinos", T_HELI],
      ["Orion", "v-ori-3-drone", "Dron armado", "Explora por delante del grupo y puede atacar blancos ligeros."]],
    nv: [["Udaloy", "v-ori-2-destructor", "Destructor", 16, 5, "", [["kinz", 64], ["hb35", 8]]], ["Lider", "v-ori-3-destructor", "Destructor", 64, 3, "", [["s300", 128]]],
      ["Almirante Gorshkov", "v-ori-2-fragata", "Fragata", 16, 4, "", [["redut", 32]]], ["Akula", "v-ori-2-submarino", "Submarino", 0, 3, T_SUBM],
      ["Buque de suministros", null, "Apoyo", 0, 2, T_SUM], ["Kuznetsov", "v-ori-2-portaviones", "Portaviones", 0, 2, T_POR]], vl: ["s300", "kal", "kalb", "kals"], lib: [1, 2, 3], malo: "v-occ-2-destructor",
  },
};
const COL = ["#d9a441", "#b4b9c2", "#6fa8dc", "#6fc080", "#c58be0"], VC = ["#6fa8dc", "#d9a441", "#e8705f", "#6fc080"];
const PRES = {
  occ: { "Un poco de todo": [.6, .25, 0, .15], "Escudo del grupo": [.9, 0, 0, .1], "Golpear tierra": [.2, .75, 0, .05], "Cazasubmarinos": [.45, .05, 0, .5] },
  ori: { "Un poco de todo": [0, .4, .35, .25], "Hundir barcos": [0, .1, .9, 0], "Golpear tierra": [0, .85, .15, 0], "Cazasubmarinos": [0, .1, .2, .7] },
};
const SIT = [["En puerto", 6], ["Parado junto al de suministros", 18], ["Navegando con el de suministros", 36]];

// ---- Estado ----
let k = "occ", vista = "mar", tab = 0, sel = 0, esq = 0, hue = 3, abre = null, nom = "", mias = {};
let d, E, ap, B, bsel = 0, bn = 0, sitio = 1, radar = true;
const el = (i) => document.getElementById(i);
const rep = (p, c) => { const f = PRES[k][p], r = f.map((q) => Math.round(q * c)); r[f.indexOf(Math.max(...f))] += c - r.reduce((a, b) => a + b); return r; };

// E: escuadrones de caza. c = armas elegidas, c0 = armas montadas. Son los MISMOS
// objetos en la base y a bordo: lo que montas en tierra embarca tal cual.
function inicio() {
  d = D[k];
  const mk = (t, m, ab) => ({ t, ab, c: [...P[t].m[m]], c0: [...P[t].m[m]] }), [a, b] = d.caza;
  E = [mk(a, AIRE, 1), mk(a, MAR, 1), mk(a, TIERRA, 0), mk(a, AIRE, 0), mk(b, SEAD, 1), mk(b, AIRE, 0)];
  ap = [[5, 5], [5, 10], [0, 10]];
  sel = esq = bsel = bn = 0; hue = 2;
  // B: barcos comprados. on = en el grupo, v = misiles elegidos, v0 = misiles cargados
  B = d.nv.flatMap((n, i) => Array.from({ length: n[4] }, (_, j) => { const x = n[3] ? rep("Un poco de todo", n[3]) : []; return { i, on: j < [2, 1, 0, 1, 1, 0][i], v: [...x], v0: [...x] }; }));
}
const foto = (f, c = "foto") => f ? `<img class="${c}" src="${S + f}.svg" alt="">` : `<span class="foto falta">dibujo<br>pendiente</span>`;
const mis = (w) => `<img class="mi ${W[w][1] === "m-tomahawk" ? "r" : ""}" src="${S + W[w][1]}.svg" alt="">`;
const $$ = (x) => x.toLocaleString("es") + " $";
const dur = (m) => m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : "");
const ab = (t) => E.filter((e) => e.t === t && e.ab), tie = (t) => E.filter((e) => e.t === t && !e.ab);
const nn = (i) => i < 2 ? ab(d.caza[i]).length * 10 : ap[i - 2][0];
const enG = (i) => B.filter((b) => b.i === i && b.on), fuera = (i) => B.filter((b) => b.i === i && !b.on);
const ncv = () => enG(5).length, flota = () => 1 + B.filter((b) => b.on).length, nave = () => enG(bsel)[bn];
const tot = () => [0, 1, 2, 3, 4].reduce((a, i) => a + nn(i), 0), cap = () => d.cap + ncv() * d.mas;
const suma = (e) => { const r = {}; P[e.t].h.forEach((h, i) => { const [w, q] = h[3][e.c0[i]]; if (w) r[w] = (r[w] || 0) + q; }); return r; };
const todas = (t) => ({ ...P[t].m, ...(mias[t] || {}) });
const mision = (e, c = e.c) => Object.entries(todas(e.t)).find((x) => x[1].join() === c.join())?.[0] || "A tu gusto";
const lista = () => vista === "base" ? tie(d.caza[sel] || d.caza[0]) : ab(d.caza[sel]);

// ---- Ayuda "?", compartida por aviones y barcos ----
const q = (id) => `<button class="q ${abre === id ? "on" : ""}" data-a="q" data-k="${id}" aria-expanded="${abre === id}" aria-label="Qué hace ${W[id.split("-")[1]][0]}">?</button>`;
function info(id) {
  if (abre !== id) return "";
  const w = W[id.split("-")[1]];
  return `<div class="info"><p>${w[5]}</p><div class="bl"><span class="dim">Sirve contra:</span>${w[6].map((b) => `<span>${foto(BL[b][1], "")}${BL[b][0]}</span>`).join("")}</div>
    <div class="lej"><span class="dim">Alcance ${LEJ[w[7]]}</span><span class="niv m">${[1, 2, 3, 4].map((i) => `<i class="${i <= w[7] ? "s" : ""}"></i>`).join("")}</span></div></div>`;
}

// ---- EDITOR DE ARMAS: el mismo en la base y en el portaviones ----
function editor(e) {
  const p = P[e.t], m = mision(e), hi = p.h[hue] ? hue : 0, h = p.h[hi];
  let min = 0, din = 0;
  p.h.forEach((z, i) => { if (e.c[i] === e.c0[i]) return; const [w, n] = z[3][e.c[i]]; if (w) { min += W[w][3] * n; din += W[w][2] * n; } else min += 10; });
  const cam = e.c.join() !== e.c0.join(), fuera = p.h.some((z, i) => z[4] && z[3][e.c[i]][0]);
  const puntos = p.h.flatMap((z, i) => [-1, 1].map((s) => {
    const [w] = z[3][e.c[i]];
    return `<button class="col ${i === hi ? "on" : ""}" tabindex="-1" style="left:${50 + s * z[1]}%;top:${z[2]}%" data-a="hue" data-i="${i}" aria-label="${z[0]}">${w ? mis(w) : "<i></i>"}</button>`;
  })).join("");
  return `<h4>¿Para qué lo quieres?</h4>
    <div class="seg">${Object.keys(todas(e.t)).map((x) => `<button data-a="mis" data-k="${x}" class="${x === m ? "on" : ""}">${x}</button>`).join("")}${m === "A tu gusto" ? `<button data-a="guarda">Guardar esta carga</button>` : ""}</div>
    <div class="ed"><div><div class="av">${foto(p.img, "")}${puntos}</div>${p.furt ? `<small class="${fuera ? "mal" : "bien"}">${fuera ? "Armas por fuera: los radares lo ven" : "Armas por dentro: sigue furtivo"}</small>` : ""}</div>
    <div><h4>Dónde va cada arma</h4>${p.h.map((z, i) => { const [w, n] = z[3][e.c[i]]; return `<button class="hue ${i === hi ? "on" : ""}" data-a="hue" data-i="${i}" data-k="l"><span>${z[0]}</span><span>${w ? `<b>${n}</b> ${W[w][0]}` : "Vacío"}</span></button>`; }).join("")}</div></div>
    <div class="ops"><h4>${h[0]}: elige el arma</h4>${h[3].map(([w, n], j) => {
      const id = `a-${w}-${j}`;
      return `<div class="op ${e.c[hi] === j ? "on" : ""}"><button class="pon" data-a="arma" data-i="${j}" aria-pressed="${e.c[hi] === j}">${w ? `${mis(w)}<span><b>${W[w][4]}</b><small>${n} ${W[w][0]}</small></span>` : `<span><b>Nada</b><small>Deja el hueco vacío</small></span>`}</button>${w ? q(id) : ""}</div>${w ? info(id) : ""}`;
    }).join("")}</div>
    <div class="pie"><span>${cam ? `Tarda <b>${dur(min)}</b> y cuesta <b>${$$(din)}</b>. Mientras tanto no despega.` : `<span class="dim">Armas montadas. Elige otra para cambiarlas.</span>`}</span>${cam ? `<button data-a="desh">Deshacer</button><button class="ppal" data-a="monta">Cambiar armas</button>` : ""}</div>`;
}
const tabsE = (L) => `<div class="seg">${L.map((e, i) => `<button data-a="esq" data-i="${i}" class="${esq === i ? "on" : ""}">Escuadrón ${i + 1}<small>${mision(e, e.c0)}</small></button>`).join("")}</div>`;

// ---- Pestañas del portaviones ----
function ala() {
  const t = tot(), c = cap();
  const filas = [0, 1, 2, 3, 4].map((i) => {
    const x = i < 2 ? [P[d.caza[i]].n, P[d.caza[i]].img, "Caza"] : d.ap[i - 2], paso = i < 2 ? 10 : 5;
    const hay = i < 2 ? tie(d.caza[i]).length * 10 : ap[i - 2][1] - ap[i - 2][0], cabe = hay && t + paso <= c;
    return `<div class="fila ${sel === i ? "sel" : ""}">${foto(x[1])}<button class="n" data-a="sel" data-i="${i}"><b>${x[0]}</b><small>${x[2]}. ${hay ? `Quedan ${hay} en tierra` : "Ya están todos aquí"}</small></button>
      <div class="paso"><button data-a="menos" data-i="${i}" aria-label="Quitar ${x[0]}" ${nn(i) ? "" : "disabled"}>−</button><output class="num">${nn(i)}</output><button data-a="mas" data-i="${i}" aria-label="Añadir ${x[0]}" ${cabe ? "" : "disabled"}>+</button><button class="mx" data-a="max" data-i="${i}" ${cabe ? "" : "disabled"}>Máximo</button></div></div>`;
  }).join("");
  let der;
  if (sel < 2) {
    const L = lista(); if (esq >= L.length) esq = 0;
    der = `<h3>${P[d.caza[sel]].n}</h3>` + (L.length ? tabsE(L) + editor(L[esq]) : `<p class="dim">No llevas ninguno. Pulsa + para embarcar un escuadrón de 10. Llega con las armas que ya tenía en su base.</p>`);
  } else {
    const x = d.ap[sel - 2];
    der = `<h3>${x[0]}</h3><p class="dim">${x[2]}</p><p style="margin-top:10px;max-width:52ch">${x[3]}</p>${nn(sel) ? "" : `<p class="mal" style="margin-top:8px">No llevas ninguno a bordo.</p>`}`;
  }
  return `<div class="cols"><section><div class="cap"><span>Aeronaves a bordo</span><b class="num">${t} de ${c}</b></div><div class="barra">${COL.map((x, i) => `<span style="width:${nn(i) / c * 100}%;background:${x}"></span>`).join("")}</div>${filas}<small style="margin-top:8px">${d.no}</small></section><section>${der}</section></div>`;
}
const nomB = (i) => d.nv[i][0].replace("USS ", "");
const celdas = () => nave().v.flatMap((z, i) => Array(z).fill(VC[i])).map((c) => `<i style="background:${c}"></i>`).join("");
function aviso() {
  const b = nave(), C = d.nv[b.i][3], x = b.v, bloq = sitio && !enG(4).length;
  const dif = x.reduce((a, z, i) => a + Math.max(0, z - b.v0[i]), 0), din = x.reduce((a, z, i) => a + Math.max(0, z - b.v0[i]) * W[d.vl[i]][2], 0);
  const flaco = k === "ori" ? "" : !x[0] ? "Sin misiles antiaéreos no puede proteger al grupo." : x[0] < C * .25 ? "Lleva pocos misiles antiaéreos: que otro barco lo cubra." : "";
  const av = flaco ? `<p class="mal" style="width:100%">${flaco}</p>` : "";
  const igual = enG(b.i).some((o) => o.v.join() !== x.join()) ? `<button data-a="copia">Elegir lo mismo en todos los ${nomB(b.i)}</button>` : "";
  if (!dif) return av + `<span class="dim">Misiles cargados. Mueve una barra para cambiarlos.</span>${igual}`;
  if (bloq) return av + `<span class="mal">En el mar necesitas un buque de suministros en el grupo.</span>`;
  return av + `<span>Cambiar ${dif} misiles tarda <b>${Math.max(1, Math.ceil(SIT[sitio][1] * dif / C))} h</b> y cuesta <b>${$$(din)}</b>. Mientras tanto no puedes dispararlos.</span>${igual}<button class="ppal" data-a="ok">Cambiar misiles</button>`;
}
const tipoV = (x, C) => Object.keys(PRES[k]).find((p) => rep(p, C).join() === x.join()) || "A tu gusto";
function esc() {
  const lleno = flota() >= TOPE, N = d.nv[bsel], C = N[3], L = enG(bsel);
  if (bn >= L.length) bn = Math.max(0, L.length - 1);
  const filas = d.nv.map((n, i) => {
    const hay = fuera(i).length, on = enG(i).length;
    return `<div class="fila ${bsel === i ? "sel" : ""}">${foto(n[1])}<button class="n" data-a="ver" data-i="${i}"><b>${n[0]}</b><small>${n[2]}. ${hay ? `Tienes ${hay} más cerca` : "Ya están todos aquí"}</small></button>
      <div class="paso"><button data-a="bmenos" data-i="${i}" aria-label="Quitar ${n[0]}" ${on ? "" : "disabled"}>−</button><output class="num">${on}</output><button data-a="bmas" data-i="${i}" aria-label="Añadir ${n[0]}" ${hay && !lleno ? "" : "disabled"}>+</button></div></div>`;
  }).join("");
  let der;
  if (!C) der = `<h3>${N[0]}</h3><p class="dim">${N[2]}</p><p style="margin-top:10px;max-width:52ch">${N[5]}</p>`;
  else if (!L.length) der = `<h3>${N[0]}</h3><p class="dim">No llevas ninguno. Pulsa + para añadirlo y elegir sus misiles.</p>`;
  else {
    const x = nave().v;
    der = `<h3>Misiles del ${nomB(bsel)}${L.length > 1 ? " " + (bn + 1) : ""}</h3>
    ${L.length > 1 ? `<div class="seg">${L.map((b, j) => `<button data-a="cual" data-i="${j}" class="${bn === j ? "on" : ""}">${nomB(bsel)} ${j + 1}<small>${tipoV(b.v0, C)}</small></button>`).join("")}</div>` : ""}
    <p class="dim">${C} celdas para repartir. Cada cuadro es un misil.</p><div class="vls" id="cel">${celdas()}</div>
    <div class="seg">${Object.keys(PRES[k]).map((p) => `<button data-a="pre" data-k="${p}" class="${rep(p, C).join() === x.join() ? "on" : ""}">${p}</button>`).join("")}</div>
    ${d.lib.map((i) => [d.vl[i], i]).map(([w, i]) => `<div class="rg" style="border-left-color:${VC[i]}">${mis(w)}<span><b>${W[w][4]}</b><small>${W[w][0]}</small></span><input type="range" min="0" max="${C}" value="${x[i]}" data-a="vl" data-i="${i}" aria-label="${W[w][4]}" style="accent-color:${VC[i]}"><b class="c num" id="c${i}">${x[i]}</b>${q("v-" + w)}</div>${info("v-" + w)}`).join("")}
    ${N[6].length ? `<h4 style="margin-top:14px">En su propio lanzador</h4><small>No quitan sitio a las celdas.</small>${N[6].map(([w, n]) => `<div class="rg" style="border-left-color:#6b6e74">${mis(w)}<span><b>${W[w][4]}</b><small>${W[w][0]}</small></span><small>Fijos</small><b class="c num">${n}</b>${q("p-" + w)}</div>${info("p-" + w)}`).join("")}` : `<small style="margin-top:8px">No lleva misiles antibuque propios: depende de aviones y submarinos.</small>`}
    <h4 style="margin-top:14px">¿Dónde está el barco?</h4><small>Prueba las tres. En el juego se detecta solo.</small><div class="seg">${SIT.map((s, i) => `<button data-a="sitio" data-i="${i}" class="${sitio === i ? "on" : ""}">${s[0]}</button>`).join("")}</div><div class="pie" id="avi">${aviso()}</div>`;
  }
  return `<div class="cols"><section><div class="cap"><span>Barcos del grupo</span><b class="num">${flota()} de ${TOPE}</b></div><small style="margin-bottom:6px">${lleno ? "Grupo completo: quita uno para añadir otro." : `Contando el ${d.buque}. Salen los que ya compraste y están cerca.`}</small>${filas}</section><section>${der}</section></div>`;
}
function sen() {
  const r = d.ap[0][0], hk = ap[0][0] > 0 && radar, he = ap[1][0] > 0;
  const fila = (t, s, b = "") => `<div class="fila"><div class="n"><b>${t}</b><small>${s}</small></div>${b}</div>`;
  return `<div class="cols"><section><svg viewBox="0 0 460 340" width="100%" role="img" aria-label="Alcance de los sensores del grupo"><rect width="460" height="340" rx="6" fill="#234b6e"/>
    ${hk ? `<circle cx="180" cy="170" r="160" fill="#6fa8dc22" stroke="#6fa8dc"/><text x="180" y="34" text-anchor="middle">${r}</text>` : ""}
    ${radar ? `<circle cx="180" cy="170" r="92" fill="#d9a44122" stroke="#d9a441"/><text x="180" y="102" text-anchor="middle">Radar de los barcos</text>` : ""}
    ${he ? `<circle cx="120" cy="225" r="38" fill="#6fc08033" stroke="#6fc080" stroke-dasharray="4 3"/><text x="120" y="229" text-anchor="middle">Sonar</text>` : ""}
    ${hk ? `<line x1="212" y1="158" x2="292" y2="112" stroke="#e8705f" stroke-width="2" stroke-dasharray="6 4"/><image href="${S + d.malo}.svg" x="282" y="72" width="52" height="52"/><text x="346" y="92">Te dispara</text><text x="346" y="108">este destructor</text>` : `<path d="M180 170L440 70 440 12z" fill="#e8705f55"/><text x="320" y="146">Te atacan desde</text><text x="320" y="162">este lado</text>`}
    <image href="${S + d.img}.svg" x="142" y="132" width="76" height="76"/></svg></section>
    <section><h3>Lo que ve el grupo</h3><p class="dim" style="margin:2px 0 6px">El radar ve aviones y barcos. El sonar oye lo que hay bajo el agua.</p>${fila(`Radares ${radar ? "encendidos" : "apagados"}`, radar ? "Ves lejos, pero el enemigo te localiza." : "Vas escondido, pero casi a ciegas.", `<button data-a="radar">${radar ? "Apagar" : "Encender"}</button>`)}
    ${fila("¿Quién te dispara?", hk ? `El ${r} está en el aire: sabes qué barco es y dónde está.` : ap[0][0] ? "Con los radares apagados solo sabes de qué lado viene." : `Sin ${r} a bordo solo sabes de qué lado viene.`)}
    ${fila("Submarinos", he ? `Los ${d.ap[1][0]} escuchan bajo el agua cerca del grupo.` : "Sin helicópteros no los oirás venir.")}
    <small style="margin-top:10px">Los círculos solo salen al seleccionar el grupo. En el mapa normal verás una ficha con su nombre.</small></section></div>`;
}

// Fuerza del grupo, de 0 a 5, con lo que está MONTADO (no con lo que estás probando)
function listo() {
  const n = [0, 0, 0, 0];
  E.filter((e) => e.ab).forEach((e) => {
    const r = Object.entries(suma(e)), s = (b) => r.filter(([w]) => W[w][6].includes(b)).reduce((a, x) => a + x[1], 0);
    n[0] += s("aire") / 6; n[1] += s("barco") / 3; n[2] += s("tierra") / 3 + s("radar") / 6;
  });
  B.filter((b) => b.on && b.v0.length).forEach(({ i, v0 }) => {
    d.nv[i][6].forEach(([w, c]) => { if (W[w][6][0] === "aire") n[0] += c / (w === "kinz" ? 120 : 60); else n[1] += c / 16; });
    n[0] += v0[0] / 60; n[2] += v0[1] / 35; n[1] += v0[2] / 16; n[3] += v0[3] / 20; });
  n[1] += enG(3).length * .7; n[3] += enG(3).length * .7;
  n[3] += ap[1][0] / 5 * 1.5;
  return `<div class="listo">${["Contra aviones", "Contra barcos", "Contra tierra", "Contra submarinos"].map((t, i) => {
    const z = Math.min(5, Math.round(n[i]));
    return `<div><span class="dim">${t}</span><span class="niv ${z < 2 ? "b" : z < 4 ? "m" : ""}" role="img" aria-label="${z} de 5">${[1, 2, 3, 4, 5].map((j) => `<i class="${j <= z ? "s" : ""}"></i>`).join("")}</span></div>`;
  }).join("")}</div>`;
}

function pinta() {
  el("demo").innerHTML = `<span>Maqueta, cifras provisionales</span><button data-a="vista" data-k="mar" class="${vista === "mar" ? "on" : ""}">En el portaviones</button><button data-a="vista" data-k="base" class="${vista === "base" ? "on" : ""}">En una base en tierra</button><button data-a="doc">Ver doctrina ${k === "occ" ? "oriental" : "occidental"}</button>`;
  const p = el("p"); p.className = vista === "base" ? "base" : "";
  if (vista === "base") {
    if (sel > 1) sel = 0;
    const t = d.caza[sel], L = tie(t); if (esq >= L.length) esq = 0;
    p.innerHTML = `<header>${foto(P[t].img, "")}<div class="id"><h3>${P[t].n}</h3><p class="dim">Base aérea de ${d.base}, ${L.length * 10} aviones</p></div></header><nav>${d.caza.map((c, i) => `<button data-a="sel" data-i="${i}" class="${sel === i ? "on" : ""}">${P[c].n}</button>`).join("")}</nav><main>${L.length ? tabsE(L) + editor(L[esq]) : `<p class="dim">No quedan en esta base: están todos en el portaviones.</p>`}</main>`;
    return;
  }
  p.innerHTML = `<header>${foto(d.img, "")}<div class="id"><label class="nom"><input id="nombre" aria-label="Nombre del grupo" maxlength="32"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg></label><p class="dim">${d.buque}${ncv() ? ` y ${ncv()} ${d.nv[5][0]}` : ""}, ${flota() - 1 - ncv()} ${flota() - ncv() === 2 ? "escolta" : "escoltas"}, ${tot()} aeronaves</p></div>${listo()}</header>
    <nav>${["Aviones", "Barcos y misiles", "Radar y sonar"].map((t, i) => `<button data-a="tab" data-i="${i}" class="${tab === i ? "on" : ""}">${t}</button>`).join("")}</nav><main>${[ala, esc, sen][tab]()}</main>`;
  const e = el("nombre"); e.value = nom; e.placeholder = ncv() ? "1.ª Flota" : "Grupo de Ataque 1"; e.oninput = () => nom = e.value;
}

// Lo que sube un misil sale de los demás en proporción: el barco va siempre lleno
function reparte(x, i, val, C) {
  const o = x.reduce((s, z, j) => j === i ? s : s + z, 0), r = C - val;
  const y = x.map((z, j) => j === i ? val : o ? Math.floor(z * r / o) : 0);
  const j = d.lib.filter((n) => n !== i).sort((a, b) => x[b] - x[a])[0];
  y[j] += C - y.reduce((a, b) => a + b);
  return y;
}
// Al abrir un avión se empieza por el hueco con más armas posibles
const mejor = () => { if (sel > 1) return; const n = P[d.caza[sel]].h.map((h) => h[3].length); hue = n.indexOf(Math.max(...n)); };
const ve = (i) => { if (sel === i) return; sel = i; esq = 0; mejor(); };
const ACC = {
  doc() { k = k === "occ" ? "ori" : "occ"; inicio(); },
  vista(i, K) { vista = K; esq = 0; if (sel > 1) sel = 0; mejor(); }, tab(i) { tab = i; }, sel(i) { ve(i); }, esq(i) { esq = i; }, hue(i) { hue = i; },
  q(i, K) { abre = abre === K ? null : K; },
  mas(i) { if (i < 2) tie(d.caza[i])[0].ab = 1; else ap[i - 2][0] += 5; ve(i); },
  menos(i) { if (i < 2) ab(d.caza[i]).pop().ab = 0; else ap[i - 2][0] -= 5; ve(i); },
  max(i) { if (i < 2) while (tie(d.caza[i]).length && tot() + 10 <= cap()) tie(d.caza[i])[0].ab = 1; else while (ap[i - 2][0] < ap[i - 2][1] && tot() + 5 <= cap()) ap[i - 2][0] += 5; ve(i); },
  mis(i, K, e) { e.c = [...todas(e.t)[K]]; }, arma(i, K, e) { e.c[P[e.t].h[hue] ? hue : 0] = i; },
  desh(i, K, e) { e.c = [...e.c0]; }, monta(i, K, e) { e.c0 = [...e.c]; },
  guarda(i, K, e) { const m = mias[e.t] ??= {}; m["Mi carga " + (Object.keys(m).length + 1)] = [...e.c]; },
  ver(i) { bsel = i; bn = 0; }, cual(i) { bn = i; }, pre(i, K) { nave().v = rep(K, d.nv[bsel][3]); }, sitio(i) { sitio = i; }, radar() { radar = !radar; }, vl() {},
  ok() { nave().v0 = [...nave().v]; }, copia() { enG(bsel).forEach((b) => b.v = [...nave().v]); },
  bmas(i) { fuera(i)[0].on = true; bsel = i; bn = enG(i).length - 1; },
  bmenos(i) {
    // Quita el que estás mirando; si es de otra clase, el último
    (bsel === i && enG(i)[bn] || enG(i).pop()).on = false; bsel = i;
    // Si ya no caben las aeronaves, vuelve a tierra lo más numeroso: los pocos Hawkeye y helicópteros se quedan
    while (tot() > cap()) { const n = [0, 1, 2, 3, 4].map(nn), j = n.indexOf(Math.max(...n)); if (j < 2) ab(d.caza[j]).pop().ab = 0; else ap[j - 2][0] -= 5; }
  },
};
function acc(t) {
  const { a, i, k: K } = t.dataset;
  if (a !== "q") abre = null;
  ACC[a](+i, K, sel < 2 ? lista()[esq] : null);
  pinta();
  document.querySelector(`[data-a="${a}"]${i != null ? `[data-i="${i}"]` : ""}${K ? `[data-k="${K}"]` : ""}`)?.focus({ preventScroll: true });
}
document.addEventListener("click", (e) => { const t = e.target.closest("button[data-a]"); if (t) acc(t); });
document.addEventListener("input", (e) => {
  const t = e.target; if (t.dataset.a !== "vl") return;
  nave().v = reparte(nave().v, +t.dataset.i, +t.value, d.nv[bsel][3]);
  el("cel").innerHTML = celdas(); el("avi").innerHTML = aviso();
  nave().v.forEach((z, j) => { if (!el("c" + j)) return; el("c" + j).textContent = z; const s = document.querySelector(`[data-a=vl][data-i="${j}"]`); if (s !== t) s.value = z; });
});
document.addEventListener("change", (e) => { if (e.target.dataset.a === "vl") acc(e.target); });
inicio(); pinta();

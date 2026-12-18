---
name: redibujar-unidades
description: Redibuja los sprites SVG de unidades de Wardern (aviones, helicópteros, drones, tanques, cazatanques, artillería, antiaéreos, blindados, barcos) para que se parezcan a los de verdad, con fotos reales y generadores a escala. Úsala siempre que se pida rehacer, mejorar, recolorear o crear el dibujo de una unidad, aunque sea de pasada ("el Abrams no se parece", "cámbiale el color al Apache", "haz los tanques", "ponle la estrella roja").
---

# Redibujar unidades

Lo que gusta es que se reconozca el vehículo de verdad. Los dibujos hechos de memoria se
rechazaron ("no se parecen en nada", "los colores no son los correctos"); los hechos con fotos,
midiendo, encantaron. Por eso las fotos van primero, siempre.

Todo lo repetitivo ya está en esta carpeta (`$K` = `.claude/skills/redibujar-unidades`). No hace
falta leer las librerías enteras: abajo está lo que ofrecen, y un generador parecido sirve de
ejemplo. Servidor: `preview_start` "wardern" (puerto 8099).

## Pasos

1. **Qué hay.** Nombre real de cada unidad en `js/data/units-data.js` y comentario de cabecera
   de su SVG (la identidad suele estar ya escrita). Si uno ya está muy trabajado, déjalo y dilo.
2. **Fotos**, en una pestaña propia, sin inyectar código:
   `http://127.0.0.1:8099/$K/fotos.html?buscar=uno|otro|otro` (una sola vez para todos; leer con
   `get_page_text`) → `?c=Categoría|Otra` → `&ver=4,5,46`. Encadena varias con `browser_batch`,
   con `wait` de 4–6 s antes de cada captura. Busca una vista que muestre la planta o el costado
   entero, otra en 3/4 y, si existe, un plano de líneas. Con 2 o 3 buenas por vehículo basta.
3. **Anota** por vehículo: medidas en metros, número de ruedas, el **rasgo que lo delata** (lo
   que se vería a 40 px) y el color real. Los dos parecidos de una misma serie tienen que
   distinguirse a simple vista: busca la diferencia en las fotos.
4. **Generador** `generadores/<grupo>.py` (sin imports; la librería se carga sola). Después
   `python -I $K/dibuja.py <grupo>`: escribe los SVG, valida y prepara `assets/_cmp.html`.
   Para un cambio de color o un retoque, edita el generador que ya existe y vuelve a lanzarlo.
5. **Mira** `http://127.0.0.1:8099/assets/_cmp.html` (grande, y pequeño sobre cinco colores de
   mapa). Corrige lo que falle; con una o dos vueltas suele bastar.
6. **En el juego**: abre `/` en tu pestaña y ejecuta
   `(await import("/.claude/skills/redibujar-unidades/mapa.js")).prueba(["occ-1-artilleria"])`.
   En una pestaña de fondo el mapa solo pinta al capturar: dos capturas pequeñas, espera y la
   buena. Revisa errores de consola.
7. **Cierra**: `dibuja.py --limpia`, cierra tu pestaña, línea en `docs/ROADMAP.md`, las dos
   pruebas en paralelo (`tools/test-variants.mjs`, `tools/test-naval.mjs`) y commit con los
   archivos por su nombre (nunca `git add -A`: hay arte del usuario). No se sube hasta que lo pida.
   En la respuesta, enlaza las categorías de Commons usadas.

## Color

Manda el de la vida real, también si es oscuro: aclarar el Apache "para que se lea" no gustó. La
legibilidad se gana con el borde, la luz y piezas más claras (palas, misiles). Los rusos llevan
estrella roja con borde blanco (aviones: una en cada ala; tierra: en el costado). Cabinas doradas,
no. Si el color se ajustó a ojo, dilo así en la cabecera. Bases ya aceptadas:
arena `#bfae86`; verde ruso `#75805a`, oscuro `#62705a`; Apache `#3d403c`; F-35 `#5d6265`.

## Cámaras

| | Cenital (vuela) | Tierra |
|---|---|---|
| Librería | `lib2d.py` | `lib3d.py` |
| Orientación | morro al norte; el juego lo gira | 3/4 fijo, proa arriba a la derecha; no gira |
| Escala | la que llene el lienzo (12–16 px/m) | 20,9 px/m; menos solo si no cabe (anótalo en `docs/ARTE.md`) |
| Ejemplos | `f35.py`, `f18.py`, `helicopteros.py`, `drones.py` | `motorizados.py` (con `soldado` y `bulto`), `tanques.py`, barcos: `destructores.py`; `artilleria.py`, `cazatanques.py`, `antiaereos.py` |

Lienzo 256×256, prefijo de ids único por archivo, y nota de cabecera con nombre, escala e identidad.

### `lib3d.py`
`t=T(px_por_metro, None, None, prefijo, tinta)`: se centra solo y avisa si no cabe. Metros: **x** popa→proa, **y** babor→estribor
(hacia quien mira), **z** arriba. Se ven estribor (+y), popa (−x) y techo. **Se pinta en el orden en
que se llama**: de lejos a cerca (babor, popa-proa según tape, techo; lo de estribor al final).

- `caja(x0,x1,y0,y1,z0,z1,c,dx0=,dx1=,dy=)` (`dx/dy`: cuánto se estrecha arriba) · `perfil([(x,z)…],y0,y1,c)`
  casco o torre por su silueta lateral, **convexa** · `prisma(A,B,c)` dos caras con los mismos vértices
- `cil(a,b,r,c,eje,tapa=,r2=)` · `disco(p,r,c,eje=)` · `vara(a,b,grosor_px,c)` cañones finos, antenas, gatos
- `rueda(x,y,r,ancho,llanta)` · `oruga(x0,x1,y,ancho,r,alto,[x de ruedas],radio,c,"popa"|"proa" motriz)`
- `lin([p,p…],[…],c=,o=,w=)` juntas · `plana(pts,c,opacidad)` manchas y huecos · `estrella(x,y,z,r)`
- `canon(t,x,z,ángulo,largo,radio,c,evac=(ini,fin),freno="doble"|"ranuras"|None)`: cañón grueso; va tras el casco
  y antes de la torre · `numero(t,"311",p,x,z,alto)` con `p(x,z)` = punto sobre la chapa
- `p=domo(t,x,y,[(z,radio)…],c,ex=1)`: torre fundida redonda; `p(x,z)` da el punto del costado, para números
- `t.mueve=(dx,dy,dz)` desplaza lo que venga después (una torre entera)
- `t.giros=[("y",radianes,(pivote))]` inclina lo que venga después (cañones, rampas); `[]` lo quita
- `guarda("v-occ-2-x.svg", t.svg(nota, [(x,y)… sombra en el suelo]))`

### Barcos (también `lib3d.py`; ejemplo `destructores.py`)
`t=mar(px_por_metro,prefijo)` pone la cámara naval (elevación 45°) y exagera manga y alto: se escribe en metros
reales. `p=casco(t,D,c,cubierta)` hace casco, cubiertas, escalones y espuma con cuadernas
`(x cubierta, x flotación, media manga cubierta, ídem flotación, altura)`, de popa a proa; `p(x,z)` sirve a
`numero` y `estrella`. Todo lo demás, de **proa a popa**. En `destructores.py` hay piezas para copiar:
`mastil`, `chimenea`, `radar`, `bola`, `celdas`, `mk45`, `redonda`, `heli`, `ojos`, `puerta`, `lancha`.

### `lib2d.py`
`d=D(px_por_metro, margen_arriba, prefijo)`; puntos `(x desde el eje, y desde el morro)` en metros, solo la
mitad derecha. `sim` contorno espejado · `curve` suavizado · `two`/`l2` par de piezas o líneas · `par`
alas con luz y sombra · `inset` franja de borde · `tobera`, `cabina`, `misil`, `estrella` · `hoja(…)` monta
el SVG. En helicópteros, `heli(…)` (dentro de `helicopteros.py`) hace todo con medidas y colores.

### Portaviones
`portaviones.py`: `cubierta(t,contorno,zf,hf,c,lado)` pone la pista asimétrica sobre el casco (`zf(x)` la levanta en la
rampa), `avion(…)`, `ka(…)`, `tambor(…)` y `punto(A,B,q,v)` para pintar sobre la pista oblicua. A escala de 0,8 px/m lo que
cuelga tapa el casco: deja poco vuelo a estribor y cierra poco la flotación en proa.

Los americanos comparten `buque(…)`, `pistas(…)`, `ascensor(…)` y `hawkeye(…)`. Al usuario le gusta el Ford OSCURO
(asfalto casi negro, marcas blancas, amarillas y rojas): no aclararlo.

### Edificios
`edificios.py`: maquetas con `mar(k,prefijo,tinta,1,1)`. `pais(t,pts)` y `bandera(…)` llevan la clase `base`, que el
juego tiñe con el color del país. La base aérea le gusta al usuario como está: no tocarla.

### Personas
`infanteria.py` trae su propio motor de figuras de lado: `soldado(S, "avanza"|"apunta"|"rodilla", piel)`, donde `S`
reúne uniforme (`u` = color, manchas, trazo: corto = pixelado), chaleco, equipo, casco y fusil. Para un soldado
nuevo basta otro `dict`.

Los bombarderos y los cazas rusos no tienen generador guardado: su fuente es el propio SVG.

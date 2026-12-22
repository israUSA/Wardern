# Wardern — Unidades y balance militar

> Fuente de verdad: `js/data/units-data.js` — **90 variantes de doctrina × tier**
> (10 categorías × occidental/oriental/europea × 3 tiers) **+ 9 variantes especiales
> (`EXTRA_VARIANTS`) + 10 alias legacy**, leído por el
> motor tal cual (`ALL_UNITS` en `js/engine/state.js`). Números verificados con
> `node tools/test-variants.mjs`, una réplica EXACTA de la fórmula de
> `js/engine/combat.js` (223 aserciones: R1–R12 en las 9 combinaciones doctrina×tier,
> escalado monótono, competitividad entre doctrinas y smoke E2E del mapa real).

## Variantes: ids, doctrinas y tiers (decisión de diseño)

- **Id de variante**: `occ-{tier}-{categoría}` / `ori-{tier}-{categoría}` / `eur-{tier}-{categoría}` (ej.
  `occ-2-mbt` = M1 Abrams, `ori-3-mbt` = T-90M, `eur-2-mbt` = Leopard 2A6), mismo patrón que el roster naval.
- **Tiers**: 1 = Años 80 · 2 = Años 2000 (ANCLA de balance) · 3 = Ultra-moderno.
- **Escalado como el naval** (`naval-data.js`): t1 ≈ 0.9× stats (redondeo hacia abajo,
  para que ninguna clave IgUALE al ancla) / 0.7× coste · t2 = ancla · t3 ≈ 1.25× stats /
  1.5× coste. `buildHours` ×0.9 (t1) y ×1.2 (t3). `hp` y `speed` CONSTANTES: el tier se
  nota en combate y coste, no en movimiento (mantiene intactos los tiempos verificados
  de marcha, retirada y refuerzos).
- **Tier inicial de los países: 1 (Años 80)**. Razones:
  1. El motor ya inicializaba `researchedTier: 1` en `newGame` — cero cambios de motor.
  2. Progresión completa: 1 día de juego ≈ 24 s a 1×, así que la investigación de t2
     (7 días, 140k$) llega hacia el día 8–12 y la de t3 (10 días, 320k$) hacia el día
     20 de una campaña tipo GDD (sesiones de 30–90 min = decenas de días de juego).
     Empezar en t2 mataría el tier "Años 80" (30 variantes que nunca se verían).
  3. El balance está verificado en los tres tiers (R1–R12 pasan en t1, t2 y t3 para las
     dos doctrinas), así que el arranque en Años 80 no desprotege ningún emparejamiento.
  - Fallbacks alineados: `panels.js` usaba `researchedTier ?? 2` (y `u.tier ?? 2`); ahora
    ambos son `?? 1`, igual que `state.js`, `economy.js` y `ai.js`. Los guardados viejos
    que ya traen `researchedTier` no cambian de comportamiento.
- **Compatibilidad con partidas guardadas (alias legacy)**: las ids planas
  (`"infanteria"`, `"mbt"`, `"caza"`…) siguen resolviendo en `unitDef()` vía
  `LEGACY_UNITS`: copias con los stats legado INTACTOS, sin `doctrine`/`tier` y marcadas
  `legacy: true`. El motor las excluye de `availableVariants`/`doctrineVariants`, así que
  nunca se ofrecen a reclutar (las variantes doctrine×tier las sustituyen), pero las
  unidades de guardados viejos cargan, combaten y pagan mantenimiento exactamente igual.
- **Las matrices `attack`/`defense` se indexan por CATEGORÍA** (las 10 claves
  terrestres/aéreas; las navales añaden las 6 suyas en `naval-data.js`), no por id de
  variante. `combat.js` normaliza el id a `def.category` (las ids legacy ya eran
  categorías: para el roster viejo el comportamiento es bit a bit el mismo). Sin esta
  normalización, cualquier unidad con id de variante recibía daño `NaN`.

## Variantes especiales (`EXTRA_VARIANTS`)

La rejilla genera **una** variante por doctrina y tier, pero la doctrina real no
funciona así: hay tiers donde conviven dos aparatos con papeles distintos y una
fuerza aérea compra los dos. Para eso existe `EXTRA_VARIANTS`, un mapa escrito a
mano que se fusiona en `UNITS` **sin tocar el generador**: `availableVariants`
filtra por categoría, doctrina y tier investigado, no exige unicidad, así que las
variantes extra aparecen junto a la de la rejilla en el reclutamiento.

| Variante | Rejilla | Papel |
|---|---|---|
| `occ-3-caza-f35` — F-35A Lightning II | convive con `occ-3-caza` (F-22 Raptor) | Multirol furtivo: más barato (0,82×), peor contra el aire, mejor contra el suelo, y bahía interna mixta aire-aire + aire-suelo que el Raptor no tiene (ver `docs/AIR-COMBAT.md`) |
| `occ-3-drone-rq190` — RQ-190 | convive con `occ-3-drone` (MQ-9 Reaper) | UAV furtivo de penetración: cuesta el triple, **no lleva armas** y vuela más lento, pero con `rcs 0.96` es invisible para cualquier radar de caza. Se compra para VER |

| `occ-2-awacs` E-2D Hawkeye · `ori-2-awacs` Ka-31 | categoría propia, `awacs` | Radar volador (v1.35). Desarmado, no combate ni sobrevuela neutrales gratis. Ve barcos y aviones muy lejos (`NAVAL.md`, "Ver y ser visto") |
| `occ-2-helicoptero-asw` MH-60R · `ori-2-helicoptero-asw` Ka-27PL | conviven con el Apache y el Mi-28N | Oyen y torpedean submarinos (v1.35). Contra tropa pegan un 30 % |
| `eur-3-caza-tempest` — GCAP Tempest | convive con `eur-3-caza` (Gripen E) | El furtivo europeo (v1.40). Cuesta lo mismo que el F-35A; algo mejor contra el aire y algo peor contra el suelo. Es un proyecto: cifras de juego, no publicadas |
| `eur-2-awacs` Merlin Crowsnest | categoría `awacs` | Radar volador europeo (v1.40) |
| `eur-2-helicoptero-asw` NH90 NFH | convive con el Tiger HAD | Antisubmarino europeo, con torpedos MU90 (v1.40) |

Los radares voladores y los antisubmarinos de las tres ramas llevan `aMano`: `availableVariants` no las devuelve, así que un bot que
pide "helicóptero" para su ejército no recibe un Seahawk. Las compra `aiOjos`.

Requisitos para añadir una: `id` único, `category` existente, `doctrine`, `tier`,
y el bloque completo de stats (`cost`, `attack`, `defense`, `terrainDefBonus`,
`terrainAtkPenalty`, `buildHours`, `hp: 100`, `speed`, `captures`). Si además es
aeronave, necesita entrada en `AIR_LOADOUTS` y en `SPRITES.variantes`.

## Sabor de doctrina (verificado que no rompe R1–R12)

**Costes idénticos entre doctrinas** (simetría de balance, como en naval). El eje es
**Oriente aguanta, Occidente pega**.

Hasta v1.5 era justo al revés —Oriente tenía los +1 de ataque y Occidente los de
defensa antiaérea—, un reparto que no se correspondía con nada reconocible.

- **ORIENTAL — "masa y encaje"**: **+2 a +5 % de HP** según el arma
  (`DOCTRINE_HP_MULT`). El helicóptero es el que más gana (+4,5 %): el Mi-24 lleva
  blindaje real de vehículo de combate y además transporta tropa. El caza es el que
  menos (+2 %): un avión no se blinda. Conserva dos deltas de matriz propios, las dos
  armas donde la doctrina soviética sí era superior de forma reconocible: **+1 del
  cazatanques contra MBT** y **+1 de la artillería contra infantería**.
- **OCCIDENTAL — "sensores y letalidad"**: **+4 a +9 % de ataque**
  (`DOCTRINE_ATK_MULT`). El caza, el bombardero, el drone y el cazatanques se llevan
  el +9 %; el resto, entre +4 y +5 %. Conserva su ventaja defensiva contra el AIRE
  (+1 en las 6 categorías terrestres, +1 del caza contra caza).
- **EUROPEA — "ruedas y antiaéreo" (v1.40)**: no es un punto medio en todas las armas, toma
  de cada una según el arma. Tanque y artillería pegan como los occidentales; motorizada,
  helicóptero y drone aguantan casi como los orientales (+2 a +3 %). Lo suyo propio:
  - **Va más rápida sobre ruedas** (`DOCTRINE_SPEED_MULT`): motorizada 66 en vez de 60,
    cazatanques 46 en vez de 40, artillería 39 en vez de 35.
  - **Antiaéreo**: +1 contra caza y +1 contra helicóptero, además de un +3 % de ataque.
  - **Lo paga el bombardero**: sin ventaja de ataque ni de vida, y ninguno pesado desde el Vulcan.

  Un punto medio en cada arma no funcionaba: el redondeo a enteros se comía medio punto de ataque.
  Resultados medidos contra las otras dos en `EUROPA.md`: gana entre el 52 y el 66 % de las batallas
  de ejército mixto.

### Por qué los márgenes son tan pequeños

Están **medidos, no elegidos**. El HP compone al cuadrado: sobrevivir más significa
seguir pegando a plena potencia más tiempo. Medido con el banco:

| Ventaja oriental | Resultado |
|---|---|
| +10 % HP, ataque igual | oriental gana **10 de 10** duelos y el **100 %** de los stacks |
| +45 % HP vs +10 % ataque occidental | oriental gana el **100 %** |
| +3 % HP vs +4,5 % ataque occidental | **equilibrio** |

Un 10 % de vida vale mucho más que un 10 % de pegada. Por eso la ventaja oriental
tiene que quedarse en el entorno del 3 %.

⚠️ Lección anterior, aún válida: un +1 del MBT oriental contra artillería le daba el
**78 %** de los combates mixtos (podía snipear el apoyo enemigo, el DPS del stack).

**Competitividad medida (t2, réplica exacta del motor)**: duelo 1v1 por categoría
entre doctrinas, **occ 4 · ori 6** (el límite del banco son 6 de 10). En los 8
contadores clásicos, los 4 emparejamientos de doctrina dan el mismo ganador: la
doctrina no invierte contadores. Stack mixto (4 inf + 2 MBT + 1 art + 1 AA por
bando): **oriental gana el 68 %** (la banda aceptada es 25-75 %).

## Roster del ancla t2 (10 categorías; costes idénticos para las tres doctrinas)

La velocidad es la occidental y oriental; la europea sobre ruedas va un 10-15 % más rápida (arriba).

| Categoría | Coste ($/sumin/MO/fuel) | Rel | Horas | Vel | Captura | Rol |
|---|---|---|---|---|---|---|
| Infantería | 20k/1.8k/1.6k/0 | 1 | 12 | 12 | Sí | Línea y captura; aguante en terreno difícil |
| Motorizada | 30k/2.7k/1.2k/0.8k | 1.5 | 18 | 60 | Sí | Explota huecos; pierde todo choque 1v1 |
| Tanque (MBT) | 80k/7.2k/1k/4k | 4 | 36 | 50 | No | Rompe frentes en campo abierto |
| Cazatanques | 50k/4.5k/0.7k/2.5k | 2.5 | 24 | 40 | No | Embosca y destruye blindados |
| Artillería | 60k/5.4k/0.9k/2k | 3 | 24 | 35 | No | Castiga stacks; ×1.5 primeros 12 ticks |
| Antiaéreo | 30k/2.5k/0.4k/1k | 1.5 | 18 | 30 | No | Negación aérea; casi inútil en tierra |
| Caza | 45k/4k/0.3k/3k | 2.25 | 30 | 135 | No | Superioridad aérea |
| Bombardero | 90k/8k/0.5k/6k | 4.5 | 40 | 105 | No | Castigo masivo a tierra sin AA |
| Helicóptero | 55k/5k/0.4k/2.5k | 2.75 | 30 | 80 | No | Cazatanques volador |
| Drone (UAV) | 12k/1k/0.1k/0.5k | 0.6 | 12 | 90 | No | Reconocimiento y hostigamiento barato |

> **Velocidad aérea (ajuste jugado).** Los aéreos iban a 400/300/120/150 y cruzaban
> la provincia mediana (324 km) en menos de una hora de juego, o sea **menos de un
> segundo real a 1×**: el avión desaparecía del sitio antes de que te diera tiempo a
> mirarlo. Se dividen por ~3 conservando el orden y dejando a todos por encima de la
> motorizada (60), que sigue siendo la unidad terrestre más rápida. Las variantes
> especiales acompañan: F-35A 120, RQ-190 85.
>
> **El reloj también.** `MINUTES_PER_TICK_BASE` baja de 15 a 6: a 4 ticks/s el juego
> corría a una hora de partida por segundo real, así que no es que las unidades
> fueran rápidas, es que el tiempo volaba. Con 6 el ritmo es de 24 min de juego por
> segundo (2,5× más lento) y afecta por igual a movimiento, economía, construcción,
> investigación y combate, sin tocar una sola cifra de balance. El ritmo anterior
> sigue disponible en los botones 2×/4×.

Costes por tier: t1 = 0.7× y t3 = 1.5× de esta tabla (cada componente se redondea:
dinero a 500, sumin/fuel a 100, MO a 50). Ej.: infantería t1 14k/1.3k/1.1k/0, t3
30k/2.7k/2.4k/0.

## Nombres reales por doctrina y época

| Categoría | T1 occ / ori | T2 occ / ori | T3 occ / ori |
|---|---|---|---|
| Infantería | Infantería M16 / Infantería AKM | Infantería M4 / Infantería AK-74 | Infantería NGSW / Infantería Ratnik |
| Motorizada | M113 / BMP-1 | M2 Bradley / BMP-2 | M2A4 Bradley / BMP-3 |
| Tanque (MBT) | M60 Patton / T-62 | M1 Abrams / T-72 | M1A2 SEPv3 / T-90M |
| Cazatanques | M901 ITV / BRDM-2 Konkurs | M3 Bradley / Shturm-S | M3A3 Bradley / Kornet-D |
| Artillería | M109A2 / D-30 | M109A6 Paladin / 2S19 Msta-S | M1299 ERCA / 2S35 Koalitsiya |
| Antiaéreo | M163 Vulcan / ZSU-23-4 Shilka | MIM-104 Patriot / 9K37 Buk | Patriot PAC-3 / S-400 Triumf |
| Caza | F-16A / MiG-23 | F/A-18E / Su-27 | F-22 Raptor / Su-57 |
| Bombardero | B-52G / Tu-22M2 | B-2 Spirit / Tu-22M3 | B-21 Raider / Tu-160M |
| Helicóptero | AH-1F Cobra / Mi-24D | AH-64 Apache / Mi-28N | AH-64E Guardian / Mi-28NM |
| Drone | RQ-2 Pioneer / Pchela-1T | RQ-1 Predator / Orlan-10 | MQ-9 Reaper / Orion |

Rama europea (Brasil y Canadá):

| Categoría | T1 | T2 | T3 |
|---|---|---|---|
| Infantería | Infantería FAMAS | Infantería G36 | Infantería HK416 |
| Motorizada | Marder 1A3 | VBCI | Puma |
| Tanque (MBT) | Leopard 1A5 | Leopard 2A6 | Leclerc XLR |
| Cazatanques | Jaguar 1 | VAB Méphisto | Centauro II |
| Artillería | AMX-30 AuF1 | PzH 2000 | RCH 155 |
| Antiaéreo | Gepard | IRIS-T SLM | SAMP/T NG |
| Caza | Mirage 2000C | Rafale M | Gripen E |
| Bombardero | Avro Vulcan B.2 | Tornado GR4 | Dron de combate del Rafale F5 |
| Helicóptero | Bo 105 PAH-1 | Tiger HAD | Tiger Mk III |
| Drone | CL-289 | CU-161 Sperwer | Eurodrone |

De dónde sale cada elección, en `EUROPA.md`.

La UI los muestra con su tier (`T2 · 80.000$ · …`) en el panel de Reclutar; los alias
legacy conservan los nombres genéricos ("Infantería", "Tanque (MBT)") para guardados viejos.


## Puntos de vida (v1.6)

Hasta v1.5 **todas** las unidades tenían 100 HP y la fragilidad se expresaba solo
con la matriz `defense`. Eso hacía que un portaviones encajase lo mismo que un
pelotón de fusileros.

Ahora el HP sale de `CATEGORY_HP × doctrina × tier` y el panel lo muestra sobre el
máximo real de la unidad (`56 / 90`, no `56 / 100`).

### Lo que se pudo y lo que no

| | Abanico | Estado |
|---|---|---|
| **Naval** | portaviones 450 · destructor 220 · transporte 160 · fragata 150 · submarino 120 · corbeta 90 | **abierto** |
| **Tierra y aire** | 100 para todas las categorías | **uniforme, a la fuerza** |

El abanico terrestre se intentó (infantería 40, MBT 160) y `tools/test-variants.mjs`
lo tumbó. Medido:

| infantería / MBT | Reglas rotas |
|---|---|
| 100 / 100 | ninguna |
| 87 / 107 | R7 |
| 80 / 112 | R7, R10, R4 |
| 63 / 126 | R2, R4, R6, R7, R10 |

Con un 23 % de diferencia ya se cae. El motivo es que **el HP compone**: quien
aguanta más sigue pegando a plena potencia más tiempo, así que la ventaja va al
cuadrado. Medido aparte: **+10 % de vida con ataque igual da el 100 % de las
batallas de stack**; +10 % de ataque, no.

En el mar no hay problema porque los barcos solo se baten entre ellos y no entran
en ninguno de los doce counters.

Abrir el abanico terrestre exige reescribir las matrices de ataque y recalibrar
los doce counters. Es un proyecto aparte, no un ajuste de tabla.

### Escalado

- **Tier**: ×0,9 / ×1,0 / ×1,15. Más contenido que el 0,9/1,0/1,25 del resto de
  stats, porque el HP multiplica con el ataque y la defensa, que ya escalan.
- **Doctrina**: oriental +2 a +5 % según el arma; el helicóptero es el que más gana
  (+4,5 %), porque el Mi-24 lleva blindaje real de vehículo de combate. Europea, 0 a +3 %:
  motorizada y helicóptero, los que más.

### Reglas derivadas

- `RETREAT_HP` es un **porcentaje** del máximo (30 %), no 30 puntos absolutos.
- El desgaste y la regeneración también van por porcentaje.
- La moral cae por porcentaje de vida perdida: 50 de daño es el 125 % de un pelotón
  y el 11 % de un portaviones.
- **El daño que hace una unidad escala con su vida** (`hpFrac`). Ya existía en el
  combate por provincia; ahora se aplica también al tiro de artillería y a la
  probabilidad de acierto de los misiles aire-aire, que lo ignoraban por completo —
  un caza con 5 HP disparaba igual que uno intacto.
- Las unidades recién construidas nacen **a vida completa**. Antes nacían con 50 y
  tardaban 200 horas de juego en curarse.
- Al cargar, `repararGuardado` (`state.js`) arregla vidas inválidas y aviones a bordo de un barco hundido.

## Tiro a distancia: alcance al borde y escudo de retaguardia (v1.9)

El problema que resuelve: la artillería no servía de nada porque para llegar a la
provincia enemiga había que **meterse dentro** y pelear cuerpo a cuerpo. Dos causas
distintas, cada una con su arreglo.

### 1. El alcance se mide al BORDE de la provincia, no a su centroide

Medido sobre los 678 pares de provincias vecinas del mapa:

| Alcance | Cubría (centroide a centroide) | Cubre ahora (centroide a borde) |
|---|---|---|
| 300 km (t1) | 47 % | **84 %** |
| 420 km (t2) | 63 % | **92 %** |
| 620 km (t3) | 82 % | **97 %** |

La mediana de distancia entre vecinas es 319 km de centroide a centroide y 140 km de
centroide a borde. Con el criterio viejo un obús t1 no batía ni la mitad de sus vecinas
y la orden de atacar lo mandaba a pie. La lectura física también mejora: la batería
bate la **línea de contacto** del vecino, no su capital.

Código: `distKmToProvince` en `js/engine/state.js`, usada por `shellDistance`. El disco
rojo del mapa sigue siendo el radio real en km: si el contorno de una provincia toca el
anillo, esa provincia está a tiro.

### 2. Escudo de retaguardia (`REAR_COVER_DMG` = 0,25)

Mientras a un **país** le quede una sola unidad de primera línea en pie, su apoyo
—artillería y antiaéreos— solo encaja el 25 % del **fuego terrestre** que le cae encima.
Cuatro veces más duro estando a cubierto.

Sin esto la batería que entra en una provincia dejaba de ser artillería: pegaba 9,1 HP/h
a la infantería y recibía 5,7, cuando su salva a distancia rinde 17,3 HP/h.

Se reduce el daño, **no se reasigna el blanco**. Probado con reasignación (la retaguardia
deja de ser blanco elegible y el fuego se reparte entre el frente): la pila mixta
occidental contra oriental se iba al **99 % oriental**, porque concentrar todo el fuego en
menos blancos acorta la batalla y la ventaja de HP de la doctrina oriental compone por
Lanchester. Barrido de 300 batallas por valor:

| Daño que llega al apoyo | Oriental gana | Apoyo vivo al final |
|---|---|---|
| sin escudo | 63 % | 0,00 de 4 |
| 0 (inmune) | 99 % | 1,92 de 4 |
| 0,15 | 69 % | 1,00 de 4 |
| **0,25** | **51 %** | **0,59 de 4** |
| 0,35 | 48 % | 0,02 de 4 |
| 0,50 | 51 % | 0,00 de 4 |

Tres límites deliberados:

- Se mira **por país**, no por bando: la infantería de un aliado no tapa los obuses de
  otro país que ha entrado por su cuenta.
- Al bando que **solo** tiene retaguardia no lo tapa nadie: una pila de puros obuses se
  bate igual que antes.
- El escudo **no vale contra el aire, contra el fuego naval ni contra una salva de
  artillería** (esa va por `missiles.js` y no pasa por el combate de provincia). El
  bombardero y el contrabatería van justo a por la retaguardia: son la respuesta.

Verificado en `tools/test-variants.mjs` §5b (6 aserciones): clasificación, el obús
encuadrado aguanta 221 ticks contra 185, el ritmo de daño a cubierto es exactamente 0,25
del descubierto, la pila de solo apoyo no cambia, y el fuego aéreo lo ignora.

## Órdenes permanentes: fuego constante (v1.14)

Una salva no se pedía una vez, se pedía **cada 45 minutos de juego**. Batir una
posición durante un día entero eran treinta clics en el mismo botón, y perder un
duelo de artillería consistía casi siempre en haber mirado a otro lado. Esto es
lo mismo que hace el fuego continuado de Conflict of Nations: se apunta una vez y
la pieza sigue.

`⚔ Atacar` con una pieza que tiene el blanco a tiro deja una **orden permanente**
en `u.standing = { kind: "fire", targetId }` (`js/engine/standing.js`). A partir
de ahí, cada vez que termina la recarga la pieza vuelve a disparar sobre el mismo
blanco, sin tocar nada.

El fuego se corta **solo** en cuatro casos, y los cuatro son el final natural de
la misión, no un despiste:

| Se para porque… | Qué pasa |
|---|---|
| El blanco muere o desaparece | Alto el fuego, con aviso en el registro |
| El blanco sale del alcance | Alto el fuego, con aviso |
| Llega la paz, o el blanco embarca | Alto el fuego |
| La pieza se pone en marcha | Deja de estar en batería: el tiro se corta |

Quedarse **sin munición o sin observación no cancela la orden**: son estados
pasajeros. La pieza calla y vuelve a tirar en cuanto haya suministros o alguien
que vea el blanco otra vez, que es exactamente lo que se espera de una batería.

Cualquier orden nueva la borra (`orderMove`, `orderStop`, "Volver a base"), y el
botón **✋ Alto el fuego** de la ficha la cancela sin mover la pieza del sitio. La
ficha dice en todo momento a quién está batiendo.

Verificado en `tools/test-variants.mjs` §10: cuatro salvas seguidas en 200 minutos
sin volver a pulsar, una sola salva sin la orden, y los dos cortes automáticos.

## Counters (duelos 1v1 en llanura, sin fortaleza, verificados por doctrina y tier)

- **Triángulo terrestre**: MBT > Infantería > Cazatanques > MBT.
- **El terreno voltea MBT ↔ Infantería**: la infantería gana en montaña, urbano, bosque y
  selva (bonus defensivo + penalizador del MBT); el MBT gana en llanura, desierto y tundra.
- **Artillería**: gana el duelo de fuego a infantería (×1.5 inicial), motorizada y AA;
  muere contra MBT, cazatanques y cualquier aéreo (atk 0 vs aire). En stacks su valor es
  el fuego concentrado más el bombardeo preparatorio (ver R5).
- **Antiaéreo**: barre el aire — 1 AA vence a 2 cazas (R10) — pero pierde con todo lo
  terrestre salvo la motorizada. Es EL counter de coste del aire; jamás debe quedar solo
  frente a blindados.
- **Aire**: caza > bombardero/drone/helicóptero y todo lo terrestre salvo el AA;
  bombardero arrasa stacks sin AA (R11) pero es presa del caza y del AA; helicóptero >
  MBT/CT (el tanque apenas le hace daño); drone = molestia y ojos. **Un stack terrestre
  puro sin AA es comida del aire.**
- **Motorizada** (R7): pierde los 9 duelos 1v1 a propósito; su valor es velocidad 60 y
  capturar. Nunca la uses como fuerza de choque.
- **Dominancia** (R6): récord de duelos — caza 8/9, bombardero 7/9, helicóptero 6/9,
  MBT, CT y AA 5/9, infantería 4/9, artillería 3/9, drone 2/9, motorizada 0/9.
  Nadie gana a todos: el aire es contraado por AA + caza rival; el MBT por cazatanques;
  la infantería por MBT y artillería.

## Reglas de balance verificadas (`node tools/test-variants.mjs`, réplica exacta de combat.js)

R1–R12 pasan para OCCIDENTAL, ORIENTAL y EUROPEA en t1, t2 y t3. Valores medidos en el ancla t2
(occ/ori cuando difieren):

| # | Regla | Resultado |
|---|---|---|
| R1 | MBT vence a infantería en llanura con ≥50% HP | 59,7 HP (ambas doctrinas) ✓ |
| R2 | Infantería vence a MBT en montaña | gana 30/30 con 66,9 HP ✓ |
| R3 | Cazatanques vence a MBT en llanura con ≥50% HP | 80,9 / 81,9 HP ✓ |
| R4 | Infantería vence claramente al cazatanques | 72,8 HP ✓ |
| R5 | 2 art + 4 inf > 6 inf con ventaja clara | 100% victorias; 2,5 vs 0 supervivientes ✓ |
| R6 | Coste ∝ potencia; sin unidad dominante absoluta | máx. caza 8/9; nadie 9/9 ✓ |
| R7 | Motorizada pierde todo choque 1v1 prolongado | 0/9 duelos ✓ |
| R8 | País mediano recluta 2–4 inf/día tras mantenimiento | 2,80/día (suministros limitan) ✓ |
| R9 | 1 caza vs 1 bombardero: caza gana claramente | 90,6 de 100 HP ✓ |
| R10 | 1 antiaéreo ≥ 2 cazas con ventaja de coste | AA gana 100%; 30k vs 90k ✓ |
| R11 | Bombardero vs 5 inf sin AA: castigo claro | 1,93 / 2,13 : 1 en batalla completa ✓ |
| R12 | 5 inf + AA vs 1 bombardero: gana el bando con AA | 100%; pierde 28 de 600 HP ✓ |

Notas de re-medición (mismo motor, harness exacto):
- R11 se acredita con umbral ≥ 1,7:1 en batalla completa hasta la retirada del stack.
  El 2,02:1 publicado antes correspondía a la "ventana de salida" del bombardero (hasta
  que él cae por debajo de 30 HP); ambas lecturas dan castigo aéreo dominante sin AA.
  El ratio BAJA con el tier (t1 ≈ 5,4–6,3:1 → t3 ≈ 1,5–1,7:1) porque la defensa del
  infante escala redondeando al alza: el aire t3 castiga, pero menos.
- R5 deja 2,5 supervivientes (antes se publicaron 3,6 con un harness menos fiel); la
  regla (100% de victorias del bando con artillería) se mantiene holgada.
- R8: 4,38 inf/día en t1 (equipamiento barato) y 1,47 en t3 (élite caro, a propósito).

## Economía y ritmo

- País mediano de referencia: 3.000 $/h, 300 suministros/h, 250 MO/h → 72k$/día.
- Mantenimiento (constantes del motor): 0.6% del coste en $/día en suministros + 2% del
  coste en fuel/día. Stack inicial de 10 unidades ≈ 2.100 suministros/día.
- Con costes t2, tras mantenimiento quedan ~2,8 infanterías/día (los suministros limitan).
  El MBT (80k) equivale a ~1,1 días de dinero: activo de élite.
- Aire: la Base aérea (25k, 4 días) es la puerta de entrada y su NIVEL sigue al tier del
  aparato (nivel 1 = T1, nivel 2 = T2, nivel 3 = T3); el bombardero es la unidad más cara
  de su tier y el drone la más barata.
- Investigación (TIERS, sin cambios): t2 = 140k$ + 14k sumin, 7 días; t3 = 320k$ + 32k
  sumin, 10 días. La IA investiga cuando su tesorería supera 1,3× el coste.

## Doctrinas y países (js/data/doctrines-data.js)

- **Occidental (23 países)**: EEUU, México, Centroamérica y Caribe (esfera FMS
  de EEUU), Colombia/Ecuador/Perú/Guyana/Surinam y el Cono Sur (Argentina,
  Chile, Uruguay, Paraguay, + Groenlandia).
- **Oriental (4 países)**: Cuba (T-62/BMP/MiG-23), Venezuela (T-72B3, BMP-3, Buk, Su-30),
  Nicaragua (herencia sandinista: T-55, Mi-24) y Bolivia (material chino/ruso).
- **Europea (2 países, v1.40)**: Brasil (Leopard 1A5, Gripen E, submarinos Riachuelo, fragatas
  Tamandaré) y Canadá (Leopard 2, destructores River). Una partida guardada conserva la rama con
  la que empezó cada país.
- Asignación aplicada en `newGame` con fallback "occidental"; verificada en el smoke E2E.

## Rationale de los números clave

- **Artillería**: atk 16 vs infantería (su blanco), 8 vs blindados (no perfora), defense
  6 contra MBT/CT (la aplastan en choque) y 8 vs infantería; atk 0 vs el aire: cualquier
  aéreo la destruye si está desprotegida. `rangedTicks 12` modela el bombardeo preparatorio.
- **Antiaéreo**: atk 26/26/24/22 vs caza/bombardero/helicóptero/drone y 2–9 vs tierra
  (solo incomoda a la motorizada). Defense 9/9/8/8 contra el aire frente a 5–6 terrestre:
  vive para el duelo aéreo y muere en el terrestre.
- **Aire vs tierra**: ataques 3–8 (caza), 12–24 (bombardero), 12–20 (helicóptero), 3–5
  (drone); defensas terrestres contra ellos 4–12 (+1 occidental). El 65% de selección
  hace que en stacks mixtos el terreno se ignore entre sí y el aire se concentre en su blanco.
- **El aire no captura**: el ciclo de conquista exige terrestres; el aire niega, castiga
  y escolta.
- **Por qué los deltas de doctrina son ±1 y solo en claves "cazadoras"**: la defensa
  entra en el suavizado `20/(20+def)` y el ataque en el 65% de focalización; un +1 sobre
  una clave que ya es el blanco preferido es un buff de daño puro (seguro), mientras que
  +1 sobre claves de línea compone ventajas de desgaste (medido: 78% de stacks).

## Perillas de reajuste (si el juego en vivo lo pide)

- Aire abusivo → subir coste de caza/bombardero o bajar su atk terrestre (4 / 24).
- AA intrascendente → subir el `attack` del AA contra el tipo que esté abusando.
- Stacks de infantería eternos → subir artillería.atk vs infantería (16).
- R11 es la regla más ajustada (≈1,9:1): para más castigo aéreo, subir
  bombardero.atk vs infantería/motorizada de 24 a 26–28.
- Una doctrina se siente plana → mover SU delta ±1 en la clave de su identidad
  (occ: defensa contra aire; ori: ataque cazador) y re-correr `tools/test-variants.mjs`.
  NO añadir ataques de línea (inf/MBT/art): comparten matrices a propósito.
- Los deltas de doctrina viven en `DOCTRINE_DELTAS` dentro de `units-data.js`; el test
  los tiene "pinned" en su sección [2] y falla si alguien los cambia sin replicarlos ahí.

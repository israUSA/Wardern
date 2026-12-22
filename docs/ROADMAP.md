# Wardern — Roadmap

Estado: se actualiza al cerrar cada tarea. (v = versión jugable)

## v1 — MVP single-player ✓ COMPLETADO (2026-09-04)
- [x] Análisis del juego de referencia (Conflict of Nations WW3)
- [x] GDD + arquitectura + contratos de datos
- [x] Datos: mapa de América — 270 provincias resumidas estilo CoN, 29 países,
      1 sola componente conexa, terreno verificado con 15 aserciones, territorio ≥99.6%
- [x] Datos: roster de 10 unidades (5 terrestres + caza, bombardero, helicóptero,
      drone, antiaéreo) calibrado con 12 reglas de balance simuladas
- [x] Assets: símbolos OTAN canvas (10 tipos) + iconos UI
- [x] Motor: estado, economía, movimiento (con sobrevuelo aéreo), combate (moral,
      fortalezas, retiradas), ocupación/anexión
- [x] IA de países bot: economía, reclutamiento con counters, bases aéreas,
      guerras, operaciones, ofertas de paz
- [x] Render + UI en español: niebla de guerra, tooltip de provincia, órdenes de
      movimiento, modales
- [x] Guardado/carga + pantallas inicio/fin
- [x] Servidor sin caché (serve.py) y QA completa en navegador

## v1.1 — Marina + profundidad (en curso)
- [x] Naval completo (2026-09-05): 6 categorías × 2 doctrinas × 3 tiers
      (36 variantes, balance verificado en docs/NAVAL.md), edificios Puerto,
      embarque/desembarco, invasiones anfibias
- [x] QA naval E2E en navegador (2026-09-05): reclutar transporte → embarcar 2
      infanterías en Veracruz → travesía del Golfo (24 celdas, 68 h de juego) →
      desembarco en Cuba → batalla contra la guarnición (bajas, moral, retiradas)
- [x] Rejilla de mar reconstruida: celdas 0.8° (24.839 celdas), 132 provincias
      costeras correctamente enlazadas (antes solo 72; Veracruz sin salida al mar)
- [x] QA de regresión: 7 bugs corregidos — puerto construible en provincia sin
      costa (motor+UI), aristas mar-mar rotas (i/j), panel de flota invisible,
      movimiento naval de una sola celda, retirada hacia países neutrales,
      26 centroides fuera de su polígono (iconos en el mar), tooltip "Mar null"
- [x] Hook de QA (window.__wardern / __wardernUI) para pruebas automatizadas
- [x] Guardado/carga re-verificado tras los cambios
- [x] Doctrinas + 3 tiers del roster TERRESTRE/AÉREO (2026-09-05): 60 variantes con
      nombres reales (M60→M1 Abrams→M1A2 SEPv3 / T-62→T-72→T-90M), 25 países occidentales
      y 4 orientales, tier inicial "Años 80" con investigación progresiva, balance
      re-verificado (97 PASS / 0 FAIL en tools/test-variants.mjs)
- [x] QA regresión tras doctrinas (2026-09-05): 2 bugs latentes corregidos — matrices de
      combate indexadas por id (daño NaN con variantes: combate naval irresoluble) y IA
      inerte desde la capa naval (TypeError por tick tragado por try/catch). Bots verificados
      vivos: 141→391 unidades en 16 días, 19 construcciones activas
- [x] save.js: importGame aceptaba solo versión 1 (importar siempre fallaba); alineado
- [x] Jugabilidad (2026-09-10): **la IA no declaraba guerras nunca** (leía `aggression`
      del estado dinámico → NaN); ahora lee la de countries-data y declara. Reclutamiento
      de bots en varias provincias por chequeo (antes 1 por país: EEUU reclutaba como
      Belice), anexión de lo conquistado por la IA, inicio de guerra registrado para
      ambos bandos y mínimo de 3 días antes de que el débil pida la paz (antes se
      firmaba a las 6 h). Medido en 50 días Normal: guerras de 3–4 días, 38 provincias
      anexionadas, 5 países pequeños eliminados
- [x] Mercado de recursos (botón 💱 en la barra): suministros 8$/3$ y combustible 6$/2$
      por unidad, lotes de 1k y 5k — válvula para el dinero sobrante, no sustituto de industria
- [x] Desbandar unidades (ficha de unidad, con confirmación; sin reembolso; no en combate)
- [x] Dificultad seleccionable (Fácil / Normal / Difícil) en la ficha de país: escala la
      producción bruta y la agresividad de los bots (`DIFFICULTIES` en constants.js).
      Personalidades IA diferenciadas → hecho en v1.10 (y el carácter naval en v1.11)
- [x] "Mover todas (N)" en la guarnición e indicador ⚔ de guerras abiertas en la barra
      superior (clic en la bandera = ir a la capital enemiga)
- [x] **Niebla de guerra para los bots** (2026-09-10): `intelFor(state, iso)` generaliza la
      inteligencia del jugador a cualquier país, y la IA mira por esa ventana. Ya no puede
      contar un ejército que no ha visto: la composición enemiga que usa para reclutar sale
      solo de inteligencia FUERTE, los misiles no apuntan fuera de lo observado y el poder
      del rival se ESTIMA (visto + provincias × AI_GUESS_PER_PROVINCE, con sesgo fijo por
      pareja) en vez de leerse exacto. Los edificios quedan fuera de la niebla —obra
      pública— y disparan contramedidas con un dado (AI_COUNTER_CHANCE)
- [x] **Etiquetas de países en el mapa** (2026-09-11): el nombre escrito sobre su
      territorio, con el del jugador en claro y el resto apagado. El ancla y el tamaño
      salen del territorio que CONTROLA, no del que posee, así que al conquistar se
      mueven y crecen solos. Se omiten los países que ocupan menos de 70 px de ancho en
      pantalla: es lo que evita el amasijo de nombres con el mapa alejado
- [x] Agrupación visual de stacks: hecha con las pilas en abanico + insignia de recuento
      y la chapa "+N" de desbordamiento (ver v1.3 más abajo)
- [x] ~~Puerto Rico como provincia~~ — **ya estaba**: `usa-puerto-rico` existe en el mapa
      (3,2 M hab., 11 VP), unido a República Dominicana por estrecho y a 12 celdas de mar.
      La entrada del roadmap estaba obsoleta; verificado en partida (2026-09-11)

## v1.2 — Misiles y reconocimiento (COMPLETADO)
- [x] Especificación completa en docs/MISSILES.md (Hellfire en batalla, Tomahawk/Harpoon
      golpe manual con vuelo/cooldown/coste, drones con radio de visión por tier 120/200/300 km,
      reglas de IA, ejemplos verificados a mano, contrato de integración)
- [x] Arsenal ampliado a 5 armas estilo CoN: + Salva MLRS (artillería t2/t3, 350 km) y
      misil de crucero desde bombardero t3 (1.000 km) — docs/MISSILES.md §0
- [x] Motor: js/engine/missiles.js (launchMissile/tickMissiles/impact) + visibleProvinces
      con círculos de dron y caché por tick + gancho Hellfire en combat.js + drones no combaten
- [x] UI: botón "🚀 Misil" por plataforma con cooldown, modo objetivo con anillo de
      alcance punteado, trazo del misil en vuelo, tooltips con el motivo exacto de cada
      botón de Construir/Reclutar bloqueado (hover)
- [x] IA: bots lanzan misiles al mejor blanco a rango (ΣHP ≥ 150 o edificio nv ≥ 2) y
      mueven drones ociosos al frente con más tropas enemigas
- [x] QA E2E: F-16A desbloqueado con Base aérea nv1 y reclutado por UI; Tomahawk lanzado
      por UI con impacto verificado (3 unidades dañadas); rechazos por reconocimiento y
      recursos sin gastar; 97/97 aserciones de balance (tools/test-variants.mjs)
- [x] Sprites ilustrados estilo CoN integrados (25 SVG del artista) con tinte por país,
      fallback OTAN, barras de HP y chevrons de veteranía (sprite-cache.js + symbols.js)

## v2 — Guerra total
- [ ] Misiles y armas estratégicas (nukes + disuasión)
- [ ] Coaliciones IA, guerras mundiales dinámicas

- [ ] 1 contra 1 en línea: especificación y plan en [MULTIJUGADOR.md](MULTIJUGADOR.md), por aprobar

## v3 — Escenarios y pulido
- [x] Escenarios (Carrera armamentística, Doctrina Monroe, etc.) → v1.28
- [x] Partidas con objetivo por tiempo → v1.28
- [x] Sonidos y efectos → v1.27

## v1.3 — Look & feel CoN (en curso)
- [x] Inteligencia en DOS niveles (state.intel): fuerte (provincia propia, con unidad
      propia o círculo de dron) identifica unidades; débil (adyacencia) muestra
      contactos "?" sin identificar en el mapa y "❓ Contactos sin identificar: N" en el panel
- [x] Pilas de unidades DISPERSAS en abanico alrededor del centro de la provincia
      (ya no apiladas en la misma posición) con insignia de recuento en color del país
- [x] SIN panel oscuro tras los sprites: sombra suave + insignia; aéreos elevados con
      sombra en el suelo
- [x] Aviones en PATRULLA visual: órbita permanente alrededor de su base (cada grupo
      con fase propia); misión de patrulla con radio como mecánica → pendiente
- [x] Unidades en marcha ORIENTADAS a su rumbo (sprites rotan; sprites miran al norte)
      + etiqueta "Llega en Xh Ym" para unidades propias (estilo "Arrives in" de CoN)
- [x] Sprites nivel CoN (pintorescos semi-3D con rim light y sombras): **los 96 sprites
      por variante están hechos**. Aire cenital (sin tocar); los 36 terrestres en 3/4 de
      cámara baja a escala común 20,9 px/m con paleta arena (occ) / verde ruso (ori); los
      36 navales en 3/4 de cámara alta con gris OTAN / gris ruso y casco negro para
      submarinos. Convención completa en docs/ARTE.md
- [x] **Rotación al rumbo: solo aire** (2026-09-10). Tierra y mar están dibujados en 3/4 y
      rotarlos los dejaba tumbados; ahora llevan una punta de flecha por delante que marca
      el rumbo y el sprite se queda derecho. El giro interpolado sigue solo en los aéreos
- [ ] **Tinte por país en los sprites por variante** — los 96 usan gradientes propios en vez
      de las clases CSS `.base/.shade/.light/.hi`, así que hoy no responden al tinte. La
      doctrina se lee por paleta, el país no. Opciones: reescribir los `stop-color` en el
      sprite-cache, o aplicar un filtro suave por país
- [x] **Misión de patrulla aérea** (2026-09-11): botón 🎯 en la ficha del avión, mismo
      mecanismo de "elige destino en el mapa" que Mover (incluido el aviso de territorio
      neutral). Al llegar se queda dando vueltas sobre el punto durante `AIR_PATROL_MINUTES`
      (8 h de juego) y, al agotarse, vuelve SOLA a la base propia más cercana
      (`orderReturnToBase`) sin que el jugador tenga que vigilar el reloj. La cuenta atrás
      vive en `unit.task = { kind: "patrol", minutesLeft }`; arreglado de paso un bug
      latente que la habría dejado inútil en cualquier destino a más de un salto:
      `tickMovement` borraba `task` en CADA tramo intermedio de la ruta, no solo al llegar.
      Verificado con un tick real de 3 saltos en el navegador: llega, cuenta atrás en la
      ficha, log de "agota su patrulla" y aterriza sola
- [x] **Ritmo CoN y progresión offline** (2026-09-11): el reloj baja de 1440 a 24 minutos
      de juego por minuto real — **1 hora real = 1 día de juego**. Patrulla 20 min,
      industria 3 h, base aérea 4 h. No se tocó ninguna duración: todas estaban ya en
      días de juego y se estiran solas con `MINUTES_PER_TICK_BASE`.
      Prerrequisito resuelto: el **combate era el único sistema por TICK** y no por
      tiempo de juego (`tickCombat` recibía `dt` y no lo usaba), así que corría a 4
      rondas por segundo real pasara lo que pasara con el reloj — de ahí una deriva
      silenciosa al bajar de 15 a 6. Ahora el daño va por `dt/COMBAT_REF_MINUTES` y
      `battleTicks` pasa a `battleMinutes`. Medido: la misma batalla dura 880 min de
      juego con pasos de 0,1 y de 6 min, con HP final idéntico.
      **Progresión offline** (`catchUpOffline` en main.js): al cargar se mide el reloj de
      pared y se adelanta la simulación a pasos de 30 min de juego, con cartel de
      progreso y resumen de lo ocurrido. Tope de 14 días de juego. Sin esto el reloj
      lento dejaba el juego muerto: nadie deja el navegador abierto 3 horas
- [x] **Edificios en el mapa rediseñados** (2026-09-11): sin el panel negro semitransparente
      (y sin sombra de canvas, medida en ×2,4 el coste de la fila), un 60 % más grandes,
      en columna A UN LADO para dejar el centro a las unidades. El **puerto** se planta
      hacia la costa (`seaDirFor`, cacheado) y los **aviones en base se posan en fila
      junto a la pista** del aeródromo en vez de junto al centro de la provincia
- [x] **Parte de combate en la ficha** (2026-09-11): al hacer clic en una unidad en
      combate se ve contra quién pelea, la vida de cada bando y el ritmo al que se
      desgastan, con pronóstico ("el enemigo cae en 12 h"). El ritmo lo MIDE el motor
      (`dmgInPerH`/`dmgOutPerH` en combat.js) en vez de rehacer la fórmula en la UI
- [x] **Obra y reclutamiento en paralelo** (2026-09-11): `ps.queue` se queda con la obra
      (un edificio o una anexión) y aparece `ps.recruits`, hasta `RECRUIT_SLOTS` = 2
      unidades a la vez. Antes una sola ranura servía para todo: levantar una fábrica
      dejaba la provincia sin reclutar durante días. De paso, `startBuilding` no
      comprobaba la cola y podía borrar una anexión en curso con lo pagado dentro
- [ ] Apoyo aéreo cercano, formaciones al mover, ciudades con red vial bajo las
      unidades (como la referencia)

## v1.4 — Combate aéreo y aviación embarcada (2026-09-10)

Especificación completa en **docs/AIR-COMBAT.md**. Todo lo de abajo está hecho y verificado.

- [x] **Tiempo real de verdad** (`1eccf1f`): la partida avanza con la pestaña oculta.
      `requestAnimationFrame` se para del todo en segundo plano, así que la simulación
      pasa a ir por RELOJ DE PARED (`pump()` en main.js + `setInterval` de respaldo) y el
      bucle de frames solo dibuja. La recuperación al volver está acotada por presupuesto
      (`CATCHUP_BUDGET_MS`) para no colgar la pestaña tras horas fuera
- [x] **Ficha de unidad** (`db4d241`): clic en una tropa del mapa abre su hoja (HP, nivel,
      estado, armas) y sus órdenes. Hit-test contra lo REALMENTE dibujado (`unitHits`),
      incluidas órbitas aéreas y unidades interpoladas en marcha
- [x] **Combate aéreo** (`d0e7853`): 22 armas guiadas con cifras reales, cargas por avión
      (`AIR_LOADOUTS`, 26 aparatos), radar con alcance mayor que el misil, disparo contra
      UNIDAD concreta, probabilidad de derribo (Pk por curva de alcance, evasión y
      veteranía), reacción antiaérea, rearme en base y IA simétrica.
      `AIR_RANGE_SCALE = 4` lleva las cifras reales a la geografía del teatro (la distancia
      mediana entre provincias adyacentes son 324 km); misma provincia = distancia 0
- [x] **Furtividad de dos ejes** (`c45b738`, `1d16619`): `rcs` (que no te VEAN, recorta el
      alcance de detección) y `evasion` (que no te ACIERTEN, recorta la Pk). F-35A y dron
      RQ-190 añadidos. Contrapeso: radares de vigilancia terrestres con `antiStealth` que
      reparten contactos a todo el bando por datalink
- [x] **Aviación embarcada** (`1d16619`, `52019a3`, `bbaf727`): capacidad por portaviones
      (Kitty Hawk 3 · Nimitz 4 · Ford 6 · Kiev 2 · Kuznetsov 3 · Shtorm 5), solo aparatos
      de cubierta (`CARRIER_CAPABLE`), rearme a bordo y el ala viaja con el buque.
      El apontaje era INALCANZABLE: `orderMove` rechazaba todo destino marítimo para una
      unidad no naval, así que el avión nunca podía llegar al buque. Ahora `carrierBerths`
      (movement.js) autoriza el destino si allí hay portaviones propio parado con plaza, y
      al llegar aponta solo. Chapa de cubierta en el mapa con plazas ocupadas ("2/4")
- [x] **Ritmo global** (`175907b`, `455e709`): `MINUTES_PER_TICK_BASE` 15 → 6. La palanca
      real de "todo va rápido" era el RELOJ, no las velocidades: a 4 ticks/s, 15 daba una
      hora de juego por segundo real. Con 6 todo se ralentiza por igual sin tocar balance.
      Las fichas muestran la velocidad REAL del aparato (`velocidadKmH`) y aparte el ritmo
      en el mapa: no se pueden derivar una de otra con un divisor único (un Apache vuela a
      293 km/h y un Su-27 a 2.500)
- [x] **Espacio aéreo neutral cerrado** (`175907b`): los aéreos ya no tienen sobrevuelo
      libre. Entrar en país neutral exige declararle la guerra y la UI lo ofrece en el
      momento en vez de fallar con un "sin ruta" seco
- [x] **Regreso a base** (`175907b`, `161081f`): "Detener" en vuelo manda al aeródromo
      propio más cercano, y al llegar el avión se posa en pista en vez de orbitar eternamente
- [x] **Banderas reales de los 29 países** (`9704197`): gradientes CSS, no emoji (Windows
      pinta los indicadores regionales como las dos letras) ni 29 SVG. Leyenda de la
      nomenclatura de sprites añadida a docs/ASSETS-SPRITES.md
- [x] Bugs corregidos por el camino (`5df4bc2`, `6c3cd68`): coste de edificio en el panel
      (mostraba siempre el de nivel 1), edificios sin dibujar en el mapa, barrido del radar
      que se reiniciaba a las 2 en punto (el `innerHTML` completo cada 250 ms recreaba el
      elemento y reiniciaba la animación CSS → armazón estable), aviones demasiado rápidos
      y girando sobre su propio eje

## v1.5 — Formaciones, espacio aéreo y ritmo (2026-09-12)

- [x] **Formaciones** (docs/FORMACIONES.md): unir tropas en una sola ficha, heterogénea y
      persistente. Tres dominios que no se mezclan (tierra / aire / mar), nombre derivado
      de la composición (Regimiento Acorazado, Grupo Táctico, Manada de Submarinos…),
      escalones por número, sprite del miembro que manda, velocidad del más lento, tope de
      16 y desacople de una en una. NO suma ataque ni defensa: es un envoltorio de mando.
      Sustituye a la pila implícita de `stackFor()`, que solo agrupaba el MISMO tipo
- [x] **Espacio aéreo libre** (revierte la decisión de v1.4): los aéreos vuelven a
      sobrevolar territorio neutral sin declarar la guerra. La frontera del avión pasa a
      ser física en vez de política
- [x] **Radio de acción aéreo**: cada aparato solo alcanza cierta distancia de su base
      (aeródromo propio o portaviones). Drone 1200/2200/3200 km · bombardero 1000/1400/1800 ·
      caza 500/700/900 · helicóptero 250/350/450 · RQ-190 4200. Disco semitransparente en
      el mapa centrado EN LA BASE al seleccionar el aparato. Sin ninguna base propia el
      límite no se aplica
- [x] **Patrulla sobre el mar**: un avión ya puede patrullar un sector marítimo sin
      portaviones debajo y revelar barcos enemigos; al agotarse la patrulla vuelve a base.
      Quedarse en el mar sigue exigiendo portaviones
- [x] **Reloj a 15 min reales = 1 día de juego**: `MINUTES_PER_TICK_BASE` 0.1 → 0.4
- [x] **Botones que necesitaban varias pulsaciones** (y parpadeo al pasar por encima): los
      paneles se reescribían enteros con `innerHTML` cada 250 ms, así que el `mousedown` y
      el `mouseup` caían en nodos distintos y el `click` nunca se emitía. `setPanelHTML`
      solo reescribe si el contenido cambió, y nunca mientras el puntero está sobre un botón
- [x] **Iconos del mapa**: insignia de recuento legible (plato oscuro, borde del país, texto
      blanco de 14 px, escala con el zoom) y tamaño por categoría aérea — bombardero ×1.22,
      helicóptero ×0.92, drone ×0.78
- [x] **docs/INDICE.md**: índice de toda la documentación por tema, para no releerla entera

### v1.5.1 — Ajustes sobre la marcha

- [x] **Alcance aéreo duplicado** y bombarderos estratégicos aparte: B-21 9600 km, B-2 y
      Tu-160M 9000, RQ-190 8400. Los tres pasan por encima del dron de T3
- [x] **Sobrevuelo restringido a quien no se ve**: drones siempre, tripulados solo con
      `rcs ≥ 0.6` (B-2, B-21, F-22, F-35, Su-57). El Tu-160M queda fuera pese a su alcance:
      en el radar es enorme. Un caza convencional vuelve a necesitar declarar la guerra
- [x] **Anillo de alcance de tiro** en el mapa para artillería y cualquier unidad con
      `rangoKm`, centrado en la pieza. Rojo, para distinguirlo de los discos aéreos
- [x] **Tiro a distancia dentro de una formación**: las piezas con alcance abren fuego y el
      resto de la columna mantiene posición, en vez de partirse en dos provincias
- [x] **Reconocimiento terrestre**: la motorizada (380/470/560 km) y el cazatanques
      (430/520/610 km) descubren enemigos en su radio, como los drones pero mucho más
      cerca. Círculo verde solo con la unidad seleccionada. Documentado en
      docs/RECONOCIMIENTO.md
- [x] **Visión de los drones subida** a 700/1100/1500 km (era 120/200/300). Con las cifras
      viejas no llegaban ni a la provincia vecina —la mediana entre vecinas son 324 km— y
      un Bradley habría visto más que un MQ-9

## v1.6 — Puntos de vida por unidad y doctrinas asimétricas (2026-09-12)

- [x] **HP por unidad**: sale de `CATEGORY_HP × doctrina × tier` y el panel lo muestra
      sobre el máximo real ("56 / 90", no "56 / 100"). Antes TODO tenía 100 y un
      portaviones encajaba lo mismo que un pelotón de fusileros
- [x] **Abanico naval abierto**: portaviones 450 · destructor 220 · transporte 160 ·
      fragata 150 · submarino 120 · corbeta 90. Es donde estaba el problema que se
      quería resolver y donde se pudo resolver
- [x] **Abanico terrestre NO abierto, y medido**: `tools/test-variants.mjs` demostró que
      el sistema de counters está calibrado con HP uniforme. Con infantería 87 y MBT 107
      —un 23 % de diferencia— ya se rompe R7; con 63/126 se caen R2, R4, R6, R7 y R10.
      El HP compone al cuadrado y desborda cualquier ventaja de ataque o terreno.
      Abrirlo exige reescribir las matrices de ataque enteras: proyecto aparte
- [x] **Doctrinas invertidas**: ORIENTE AGUANTA (+2-5 % HP), OCCIDENTE PEGA (+4-9 %
      ataque). Antes era al revés y no se correspondía con nada reconocible. Los
      márgenes son pequeños porque están MEDIDOS: un +10 % de vida con ataque igual
      daba el 100 % de las batallas de stack. Equilibrio final: occ 4 · ori 6 duelos por
      categoría, 68 % de victorias orientales en stack mixto
- [x] **Unidades nuevas a vida completa**: nacían con 50 HP y tardaban 200 horas de
      juego en curarse. Se pagaban 350.000 por un portaviones y salía a mitad de vida
- [x] **El daño escala con la vida en los tres caminos a distancia**: ya lo hacía el
      combate por provincia, pero el tiro de artillería y la probabilidad de acierto de
      los misiles aire-aire lo ignoraban — un caza con 5 HP disparaba igual que uno
      intacto
- [x] **Reglas derivadas pasadas a porcentaje**: retirada (30 % del máximo, no 30
      puntos), desgaste, regeneración y caída de moral
- [x] **Migración de guardados** (`migrateHp`): conserva el porcentaje exacto y es
      idempotente
- [x] **Banco de pruebas actualizado** para replicar el motor nuevo (HP por unidad,
      daño por fracción, retirada y HP final en porcentaje): **97 PASS · 0 FAIL**
- [x] **Ventaja naval occidental**: en el mar aguanta más Occidente, al revés que en
      tierra. Portaviones +10 %, destructor +5 %, fragata +4 %, corbeta y transporte
      +3 %. El submarino es la única clase donde manda Oriente (−2 %): es su arma naval
      fuerte de verdad. El contrapeso occidental sigue siendo el +1 de ataque antibuque
      oriental que ya estaba en los datos
- [x] ~~**Pendiente**: no hay banco de pruebas NAVAL~~ → lo hay desde v1.8
      (`tools/test-naval.mjs`, 69 aserciones). El +10 % del portaviones sigue siendo
      el número a vigilar: en tierra se midió que un 10 % de vida decide el 100 % de
      los combates

## v1.7 — Guerra aeronaval y fichas con papel (2026-09-12)

- [x] **Los aviones ya pueden atacar buques**: hasta ahora NINGÚN arma aire-suelo
      llevaba categorías navales en su lista de blancos, así que era literalmente
      imposible. Las bombas pesadas y los Maverick alcanzan cualquier casco; el
      anticarro ligero de helicóptero, solo corbetas y transportes
- [x] **Defensa antiaérea propia de cada buque** (NAVAL_AA): alcance, probabilidad de
      acierto, intercepción de misiles y anulación de furtividad, por clase, doctrina y
      tier. Destructor t2 occidental: 126 km, 52 % de acierto, 66 % de intercepción.
      El portaviones se defiende poco solo (23 km) y el submarino NADA en absoluto
- [x] **La furtividad es la llave del grupo de combate**: un destructor t2 toca a un
      B-52 el 52 % de las veces y a un B-21 el 9 %. Ese es el motivo de existir del
      bombardero furtivo
- [x] **CIWS**: los misiles que van hacia un buque pueden ser derribados antes de la
      tirada de impacto. Los antirradar son un 40 % más difíciles de interceptar
- [x] **Etiquetas y papel por unidad** (js/data/roles-data.js): cada ficha abre con su
      papel, una fila de etiquetas de colores (verde lo que destaca, rojo su
      vulnerabilidad, azul lo que solo ella hace) y una frase de para qué sirve en
      batalla. Se deriva de la categoría, no se escribe unidad por unidad: con 96
      variantes, mantener 96 textos a mano se habría desfasado al primer reajuste

## v1.8 — Banco de pruebas naval (2026-09-12)

- [x] **tools/test-naval.mjs**: 32 aserciones que cubren el schema de las 36 variantes,
      el escalado de vida por tier, el triángulo naval, la competitividad entre
      doctrinas, la defensa antiaérea de los buques y el ataque aéreo contra ellos.
      Era la deuda más clara del sistema naval y al saldarla apareció un problema real
- [x] **Corregido el desequilibrio naval que nadie veía**: con el +1 de ataque antibuque
      oriental intacto, ORIENTE ganaba el 98 % de las batallas de flota — lo contrario de
      lo que se había pedido. Se le quita ese +1 a la superficie oriental y el margen de
      vida occidental baja del 10 % al 2 %. Reparto final: la superficie es de Occidente
      (gana las 5 clases), el submarino es de Oriente (+8 % de vida y conserva su +1).
      Flota contra flota: Oriente gana el 24 %, dentro de la banda sana
- [x] **Triángulo naval verificado**: destructor > submarino > portaviones > superficie >
      destructor. Ninguna clase gana a todas
- [x] **La vida final se mide en PORCENTAJE**, no en puntos: con un abanico de 90 a 528
      HP, la suma bruta no compara nada
- [x] docs/NAVAL.md con la tabla de duelos regenerada y el histórico de configuraciones
      medidas, para que nadie vuelva a tocar el margen a ojo

### v1.8.1 — Retirada de las etiquetas y patrulla sobre base propia

- [x] **Quitado el bloque de etiquetas de la ficha** (js/data/roles-data.js, el bloque del
      panel y sus estilos). Las píldoras de colores no encajaban con el resto de la
      interfaz. La información sigue en las matrices y en los documentos
- [x] **Los aparatos con misión de patrulla ya orbitan aunque estén sobre su propio
      aeródromo.** La regla de dibujo solo miraba el suelo —"¿hay pista aquí?"— y nunca
      si el aparato tenía misión, así que mandar un dron a patrullar su propia base
      aceptaba la orden (la cuenta atrás corría) pero el mapa lo pintaba aparcado, y
      parecía que el botón no hubiera hecho nada. Venía de la v1.4

### v1.8.2 — Traslado de aviación entre bases

- [x] **Mover un aparato a otro aeródromo propio ya no lo frena el radio de combate.**
      Un traslado es solo de ida —el avión se queda en la base nueva— así que el
      depósito cunde el doble: `FERRY_MULT = 2`. Antes, llevar un escuadrón al
      aeródromo recién construido al otro lado del país era imposible, aunque fuera
      exactamente para eso para lo que se había construido
- [x] Vale también para apontar en un portaviones propio con plaza libre
- [x] Si ni el radio doble llega, el aviso propone mover **por etapas, saltando de base
      en base**, en vez de un "fuera de alcance" seco
- [x] El mapa pinta los dos: disco relleno = donde puede combatir · anillo exterior
      tenue = hasta dónde puede mudarse

### v1.8.3 — El dron descubre mientras vuela, y otros arreglos

- [x] **El reconocimiento sigue a la unidad en movimiento.** La inteligencia se calculaba
      desde `u.pos`, que es la provincia de ORIGEN hasta que el viaje termina, así que un
      dron cruzando medio continente no revelaba nada por el camino: su burbuja se
      quedaba clavada en el aeródromo del que salió y solo daba el salto al aterrizar.
      Ahora se interpola el tramo en curso (`unitGeoPos`), en el motor y en el mapa
- [x] **El botón ⚔ Atacar se desactiva en los drones.** `combat.js` los excluye del
      combate de provincia, así que la orden no hacía nada: el aparato volaba hasta el
      enemigo y se quedaba mirando. El RQ-2 Pioneer llegaba a ofrecer atacar sin llevar
      un solo arma. Los drones armados sí disparan, pero desde el panel de radar
- [x] **Apontar en portaviones propio queda exento del radio de acción.** Un portaviones
      está en mitad del océano; si el avión no puede llegar, el ala embarcada es
      inservible. Solo la aviación de cubierta y solo con plaza libre
- [x] **Mejor aviso al mover dentro de la propia provincia.** Decía "esa unidad ya está
      ahí" sin explicar nada; ahora nombra la provincia y dice la regla — las unidades se
      mueven entre provincias enteras, no a un punto dentro de una

### v1.8.4 — Apontar en un portaviones en movimiento

- [x] **Un portaviones ya recoge aviación navegando.** Se exigía que estuviera parado, y
      eso dejaba a todo el ala embarcada sin poder volver a casa en cuanto el grupo
      zarpaba
- [x] **Tarea `board`**: la orden de ir a un portaviones propio lo PERSIGUE — reencamina
      cada tick hacia su posición actual y aponta al coincidir. Sin ella, el avión volaba
      al sector del que el buque ya había zarpado y se quedaba flotando sobre el mar.
      Misma mecánica que `tickHunt`, con apontaje en vez de disparo
- [x] Si el buque se hunde o la cubierta se llena durante el vuelo, el aparato **vuelve
      solo a base** en vez de quedarse sobre el agua
- [x] Vale para los drones de cubierta (RQ-190, Orion), no solo para los cazas
- [x] Verificado que el reconocimiento **NO es persistente**: al alejarse el dron, las
      provincias vuelven a ocultarse. `intelFor` se recalcula entera cada tick

### v1.8.5 — Las fichas de pila en porcentaje, y un banco que fallaba al azar

- [x] **Las fichas de una pila muestran el % de vida, no los puntos.** Con HP por unidad,
      un "95" suelto no se puede comparar con nada: puede ser 95/100 o 95/115, y en una
      pila naval convivirían un 92 de corbeta con un 459 de portaviones. Los puntos
      exactos siguen en el tooltip
- [x] **Arreglado un falso fallo intermitente del banco naval.** La aserción de flota
      competitiva medía con 120 muestras y el valor real está en el 29 %, cerca del
      límite inferior de la banda (20 %). Tandas consecutivas daban entre 26 % y 37 %, y
      de vez en cuando cruzaba. Subido a 400 muestras: seis ejecuciones seguidas dan
      26-30 % y ninguna falla. Un banco que falla al azar enseña a ignorarlo

### v1.9 — La artillería por fin pelea a distancia

- [x] **El alcance de tiro se mide al BORDE de la provincia enemiga, no a su centroide.**
      Medido sobre los 678 pares de vecinas: la mediana pasa de 319 km a 140 km, y un
      obús t1 de 300 km pasa de batir el 47 % de sus vecinas al 84 %. Antes, atacar a la
      provincia de al lado mandaba la batería a pie a pelear cuerpo a cuerpo
- [x] **Escudo de retaguardia** (`REAR_COVER_DMG` = 0,25): mientras a un país le quede
      una unidad de primera línea en pie, su artillería y sus antiaéreos encajan solo el
      25 % del fuego terrestre. Cuatro veces más duros estando encuadrados
- [x] Se reduce el daño y **no** se reasigna el blanco: con inmunidad total la pila mixta
      se iba al 99 % oriental (concentrar el fuego acorta la batalla y la ventaja de HP
      compone por Lanchester). Con 0,25 la competitividad queda en 51 % y el apoyo
      sobrevive de verdad
- [x] El escudo **no** vale contra el aire, contra el fuego naval ni contra una salva de
      artillería: el bombardero y el contrabatería siguen siendo la respuesta
- [x] 6 aserciones nuevas en `tools/test-variants.mjs` §5b. Banco terrestre 103 PASS,
      banco naval 32 PASS

### v1.10 — Personalidades de los bots, al azar (2026-09-16)

- [x] Cada bot sortea un carácter al empezar la partida: ⚖ Equilibrado (28 %),
      ⚔ Conquistador, 🛡 Tortuga, 🏭 Industrial y 🦊 Oportunista (18 % cada uno).
      No va atado a la bandera: cambia de una partida a otra (`js/data/personalities-data.js`)
- [x] Los pesos gobiernan las seis decisiones de la IA: agresión, ratio para declarar
      guerra, superioridad para asaltar, tamaño del ejército en paz y en guerra, niveles de
      industria y fortaleza, colchón para investigar, contramedidas, umbrales de paz y
      reparto de tropas por categoría
- [x] El oportunista ve más débil al vecino que ya está en otra guerra; la tortuga
      fortifica la frontera también en paz; el industrial sube la industria a nivel 3
- [x] El carácter se ve en el panel de Diplomacia de cualquier provincia extranjera
- [x] Guardados antiguos: se sortea al cargar. Se deja de leer el `aggression` fijo por
      país de `countries-data.js`; `AI_WAR_RATIO`, `AI_ATTACK_RATIO` y
      `AI_COUNTER_CHANCE` pasan a ser pesos del perfil
- [x] **Los bots ahorran**: si no pueden pagar la tropa elegida, la guardan para el
      chequeo siguiente (`AI_SAVE_CHECKS` = 12). Sin esto todos los caracteres reclutaban
      un 64–80 % de infantería y el reparto por carácter no se notaba
- [x] Arreglado: un avión elegido en una provincia sin pista cortaba el reclutamiento
      del chequeo entero
- [x] Banco `tools/bench-ia.mjs`, cifras en docs/IA.md: guerras de 6 (tortuga) a 20
      (conquistador), carros de 3 % a 11 %, aviación de 5 % a 13 %
- [x] Carácter naval: hecho en v1.11

### v1.11 — Los bots salen al mar, y el carácter Almirante (2026-09-16)

- [x] **Los bots con costa reclutan barcos** (`js/engine/ai-naval.js`). Bolivia y
      Paraguay, sin salida al mar, nunca
- [x] Nuevo carácter ⚓ **Almirante**, que solo se sortea entre países con costa: puerto
      nivel 3, flota grande de destructores y submarinos, portaviones si llega
- [x] Puerto único en la base naval (capital costera o la costera más poblada); para el
      Almirante va primero en la lista de obras
- [x] Presupuesto naval propio, fuera de los turnos del ejército de tierra, con tope por
      tamaño de país. El submarino pesa más en Oriente
- [x] Compra en el mercado lo que falta para el barco elegido —y el almirante, para su
      puerto—: los bots acumulan dinero y se quedan sin suministros. Sin esto el 96 % de
      su flota eran corbetas y Venezuela, Chile y Perú no llegaban a tener puerto
- [x] Maniobra en guerra: sale a por la flota enemiga que ve si puede con ella; si no ve
      ninguna, los destructores con misil se acercan a la costa enemiga hasta tenerla a tiro
- [x] `aiMilitary` deja fuera los barcos (un `findPath` fallido de barco a tierra
      recorría las 25.000 celdas). Coste del turno de IA sin cambios: 71 ms frente a 72
- [x] 18 aserciones nuevas en `tools/test-naval.mjs` §7 (banco naval: 50 PASS)
- [x] Medido en los 9 países grandes con costa (docs/IA.md): el almirante saca 1,5–2× más
      barcos. En 16 días la flota sigue siendo ligera (tier 1); portaviones, ninguno
- [x] Desembarcos y escoltas de la IA: hechos en v1.12

### v1.12 — Desembarcos de la IA (2026-09-16)

- [x] Los bots desembarcan (`js/engine/ai-landing.js`): operación de varios días en
      fases —planear, reunir, navegar— guardada en `c.aiLanding`
- [x] Solo contra enemigos sin provincia pegada, contando los estrechos (el mapa une
      Cuba con EEUU, México y Haití). El almirante desembarca también de flanco
- [x] El almirante declara la guerra también a países con costa al alcance de sus puertos
- [x] Playa: la más floja que conoce, desde el puerto propio más cercano. Fuerza: la
      mínima que la supera, de 2 a 6 unidades, las más cercanas al puerto y nunca del frente
- [x] Construye los transportes que falten; embarca solo a la fuerza elegida
      (`embark` acepta lista de unidades); escolta de hasta 3 barcos de guerra
- [x] Cancelación con la tropa a bordo: vuelve a puerto y desembarca en casa. Tope de
      8 días por operación, 2 de espera entre una y otra
- [x] `aiMilitary` deja fuera la tropa reservada y la embarcada
- [x] 12 aserciones en `tools/test-naval.mjs` §8 (banco naval: 62 PASS), con el
      escenario completo EEUU → Venezuela (desembarco en Zulia a las 78 h)
- [x] Segunda oleada y refuerzo de la cabeza de playa (hecho en v1.16)
- [ ] Elegir la playa por su valor (capital, puntos de victoria)

### v1.13 — Fuego de los bots y encuentros en ruta (2026-09-16) · RELEVO

Sesión cortada a petición del usuario. Lo marcado `[x]` está hecho, probado y
subido. Lo `[ ]` es lo que queda, con el detalle para retomarlo sin contexto.

**Hecho**

- [x] Desembarcos: solo se planean si el transporte se puede pagar; "reunir" caduca
      a los 3 días; se mide la ruta navegada real (`sailHours`, tope 72 h); al
      cancelar, vuelta a la costa propia más cercana (docs/IA.md §Desembarcos)
- [x] Los bots usan el **tiro a distancia de la artillería** (antes solo la salva de
      cohetes), contra fichas que tengan identificadas
- [x] Una pieza bot con blanco a tiro no va a guarnecer ni al asalto
- [x] **Fuga de niebla corregida**: los aviones bot solo atacan blancos de tierra que
      su país ve (`groundContacts` usa `intelFor` para todos)
- [x] Los bots **disparan antes de gastar** (orden del turno en `aiTickAll`)
- [x] **Encuentros en ruta** (`js/engine/movement.js`): los barcos se detienen al
      entrar en una celda con flota enemiga fondeada (antes la atravesaban), y dos
      fuerzas enemigas que recorren el mismo tramo en sentidos opuestos chocan
      (`chequearChoques`: se para la que menos ha avanzado). Los aviones siguen
      sobrevolando
- [x] Bancos: `tools/test-variants.mjs` 110 PASS (§8 fuego de los bots, §9
      encuentros), `tools/test-naval.mjs` 62 PASS. Las pruebas de niebla y de
      encuentros se verificaron reintroduciendo el fallo: fallan sin el arreglo
- [x] Herramientas nuevas: `tools/bench-fuego.mjs`, `tools/diag-desembarcos.mjs`

**Pendiente** (las dos primeras, hechas en v1.14; el resto, en v1.15)

- [x] **Patrulla que se reanuda sola** (estilo CoN): al agotarse una patrulla el
      aparato vuelve a base (`tickAirPatrol` → `orderReturnToBase`, movement.js); al
      terminar de repostar debe volver a salir a la MISMA patrulla, y así en bucle,
      hasta que el jugador dé otra orden. Idea: guardar `pid` en la tarea de
      patrulla (hoy `orderPatrol` no lo guarda), al volver dejar
      `u.standing = { kind: "patrol", pid, refuelLeft }` y un tick que, con el
      aparato parado en su base, descuente el repostaje y relance `orderPatrol`.
      Cualquier orden manual del jugador (main.js: mover, atacar, patrullar,
      detener) y el botón "Volver a base" deben borrar `standing`. Mostrarlo en la
      ficha ("🔁 reanuda la patrulla en X h")
- [x] **Fuego constante del jugador** (estilo CoN):
      · artillería: ⚔ Atacar deja una orden permanente
        (`u.standing = { kind: "fire", targetId }`) que vuelve a disparar
        `shellUnit` cada vez que acaba la recarga, mientras el blanco viva, siga a
        tiro, a la vista y en guerra; se cancela con cualquier otra orden.
      · aviación: los aparatos del JUGADOR nunca disparan solos (`aiAirCombat` solo
        corre para bots). Los que estén patrullando deberían atacar solos lo que
        tengan a tiro, con la misma lógica (`mejorDisparo`) y la misma cadencia
        (un misil por aparato por chequeo de IA)
- [x] Re-medir desembarcos con los arreglos (`tools/diag-desembarcos.mjs`) y fuego
      con el reordenado (`tools/bench-fuego.mjs`), y poner las cifras en docs/IA.md
- [x] `AI_LANDING_GATHER_DAYS` = 3 puede ser corto: en la última traza EEUU canceló
      con el transporte AÚN EN GRADA porque las dos gradas del puerto estaban
      ocupadas con corbetas. Opciones: 4–5 días, o que el plazo empiece a contar
      cuando el transporte ya esté encargado
- [x] Deuda vista de paso, sin tocar: en `aiMilitary` la tarea `defend` se pierde
      siempre, porque `orderMove` borra `u.task` y se asigna antes de llamarlo
      (`u.task = …; if (!orderMove(…))`). El bloque que "libera tareas" nunca ve una
      `defend`. Igual que en `mandar` de ai-naval.js, habría que asignarla después

### v1.14 — Órdenes permanentes: la patrulla y el fuego no se olvidan (2026-09-17)

Lo que quedaba pendiente del relevo anterior, hecho y probado. La idea es la misma
en los dos casos: dar una **misión**, no un clic (`js/engine/standing.js`).

- [x] **Patrulla en bucle**: `orderPatrol` deja `u.standing = { kind: "patrol", pid }`.
      Al agotarse, el aparato vuelve a base SIN perder la orden (`tickAirPatrol` se la
      guarda antes de `orderReturnToBase`, que la borraría); en pista espera
      `PATROL_TURNAROUND_MIN` (1 h) y a tener los raíles llenos, y vuelve a salir al
      mismo sector
- [x] **Fuego constante de la artillería**: `⚔ Atacar` deja
      `u.standing = { kind: "fire", targetId }` y la pieza repite salva cada recarga.
      Se corta sola si el blanco muere, sale del alcance, embarca o llega la paz; la
      falta de munición o de observación NO la cancela, solo la calla
- [x] **Tus patrullas disparan solas**: `patrolAutoFire` aplica a las aeronaves del
      jugador con orden de patrulla la misma `autoEngage()` que usan los bots
      (extraída de `aiAirCombat`), un misil por aparato y por chequeo de IA
- [x] Cualquier orden nueva y "Volver a base" borran la orden permanente; botón
      **✋ Alto el fuego / Fin de patrulla** y estado 🔁 en la ficha
- [x] `tools/test-variants.mjs` §10 (9 aserciones) → 119 PASS; `test-naval.mjs` 62 PASS.
      Verificado quitando el arreglo: las dos pruebas del ciclo de patrulla fallan.
      Comprobado también en partida real (4 salvas encadenadas en 197 min de juego)

**Sigue pendiente** del relevo: re-medir desembarcos y fuego con las cifras en
docs/IA.md, revisar `AI_LANDING_GATHER_DAYS` = 3, y la deuda de la tarea `defend`
en `aiMilitary` (detalle en v1.13).

### v1.15 — Cierre del relevo: desembarcos que llegan a la playa (2026-09-17)

Lo que quedaba de la lista de v1.13, medido y cerrado.

- [x] **La tarea `defend` ya no se pierde**: se marca DESPUÉS de `orderMove` (que
      borra `u.task`). No era solo cosmético: como `nearestIdle` salta a las fichas
      con tarea, la misma unidad se repartía entre varias provincias en el mismo
      turno y solo valía el último destino. Igual en el bloque de asalto
- [x] **Fallo encontrado al arreglar lo anterior**: con la `defend` viva, el bucle
      que caduca tareas leía `u.task.kind` después de haberla puesto a `null`, y
      reventaba el turno de ese país (lo tapaba el `try/catch` de `aiTickAll`).
      Arreglado con un `else if` y con prueba que espía `console.error`
- [x] **Las gradas del puerto son de la operación** mientras reúne: el programa
      naval no las ocupa (`aiNavalRecruit`). Era la causa real de que las
      operaciones caducaran sin barco
- [x] `AI_LANDING_GATHER_DAYS` 3 → **5 días**
- [x] **Re-medido**: fuego, 208 salvas de obús en 16 días (antes 109) y 0 disparos a
      ciegas; desembarcos, 4 partidas → 3 operaciones, 2 zarparon, **1 desembarcó**
      (Venezuela sobre Jamaica, 58 h de principio a fin). Cifras en docs/IA.md
- [x] `tools/test-variants.mjs` 121 PASS (§11 nueva), `tools/test-naval.mjs` 64 PASS.
      Las tres pruebas nuevas se verificaron reintroduciendo el fallo
- [x] `tools/diag-desembarcos.mjs` ahora dice cómo acabó cada operación y resume la
      partida

Con esto no queda nada pendiente del relevo de v1.13.

### v1.16 — La segunda oleada: el desembarco ya no se abandona (2026-09-17)

Un bot dejaba tres fichas en una isla y se olvidaba de ellas: la operación se
cerraba en cuanto tocaban tierra. Ahora sigue viva.

- [x] Fase **cabeza** en `js/engine/ai-landing.js`: al desembarcar, la tropa deja de
      estar reservada (pelea con `aiMilitary`) pero la operación vigila la playa
      `AI_BEACHHEAD_DAYS` (6 días)
- [x] **Segunda oleada** cuando lo que rodea a la cabeza la supera × `attackRatio`,
      con la misma regla de niebla que al planear (lo que no ve, lo supone). Tope de
      `AI_LANDING_WAVES` (2) oleadas por operación
- [x] Si barren la cabeza antes de que llegue el refuerzo, la operación se cierra
- [x] Medido en escenario (EEUU contra una playa defendida, paz bloqueada):
      desembarca 2 a las 78 h, pide refuerzo a las 80 y a las **178 h hay 6 unidades
      en tierra**. Con la paz sin bloquear, el refuerzo se cancela a medio camino,
      como debe
- [x] `tools/test-naval.mjs` 69 PASS (5 aserciones nuevas), `test-variants.mjs` 121
      PASS. Verificado quitando el arreglo

### v1.17 — El panel de provincia, por pestañas (2026-09-17)

Todo iba en una tira: producción, diez edificios, sesenta variantes de recluta,
la guarnición y la diplomacia. Para botar un barco había que rodar la rueda media
pantalla. Ahora la caja manda sobre el contenido.

- [x] **Cabecera fija** (nombre, dueño, terreno/población/VP y producción por hora
      con sus iconos) + **pestañas**: Resumen · Obras · Reclutar · Tropas. Solo el
      cuerpo se desliza, y la pestaña se recuerda mientras la provincia siga elegida
- [x] **Reclutar, por categorías**: fichas (Infantería, MBT, ⚓ Fragata…) y se ve una
      cada vez con sus tres tiers. De 50 filas y 4.200 px de rueda a **cero**
- [x] Pestañas con aviso: ⏳ si hay obra, gradas x/2, número de fichas en la provincia
- [x] Detalles: niveles de edificio en puntos (●●○○○), obras en curso como tarjeta con
      barra, filas de unidad que no se salen de ancho, panel de 316 px (antes 300)
- [x] Las obras de una provincia AJENA piden inteligencia fuerte: antes se veía la
      grada de cualquiera sin haber mirado nunca

### v1.18 — El apoyo aéreo, a la vista (2026-09-18)

Resulta que el apoyo aéreo cercano ya estaba en el motor y nadie lo sabía: una
aeronave parada sobre una batalla pelea en ella desde siempre. Lo que faltaba era
que se viera.

- [x] Medido: un bombardero encima **cuadruplica** el daño de la batalla (7,6 → 32,5
      HP en 2 h) y encaja 0,2 HP en 24 h… salvo que haya antiaéreo enfrente, y
      entonces baja de 90 a 24 HP en un día
- [x] El parte de batalla dice quién apoya y cuánto suma, y a la aeronave le avisa
      de si tiene antiaéreo delante (docs/AIR-COMBAT.md §11b)
- [x] La autonomía ya corre para cualquier avión parado fuera de su base (v1.19)
- [x] ~~**Pendiente**: los bots no mandan aviación a las batallas~~ → hecho en v1.20

### v1.19 — Autonomía para todos, y palancas de fuego automático (2026-09-18)

- [x] **Un avión parado fuera de una base propia gasta depósito**, con orden de
      patrulla o sin ella: al agotarse vuelve sola. Una orden de movimiento es una
      salida; `🎯 Patrullar` sigue siendo la misión que se repite sola
- [x] **Dos interruptores de cabina por ficha** (`u.roe`): AIRE y TIERRA, automático
      o manual, con el aspecto de las palancas de un panel real. De fábrica, aire en
      automático y tierra a mano
- [x] Las palancas mandan sobre `patrolAutoFire`; los bots siguen con las dos en
      automático. Si el aparato no lleva ese tipo de arma, la palanca sale apagada
- [x] `tools/test-variants.mjs` 127 PASS (6 aserciones nuevas), `test-naval.mjs` 69 PASS

### v1.20 — La aviación de los bots sale a cubrir el frente (2026-12-17)

Cierra la última pendiente de v1.18. Un bot disparaba misiles desde casa y usaba
sus aviones de guarnición, como si fueran fusileros.

- [x] **`aiAirSupport`**: manda la aviación armada al frente —provincia con tropa
      suya y enemigo encima o al otro lado de la raya, por su niebla, incluidas las
      del enemigo que está asaltando— con `AI_CAS_PER_BATTLE` (2) aparatos por frente
      y solo si lleva la munición del caso
- [x] **Al frente, no a la batalla del momento**: el primer diseño apuntaba al combate
      en curso y, medido, **de 8 salidas las 8 llegaron con la batalla terminada**. Una
      batalla dura menos que el vuelo de ida
- [x] **Orden permanente** con relevo: orbita, agota el depósito, vuelve, reposta y
      sale otra vez al mismo sector (`orderPatrol` + `standing.js`), y mientras reposta
      sale otro a cubrirle. Se licencia solo si el sector se enfría de verdad
- [x] **`aiMilitary` ya no toca la aviación**: dejaba aviones posados de guarnición en
      cualquier frontera, sin reloj de autonomía
- [x] **Y hubo que dejarles pagarla**: el suministro, no el dinero, frenaba a los bots.
      Ni compraban aviones (**2 en todo el continente a los 8 días**, con 24 pistas) ni
      los rearmaban (la cobertura caía a **1 hora**). Ahora compran en el mercado lo que
      les falte para las dos cosas, solo para la aviación
- [x] Medido, guerra México-EE. UU., 4 partidas × 6 días: **misiles aire-suelo 55 → 53,
      horas sobre una batalla 185,5 → 129, aviones perdidos 1 → 0**. El fuego queda
      igual; la presencia que falta es la del avión posado gratis y para siempre, que
      el jugador ya no tiene desde v1.19 (docs/AIR-COMBAT.md §La aviación de los bots)
- [x] `tools/test-variants.mjs` §12, 135 PASS (8 aserciones nuevas); `test-naval.mjs`
      69 PASS

### v1.21 — El suministro de los bots va al ejército, no a la industria (2026-12-17)

- [x] **La causa, medida**: 161 obras de industria en 8 días se llevaban el **58 % de
      todo el suministro que producían los bots**. Una planta cuesta 5.000 y devuelve
      3/h: ~70 días de juego para amortizarla. Y la regla que más la disparaba era
      *"si me falta suministro, construyo industria"*
- [x] La industria solo con el suministro que sobre por encima de
      `AI_SUPPLY_RESERVE_HOURS` (48 h de mantenimiento); fuera la regla del déficit;
      la base aérea ya no exige industria previa
- [x] La compra en el mercado de lo que falte (v1.20, solo aviación) vale para **lo
      que pida su carácter**, con el margen de `AI_MARKET_MARGIN`
- [x] Medido, 3 partidas × 8 días, solo lo reclutado: **infantería 56 % → 46 %,
      carros 7 % → 10 %, aviación 4 % → 12 %, reclutadas vivas 119 → 143, pistas
      31 → 37** (docs/IA.md §Suministro)
- [x] `tools/test-variants.mjs` §13, 138 PASS (3 nuevas; dos fallan con el código
      anterior); `test-naval.mjs` 69 PASS
- [x] ~~**Pendiente**: los bots acaban con más de 1 M $ parados entre todos~~ → era
      dinero que no llegaba a juntarse para investigar; hecho en v1.22

### v1.22 — Los bots ahorran para investigar (2026-12-17)

- [x] **Medido**: a los 20 días, 38 de 43 bots seguían en el nivel 1 y ninguno
      llegaba al 3, con más de 1 M $ parados entre todos en cantidades que no
      alcanzaban para nada. La investigación iba la última del turno y lo que se
      juntaba se iba antes en obras que podían esperar
- [x] Con el ejército al tamaño que busca, el bot **guarda la caja** para el
      siguiente nivel (`researchSavings`): industria, base aérea, puerto y
      fortalezas de paz esperan; lo urgente no
- [x] El suministro que falte para investigar se compra en el mercado
- [x] Medido, 2 partidas × 20 días: **empiezan el nivel 2 de 6 a 15 bots, acaban en
      nivel 2 de 5 a 10, en nivel 3 de 0 a 1**. El ejército, igual (docs/IA.md
      §Investigación)
- [x] `tools/test-variants.mjs` §14, 140 PASS (2 nuevas; las dos fallan con el
      código anterior); `test-naval.mjs` 69 PASS

### v1.23 — Desembarcos: playa por valor, puerto a tiempo y transporte automático (2026-12-17)

- [x] **Medido**: con tres guerras por mar forzadas (EEUU–Venezuela, México–Colombia,
      Brasil–Cuba), 3 partidas × 16 días: **2 desembarcos planeados, 0 en tierra**.
      Los puertos llegaban tarde o nunca, la única base de EEUU no alcanzaba ninguna
      playa y los bots no podían pagar los transportes
- [x] La playa se elige **por valor** (puntos de victoria, ×2 la capital), no por
      ser la más floja
- [x] En guerra por mar el puerto es **urgente**; si ningún puerto alcanza la costa
      enemiga, el bot levanta un **puerto avanzado** en su costa más cercana
- [x] **Fuera los transportes comprables**: la tropa de tierra se embarca sola en
      un puerto propio al mandarla a otra costa, navega a 47 km/h y en el mar pelea
      como un transporte (vulnerable). Se busca primero ruta por tierra. Las
      partidas viejas convierten la carga al cargar (docs/NAVAL.md §Mecánicas, punto 5)
- [x] Medido igual tras el cambio: **18 desembarcos planeados, 10 en tierra, 15
      playas en manos del atacante al final, 4 veces contra una capital** (Caracas
      cae en 2 de 3 partidas). Valor medio de la playa elegida 40 frente a 16 de
      media a su alcance
- [x] `tools/test-naval.mjs` §8, 76 PASS (sección reescrita sin transportes, 9
      nuevas); `test-variants.mjs` 140 PASS

### v1.24 — Contacto en los cruces, rutas con paradas y punto de captura (2026-12-17)

- [x] **Propuesta descartada: dividir las provincias en hexágonos.** Habría que rehacer
      rutas, combate, IA, dibujo y partidas guardadas, y no arregla lo que se quería:
      dos tropas en hexágonos vecinos tampoco se tocan. Lo que sí lo arregla es el
      contacto por distancia, sobre el mapa de siempre
- [x] **Contacto en un cruce**: todas las rutas pasan por los centros de provincia.
      Al llegar a un centro, la tropa enemiga que acaba de salir de él (a menos de
      `CONTACT_KM` = 50 km) queda alcanzada, vuelve y se pelea ahí. Antes la que
      salía y la que llegaba se cruzaban sin tocarse (el choque de frente en el
      mismo tramo ya existía). En 2 partidas × 8 días con tres guerras: 3 alcances
- [x] **Rutas con paradas**: Shift + clic (modo Mover) o Shift + clic derecho añade
      una parada; la ruta se dibuja desde donde va la ficha, con las paradas numeradas
- [x] **Punto de captura**: punto rojo en el centro de la provincia seleccionada
- [x] **La artillería bate columnas en marcha** por su punto real del tramo: la que
      se aleja sale de alcance aunque su provincia de origen siga a tiro, y la salva
      cae sobre la columna (`ARTY_HIT_KM` = 15 km), no en el centro de su provincia
- [x] Arreglado: el clic derecho pasaba también por la selección del clic izquierdo
      y la orden se perdía si había tropa propia en el destino
- [x] `tools/test-variants.mjs` §9, 146 PASS (6 nuevas); `test-naval.mjs` 76 PASS

### v1.25 — Rendimiento y rediseño de los paneles (2026-12-18)

- [x] **Mapa ~30 veces más rápido**: los dibujos SVG se rasterizan una vez a un lienzo.
      Con 484 fichas, de 53 a 1,9 ms por fotograma (con zoom, de 109 a 2,4)
- [x] **Pestañas al instante**: la guarda que no reescribe el panel bajo el ratón ya no
      frena los cambios que pide el jugador; y los iconos pendientes se repintan al cargar
- [x] **Paleta grafito y oro** en lugar del azul pizarra
- [x] **Una sola tarjeta para todo** (`.rc-card`): Reclutar, Obras (con el dibujo del
      edificio y el nivel por tramos), trabajos en curso, Tropas, Alta mar, anexión,
      diplomacia e Investigación. `unitCard` en `panels.js` pinta cualquier unidad
- [x] Ficha de unidad: dibujo grande, datos en casillas y órdenes en dos columnas
- [x] Arreglado: la barra de vida de las listas contaba sobre 100 y no sobre la vida
      máxima de cada unidad (un destructor a 61 de 202 salía al 61 %)

### v1.26 — Análisis de rendimiento (2026-12-18)

Medido en una partida de 10 días con 405 unidades, gráfica integrada (Iris Xe):

| | Antes | Después |
|---|---|---|
| Congelación cuando piensan los bots (cada 2 h de juego) | 622 ms (máx. 861) | 29 ms (máx. 56) |
| Tu visión, 4 veces por segundo | 34-42 ms | 0,3 ms |
| Fotograma a 1080p, gráfica incluida | 16-35 ms | 1-8 ms |
| Simular 10 días en Node | 69,5 s | 3,7 s |

- [x] **Visión** (`intelFor`): cada explorador medía con trigonometría las ~1.300 celdas
      del mapa, para los 44 países. Ahora descarta por latitud y guarda lo que ve un
      explorador parado. Con la misma semilla la partida sale idéntica byte a byte
- [x] **`S.land`**: los recorridos que solo miran tierra ya no pasan por el mar
- [x] **Fondo del mapa en un lienzo aparte** (`fondo()` en `renderer.js`): se copia en cada
      fotograma y solo se repinta si una provincia cambia de manos, al salirse del margen
      o al acabar un zoom. Contornos simplificados según el zoom (`pathFor`)
- [x] Fuera el desenfoque (`backdrop-filter`) de los paneles
- [ ] Repintar el fondo entero cuesta ~50 ms de gráfica, una vez. Si molesta al arrastrar
      lejos, trocearlo en baldosas

### v1.27 — Sonido y cambio de rumbo (2026-12-18)

- [x] **Sonidos por código** (`js/ui/sound.js`, Web Audio, sin archivos): obús, misil,
      explosión, combate, provincia ganada y perdida, guerra, paz y unidad lista. El motor
      no sabe nada: se compara la partida entre refrescos (0,4 ms) y solo suena lo tuyo o
      lo que tienes a la vista. Botón en la barra y tecla M; la elección se recuerda
- [x] **Cambio de rumbo sin perder lo andado** (`ponerRumbo` en `movement.js`): una tropa en
      marcha elige lo más rápido entre seguir hasta la provincia de delante o dar media
      vuelta desde donde está. Antes saltaba al centro de la provincia de origen. Vale
      para tierra, mar y aire, y una formación gira entera
- [x] Se puede ordenar volver a la provincia de la que acaba de salir
- [x] Arreglado: a 1.280 px la barra superior no cabía y Exportar, Importar y Nueva
      quedaban fuera de la pantalla
- [x] `tools/test-variants.mjs` §9: 4 pruebas nuevas (150 PASS)

### v1.28 — Escenarios (2026-12-18)

- [x] Cuatro escenarios elegibles en el inicio, junto a la campaña libre. Los datos viven en
      `js/data/scenarios-data.js` (añadir uno es añadir una entrada) y las reglas en
      `js/engine/scenario.js`. En el guardado solo viaja `{ id, iso, cumplido }`

| Escenario | Objetivo | Plazo | Medido con un jugador simulado |
|---|---|---|---|
| Unión Centroamericana | Controlar los 5 países de la vieja federación | 14 días | Guatemala y Honduras ganan 4 de 6; Nicaragua y Costa Rica, 0 de 6 |
| Doctrina Monroe | Ocupar Cuba, Managua y Caracas | 12 días | Atacando las tres a la vez, 9 de 9 (día 7 a 11) |
| El cerco de Caracas | Que no caiga la capital | 10 días | Un bot defensor aguanta 2 de 3 |
| Carrera armamentística | Nivel ultramoderno antes que nadie | — | 7 de 9, por horas: EEUU empieza entre el día 6 y el 11 |

- [x] Barra de objetivo con progreso por país (clic: ir a lo que falta) y plazo
- [x] Con un escenario en juego el mundo NO avanza con la pestaña cerrada: con plazo, sería
      perderlo mientras duermes. La campaña libre sigue igual
- [x] Al ganar se puede seguir jugando como campaña libre
- [x] Aviso cuando solo hay carros en una provincia enemiga vacía: no la ocupan, hace falta
      infantería o motorizada, y hasta ahora no lo decía nadie
- [x] Sonidos nuevos: orden dada, obra e investigación terminadas, victoria y derrota
- [x] `tools/test-variants.mjs` §15: 8 pruebas (158 PASS)

### v1.29 — Convoyes en Monroe y arte en PNG (2026-12-18)

- [x] Los escenarios admiten `eventos` (por día o al cumplir partes): aviso en pantalla,
      recursos y convoyes que cruzan el mar. En el guardado, `scenario.hechos` y `.convoyes`
- [x] Doctrina Monroe: convoy a La Habana (día 1, llega el 3), convoy a Caracas (día 4, llega
      el 5-6), fondos del Congreso con la primera capital, y una flota de salida en Bahamas.
      Medido: sin tocar los convoyes se gana 6 de 6 (día 7 a 11); persiguiéndolos con esos
      tres barcos llegan entre 2 y 5 unidades, dañadas, y el de Caracas con día y medio de retraso
- [x] Atacar a un blanco móvil funciona en el mar, en todo el juego: la tropa embarcada choca
      con los barcos, el perseguidor corrige el rumbo en marcha y a menos de
      `SEA_CONTACT_KM` detiene a la presa
- [x] El arte puede ser PNG o WebP además de SVG (sin tinte por país)
- [x] `tools/catalogo.html`: todos los dibujos con su nombre, para marcar cuáles cambiar
- [x] Aviones redibujados con su planta real y sus colores: B-52G, B-21, Tu-22M2, Tu-22M3,
      Tu-160M, F-16A, F/A-18E, F-22, F-35A, MiG-23, Su-27, Su-57 y los siete drones. El F-35 y el RQ-190
      ya tienen dibujo propio, y los rusos llevan estrella roja en cada ala
- [x] Helicópteros redibujados sobre planos a escala: AH-1F, AH-64A, AH-64E, Mi-24D, Mi-28N y
      Mi-28NM. El radar sobre el rotor lo lleva el Mi-28NM, no el Mi-28N
- [x] Portaviones americanos redibujados con fotos: Kitty Hawk, Nimitz y Ford (conserva su aspecto oscuro)
- [x] Portaviones rusos redibujados con fotos: Kiev, Kuznetsov y Shtorm (este, de su maqueta)
- [x] Edificios rehechos como maquetas 3D: puerto, industria, reclutamiento y fortaleza (la base aérea se queda)
- [x] Destructores redibujados con fotos: Spruance, Burke, Zumwalt, Kashin, Udaloy y Lider
- [x] Infantería redibujada con fotos: M16, M4, NGSW, AKM, AK-74 y Ratnik, con tres poses
- [x] Motorizados redibujados con fotos: M113, M2, M2A4 y BMP-1/2/3
- [x] Tanques redibujados con fotos: M60A3, Abrams, SEPv3, T-62, T-72 y T-90M
- [x] Cazatanques y artillería redibujados con fotos (doce unidades)
- [x] Habilidad `redibujar-unidades` (`.claude/skills/`): buscador de fotos, motores de dibujo
      y generadores, para rehacer cualquier unidad sin empezar de cero
- [x] Antiaéreos redibujados con fotos: Patriot, PAC-3 (contenedores de dos colores), Shilka,
      Buk y S-400; estrella roja en los rusos. El M163 se queda como estaba
- [x] Cambiar el tamaño de la ventana ya no devuelve la cámara al mapa entero
- [ ] Más escenarios: Guerra del Pacífico (Chile contra Perú y Bolivia), Gran Colombia
- [x] **Siguiente:** grupo de portaviones, fase 1. El editor de armas está hecho en v1.31; queda el panel del grupo. Diseño en docs/GRUPO-PORTAVIONES.md, maqueta en `tools/maqueta-grupo.html`

### v1.30 — Los contactos, donde está la ficha; y cada doctrina nombra su arma

- [x] **Los contactos del radar se miden donde está la ficha.** `radarContacts` y
      `groundContacts` usaban `u.pos`, que durante un tramo sigue siendo la
      provincia de ORIGEN: una columna entrando en tu sector salía dibujada bajo
      el avión y el radar la daba fuera de alcance. Ahora miden con `unitGeoPos`
- [x] El disparo aire-suelo acepta tener reconocida la provincia de origen **o**
      la de destino del blanco, y el misil en vuelo revalida el enganche contra
      la posición interpolada, no contra la vieja
- [x] **Cada doctrina nombra su arma.** El Tu-160M anunciaba un AGM-158 JASSM
      norteamericano. `nombrePorDoctrina` da BGM-109 Tomahawk / 3M-14 Kalibr,
      AGM-158 JASSM / Kh-101, RGM-84 Harpoon / Kh-35 Uran, HIMARS / Smerch y
      Hellfire / Ataka. Mismos números, rótulo correcto; el nombre viaja dentro
      del proyectil porque al impactar la plataforma puede estar hundida
- [x] El aviso de "no estás en guerra con ese país" del radar salta por cercanía
      real (350 km) y no por coincidir de provincia, que era justo cuando no
      saltaba
- [x] El cambio de rumbo en marcha que traía esta rama se descartó: v1.27 lo
      resolvió antes y mejor, eligiendo entre seguir o dar media vuelta
### v1.31 — Cada escuadrón elige con qué vuela (2026-12-19)

Primer trozo de la fase 1 de `docs/GRUPO-PORTAVIONES.md`: el editor de armas.

- [x] **Carga por unidad** (`u.carga`), no por tipo. Todo el motor la lee por
      `unitArmas(u)` —radar, disparo, fuego automático, rearme y panel—: se
      quitaron los nueve sitios que leían `AIR_LOADOUTS[tipo].armas` por su cuenta
- [x] **Cuatro misiones de fábrica** por aparato, las que pueda hacer de verdad:
      multipropósito (la de siempre), antiaéreo, antirradar (SEAD) y ataque a
      tierra, más la carga a mano. El F-16A y el F-22 no hacen SEAD porque no
      llevan HARM, y ningún bombardero tiene aire-aire: se escolta, no se defiende
- [x] **Huecos** (`plazas`) y armas compatibles por modelo: un disparo, un hueco.
      Los furtivos tienen exactamente las de su bahía interna, así que `rcsOf`
      puede seguir yendo por tipo mientras nadie les dé sitio por fuera
- [x] **Cambiar cuesta** sin código nuevo: lo que entra arranca con los raíles a
      cero y es `tickRearm` quien los llena cobrando misil a misil. Un F/A-18 que
      pasa a antiaéreo son horas de pista y ~23.000 $. Solo donde se rearma
- [x] Los bots siguen con la dotación de fábrica, a propósito: no saben qué se van
      a encontrar al despegar y la multipropósito es la respuesta a eso
- [x] Compatible con guardados: sin `u.carga`, la dotación del modelo de siempre
- [x] `tools/test-variants.mjs` §16: **178 PASS** (17 aserciones nuevas),
      `test-naval.mjs` 76 PASS, `bench-fuego.mjs` 16 días sin un disparo a ciegas
- [ ] **Siguiente:** resto de la fase 1 — panel del grupo de portaviones,
      escuadrones, nombres y flotas

### v1.32 — El ala embarcada se cuenta en aeronaves, y se manda llamar (2026-12-20)

Segundo trozo de la fase 1 de `docs/GRUPO-PORTAVIONES.md`: el panel del grupo.

- [x] **La cubierta se mide en aeronaves, no en fichas.** `SQUADRON_AIRCRAFT` pone
      por escrito lo que el juego siempre dio por supuesto —una ficha es un
      ESCUADRÓN: 10 aparatos el de caza o bombardeo, 5 el destacamento de
      helicópteros o drones— y `CARRIER_CAPACITY` pasa a las cifras de verdad:
      Kitty Hawk 40, Nimitz 50, Ford 60, Kiev 20, Kuznetsov 30, Shtorm 50
- [x] Con eso el ala se **reparte**: 4 cazas y 2 destacamentos de drones en un
      Nimitz. Con 5 plazas libres entra un dron pero no un caza, y el apontaje y
      `carrierBerths` lo dicen con esas palabras. Solo mide cubierta: el combate
      se sigue resolviendo por ficha
- [x] **Panel del ala en la ficha del buque**: cada escuadrón con sus aparatos,
      vida, misiles y Lanzar; barra de ocupación; y debajo a quién mandar llamar
- [x] **`+` manda llamar** (`orderBoard`): el escuadrón vuela hasta el buque y lo
      sigue si zarpa. Mientras vuela sale como "✈ en camino" y sus aeronaves se
      descuentan de las plazas libres (`carrierFreeEta`), que si no el panel
      dejaba mandar dos escuadrones al mismo hueco
- [x] **Máximo** llama a todo el que quepa, por orden de lo que más aporta y menos
      vuela, descontando sobre la marcha: un portaviones se llena de cazas antes
      que de drones
- [x] La chapa de cubierta del mapa también cuenta aeronaves
- [x] Guardados viejos intactos: la cubierta solo crece
- [x] `tools/test-naval.mjs` §9: **87 PASS** (11 aserciones nuevas),
      `test-variants.mjs` 178 PASS. Probado en partida: Máximo llena un Nimitz con
      5 escuadrones (50 aeronaves) y deja fuera al dron por falta de plazas
- [x] ~~**Siguiente:** nombre propio de grupo y numeración de flotas~~ → v1.33

### v1.33 — Grupos y flotas con nombre (2026-12-21)

Cierra la fase 1 de `docs/GRUPO-PORTAVIONES.md`.

- [x] **Numeración**: con un portaviones, "Grupo de Ataque 1"; con dos o más, "1.ª Flota".
      Por país, con el número más bajo libre, y guardado: perder la 1.ª no renombra a la 2.ª
- [x] **Nombre propio** editable en la ficha, para cualquier formación. En blanco vuelve
      al automático. Sobrevive a desacoplar y a unir
- [x] La ficha resume el grupo: portaviones, escoltas y aeronaves
- [x] Rótulo en el mapa para grupos, flotas y formaciones bautizadas, con el zoom acercado
- [x] La chapa de cubierta de una flota en marcha suma todos sus portaviones: enseñaba
      solo los de uno
- [x] Escribir en un campo de texto ya no dispara los atajos (el espacio pausaba)
- [x] Los guardados viejos reciben sus números al cargar
- [x] `tools/test-naval.mjs` §10: 102 PASS (15 nuevas); `test-variants.mjs` 178 PASS
- Los bots no forman unidades, así que por ahora esto es solo del jugador
- [x] ~~**Siguiente:** fase 2, misiles de los barcos y buque de suministros~~ → v1.34

### v1.34 — Los barcos llevan los misiles contados (2026-12-21)

Fase 2 de `docs/GRUPO-PORTAVIONES.md`. Detalle en `docs/MISSILES.md` §8.

- [x] **Celdas a repartir** en siete barcos, con cuatro mezclas hechas o barra a barra. El
      panel enseña horas y dinero antes de confirmar, y copia el reparto a los iguales del grupo
- [x] Armas nuevas: ASROC y Kalibr antisubmarino, Kalibr antibuque y NSM. Burke y Udaloy
      ganan antibuque. Un botón por arma con las salvas que quedan
- [x] **Los antiaéreos se gastan** respondiendo a aviones y derribando salvas antibuque
- [x] **Recarga**: 6 h en puerto, 18 h parado con el buque de suministros, 36 h navegando
- [x] **Buque de suministros**: USNS Supply y Berezina, dibujados con fotos
- [x] Bots: disparan lo que llevan, vuelven a recargar y compran su buque de suministros
- [x] **Fallo antiguo arreglado**: los bots no habían disparado nunca un golpe contra tierra
- [x] `tools/test-naval.mjs` §11: 139 PASS (37 nuevas); `test-variants.mjs` 178 PASS
- [x] ~~**Siguiente:** fase 3, radar naval, sonar, Hawkeye, helicópteros y quién te dispara~~ → v1.35

### v1.35 — Ver y ser visto en el mar (2026-12-21)

Fase 3 de `docs/GRUPO-PORTAVIONES.md`. Detalle en `docs/NAVAL.md`, "Ver y ser visto".

- [x] **Radar de los barcos**: cerca dice qué barco es, lejos sale un "?". Alimenta a los cazas
- [x] **Submarinos ocultos**: hay que oírlos con sonar; quietos casi no se oyen
- [x] **Radar volador** (E-2D Hawkeye, Ka-31) y **helicóptero antisubmarino** con torpedos
      (MH-60R, Ka-27PL), dibujados con fotos. Trabajan también desde la cubierta
- [x] **Quién te dispara**: nombre, distancia, rumbo y minutos si tienes radar; si no, solo que vienen
- [x] La ficha dice en cristiano qué ve y qué oye cada barco; los círculos, solo del seleccionado
- [x] Bots: con flota compran y patrullan los dos aparatos, y no ven submarinos que no oyen
- [x] **Fallo antiguo arreglado**: un avión y un barco enemigos en la misma celda acababan con la
      vida en NaN y no morían nunca. Los guardados afectados se arreglan al cargar
- [x] `tools/test-naval.mjs` §12: 176 PASS (37 nuevas); `test-variants.mjs` 178 PASS

### v1.36 — Aviones contra barcos y escoltas a un botón (2026-12-21)

Rescatado de la rama `fase1-portatil`, donde la fase 1 se había hecho por segunda vez.

- [x] **Misión "Hundir barcos"**: Harpoon (F/A-18), JSM y LRASM (F-35), Kh-31A (Su-27) y Kh-35
      (Su-57). Con LRASM por fuera el F-35 deja de ser furtivo
- [x] **Llamar escoltas** desde el portaviones: el barco navega, lo sigue y se une solo
- [x] **Fallo arreglado**: un avión perdía su portaviones si este se movía durante el vuelo
- [x] **Fallo arreglado**: "Máximo" en un portaviones se llevaba los aviones que iban a otro
- [x] Bots: arman hasta un tercio de sus cazas contra los barcos que ven
- [x] `tools/test-naval.mjs` §13: 202 PASS (26 nuevas); `test-variants.mjs` 178 PASS
- [x] Fase 4, reglas de batalla: en la v1.37

### v1.37 — Reglas de batalla naval (2026-12-21)

- [x] **Salva conjunta**: un botón y todos los misiles del grupo llegan a la vez
- [x] **Radar apagado** y **formación cerrada o abierta**, con dos palancas en la ficha
- [x] **Cubierta dañada**: a media vida el portaviones no opera aviones; se repara en puerto
- [x] Cazas de guardia desde la cubierta, y emboscadas de submarino
- [x] Cada antibuque pega a un barco, no a toda la celda, y sigue a la flota si se mueve
- [x] Bots: salvas conjuntas y radar apagado con radar volador
- [x] `tools/bench-batalla-naval.mjs`: con plan, el pequeño gana unas 7 de cada 10 contra un 50 % más
- [x] `tools/test-naval.mjs` §14: 224 PASS (22 nuevas); `test-variants.mjs` 178 PASS

### v1.38 — Sala de batalla naval y salvas a la vista (2026-12-21)

- [x] **Dirigir la batalla**: la maqueta pasa al juego con tus barcos, sus daños y sus aviones, en
      el trozo de mar donde te encuentras al enemigo. El resultado vuelve al mapa
- [x] Barcos con nombre propio, que conservan toda la partida
- [x] Modelos giratorios de los destructores y portaviones de nivel 1 y 3
- [x] **Misiles en el mapa**: se ve cada Tomahawk, Harpoon o Kalibr de la salva, con humo, curva,
      fogonazo al salir y una explosión por misil
- [x] `tools/test-sala.mjs` nuevo; `test-naval.mjs` 224 PASS y `test-variants.mjs` 178 PASS
- [ ] Modelos giratorios propios para fragatas, corbetas y submarinos de nivel 1 y 3

### v1.39 — Sala de combate e historial de bajas (2026-12-21)

- [x] **Sala de combate**: escena del ataque de misiles en la ficha, con el resultado real misil a misil
- [x] **Bajas**: pestaña junto a Sucesos, con quién, con qué y dónde, y filtro por tierra, mar y aire
- [x] La salva se apunta al portaviones o a las escoltas
- [x] Corregido: al hundirse un portaviones, sus aviones se quedaban a bordo de la nada. Ahora se
      hunden con él, y los guardados que los tengan se limpian al cargar
- [x] Corregido: la reparación de vidas inválidas de la v1.35 (`migrateHp`) no se llamaba nunca al
      cargar. La sustituye `repararGuardado`, que sí se llama
- [x] `tools/test-naval.mjs` §15: 234 PASS (10 nuevas); `test-variants.mjs` 178 PASS
- [ ] De la maqueta, sin pasar: rematar con los F/A-18, previsión del escudo

### v1.40 — Rama europea para Brasil y Canadá (unida a `master` el 2026-12-22)

- [x] 52 fichas con sus armas y misiles, y el motor abierto a tres doctrinas (`docs/EUROPA.md`)
- [x] Equilibrio contra las otras dos en los tres niveles, en tierra y en el mar
- [x] La batalla que diriges tú apunta sus hundidos en Bajas
- [x] En la batalla dirigida, un barco principal que no es portaviones ya no se llama "Portaviones"
- [x] `test-naval.mjs` 240 PASS, `test-variants.mjs` 223 PASS y `test-sala.mjs` bien
- [x] Dibujos propios de tanques (Leopard 1A5, Leopard 2A6, Leclerc XLR) y cazas (Mirage 2000C,
      Rafale M, Gripen E, Tempest), con fotos y planos de tres vistas
- [x] Dibujos propios del resto de tierra y aire, con fotos: infantería, motorizados, cazatanques,
      artillería, antiaéreos, bombarderos, helicópteros, drones y radar volador (26 unidades)
- [x] Dibujos propios de los barcos, con fotos: corbetas, fragatas, destructores, submarinos,
      portaviones, transportes y buque de suministros (19). Solo el F-35 y el
      RQ-190 comparten dibujo con la rama occidental, porque son el mismo avión
- [x] Barcos europeos que giran en la sala de combate con su propio modelo (19 láminas de 48 rumbos)
- [x] Dibujos propios de los misiles, bombas y torpedo europeos (21), con el MdCN, el Storm Shadow y
      el ASTROS distintos del Tomahawk, el JASSM y el HIMARS aunque compartan arma
- [x] El Kalibr antibuque salía de lado en la escena de misiles
- [x] El River canadiense enseña el Tomahawk y el SM-2 que lleva, no el MdCN ni el Aster
- [x] Documentos al día con las tres doctrinas

### v1.43 — Misiles que se parecen a los de verdad (2026-12-22)

- [x] **43 proyectiles rehechos con fotos**: flechas de tanque con su casquillo, obuses con rotulos y banda de
      cobre, torpedos con helices o tubo, y AIM-120, R-77, JDAM, KAB, TOW, Tomahawk, Harpoon y JASSM nuevos
- [x] **49 retocados**: misma forma, mejor metal, sombras y bordes. El Tomahawk ya no va tumbado
- [x] **Tomahawk y JASSM con el diseño del usuario**: naranja de pruebas con Raytheon y NAVAIR; blanco con
      U.S. AIR FORCE y bandera. Sus nombres ya no mezclan armas de los dos bandos (Kalibr, Kh-101, Smerch)

### v1.42 — Cada arma con su dibujo, y sale de quien la dispara (2026-12-22)

- [x] **Nada genérico**: 58 dibujos nuevos (antibuque, crucero, antiaéreos, un obús por pieza, una
      flecha por tanque, torpedos). Los rusos ya no tiran un Tomahawk pintado de Kalibr
- [x] **Cada disparo sale de la unidad que tira** y va a la que lo recibe; en una salva, cada barco el suyo
- [x] **Se ve la defensa**: la batería que contesta a un avión y la escolta que para un misil lanzan
      su propio antiaéreo, o cañonazos si no llevan
- [x] **Combate dentro de una provincia**: los dos bandos cara a cara, cada unidad disparando lo suyo
- [x] **10 explosiones** según el arma; el misil derribado revienta en el aire y el que falla cae al agua o al suelo
- [x] El historial de bajas dice qué obús o qué antiaéreo fue
- [x] `test-naval.mjs` §16: 249 PASS

### v1.41 — Fallos de fondo y turnos de los bots más rápidos (2026-12-22)

- [x] **Mantenimiento cobrado dos veces** desde la v1.3: ahora entra lo que dice la barra. Todos los
      países, bots incluidos, andan algo más holgados de suministros y combustible
- [x] Una provincia recuperada quedaba "ocupada por su dueño" y los bots no volvían a usarla
- [x] Al perder una provincia se pierde lo que se reclutaba en ella (antes salía detrás de las
      líneas, incluso de países eliminados) y se cancela la anexión en curso
- [x] Un barco en retirada ya no puede acabar en tierra
- [x] Los guardados que traigan estos fallos se arreglan al cargar
- [x] **Rutas**: búsqueda dirigida al destino y descarte de lo imposible sin recorrer el mapa. Mismas
      rutas, unas 20 veces más rápidas; el turno de los bots tarda la mitad y desaparecen los
      parones de varios segundos con la partida avanzada
- [x] Se guarda al ocultar o cerrar la pestaña, y se avisa si el navegador no deja guardar
- [x] Importar un archivo de otro mapa ya no estropea la partida abierta
- [x] Una propuesta de paz ya no tapa el cartel que estás leyendo; el resumen de tu ausencia cuenta
      bien los sucesos de guerra
- [x] En pantallas estrechas y móvil la barra pasa a dos o tres filas: pausa y guardar se salían
- [x] `tools/soak.mjs` nuevo: partida larga sin jugador que vigila que el estado no se rompa
- [x] `test-variants.mjs` 229 PASS (6 nuevas), `test-naval.mjs` 240 PASS (y ya no falla al azar)
      y `test-sala.mjs` bien

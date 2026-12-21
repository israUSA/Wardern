# 1 contra 1 en línea: especificación y plan

> **Estado: propuesta, nada programado.** Falta que se aprueben las cuatro decisiones de
> [§Por decidir](#por-decidir). Escrito el 2026-12-21 mirando el código de la v1.37.

## Qué se quiere

Dos amigos, cada uno en su ordenador, en la misma guerra y a la vez. Uno crea la partida,
le pasa un enlace al otro y juegan. Sin cuentas ni instalar nada en el ordenador del invitado.

**Fuera de esta versión:** más de dos personas, buscar rivales desconocidos, clasificación,
chat, móvil y escenarios en línea.

## Cómo se juega

1. **Crear.** "Jugar con un amigo" en la pantalla inicial. Eliges país, duración y ritmo, y
   sale un enlace con el código de la sala.
2. **Entrar.** El amigo abre el enlace, elige otro país y pulsa "Listo". Empieza cuando
   están listos los dos.
3. **Jugar.** El mismo juego de ahora. Cada uno ve solo lo que ven sus tropas.
4. **Terminar.** Pantalla de victoria o derrota para cada uno, y botón de revancha.

### Reglas del duelo

| Regla | Propuesta |
|---|---|
| **Ganar** | Tomar la capital del rival y aguantarla 24 h de juego, o que el rival se rinda |
| **Si se acaba el tiempo** | Gana quien más ha crecido respecto a los puntos con los que empezó. Así Colombia puede ganarle a Estados Unidos |
| **Duración** | 1 hora real a 2× (8 días de juego). También 30 min o 2 h |
| **Guerra** | Empieza en paz entre los dos, con 12 h de juego para colocarse. Luego, guerra automática y sin paz posible |
| **Velocidad** | Fija para la partida. Nadie la cambia solo |
| **Pausa** | Cualquiera la pide; dura 2 min y hay 3 por persona |
| **Otros países** | Los llevan los bots, como ahora, pero no declaran la guerra a un humano. Un humano sí puede atacarlos |
| **Igualar** | Opción marcada de serie: los dos empiezan con el mismo dinero, tropas y nivel de investigación. El tamaño del país no se toca |

Emparejamientos parecidos en puntos de victoria: Colombia (196) y Argentina (175); Venezuela
(134) y Perú (125), que además enfrenta a las dos doctrinas. Estados Unidos (1.148) no tiene
rival de su tamaño: el segundo es Brasil, con 689.

### Desconexiones

- La partida sigue mientras el otro vuelve. Al que se cae se le abre la pausa sola, 2 min.
- Al volver a abrir el enlace, entra donde estaba.
- Si no vuelve en 10 min, el otro elige: ganar, o seguir contra un bot en su lugar.

## Cómo se hace

**Un servidor lleva la partida y los dos navegadores solo la enseñan y mandan órdenes.** El
servidor es un programa de Node que usa el mismo motor (`js/engine/`), sin copiarlo.

```
Navegador A ── órdenes ──▶  SERVIDOR  ◀── órdenes ── Navegador B
            ◀─ lo que ve A ─ (motor) ─ lo que ve B ─▶
```

| Alternativa | Por qué no |
|---|---|
| Cada navegador simula y se pasan las órdenes | Los dos tendrían la partida entera: bastaría abrir la consola para ver al rival. Y una diferencia mínima de cálculo entre navegadores rompe la partida |
| Uno de los dos hace de servidor en su navegador | El que hospeda lo ve todo, y si cierra la pestaña se acaba |

### Lo medido, y por qué es viable

Partida de 10 días de juego, 410 unidades, en este ordenador:

- El motor ya funciona en Node: es lo que usan las pruebas.
- Un paso cuesta **1,8 ms** de media, y hay uno cada 250 ms. El peor fue de 67 ms.
- La partida entera ocupa 164 KB, **18 KB comprimida**. Mandarla una vez por segundo es poco.
- Guardada y vuelta a cargar, sigue exactamente igual. Eso permite reconectar y recuperar
  una partida si se cae el servidor.

### Conexión

- **Servidor → navegador:** un canal abierto (Server-Sent Events) con una foto de la partida
  por segundo, y al momento tras cada orden tuya.
- **Navegador → servidor:** `POST /orden`, que responde `{ ok, msg }`. Es la misma respuesta
  que ya dan las funciones del motor, así que los avisos en pantalla no cambian.
- Las dos cosas vienen con Node. **Se mantiene el proyecto sin dependencias.**
- Entre foto y foto, el navegador hace avanzar solo las fichas y los misiles que ya están en
  camino, para que no vayan a saltos.

### Lo que hay que cambiar del motor

Hoy el motor da por hecho que hay **una sola persona**, `state.player`. Se usa en unos 20
sitios de `js/engine/`, y hay que repasarlos uno a uno:

| Qué | Hoy | En el duelo |
|---|---|---|
| Quién es humano | `iso === state.player` | `esHumano(state, iso)`, con `state.humanos = ["COL", "ARG"]` |
| La IA (`aiTickAll`) | Juega por todos menos `player` | Se salta a los dos humanos |
| Producción por dificultad (`economy.js`) | Recorta a todos menos `player` | No recorta a ningún humano |
| Exigir ver el blanco (`missiles`, `air-combat`, `artillery`, `naval-battle`) | Solo a `player` | A los dos, cada uno con su niebla (`intelFor`) |
| Patrullas y órdenes fijas (`standing.js`) | Solo las de `player` | Las de los dos |
| Registro y avisos (`log`, `avisarDisparo`) | Una lista, escrita para `player` | Cada línea lleva `para`: un país, o nadie si es pública |
| Misil sin origen conocido (`m.oculto`) | Marcado para `player` | Se calcula por jugador al mandarle la foto |
| Ofertas de paz (`state.events`) | Para `player` | Con destinatario |
| Fin (`gameOver`) | Uno, del punto de vista de `player` | Ganador y motivo |

Con una sola persona todo tiene que quedar **igual que ahora**, y los guardados viejos,
cargar: si no hay `state.humanos`, vale `[state.player]`.

### Las órdenes

`js/main.js` cambia hoy la partida directamente desde unos 30 botones. Pasan a una única
puerta, `js/engine/ordenes.js`:

```js
ejecutar(state, iso, { tipo: "mover", ids: [12, 14], a: "COL-07" }) // → { ok, msg }
```

En solitario se llama directamente; en línea se manda al servidor, que la ejecuta. Para cada
orden, el servidor comprueba que **las unidades son del que manda**, que los datos tienen
la forma esperada y que no llegan más de 20 por segundo.

### Que nadie haga trampas

La niebla se aplica **en el servidor**: al navegador solo le llega lo que ese jugador puede ver.

- Unidades propias: enteras. Enemigas identificadas: tipo, vida y posición; nunca su munición,
  sus órdenes ni su destino.
- Contactos "?": cuántos hay y dónde, sin decir qué son ni de quién.
- Del rival no se manda su dinero, su investigación ni lo que está reclutando.
- El registro, solo las líneas propias y las públicas.
- Cada jugador lleva una clave larga al azar, que se guarda en su navegador. El código de la
  sala solo sirve para entrar en el hueco libre.
- El nombre del jugador y el de sus grupos es texto libre del rival: siempre escapado.

### Dónde vive el servidor

| Opción | Coste | Para qué |
|---|---|---|
| **A. Tu ordenador, misma wifi** | Gratis | Las primeras pruebas |
| **B. Tu ordenador y un túnel** (por ejemplo, Cloudflare Tunnel) | Gratis | Jugar cada uno en su casa. Tu ordenador tiene que estar encendido |
| **C. Un servidor pequeño alquilado** | De pago, precio por mirar | Enlace fijo y partidas sin depender de nadie |

Es el mismo programa en las tres. Vercel no encaja: está pensado para respuestas cortas, y
esto es un programa encendido durante toda la partida.

## Plan

Cada fase se puede probar por separado y termina con las dos pruebas de siempre en verde.

### Fase 1 — El motor admite dos humanos

- [ ] `esHumano`, `state.humanos` y repaso de los sitios de la tabla
- [ ] Registro, avisos y eventos con destinatario
- [ ] Azar con semilla guardada en la partida, para poder repetir un fallo

**Listo cuando** una partida de 10 días en solitario sale igual que antes con la misma
semilla, y con dos humanos ningún bot toca sus tropas.

### Fase 2 — Una sola puerta para las órdenes

- [ ] `js/engine/ordenes.js` con todas las órdenes y sus comprobaciones
- [ ] `main.js` deja de cambiar la partida por su cuenta

**Listo cuando** el juego en solitario se comporta igual, y mandar una orden sobre una unidad
ajena o con datos sin sentido da un error y no cambia nada.

### Fase 3 — Servidor y niebla

- [ ] `tools/servidor.mjs`: salas, reloj, canal de fotos y `POST /orden`
- [ ] `js/engine/vista.js`: recorta la partida a lo que ve un jugador
- [ ] `tools/test-duelo.mjs`: dos jugadores de mentira juegan una partida entera

**Listo cuando** la prueba termina sola y, revisando todo lo que se le mandó a cada uno, no
aparece ni una unidad que no debiera ver.

### Fase 4 — Jugarlo

- [ ] Pantallas de crear, entrar, espera y final
- [ ] El navegador pinta desde las fotos, con movimiento suave
- [ ] Reglas del duelo: capital, tiempo, igualar, pausa, rendirse
- [ ] Reconexión

**Listo cuando** dos ventanas del navegador juegan una partida completa en la misma wifi, y
recargar una a mitad no la rompe.

### Fase 5 — Desde casa de cada uno

- [ ] Arranque con un doble clic que abre el túnel y copia el enlace
- [ ] Guardar la partida en disco cada minuto, para recuperarla si se cae
- [ ] Una partida real con tu amigo, y ajustar duración y ritmo con lo que salga

El orden importa: las fases 1 y 2 no se ven, pero sin ellas habría que rehacer lo demás. Lo
primero jugable llega con la 4.

## Riesgos

| Riesgo | Qué se hace |
|---|---|
| Romper el juego en solitario al tocar el motor | Fase 1 comparando partidas con la misma semilla, antes y después |
| Que se escape información del rival | Lista de lo que **sí** se manda, nunca de lo que se quita; y la prueba de la fase 3 |
| Que gane quien haga clic más rápido | Ritmo fijo, y órdenes que se cumplen solas (patrullas, fuego automático) |
| Que el país grande gane siempre | Puntuar el crecimiento, "igualar" y una partida real antes de tocar más |
| Que un turno pesado de los bots (67 ms) retrase el reloj | Cabe en los 250 ms; si no, se reparten los bots en varios pasos |

## Por decidir

1. **Duración:** ¿1 hora a 2×? *(recomendado)*
2. **Bots:** ¿los demás países siguen jugando y se les puede invadir *(recomendado)*, o un
   mapa quieto con solo vosotros dos?
3. **Igualar:** ¿mismo dinero y tropas al empezar *(recomendado)*, o cada país con lo suyo?
4. **Servidor:** ¿tu ordenador con túnel *(recomendado para empezar)*, o alquilar uno?

Aparte, sirve también en solitario: una palanca **Fuego automático** para barcos. Hoy la flota
de un bot responde sola con salvas y la de una persona no. En un duelo, mirar a otra parte del
mapa sale caro.

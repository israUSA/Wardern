# Grupo de portaviones y combate naval: diseño acordado

> **Estado: las cuatro fases hechas** (v1.31 a v1.37).
> Maqueta que se puede tocar: `tools/maqueta-grupo.html` (con el servidor en marcha,
> `http://localhost:8099/tools/maqueta-grupo.html`). Sus precios y tiempos son provisionales.
> Las reglas de batalla, tal como quedaron: [NAVAL.md §Batalla](NAVAL.md).

## Lo que pidió el usuario

- Al seleccionar un portaviones se abre un panel donde se arma su grupo de ataque.
- Repartir las aeronaves entre cazas, radar volador, helicópteros y drones, con botón "Máximo",
  cogiéndolas de las que ya hay en las bases. Solo las que pueden usar un portaviones.
- Escoltas compradas aparte y añadidas desde el panel: **varias de cada clase**, cada una con
  sus propios misiles.
- Cargas de avión como en la vida real: aire-aire, SEAD, antibuque (F/A-18 con Harpoon) y tierra.
- **El mismo editor de armas** para un avión en tierra y a bordo.
- Grupo y flota con nombre editable. Con dos o más portaviones es una flota: "1.ª Flota", "2.ª Flota"…
- Los misiles gastados cuestan. Cambiar la carga tarda, y en el mar exige un buque de suministros.
- Radares propios en destructores y portaviones, para saber quién te dispara. Helicópteros que
  buscan submarinos. El mapa no se puede ver saturado.
- Que se entienda sin saber de armas: primero para qué sirve, después el nombre, y un "?" que lo explica.
- Vale para las dos doctrinas.
- Que gane el más estratégico, no el que tenga más celdas.

## Decisiones

### Aeronaves
Una unidad del juego es **un escuadrón**: caza 10 aparatos; dron, helicóptero y radar volador 5.
El panel enseña aeronaves ("20 F/A-18") y el motor mueve pocas fichas.

| Occidente | Aeronaves | Oriente | Aeronaves |
|---|---|---|---|
| Kitty Hawk | 40 | Kiev | 20 |
| Nimitz | 50 | Kuznetsov | 30 |
| Ford | 60 | Shtorm | 50 |

Nuevas unidades: E-2D Hawkeye y MH-60R (occidental), Ka-31 y Ka-27 (oriental), hechas en la v1.35.

### Armas por huecos
Cada caza tiene huecos por parejas y cada hueco admite ciertas armas. La tabla completa está en
`P` (huecos, opciones y misiones) y `W` (explicaciones) de `tools/maqueta-grupo.js`.

| Misión | F/A-18E | F-35C | Su-33 | Su-57 |
|---|---|---|---|---|
| Derribar aviones | 5 AIM-120, 4 AIM-9X | 4 AIM-120 | 8 R-27, 4 R-73 | 4 R-77, 2 R-73 |
| Antiaéreos (SEAD) | 4 HARM, 2 AIM-120, 2 AIM-9X | 2 AARGM-ER, 2 AIM-120 | 4 Kh-31P, 2 R-27, 4 R-73 | 2 Kh-58UShKE, 2 R-77, 2 R-73 |
| Hundir barcos | 4 Harpoon, 2 AIM-120, 2 AIM-9X | 2 JSM, 2 AIM-120 | 4 Kh-31A, 2 R-27, 4 R-73 | 2 Kh-35, 2 R-77, 2 R-73 |
| Atacar tierra | 4 JDAM, 2 AIM-120, 2 AIM-9X | 2 JDAM, 2 AIM-120 | 4 KAB-500, 2 R-27, 4 R-73 | 2 KAB-500, 2 R-77, 2 R-73 |

- El F-35C no lleva Harpoon. Con LRASM o bombas por fuera **pierde la furtividad**.
- Se pueden guardar cargas propias y usarlas en otros escuadrones del mismo avión.
- Son licencias del juego el Su-57 y el Orion embarcados. No están bien documentados los misiles
  antibuque del Su-33 ni las cantidades exactas del F/A-18.

### Misiles de los barcos

| Barco | Celdas a elegir | En su propio lanzador |
|---|---|---|
| Arleigh Burke (Flight I/II) | 90: SM, Tomahawk, ASROC | 8 Harpoon |
| Zumwalt | 80: SM, Tomahawk, ASROC | nada |
| Constellation | 32: SM, Tomahawk, ASROC | 16 NSM |
| Udaloy modernizado | 16 Kalibr: tierra, antibuque o antisubmarino | 64 Kinzhal, 8 Kh-35 |
| Lider | 64 Kalibr | 128 antiaéreos |
| Almirante Gorshkov | 16 Kalibr | 32 Redut |

El Harpoon **no** sale de las celdas. Occidente reparte entre defensa y ataque; Oriente lleva la
defensa fija y elige cómo atacar. Sin confirmar: Zumwalt, Gorshkov y los NSM de la Constellation.

Cambiar todas las celdas: 6 h en puerto, 18 h parado junto al de suministros, 36 h navegando con él.
Sin él, en el mar no se puede. Mientras dura, esos misiles no se disparan.

Tope del grupo: 16 barcos contando el portaviones (`MAX_MEMBERS` de `formations.js`).

### Que gane la estrategia
`node tools/sim-batalla-naval.mjs` es un modelo simple para contrastar ideas, **no** el combate del juego.
Con 6 escoltas y 20 cazas por bando:

| Caso | Gana el primero |
|---|---|
| Iguales, sin plan | 50 % |
| +50 % de celdas | 50 % |
| +50 % de barcos y celdas | 73 % |
| Solo mejor radar | 73 % |
| Con plan contra el doble de barcos y aviones | 80 % |

Las celdas solas no ganan: cada barco para pocos misiles a la vez. **Aviso:** ir juntos gana casi el
100 % él solo, y con los dos con plan +50 % de barcos gana siempre. Ninguna decisión puede mandar tanto.

1. Ver primero es disparar primero; el radar encendido ve lejos pero te delata.
2. Una salva junta satura la defensa; en tandas la derriban.
3. Juntos se protegen mejor; separados cuesta encontrarlos a todos.
4. Reservar cazas, o el portaviones se queda solo.
5. Emboscadas de submarino y cortar los suministros.

Meta: a igual plan, gana más veces el grande; con mejor plan, el pequeño gana 6 o 7 de cada 10
a uno un 50 % mayor.

## Fases

1. **Editor de armas y panel del grupo**. HECHA: el editor de armas (v1.31,
   `docs/AIR-COMBAT.md` §3b) y el ala embarcada contada en aeronaves con su panel de
   "mandar llamar" y el botón Máximo (v1.32, §10), y los nombres de grupo y flota
   (v1.33, `docs/FORMACIONES.md`). Las escoltas se llaman con un botón
   desde el portaviones: navegan hasta él, lo siguen si se mueve y se unen solas (v1.36).
2. **Misiles de los barcos y buque de suministros**. HECHA (v1.34, `docs/MISSILES.md` §8).
   Los aviones siguen rearmándose a bordo sin buque de suministros. Las
   armas antibuque de los aviones llegaron en la v1.36. Faltan AARGM-ER y Kh-58.
3. **Radar naval, sonar, Hawkeye y helicópteros, y aviso de quién dispara**. HECHA (v1.35,
   `docs/NAVAL.md` "Ver y ser visto").
4. **Reglas de batalla**: salvas, radar apagado, formación y cubierta dañada. HECHA (v1.37,
   `docs/NAVAL.md` "Batalla"). La sala de combate y el historial de bajas, en la v1.38.

En cada fase: los bots lo usan, las partidas guardadas siguen cargando, y pasan
`tools/test-variants.mjs` y `tools/test-naval.mjs`. El equilibrio naval es delicado (docs/NAVAL.md).

## Notas para programar la fase 1

- **Hoy** la carga es fija por tipo: `AIR_LOADOUTS[tipo].armas`. El jugador solo elige qué arma
  disparar y el fuego automático (`roe`). Falta la carga por unidad.
- Propuesta: un campo `u.carga` (opción elegida en cada hueco) y una función que devuelva las armas
  de **esa unidad**, con la dotación actual si no hay `u.carga`, para que carguen los guardados viejos.
- Sitios de `js/engine/air-combat.js` que leen `L.armas` por tipo: `ensureAmmo`, `airWeapons`,
  `groundContacts`, `fireAirWeapon`, `rearmStatus`, `tickRearm`, `maxRange` y `mejorDisparo`.
  También `js/ui/panels.js` (`airLoadout(u.type)?.armas`).
- El tiempo y el coste salen casi gratis: `tickRearm` ya repone misil a misil con `rearmeMin` y
  `coste`, en base propia o a bordo con el buque parado.
- `rcsOf(u)` debe bajar con armas por fuera. `movement.js` mira la furtividad **por tipo**
  (`STEALTH_OVERFLIGHT_RCS`): revisarlo.
- Plazas: `CARRIER_CAPACITY` (3/4/6 y 2/3/5 aparatos) se usa en `air-combat.js`, `movement.js`
  (`carrierBerths` y la orden de embarcar) y `renderer.js` (dos sitios). Pasa a contar aeronaves.
- Embarcar no teletransporta: el avión **vuela** hasta el portaviones (tarea `board`).
  Al pulsar "+" hay que darle esa orden al escuadrón, y mostrarlo como "en camino".
- Nombres: `formationName` se calcula siempre. Añadir un nombre propio guardado en el estado que lo
  sustituya, y la numeración de flotas con dos o más portaviones.
- Armas nuevas que faltan en `AIR_WEAPONS`: Harpoon, AARGM-ER, JSM, LRASM, Kh-31A, Kh-58UShKE y
  Kh-35, con su dibujo en `js/data/sprites.js`.
- Cambiar la dotación estándar del F-35 o del Su-57 afecta a los bots: medir antes y después.

# Grupo de portaviones y combate naval: diseño acordado

> **Estado: fase 1 hecha y en el juego.** Las fases 2 a 4 están diseñadas, sin programar.
> Maqueta de lo que falta: `tools/maqueta-grupo.html` (pestañas de barcos y de radar; con el
> servidor en marcha, `http://localhost:8099/tools/maqueta-grupo.html`). Precios y tiempos provisionales.
> **Siguiente paso: la fase 2.**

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

Nuevas unidades: E-2D Hawkeye y MH-60R (occidental), Ka-31 y Ka-27 (oriental). Faltan sus dibujos
y el del buque de suministros (habilidad `redibujar-unidades`).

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

1. ~~Editor de armas y panel del grupo: escuadrones, nombres y flotas.~~ Hecha.
2. **Lo siguiente:** misiles de los barcos y buque de suministros.
3. Radar naval, sonar, Hawkeye y helicópteros, y aviso de quién dispara.
4. Reglas de batalla: salvas, anillos, radar apagado, cubierta dañada.

En cada fase: los bots lo usan, las partidas guardadas siguen cargando, y pasan
`tools/test-variants.mjs` y `tools/test-naval.mjs`. El equilibrio naval es delicado (docs/NAVAL.md).

## Cómo quedó la fase 1

- Datos en `js/data/cargas-data.js`, reglas en `js/engine/carrier-group.js` y en `setCarga`
  (`air-combat.js`), ventana en `js/ui/group-panel.js`. Detalle en `AIR-COMBAT.md` §10b.
- "+" no teletransporta: el escuadrón vuela (tarea `board`) y la escolta navega (tarea `join`)
  y se une al llegar, cuando el portaviones está quieto. Las plazas cuentan lo que viene de camino.
- Los misiles que se quitan van a un almacén y no se vuelven a pagar.
- "Un poco de todo" es la dotación de siempre del F/A-18 y del Su-27. El F-35C y el Su-57
  perdieron dos misiles de largo alcance cada uno: no les cabían por dentro.
- Las barras de fuerza (`groupStrength`) son una guía visual, no entran en combate.

## Notas para la fase 2

- Los misiles de barco actuales (`missiles-data.js`) golpean provincias con recarga fija, sin
  munición contada. La carga por barco puede copiar el patrón de `u.carga` y `setCarga`.
- La pestaña "Barcos" ya lista las escoltas; falta el reparto de celdas a la derecha.
- Faltan los dibujos del buque de suministros, el E-2D, el Ka-31, el MH-60R, el Ka-27, y los de
  JSM, LRASM, AARGM-ER, Kh-31A, Kh-35 y Kh-58, que hoy usan el de un misil parecido.

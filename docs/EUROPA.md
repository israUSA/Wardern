# Rama europea (en marcha)

Tercera doctrina, `europea`, ids `eur-{tier}-{categoría}`, para **Brasil y Canadá**. Investigado el
2026-12-21. Lista acordada con el usuario. Datos y motor escritos; dibujos propios, tanques y cazas (7 de 52).

Criterio: europeo de verdad, y si Brasil o Canadá lo tienen o lo han elegido, ese gana.
**B** = lo usa, lo usó o lo ha elegido Brasil. **C** = lo mismo, Canadá. **\*** = proyecto que aún
no existe en servicio, como ya pasa con el Shtorm y el Lider en la oriental.

## Estado y pendientes

Decidido: IRIS-T SLM en el tier 2, submarino Suffren, tanque Leclerc XLR y Tempest incluido.

Hecho: las 52 fichas, sus armas y cargas, los misiles de barco, el motor abierto a tres ramas
(`prefijo()` en `doctrines-data.js`), Brasil y Canadá asignados, y las pruebas ampliadas.

**Equilibrio** (2026-12-21). La europea mezcla por arma, no a medias en todas: tanque y artillería a
la occidental; motorizada, helicóptero y dron con aguante oriental. Un punto intermedio en cada arma
no funciona, porque el redondeo a enteros se come medio punto de ataque: la artillería se quedaba en
16 contra infantería (las otras, 17) y el tanque en 14 contra tanque (occidental, 15).

| La europea gana a | T1 | T2 | T3 |
|---|---|---|---|
| Occidental, ejército mixto | 55 % | 53 % | 59 % |
| Oriental, ejército mixto | 56 % | 52 % | 66 % |
| Occidental, flota | 37 % | 38 % | 36 % |
| Oriental, flota | 61 % | 72 % | 61 % |

En el mar sobraba el +1 contra submarinos en destructor y corbeta: ahora solo lo lleva la fragata.
La flota occidental ya ganaba el 74-78 % a la oriental, y la europea queda entre las dos.

**Probada en el navegador** con Brasil: ficha, panel de misiles del Type 45, salva de Exocet y una
batalla dirigida entera. Dos semanas simuladas con bots: Brasil y Canadá solo reclutan europeas.

Pendiente, en este orden:

1. **Dibujos**, con la skill `redibujar-unidades`: hechos los tanques y los cazas, con el Tempest
   (`tanques_eur.py` y `cazas_eur.py`); faltan el resto de tierra y aire, y los barcos. Al terminar cada uno se añade su id a `EUR_DIBUJADAS`
   (`js/data/sprites.js`); hasta entonces sale el dibujo occidental del mismo puesto.
2. Modelos de barco que giran (`tools/barcos-360.py`) y quitar el préstamo de `DE_LAMINA` en `sala.js`.
3. Dibujos de los misiles europeos: hoy todos son prestados.
4. Poner al día `UNITS.md`, `NAVAL.md`, `AIR-COMBAT.md`, `MISSILES.md`, `GDD.md`, `ARTE.md` y `ROADMAP.md`.

Decisión abierta: el Visby sueco sigue en la rama occidental.

## Unidades: 52

| Categoría | T1 Años 80 | T2 Años 2000 | T3 Ultra-moderno |
|---|---|---|---|
| Infantería | FAMAS | G36 | HK416 |
| Motorizada | Marder 1A3 | VBCI | Puma |
| Tanque | Leopard 1A5 **B** | Leopard 2A6 **C** | Leclerc XLR |
| Cazatanques | Jaguar 1 (HOT) | VAB Méphisto (HOT) | Centauro II **B** |
| Artillería | AMX-30 AuF1 | PzH 2000 | RCH 155 |
| Antiaéreo | Gepard **B** | IRIS-T SLM | SAMP/T NG **B** (negociándolo) |
| Caza | Mirage 2000C **B** | Rafale M | Gripen E **B** |
| Bombardero | Avro Vulcan B.2 | Tornado GR4 | Dron furtivo del Rafale F5 * |
| Helicóptero | Bo 105 PAH-1 | Tiger HAD | Tiger Mk III * |
| Dron | CL-289 **C** | Sperwer **C** | Eurodrone * |
| Corbeta | A69 D'Estienne d'Orves | K130 Braunschweig | Tamandaré **B** |
| Fragata | Type 22 **B** | FREMM Aquitaine | FDI Amiral Ronarc'h |
| Destructor | Type 42 Sheffield | Type 45 Daring | River **C** * (casco del Type 26 británico) |
| Submarino | Rubis | Scorpène / Riachuelo **B** | Suffren |
| Portaviones | Foch / São Paulo **B** | Charles de Gaulle | France Libre * |
| Transporte | Ouragan | Foudre / Bahia **B** | Mistral |

Fuera de la rejilla: **GCAP Tempest \*** (caza furtivo, el equivalente al F-35), **Merlin Crowsnest**
(radar volador embarcado), **NH90 NFH** (antisubmarino) y **clase Berlin** (suministros; la Protecteur
canadiense sale de ella).

## Armas

| Papel | Europea | Equivale a |
|---|---|---|
| Crucero contra tierra | MdCN, más de 1.000 km | Tomahawk / Kalibr |
| Antibuque de barco | Exocet MM40 Block 3, unos 200 km (la 3c, 250) | Harpoon (450 km en el juego) / Kh-35 |
| Antibuque de avión | Exocet AM39 (Rafale) | Harpoon / Kh-31A |
| Crucero de avión | Storm Shadow / SCALP, más de 250 km | JASSM / Kh-101 |
| Aire-aire de radar | Super 530D (T1), MICA (T2), Meteor (T3) | Sparrow, AMRAAM / R-27, R-77 |
| Aire-aire de calor | Magic 2 (T1), MICA IR (T2), IRIS-T (T3) | Sidewinder / R-73 |
| Aire-suelo | AS-30L, Brimstone, AASM Hammer | Maverick, JDAM / Kh-25, KAB |
| Antirradar | ALARM (Tornado) | HARM / Kh-31P |
| Anticarro de helicóptero | HOT, Spike ER | TOW, Hellfire / Shturm, Ataka |
| Torpedo | MU90 | Mk 54 / APR-2 |
| Antiaéreo naval | Aster 15 y 30, Sea Ceptor | SM-2 / Redut |
| Cohetes | ASTROS II **B** | HIMARS / Smerch |

Celdas publicadas: Type 45, 48 (solo Aster); FREMM, 16 Aster y 16 MdCN; FDI, 16 en su versión de
serie; Type 26, 24 Mk 41 además de las de Sea Ceptor.

## Carácter (a medir con los bancos antes de fijarlo)

- **A favor**: el mejor aire-aire de largo alcance (Meteor), buen antiaéreo y tropa más rápida.
- **En contra**: ningún bombardero pesado desde el Vulcan, portaviones con menos aviones y menos
  misiles de crucero por barco. El alcance menor del Exocet pide acercarse.
- Mismos costes que las otras dos ramas, como hasta ahora.
- Paleta: camuflaje OTAN de tres tonos (verde, marrón y negro), para no confundirla con la arena
  occidental ni el verde ruso.

## Qué cambia al programarla

- El código da por hecho que hay dos ramas ("si no es oriental, es occidental") en `state.js`,
  `ai-naval.js`, `ai-landing.js`, `ship-missiles.js`, `encuentro.js`, `ui/sala.js`,
  `air-combat-data.js` y `missiles-data.js`. Es lo primero que hay que abrir a tres.
- Una partida guardada conserva la rama con la que empezó cada país.
- Los bancos hay que pasarlos a tres enfrentamientos: europea contra cada una de las otras.

## Dudas y fuentes

Sin confirmar en esta búsqueda, viene de conocimiento general: Gepard en Brasil, armas del Vulcan y del
Bo 105, K130, A69, Type 42, Foudre como origen del Bahia, clase Berlin, Crowsnest, NH90 y las
armas aire-aire de los 80. Se comprueba con fotos y fichas antes de dibujar cada uno.
Los alcances publicados del Exocet no coinciden entre fuentes (180, 200 y 250 km).

- Canadá elige el submarino 212CD (julio de 2026) y destructores River: [Wikipedia, Canadian Patrol Submarine](https://en.wikipedia.org/wiki/Canadian_Patrol_Submarine), [Naval News](https://www.navalnews.com/features/2026/10/canada-river-class-destroyer-aegis-mots/)
- Tamandaré en servicio (abril de 2026): [Naval News](https://www.navalnews.com/naval-news/2026/04/brazilian-navy-commissions-its-first-tamandare-class-frigate/)
- Gripen E en Brasil: [Saab](https://www.saab.com/newsroom/stories/2026/march/gripen-e-commences-quick-reaction-alert-for-the-first-time-in-brazil), [Meteor](https://www.flightglobal.com/fixed-wing/brazil-test-fires-meteor-beyond-visual-range-missiles-from-gripen-e/165545.article). Canadá lo estudia: [Army Recognition](https://www.armyrecognition.com/news/aerospace-news/2026/canada-140-fighter-jet-fleet-f35-gripen)
- Mirage 2000 en Brasil, 2006-2013: [Defense Update](https://defense-update.com/20130808_brazilian-air-force-to-withdraw-mirage-2000-from-service-by-years-end.html)
- Leopard 1A5 y Centauro II en Brasil: [Army Recognition](https://www.armyrecognition.com/news/army-news/2026/brazil-returns-first-revitalized-leopard-1a5br-tanks-to-service-for-15-year-life-extension), [vpk.name](https://vpk.name/en/1096361_mobility-and-firepower-brazils-first-upgraded-leopard-1a5-mbt.html). Leopard 2 en Canadá: [TWZ](https://www.twz.com/land/canada-accelerates-armor-plans-to-contend-with-growing-threats.md)
- SAMP/T NG: [Army Recognition, Brasil negocia](https://www.armyrecognition.com/news/army-news/2026/brazil-negotiates-samp-t-ng-air-and-missile-defense-system-acquisition-amid-rising-european-demand), [EDR, alcance](https://www.edrmagazine.eu/?p=42061)
- Artillería: [KNDS PzH 2000](https://knds.de/en/systems-products/tracked-vehicles/artillery/pzh-2000), [KNDS RCH 155](https://knds.com/en/rch-155)
- Tiger: [Airbus](https://airbus.com/en/products-services/helicopters/military-helicopters/tiger/tiger-missions). Drones: [CL-289](https://www.army-technology.com/projects/cl289/), [Sperwer](https://Www.Wikipedia.org/wiki/Sperwer_II), [Eurodrone](https://thedefensepost.com/2025/10/22/eurodrone-critical-design-reviewe/amp/)
- El caza francoalemán se canceló en junio de 2026; el Tempest sigue, con Canadá de observador: [migflug](https://migflug.com/jetflights/fcas-scaf-is-dead-europe-sixth-gen-fighter-split/), [Wikipedia](https://en.wikipedia.org/wiki/Global_Combat_Air_Programme)
- Dron del Rafale F5: [FlightGlobal](https://flightglobal.com/defence/french-air-force-will-field-operational-ucav-from-2033/160234.article). Tornado: [FlightGlobal](https://flightglobal.com/news/articles/analysis-how-rafs-tornados-made-storming-contribut-456390). Vulcan hasta 1984: [Wikipedia, 50 Squadron](https://en.Wikipedia.com/wiki/No._50_Squadron_RAF)
- Barcos: [Type 45, Naval News](https://www.navalnews.com/naval-news/2026/10/type-45-destroyer-drone-interceptor-launchers/), [FREMM](https://en.Wikipedia.com/wiki/FREMM), [FDI](https://www.navalnews.com/naval-news/2025/11/france-to-double-aster-missile-capacity-on-fdi-frigates/), [Type 26, Royal Navy](https://www.royalnavy.mod.uk/equipment/ships/city-class), [Type 22 en Brasil](https://ukdefencejournal.org.uk/look-british-ships-brazilian-fleet/)
- Submarinos: [Riachuelo](https://www.navalnews.com/naval-news/2025/11/brazil-launches-fourth-scorpene-submarine/), [Suffren](https://www.seaforces.org/marint/French-Navy/Submarine/Barracuda-Suffren-class.htm). Portaviones: [São Paulo](https://en.wikipedia.com/wiki/NAe_S%C3%A3o_Paulo), [France Libre](https://www.seaforces.org/marint/French-Navy/Aircraft-Carrier/PA-NG.htm)
- Misiles: [MdCN](https://thedefensepost.com/2026/12/11/france-orders-next-generation-naval-cruise-missile-with-1000-km-range/), [Exocet, CSIS](https://missilethreat.csis.org/missile/exocet/), [armas del Rafale, Dassault](https://www.dassault-aviation.com/en/defense/rafale/a-full-range-of-advanced-weapons)

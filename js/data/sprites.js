// Manifiesto de sprites ilustrados (SVG) estilo Conflict of Nations.
// - `unidades`: claves EXACTAS de categoria usadas por js/data/units-data.js y naval-data.js.
// - `edificios`: claves identicas a los edificios de js/data/constants.js (puerto, aerobase,
//   industria, reclutamiento, fortaleza).
// - `proyectiles`: municiones de apoyo/ataque.
// Los SVG usan clases CSS (.base/.shade/.light tintibles; .dark/.metal/.glass fijas) para que
// el motor aplique tinte por pais. Ver docs/ARTE.md.

export const SPRITES = {
  unidades: {
    infanteria: "assets/sprites/infanteria.svg",
    motorizada: "assets/sprites/motorizada.svg",
    mbt: "assets/sprites/mbt.svg",
    cazatanques: "assets/sprites/cazatanques.svg",
    artilleria: "assets/sprites/artilleria.svg",
    antiaereo: "assets/sprites/antiaereo.svg",
    caza: "assets/sprites/caza.svg",
    bombardero: "assets/sprites/bombardero.svg",
    helicoptero: "assets/sprites/helicoptero.svg",
    drone: "assets/sprites/drone.svg",
    corbeta: "assets/sprites/corbeta.svg",
    fragata: "assets/sprites/fragata.svg",
    destructor: "assets/sprites/destructor.svg",
    submarino: "assets/sprites/submarino.svg",
    portaviones: "assets/sprites/portaviones.svg",
    transporte: "assets/sprites/transporte.svg",
  },
  edificios: {
    puerto: "assets/sprites/b-puerto.svg",
    aerobase: "assets/sprites/b-aerobase.svg",
    industria: "assets/sprites/b-industria.svg",
    reclutamiento: "assets/sprites/b-reclutamiento.svg",
    fortaleza: "assets/sprites/b-fortaleza.svg",
  },
  // Sprite POR VARIANTE: cada unidad con el arte de su vehículo real
  // (F-16A, M1 Abrams, Arleigh Burke...). Si el archivo aún no existe, el
  // sprite-cache hace fallback al sprite de la categoría.
  variantes: {
    "occ-1-infanteria": "assets/sprites/v-occ-1-infanteria.svg",
    "occ-2-infanteria": "assets/sprites/v-occ-2-infanteria.svg",
    "occ-3-infanteria": "assets/sprites/v-occ-3-infanteria.svg",
    "ori-1-infanteria": "assets/sprites/v-ori-1-infanteria.svg",
    "ori-2-infanteria": "assets/sprites/v-ori-2-infanteria.svg",
    "ori-3-infanteria": "assets/sprites/v-ori-3-infanteria.svg",
    "occ-1-motorizada": "assets/sprites/v-occ-1-motorizada.svg",
    "occ-2-motorizada": "assets/sprites/v-occ-2-motorizada.svg",
    "occ-3-motorizada": "assets/sprites/v-occ-3-motorizada.svg",
    "ori-1-motorizada": "assets/sprites/v-ori-1-motorizada.svg",
    "ori-2-motorizada": "assets/sprites/v-ori-2-motorizada.svg",
    "ori-3-motorizada": "assets/sprites/v-ori-3-motorizada.svg",
    "occ-1-mbt": "assets/sprites/v-occ-1-mbt.svg",
    "occ-2-mbt": "assets/sprites/v-occ-2-mbt.svg",
    "occ-3-mbt": "assets/sprites/v-occ-3-mbt.svg",
    "ori-1-mbt": "assets/sprites/v-ori-1-mbt.svg",
    "ori-2-mbt": "assets/sprites/v-ori-2-mbt.svg",
    "ori-3-mbt": "assets/sprites/v-ori-3-mbt.svg",
    "occ-1-cazatanques": "assets/sprites/v-occ-1-cazatanques.svg",
    "occ-2-cazatanques": "assets/sprites/v-occ-2-cazatanques.svg",
    "occ-3-cazatanques": "assets/sprites/v-occ-3-cazatanques.svg",
    "ori-1-cazatanques": "assets/sprites/v-ori-1-cazatanques.svg",
    "ori-2-cazatanques": "assets/sprites/v-ori-2-cazatanques.svg",
    "ori-3-cazatanques": "assets/sprites/v-ori-3-cazatanques.svg",
    "occ-1-artilleria": "assets/sprites/v-occ-1-artilleria.svg",
    "occ-2-artilleria": "assets/sprites/v-occ-2-artilleria.svg",
    "occ-3-artilleria": "assets/sprites/v-occ-3-artilleria.svg",
    "ori-1-artilleria": "assets/sprites/v-ori-1-artilleria.svg",
    "ori-2-artilleria": "assets/sprites/v-ori-2-artilleria.svg",
    "ori-3-artilleria": "assets/sprites/v-ori-3-artilleria.svg",
    "occ-1-antiaereo": "assets/sprites/v-occ-1-antiaereo.svg",
    "occ-2-antiaereo": "assets/sprites/v-occ-2-antiaereo.svg",
    "occ-3-antiaereo": "assets/sprites/v-occ-3-antiaereo.svg",
    "ori-1-antiaereo": "assets/sprites/v-ori-1-antiaereo.svg",
    "ori-2-antiaereo": "assets/sprites/v-ori-2-antiaereo.svg",
    "ori-3-antiaereo": "assets/sprites/v-ori-3-antiaereo.svg",
    "occ-1-caza": "assets/sprites/v-occ-1-caza.svg",
    "occ-2-caza": "assets/sprites/v-occ-2-caza.svg",
    "occ-3-caza": "assets/sprites/v-occ-3-caza.svg",
    "occ-3-caza-f35": "assets/sprites/v-occ-3-caza-f35.svg",
    "ori-1-caza": "assets/sprites/v-ori-1-caza.svg",
    "ori-2-caza": "assets/sprites/v-ori-2-caza.svg",
    "ori-3-caza": "assets/sprites/v-ori-3-caza.svg",
    "occ-1-bombardero": "assets/sprites/v-occ-1-bombardero.svg",
    "occ-2-bombardero": "assets/sprites/v-occ-2-bombardero.svg",
    "occ-3-bombardero": "assets/sprites/v-occ-3-bombardero.svg",
    "ori-1-bombardero": "assets/sprites/v-ori-1-bombardero.svg",
    "ori-2-bombardero": "assets/sprites/v-ori-2-bombardero.svg",
    "ori-3-bombardero": "assets/sprites/v-ori-3-bombardero.svg",
    "occ-1-helicoptero": "assets/sprites/v-occ-1-helicoptero.svg",
    "occ-2-helicoptero": "assets/sprites/v-occ-2-helicoptero.svg",
    "occ-3-helicoptero": "assets/sprites/v-occ-3-helicoptero.svg",
    "ori-1-helicoptero": "assets/sprites/v-ori-1-helicoptero.svg",
    "ori-2-helicoptero": "assets/sprites/v-ori-2-helicoptero.svg",
    "ori-3-helicoptero": "assets/sprites/v-ori-3-helicoptero.svg",
    "occ-1-drone": "assets/sprites/v-occ-1-drone.svg",
    "occ-2-drone": "assets/sprites/v-occ-2-drone.svg",
    "occ-3-drone": "assets/sprites/v-occ-3-drone.svg",
    "occ-3-drone-rq190": "assets/sprites/v-occ-3-drone-rq190.svg",
    "ori-1-drone": "assets/sprites/v-ori-1-drone.svg",
    "ori-2-drone": "assets/sprites/v-ori-2-drone.svg",
    "ori-3-drone": "assets/sprites/v-ori-3-drone.svg",
    "occ-2-awacs": "assets/sprites/v-occ-2-awacs.svg",
    "ori-2-awacs": "assets/sprites/v-ori-2-awacs.svg",
    "occ-2-helicoptero-asw": "assets/sprites/v-occ-2-helicoptero-asw.svg",
    "ori-2-helicoptero-asw": "assets/sprites/v-ori-2-helicoptero-asw.svg",
    "occ-1-corbeta": "assets/sprites/v-occ-1-corbeta.svg",
    "occ-1-fragata": "assets/sprites/v-occ-1-fragata.svg",
    "occ-1-destructor": "assets/sprites/v-occ-1-destructor.svg",
    "occ-1-submarino": "assets/sprites/v-occ-1-submarino.svg",
    "occ-1-portaviones": "assets/sprites/v-occ-1-portaviones.svg",
    "occ-1-transporte": "assets/sprites/v-occ-1-transporte.svg",
    "occ-2-corbeta": "assets/sprites/v-occ-2-corbeta.svg",
    "occ-2-fragata": "assets/sprites/v-occ-2-fragata.svg",
    "occ-2-destructor": "assets/sprites/v-occ-2-destructor.svg",
    "occ-2-submarino": "assets/sprites/v-occ-2-submarino.svg",
    "occ-2-portaviones": "assets/sprites/v-occ-2-portaviones.svg",
    "occ-2-transporte": "assets/sprites/v-occ-2-transporte.svg",
    "occ-2-suministro": "assets/sprites/v-occ-2-suministro.svg",
    "occ-3-corbeta": "assets/sprites/v-occ-3-corbeta.svg",
    "occ-3-fragata": "assets/sprites/v-occ-3-fragata.svg",
    "occ-3-destructor": "assets/sprites/v-occ-3-destructor.svg",
    "occ-3-submarino": "assets/sprites/v-occ-3-submarino.svg",
    "occ-3-portaviones": "assets/sprites/v-occ-3-portaviones.svg",
    "occ-3-transporte": "assets/sprites/v-occ-3-transporte.svg",
    "ori-1-corbeta": "assets/sprites/v-ori-1-corbeta.svg",
    "ori-1-fragata": "assets/sprites/v-ori-1-fragata.svg",
    "ori-1-destructor": "assets/sprites/v-ori-1-destructor.svg",
    "ori-1-submarino": "assets/sprites/v-ori-1-submarino.svg",
    "ori-1-portaviones": "assets/sprites/v-ori-1-portaviones.svg",
    "ori-1-transporte": "assets/sprites/v-ori-1-transporte.svg",
    "ori-2-corbeta": "assets/sprites/v-ori-2-corbeta.svg",
    "ori-2-fragata": "assets/sprites/v-ori-2-fragata.svg",
    "ori-2-destructor": "assets/sprites/v-ori-2-destructor.svg",
    "ori-2-submarino": "assets/sprites/v-ori-2-submarino.svg",
    "ori-2-portaviones": "assets/sprites/v-ori-2-portaviones.svg",
    "ori-2-transporte": "assets/sprites/v-ori-2-transporte.svg",
    "ori-2-suministro": "assets/sprites/v-ori-2-suministro.svg",
    "ori-3-corbeta": "assets/sprites/v-ori-3-corbeta.svg",
    "ori-3-fragata": "assets/sprites/v-ori-3-fragata.svg",
    "ori-3-destructor": "assets/sprites/v-ori-3-destructor.svg",
    "ori-3-submarino": "assets/sprites/v-ori-3-submarino.svg",
    "ori-3-portaviones": "assets/sprites/v-ori-3-portaviones.svg",
    "ori-3-transporte": "assets/sprites/v-ori-3-transporte.svg",
  },
  // Proyectiles EN VUELO. La clave es el id del arma (missiles-data.js o
  // air-combat-data.js). CONVENCIÓN: morro hacia ARRIBA (norte), igual que los
  // sprites de avión — el render los gira al rumbo.
  // UN ARCHIVO POR ARMA: `m-<id>.svg`, siempre. Varios comparten todavia la
  // misma silueta de familia de partida (un TOW nace con el cuerpo del
  // Hellfire), pero cada uno tiene ya su propio archivo con su nombre, asi que
  // mejorar uno NO toca a los demas. Ver docs/SPRITES-MISILES.md para el
  // checklist de cual lleva arte propio y cual sigue heredando.
  proyectiles: {
    // --- aire-aire infrarrojo occidental ---
    aim9: "assets/sprites/m-aim9.svg",   // AIM-9L Sidewinder
    aim9x: "assets/sprites/m-aim9x.svg", // AIM-9X Sidewinder
    // --- aire-aire infrarrojo oriental ---
    r60: "assets/sprites/m-r60.svg", // R-60 Aphid
    r73: "assets/sprites/m-r73.svg", // R-73 Archer
    // --- MANPADS ---
    stinger: "assets/sprites/m-stinger.svg", // AIM-92 Stinger
    igla: "assets/sprites/m-igla.svg",       // Igla-V
    // --- aire-aire de radar semiactivo ---
    aim7: "assets/sprites/m-aim7.svg", // AIM-7M Sparrow
    r23: "assets/sprites/m-r23.svg",   // R-23 Apex
    r27: "assets/sprites/m-r27.svg",   // R-27 Alamo
    // --- aire-aire de radar activo ---
    aim120: "assets/sprites/m-aim120.svg", // AIM-120C AMRAAM
    r77: "assets/sprites/m-r77.svg",       // R-77 Adder
    // --- aire-suelo pesado ---
    agm65: "assets/sprites/m-agm65.svg", // AGM-65 Maverick
    kh25: "assets/sprites/m-kh25.svg",   // Kh-25ML
    // --- antirradar ---
    agm88: "assets/sprites/m-agm88.svg", // AGM-88 HARM
    kh31p: "assets/sprites/m-kh31p.svg", // Kh-31P
    // --- generador misiles_resto.py: antibuque, crucero, antiaéreos, obuses, flechas y torpedos.
    //     Quién dispara cada uno, en disparos-data.js ---
    jsm: "assets/sprites/m-jsm.svg",
    lrasm: "assets/sprites/m-lrasm.svg",
    kh31a: "assets/sprites/m-kh31a.svg",
    kh35: "assets/sprites/m-kh35.svg",
    nsm: "assets/sprites/m-nsm.svg",
    kalibrAb: "assets/sprites/m-kalibrAb.svg",
    asroc: "assets/sprites/m-asroc.svg",
    kalibrAs: "assets/sprites/m-kalibrAs.svg",
    kalibr: "assets/sprites/m-kalibr.svg",
    kh101: "assets/sprites/m-kh101.svg",
    smerch: "assets/sprites/m-smerch.svg",
    rim7: "assets/sprites/m-rim7.svg",
    essm: "assets/sprites/m-essm.svg",
    sm1: "assets/sprites/m-sm1.svg",
    sm2: "assets/sprites/m-sm2.svg",
    ram: "assets/sprites/m-ram.svg",
    pac2: "assets/sprites/m-pac2.svg",
    pac3: "assets/sprites/m-pac3.svg",
    v600: "assets/sprites/m-v600.svg",
    osa: "assets/sprites/m-osa.svg",
    v611: "assets/sprites/m-v611.svg",
    kinzhal: "assets/sprites/m-kinzhal.svg",
    redut: "assets/sprites/m-redut.svg",
    s300f: "assets/sprites/m-s300f.svg",
    s400: "assets/sprites/m-s400.svg",
    buk: "assets/sprites/m-buk.svg",
    seadart: "assets/sprites/m-seadart.svg",
    seawolf: "assets/sprites/m-seawolf.svg",
    crotale: "assets/sprites/m-crotale.svg",
    camm: "assets/sprites/m-camm.svg",
    irisslm: "assets/sprites/m-irisslm.svg",
    aster15: "assets/sprites/m-aster15.svg",
    m107: "assets/sprites/m-m107.svg",
    m795: "assets/sprites/m-m795.svg",
    xm1113: "assets/sprites/m-xm1113.svg",
    of462: "assets/sprites/m-of462.svg",
    of45: "assets/sprites/m-of45.svg",
    krasnopol: "assets/sprites/m-krasnopol.svg",
    oef1: "assets/sprites/m-oef1.svg",
    dm121: "assets/sprites/m-dm121.svg",
    vulcano: "assets/sprites/m-vulcano.svg",
    m735: "assets/sprites/m-m735.svg",
    m833: "assets/sprites/m-m833.svg",
    m829a4: "assets/sprites/m-m829a4.svg",
    "3bm6": "assets/sprites/m-3bm6.svg",
    "3bm42": "assets/sprites/m-3bm42.svg",
    "3bm60": "assets/sprites/m-3bm60.svg",
    dm23: "assets/sprites/m-dm23.svg",
    dm53: "assets/sprites/m-dm53.svg",
    shard: "assets/sprites/m-shard.svg",
    konkurs: "assets/sprites/m-konkurs.svg",
    kornet: "assets/sprites/m-kornet.svg",
    mk48: "assets/sprites/m-mk48.svg",
    t5365: "assets/sprites/m-t5365.svg",
    ugst: "assets/sprites/m-ugst.svg",
    f17: "assets/sprites/m-f17.svg",
    f21: "assets/sprites/m-f21.svg",
    paket: "assets/sprites/m-paket.svg",
    // --- europeos: generador misiles_eur.py de la skill redibujar-unidades ---
    magic2: "assets/sprites/m-magic2.svg",
    super530: "assets/sprites/m-super530.svg",
    mica: "assets/sprites/m-mica.svg",
    meteor: "assets/sprites/m-meteor.svg",
    irist: "assets/sprites/m-irist.svg",
    mistral: "assets/sprites/m-mistral.svg",
    bomba: "assets/sprites/m-bomba.svg",
    paveway: "assets/sprites/m-paveway.svg",
    hammer: "assets/sprites/m-hammer.svg",
    brimstone: "assets/sprites/m-brimstone.svg",
    alarm: "assets/sprites/m-alarm.svg",
    hot: "assets/sprites/m-hot.svg",
    spike: "assets/sprites/m-spike.svg",
    mu90: "assets/sprites/m-mu90.svg",
    am39: "assets/sprites/m-am39.svg",
    rbs15: "assets/sprites/m-rbs15.svg",
    exocet: "assets/sprites/m-exocet.svg",
    aster: "assets/sprites/m-aster.svg", // el que sale a defender: no es un arma del arsenal
    // Armas que comparten id con las otras ramas y tienen dibujo europeo (ver proyectilDe)
    "eur-tomahawk": "assets/sprites/m-mdcn.svg",
    "eur-jassm": "assets/sprites/m-stormshadow.svg",
    "eur-mlrs": "assets/sprites/m-astros.svg",
    // --- bombas guiadas ---
    gbu: "assets/sprites/m-gbu.svg", // GBU-31 JDAM
    kab: "assets/sprites/m-kab.svg", // KAB-500S
    // --- anticarro ligero de helicoptero ---
    hellfireL: "assets/sprites/m-hellfireL.svg", // AGM-114 Hellfire
    tow: "assets/sprites/m-tow.svg",             // BGM-71 TOW
    ataka: "assets/sprites/m-ataka.svg",         // 9M120 Ataka
    shturm: "assets/sprites/m-shturm.svg",       // 9M114 Shturm
    // --- torpedos de helicóptero ---
    mk54: "assets/sprites/m-mk54.svg", // Mk 54
    apr2: "assets/sprites/m-apr2.svg", // APR-2
    // --- crucero ---
    tomahawk: "assets/sprites/m-tomahawk.svg", // BGM-109 Tomahawk
    harpoon: "assets/sprites/m-harpoon.svg",   // Harpoon
    jassm: "assets/sprites/m-jassm.svg",       // Crucero de bombardero
    // --- cohete de saturacion ---
    mlrs: "assets/sprites/m-mlrs.svg", // Salva MLRS
  },
  // Grados a corregir para los que no siguen la convencion de morro al norte.
  // Solo el Tomahawk: se dibujo apuntando a la derecha antes de que existiera
  // la regla. Sus copias (Harpoon, JASSM) nacen ya rotadas al norte.
  rotProyectil: { tomahawk: -90 },
  // Explosiones, una por clase de arma (claseDe en disparos-data.js): un fotograma que el
  // render escala y desvanece. Generador explosiones.py
  efectos: {
    aire: "assets/sprites/fx-aire.svg",
    obus: "assets/sprites/fx-obus.svg",
    flecha: "assets/sprites/fx-flecha.svg",
    anticarro: "assets/sprites/fx-anticarro.svg",
    bomba: "assets/sprites/fx-bomba.svg",
    crucero: "assets/sprites/fx-crucero.svg",
    barco: "assets/sprites/fx-barco.svg",
    torpedo: "assets/sprites/fx-torpedo.svg",
    agua: "assets/sprites/fx-agua.svg",
    antirradar: "assets/sprites/fx-antirradar.svg",
  },
};

// Rama europea: las que ya tienen dibujo propio, y las demás con el de la occidental
// del mismo puesto hasta que les toque (docs/EUROPA.md §Dibujos).
const EUR_DIBUJADAS = new Set([ // cada una con su archivo v-<id>.svg ya hecho
  "eur-1-mbt", "eur-2-mbt", "eur-3-mbt",
  "eur-1-caza", "eur-2-caza", "eur-3-caza", "eur-3-caza-tempest",
  "eur-1-infanteria", "eur-2-infanteria", "eur-3-infanteria",
  "eur-1-motorizada", "eur-2-motorizada", "eur-3-motorizada",
  "eur-1-cazatanques", "eur-2-cazatanques", "eur-3-cazatanques",
  "eur-1-artilleria", "eur-2-artilleria", "eur-3-artilleria",
  "eur-1-antiaereo", "eur-2-antiaereo", "eur-3-antiaereo",
  "eur-1-bombardero", "eur-2-bombardero", "eur-3-bombardero",
  "eur-1-helicoptero", "eur-2-helicoptero", "eur-3-helicoptero",
  "eur-1-drone", "eur-2-drone", "eur-3-drone",
  "eur-1-corbeta", "eur-2-corbeta", "eur-3-corbeta",
  "eur-1-fragata", "eur-2-fragata", "eur-3-fragata",
  "eur-1-destructor", "eur-2-destructor", "eur-3-destructor",
  "eur-1-submarino", "eur-2-submarino", "eur-3-submarino",
  "eur-1-portaviones", "eur-2-portaviones", "eur-3-portaviones",
  "eur-1-transporte", "eur-2-transporte", "eur-3-transporte",
  "eur-2-helicoptero-asw", "eur-2-awacs", "eur-2-suministro",
]);
for (const [id, ruta] of Object.entries(SPRITES.variantes)) {
  if (!id.startsWith("occ-")) continue;
  const eur = id.replace("occ-", "eur-");
  SPRITES.variantes[eur] = EUR_DIBUJADAS.has(eur) ? `assets/sprites/v-${eur}.svg` : ruta;
}
SPRITES.variantes["eur-3-caza-tempest"] = EUR_DIBUJADAS.has("eur-3-caza-tempest") ? "assets/sprites/v-eur-3-caza-tempest.svg" : SPRITES.variantes["occ-3-caza-f35"];

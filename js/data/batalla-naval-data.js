// Reglas de batalla naval (docs/NAVAL.md §Batalla). Aquí solo hay cifras: quien
// quiera retocar el equilibrio lo hace en este archivo y vuelve a pasar
// `node tools/bench-batalla-naval.mjs`, que enfrenta flotas con el motor de verdad.

// Minutos que tarda un barco en volver a tener sus antiaéreos libres. Lo que llega
// dentro de la misma ventana se reparte los mismos tiros (SAM_CANALES): por eso una
// salva junta satura y las tandas sueltas no.
export const VENTANA_MIN = 30;

// Probabilidad de que una escolta se coma el misil que iba al portaviones (o al de
// suministros, o al transporte), según cómo navegue el grupo.
export const TAPAN = { cerrada: 0.7, abierta: 0.35 };

// Formación abierta: las escoltas ven y oyen más lejos, pero no todas llegan a cubrir
// el centro, y cada barco para un misil menos por ventana.
export const ABIERTA_SENSORES = 1.25;

// Con el radar encendido, los barcos enemigos te oyen a esta distancia (× tu alcance)
export const RADAR_DELATA = 1.5;

// Cazas de guardia: a bordo o patrullando a menos de estos km (de mapa) de la flota,
// cortan el paso al avión que lanza contra ella. Cada escuadrón, tantos por ventana.
export const GUARDIA_KM = 400;
export const GUARDIA_TIROS = 2;

// Submarino que esperaba quieto cuando el enemigo entró en su celda: multiplica su
// golpe durante el primer rato.
export const EMBOSCADA = { cerrada: 2, abierta: 1.3 };
export const EMBOSCADA_MIN = 120;

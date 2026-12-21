// Orquestador del tick de simulación.
import * as C from "../data/constants.js";
import { S, countryVP, log } from "./state.js";
import { economyHour, tickQueues, attritionTick, regenTick, tickResearch } from "./economy.js";
import { tickMovement, tickAirPatrol, tickHunt, tickBoard, tickJoin } from "./movement.js";
import { tickStanding, patrolAutoFire } from "./standing.js";
import { tickCombat } from "./combat.js";
import { tickMissiles } from "./missiles.js";
import { tickRearm, guardiaAntisubmarina } from "./air-combat.js";
import { aiTickAll } from "./ai.js";
import { pruneFormations } from "./formations.js";
import { tickScenario, scenarioOf } from "./scenario.js";

// `dtOverride` (minutos de juego) lo usa la recuperación offline para avanzar a
// pasos grandes: replicar una noche entera al ritmo de simulación serían cientos
// de miles de ticks. El resto del motor no lo pasa nunca y se comporta igual.
export function tick(state, dtOverride) {
  if (state.gameOver) return;
  const dt = dtOverride ?? C.MINUTES_PER_TICK_BASE * (state.speed || 0);
  if (dt <= 0) return;

  const prevHour = Math.floor(state.time / 60);
  const prevDay = Math.floor(state.time / 1440);
  const prevAi = Math.floor(state.time / (C.AI_CHECK_HOURS * 60));
  const prevAttr = Math.floor(state.time / (C.ATTRITION_EVERY_H * 60));

  state.time += dt;

  const hours = Math.floor(state.time / 60) - prevHour;
  for (let i = 0; i < Math.min(hours, 4); i++) economyHour(state);
  if (hours > 4) economyHour(state);

  tickQueues(state, dt);
  tickResearch(state, dt);
  tickMovement(state, dt);
  tickAirPatrol(state, dt);
  tickStanding(state, dt); // órdenes permanentes: patrulla en bucle y fuego constante
  tickHunt(state);
  tickBoard(state);
  tickJoin(state); // escoltas que acuden a un portaviones
  tickCombat(state, dt);
  tickMissiles(state, dt);
  tickRearm(state, dt);
  if (state.units.some((u) => u.dead)) {
    state.units = state.units.filter((u) => !u.dead);
    // Las bajas pueden dejar una formación con un solo superviviente: se deshace
    // sola, porque el mapa no debe seguir enseñando un "Batallón" que ya es un
    // camión suelto.
    pruneFormations(state);
  }

  if (Math.floor(state.time / (C.ATTRITION_EVERY_H * 60)) !== prevAttr) {
    attritionTick(state);
    regenTick(state);
  }
  if (state.units.some((u) => u.dead)) state.units = state.units.filter((u) => !u.dead);

  if (Math.floor(state.time / (C.AI_CHECK_HOURS * 60)) !== prevAi) {
    aiTickAll(state);
    // Tus patrullas tiran al mismo ritmo que las de los bots, ni más ni menos.
    patrolAutoFire(state);
    guardiaAntisubmarina(state);
  }

  // Cada escenario trae su propio final; el del continente es de la campaña libre
  if (hours > 0) tickScenario(state);

  const day = Math.floor(state.time / 1440);
  if (day !== prevDay && !state.gameOver) {
    const share = countryVP(state, state.player) / S.totalVP;
    // solo avisar cuando el porcentaje controlado cambia de verdad
    if (state.lastShareLog === undefined || Math.abs(share - state.lastShareLog) > 0.001) {
      state.lastShareLog = share;
      log(state, `Controlas el ${(share * 100).toFixed(1)}% de los puntos de victoria.`, "info");
    }
    if (share >= C.VICTORY_VP_SHARE && !scenarioOf(state)) state.gameOver = { win: true, share };
  }
}

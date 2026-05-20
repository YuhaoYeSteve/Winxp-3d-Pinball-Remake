import Matter from "matter-js";

import { engineDefaults } from "@/game/config/engine-defaults";
import { spaceCadetTuning } from "@/game/config/space-cadet-tuning";
import {
  createInitialGameState,
  reduceGameAction,
  type GameStateAction,
  type GameStateSnapshot,
} from "@/game/gameplay/game-state-machine";
import { createScoreBoard } from "@/game/gameplay/score-board";
import { createPhysicsWorld } from "@/game/physics/world";
import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";
import { buildTable, type BuiltTable } from "@/game/table/table-factory";
import type { Vector2 } from "@/game/types/core";

export interface BallRenderSnapshot {
  id: string;
  position: Vector2;
  velocity: Vector2;
  radius: number;
}

export interface StaticBodyRenderSnapshot {
  id: string;
  kind: "wall" | "lane" | "floor" | "drain" | "ballpath";
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
}

export interface FlipperRenderSnapshot {
  id: string;
  side: "left" | "right";
  position: Vector2;
  angle: number;
  length: number;
  width: number;
  isPressed: boolean;
}

export interface PlungerRenderSnapshot {
  laneId: string;
  pullAmount: number;
  maxPull: number;
}

export interface PathTriggerRenderSnapshot {
  id: string;
  kind: "plunger-exit" | "orbit-entry" | "orbit-return";
  x: number;
  y: number;
  width: number;
  height: number;
  isActive: boolean;
}

export interface BallPathEventSnapshot {
  id: string;
  kind: PathTriggerRenderSnapshot["kind"];
  occurredAtMs: number;
}

export interface ScoreBoardRenderSnapshot {
  score: number;
  balls: number;
  ballsRemaining: number;
  combo: number;
  comboMultiplier: number;
  litTargets: string[];
}

export interface PinballRenderSnapshot {
  game: GameStateSnapshot;
  table: {
    id: string;
    width: number;
    height: number;
  };
  staticBodies: StaticBodyRenderSnapshot[];
  flippers: FlipperRenderSnapshot[];
  ball: BallRenderSnapshot | null;
  plunger: PlungerRenderSnapshot;
  pathTriggers: PathTriggerRenderSnapshot[];
  lastPathEvent: BallPathEventSnapshot | null;
  scoreBoard: ScoreBoardRenderSnapshot;
}

export interface PinballEngine {
  dispatch(action: GameStateAction): void;
  step(deltaMs: number): void;
  getSnapshot(): PinballRenderSnapshot;
  forceBallPositionForTest(position: Vector2): void;
}

interface RuntimeFlipper {
  id: string;
  side: "left" | "right";
  body: Matter.Body;
  length: number;
  width: number;
  isPressed: boolean;
}

export function createPinballEngine(): PinballEngine {
  const table = createSpaceCadetMainTable();
  const physicsWorld = createPhysicsWorld({
    gravity: table.gravity,
    gravityScale: engineDefaults.gravityScale,
  });
  const builtTable = buildTable(physicsWorld, table);
  const scoreBoard = createScoreBoard();
  let state = createInitialGameState();
  let ballBody: Matter.Body | null = null;
  let plungerPullAmount = 0;
  let hasExitedPlungerLane = false;
  let elapsedMs = 0;
  let lastPathEvent: BallPathEventSnapshot | null = null;
  let comboTimeoutAtMs: number | null = null;
  let lastProcessedPathEventId: string | null = null;
  const flippers = builtTable.flippers.map((flipper) => ({
    id: flipper.id,
    side: flipper.side,
    body: flipper.body,
    length: flipper.length,
    width: flipper.width,
    isPressed: false,
  }));

  for (const flipper of flippers) {
    Matter.Body.setAngle(
      flipper.body,
      spaceCadetTuning.flippers[flipper.side].idleAngle
    );
  }

  const resetRulesState = () => {
    scoreBoard.resetTargets();
    scoreBoard.resetCombo();
    comboTimeoutAtMs = null;
    lastProcessedPathEventId = null;
  };

  const spawnBall = () => {
    if (ballBody) {
      Matter.World.remove(physicsWorld.world, ballBody);
    }

    ballBody = Matter.Bodies.circle(
      table.spawn.x,
      table.spawn.y,
      engineDefaults.ballRadius,
      {
        restitution: 0.82,
        friction: 0.02,
        frictionAir: 0.002,
        label: "ball",
      }
    );
    Matter.World.add(physicsWorld.world, ballBody);
    hasExitedPlungerLane = false;
    lastPathEvent = null;
    resetRulesState();
  };

  const reduceAndApplyState = (action: GameStateAction) => {
    const previousPhase = state.phase;
    state = reduceGameAction(state, action);
    scoreBoard.update(state);

    if (action === "startGame" && previousPhase !== state.phase) {
      spawnBall();
    }
  };

  const applyFlipperMotion = (stepMs: number) => {
    for (const flipper of flippers) {
      const tuning = spaceCadetTuning.flippers[flipper.side];
      const targetAngle = flipper.isPressed
        ? tuning.activeAngle
        : tuning.idleAngle;
      const maxStep =
        tuning.angularVelocity * (stepMs / engineDefaults.fixedDeltaMs);
      Matter.Body.setAngle(
        flipper.body,
        moveTowardsAngle(flipper.body.angle, targetAngle, maxStep)
      );
    }
  };

  const isBallInsideRect = (rect: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => {
    if (!ballBody) {
      return false;
    }

    const ballPosition = ballBody.position;

    return (
      ballPosition.x >= rect.x &&
      ballPosition.x <= rect.x + rect.width &&
      ballPosition.y >= rect.y &&
      ballPosition.y <= rect.y + rect.height
    );
  };

  const recordPathEvent = (trigger: BuiltTable["pathTriggers"][number]) => {
    if (lastPathEvent?.id === trigger.id) {
      return;
    }

    lastPathEvent = {
      id: trigger.id,
      kind: trigger.kind,
      occurredAtMs: elapsedMs,
    };
  };

  const processPathEventForRules = (event: BallPathEventSnapshot) => {
    if (lastProcessedPathEventId === event.id) {
      return;
    }
    lastProcessedPathEventId = event.id;

    let basePoints = 0;
    if (event.kind === "plunger-exit") {
      basePoints = spaceCadetTuning.scoring.plungerLaneExit;
    } else if (event.kind === "orbit-entry") {
      basePoints = spaceCadetTuning.scoring.orbitEntry;
    } else if (event.kind === "orbit-return") {
      basePoints = spaceCadetTuning.scoring.orbitReturn;
    }

    const snapshot = scoreBoard.getSnapshot();
    const points = Math.round(basePoints * snapshot.comboMultiplier);
    if (points > 0) {
      scoreBoard.addScore(points);
      state = { ...state, score: state.score + points };
    }

    scoreBoard.lightTarget(event.id);

    if (event.kind === "orbit-entry" || event.kind === "orbit-return") {
      scoreBoard.bumpCombo();
      comboTimeoutAtMs = elapsedMs + spaceCadetTuning.combo.timeoutMs;
    }

    if (event.kind === "plunger-exit") {
      comboTimeoutAtMs = elapsedMs + spaceCadetTuning.combo.timeoutMs;
    }
  };

  const checkComboTimeout = () => {
    if (comboTimeoutAtMs === null) {
      return;
    }
    if (elapsedMs >= comboTimeoutAtMs) {
      scoreBoard.resetCombo();
      comboTimeoutAtMs = null;
    }
  };

  const detectPathTriggers = () => {
    if (!ballBody || state.phase !== "playing") {
      return;
    }

    for (const trigger of builtTable.pathTriggers) {
      if (isBallInsideRect(trigger)) {
        recordPathEvent(trigger);
        return;
      }
    }
  };

  const detectDrain = () => {
    if (!ballBody || state.phase !== "playing") {
      return;
    }

    const drain = builtTable.drainZone;
    const ballPosition = ballBody.position;
    const isInsideDrain =
      ballPosition.x >= drain.x &&
      ballPosition.x <= drain.x + drain.width &&
      ballPosition.y >= drain.y &&
      ballPosition.y <= drain.y + drain.height;

    if (isInsideDrain || ballPosition.y > table.height + engineDefaults.ballRadius) {
      state = reduceGameAction(state, "ball-drained");
      scoreBoard.update(state);
      Matter.World.remove(physicsWorld.world, ballBody);
      ballBody = null;

      if (state.phase === "ball-drained") {
        state = reduceGameAction(state, "startGame");
        scoreBoard.update(state);
        spawnBall();
      }
    }
  };

  const routePlungerLaneExit = () => {
    if (!ballBody || state.phase !== "playing" || hasExitedPlungerLane) {
      return;
    }

    const lane = table.plungerLane;
    const exit = table.ballPaths.plungerExit;
    const ballPosition = ballBody.position;
    const isInPlungerLane =
      ballPosition.x >= lane.x - engineDefaults.ballRadius &&
      ballPosition.x <= lane.x + lane.width + engineDefaults.ballRadius;

    if (
      !isInPlungerLane ||
      ballPosition.y > exit.y + exit.height + engineDefaults.ballRadius
    ) {
      return;
    }

    hasExitedPlungerLane = true;
    recordPathEvent(exit);
    Matter.Body.setPosition(ballBody, {
      x: exit.x - engineDefaults.ballRadius,
      y: exit.y + exit.height / 2,
    });
    Matter.Body.setVelocity(ballBody, spaceCadetTuning.plunger.laneExitVelocity);
  };

  const stageBallForServing = () => {
    if (!ballBody || state.phase !== "serving") {
      return;
    }

    Matter.Body.setPosition(ballBody, table.spawn);
    Matter.Body.setVelocity(ballBody, { x: 0, y: 0 });
  };

  const updatePhysics = (deltaMs: number) => {
    let remainingMs = deltaMs;

    while (remainingMs > 0) {
      const stepMs = Math.min(remainingMs, engineDefaults.fixedDeltaMs);
      applyFlipperMotion(stepMs);

      if (state.phase !== "playing") {
        stageBallForServing();
        remainingMs -= stepMs;
        continue;
      }

      Matter.Engine.update(physicsWorld.engine, stepMs);
      elapsedMs += stepMs;
      detectPathTriggers();
      routePlungerLaneExit();
      checkComboTimeout();
      if (lastPathEvent) {
        processPathEventForRules(lastPathEvent);
      }
      remainingMs -= stepMs;
    }
  };

  return {
    dispatch(action) {
      if (action === "leftFlipperPressed" || action === "leftFlipperReleased") {
        const flipper = flippers.find((candidate) => candidate.side === "left");
        if (flipper) {
          flipper.isPressed = action === "leftFlipperPressed";
        }
        return;
      }

      if (action === "rightFlipperPressed" || action === "rightFlipperReleased") {
        const flipper = flippers.find((candidate) => candidate.side === "right");
        if (flipper) {
          flipper.isPressed = action === "rightFlipperPressed";
        }
        return;
      }

      if (action === "plungerPullStart") {
        plungerPullAmount = spaceCadetTuning.plunger.maxPull;
        return;
      }

      if (action === "plungerRelease") {
        if (state.phase === "serving" && ballBody && plungerPullAmount > 0) {
          Matter.Body.setVelocity(ballBody, {
            x: 0,
            y: -plungerPullAmount * spaceCadetTuning.plunger.launchForce,
          });
          state = { ...state, phase: "playing" };
        }
        plungerPullAmount = 0;
        return;
      }

      reduceAndApplyState(action);
    },
    step(deltaMs) {
      updatePhysics(deltaMs);
      detectPathTriggers();
      detectDrain();
    },
    getSnapshot() {
      return createRenderSnapshot(
        state,
        table,
        builtTable,
        flippers,
        ballBody,
        plungerPullAmount,
        lastPathEvent,
        scoreBoard.getSnapshot()
      );
    },
    forceBallPositionForTest(position) {
      if (!ballBody) {
        throw new Error("Cannot force ball position before a ball is spawned");
      }

      Matter.Body.setPosition(ballBody, position);
      Matter.Body.setVelocity(ballBody, { x: 0, y: 0 });
    },
  };
}

function moveTowardsAngle(current: number, target: number, maxStep: number): number {
  const difference = target - current;

  if (Math.abs(difference) <= maxStep) {
    return target;
  }

  return current + Math.sign(difference) * maxStep;
}

function createRenderSnapshot(
  state: GameStateSnapshot,
  table: ReturnType<typeof createSpaceCadetMainTable>,
  builtTable: BuiltTable,
  flippers: RuntimeFlipper[],
  ballBody: Matter.Body | null,
  plungerPullAmount: number,
  lastPathEvent: BallPathEventSnapshot | null,
  scoreBoard: ScoreBoardRenderSnapshot
): PinballRenderSnapshot {
  return {
    game: { ...state },
    table: {
      id: table.id,
      width: table.width,
      height: table.height,
    },
    staticBodies: builtTable.staticBodies.map((body) => ({ ...body })),
    flippers: flippers.map((flipper) => ({
      id: flipper.id,
      side: flipper.side,
      position: { ...flipper.body.position },
      angle: flipper.body.angle,
      length: flipper.length,
      width: flipper.width,
      isPressed: flipper.isPressed,
    })),
    ball: ballBody
      ? {
          id: "ball",
          position: { ...ballBody.position },
          velocity: { ...ballBody.velocity },
          radius: engineDefaults.ballRadius,
        }
      : null,
    plunger: {
      laneId: table.plungerLane.id,
      pullAmount: plungerPullAmount,
      maxPull: spaceCadetTuning.plunger.maxPull,
    },
    pathTriggers: builtTable.pathTriggers.map((trigger) => ({
      ...trigger,
      isActive: lastPathEvent?.id === trigger.id,
    })),
    lastPathEvent: lastPathEvent ? { ...lastPathEvent } : null,
    scoreBoard,
  };
}

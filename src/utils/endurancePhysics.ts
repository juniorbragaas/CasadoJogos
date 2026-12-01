import {
  EnduranceDifficulty,
  EnduranceGearLabel,
  EnduranceModalitySpec,
  EnduranceRaceRecord,
  EnduranceWeatherId,
} from '../types/enduranceTypes';
import {
  ENDURANCE_PAINT_COLORS,
  ENDURANCE_WEATHER_META,
} from './enduranceCatalog';

const GRAVITY = 9.81;

export interface CentripetalPhysicsInput {
  massKg: number;
  speedKmh: number;
  curveStrength: number; // signed curvature (-1.8 .. +1.8), 0 = straight
  weather: EnduranceWeatherId;
  handlingRating: number; // 1..100
  isAquatic: boolean;
  steerInput: number; // -1..1
}

export interface CentripetalPhysicsOutput {
  centripetalForceN: number;
  maxGripForceN: number;
  frictionCoefficient: number;
  centripetalRatio: number; // F / F_max
  isSkidding: boolean;
  skidIntensity: number; // 0..1
  lateralPushPerSec: number; // road-space x units/sec pushed outward by centrifugal effect
}

/**
 * Computes lateral cornering physics using F = m * v² / r against available tire/hull friction.
 * Rain and snow reduce friction coefficient mu, triggering perceivable but recoverable skidding.
 */
export function computeCentripetalPhysics(
  input: CentripetalPhysicsInput
): CentripetalPhysicsOutput {
  const speedMs = Math.max(0, input.speedKmh) / 3.6;
  const absCurve = Math.abs(input.curveStrength);

  // Convert normalized curvature into physical turning radius r (meters).
  // Straight road -> effectively infinite radius -> F = 0.
  const radiusM = absCurve < 0.03 ? 1_000_000 : Math.max(26, 220 / absCurve);

  // F = m * v² / r
  const centripetalForceN =
    absCurve < 0.03 ? 0 : (input.massKg * speedMs * speedMs) / radiusM;

  const weatherMu = ENDURANCE_WEATHER_META[input.weather].frictionMultiplier;
  // Base tire/hull grip scaled by handling rating (0.85 .. 1.35)
  const handlingFactor = 0.8 + (Math.max(1, Math.min(100, input.handlingRating)) / 100) * 0.65;
  const aquaticFactor = input.isAquatic ? 0.82 : 1.0;
  const frictionCoefficient = weatherMu * handlingFactor * aquaticFactor;

  // Available lateral grip force F_max = mu * m * g (boosted by arcade downforce factor 1.55)
  const maxGripForceN = Math.max(
    1,
    frictionCoefficient * input.massKg * GRAVITY * 1.55
  );

  const centripetalRatio = centripetalForceN / maxGripForceN;
  const excess = Math.max(0, centripetalRatio - 0.88);
  const isSkidding = excess > 0.04 && input.speedKmh > 35;
  const skidIntensity = isSkidding ? Math.min(1, excess * 1.15) : 0;

  // Outward centrifugal drift push (opposite to curve direction in screen X)
  // Capped so the game stays thrilling and recoverable, never impossible.
  const curveSign = Math.sign(input.curveStrength);
  const baseCurveDrift = -curveSign * absCurve * Math.pow(speedMs / 55, 1.45) * 0.92;
  const skidBonusDrift = isSkidding
    ? -curveSign * skidIntensity * (input.weather === 'neve' ? 1.18 : input.weather === 'chuva' ? 0.88 : 0.65)
    : 0;

  // Counter-steering partially damps skid drift
  const counterSteerFactor =
    curveSign !== 0 && Math.sign(input.steerInput) === curveSign ? 0.82 : 1.0;

  const lateralPushPerSec = Math.max(
    -2.35,
    Math.min(2.35, (baseCurveDrift + skidBonusDrift) * counterSteerFactor)
  );

  return {
    centripetalForceN,
    maxGripForceN,
    frictionCoefficient,
    centripetalRatio,
    isSkidding,
    skidIntensity,
    lateralPushPerSec,
  };
}

export interface GearTelemetryInput {
  speedKmh: number;
  maxSpeedKmh: number;
  modality: EnduranceModalitySpec;
  autoTransmission: boolean;
  manualGear: number; // 0 = N, 1..6
  throttle: number; // 0..1
}

export interface GearTelemetryOutput {
  gearNumber: number; // 0..6
  gearLabel: EnduranceGearLabel;
  rpm: number;
  redlineRpm: number;
  speedCapKmh: number; // enforced in manual gear mode
}

const GEAR_SPEED_THRESHOLDS = [0, 0.17, 0.33, 0.5, 0.68, 0.84, 1.02];

/**
 * Simulates N + 1ª..6ª gears and engine RPM.
 */
export function computeGearAndRpm(input: GearTelemetryInput): GearTelemetryOutput {
  const maxSpeed = Math.max(80, input.maxSpeedKmh);
  const ratio = Math.max(0, input.speedKmh) / maxSpeed;
  const idleRpm = Math.round(input.modality.redlineRpm * 0.14);

  let gearNumber = 0;
  if (input.autoTransmission) {
    if (input.speedKmh < 2 && input.throttle <= 0.05) {
      gearNumber = 0; // Neutral
    } else if (ratio < GEAR_SPEED_THRESHOLDS[1]) {
      gearNumber = 1;
    } else if (ratio < GEAR_SPEED_THRESHOLDS[2]) {
      gearNumber = 2;
    } else if (ratio < GEAR_SPEED_THRESHOLDS[3]) {
      gearNumber = 3;
    } else if (ratio < GEAR_SPEED_THRESHOLDS[4]) {
      gearNumber = 4;
    } else if (ratio < GEAR_SPEED_THRESHOLDS[5]) {
      gearNumber = 5;
    } else {
      gearNumber = 6;
    }
  } else {
    gearNumber = Math.max(0, Math.min(6, Math.round(input.manualGear)));
  }

  const gearLabels: EnduranceGearLabel[] = ['N', '1', '2', '3', '4', '5', '6'];
  const gearLabel = gearLabels[gearNumber];

  if (gearNumber === 0) {
    const revRpm = Math.round(
      idleRpm + input.throttle * (input.modality.redlineRpm * 0.55)
    );
    return {
      gearNumber: 0,
      gearLabel: 'N',
      rpm: revRpm,
      redlineRpm: input.modality.redlineRpm,
      speedCapKmh: 0,
    };
  }

  const lowBand = GEAR_SPEED_THRESHOLDS[gearNumber - 1];
  const highBand = GEAR_SPEED_THRESHOLDS[gearNumber];
  const bandSpan = Math.max(0.08, highBand - lowBand);
  const inGearRatio = Math.max(0, Math.min(1.06, (ratio - lowBand * 0.72) / (bandSpan * 1.15)));

  const rawRpm =
    idleRpm +
    inGearRatio * (input.modality.redlineRpm - idleRpm) +
    input.throttle * 260;

  const rpm = Math.round(
    Math.max(idleRpm, Math.min(input.modality.redlineRpm, rawRpm))
  );

  const speedCapKmh = maxSpeed * Math.min(1.03, highBand + 0.03);

  return {
    gearNumber,
    gearLabel,
    rpm,
    redlineRpm: input.modality.redlineRpm,
    speedCapKmh,
  };
}

/**
 * STRICT SCORING RULE:
 * Score is computed EXCLUSIVELY from total elapsed race time in seconds.
 * Overtakes, collisions, and distance NEVER add bonus points.
 */
export function computeEnduranceScore(elapsedSeconds: number): number {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return 0;
  return Math.floor(elapsedSeconds);
}

/**
 * Returns contrasting rival paint colors that automatically exclude the player's chosen color,
 * ensuring rivals use the exact same vehicle model as the player in distinct colors.
 */
export function getRivalColorPalette(playerColorHex: string): string[] {
  const normalized = playerColorHex.trim().toUpperCase();
  const filtered = ENDURANCE_PAINT_COLORS.map((c) => c.hex).filter(
    (hex) => hex.toUpperCase() !== normalized
  );
  return filtered.length > 0 ? filtered : ['#2563EB', '#EAB308', '#16A34A', '#F8FAFC'];
}

/**
 * Dynamically rotates weather during an endurance run so curves vary in grip over time.
 */
export function resolveDynamicWeather(
  initialWeather: EnduranceWeatherId,
  elapsedSeconds: number,
  weatherEffectsEnabled: boolean
): EnduranceWeatherId {
  if (!weatherEffectsEnabled) return 'sol';
  const order: EnduranceWeatherId[] = ['sol', 'chuva', 'neve'];
  const startIdx = Math.max(0, order.indexOf(initialWeather));
  // Shift weather cycle every 38 seconds so players experience dynamic shifts during runs
  const phase = Math.floor(Math.max(0, elapsedSeconds) / 38);
  return order[(startIdx + phase) % order.length];
}

export interface CheckpointStepInput {
  dt: number;
  distanceDeltaM: number;
  checkpointDistRemainingM: number;
  checkpointTimeRemaining: number;
  checkpointStage: number;
  difficulty: EnduranceDifficulty;
}

export interface CheckpointStepOutput {
  checkpointDistRemainingM: number;
  checkpointTimeRemaining: number;
  checkpointStage: number;
  checkpointTotalDistM: number;
  reachedCheckpoint: boolean;
  timeBonusAdded: number;
  isTimeExpired: boolean;
}

export function getCheckpointLengthM(
  stage: number,
  difficulty: EnduranceDifficulty
): number {
  const diffScale =
    difficulty === 'facil' ? 0.88 : difficulty === 'dificil' ? 1.15 : 1.0;
  return Math.round((1050 + (stage - 1) * 145) * diffScale);
}

export function getInitialCheckpointTime(difficulty: EnduranceDifficulty): number {
  if (difficulty === 'facil') return 42;
  if (difficulty === 'dificil') return 28;
  return 34;
}

export function getCheckpointTimeBonus(
  nextStage: number,
  difficulty: EnduranceDifficulty
): number {
  const base = difficulty === 'facil' ? 28 : difficulty === 'dificil' ? 19 : 23;
  // Slightly tighter bonus as stages escalate, floored at 14s
  return Math.max(14, base - Math.floor((nextStage - 2) * 0.7));
}

export function stepCheckpointState(
  input: CheckpointStepInput
): CheckpointStepOutput {
  let distRem = input.checkpointDistRemainingM - Math.max(0, input.distanceDeltaM);
  let timeRem = input.checkpointTimeRemaining - Math.max(0, input.dt);
  let stage = input.checkpointStage;
  let reachedCheckpoint = false;
  let timeBonusAdded = 0;

  if (distRem <= 0 && timeRem > 0) {
    reachedCheckpoint = true;
    stage += 1;
    timeBonusAdded = getCheckpointTimeBonus(stage, input.difficulty);
    timeRem = Math.min(75, timeRem + timeBonusAdded);
    const nextLength = getCheckpointLengthM(stage, input.difficulty);
    distRem = nextLength + distRem; // carry over excess distance cleanly
    if (distRem < 200) distRem = nextLength;
  }

  const isTimeExpired = timeRem <= 0;
  if (isTimeExpired) {
    timeRem = 0;
  }

  return {
    checkpointDistRemainingM: Math.max(0, distRem),
    checkpointTimeRemaining: timeRem,
    checkpointStage: stage,
    checkpointTotalDistM: getCheckpointLengthM(stage, input.difficulty),
    reachedCheckpoint,
    timeBonusAdded,
    isTimeExpired,
  };
}

/**
 * Ranks runs EXCLUSIVELY by highest total race time (elapsedSeconds) descending.
 */
export function sortEnduranceRanking(
  records: EnduranceRaceRecord[]
): EnduranceRaceRecord[] {
  return [...records].sort((a, b) => {
    if (b.elapsedSeconds !== a.elapsedSeconds) {
      return b.elapsedSeconds - a.elapsedSeconds;
    }
    return new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime();
  });
}

export function formatRaceClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

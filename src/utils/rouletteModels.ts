import { easeOutQuart, TOTAL_ROULETTE_CARDS } from './russianRouletteEngine';

export type RouletteModelId =
  | 'classica'
  | 'peao'
  | 'cartas'
  | 'pizza'
  | 'foguete'
  | 'globo'
  | 'caca-niquel'
  | 'painel-tv';

export interface RouletteModelDefinition {
  id: RouletteModelId;
  name: string;
  shortLabel: string;
  subtitle: string;
  stageTitle: string;
  actionLabel: string;
  hubLabel: string;
  spinningLabel: string;
  repeatLabel: string;
  accentHex: string;
}

export const ROULETTE_MODELS: RouletteModelDefinition[] = [
  {
    id: 'classica',
    name: 'Roleta Clássica',
    shortLabel: 'Clássica',
    subtitle: 'Dois anéis dourados 01–60',
    stageTitle: 'Roleta Clássica · Cartões 01 a 60',
    actionLabel: 'Girar Roleta (8s)',
    hubLabel: 'GIRAR',
    spinningLabel: 'Girando Roleta (8s)...',
    repeatLabel: 'Girar Novamente (8s)',
    accentHex: '#B91C1C',
  },
  {
    id: 'peao',
    name: 'Roleta Peão',
    shortLabel: 'Peão de TV',
    subtitle: 'Pião giratório clássico de auditório',
    stageTitle: 'Roleta Peão · Pião da Sorte 01 a 60',
    actionLabel: 'Rodar Peão (8s)',
    hubLabel: 'RODAR',
    spinningLabel: 'Peão Rodando (8s)...',
    repeatLabel: 'Rodar Peão Novamente (8s)',
    accentHex: '#D97706',
  },
  {
    id: 'cartas',
    name: 'Cartas Embaralhadas',
    shortLabel: 'Cartas',
    subtitle: 'Baralho embaralhado no estúdio',
    stageTitle: 'Cartas Embaralhadas · 60 Cartões Numerados',
    actionLabel: 'Embaralhar Cartas (8s)',
    hubLabel: 'EMBARALHAR',
    spinningLabel: 'Embaralhando Cartas (8s)...',
    repeatLabel: 'Embaralhar Novamente (8s)',
    accentHex: '#059669',
  },
  {
    id: 'pizza',
    name: 'Roleta Pizza',
    shortLabel: 'Pizza',
    subtitle: 'Roda da Fortuna em fatias coloridas',
    stageTitle: 'Roleta Pizza · Roda da Fortuna 01 a 60',
    actionLabel: 'Girar Pizza (8s)',
    hubLabel: 'GIRAR',
    spinningLabel: 'Girando Roleta Pizza (8s)...',
    repeatLabel: 'Girar Pizza Novamente (8s)',
    accentHex: '#EA580C',
  },
  {
    id: 'foguete',
    name: 'Foguete com Número',
    shortLabel: 'Foguete',
    subtitle: 'Lançamento orbital com contagem',
    stageTitle: 'Roleta Foguete · Decolagem 01 a 60',
    actionLabel: 'Lançar Foguetes (8s)',
    hubLabel: 'LANÇAR',
    spinningLabel: 'Foguetes em Voo (8s)...',
    repeatLabel: 'Novo Lançamento (8s)',
    accentHex: '#2563EB',
  },
  {
    id: 'globo',
    name: 'Globo de Bolinhas',
    shortLabel: 'Globo TV',
    subtitle: 'Globo giratório clássico de sorteios',
    stageTitle: 'Globo de Bolinhas · Esferas 01 a 60',
    actionLabel: 'Girar Globo (8s)',
    hubLabel: 'GIRAR',
    spinningLabel: 'Globo Girando (8s)...',
    repeatLabel: 'Girar Globo Novamente (8s)',
    accentHex: '#0284C7',
  },
  {
    id: 'caca-niquel',
    name: 'Caça-Níquel da Sorte',
    shortLabel: 'Caça-Níquel',
    subtitle: 'Rolos luminosos de programa de TV',
    stageTitle: 'Caça-Níquel de TV · Rolos 01 a 60',
    actionLabel: 'Girar Rolos (8s)',
    hubLabel: 'PUXAR',
    spinningLabel: 'Rolos Girando (8s)...',
    repeatLabel: 'Girar Rolos Novamente (8s)',
    accentHex: '#9333EA',
  },
  {
    id: 'painel-tv',
    name: 'Painel Luminoso',
    shortLabel: 'Painel TV',
    subtitle: 'Tabuleiro 60 luzes de auditório',
    stageTitle: 'Painel Luminoso · 60 Luzes de Auditório',
    actionLabel: 'Acionar Painel (8s)',
    hubLabel: 'SORTEAR',
    spinningLabel: 'Luzes Percorrendo (8s)...',
    repeatLabel: 'Sortear no Painel (8s)',
    accentHex: '#DC2626',
  },
];

const ROULETTE_MODEL_STORAGE_KEY = 'loteria_br_roleta_modelo_v1';

export function isValidRouletteModelId(value: unknown): value is RouletteModelId {
  return (
    typeof value === 'string' &&
    ROULETTE_MODELS.some((model) => model.id === value)
  );
}

export function getRouletteModelById(id: string | null | undefined): RouletteModelDefinition {
  return (
    ROULETTE_MODELS.find((model) => model.id === id) ?? ROULETTE_MODELS[0]
  );
}

export function loadSelectedRouletteModel(): RouletteModelId {
  if (typeof window === 'undefined') return 'classica';
  try {
    const raw = window.localStorage.getItem(ROULETTE_MODEL_STORAGE_KEY);
    return isValidRouletteModelId(raw) ? raw : 'classica';
  } catch {
    return 'classica';
  }
}

export function saveSelectedRouletteModel(modelId: RouletteModelId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROULETTE_MODEL_STORAGE_KEY, modelId);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function clamp01(t: number): number {
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.min(1, t));
}

function wrapCardNumber(value: number): number {
  const mod = ((Math.floor(value) % TOTAL_ROULETTE_CARDS) + TOTAL_ROULETTE_CARDS) % TOTAL_ROULETTE_CARDS;
  return mod + 1;
}

/**
 * Computes a deterministic sequence index moving smoothly via easeOutQuart
 * and ending strictly on targetNumber when t >= 1.
 */
export function interpolateCardRoll(
  targetNumber: number,
  t: number,
  totalSteps: number
): number {
  const clamped = clamp01(t);
  if (clamped >= 1) return targetNumber;
  const eased = easeOutQuart(clamped);
  const currentStep = Math.floor(eased * totalSteps);
  const remaining = totalSteps - currentStep;
  return wrapCardNumber(targetNumber - 1 - remaining);
}

export interface SpinningTopFrame {
  spinPhaseDeg: number;
  wobbleDeg: number;
  bandOffsetPx: number;
  displayPair: [number, number];
  lockedFirst: boolean;
  lockedSecond: boolean;
  stepTick: number;
}

export function computeSpinningTopFrame(
  pair: [number, number],
  t: number
): SpinningTopFrame {
  const clamped = clamp01(t);
  const eased = easeOutQuart(clamped);
  const totalRotationsDeg = 360 * 14;
  const spinPhaseDeg = eased * totalRotationsDeg;
  // Wobble intensifies slightly during mid-deceleration and settles upright at t = 1
  const wobbleEnvelope = clamped < 0.995 ? Math.sin(clamped * Math.PI) * (1 - clamped * 0.65) : 0;
  const wobbleDeg = wobbleEnvelope === 0 ? 0 : Math.sin(clamped * Math.PI * 16) * 9.5 * wobbleEnvelope;
  const bandOffsetPx = (spinPhaseDeg / 360) * 180;

  const firstProgress = clamp01(clamped / 0.82);
  const lockedFirst = clamped >= 0.82;
  const lockedSecond = clamped >= 1;

  const num1 = interpolateCardRoll(pair[0], firstProgress, 52);
  const num2 = interpolateCardRoll(pair[1], clamped, 68);

  return {
    spinPhaseDeg,
    wobbleDeg,
    bandOffsetPx,
    displayPair: [num1, num2],
    lockedFirst,
    lockedSecond,
    stepTick: Math.floor(eased * 68),
  };
}

export interface ShuffledCardVisual {
  index: number;
  x: number;
  y: number;
  rotationDeg: number;
  scale: number;
  faceValue: number;
  isWinner: boolean;
  flipped: boolean;
}

export interface CardShuffleFrame {
  cards: ShuffledCardVisual[];
  displayPair: [number, number];
  revealed: boolean;
  stepTick: number;
}

export function computeCardShuffleFrame(
  pair: [number, number],
  t: number
): CardShuffleFrame {
  const clamped = clamp01(t);
  const eased = easeOutQuart(clamped);
  const totalDeckCards = 9;
  const revealed = clamped >= 0.92;
  const revealBlend = clamp01((clamped - 0.82) / 0.18);

  const cards: ShuffledCardVisual[] = Array.from({ length: totalDeckCards }, (_, idx) => {
    const isFirstWinner = idx === 3;
    const isSecondWinner = idx === 5;
    const isWinner = isFirstWinner || isSecondWinner;

    if (clamped >= 1) {
      if (isFirstWinner) {
        return {
          index: idx,
          x: -88,
          y: 8,
          rotationDeg: -5,
          scale: 1.12,
          faceValue: pair[0],
          isWinner: true,
          flipped: true,
        };
      }
      if (isSecondWinner) {
        return {
          index: idx,
          x: 88,
          y: 8,
          rotationDeg: 5,
          scale: 1.12,
          faceValue: pair[1],
          isWinner: true,
          flipped: true,
        };
      }
      // Remaining fanned background cards neatly tucked behind
      const slot = idx < 3 ? idx : idx === 4 ? 3 : idx - 2;
      const spread = (slot - 3) * 30;
      return {
        index: idx,
        x: spread,
        y: -96 + Math.abs(slot - 3) * 8,
        rotationDeg: (slot - 3) * 7,
        scale: 0.72,
        faceValue: wrapCardNumber(pair[0] + idx * 7),
        isWinner: false,
        flipped: false,
      };
    }

    // Orbit + riffle shuffle motion
    const orbitAngle = eased * Math.PI * 12 + (idx / totalDeckCards) * Math.PI * 2;
    const rifflePulse = Math.sin(clamped * Math.PI * 10 + idx * 0.9);
    const orbitRadiusX = (118 + rifflePulse * 24) * (1 - revealBlend * 0.65);
    const orbitRadiusY = (78 + Math.cos(orbitAngle * 1.5) * 18) * (1 - revealBlend * 0.65);

    let x = Math.cos(orbitAngle) * orbitRadiusX;
    let y = Math.sin(orbitAngle) * orbitRadiusY;
    let rotationDeg = Math.sin(orbitAngle) * 26;
    let scale = 0.88 + 0.1 * Math.cos(orbitAngle);

    if (isFirstWinner && revealBlend > 0) {
      x = x * (1 - revealBlend) + -88 * revealBlend;
      y = y * (1 - revealBlend) + 8 * revealBlend;
      rotationDeg = rotationDeg * (1 - revealBlend) + -5 * revealBlend;
      scale = scale * (1 - revealBlend) + 1.12 * revealBlend;
    } else if (isSecondWinner && revealBlend > 0) {
      x = x * (1 - revealBlend) + 88 * revealBlend;
      y = y * (1 - revealBlend) + 8 * revealBlend;
      rotationDeg = rotationDeg * (1 - revealBlend) + 5 * revealBlend;
      scale = scale * (1 - revealBlend) + 1.12 * revealBlend;
    } else if (revealBlend > 0) {
      const slot = idx < 3 ? idx : idx === 4 ? 3 : idx - 2;
      const targetX = (slot - 3) * 30;
      const targetY = -96 + Math.abs(slot - 3) * 8;
      x = x * (1 - revealBlend) + targetX * revealBlend;
      y = y * (1 - revealBlend) + targetY * revealBlend;
      rotationDeg = rotationDeg * (1 - revealBlend) + (slot - 3) * 7 * revealBlend;
      scale = scale * (1 - revealBlend) + 0.72 * revealBlend;
    }

    const faceValue = isFirstWinner
      ? interpolateCardRoll(pair[0], clamped, 48)
      : isSecondWinner
        ? interpolateCardRoll(pair[1], clamped, 56)
        : wrapCardNumber(pair[0] + idx * 7 + Math.floor(eased * 40));

    return {
      index: idx,
      x,
      y,
      rotationDeg,
      scale,
      faceValue,
      isWinner,
      flipped: isWinner && revealed,
    };
  });

  return {
    cards,
    displayPair: [
      interpolateCardRoll(pair[0], clamped, 48),
      interpolateCardRoll(pair[1], clamped, 56),
    ],
    revealed,
    stepTick: Math.floor(eased * 56),
  };
}

export const PIZZA_SLICE_COUNT = 20;

export interface PizzaWheelFrame {
  outerWheelDeg: number;
  innerWheelDeg: number;
  flapperTiltDeg: number;
  sliceNumbersOuter: number[];
  sliceNumbersInner: number[];
  displayPair: [number, number];
  stepTick: number;
}

/**
 * Generates 20 deterministic slice numbers anchored so slice index 0 is targetNumber
 * and the wheel rotates cleanly so slice index 0 lands directly beneath the top pointer (0 deg) at t = 1.
 */
export function buildPizzaSliceRing(targetNumber: number): number[] {
  return Array.from({ length: PIZZA_SLICE_COUNT }, (_, idx) => {
    if (idx === 0) return targetNumber;
    return wrapCardNumber(targetNumber - 1 + idx * 3);
  });
}

export function computePizzaWheelFrame(
  pair: [number, number],
  t: number
): PizzaWheelFrame {
  const clamped = clamp01(t);
  const eased = easeOutQuart(clamped);

  const outerTotalDeg = 360 * 7; // Lands at exact multiple of 360 -> slice 0 under top flapper
  const innerTotalDeg = -360 * 5; // Counter-rotates and lands at exact multiple of 360 -> slice 0 under top flapper

  const outerWheelDeg = eased * outerTotalDeg;
  const innerWheelDeg = eased * innerTotalDeg;

  const sliceStepDeg = 360 / PIZZA_SLICE_COUNT;
  const pegPhase = (outerWheelDeg % sliceStepDeg) / sliceStepDeg;
  const flapperTiltDeg =
    clamped >= 0.995
      ? 0
      : -Math.sin(pegPhase * Math.PI) * 28 * (1 - clamped * 0.45);

  const sliceNumbersOuter = buildPizzaSliceRing(pair[0]);
  const sliceNumbersInner = buildPizzaSliceRing(pair[1]);

  const activeOuterIndex =
    (PIZZA_SLICE_COUNT - (Math.round(outerWheelDeg / sliceStepDeg) % PIZZA_SLICE_COUNT)) %
    PIZZA_SLICE_COUNT;
  const activeInnerIndex =
    (PIZZA_SLICE_COUNT -
      (((Math.round(innerWheelDeg / sliceStepDeg) % PIZZA_SLICE_COUNT) + PIZZA_SLICE_COUNT) %
        PIZZA_SLICE_COUNT)) %
    PIZZA_SLICE_COUNT;

  const displayPair: [number, number] =
    clamped >= 1
      ? [pair[0], pair[1]]
      : [sliceNumbersOuter[activeOuterIndex], sliceNumbersInner[activeInnerIndex]];

  return {
    outerWheelDeg,
    innerWheelDeg,
    flapperTiltDeg,
    sliceNumbersOuter,
    sliceNumbersInner,
    displayPair,
    stepTick: Math.floor(outerWheelDeg / sliceStepDeg),
  };
}

export interface RocketLaunchFrame {
  rocket1Y: number; // 0 (bottom launchpad) -> 1 (docked top)
  rocket2Y: number;
  starOffsetY: number;
  flameIntensity: number;
  displayPair: [number, number];
  dockedFirst: boolean;
  dockedSecond: boolean;
  stepTick: number;
}

export function computeRocketLaunchFrame(
  pair: [number, number],
  t: number
): RocketLaunchFrame {
  const clamped = clamp01(t);
  const eased = easeOutQuart(clamped);

  const firstT = clamp01(clamped / 0.84);
  const rocket1Y = easeOutQuart(firstT);
  const rocket2Y = eased;

  const dockedFirst = clamped >= 0.84;
  const dockedSecond = clamped >= 1;

  const flameIntensity = clamped >= 0.98 ? 0.15 : 0.45 + 0.55 * (1 - clamped * 0.6);
  const starOffsetY = eased * 920;

  return {
    rocket1Y,
    rocket2Y,
    starOffsetY,
    flameIntensity,
    displayPair: [
      interpolateCardRoll(pair[0], firstT, 54),
      interpolateCardRoll(pair[1], clamped, 66),
    ],
    dockedFirst,
    dockedSecond,
    stepTick: Math.floor(eased * 66),
  };
}

export interface LotteryGlobeBall {
  id: number;
  number: number;
  x: number;
  y: number;
  color: string;
}

export interface LotteryGlobeFrame {
  cageRotationDeg: number;
  balls: LotteryGlobeBall[];
  releasedFirst: boolean;
  releasedSecond: boolean;
  displayPair: [number, number];
  stepTick: number;
}

const GLOBE_COLORS = [
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#F97316',
];

export function computeLotteryGlobeFrame(
  pair: [number, number],
  t: number
): LotteryGlobeFrame {
  const clamped = clamp01(t);
  const eased = easeOutQuart(clamped);
  const cageRotationDeg = eased * 360 * 10;
  const releasedFirst = clamped >= 0.72;
  const releasedSecond = clamped >= 0.94;

  const speedFactor = 1 - clamped * 0.78;
  const ballCount = 16;

  const balls: LotteryGlobeBall[] = Array.from({ length: ballCount }, (_, idx) => {
    const angle =
      eased * Math.PI * (14 + (idx % 4) * 3) + (idx / ballCount) * Math.PI * 2;
    const radius = 26 + ((idx * 19) % 72);
    const bounce = Math.sin(angle * 1.7 + idx) * 14 * speedFactor;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * (radius * 0.78) + bounce;
    const number = wrapCardNumber(pair[0] + idx * 3 + Math.floor(eased * 24));
    return {
      id: idx,
      number,
      x,
      y,
      color: GLOBE_COLORS[idx % GLOBE_COLORS.length],
    };
  });

  return {
    cageRotationDeg,
    balls,
    releasedFirst,
    releasedSecond,
    displayPair: [
      interpolateCardRoll(pair[0], clamp01(clamped / 0.72), 45),
      interpolateCardRoll(pair[1], clamp01(clamped / 0.94), 62),
    ],
    stepTick: Math.floor(eased * 62),
  };
}

export interface SlotReelWindow {
  prev: number;
  current: number;
  next: number;
  locked: boolean;
}

export interface SlotMachineFrame {
  reel1: SlotReelWindow;
  reel2: SlotReelWindow;
  marqueePhase: number;
  leverAngleDeg: number;
  displayPair: [number, number];
  stepTick: number;
}

export function computeSlotMachineFrame(
  pair: [number, number],
  t: number
): SlotMachineFrame {
  const clamped = clamp01(t);
  const firstT = clamp01(clamped / 0.72);
  const secondT = clamped;

  const current1 = interpolateCardRoll(pair[0], firstT, 58);
  const current2 = interpolateCardRoll(pair[1], secondT, 78);

  // Pull lever down quickly at start of spin, springs back smoothly
  const leverAngleDeg =
    clamped < 0.12
      ? Math.sin((clamped / 0.12) * Math.PI) * 36
      : 0;

  return {
    reel1: {
      prev: wrapCardNumber(current1 - 2),
      current: current1,
      next: wrapCardNumber(current1),
      locked: clamped >= 0.72,
    },
    reel2: {
      prev: wrapCardNumber(current2 - 2),
      current: current2,
      next: wrapCardNumber(current2),
      locked: clamped >= 1,
    },
    marqueePhase: Math.floor(clamped * 32) % 2,
    leverAngleDeg,
    displayPair: [current1, current2],
    stepTick: Math.floor(easeOutQuart(clamped) * 78),
  };
}

export interface TvBoardFrame {
  activeCell1: number;
  activeCell2: number;
  lockedFirst: boolean;
  lockedSecond: boolean;
  displayPair: [number, number];
  stepTick: number;
}

export function computeTvBoardFrame(
  pair: [number, number],
  t: number
): TvBoardFrame {
  const clamped = clamp01(t);
  const firstT = clamp01(clamped / 0.78);
  const lockedFirst = clamped >= 0.78;
  const lockedSecond = clamped >= 1;

  // Two distinct spotlight paths sweeping the 60-cell auditorium grid
  const activeCell1 = interpolateCardRoll(pair[0], firstT, 64);
  let activeCell2 = interpolateCardRoll(pair[1], clamped, 84);
  if (!lockedSecond && activeCell2 === activeCell1) {
    activeCell2 = wrapCardNumber(activeCell2);
  }

  return {
    activeCell1,
    activeCell2,
    lockedFirst,
    lockedSecond,
    displayPair: [activeCell1, activeCell2],
    stepTick: Math.floor(easeOutQuart(clamped) * 84),
  };
}

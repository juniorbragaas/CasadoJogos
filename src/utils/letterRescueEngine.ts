export type LetterRescueAvatarId =
  | 'leao'
  | 'tigre'
  | 'gato'
  | 'cachorro'
  | 'coelho'
  | 'raposa'
  | 'urso'
  | 'panda'
  | 'macaco'
  | 'elefante'
  | 'girafa'
  | 'pinguim';

export type LetterRescueEquipmentId = 'garra' | 'lanca' | 'cesta';

export type LetterRescueRankingSort = 'score' | 'words' | 'bestTime' | 'accuracy';

export interface LetterRescueAvatarInfo {
  id: LetterRescueAvatarId;
  name: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  expressionStyle: 'alegre' | 'focado' | 'curioso' | 'valente';
}

export interface LetterRescueEquipmentInfo {
  id: LetterRescueEquipmentId;
  name: string;
  subtitle: string;
  description: string;
  accentColor: string;
}

export interface LetterRescuePlayer {
  id: number;
  name: string;
  nickname: string;
  avatarId: LetterRescueAvatarId;
  totalScore: number;
  matchesPlayed: number;
  wordsCompleted: number;
  totalCorrect: number;
  totalErrors: number;
  bestTimeSec: number | null;
  createdAt: string;
}

export interface LetterRescueTheme {
  id: number;
  name: string;
  iconKey: string;
  isDefault: boolean;
  wordCount: number;
  createdAt: string;
}

export interface LetterRescueWord {
  id: number;
  themeId: number;
  word: string;
  createdAt: string;
}

export interface LetterRescueMatchRecord {
  id: number;
  playerId: number;
  playerName?: string;
  playerAvatarId?: LetterRescueAvatarId;
  themeName: string;
  word: string;
  equipmentId: LetterRescueEquipmentId;
  avatarId: LetterRescueAvatarId;
  outcome: 'won' | 'lost';
  score: number;
  elapsedSec: number;
  lettersRescued: number;
  wordLength: number;
  errors: number;
  lostLetters: number;
  createdAt: string;
}

export const LETTER_RESCUE_DURATION_SEC = 40;
export const POINTS_CORRECT_CAPTURE = 100;
export const POINTS_COMPLETION_BONUS = 500;
export const POINTS_SPEED_UNDER_20 = 300;
export const POINTS_SPEED_20_TO_30 = 200;
export const POINTS_SPEED_30_TO_40 = 100;
export const PENALTY_WRONG_CAPTURE = 50;
export const PENALTY_LOST_CORRECT = 100;
export const PENALTY_LOST_WRONG = 20;

export const LETTER_RESCUE_AVATARS: LetterRescueAvatarInfo[] = [
  {
    id: 'leao',
    name: 'Leão',
    tagline: 'Guardião corajoso da savana',
    primaryColor: '#F59E0B',
    secondaryColor: '#B45309',
    expressionStyle: 'valente',
  },
  {
    id: 'tigre',
    name: 'Tigre',
    tagline: 'Reflexos rápidos como raio',
    primaryColor: '#EA580C',
    secondaryColor: '#7C2D12',
    expressionStyle: 'focado',
  },
  {
    id: 'gato',
    name: 'Gato',
    tagline: 'Mira felina super precisa',
    primaryColor: '#FB923C',
    secondaryColor: '#FDE68A',
    expressionStyle: 'curioso',
  },
  {
    id: 'cachorro',
    name: 'Cachorro',
    tagline: 'Parceiro leal de resgate',
    primaryColor: '#D97706',
    secondaryColor: '#FEF3C7',
    expressionStyle: 'alegre',
  },
  {
    id: 'coelho',
    name: 'Coelho',
    tagline: 'Saltos ágeis pelo gramado',
    primaryColor: '#F8FAFC',
    secondaryColor: '#FDA4AF',
    expressionStyle: 'alegre',
  },
  {
    id: 'raposa',
    name: 'Raposa',
    tagline: 'Esperta em qualquer vento',
    primaryColor: '#F97316',
    secondaryColor: '#FFF7ED',
    expressionStyle: 'curioso',
  },
  {
    id: 'urso',
    name: 'Urso',
    tagline: 'Forte e firme no comando',
    primaryColor: '#92400E',
    secondaryColor: '#D97706',
    expressionStyle: 'valente',
  },
  {
    id: 'panda',
    name: 'Panda',
    tagline: 'Calmo e certeiro na captura',
    primaryColor: '#F8FAFC',
    secondaryColor: '#0F172A',
    expressionStyle: 'alegre',
  },
  {
    id: 'macaco',
    name: 'Macaco',
    tagline: 'Acrobata veloz das alturas',
    primaryColor: '#B45309',
    secondaryColor: '#FDE68A',
    expressionStyle: 'alegre',
  },
  {
    id: 'elefante',
    name: 'Elefante',
    tagline: 'Memória de ouro para palavras',
    primaryColor: '#64748B',
    secondaryColor: '#CBD5E1',
    expressionStyle: 'focado',
  },
  {
    id: 'girafa',
    name: 'Girafa',
    tagline: 'Olhar atento acima das nuvens',
    primaryColor: '#FACC15',
    secondaryColor: '#92400E',
    expressionStyle: 'curioso',
  },
  {
    id: 'pinguim',
    name: 'Pinguim',
    tagline: 'Desliza rápido de ponta a ponta',
    primaryColor: '#1E293B',
    secondaryColor: '#38BDF8',
    expressionStyle: 'focado',
  },
];

export const LETTER_RESCUE_EQUIPMENTS: LetterRescueEquipmentInfo[] = [
  {
    id: 'garra',
    name: 'Garra Mecânica',
    subtitle: 'Cabo retrátil com pinça articulada',
    description:
      'Lançada em direção à letra com abertura e fechamento mecânico e retorno automático.',
    accentColor: '#0284C7',
  },
  {
    id: 'lanca',
    name: 'Lança de Resgate',
    subtitle: 'Disparo veloz em linha reta',
    description:
      'Projétil preciso com rastro luminoso que fisga a letra no ar e retorna ao herói.',
    accentColor: '#EA580C',
  },
  {
    id: 'cesta',
    name: 'Cesta de Resgate',
    subtitle: 'Cesta aérea acolchoada',
    description:
      'Lançada com abertura ampla para recolher a letra em segurança e trazê-la de volta.',
    accentColor: '#059669',
  },
];

export const DEFAULT_THEMES_AND_WORDS: Array<{
  name: string;
  iconKey: string;
  words: string[];
}> = [
  {
    name: 'ANIMAIS',
    iconKey: 'paw',
    words: [
      'GATO',
      'CACHORRO',
      'LEÃO',
      'TIGRE',
      'MACACO',
      'ELEFANTE',
      'GIRAFA',
      'COELHO',
      'PINGUIM',
      'ZEBRA',
    ],
  },
  {
    name: 'CORES',
    iconKey: 'palette',
    words: [
      'AZUL',
      'VERDE',
      'AMARELO',
      'VERMELHO',
      'BRANCO',
      'PRETO',
      'ROXO',
      'LARANJA',
      'ROSA',
      'CINZA',
    ],
  },
  {
    name: 'FRUTAS',
    iconKey: 'apple',
    words: [
      'UVA',
      'MAÇÃ',
      'BANANA',
      'MANGA',
      'LARANJA',
      'ABACAXI',
      'MORANGO',
      'MELANCIA',
      'PERA',
      'GOIABA',
    ],
  },
  {
    name: 'OBJETOS',
    iconKey: 'box',
    words: [
      'CARRO',
      'MESA',
      'CADEIRA',
      'BOLA',
      'LIVRO',
      'LÁPIS',
      'TELEFONE',
      'RELÓGIO',
      'COMPUTADOR',
      'JANELA',
    ],
  },
];

export const ALPHABET_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const LETTER_CHARACTER_PALETTE: Record<
  string,
  { fill: string; stroke: string; accent: string }
> = {
  A: { fill: '#EF4444', stroke: '#7F1D1D', accent: '#FECACA' },
  B: { fill: '#3B82F6', stroke: '#1E3A8A', accent: '#BFDBFE' },
  C: { fill: '#10B981', stroke: '#064E3B', accent: '#A7F3D0' },
  D: { fill: '#F59E0B', stroke: '#78350F', accent: '#FDE68A' },
  E: { fill: '#8B5CF6', stroke: '#4C1D95', accent: '#DDD6FE' },
  F: { fill: '#EC4899', stroke: '#831843', accent: '#FBCFE8' },
  G: { fill: '#14B8A6', stroke: '#134E4A', accent: '#99F6E4' },
  H: { fill: '#F97316', stroke: '#7C2D12', accent: '#FED7AA' },
  I: { fill: '#06B6D4', stroke: '#164E63', accent: '#A5F3FC' },
  J: { fill: '#6366F1', stroke: '#312E81', accent: '#C7D2FE' },
  K: { fill: '#84CC16', stroke: '#365314', accent: '#D9F99D' },
  L: { fill: '#E11D48', stroke: '#881337', accent: '#FECDD3' },
  M: { fill: '#0284C7', stroke: '#0C4A6E', accent: '#BAE6FD' },
  N: { fill: '#D97706', stroke: '#78350F', accent: '#FDE68A' },
  O: { fill: '#059669', stroke: '#064E3B', accent: '#A7F3D0' },
  P: { fill: '#9333EA', stroke: '#581C87', accent: '#E9D5FF' },
  Q: { fill: '#DC2626', stroke: '#7F1D1D', accent: '#FCA5A5' },
  R: { fill: '#2563EB', stroke: '#1E3A8A', accent: '#BFDBFE' },
  S: { fill: '#16A34A', stroke: '#14532D', accent: '#BBF7D0' },
  T: { fill: '#EA580C', stroke: '#7C2D12', accent: '#FED7AA' },
  U: { fill: '#7C3AED', stroke: '#4C1D95', accent: '#DDD6FE' },
  V: { fill: '#0D9488', stroke: '#134E4A', accent: '#99F6E4' },
  W: { fill: '#CA8A04', stroke: '#713F12', accent: '#FEF08A' },
  X: { fill: '#DB2777', stroke: '#831843', accent: '#FBCFE8' },
  Y: { fill: '#0891B2', stroke: '#164E63', accent: '#A5F3FC' },
  Z: { fill: '#4F46E5', stroke: '#312E81', accent: '#C7D2FE' },
};

export interface LetterBellyColor {
  fill: string;
  stroke: string;
  accent: string;
}

export const WORD_BELLY_COLOR_WHEEL: LetterBellyColor[] = [
  { fill: '#EF4444', stroke: '#7F1D1D', accent: '#FCA5A5' }, // Coral Red
  { fill: '#2563EB', stroke: '#1E3A8A', accent: '#93C5FD' }, // Royal Blue
  { fill: '#10B981', stroke: '#064E3B', accent: '#6EE7B7' }, // Emerald Green
  { fill: '#9333EA', stroke: '#581C87', accent: '#D8B4FE' }, // Vivid Purple
  { fill: '#F97316', stroke: '#7C2D12', accent: '#FDBA74' }, // Bright Orange
  { fill: '#EC4899', stroke: '#831843', accent: '#F9A8D4' }, // Hot Pink
  { fill: '#06B6D4', stroke: '#164E63', accent: '#67E8F9' }, // Electric Cyan
  { fill: '#D97706', stroke: '#78350F', accent: '#FDE68A' }, // Warm Gold
  { fill: '#4F46E5', stroke: '#312E81', accent: '#A5B4FC' }, // Indigo
  { fill: '#65A30D', stroke: '#365314', accent: '#BEF264' }, // Leaf Green
  { fill: '#E11D48', stroke: '#881337', accent: '#FDA4AF' }, // Crimson
  { fill: '#0284C7', stroke: '#0C4A6E', accent: '#7DD3FC' }, // Ocean Sky
];

export const DISTRACTOR_BELLY_PALETTE: LetterBellyColor[] = [
  { fill: '#64748B', stroke: '#1E293B', accent: '#CBD5E1' },
  { fill: '#475569', stroke: '#0F172A', accent: '#94A3B8' },
  { fill: '#78716C', stroke: '#292524', accent: '#D6D3D1' },
  { fill: '#52525B', stroke: '#18181B', accent: '#A1A1AA' },
  { fill: '#6B7280', stroke: '#1F2937', accent: '#D1D5DB' },
];

export interface WordBellyColorPlan {
  /** Exact belly color for each character position in the chosen word */
  slotColors: LetterBellyColor[];
  /** Lookup by normalized A-Z char for all letters belonging to the chosen word */
  byLetter: Record<string, LetterBellyColor>;
  /** Returns the exact word belly color if char is in the word, else a distinct distractor belly color */
  getBellyColorForChar: (rawChar: string) => LetterBellyColor;
}

/**
 * Deterministic color assignment so each letter in the chosen word has a vivid,
 * distinct square-belly color that matches 1:1 between the mission word display
 * and the falling animal-head characters that need to be rescued.
 */
export function buildWordBellyColorPlan(word: string): WordBellyColorPlan {
  const clean = word.trim().toUpperCase();
  const displayChars = Array.from(clean);
  const normalizedChars = displayChars.map((ch) => normalizeLetterChar(ch));

  let hash = 0;
  for (let i = 0; i < normalizedChars.length; i++) {
    hash = (hash * 31 + normalizedChars[i].charCodeAt(0)) >>> 0;
  }
  const offset = hash % WORD_BELLY_COLOR_WHEEL.length;

  const byLetter: Record<string, LetterBellyColor> = {};
  let uniqueIndex = 0;

  for (const norm of normalizedChars) {
    if (!norm) continue;
    if (!byLetter[norm]) {
      const colorIdx = (offset + uniqueIndex) % WORD_BELLY_COLOR_WHEEL.length;
      byLetter[norm] = WORD_BELLY_COLOR_WHEEL[colorIdx];
      uniqueIndex += 1;
    }
  }

  const slotColors = normalizedChars.map(
    (norm, idx) =>
      byLetter[norm] ??
      WORD_BELLY_COLOR_WHEEL[(offset + idx) % WORD_BELLY_COLOR_WHEEL.length]
  );

  const getBellyColorForChar = (rawChar: string): LetterBellyColor => {
    const norm = normalizeLetterChar(rawChar);
    if (norm && byLetter[norm]) {
      return byLetter[norm];
    }
    const code = norm ? norm.charCodeAt(0) : 65;
    return DISTRACTOR_BELLY_PALETTE[code % DISTRACTOR_BELLY_PALETTE.length];
  };

  return { slotColors, byLetter, getBellyColorForChar };
}

export function pickRandomAnimalHeadId(
  rng: () => number = Math.random
): LetterRescueAvatarId {
  const idx = Math.floor(rng() * LETTER_RESCUE_AVATARS.length);
  return LETTER_RESCUE_AVATARS[idx]?.id ?? 'leao';
}

/**
 * Maps any Portuguese letter (including Á, Â, Ã, É, Ê, Í, Ó, Ô, Õ, Ú, Ç)
 * to its base uppercase A-Z character for consistent gameplay matching.
 */
export function normalizeLetterChar(ch: string): string {
  const cleaned = ch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  return cleaned.slice(0, 1);
}

/**
 * Validates and normalizes a Brazilian Portuguese single word (no spaces, no digits, no punctuation).
 */
export function sanitizeRescueWord(raw: string): {
  valid: boolean;
  word: string;
  error?: string;
} {
  const trimmed = raw.trim().toUpperCase();
  if (trimmed.length < 2) {
    return {
      valid: false,
      word: '',
      error: 'A palavra deve ter pelo menos 2 letras.',
    };
  }
  if (trimmed.length > 16) {
    return {
      valid: false,
      word: '',
      error: 'A palavra pode ter no máximo 16 letras.',
    };
  }
  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      word: '',
      error: 'Informe apenas uma palavra, sem espaços.',
    };
  }
  if (!/^[A-ZÁÀÂÃÉÊÍÓÔÕÚÜÇ]+$/.test(trimmed)) {
    return {
      valid: false,
      word: '',
      error: 'Use somente letras (acentos em português são aceitos).',
    };
  }
  return { valid: true, word: trimmed };
}

export interface MatchScoreBreakdown {
  baseCapturePoints: number;
  completionBonus: number;
  speedBonus: number;
  wrongCapturePenalties: number;
  lostCorrectPenalties: number;
  lostWrongPenalties: number;
  finalScore: number;
}

export interface LetterRescueRuleState {
  wordDisplay: string;
  displayChars: string[];
  expectedChars: string[];
  capturedIndex: number;
  score: number;
  correctCaptures: number;
  wrongCaptures: number;
  lostLetters: number;
  lostCorrectLetters: number;
  lostWrongLetters: number;
  durationSec: number;
  remainingSec: number;
  elapsedSec: number;
  status: 'playing' | 'won' | 'lost';
  completionBonus: number;
  speedBonus: number;
}

export function createMatchRuleState(
  wordDisplay: string,
  durationSec = LETTER_RESCUE_DURATION_SEC
): LetterRescueRuleState {
  const clean = wordDisplay.trim().toUpperCase();
  const displayChars = Array.from(clean);
  const expectedChars = displayChars
    .map((ch) => normalizeLetterChar(ch))
    .filter((ch) => ch.length === 1);

  if (expectedChars.length === 0) {
    throw new Error('Palavra inválida para iniciar a missão.');
  }

  return {
    wordDisplay: clean,
    displayChars,
    expectedChars,
    capturedIndex: 0,
    score: 0,
    correctCaptures: 0,
    wrongCaptures: 0,
    lostLetters: 0,
    lostCorrectLetters: 0,
    lostWrongLetters: 0,
    durationSec,
    remainingSec: durationSec,
    elapsedSec: 0,
    status: 'playing',
    completionBonus: 0,
    speedBonus: 0,
  };
}

export function getNextExpectedLetter(
  state: LetterRescueRuleState
): string | null {
  if (state.capturedIndex >= state.expectedChars.length) return null;
  return state.expectedChars[state.capturedIndex];
}

export function computeSpeedBonus(elapsedSec: number): number {
  if (elapsedSec < 20) return POINTS_SPEED_UNDER_20;
  if (elapsedSec <= 30) return POINTS_SPEED_20_TO_30;
  return POINTS_SPEED_30_TO_40;
}

export interface CaptureEvaluationResult {
  accepted: boolean;
  pointsDelta: number;
  expectedLetter: string | null;
  capturedLetter: string;
  completedWord: boolean;
  completionBonus: number;
  speedBonus: number;
  newScore: number;
}

/**
 * Strictly validates that the captured character matches the EXACT next position
 * in the target word sequence (supports repeated letters like ABACAXI / BANANA).
 */
export function evaluateLetterCapture(
  state: LetterRescueRuleState,
  rawCapturedLetter: string,
  currentElapsedSec?: number
): CaptureEvaluationResult {
  const capturedLetter = normalizeLetterChar(rawCapturedLetter);
  const expectedLetter = getNextExpectedLetter(state);

  if (state.status !== 'playing' || !expectedLetter) {
    return {
      accepted: false,
      pointsDelta: 0,
      expectedLetter,
      capturedLetter,
      completedWord: false,
      completionBonus: 0,
      speedBonus: 0,
      newScore: state.score,
    };
  }

  if (typeof currentElapsedSec === 'number' && Number.isFinite(currentElapsedSec)) {
    state.elapsedSec = Math.max(0, Math.min(state.durationSec, currentElapsedSec));
    state.remainingSec = Math.max(0, state.durationSec - state.elapsedSec);
  }

  if (capturedLetter === expectedLetter) {
    state.capturedIndex += 1;
    state.correctCaptures += 1;
    state.score = Math.max(0, state.score + POINTS_CORRECT_CAPTURE);

    let completedWord = false;
    let completionBonus = 0;
    let speedBonus = 0;

    if (state.capturedIndex >= state.expectedChars.length) {
      completedWord = true;
      completionBonus = POINTS_COMPLETION_BONUS;
      speedBonus = computeSpeedBonus(state.elapsedSec);
      state.completionBonus = completionBonus;
      state.speedBonus = speedBonus;
      state.score = Math.max(0, state.score + completionBonus + speedBonus);
      state.status = 'won';
    }

    return {
      accepted: true,
      pointsDelta: POINTS_CORRECT_CAPTURE + completionBonus + speedBonus,
      expectedLetter,
      capturedLetter,
      completedWord,
      completionBonus,
      speedBonus,
      newScore: state.score,
    };
  }

  // Wrong letter: penalty -50, never negative, does NOT advance sequence
  state.wrongCaptures += 1;
  state.score = Math.max(0, state.score - PENALTY_WRONG_CAPTURE);
  return {
    accepted: false,
    pointsDelta: -PENALTY_WRONG_CAPTURE,
    expectedLetter,
    capturedLetter,
    completedWord: false,
    completionBonus: 0,
    speedBonus: 0,
    newScore: state.score,
  };
}

export interface GroundHitResult {
  wasExpectedLetter: boolean;
  pointsDelta: number;
  newScore: number;
  lostLetters: number;
}

/**
 * Applies consequences when a falling letter touches the ground.
 * Expected letter hitting ground incurs a larger penalty (-100), distractors incur (-20).
 * Score never drops below 0; mission is never auto-invalidated by a ground drop.
 */
export function evaluateGroundHit(
  state: LetterRescueRuleState,
  rawLetter: string
): GroundHitResult {
  if (state.status !== 'playing') {
    return {
      wasExpectedLetter: false,
      pointsDelta: 0,
      newScore: state.score,
      lostLetters: state.lostLetters,
    };
  }

  const normalized = normalizeLetterChar(rawLetter);
  const expected = getNextExpectedLetter(state);
  const wasExpectedLetter = expected !== null && normalized === expected;

  state.lostLetters += 1;
  const penalty = wasExpectedLetter ? PENALTY_LOST_CORRECT : PENALTY_LOST_WRONG;
  if (wasExpectedLetter) {
    state.lostCorrectLetters += 1;
  } else {
    state.lostWrongLetters += 1;
  }

  state.score = Math.max(0, state.score - penalty);
  return {
    wasExpectedLetter,
    pointsDelta: -penalty,
    newScore: state.score,
    lostLetters: state.lostLetters,
  };
}

/**
 * Advances countdown clock; ends match immediately when remaining time hits 0.
 */
export function stepMatchTimer(
  state: LetterRescueRuleState,
  dtSec: number
): { timedOutNow: boolean; remainingSec: number } {
  if (state.status !== 'playing') {
    return { timedOutNow: false, remainingSec: state.remainingSec };
  }
  const safeDt = Math.max(0, Math.min(0.1, dtSec));
  state.elapsedSec = Math.min(state.durationSec, state.elapsedSec + safeDt);
  state.remainingSec = Math.max(0, state.durationSec - state.elapsedSec);

  if (state.remainingSec <= 1e-6) {
    state.remainingSec = 0;
    state.elapsedSec = state.durationSec;
    state.status = 'lost';
    return { timedOutNow: true, remainingSec: 0 };
  }

  return { timedOutNow: false, remainingSec: state.remainingSec };
}

export function getMatchScoreBreakdown(
  state: LetterRescueRuleState
): MatchScoreBreakdown {
  return {
    baseCapturePoints: state.correctCaptures * POINTS_CORRECT_CAPTURE,
    completionBonus: state.completionBonus,
    speedBonus: state.speedBonus,
    wrongCapturePenalties: state.wrongCaptures * PENALTY_WRONG_CAPTURE,
    lostCorrectPenalties: state.lostCorrectLetters * PENALTY_LOST_CORRECT,
    lostWrongPenalties: state.lostWrongLetters * PENALTY_LOST_WRONG,
    finalScore: state.score,
  };
}

/**
 * Dynamic per-match difficulty profile without levels or stages.
 * Randomly varies letter speed, screen count, cloud density, lateral sway, and distractors.
 */
export interface DynamicMatchProfile {
  weatherLabel: 'Céu Aberto' | 'Brisa Suave' | 'Nuvens Carregadas' | 'Vento Forte';
  fallSpeedMin: number;
  fallSpeedMax: number;
  maxConcurrentLetters: number;
  spawnIntervalMs: number;
  cloudCount: number;
  stormCloudChance: number;
  lateralSwayIntensity: number;
  expectedLetterRatio: number;
}

export function generateDynamicMatchProfile(
  rng: () => number = Math.random
): DynamicMatchProfile {
  const roll = rng();
  const weatherOptions: DynamicMatchProfile['weatherLabel'][] = [
    'Céu Aberto',
    'Brisa Suave',
    'Nuvens Carregadas',
    'Vento Forte',
  ];
  const weatherLabel =
    weatherOptions[Math.min(3, Math.floor(roll * weatherOptions.length))];

  const speedBase = 58 + rng() * 34; // 58..92 px/s
  const maxConcurrentLetters = 7 + Math.floor(rng() * 5); // 7..11 letters on screen
  const spawnIntervalMs = 680 + Math.floor(rng() * 340); // 680..1020 ms
  const cloudCount =
    weatherLabel === 'Nuvens Carregadas'
      ? 5 + Math.floor(rng() * 3)
      : weatherLabel === 'Vento Forte'
        ? 4 + Math.floor(rng() * 3)
        : 3 + Math.floor(rng() * 3);
  const stormCloudChance =
    weatherLabel === 'Nuvens Carregadas'
      ? 0.55
      : weatherLabel === 'Vento Forte'
        ? 0.35
        : 0.18;
  const lateralSwayIntensity =
    weatherLabel === 'Vento Forte'
      ? 48 + rng() * 28
      : 22 + rng() * 32;
  // Ensure multiple expected letters appear simultaneously alongside distractors
  const expectedLetterRatio = 0.34 + rng() * 0.12;

  return {
    weatherLabel,
    fallSpeedMin: Math.round(speedBase),
    fallSpeedMax: Math.round(speedBase + 38),
    maxConcurrentLetters,
    spawnIntervalMs,
    cloudCount,
    stormCloudChance,
    lateralSwayIntensity: Math.round(lateralSwayIntensity),
    expectedLetterRatio,
  };
}

/**
 * Picks a single random word from the selected theme without repeating words
 * already used in the current session while unused words remain.
 */
export function pickNextSessionWord(
  words: LetterRescueWord[],
  usedWordIds: Set<number>,
  rng: () => number = Math.random
): { word: LetterRescueWord; resetUsedPool: boolean } | null {
  if (words.length === 0) return null;

  const available = words.filter((w) => !usedWordIds.has(w.id));
  if (available.length > 0) {
    const idx = Math.floor(rng() * available.length) % available.length;
    return { word: available[idx], resetUsedPool: false };
  }

  // All words in theme were used this session: cycle cleanly
  const idx = Math.floor(rng() * words.length) % words.length;
  return { word: words[idx], resetUsedPool: true };
}

/**
 * Selects a character to spawn from the sky: guarantees multiple copies of the
 * next expected letter appear simultaneously along with varied distractors.
 */
export function chooseFallingLetterChar(
  state: LetterRescueRuleState,
  activeNormalizedLetters: string[],
  expectedRatio: number,
  rng: () => number = Math.random
): string {
  const expected = getNextExpectedLetter(state);
  if (!expected) {
    return ALPHABET_LETTERS[Math.floor(rng() * ALPHABET_LETTERS.length)];
  }

  const activeExpectedCount = activeNormalizedLetters.filter(
    (ch) => ch === expected
  ).length;

  // Guarantee at least 2 instances of the next expected letter can be on screen
  if (activeExpectedCount < 2 && rng() < 0.72) {
    return expected;
  }

  if (rng() < expectedRatio) {
    return expected;
  }

  // Occasionally spawn a future letter from the word as a tricky distraction (cannot be skipped!)
  const remainingWordLetters = state.expectedChars
    .slice(state.capturedIndex + 1)
    .filter((ch) => ch !== expected);
  if (remainingWordLetters.length > 0 && rng() < 0.32) {
    return remainingWordLetters[
      Math.floor(rng() * remainingWordLetters.length)
    ];
  }

  const pool = ALPHABET_LETTERS.filter((ch) => ch !== expected);
  return pool[Math.floor(rng() * pool.length)];
}

export function computePlayerAccuracy(player: {
  totalCorrect: number;
  totalErrors: number;
}): number {
  const total = player.totalCorrect + player.totalErrors;
  if (total <= 0) return 0;
  return Math.round((player.totalCorrect / total) * 100);
}

export function sortLetterRescueRanking(
  players: LetterRescuePlayer[],
  sortBy: LetterRescueRankingSort
): LetterRescuePlayer[] {
  return [...players].sort((a, b) => {
    if (sortBy === 'words') {
      if (b.wordsCompleted !== a.wordsCompleted) {
        return b.wordsCompleted - a.wordsCompleted;
      }
      return b.totalScore - a.totalScore;
    }

    if (sortBy === 'bestTime') {
      const aTime = a.bestTimeSec ?? Number.POSITIVE_INFINITY;
      const bTime = b.bestTimeSec ?? Number.POSITIVE_INFINITY;
      if (aTime !== bTime) return aTime - bTime;
      return b.wordsCompleted - a.wordsCompleted;
    }

    if (sortBy === 'accuracy') {
      const aAcc = computePlayerAccuracy(a);
      const bAcc = computePlayerAccuracy(b);
      if (bAcc !== aAcc) return bAcc - aAcc;
      return b.totalScore - a.totalScore;
    }

    // Default: 'score'
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.wordsCompleted !== a.wordsCompleted) {
      return b.wordsCompleted - a.wordsCompleted;
    }
    const aTime = a.bestTimeSec ?? Number.POSITIVE_INFINITY;
    const bTime = b.bestTimeSec ?? Number.POSITIVE_INFINITY;
    return aTime - bTime;
  });
}

export function formatCountdownClock(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationSeconds(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return '—';
  const clamped = Math.max(0, seconds);
  return `${clamped.toFixed(1).replace('.', ',')}s`;
}

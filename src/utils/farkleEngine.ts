export const FARKLE_DICE_COUNT = 6;
export const FARKLE_ROLL_DURATION_MS = 8000;
export const FARKLE_MIN_PLAYERS = 2;

export type FarkleFaceValue = 1 | 2 | 3 | 4 | 5 | 6;
export type FarkleDiceDisplayMode = 'numeric' | 'custom';
export type FarkleRoundPreset = 'free' | 5 | 10 | 15 | 20 | 'custom';
export type FarkleMatchStatus = 'active' | 'finished';
export type FarkleTurnPhase = 'ready_to_roll' | 'rolled' | 'combination_locked';

export interface FarklePlayerProfile {
  id: string;
  name: string;
  nickname: string;
  avatarUrl: string | null;
  color: string;
  orderIndex: number;
  totalScore: number;
  roundsPlayed: number;
  createdAt: string;
}

export interface FarkleCustomCard {
  faceValue: FarkleFaceValue;
  name: string;
  description: string;
  imageUrl: string | null;
}

export interface FarkleDieState {
  index: number; // 0..5
  value: FarkleFaceValue;
  locked: boolean; // true once scored in current turn — cannot be reused or re-rolled
  scoredInRoll: number | null;
}

export interface FarkleCombination {
  id: string;
  faceValue: FarkleFaceValue;
  count: number; // 2..6
  points: number; // faceValue * count
  diceIndices: number[];
  label: string;
}

export interface FarkleRollLogEntry {
  id: string;
  roundNumber: number;
  rollNumberInTurn: number;
  playerId: string;
  playerName: string;
  playerColor: string;
  rolledDiceIndices: number[];
  rolledValues: FarkleFaceValue[];
  allDiceValues: FarkleFaceValue[];
  detectedCombinations: FarkleCombination[];
  selectedCombinations: FarkleCombination[];
  pointsEarned: number;
  isSixOnesPenalty: boolean;
  isStraightSwap?: boolean;
  swappedWithPlayerName?: string;
  previousTotalScore?: number;
  turnEnded: boolean;
  timestamp: string;
}

export interface FarkleMatchPlayer {
  id: string;
  name: string;
  nickname: string;
  avatarUrl: string | null;
  color: string;
  orderIndex: number;
  score: number;
  roundsPlayed: number;
}

export interface FarkleMatchState {
  id: string;
  status: FarkleMatchStatus;
  roundLimit: number | null; // null = free play
  currentRound: number;
  currentPlayerIndex: number;
  turnPhase: FarkleTurnPhase;
  turnScore: number;
  turnRollCount: number;
  dice: FarkleDieState[];
  lastRolledIndices: number[];
  lastAutoSelectedIndices?: number[];
  lastAutoCombinations?: FarkleCombination[];
  lastEventType?: 'normal' | 'six_ones' | 'straight_swap' | null;
  lastEventSummary?: string | null;
  lastTurnPlayerName?: string | null;
  lastTurnPoints?: number;
  lastPenaltyMessage: string | null;
  players: FarkleMatchPlayer[];
  rollHistory: FarkleRollLogEntry[];
  startedAt: string;
  finishedAt: string | null;
}

export interface FarkleRankingSummary {
  ranking: FarkleMatchPlayer[];
  winners: FarkleMatchPlayer[];
  topScore: number;
  isTie: boolean;
}

export interface FarkleSelectionValidation {
  valid: boolean;
  error: string | null;
  combinations: FarkleCombination[];
  totalPoints: number;
  selectedIndices: number[];
}

export const FARKLE_PLAYER_COLORS: readonly string[] = [
  '#0D6E52', // Emerald felt
  '#B45309', // Warm brass amber
  '#1D4ED8', // Royal sapphire
  '#BE123C', // Crimson ruby
  '#6D28D9', // Deep amethyst
  '#0F766E', // Deep teal
  '#C2410C', // Terracotta bronze
  '#334155', // Slate graphite
];

export const DEFAULT_FARKLE_CUSTOM_CARDS: readonly FarkleCustomCard[] = [
  {
    faceValue: 1,
    name: 'Carta 1',
    description: 'Face de valor 1 (6 iguais zeram o placar total)',
    imageUrl: null,
  },
  {
    faceValue: 2,
    name: 'Carta 2',
    description: 'Face de valor 2',
    imageUrl: null,
  },
  {
    faceValue: 3,
    name: 'Carta 3',
    description: 'Face de valor 3',
    imageUrl: null,
  },
  {
    faceValue: 4,
    name: 'Carta 4',
    description: 'Face de valor 4',
    imageUrl: null,
  },
  {
    faceValue: 5,
    name: 'Carta 5',
    description: 'Face de valor 5',
    imageUrl: null,
  },
  {
    faceValue: 6,
    name: 'Carta 6',
    description: 'Face de valor 6',
    imageUrl: null,
  },
];

export function isValidFaceValue(value: number): value is FarkleFaceValue {
  return Number.isInteger(value) && value >= 1 && value <= 6;
}

export function calculateCombinationPoints(
  faceValue: FarkleFaceValue,
  count: number
): number {
  if (!isValidFaceValue(faceValue) || !Number.isInteger(count) || count < 2 || count > FARKLE_DICE_COUNT) {
    return 0;
  }
  return faceValue * count;
}

export function formatCombinationLabel(
  faceValue: FarkleFaceValue,
  count: number,
  cardName?: string
): string {
  const countLabels: Record<number, string> = {
    2: '2 iguais',
    3: '3 iguais',
    4: '4 iguais',
    5: '5 iguais',
    6: '6 iguais',
  };
  const prefix = countLabels[count] ?? `${count} iguais`;
  if (cardName && cardName.trim().length > 0 && cardName.trim() !== `Carta ${faceValue}`) {
    return `${prefix} · ${cardName.trim()} (${faceValue})`;
  }
  return `${prefix} de ${faceValue}`;
}

/**
 * Special Penalty Rule:
 * Triggers when all 6 dice simultaneously show value 1 -> zeroes the player's TOTAL score.
 */
export function isSixOnesPenalty(dice: readonly FarkleDieState[]): boolean {
  if (dice.length !== FARKLE_DICE_COUNT) return false;
  return dice.every((d) => d.value === 1);
}

/**
 * Checks if a raw array of 6 face values is the Six-Ones penalty.
 */
export function isSixOnesValues(values: readonly FarkleFaceValue[]): boolean {
  if (values.length !== FARKLE_DICE_COUNT) return false;
  return values.every((v) => v === 1);
}

/**
 * Special Straight Swap Rule:
 * Triggers when the 6 dice show 1, 2, 3, 4, 5, 6 simultaneously (in any order)
 * -> swaps total scores between the two players.
 */
export function isStraightOneToSix(dice: readonly FarkleDieState[]): boolean {
  if (dice.length !== FARKLE_DICE_COUNT) return false;
  const unique = new Set<FarkleFaceValue>();
  for (const d of dice) {
    if (!isValidFaceValue(d.value)) return false;
    unique.add(d.value);
  }
  return unique.size === FARKLE_DICE_COUNT;
}

export function isStraightOneToSixValues(
  values: readonly FarkleFaceValue[]
): boolean {
  if (values.length !== FARKLE_DICE_COUNT) return false;
  const unique = new Set<FarkleFaceValue>();
  for (const v of values) {
    if (!isValidFaceValue(v)) return false;
    unique.add(v);
  }
  return unique.size === FARKLE_DICE_COUNT;
}

/**
 * Automatically detects all valid combinations (2, 3, 4, 5, or 6 equal values)
 * among the currently available (unlocked) dice.
 * If all 6 dice simultaneously equal 1 or form 1..6 straight, returns [].
 */
export function detectAvailableCombinations(
  dice: readonly FarkleDieState[]
): FarkleCombination[] {
  if (isSixOnesPenalty(dice) || isStraightOneToSix(dice)) {
    return [];
  }

  const groups = new Map<FarkleFaceValue, number[]>();
  for (const die of dice) {
    if (die.locked) continue;
    const list = groups.get(die.value) ?? [];
    list.push(die.index);
    groups.set(die.value, list);
  }

  const combinations: FarkleCombination[] = [];
  const sortedFaces = Array.from(groups.keys()).sort((a, b) => a - b);

  for (const faceValue of sortedFaces) {
    const indices = groups.get(faceValue) ?? [];
    if (indices.length >= 2) {
      const count = indices.length;
      combinations.push({
        id: `combo-${faceValue}x${count}-${indices.join('_')}`,
        faceValue,
        count,
        points: calculateCombinationPoints(faceValue, count),
        diceIndices: [...indices],
        label: formatCombinationLabel(faceValue, count),
      });
    }
  }

  // Sort highest point combinations first, then higher face value
  return combinations.sort(
    (a, b) => b.points - a.points || b.faceValue - a.faceValue
  );
}

/**
 * Validates a selection of dice indices against all integrity rules:
 * - At least 2 dice selected
 * - No duplicate index (a die cannot be counted twice)
 * - Every index refers to an existing, unlocked die
 * - Every face value included in the selection must have at least 2 selected dice
 * - Six-ones penalty dice cannot be scored
 */
export function validateDiceSelection(
  dice: readonly FarkleDieState[],
  rawSelectedIndices: readonly number[]
): FarkleSelectionValidation {
  if (isSixOnesPenalty(dice)) {
    return {
      valid: false,
      error: 'Penalidade de seis dados com valor 1: placar total zerado.',
      combinations: [],
      totalPoints: 0,
      selectedIndices: [],
    };
  }

  if (!Array.isArray(rawSelectedIndices) || rawSelectedIndices.length === 0) {
    return {
      valid: false,
      error: 'Selecione pelo menos 2 dados iguais para formar uma combinação.',
      combinations: [],
      totalPoints: 0,
      selectedIndices: [],
    };
  }

  const seen = new Set<number>();
  for (const idx of rawSelectedIndices) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= dice.length) {
      return {
        valid: false,
        error: 'Índice de dado inválido na seleção.',
        combinations: [],
        totalPoints: 0,
        selectedIndices: [],
      };
    }
    if (seen.has(idx)) {
      return {
        valid: false,
        error: 'Um mesmo dado não pode ser utilizado duas vezes.',
        combinations: [],
        totalPoints: 0,
        selectedIndices: [],
      };
    }
    seen.add(idx);

    const die = dice[idx];
    if (!die || die.locked) {
      return {
        valid: false,
        error: 'Não é permitido selecionar dados que já foram utilizados nesta rodada.',
        combinations: [],
        totalPoints: 0,
        selectedIndices: [],
      };
    }
  }

  const grouped = new Map<FarkleFaceValue, number[]>();
  const sortedUnique = Array.from(seen).sort((a, b) => a - b);
  for (const idx of sortedUnique) {
    const face = dice[idx].value;
    const list = grouped.get(face) ?? [];
    list.push(idx);
    grouped.set(face, list);
  }

  const combinations: FarkleCombination[] = [];
  let totalPoints = 0;

  for (const [faceValue, indices] of grouped.entries()) {
    if (indices.length < 2) {
      return {
        valid: false,
        error: `O dado de valor ${faceValue} está isolado. Selecione apenas combinações de 2 a 6 dados iguais.`,
        combinations: [],
        totalPoints: 0,
        selectedIndices: [],
      };
    }
    const points = calculateCombinationPoints(faceValue, indices.length);
    totalPoints += points;
    combinations.push({
      id: `selected-${faceValue}x${indices.length}-${indices.join('_')}`,
      faceValue,
      count: indices.length,
      points,
      diceIndices: indices,
      label: formatCombinationLabel(faceValue, indices.length),
    });
  }

  combinations.sort((a, b) => b.points - a.points || b.faceValue - a.faceValue);

  return {
    valid: true,
    error: null,
    combinations,
    totalPoints,
    selectedIndices: sortedUnique,
  };
}

export function createInitialDice(): FarkleDieState[] {
  return [1, 2, 3, 4, 5, 6].map((val, idx) => ({
    index: idx,
    value: val as FarkleFaceValue,
    locked: false,
    scoredInRoll: null,
  }));
}

export function canStartMatch(
  players: readonly { id: string; name: string }[]
): { ok: boolean; error: string | null } {
  if (players.length < FARKLE_MIN_PLAYERS) {
    return {
      ok: false,
      error: 'Cadastre pelo menos 2 jogadores para iniciar a partida.',
    };
  }
  const hasBlank = players.some((p) => p.name.trim().length === 0);
  if (hasBlank) {
    return {
      ok: false,
      error: 'Todos os jogadores precisam ter um nome preenchido.',
    };
  }
  return { ok: true, error: null };
}

export function createNewMatchState(params: {
  id: string;
  players: readonly FarklePlayerProfile[];
  roundLimit: number | null;
  startedAt?: string;
}): FarkleMatchState {
  const check = canStartMatch(params.players);
  if (!check.ok) {
    throw new Error(check.error ?? 'Jogadores insuficientes.');
  }

  const ordered = [...params.players].sort((a, b) => a.orderIndex - b.orderIndex);
  const matchPlayers: FarkleMatchPlayer[] = ordered.map((p, idx) => ({
    id: p.id,
    name: p.name.trim(),
    nickname: p.nickname.trim(),
    avatarUrl: p.avatarUrl,
    color: p.color,
    orderIndex: idx,
    score: 0,
    roundsPlayed: 0,
  }));

  return {
    id: params.id,
    status: 'active',
    roundLimit:
      params.roundLimit !== null && Number.isInteger(params.roundLimit) && params.roundLimit >= 1
        ? params.roundLimit
        : null,
    currentRound: 1,
    currentPlayerIndex: 0,
    turnPhase: 'ready_to_roll',
    turnScore: 0,
    turnRollCount: 0,
    dice: createInitialDice(),
    lastRolledIndices: [],
    lastAutoSelectedIndices: [],
    lastAutoCombinations: [],
    lastEventType: null,
    lastEventSummary: null,
    lastTurnPlayerName: null,
    lastTurnPoints: 0,
    lastPenaltyMessage: null,
    players: matchPlayers,
    rollHistory: [],
    startedAt: params.startedAt ?? new Date().toISOString(),
    finishedAt: null,
  };
}

export function getRemainingDiceCount(dice: readonly FarkleDieState[]): number {
  return dice.filter((d) => !d.locked).length;
}

/**
 * Advances to the next player after finishing a turn automatically without reshuffling dice.
 * Preserves the exact rolled dice on the table so players can see the outcome cleanly.
 */
function advanceAfterAutoTurn(params: {
  state: FarkleMatchState;
  updatedPlayers: FarkleMatchPlayer[];
  rolledDice: FarkleDieState[];
  lastRolledIndices: number[];
  lastAutoSelectedIndices: number[];
  lastAutoCombinations: FarkleCombination[];
  lastEventType: 'normal' | 'six_ones' | 'straight_swap';
  lastEventSummary: string;
  lastTurnPlayerName: string;
  lastTurnPoints: number;
  penaltyMessage: string | null;
  rollHistory: FarkleRollLogEntry[];
  nowIso: string;
}): FarkleMatchState {
  const {
    state,
    updatedPlayers,
    rolledDice,
    lastRolledIndices,
    lastAutoSelectedIndices,
    lastAutoCombinations,
    lastEventType,
    lastEventSummary,
    lastTurnPlayerName,
    lastTurnPoints,
    penaltyMessage,
    rollHistory,
    nowIso,
  } = params;

  const isMatchComplete =
    state.roundLimit !== null &&
    updatedPlayers.every((p) => p.roundsPlayed >= state.roundLimit!);

  // Keep rolled dice visible on the table without reshuffling; all dice remain unlocked for next roll
  const tableDice: FarkleDieState[] = rolledDice.map((d) => ({
    ...d,
    locked: false,
    scoredInRoll: null,
  }));

  if (isMatchComplete) {
    return {
      ...state,
      status: 'finished',
      players: updatedPlayers,
      turnScore: 0,
      turnRollCount: 0,
      turnPhase: 'ready_to_roll',
      dice: tableDice,
      lastRolledIndices,
      lastAutoSelectedIndices,
      lastAutoCombinations,
      lastEventType,
      lastEventSummary,
      lastTurnPlayerName,
      lastTurnPoints,
      lastPenaltyMessage: penaltyMessage,
      rollHistory,
      finishedAt: nowIso,
    };
  }

  const nextPlayerIndex = (state.currentPlayerIndex + 1) % updatedPlayers.length;
  const nextRound = Math.min(...updatedPlayers.map((p) => p.roundsPlayed)) + 1;

  return {
    ...state,
    players: updatedPlayers,
    currentPlayerIndex: nextPlayerIndex,
    currentRound: nextRound,
    turnPhase: 'ready_to_roll',
    turnScore: 0,
    turnRollCount: 0,
    dice: tableDice,
    lastRolledIndices,
    lastAutoSelectedIndices,
    lastAutoCombinations,
    lastEventType,
    lastEventSummary,
    lastTurnPlayerName,
    lastTurnPoints,
    lastPenaltyMessage: penaltyMessage,
    rollHistory,
  };
}

/**
 * Applies a single-turn roll of all 6 dice with:
 * - Automatic detection & selection of all valid combinations (2..6 equal faces)
 * - Special Rule 1: Six 1s ([1,1,1,1,1,1]) -> zeroes the active player's TOTAL score
 * - Special Rule 2: Straight 1-2-3-4-5-6 -> swaps total scores between the two players
 * - Automatic end of turn without reshuffling the dice on the board
 */
export function applyDiceRoll(
  state: FarkleMatchState,
  rolledValues: readonly FarkleFaceValue[],
  nowIso = new Date().toISOString()
): {
  nextState: FarkleMatchState;
  rolledDice: FarkleDieState[];
  detectedCombinations: FarkleCombination[];
  selectedCombinations: FarkleCombination[];
  pointsEarned: number;
  triggeredSixOnesPenalty: boolean;
  triggeredStraightSwap: boolean;
  penaltyPlayerName: string | null;
  swappedPlayerNames: [string, string] | null;
} {
  if (state.status !== 'active') {
    throw new Error('A partida já foi encerrada.');
  }

  if (rolledValues.length !== FARKLE_DICE_COUNT) {
    throw new Error('É necessário sortear exatamente 6 dados.');
  }

  const allIndices = [0, 1, 2, 3, 4, 5];
  const nextDice: FarkleDieState[] = allIndices.map((index) => {
    const face = rolledValues[index];
    if (!isValidFaceValue(face)) {
      throw new Error(`Valor de dado inválido: ${face}`);
    }
    return {
      index,
      value: face,
      locked: false,
      scoredInRoll: null,
    };
  });

  const activeIndex = state.currentPlayerIndex;
  const activePlayer = state.players[activeIndex];
  const nextRollNumber = 1;
  const sixOnes = isSixOnesPenalty(nextDice);
  const straightSwap = !sixOnes && isStraightOneToSix(nextDice);

  // Rule 1: Six 1s -> Zeroes active player's TOTAL score
  if (sixOnes) {
    const previousScore = activePlayer.score;
    const penaltyMsg =
      previousScore > 0
        ? `Penalidade 6×1! ${activePlayer.name} tirou seis faces 1 e teve o placar total zerado (de ${previousScore} para 0 pts).`
        : `Penalidade 6×1! ${activePlayer.name} tirou seis faces 1 e manteve o placar total em 0 pts.`;

    const updatedPlayers = state.players.map((p, idx) =>
      idx === activeIndex
        ? { ...p, score: 0, roundsPlayed: p.roundsPlayed + 1 }
        : p
    );

    const logEntry: FarkleRollLogEntry = {
      id: `roll-${state.rollHistory.length + 1}-${nextRollNumber}`,
      roundNumber: state.currentRound,
      rollNumberInTurn: nextRollNumber,
      playerId: activePlayer.id,
      playerName: activePlayer.name,
      playerColor: activePlayer.color,
      rolledDiceIndices: allIndices,
      rolledValues: [...rolledValues],
      allDiceValues: nextDice.map((d) => d.value),
      detectedCombinations: [],
      selectedCombinations: [],
      pointsEarned: 0,
      isSixOnesPenalty: true,
      isStraightSwap: false,
      previousTotalScore: previousScore,
      turnEnded: true,
      timestamp: nowIso,
    };

    const nextState = advanceAfterAutoTurn({
      state,
      updatedPlayers,
      rolledDice: nextDice,
      lastRolledIndices: allIndices,
      lastAutoSelectedIndices: [],
      lastAutoCombinations: [],
      lastEventType: 'six_ones',
      lastEventSummary: penaltyMsg,
      lastTurnPlayerName: activePlayer.name,
      lastTurnPoints: 0,
      penaltyMessage: penaltyMsg,
      rollHistory: [logEntry, ...state.rollHistory],
      nowIso,
    });

    return {
      nextState,
      rolledDice: nextDice,
      detectedCombinations: [],
      selectedCombinations: [],
      pointsEarned: 0,
      triggeredSixOnesPenalty: true,
      triggeredStraightSwap: false,
      penaltyPlayerName: activePlayer.name,
      swappedPlayerNames: null,
    };
  }

  // Rule 2: Straight 1, 2, 3, 4, 5, 6 -> Swaps total scores between the two players
  if (straightSwap) {
    const opponentIndex = (activeIndex + 1) % state.players.length;
    const opponent = state.players[opponentIndex];
    const activePrevScore = activePlayer.score;
    const opponentPrevScore = opponent.score;

    const updatedPlayers = state.players.map((p, idx) => {
      if (idx === activeIndex) {
        return {
          ...p,
          score: opponentPrevScore,
          roundsPlayed: p.roundsPlayed + 1,
        };
      }
      if (idx === opponentIndex) {
        return {
          ...p,
          score: activePrevScore,
        };
      }
      return p;
    });

    const swapMsg = `Sequência 1-2-3-4-5-6! Os placares totais de ${activePlayer.name} (${activePrevScore} pts) e ${opponent.name} (${opponentPrevScore} pts) foram invertidos!`;

    const logEntry: FarkleRollLogEntry = {
      id: `roll-${state.rollHistory.length + 1}-${nextRollNumber}`,
      roundNumber: state.currentRound,
      rollNumberInTurn: nextRollNumber,
      playerId: activePlayer.id,
      playerName: activePlayer.name,
      playerColor: activePlayer.color,
      rolledDiceIndices: allIndices,
      rolledValues: [...rolledValues],
      allDiceValues: nextDice.map((d) => d.value),
      detectedCombinations: [],
      selectedCombinations: [],
      pointsEarned: 0,
      isSixOnesPenalty: false,
      isStraightSwap: true,
      swappedWithPlayerName: opponent.name,
      previousTotalScore: activePrevScore,
      turnEnded: true,
      timestamp: nowIso,
    };

    const nextState = advanceAfterAutoTurn({
      state,
      updatedPlayers,
      rolledDice: nextDice,
      lastRolledIndices: allIndices,
      lastAutoSelectedIndices: allIndices,
      lastAutoCombinations: [],
      lastEventType: 'straight_swap',
      lastEventSummary: swapMsg,
      lastTurnPlayerName: activePlayer.name,
      lastTurnPoints: 0,
      penaltyMessage: null,
      rollHistory: [logEntry, ...state.rollHistory],
      nowIso,
    });

    return {
      nextState,
      rolledDice: nextDice,
      detectedCombinations: [],
      selectedCombinations: [],
      pointsEarned: 0,
      triggeredSixOnesPenalty: false,
      triggeredStraightSwap: true,
      penaltyPlayerName: null,
      swappedPlayerNames: [activePlayer.name, opponent.name],
    };
  }

  // Standard Rule: Automatically select ALL detected combinations (2..6 equal dice) and end turn automatically
  const detectedCombinations = detectAvailableCombinations(nextDice);
  const pointsEarned = detectedCombinations.reduce((sum, c) => sum + c.points, 0);
  const autoSelectedIndices = detectedCombinations
    .flatMap((c) => c.diceIndices)
    .sort((a, b) => a - b);

  const updatedPlayers = state.players.map((p, idx) =>
    idx === activeIndex
      ? {
          ...p,
          score: p.score + pointsEarned,
          roundsPlayed: p.roundsPlayed + 1,
        }
      : p
  );

  const comboBreakdown = detectedCombinations
    .map((c) => `${c.count}× face ${c.faceValue} (${c.points} pts)`)
    .join(' + ');

  const eventSummary =
    pointsEarned > 0
      ? `${activePlayer.name} pontuou +${pointsEarned} pts automaticamente: ${comboBreakdown}.`
      : `${activePlayer.name} não formou combinações nesta jogada (0 pts).`;

  const logEntry: FarkleRollLogEntry = {
    id: `roll-${state.rollHistory.length + 1}-${nextRollNumber}`,
    roundNumber: state.currentRound,
    rollNumberInTurn: nextRollNumber,
    playerId: activePlayer.id,
    playerName: activePlayer.name,
    playerColor: activePlayer.color,
    rolledDiceIndices: allIndices,
    rolledValues: [...rolledValues],
    allDiceValues: nextDice.map((d) => d.value),
    detectedCombinations,
    selectedCombinations: detectedCombinations,
    pointsEarned,
    isSixOnesPenalty: false,
    isStraightSwap: false,
    turnEnded: true,
    timestamp: nowIso,
  };

  const nextState = advanceAfterAutoTurn({
    state,
    updatedPlayers,
    rolledDice: nextDice,
    lastRolledIndices: allIndices,
    lastAutoSelectedIndices: autoSelectedIndices,
    lastAutoCombinations: detectedCombinations,
    lastEventType: 'normal',
    lastEventSummary: eventSummary,
    lastTurnPlayerName: activePlayer.name,
    lastTurnPoints: pointsEarned,
    penaltyMessage: null,
    rollHistory: [logEntry, ...state.rollHistory],
    nowIso,
  });

  return {
    nextState,
    rolledDice: nextDice,
    detectedCombinations,
    selectedCombinations: detectedCombinations,
    pointsEarned,
    triggeredSixOnesPenalty: false,
    triggeredStraightSwap: false,
    penaltyPlayerName: null,
    swappedPlayerNames: null,
  };
}

/**
 * Finishes an active match immediately (for free mode or manual finish).
 */
export function applyFinishMatch(
  state: FarkleMatchState,
  nowIso = new Date().toISOString()
): FarkleMatchState {
  if (state.status === 'finished') {
    return state;
  }

  return {
    ...state,
    status: 'finished',
    turnScore: 0,
    turnPhase: 'ready_to_roll',
    finishedAt: nowIso,
  };
}

/**
 * Computes sorted ranking (highest score first) and tie-aware winner(s).
 */
export function getFarkleRankingSummary(
  players: readonly FarkleMatchPlayer[]
): FarkleRankingSummary {
  const ranking = [...players].sort(
    (a, b) => b.score - a.score || a.orderIndex - b.orderIndex
  );
  const topScore = ranking.length > 0 ? ranking[0].score : 0;
  const winners = ranking.filter((p) => p.score === topScore);
  return {
    ranking,
    winners,
    topScore,
    isTie: winners.length > 1,
  };
}

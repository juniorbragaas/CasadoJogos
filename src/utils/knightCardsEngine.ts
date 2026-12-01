export const KNIGHT_DECK_SIZE = 100;
export const KNIGHT_WINS_PER_CARD = 50;
export const KNIGHT_LOSSES_PER_CARD = 49;
export const KNIGHT_MIN_ROUNDS = 2;
export const KNIGHT_MAX_ROUNDS = 100;
export const KNIGHT_STORAGE_KEY = 'brinque_cavaleiro_das_cartas_state_v1';

export type KnightPlayerId = 'p1' | 'p2';
export type DeckChoice = 'own' | 'opponent';
export type RoundOutcomeWinner = KnightPlayerId | 'draw';

export interface CardRange {
  start: number;
  end: number;
}

export interface CardComparisonResult {
  cardA: number;
  cardB: number;
  winner: 'A' | 'B' | 'draw';
  winnerCard: number | null;
  loserCard: number | null;
  circularDistance: number;
  reason: string;
}

export interface KnightRoundRecord {
  roundNumber: number;
  chooser: KnightPlayerId;
  deckChoice: DeckChoice;
  chosenDeckOwner: KnightPlayerId;
  p1Card: number;
  p2Card: number;
  p1SourceDeck: KnightPlayerId;
  p2SourceDeck: KnightPlayerId;
  winner: RoundOutcomeWinner;
  reason: string;
  p1ScoreAfter: number;
  p2ScoreAfter: number;
  nextChooser: KnightPlayerId;
  timestamp: string;
}

export interface KnightMatchState {
  version: 1;
  matchId: string;
  player1Name: string;
  player2Name: string;
  player1RoundsChoice: number;
  player2RoundsChoice: number;
  exactRoundsAverage: number;
  roundsAdjustedToEven: boolean;
  totalRounds: number;
  deck1: number[];
  deck2: number[];
  usedDeck1: number[];
  usedDeck2: number[];
  p1Score: number;
  p2Score: number;
  startingPlayer: KnightPlayerId;
  currentChooser: KnightPlayerId;
  history: KnightRoundRecord[];
  status: 'playing' | 'finished';
  matchWinner: RoundOutcomeWinner | null;
  createdAt: string;
}

export interface CreateKnightMatchConfig {
  player1Name: string;
  player2Name: string;
  player1RoundsChoice: number;
  player2RoundsChoice: number;
}

export interface RoundsCalculationResult {
  totalRounds: number;
  exactAverage: number;
  adjustedToEven: boolean;
}

export function assertValidCardNumber(cardNumber: number): void {
  if (
    !Number.isInteger(cardNumber) ||
    cardNumber < 1 ||
    cardNumber > KNIGHT_DECK_SIZE
  ) {
    throw new Error(
      `Número de carta inválido: ${cardNumber}. Deve ser um inteiro entre 1 e ${KNIGHT_DECK_SIZE}.`
    );
  }
}

export function formatCardNumber(cardNumber: number): string {
  assertValidCardNumber(cardNumber);
  return String(cardNumber).padStart(3, '0');
}

export function getCardName(cardNumber: number): string {
  return `Elemento ${formatCardNumber(cardNumber)}`;
}

/**
 * Clockwise circular distance from `fromCard` to `toCard` on the 1..100 ring.
 * Returns 0 when cards are equal, or 1..99 otherwise.
 */
export function getCircularDistance(fromCard: number, toCard: number): number {
  assertValidCardNumber(fromCard);
  assertValidCardNumber(toCard);
  return (
    (((toCard - fromCard) % KNIGHT_DECK_SIZE) + KNIGHT_DECK_SIZE) %
    KNIGHT_DECK_SIZE
  );
}

/**
 * Returns the exact 50 card numbers defeated by `cardNumber`
 * (the next 50 clockwise positions on the 1..100 ring).
 */
export function getBeatenCards(cardNumber: number): number[] {
  assertValidCardNumber(cardNumber);
  const beaten: number[] = [];
  for (let offset = 1; offset <= KNIGHT_WINS_PER_CARD; offset++) {
    beaten.push(((cardNumber - 1 + offset) % KNIGHT_DECK_SIZE) + 1);
  }
  return beaten;
}

/**
 * Returns the exact 49 card numbers that defeat `cardNumber`
 * (clockwise positions 51..99 on the 1..100 ring).
 */
export function getLostToCards(cardNumber: number): number[] {
  assertValidCardNumber(cardNumber);
  const lostTo: number[] = [];
  for (
    let offset = KNIGHT_WINS_PER_CARD + 1;
    offset < KNIGHT_DECK_SIZE;
    offset++
  ) {
    lostTo.push(((cardNumber - 1 + offset) % KNIGHT_DECK_SIZE) + 1);
  }
  return lostTo;
}

/**
 * Compresses the 50 beaten cards into 1 or 2 readable contiguous ranges.
 * Examples:
 * - Card 001 -> [{ start: 2, end: 51 }]
 * - Card 050 -> [{ start: 51, end: 100 }]
 * - Card 070 -> [{ start: 71, end: 100 }, { start: 1, end: 20 }]
 * - Card 100 -> [{ start: 1, end: 50 }]
 */
export function getBeatenRanges(cardNumber: number): CardRange[] {
  assertValidCardNumber(cardNumber);
  if (cardNumber === KNIGHT_DECK_SIZE) {
    return [{ start: 1, end: KNIGHT_WINS_PER_CARD }];
  }
  const firstStart = cardNumber + 1;
  const firstEnd = cardNumber + KNIGHT_WINS_PER_CARD;
  if (firstEnd <= KNIGHT_DECK_SIZE) {
    return [{ start: firstStart, end: firstEnd }];
  }
  return [
    { start: firstStart, end: KNIGHT_DECK_SIZE },
    { start: 1, end: firstEnd - KNIGHT_DECK_SIZE },
  ];
}

export function formatBeatenRanges(cardNumber: number): string {
  const ranges = getBeatenRanges(cardNumber);
  return ranges
    .map((r) =>
      r.start === r.end
        ? formatCardNumber(r.start)
        : `${formatCardNumber(r.start)} até ${formatCardNumber(r.end)}`
    )
    .join(' e ');
}

/**
 * Centralized official confrontation comparison function.
 * For any two distinct cards A and B:
 * - Computes clockwise circular distance from A to B.
 * - If B lies within the next 50 positions of A (1 <= diff <= 50), A wins.
 * - Otherwise (51 <= diff <= 99), B wins.
 * - Zero draws exist for distinct cards.
 * - Only if A === B (same number drawn simultaneously from two independent decks)
 *   is an exceptional draw returned.
 */
export function compareCards(
  cardA: number,
  cardB: number
): CardComparisonResult {
  assertValidCardNumber(cardA);
  assertValidCardNumber(cardB);

  const labelA = formatCardNumber(cardA);
  const labelB = formatCardNumber(cardB);

  if (cardA === cardB) {
    return {
      cardA,
      cardB,
      winner: 'draw',
      winnerCard: null,
      loserCard: null,
      circularDistance: 0,
      reason: `Empate excepcional: ambos retiraram a carta ${labelA}. O direito de escolha permanece com o jogador que iniciou a rodada.`,
    };
  }

  const diff = getCircularDistance(cardA, cardB);
  if (diff >= 1 && diff <= KNIGHT_WINS_PER_CARD) {
    return {
      cardA,
      cardB,
      winner: 'A',
      winnerCard: cardA,
      loserCard: cardB,
      circularDistance: diff,
      reason: `A carta ${labelA} vence a carta ${labelB} segundo a tabela circular de confrontos.`,
    };
  }

  return {
    cardA,
    cardB,
    winner: 'B',
    winnerCard: cardB,
    loserCard: cardA,
    circularDistance: diff,
    reason: `A carta ${labelB} vence a carta ${labelA} segundo a tabela circular de confrontos.`,
  };
}

export function validatePlayerRoundsChoice(value: number): {
  valid: boolean;
  error?: string;
} {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    return {
      valid: false,
      error: 'Informe um número inteiro par entre 2 e 100.',
    };
  }
  if (value < KNIGHT_MIN_ROUNDS || value > KNIGHT_MAX_ROUNDS) {
    return {
      valid: false,
      error: `A quantidade deve estar entre ${KNIGHT_MIN_ROUNDS} e ${KNIGHT_MAX_ROUNDS} rodadas.`,
    };
  }
  if (value % 2 !== 0) {
    return {
      valid: false,
      error: 'Apenas números pares são permitidos (ex.: 2, 4, 10, 20, 30).',
    };
  }
  return { valid: true };
}

export function calculateMatchRounds(
  player1RoundsChoice: number,
  player2RoundsChoice: number
): RoundsCalculationResult {
  const v1 = validatePlayerRoundsChoice(player1RoundsChoice);
  if (!v1.valid) {
    throw new Error(`Jogador 1: ${v1.error}`);
  }
  const v2 = validatePlayerRoundsChoice(player2RoundsChoice);
  if (!v2.valid) {
    throw new Error(`Jogador 2: ${v2.error}`);
  }

  const exactAverage = (player1RoundsChoice + player2RoundsChoice) / 2;
  if (exactAverage % 2 === 0) {
    return {
      totalRounds: exactAverage,
      exactAverage,
      adjustedToEven: false,
    };
  }

  // Ensure final round count always stays an even integer within [2, 100]
  const totalRounds = Math.min(KNIGHT_MAX_ROUNDS, exactAverage + 1);
  return {
    totalRounds,
    exactAverage,
    adjustedToEven: true,
  };
}

export function secureRandomFloat(): number {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] / 4294967296;
  }
  return Math.random();
}

export function createShuffledDeck(
  randomFn: () => number = secureRandomFloat
): number[] {
  const deck = Array.from({ length: KNIGHT_DECK_SIZE }, (_, idx) => idx + 1);
  for (let i = deck.length - 1; i > 0; i--) {
    const raw = randomFn();
    const clamped = Math.min(Math.max(raw, 0), 0.999999999);
    const j = Math.floor(clamped * (i + 1));
    const temp = deck[i];
    deck[i] = deck[j];
    deck[j] = temp;
  }
  return deck;
}

export function createMatchState(
  config: CreateKnightMatchConfig,
  randomFn: () => number = secureRandomFloat
): KnightMatchState {
  const p1Name = config.player1Name.trim();
  const p2Name = config.player2Name.trim();
  if (!p1Name) {
    throw new Error('Informe o nome do Jogador 1.');
  }
  if (!p2Name) {
    throw new Error('Informe o nome do Jogador 2.');
  }

  const roundsInfo = calculateMatchRounds(
    config.player1RoundsChoice,
    config.player2RoundsChoice
  );

  const deck1 = createShuffledDeck(randomFn);
  const deck2 = createShuffledDeck(randomFn);
  const startingPlayer: KnightPlayerId = randomFn() < 0.5 ? 'p1' : 'p2';

  return {
    version: 1,
    matchId: `kcc_${Date.now().toString(36)}_${Math.floor(randomFn() * 1e6).toString(36)}`,
    player1Name: p1Name,
    player2Name: p2Name,
    player1RoundsChoice: config.player1RoundsChoice,
    player2RoundsChoice: config.player2RoundsChoice,
    exactRoundsAverage: roundsInfo.exactAverage,
    roundsAdjustedToEven: roundsInfo.adjustedToEven,
    totalRounds: roundsInfo.totalRounds,
    deck1,
    deck2,
    usedDeck1: [],
    usedDeck2: [],
    p1Score: 0,
    p2Score: 0,
    startingPlayer,
    currentChooser: startingPlayer,
    history: [],
    status: 'playing',
    matchWinner: null,
    createdAt: new Date().toISOString(),
  };
}

export function getDeckAssignments(
  chooser: KnightPlayerId,
  deckChoice: DeckChoice
): {
  chosenDeckOwner: KnightPlayerId;
  p1SourceDeck: KnightPlayerId;
  p2SourceDeck: KnightPlayerId;
} {
  const opponent: KnightPlayerId = chooser === 'p1' ? 'p2' : 'p1';
  const chosenDeckOwner: KnightPlayerId =
    deckChoice === 'own' ? chooser : opponent;

  if (chooser === 'p1') {
    return {
      chosenDeckOwner,
      p1SourceDeck: chosenDeckOwner,
      p2SourceDeck: chosenDeckOwner === 'p1' ? 'p2' : 'p1',
    };
  }
  return {
    chosenDeckOwner,
    p2SourceDeck: chosenDeckOwner,
    p1SourceDeck: chosenDeckOwner === 'p1' ? 'p2' : 'p1',
  };
}

export function playRound(
  state: KnightMatchState,
  deckChoice: DeckChoice,
  randomFn: () => number = secureRandomFloat
): { nextState: KnightMatchState; record: KnightRoundRecord } {
  if (state.status !== 'playing') {
    throw new Error('A partida já foi encerrada. Novas retiradas estão bloqueadas.');
  }
  if (state.history.length >= state.totalRounds) {
    throw new Error('Todas as rodadas configuradas já foram concluídas.');
  }
  if (state.deck1.length === 0 || state.deck2.length === 0) {
    throw new Error('Não há cartas suficientes disponíveis nos baralhos.');
  }

  const nextDeck1 = [...state.deck1];
  const nextDeck2 = [...state.deck2];

  const idx1 = Math.floor(
    Math.min(Math.max(randomFn(), 0), 0.999999999) * nextDeck1.length
  );
  const idx2 = Math.floor(
    Math.min(Math.max(randomFn(), 0), 0.999999999) * nextDeck2.length
  );

  const [drawnFromDeck1] = nextDeck1.splice(idx1, 1);
  const [drawnFromDeck2] = nextDeck2.splice(idx2, 1);

  const { chosenDeckOwner, p1SourceDeck, p2SourceDeck } = getDeckAssignments(
    state.currentChooser,
    deckChoice
  );

  const p1Card = p1SourceDeck === 'p1' ? drawnFromDeck1 : drawnFromDeck2;
  const p2Card = p2SourceDeck === 'p1' ? drawnFromDeck1 : drawnFromDeck2;

  // Compare from the active chooser's perspective so card A is the round initiator
  const chooserCard = state.currentChooser === 'p1' ? p1Card : p2Card;
  const otherCard = state.currentChooser === 'p1' ? p2Card : p1Card;
  const comparison = compareCards(chooserCard, otherCard);

  let winner: RoundOutcomeWinner;
  if (comparison.winner === 'draw') {
    winner = 'draw';
  } else if (comparison.winner === 'A') {
    winner = state.currentChooser;
  } else {
    winner = state.currentChooser === 'p1' ? 'p2' : 'p1';
  }

  const p1ScoreAfter = state.p1Score + (winner === 'p1' ? 1 : 0);
  const p2ScoreAfter = state.p2Score + (winner === 'p2' ? 1 : 0);
  const nextChooser: KnightPlayerId =
    winner === 'draw' ? state.currentChooser : winner;

  const roundNumber = state.history.length + 1;
  const record: KnightRoundRecord = {
    roundNumber,
    chooser: state.currentChooser,
    deckChoice,
    chosenDeckOwner,
    p1Card,
    p2Card,
    p1SourceDeck,
    p2SourceDeck,
    winner,
    reason: comparison.reason,
    p1ScoreAfter,
    p2ScoreAfter,
    nextChooser,
    timestamp: new Date().toISOString(),
  };

  const nextHistory = [...state.history, record];
  const isFinished = nextHistory.length >= state.totalRounds;
  let matchWinner: RoundOutcomeWinner | null = null;
  if (isFinished) {
    if (p1ScoreAfter > p2ScoreAfter) {
      matchWinner = 'p1';
    } else if (p2ScoreAfter > p1ScoreAfter) {
      matchWinner = 'p2';
    } else {
      matchWinner = 'draw';
    }
  }

  const nextState: KnightMatchState = {
    ...state,
    deck1: nextDeck1,
    deck2: nextDeck2,
    usedDeck1: [...state.usedDeck1, drawnFromDeck1],
    usedDeck2: [...state.usedDeck2, drawnFromDeck2],
    p1Score: p1ScoreAfter,
    p2Score: p2ScoreAfter,
    currentChooser: nextChooser,
    history: nextHistory,
    status: isFinished ? 'finished' : 'playing',
    matchWinner,
  };

  return { nextState, record };
}

export function isValidKnightMatchState(
  candidate: unknown
): candidate is KnightMatchState {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<KnightMatchState>;
  if (s.version !== 1) return false;
  if (typeof s.player1Name !== 'string' || typeof s.player2Name !== 'string') {
    return false;
  }
  if (
    !Array.isArray(s.deck1) ||
    !Array.isArray(s.deck2) ||
    !Array.isArray(s.usedDeck1) ||
    !Array.isArray(s.usedDeck2) ||
    !Array.isArray(s.history)
  ) {
    return false;
  }
  if (
    s.deck1.length + s.usedDeck1.length !== KNIGHT_DECK_SIZE ||
    s.deck2.length + s.usedDeck2.length !== KNIGHT_DECK_SIZE
  ) {
    return false;
  }
  if (
    typeof s.totalRounds !== 'number' ||
    s.totalRounds < KNIGHT_MIN_ROUNDS ||
    s.totalRounds > KNIGHT_MAX_ROUNDS ||
    s.totalRounds % 2 !== 0
  ) {
    return false;
  }
  if (s.status !== 'playing' && s.status !== 'finished') return false;
  if (s.currentChooser !== 'p1' && s.currentChooser !== 'p2') return false;
  return true;
}

export function loadPersistedKnightMatch(): KnightMatchState | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(KNIGHT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidKnightMatchState(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedKnightMatch(state: KnightMatchState | null): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (!state) {
      window.localStorage.removeItem(KNIGHT_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(KNIGHT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export type DotsPlayerId = 1 | 2;

export type DotsAvatarId =
  | 'coroa'
  | 'raio'
  | 'foguete'
  | 'dragao'
  | 'escudo'
  | 'estrela'
  | 'raposa'
  | 'robo'
  | 'leao'
  | 'trofeu';

export type DotsThemeId = 'estudio' | 'noturno' | 'arcade' | 'madeira';

export type DotsBoardPreset = '10x10' | '12x12' | '15x15' | '20x20' | 'custom';

export type DotsSpecialFigureKind = 'star' | 'diamond' | 'trophy';

export type DotsSurpriseEffectId =
  | 'bonus50'
  | 'undoOpponent'
  | 'extraTwoMoves'
  | 'removeEdge'
  | 'penalty50';

export type DotsEdgeOrientation = 'h' | 'v';

/** Canonical edge key: `h:row:col` or `v:row:col` */
export type DotsEdgeKey = `${DotsEdgeOrientation}:${number}:${number}`;

export type DotsGameStatus = 'playing' | 'paused' | 'finished';

export type DotsScreen = 'menu' | 'setup' | 'playing' | 'ranking' | 'rules' | 'settings';

export type DotsRankingFilter = 'all' | 'champions' | 'boardSize' | 'recent';

export interface DotsPlayerProfile {
  id: DotsPlayerId;
  name: string;
  avatar: DotsAvatarId;
  color: string;
  colorSoft: string;
  colorBorder: string;
  score: number;
  squaresCount: number;
}

export interface DotsCellState {
  row: number;
  col: number;
  owner: DotsPlayerId | null;
  /** Original special figure placed before match start (immutable) */
  specialFigure: DotsSpecialFigureKind | null;
  /** True once the special figure points have been awarded (prevents double counting) */
  specialFigureConsumed: boolean;
  /** True if this cell started with a hidden '?' mystery box */
  hasMystery: boolean;
  /** True once the mystery '?' box has been triggered (prevents double triggering) */
  mysteryTriggered: boolean;
  /** Exact points awarded to the current owner (1 + specialFigure bonus if claimed on this capture) */
  awardedPoints: number;
  /** True when a previously conquered square was undone by Prêmio 2 and its 4 edges remain drawn */
  wasUndone: boolean;
}

export interface DotsBoardConfig {
  /** Number of dot rows (minimum 10) */
  rows: number;
  /** Number of dot columns (minimum 10) */
  cols: number;
}

export interface DotsSpecialDistributionConfig {
  stars: number;
  diamonds: number;
  trophies: number;
  mysteries: number;
}

export interface DotsGameState {
  matchId: string;
  board: DotsBoardConfig;
  status: DotsGameStatus;
  players: Record<DotsPlayerId, DotsPlayerProfile>;
  startingPlayer: DotsPlayerId;
  currentTurn: DotsPlayerId;
  /** Guaranteed extra non-capturing moves banked via Prêmio 3 */
  extraMovesRemaining: number;
  /** Drawn edges mapped to the player who drew them */
  edges: Record<DotsEdgeKey, DotsPlayerId>;
  /** (rows - 1) x (cols - 1) grid of squares */
  cells: DotsCellState[][];
  totalSquares: number;
  capturedSquares: number;
  moveCount: number;
  lastEdgeKey: DotsEdgeKey | null;
  lastCapturedCells: { row: number; col: number }[];
  winner: DotsPlayerId | 'draw' | null;
  createdAt: string;
  updatedAt: string;
  /** Prevents duplicate ranking entries for the same finished match */
  rankingSaved: boolean;
}

export interface DotsMovePopupEvent {
  id: string;
  row: number;
  col: number;
  text: string;
  subtext?: string;
  tone: 'blue' | 'red' | 'gold' | 'positive' | 'negative' | 'purple';
  kind: 'square' | 'special' | 'mystery' | 'penalty' | 'undo' | 'removeEdge';
}

export interface DotsSurpriseOutcome {
  row: number;
  col: number;
  rolledEffect: DotsSurpriseEffectId;
  appliedEffect: DotsSurpriseEffectId;
  convertedToBonus: boolean;
  title: string;
  description: string;
  pointsDelta: number;
  affectedCell?: { row: number; col: number; previousOwner: DotsPlayerId; pointsRemoved: number };
  removedEdgeKey?: DotsEdgeKey;
}

export interface DotsMoveResult {
  valid: boolean;
  reason?: string;
  state: DotsGameState;
  actingPlayer: DotsPlayerId;
  edgeKey?: DotsEdgeKey;
  reclaimedCell?: { row: number; col: number };
  capturedCells: {
    row: number;
    col: number;
    basePoints: number;
    specialFigure: DotsSpecialFigureKind | null;
    specialPoints: number;
    mysteryOutcome: DotsSurpriseOutcome | null;
  }[];
  surpriseOutcomes: DotsSurpriseOutcome[];
  popups: DotsMovePopupEvent[];
  removedEdgeKeys: DotsEdgeKey[];
  undoneCells: { row: number; col: number }[];
  turnKept: boolean;
  finishedNow: boolean;
}

export interface DotsRankingRecord {
  id: string;
  matchId: string;
  playerId: DotsPlayerId;
  playerName: string;
  avatar: DotsAvatarId;
  score: number;
  squaresCount: number;
  boardSizeLabel: string; // e.g. "10×10"
  rows: number;
  cols: number;
  playedAt: string;
  result: 'campeao' | 'vice-campeao' | 'empate';
  opponentName: string;
  opponentScore: number;
}

export interface DotsSettings {
  soundEnabled: boolean;
  animationsEnabled: boolean;
  volume: number; // 0..1
  themeId: DotsThemeId;
}

export interface DotsAvatarOption {
  id: DotsAvatarId;
  label: string;
}

export const DOTS_AVATARS: DotsAvatarOption[] = [
  { id: 'coroa', label: 'Coroa' },
  { id: 'raio', label: 'Raio' },
  { id: 'foguete', label: 'Foguete' },
  { id: 'dragao', label: 'Dragão' },
  { id: 'escudo', label: 'Escudo' },
  { id: 'estrela', label: 'Estrela' },
  { id: 'raposa', label: 'Raposa' },
  { id: 'robo', label: 'Robô' },
  { id: 'leao', label: 'Leão' },
  { id: 'trofeu', label: 'Troféu' },
];

export interface DotsThemePalette {
  id: DotsThemeId;
  name: string;
  description: string;
  shellBg: string;
  surfaceBg: string;
  surfaceBorder: string;
  boardBg: string;
  boardFrame: string;
  dotColor: string;
  guideLineColor: string;
  textPrimary: string;
  textSecondary: string;
  isDark: boolean;
  previewSwatches: [string, string, string];
}

export const DOTS_THEMES: Record<DotsThemeId, DotsThemePalette> = {
  estudio: {
    id: 'estudio',
    name: 'Estúdio Claro',
    description: 'Tabuleiro luminoso de alto contraste com traços nítidos.',
    shellBg: '#F1F5F9',
    surfaceBg: '#FFFFFF',
    surfaceBorder: '#E2E8F0',
    boardBg: '#FCFDFE',
    boardFrame: '#CBD5E1',
    dotColor: '#1E293B',
    guideLineColor: 'rgba(148, 163, 184, 0.28)',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    isDark: false,
    previewSwatches: ['#FCFDFE', '#2563EB', '#DC2626'],
  },
  noturno: {
    id: 'noturno',
    name: 'Arena Noturna',
    description: 'Fundo escuro elegante que destaca os traços azul e vermelho.',
    shellBg: '#090F1E',
    surfaceBg: '#111B33',
    surfaceBorder: '#1E2D4D',
    boardBg: '#0D1528',
    boardFrame: '#25385E',
    dotColor: '#E2E8F0',
    guideLineColor: 'rgba(148, 163, 184, 0.16)',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    isDark: true,
    previewSwatches: ['#0D1528', '#3B82F6', '#EF4444'],
  },
  arcade: {
    id: 'arcade',
    name: 'Arcade Pop',
    description: 'Índigo vibrante com peças luminosas e clima competitivo.',
    shellBg: '#131032',
    surfaceBg: '#1E1A4A',
    surfaceBorder: '#352E7A',
    boardBg: '#17133B',
    boardFrame: '#4338CA',
    dotColor: '#FDE68A',
    guideLineColor: 'rgba(165, 180, 252, 0.18)',
    textPrimary: '#F8FAFC',
    textSecondary: '#C7D2FE',
    isDark: true,
    previewSwatches: ['#17133B', '#38BDF8', '#FB7185'],
  },
  madeira: {
    id: 'madeira',
    name: 'Tabuleiro Clássico',
    description: 'Papel quente e moldura amadeirada inspirada em jogos de mesa.',
    shellBg: '#F4EFE6',
    surfaceBg: '#FFFDF8',
    surfaceBorder: '#DDD1BD',
    boardBg: '#FBF7EE',
    boardFrame: '#C5B091',
    dotColor: '#3B2A1E',
    guideLineColor: 'rgba(138, 111, 78, 0.22)',
    textPrimary: '#261A12',
    textSecondary: '#6B5644',
    isDark: false,
    previewSwatches: ['#FBF7EE', '#1D4ED8', '#B91C1C'],
  },
};

export const DOTS_MIN_DIMENSION = 10;
export const DOTS_MAX_DIMENSION = 25;

export const DOTS_SPECIAL_VALUES: Record<DotsSpecialFigureKind, number> = {
  star: 10,
  diamond: 20,
  trophy: 30,
};

export const DOTS_SPECIAL_LABELS: Record<DotsSpecialFigureKind, string> = {
  star: 'Estrela Dourada',
  diamond: 'Diamante',
  trophy: 'Troféu',
};

export const DOTS_PLAYER_COLORS: Record<
  DotsPlayerId,
  { solid: string; soft: string; border: string; hover: string }
> = {
  1: {
    solid: '#2563EB',
    soft: 'rgba(37, 99, 235, 0.24)',
    border: '#1D4ED8',
    hover: 'rgba(37, 99, 235, 0.45)',
  },
  2: {
    solid: '#DC2626',
    soft: 'rgba(220, 38, 38, 0.24)',
    border: '#B91C1C',
    hover: 'rgba(220, 38, 38, 0.45)',
  },
};

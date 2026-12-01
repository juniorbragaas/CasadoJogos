export type SnakeEduScreen =
  | 'menu'
  | 'setup'
  | 'character'
  | 'playing'
  | 'ranking'
  | 'phrases'
  | 'settings'
  | 'history';

export type SnakeDirection = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type SnakeDifficulty = 'facil' | 'medio' | 'dificil';

export type SnakeCharacterModelId =
  | 'classica'
  | 'aventureira'
  | 'princesa'
  | 'cientista'
  | 'estrelinha'
  | 'esportista';

export type SnakeAvatarId =
  | 'sol'
  | 'arco_iris'
  | 'borboleta'
  | 'coruja'
  | 'estrela'
  | 'flor'
  | 'foguete'
  | 'abelha';

export type SnakePhraseCategory =
  | 'Higiene pessoal'
  | 'Saúde'
  | 'Educação'
  | 'Meio ambiente'
  | 'Respeito'
  | 'Segurança'
  | 'Alimentação'
  | 'Amizade';

export type SnakeObstacleKind =
  | 'pedra'
  | 'arvore'
  | 'tronco'
  | 'arbusto'
  | 'montanha'
  | 'caixa';

export interface SnakeColorPalette {
  id: string;
  name: string;
  body: string;
  belly: string;
  stripe: string;
  outline: string;
}

export interface SnakeCharacterModel {
  id: SnakeCharacterModelId;
  name: string;
  description: string;
  accessoryLabel: string;
  defaultColorId: string;
}

export interface SnakePhraseItem {
  id: string;
  text: string;
  category: SnakePhraseCategory;
  active: boolean;
  isDefault?: boolean;
}

export interface SnakePlayerProfile {
  name: string;
  characterId: SnakeCharacterModelId;
  colorId: string;
  avatarId: SnakeAvatarId;
}

export interface SnakeSettings {
  difficulty: SnakeDifficulty;
  initialSpeed: number; // cells/sec (2.8..7.5)
  maxSpeed: number; // cells/sec (4.5..11.0)
  obstacleCount: number; // 0..18
  sfxVolume: number; // 0..100
  narrationVolume: number; // 0..100
  narrationEnabled: boolean;
  musicEnabled: boolean;
  showDirectionalPad: boolean;
}

export interface GridPoint {
  x: number;
  y: number;
}

export interface BoardLetterItem {
  id: string;
  char: string; // Uppercase display character (e.g. 'Ã', 'L')
  sequenceIndex: number; // Index among collectible letters of the phrase
  x: number;
  y: number;
  collected: boolean;
  tileColor: string;
}

export interface BoardObstacleItem {
  id: string;
  kind: SnakeObstacleKind;
  x: number;
  y: number;
}

export interface PhraseToken {
  char: string;
  isSpace: boolean;
  collectibleIndex: number; // -1 for spaces/punctuation
  vividColor: string;
}

export interface SnakeMatchRecord {
  id: string;
  playedAt: string;
  playerName: string;
  avatarId: SnakeAvatarId;
  characterId: SnakeCharacterModelId;
  score: number;
  phrasesCompleted: number;
  correctLetters: number;
  errors: number;
  durationSeconds: number;
  outcome: 'all_completed' | 'ended_by_player' | 'game_over';
}

export interface SnakeLiveHud {
  score: number;
  phrasesCompleted: number;
  totalActivePhrases: number;
  correctLetters: number;
  errors: number;
  maxErrors: number;
  currentPhraseText: string;
  currentPhraseCategory: SnakePhraseCategory;
  collectedCount: number;
  totalCollectibleInPhrase: number;
  nextExpectedChar: string;
  lastCollectedIndex: number;
  elapsedSeconds: number;
  feedbackBanner: {
    text: string;
    tone: 'good' | 'error' | 'obstacle';
  } | null;
}

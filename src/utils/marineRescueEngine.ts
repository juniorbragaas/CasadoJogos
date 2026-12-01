export const MARINE_GOAL_SCORE = 10_000;
export const MARINE_MAX_BUBBLES = 8;
export const MARINE_MAX_LEVEL = 10;
export const MARINE_POINTS_PER_LEVEL = 1_000;
export const MARINE_INITIAL_LIVES = 1;
export const MARINE_REDUCED_SHOTS = 2;
export const MARINE_ENLARGED_SHOTS = 3;
export const MARINE_BOSS_BASE_BALLS = 4;
export const MARINE_BOSS_BASE_HP = 5;
export const MARINE_BOSS_MAX_ZOOM = 10;

export type MarineCharacterId =
  | 'mergulhador'
  | 'tubarao'
  | 'polvo'
  | 'tartaruga'
  | 'golfinho'
  | 'peixe-palhaco'
  | 'cavalo-marinho'
  | 'pinguim'
  | 'lula'
  | 'caranguejo';

export type MarineWeaponId = 'water' | 'arrow';
export type BubbleSize = 'small' | 'medium' | 'large';
export type BubbleKind = 'animal' | 'surprise';
export type CrosshairEffect = 'normal' | 'enlarged' | 'reduced';
export type SurpriseOutcome = 'enlarge' | 'reduce';
export type MarineGameStatus = 'playing' | 'won' | 'lost';
export type MarineDefeatReason = 'surface-animal' | 'boss-ball' | null;

export type MarineAnimalSpecies =
  | 'peixe'
  | 'tartaruga'
  | 'golfinho'
  | 'polvo'
  | 'cavalo-marinho'
  | 'estrela-do-mar'
  | 'caranguejo'
  | 'peixe-palhaco';

export type MarineBossSpecies =
  | 'polvo'
  | 'tubarao'
  | 'caranguejo'
  | 'lula'
  | 'tartaruga'
  | 'golfinho'
  | 'cavalo-marinho'
  | 'peixe-palhaco'
  | 'estrela-do-mar';

export interface MarineBossInfo {
  species: MarineBossSpecies;
  name: string;
  accent: string;
}

export const MARINE_BOSS_CATALOG: MarineBossInfo[] = [
  { species: 'polvo', name: 'Polvo Abissal', accent: '#C084FC' },
  { species: 'tubarao', name: 'Tubarão Gigante', accent: '#60A5FA' },
  { species: 'caranguejo', name: 'Caranguejo Colossal', accent: '#F87171' },
  { species: 'lula', name: 'Lula Kraken', accent: '#F472B6' },
  { species: 'tartaruga', name: 'Tartaruga Ancestral', accent: '#34D399' },
  { species: 'golfinho', name: 'Golfinho Tempestade', accent: '#22D3EE' },
  { species: 'cavalo-marinho', name: 'Cavalo-Marinho Real', accent: '#FBBF24' },
  { species: 'peixe-palhaco', name: 'Peixe-Palhaço Feroz', accent: '#FB923C' },
  { species: 'estrela-do-mar', name: 'Estrela Abissal', accent: '#FB7185' },
];

export interface BossRedBall {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  x: number;
  y: number;
  /** Continuous zoom progress from 0 (spawned far away) to 10 (max zoom impact). */
  zoomProgress: number;
  /** Discrete 1..10 zoom position shown to the player. */
  zoomPosition: number;
  zoomSpeedPerSec: number;
  radius: number;
  age: number;
}

export type MarineBossPhase = 'entering' | 'fighting' | 'retreating';

export interface MarineBossState {
  bossNumber: number;
  species: MarineBossSpecies;
  name: string;
  accent: string;
  phase: MarineBossPhase;
  phaseTimer: number;
  x: number;
  y: number;
  baseY: number;
  hitRadius: number;
  maxHp: number;
  hp: number;
  hitsTaken: number;
  hitCooldown: number;
  totalBalls: number;
  ballsSpawned: number;
  ballsEliminated: number;
  launchCooldown: number;
  windupTimer: number;
  recoilTimer: number;
  redBalls: BossRedBall[];
}

export interface MarineCharacterOption {
  id: MarineCharacterId;
  name: string;
  tagline: string;
  accent: string;
}

export interface MarineWeaponOption {
  id: MarineWeaponId;
  name: string;
  subtitle: string;
  description: string;
  accent: string;
}

export const MARINE_CHARACTERS: MarineCharacterOption[] = [
  {
    id: 'mergulhador',
    name: 'Mergulhador',
    tagline: 'Guardião dos recifes',
    accent: '#38BDF8',
  },
  {
    id: 'tubarao',
    name: 'Tubarão',
    tagline: 'Protetor veloz',
    accent: '#60A5FA',
  },
  {
    id: 'polvo',
    name: 'Polvo',
    tagline: 'Mestre dos tentáculos',
    accent: '#C084FC',
  },
  {
    id: 'tartaruga',
    name: 'Tartaruga marinha',
    tagline: 'Navegadora serena',
    accent: '#34D399',
  },
  {
    id: 'golfinho',
    name: 'Golfinho',
    tagline: 'Acrobata das ondas',
    accent: '#22D3EE',
  },
  {
    id: 'peixe-palhaco',
    name: 'Peixe-palhaço',
    tagline: 'Faísca dos corais',
    accent: '#FB923C',
  },
  {
    id: 'cavalo-marinho',
    name: 'Cavalo-marinho',
    tagline: 'Sentinela dourado',
    accent: '#FBBF24',
  },
  {
    id: 'pinguim',
    name: 'Pinguim',
    tagline: 'Mergulho polar',
    accent: '#94A3B8',
  },
  {
    id: 'lula',
    name: 'Lula',
    tagline: 'Propulsão abissal',
    accent: '#F472B6',
  },
  {
    id: 'caranguejo',
    name: 'Caranguejo',
    tagline: 'Pinças certeiras',
    accent: '#F87171',
  },
];

export const MARINE_WEAPONS: MarineWeaponOption[] = [
  {
    id: 'water',
    name: 'Lançador de Água',
    subtitle: 'Arma 1 · Jatos pressurizados',
    description:
      'Dispara jatos de água com animação de gotas e respingos ao atingir cada bolha.',
    accent: '#0EA5E9',
  },
  {
    id: 'arrow',
    name: 'Lançador de Flechas',
    subtitle: 'Arma 2 · Flechas aquáticas',
    description:
      'Dispara pequenas flechas aquáticas com rastro luminoso e impacto preciso.',
    accent: '#F59E0B',
  },
];

export const MARINE_ANIMAL_SPECIES_LIST: MarineAnimalSpecies[] = [
  'peixe',
  'tartaruga',
  'golfinho',
  'polvo',
  'cavalo-marinho',
  'estrela-do-mar',
  'caranguejo',
  'peixe-palhaco',
];

export const BUBBLE_POINTS_BY_SIZE: Record<BubbleSize, number> = {
  small: 50,
  medium: 100,
  large: 200,
};

export const SURPRISE_BUBBLE_POINTS = 100;

export interface LevelDifficulty {
  level: number;
  speedMultiplier: number;
  baseRiseSpeedPxPerSec: number;
  spawnIntervalSec: number;
}

export interface MarineBubble {
  id: number;
  kind: BubbleKind;
  size: BubbleSize;
  radius: number;
  x: number;
  baseX: number;
  y: number;
  riseSpeed: number;
  swayAmplitude: number;
  swayFrequency: number;
  swayPhase: number;
  age: number;
  species: MarineAnimalSpecies | null;
  points: number;
}

export interface MarineProjectile {
  id: number;
  weapon: MarineWeaponId;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number; // 0..1
  duration: number;
  hit: boolean;
}

export interface RescuedAnimalEntity {
  id: number;
  species: MarineAnimalSpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  facing: 1 | -1;
  celebration: boolean;
}

export interface WaterParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  age: number;
  maxAge: number;
  kind: 'drop' | 'ring' | 'spark';
}

export interface FloatingScorePopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
}

export interface MarineNoticeBanner {
  text: string;
  tone: 'positive' | 'negative' | 'level' | 'danger';
  age: number;
  maxAge: number;
}

export interface MarineRescueConfig {
  arenaWidth: number;
  arenaHeight: number;
  characterId: MarineCharacterId;
  weaponId: MarineWeaponId;
  surfaceY?: number;
  initialScore?: number;
}

export interface MarineRescueState {
  status: MarineGameStatus;
  arenaWidth: number;
  arenaHeight: number;
  surfaceY: number;
  characterId: MarineCharacterId;
  weaponId: MarineWeaponId;
  lives: number;
  score: number;
  level: number;
  maxLevelReached: number;
  bubblesPopped: number;
  animalsRescued: number;
  animalsLost: number;
  shotsFired: number;
  shotsHit: number;
  rescuedSpecies: MarineAnimalSpecies[];
  crosshairX: number;
  crosshairY: number;
  baseCrosshairRadius: number;
  crosshairEffect: CrosshairEffect;
  effectShotsRemaining: number;
  crosshairPulse: number;
  lastShotFeedback: {
    x: number;
    y: number;
    hit: boolean;
    age: number;
    maxAge: number;
  } | null;
  bubbles: MarineBubble[];
  projectiles: MarineProjectile[];
  freedAnimals: RescuedAnimalEntity[];
  particles: WaterParticle[];
  popups: FloatingScorePopup[];
  banner: MarineNoticeBanner | null;
  lostBubble: MarineBubble | null;
  defeatReason: MarineDefeatReason;
  nextBossScoreThreshold: number;
  bossCountTriggered: number;
  bossesDefeated: number;
  bossBallsDestroyed: number;
  lastBossSpecies: MarineBossSpecies | null;
  boss: MarineBossState | null;
  impactedBossBall: BossRedBall | null;
  screenShake: number;
  spawnTimer: number;
  nextEntityId: number;
  elapsedSec: number;
}

export interface FireShotResult {
  fired: boolean;
  hit: boolean;
  poppedBubble: MarineBubble | null;
  hitBossBall: BossRedBall | null;
  hitBossBody: boolean;
  pointsAwarded: number;
  surpriseOutcome: SurpriseOutcome | null;
  leveledUpTo: number | null;
  bossTriggered: MarineBossState | null;
  bossDefeatedNow: boolean;
  wonNow: boolean;
}

export interface StepResult {
  lostNow: boolean;
  lostBubble: MarineBubble | null;
  defeatReason: MarineDefeatReason;
  surpriseExpiredAtSurface: boolean;
  bossBallLaunched: boolean;
  bossExitedNow: boolean;
}

export interface MarineRankingEntry {
  id: number;
  playerName: string;
  characterId: MarineCharacterId;
  weaponId: MarineWeaponId;
  score: number;
  durationSec: number;
  levelReached: number;
  animalsRescued: number;
  bubblesPopped: number;
  outcome: 'won' | 'lost';
  createdAt: string;
}

export function formatMarinePlayTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function sortMarineRankingEntries(
  entries: MarineRankingEntry[]
): MarineRankingEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Faster completion/play time breaks ties in favor of quicker players
    if (a.durationSec !== b.durationSec) return a.durationSec - b.durationSec;
    if (b.animalsRescued !== a.animalsRescued) {
      return b.animalsRescued - a.animalsRescued;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function getLevelForScore(score: number): number {
  const safe = Math.max(0, Math.floor(score));
  if (safe >= MARINE_GOAL_SCORE) return MARINE_MAX_LEVEL;
  return Math.min(
    MARINE_MAX_LEVEL,
    Math.floor(safe / MARINE_POINTS_PER_LEVEL) + 1
  );
}

export function getLevelDifficulty(level: number): LevelDifficulty {
  const clamped = Math.max(1, Math.min(MARINE_MAX_LEVEL, Math.floor(level)));
  // Smooth progressive arcade ramp: Lv1 (1.0x) -> Lv10 (2.26x)
  const speedMultiplier = Number((1 + (clamped - 1) * 0.14).toFixed(3));
  const baseRiseSpeedPxPerSec = 52 * speedMultiplier;
  // Spawn interval tightens from 1.25s at Lv1 down to 0.53s at Lv10
  const spawnIntervalSec = Math.max(0.5, Number((1.25 - (clamped - 1) * 0.08).toFixed(3)));
  return {
    level: clamped,
    speedMultiplier,
    baseRiseSpeedPxPerSec,
    spawnIntervalSec,
  };
}

export function getCrosshairRadius(
  baseRadius: number,
  effect: CrosshairEffect
): number {
  if (effect === 'enlarged') return Math.round(baseRadius * 1.65);
  if (effect === 'reduced') return Math.max(12, Math.round(baseRadius * 0.55));
  return Math.round(baseRadius);
}

export function getBubbleRadiusForSize(
  size: BubbleSize,
  arenaWidth: number
): number {
  const scale = arenaWidth < 520 ? 0.84 : 1;
  if (size === 'small') return Math.round(23 * scale);
  if (size === 'medium') return Math.round(33 * scale);
  return Math.round(44 * scale);
}

export function getBubblePoints(kind: BubbleKind, size: BubbleSize): number {
  if (kind === 'surprise') return SURPRISE_BUBBLE_POINTS;
  return BUBBLE_POINTS_BY_SIZE[size];
}

export function getBossBallCount(bossNumber: number): number {
  const safeBossNum = Math.max(1, Math.floor(bossNumber));
  return MARINE_BOSS_BASE_BALLS + (safeBossNum - 1);
}

export function getBossMaxHp(bossNumber: number): number {
  const safeBossNum = Math.max(1, Math.floor(bossNumber));
  return MARINE_BOSS_BASE_HP + (safeBossNum - 1);
}

export function getBossHitRadius(arenaWidth: number): number {
  const scale = arenaWidth < 520 ? 0.72 : 1;
  return Math.round(70 * scale);
}

export function getBossRedBallRadius(
  zoomProgress: number,
  arenaWidth: number
): number {
  const clamped = Math.max(0, Math.min(MARINE_BOSS_MAX_ZOOM, zoomProgress));
  const t = clamped / MARINE_BOSS_MAX_ZOOM; // 0..1
  const viewportScale = arenaWidth < 520 ? 0.78 : 1;
  // Perspective zoom curve: starts small far away (~13px) and looms huge at zoom 10 (~92px)
  const rawRadius = 13 + Math.pow(t, 1.55) * 79;
  return Math.round(rawRadius * viewportScale);
}

export function selectBossInfo(
  bossNumber: number,
  lastBossSpecies: MarineBossSpecies | null,
  randomFn: () => number = Math.random
): MarineBossInfo {
  // First boss is always the Octopus ("O primeiro chefe pode ser um polvo")
  if (bossNumber <= 1) {
    return MARINE_BOSS_CATALOG[0];
  }
  const candidates = MARINE_BOSS_CATALOG.filter(
    (entry) => entry.species !== lastBossSpecies
  );
  const pool = candidates.length > 0 ? candidates : MARINE_BOSS_CATALOG;
  const idx = Math.floor(randomFn() * pool.length) % pool.length;
  return pool[idx];
}

export function triggerMarineBoss(
  state: MarineRescueState,
  bossNumber: number,
  randomFn: () => number = Math.random
): MarineBossState {
  const info = selectBossInfo(bossNumber, state.lastBossSpecies, randomFn);
  const totalBalls = getBossBallCount(bossNumber);
  const maxHp = getBossMaxHp(bossNumber);
  const baseY = Math.max(
    state.surfaceY + 122,
    Math.min(state.arenaHeight * 0.44, state.arenaHeight - 170)
  );

  const boss: MarineBossState = {
    bossNumber,
    species: info.species,
    name: info.name,
    accent: info.accent,
    phase: 'entering',
    phaseTimer: 0,
    x: state.arenaWidth / 2,
    y: baseY + 46,
    baseY,
    hitRadius: getBossHitRadius(state.arenaWidth),
    maxHp,
    hp: maxHp,
    hitsTaken: 0,
    hitCooldown: 0,
    totalBalls,
    ballsSpawned: 0,
    ballsEliminated: 0,
    launchCooldown: 0.45,
    windupTimer: 0,
    recoilTimer: 0,
    redBalls: [],
  };

  state.boss = boss;
  state.lastBossSpecies = info.species;
  state.screenShake = Math.max(state.screenShake, 0.45);
  state.banner = {
    text: `CHEFÃO! ${info.name.toUpperCase()} · ACERTE ${maxHp} TIROS PARA ELIMINAR!`,
    tone: 'danger',
    age: 0,
    maxAge: 2.6,
  };
  return boss;
}

export function spawnBossRedBall(
  state: MarineRescueState,
  randomFn: () => number = Math.random,
  overrides?: { targetX?: number; targetY?: number }
): BossRedBall | null {
  const boss = state.boss;
  if (!boss || state.status !== 'playing') return null;
  // Stop spawning new red balls once the boss's HP reaches 0
  if (boss.hp <= 0) return null;

  const padX = Math.max(70, Math.round(state.arenaWidth * 0.14));
  const minY = Math.max(state.surfaceY + 86, Math.round(state.arenaHeight * 0.24));
  const maxY = Math.max(minY + 40, Math.round(state.arenaHeight - 115));

  let targetX =
    overrides?.targetX ??
    padX + randomFn() * Math.max(40, state.arenaWidth - padX * 2);
  let targetY =
    overrides?.targetY ??
    minY + randomFn() * Math.max(40, maxY - minY);

  if (overrides?.targetX === undefined && boss.redBalls.length > 0) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const cx = padX + randomFn() * Math.max(40, state.arenaWidth - padX * 2);
      const cy = minY + randomFn() * Math.max(40, maxY - minY);
      const tooClose = boss.redBalls.some(
        (b) => Math.hypot(b.targetX - cx, b.targetY - cy) < 110
      );
      targetX = cx;
      targetY = cy;
      if (!tooClose) break;
    }
  }

  const startX = boss.x;
  const startY = boss.y + 8;
  // Smooth escalation across boss levels: ~4.9s at Boss #1 down to ~3.15s at Boss #9
  const zoomSpeedPerSec = Number(
    (2.05 + Math.min(8, Math.max(0, boss.bossNumber - 1)) * 0.14).toFixed(3)
  );

  const ball: BossRedBall = {
    id: state.nextEntityId++,
    startX,
    startY,
    targetX,
    targetY,
    x: startX,
    y: startY,
    zoomProgress: 0,
    zoomPosition: 1,
    zoomSpeedPerSec,
    radius: getBossRedBallRadius(0, state.arenaWidth),
    age: 0,
  };

  boss.redBalls.push(ball);
  boss.ballsSpawned += 1;
  return ball;
}

export function createMarineRescueState(
  config: MarineRescueConfig
): MarineRescueState {
  const width = Math.max(320, Math.round(config.arenaWidth));
  const height = Math.max(320, Math.round(config.arenaHeight));
  const surfaceY = config.surfaceY ?? Math.round(Math.min(54, height * 0.095));
  const baseCrosshairRadius = width < 520 ? 22 : 26;
  const initialScore = Math.max(
    0,
    Math.min(MARINE_GOAL_SCORE - 50, Math.floor(config.initialScore ?? 0))
  );
  const initialLevel = getLevelForScore(initialScore);
  const initialBossCount = Math.floor(initialScore / MARINE_POINTS_PER_LEVEL);
  const nextBossScoreThreshold =
    (initialBossCount + 1) * MARINE_POINTS_PER_LEVEL;

  return {
    status: 'playing',
    arenaWidth: width,
    arenaHeight: height,
    surfaceY,
    characterId: config.characterId,
    weaponId: config.weaponId,
    lives: MARINE_INITIAL_LIVES,
    score: initialScore,
    level: initialLevel,
    maxLevelReached: initialLevel,
    bubblesPopped: 0,
    animalsRescued: 0,
    animalsLost: 0,
    shotsFired: 0,
    shotsHit: 0,
    rescuedSpecies: [],
    crosshairX: width / 2,
    crosshairY: height * 0.5,
    baseCrosshairRadius,
    crosshairEffect: 'normal',
    effectShotsRemaining: 0,
    crosshairPulse: 0,
    lastShotFeedback: null,
    bubbles: [],
    projectiles: [],
    freedAnimals: [],
    particles: [],
    popups: [],
    banner: null,
    lostBubble: null,
    defeatReason: null,
    nextBossScoreThreshold,
    bossCountTriggered: initialBossCount,
    bossesDefeated: initialBossCount,
    bossBallsDestroyed: 0,
    lastBossSpecies: initialBossCount > 0 ? 'polvo' : null,
    boss: null,
    impactedBossBall: null,
    screenShake: 0,
    spawnTimer: 0.2,
    nextEntityId: 1,
    elapsedSec: 0,
  };
}

export function resizeMarineArena(
  state: MarineRescueState,
  newWidth: number,
  newHeight: number
): void {
  const width = Math.max(320, Math.round(newWidth));
  const height = Math.max(320, Math.round(newHeight));
  const scaleX = width / state.arenaWidth;
  const scaleY = height / state.arenaHeight;

  state.arenaWidth = width;
  state.arenaHeight = height;
  state.surfaceY = Math.round(Math.min(54, height * 0.095));
  state.baseCrosshairRadius = width < 520 ? 22 : 26;
  state.crosshairX = Math.max(0, Math.min(width, state.crosshairX * scaleX));
  state.crosshairY = Math.max(0, Math.min(height, state.crosshairY * scaleY));

  for (const bubble of state.bubbles) {
    bubble.radius = getBubbleRadiusForSize(bubble.size, width);
    bubble.baseX = Math.max(
      bubble.radius + 12,
      Math.min(width - bubble.radius - 12, bubble.baseX * scaleX)
    );
    bubble.x = Math.max(
      bubble.radius + 10,
      Math.min(width - bubble.radius - 10, bubble.x * scaleX)
    );
    bubble.y = Math.max(state.surfaceY + bubble.radius + 4, bubble.y * scaleY);
  }

  if (state.boss) {
    state.boss.x = Math.max(80, Math.min(width - 80, state.boss.x * scaleX));
    state.boss.baseY = Math.max(
      state.surfaceY + 122,
      Math.min(height * 0.44, height - 170)
    );
    state.boss.y = Math.max(state.surfaceY + 96, state.boss.y * scaleY);
    state.boss.hitRadius = getBossHitRadius(width);
    for (const ball of state.boss.redBalls) {
      ball.startX *= scaleX;
      ball.startY *= scaleY;
      ball.targetX = Math.max(48, Math.min(width - 48, ball.targetX * scaleX));
      ball.targetY = Math.max(
        state.surfaceY + 60,
        Math.min(height - 70, ball.targetY * scaleY)
      );
      ball.x *= scaleX;
      ball.y *= scaleY;
      ball.radius = getBossRedBallRadius(ball.zoomProgress, width);
    }
  }
}

export function spawnMarineBubble(
  state: MarineRescueState,
  randomFn: () => number = Math.random,
  overrides?: {
    kind?: BubbleKind;
    size?: BubbleSize;
    species?: MarineAnimalSpecies;
    x?: number;
    y?: number;
  }
): MarineBubble | null {
  if (state.status !== 'playing') return null;
  // During boss encounters, bubbles stop spawning and stop rising
  if (state.boss !== null) return null;
  // Hard invariant: never exceed 8 simultaneous bubbles on screen
  if (state.bubbles.length >= MARINE_MAX_BUBBLES) return null;

  const rKind = randomFn();
  const kind: BubbleKind =
    overrides?.kind ?? (rKind < 0.2 ? 'surprise' : 'animal');

  const rSize = randomFn();
  const size: BubbleSize =
    overrides?.size ??
    (rSize < 0.34 ? 'small' : rSize < 0.68 ? 'medium' : 'large');

  const radius = getBubbleRadiusForSize(size, state.arenaWidth);
  const margin = radius + 24;
  const usableWidth = Math.max(40, state.arenaWidth - margin * 2);

  // Pick a horizontal spawn slot that avoids stacking directly on top of another recent bubble
  let baseX = overrides?.x ?? margin + randomFn() * usableWidth;
  if (overrides?.x === undefined) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = margin + randomFn() * usableWidth;
      const tooClose = state.bubbles.some(
        (b) => Math.abs(b.x - candidate) < (b.radius + radius) * 0.85 && b.y > state.arenaHeight * 0.68
      );
      baseX = candidate;
      if (!tooClose) break;
    }
  }

  const spawnY =
    overrides?.y ??
    state.arenaHeight - 28 + randomFn() * 34;

  const difficulty = getLevelDifficulty(state.level);
  // Small bubbles are slightly nimbler, large bubbles slightly steadier
  const sizeSpeedFactor =
    size === 'small' ? 1.1 : size === 'medium' ? 1.0 : 0.9;
  const randomVariance = 0.9 + randomFn() * 0.22;
  const riseSpeed =
    difficulty.baseRiseSpeedPxPerSec * sizeSpeedFactor * randomVariance;

  const species: MarineAnimalSpecies | null =
    kind === 'animal'
      ? overrides?.species ??
        MARINE_ANIMAL_SPECIES_LIST[
          Math.floor(randomFn() * MARINE_ANIMAL_SPECIES_LIST.length) %
            MARINE_ANIMAL_SPECIES_LIST.length
        ]
      : null;

  const bubble: MarineBubble = {
    id: state.nextEntityId++,
    kind,
    size,
    radius,
    x: baseX,
    baseX,
    y: spawnY,
    riseSpeed,
    swayAmplitude: 10 + randomFn() * 18,
    swayFrequency: 1.2 + randomFn() * 1.1,
    swayPhase: randomFn() * Math.PI * 2,
    age: 0,
    species,
    points: getBubblePoints(kind, size),
  };

  state.bubbles.push(bubble);
  return bubble;
}

function addPopParticles(
  state: MarineRescueState,
  x: number,
  y: number,
  radius: number,
  weapon: MarineWeaponId,
  isSurprise: boolean,
  randomFn: () => number
): void {
  // Expanding water shock ring
  state.particles.push({
    id: state.nextEntityId++,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: radius * 0.65,
    color: isSurprise
      ? '#FDE047'
      : weapon === 'water'
        ? '#7DD3FC'
        : '#FBBF24',
    age: 0,
    maxAge: 0.34,
    kind: 'ring',
  });

  const dropletCount = weapon === 'water' ? 14 : 10;
  for (let i = 0; i < dropletCount; i++) {
    const angle = (Math.PI * 2 * i) / dropletCount + (randomFn() - 0.5) * 0.35;
    const speed = 70 + randomFn() * 150;
    state.particles.push({
      id: state.nextEntityId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      radius: 2.5 + randomFn() * 3.8,
      color: isSurprise
        ? i % 2 === 0
          ? '#FDE047'
          : '#F472B6'
        : weapon === 'water'
          ? i % 2 === 0
            ? '#BAE6FD'
            : '#38BDF8'
          : i % 2 === 0
            ? '#FEF08A'
            : '#38BDF8',
      age: 0,
      maxAge: 0.42 + randomFn() * 0.25,
      kind: weapon === 'arrow' && i % 3 === 0 ? 'spark' : 'drop',
    });
  }
}

function addBossBallExplosionParticles(
  state: MarineRescueState,
  x: number,
  y: number,
  radius: number,
  randomFn: () => number
): void {
  state.particles.push({
    id: state.nextEntityId++,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: radius * 0.8,
    color: '#FCA5A5',
    age: 0,
    maxAge: 0.38,
    kind: 'ring',
  });

  for (let i = 0; i < 18; i++) {
    const angle = (Math.PI * 2 * i) / 18 + (randomFn() - 0.5) * 0.3;
    const speed = 95 + randomFn() * 185;
    state.particles.push({
      id: state.nextEntityId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 15,
      radius: 3 + randomFn() * 4.5,
      color: i % 3 === 0 ? '#FEF08A' : i % 2 === 0 ? '#EF4444' : '#FDA4AF',
      age: 0,
      maxAge: 0.45 + randomFn() * 0.25,
      kind: i % 3 === 0 ? 'spark' : 'drop',
    });
  }
}

function spawnFreedAnimal(
  state: MarineRescueState,
  species: MarineAnimalSpecies,
  x: number,
  y: number,
  celebration: boolean,
  randomFn: () => number
): void {
  const facing: 1 | -1 = randomFn() < 0.5 ? 1 : -1;
  const speedBase =
    species === 'golfinho' || species === 'peixe'
      ? 145
      : species === 'tartaruga' || species === 'polvo'
        ? 105
        : species === 'estrela-do-mar' || species === 'cavalo-marinho'
          ? 78
          : 118;

  state.freedAnimals.push({
    id: state.nextEntityId++,
    species,
    x,
    y,
    vx: facing * (speedBase + randomFn() * 45),
    vy: celebration ? (randomFn() - 0.5) * 35 : -18 + (randomFn() - 0.5) * 35,
    age: 0,
    maxAge: celebration ? 999 : 2.6,
    facing,
    celebration,
  });
}

function launchVictoryCelebration(
  state: MarineRescueState,
  randomFn: () => number
): void {
  state.bubbles = [];
  state.boss = null;
  state.freedAnimals = [];
  const speciesPool: MarineAnimalSpecies[] =
    state.rescuedSpecies.length > 0
      ? state.rescuedSpecies.slice(-18)
      : MARINE_ANIMAL_SPECIES_LIST;

  for (const species of speciesPool) {
    const rx = 48 + randomFn() * Math.max(60, state.arenaWidth - 96);
    const ry =
      state.surfaceY +
      56 +
      randomFn() * Math.max(80, state.arenaHeight - state.surfaceY - 140);
    spawnFreedAnimal(state, species, rx, ry, true, randomFn);
  }
}

export function fireMarineShot(
  state: MarineRescueState,
  targetX: number,
  targetY: number,
  randomFn: () => number = Math.random,
  forcedSurpriseOutcome?: SurpriseOutcome
): FireShotResult {
  if (state.status !== 'playing') {
    return {
      fired: false,
      hit: false,
      poppedBubble: null,
      hitBossBall: null,
      hitBossBody: false,
      pointsAwarded: 0,
      surpriseOutcome: null,
      leveledUpTo: null,
      bossTriggered: null,
      bossDefeatedNow: false,
      wonNow: false,
    };
  }

  const clampedX = Math.max(0, Math.min(state.arenaWidth, targetX));
  const clampedY = Math.max(0, Math.min(state.arenaHeight, targetY));

  state.crosshairX = clampedX;
  state.crosshairY = clampedY;
  state.shotsFired += 1;
  state.crosshairPulse = 1;

  // Use the active crosshair radius for THIS shot's collision check
  const activeCrosshairRadius = getCrosshairRadius(
    state.baseCrosshairRadius,
    state.crosshairEffect
  );

  // Consume 1 shot from any currently active temporary crosshair effect
  const consumeCrosshairEffect = () => {
    if (state.crosshairEffect !== 'normal' && state.effectShotsRemaining > 0) {
      state.effectShotsRemaining -= 1;
      if (state.effectShotsRemaining <= 0) {
        state.crosshairEffect = 'normal';
        state.effectShotsRemaining = 0;
      }
    }
  };

  const launcherX = state.arenaWidth / 2;
  const launcherY = state.arenaHeight - 26;

  // =========================================================================
  // BOSS MODE TARGETING: Shoot approaching red balls OR the boss itself
  // (frozen bubbles are ignored while boss encounter is active)
  // =========================================================================
  if (state.boss !== null) {
    const boss = state.boss;
    let hitBallIdx = -1;
    let bestScore = -Infinity;

    // 1. Prioritize approaching red balls in front of the boss
    for (let i = 0; i < boss.redBalls.length; i++) {
      const ball = boss.redBalls[i];
      const dist = Math.hypot(ball.x - clampedX, ball.y - clampedY);
      const hitThreshold = ball.radius + activeCrosshairRadius * 0.58;
      if (dist <= hitThreshold) {
        // Prioritize balls closer to the viewer (higher zoomProgress), breaking ties by reticle closeness
        const priority = ball.zoomProgress * 100 - dist;
        if (priority > bestScore) {
          bestScore = priority;
          hitBallIdx = i;
        }
      }
    }

    // 2. If no red ball was hit, check direct hit on the boss body
    let hitBossBody = false;
    if (
      hitBallIdx < 0 &&
      boss.phase === 'fighting' &&
      boss.hp > 0 &&
      boss.hitCooldown <= 0
    ) {
      const distToBoss = Math.hypot(boss.x - clampedX, boss.y - clampedY);
      const bossHitThreshold = boss.hitRadius + activeCrosshairRadius * 0.45;
      if (distToBoss <= bossHitThreshold) {
        hitBossBody = true;
      }
    }

    consumeCrosshairEffect();

    const hitBall = hitBallIdx >= 0;
    const hit = hitBall || hitBossBody;
    const hitTargetX = hitBall
      ? boss.redBalls[hitBallIdx].x
      : hitBossBody
        ? boss.x
        : clampedX;
    const hitTargetY = hitBall
      ? boss.redBalls[hitBallIdx].y
      : hitBossBody
        ? boss.y
        : clampedY;

    state.projectiles.push({
      id: state.nextEntityId++,
      weapon: state.weaponId,
      startX: launcherX,
      startY: launcherY,
      targetX: hitTargetX,
      targetY: hitTargetY,
      progress: 0,
      duration: 0.12,
      hit,
    });

    state.lastShotFeedback = {
      x: clampedX,
      y: clampedY,
      hit,
      age: 0,
      maxAge: 0.28,
    };

    if (!hit) {
      return {
        fired: true,
        hit: false,
        poppedBubble: null,
        hitBossBall: null,
        hitBossBody: false,
        pointsAwarded: 0,
        surpriseOutcome: null,
        leveledUpTo: null,
        bossTriggered: null,
        bossDefeatedNow: false,
        wonNow: false,
      };
    }

    const triggerBossDefeat = (): boolean => {
      if (boss.phase === 'retreating') return false;
      boss.phase = 'retreating';
      boss.phaseTimer = 0;
      boss.windupTimer = 0;
      state.bossesDefeated += 1;
      state.screenShake = Math.max(state.screenShake, 0.65);
      state.banner = {
        text: `${boss.name.toUpperCase()} ELIMINADO! FLUXO NORMAL!`,
        tone: 'positive',
        age: 0,
        maxAge: 2.3,
      };
      return true;
    };

    // Case A: Shot destroyed an approaching red ball
    if (hitBall) {
      const [destroyedBall] = boss.redBalls.splice(hitBallIdx, 1);
      boss.ballsEliminated += 1;
      state.shotsHit += 1;
      state.bossBallsDestroyed += 1;
      state.screenShake = Math.max(state.screenShake, 0.3);

      addBossBallExplosionParticles(
        state,
        destroyedBall.x,
        destroyedBall.y,
        destroyedBall.radius,
        randomFn
      );

      state.popups.push({
        id: state.nextEntityId++,
        x: destroyedBall.x,
        y: destroyedBall.y - 8,
        text: 'BOLA DESTRUÍDA!',
        color: '#FEF08A',
        age: 0,
        maxAge: 0.85,
      });

      let bossDefeatedNow = false;
      if (boss.hp <= 0 && boss.redBalls.length === 0) {
        bossDefeatedNow = triggerBossDefeat();
      }

      return {
        fired: true,
        hit: true,
        poppedBubble: null,
        hitBossBall: destroyedBall,
        hitBossBody: false,
        pointsAwarded: 0,
        surpriseOutcome: null,
        leveledUpTo: null,
        bossTriggered: null,
        bossDefeatedNow,
        wonNow: false,
      };
    }

    // Case B: Direct shot landed on the boss itself!
    boss.hp = Math.max(0, boss.hp - 1);
    boss.hitsTaken += 1;
    boss.recoilTimer = 0.28;
    boss.hitCooldown = 0.2;
    state.shotsHit += 1;
    state.screenShake = Math.max(state.screenShake, 0.42);

    addPopParticles(
      state,
      clampedX,
      clampedY,
      28,
      state.weaponId,
      true,
      randomFn
    );

    state.popups.push({
      id: state.nextEntityId++,
      x: clampedX,
      y: clampedY - 12,
      text:
        boss.hp === 0
          ? 'CHEFÃO SEM VIDA!'
          : `CHEFÃO -1 (${boss.hitsTaken}/${boss.maxHp})`,
      color: boss.hp === 0 ? '#4ADE80' : '#FDE047',
      age: 0,
      maxAge: 0.95,
    });

    let bossDefeatedNow = false;
    if (boss.hp <= 0) {
      boss.windupTimer = 0;
      if (boss.redBalls.length === 0) {
        bossDefeatedNow = triggerBossDefeat();
      } else {
        state.banner = {
          text: 'CHEFÃO ATORDOADO! ELIMINE AS BOLAS VERMELHAS RESTANTES!',
          tone: 'positive',
          age: 0,
          maxAge: 2.4,
        };
      }
    }

    return {
      fired: true,
      hit: true,
      poppedBubble: null,
      hitBossBall: null,
      hitBossBody: true,
      pointsAwarded: 0,
      surpriseOutcome: null,
      leveledUpTo: null,
      bossTriggered: null,
      bossDefeatedNow,
      wonNow: false,
    };
  }

  // =========================================================================
  // NORMAL MODE TARGETING: Pick at most ONE bubble closest to reticle center
  // =========================================================================
  let hitIndex = -1;
  let bestDist = Infinity;
  for (let i = 0; i < state.bubbles.length; i++) {
    const bubble = state.bubbles[i];
    const dx = bubble.x - clampedX;
    const dy = bubble.y - clampedY;
    const dist = Math.hypot(dx, dy);
    const hitThreshold = bubble.radius + activeCrosshairRadius * 0.58;
    if (dist <= hitThreshold && dist < bestDist) {
      bestDist = dist;
      hitIndex = i;
    }
  }

  consumeCrosshairEffect();

  const hit = hitIndex >= 0;

  state.projectiles.push({
    id: state.nextEntityId++,
    weapon: state.weaponId,
    startX: launcherX,
    startY: launcherY,
    targetX: hit ? state.bubbles[hitIndex].x : clampedX,
    targetY: hit ? state.bubbles[hitIndex].y : clampedY,
    progress: 0,
    duration: 0.14,
    hit,
  });

  state.lastShotFeedback = {
    x: clampedX,
    y: clampedY,
    hit,
    age: 0,
    maxAge: 0.28,
  };

  if (!hit) {
    return {
      fired: true,
      hit: false,
      poppedBubble: null,
      hitBossBall: null,
      hitBossBody: false,
      pointsAwarded: 0,
      surpriseOutcome: null,
      leveledUpTo: null,
      bossTriggered: null,
      bossDefeatedNow: false,
      wonNow: false,
    };
  }

  // Pop ONLY the single hit bubble
  const [popped] = state.bubbles.splice(hitIndex, 1);
  state.shotsHit += 1;
  state.bubblesPopped += 1;

  const pointsAwarded = popped.points;
  const prevLevel = state.level;
  state.score += pointsAwarded;
  const nextLevel = getLevelForScore(state.score);
  let leveledUpTo: number | null = null;
  if (nextLevel > prevLevel) {
    state.level = nextLevel;
    state.maxLevelReached = Math.max(state.maxLevelReached, nextLevel);
    leveledUpTo = nextLevel;
  }

  addPopParticles(
    state,
    popped.x,
    popped.y,
    popped.radius,
    state.weaponId,
    popped.kind === 'surprise',
    randomFn
  );

  state.popups.push({
    id: state.nextEntityId++,
    x: popped.x,
    y: popped.y - 6,
    text: `+${pointsAwarded}`,
    color: popped.kind === 'surprise' ? '#FDE047' : '#67E8F9',
    age: 0,
    maxAge: 0.95,
  });

  let surpriseOutcome: SurpriseOutcome | null = null;

  if (popped.kind === 'animal' && popped.species) {
    state.animalsRescued += 1;
    state.rescuedSpecies.push(popped.species);
    spawnFreedAnimal(state, popped.species, popped.x, popped.y, false, randomFn);
  } else if (popped.kind === 'surprise') {
    surpriseOutcome =
      forcedSurpriseOutcome ?? (randomFn() < 0.5 ? 'enlarge' : 'reduce');
    if (surpriseOutcome === 'enlarge') {
      state.crosshairEffect = 'enlarged';
      state.effectShotsRemaining = MARINE_ENLARGED_SHOTS;
      state.banner = {
        text: 'MIRA AMPLIADA!',
        tone: 'positive',
        age: 0,
        maxAge: 1.9,
      };
    } else {
      state.crosshairEffect = 'reduced';
      state.effectShotsRemaining = MARINE_REDUCED_SHOTS;
      state.banner = {
        text: 'MIRA REDUZIDA!',
        tone: 'negative',
        age: 0,
        maxAge: 1.9,
      };
    }
  }

  if (leveledUpTo !== null && state.score < MARINE_GOAL_SCORE) {
    state.banner = {
      text: `NÍVEL ${leveledUpTo}! VELOCIDADE AUMENTADA`,
      tone: 'level',
      age: 0,
      maxAge: 2.1,
    };
  }

  let wonNow = false;
  let bossTriggered: MarineBossState | null = null;

  if (state.score >= MARINE_GOAL_SCORE) {
    state.status = 'won';
    state.level = MARINE_MAX_LEVEL;
    state.maxLevelReached = MARINE_MAX_LEVEL;
    wonNow = true;
    launchVictoryCelebration(state, randomFn);
  } else if (state.score >= state.nextBossScoreThreshold) {
    // Every 1,000 points: spawn a boss and pause rising bubbles
    state.bossCountTriggered += 1;
    state.nextBossScoreThreshold =
      Math.floor(state.score / MARINE_POINTS_PER_LEVEL) *
        MARINE_POINTS_PER_LEVEL +
      MARINE_POINTS_PER_LEVEL;
    bossTriggered = triggerMarineBoss(state, state.bossCountTriggered, randomFn);
  }

  return {
    fired: true,
    hit: true,
    poppedBubble: popped,
    hitBossBall: null,
    hitBossBody: false,
    pointsAwarded,
    surpriseOutcome,
    leveledUpTo,
    bossTriggered,
    bossDefeatedNow: false,
    wonNow,
  };
}

export function stepMarineRescueState(
  state: MarineRescueState,
  dtSeconds: number,
  randomFn: () => number = Math.random
): StepResult {
  const dt = Math.max(0, Math.min(0.1, dtSeconds));
  state.elapsedSec += dt;

  // On defeat: freeze all active gameplay movement immediately
  if (state.status === 'lost') {
    return {
      lostNow: false,
      lostBubble: null,
      defeatReason: state.defeatReason,
      surpriseExpiredAtSurface: false,
      bossBallLaunched: false,
      bossExitedNow: false,
    };
  }

  // On victory: animate all rescued animals swimming happily across the ocean
  if (state.status === 'won') {
    for (const animal of state.freedAnimals) {
      animal.age += dt;
      animal.x += animal.vx * dt;
      animal.y +=
        (animal.vy + Math.sin(animal.age * 3.2 + animal.id) * 28) * dt;

      if (animal.x < -40) {
        animal.x = state.arenaWidth + 36;
      } else if (animal.x > state.arenaWidth + 40) {
        animal.x = -36;
      }
      if (animal.y < state.surfaceY + 42) {
        animal.y = state.surfaceY + 42;
        animal.vy = Math.abs(animal.vy);
      } else if (animal.y > state.arenaHeight - 54) {
        animal.y = state.arenaHeight - 54;
        animal.vy = -Math.abs(animal.vy);
      }
    }
    state.particles = state.particles.filter((p) => {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.age < p.maxAge;
    });
    return {
      lostNow: false,
      lostBubble: null,
      defeatReason: null,
      surpriseExpiredAtSurface: false,
      bossBallLaunched: false,
      bossExitedNow: false,
    };
  }

  // Active playing state
  state.crosshairPulse = Math.max(0, state.crosshairPulse - dt * 5.5);
  state.screenShake = Math.max(0, state.screenShake - dt * 2.4);

  if (state.lastShotFeedback) {
    state.lastShotFeedback.age += dt;
    if (state.lastShotFeedback.age >= state.lastShotFeedback.maxAge) {
      state.lastShotFeedback = null;
    }
  }

  if (state.banner) {
    state.banner.age += dt;
    if (state.banner.age >= state.banner.maxAge) {
      state.banner = null;
    }
  }

  let lostNow = false;
  let lostBubble: MarineBubble | null = null;
  let defeatReason: MarineDefeatReason = null;
  let surpriseExpiredAtSurface = false;
  let bossBallLaunched = false;
  let bossExitedNow = false;

  // =========================================================================
  // BOSS ENCOUNTER STEP: Bubbles stay paused in place while boss attacks
  // =========================================================================
  if (state.boss !== null) {
    const boss = state.boss;
    boss.phaseTimer += dt;
    boss.recoilTimer = Math.max(0, boss.recoilTimer - dt);
    boss.hitCooldown = Math.max(0, boss.hitCooldown - dt);

    if (boss.phase === 'entering') {
      const enterProgress = Math.min(1, boss.phaseTimer / 0.85);
      const eased = 1 - Math.pow(1 - enterProgress, 3);
      boss.x = state.arenaWidth / 2;
      boss.y = boss.baseY + (1 - eased) * 52;
      if (enterProgress >= 1) {
        boss.phase = 'fighting';
        boss.phaseTimer = 0;
        boss.launchCooldown = 0.4;
      }
    } else if (boss.phase === 'fighting') {
      // Menacing lateral patrol in the deep background (slows when stunned at 0 HP)
      const patrolAmp = Math.min(state.arenaWidth * 0.22, 160);
      if (boss.hp > 0) {
        boss.x =
          state.arenaWidth / 2 + Math.sin(boss.phaseTimer * 1.15) * patrolAmp;
        boss.y = boss.baseY + Math.sin(boss.phaseTimer * 2.3) * 10;
      }

      // While boss is NOT eliminated (hp > 0), continuously generate approaching red balls
      const maxConcurrent = Math.min(
        5,
        2 + Math.floor((boss.bossNumber - 1) / 2)
      );
      if (boss.hp > 0 && boss.redBalls.length < maxConcurrent) {
        boss.launchCooldown -= dt;
        // Telegraph windup for 0.36s right before launching a red ball
        boss.windupTimer =
          boss.launchCooldown <= 0.36 && boss.launchCooldown > 0
            ? 1 - boss.launchCooldown / 0.36
            : 0;

        if (boss.launchCooldown <= 0) {
          const launched = spawnBossRedBall(state, randomFn);
          if (launched) {
            bossBallLaunched = true;
          }
          boss.windupTimer = 0;
          const baseCadence = Math.max(
            0.78,
            1.35 - (boss.bossNumber - 1) * 0.06
          );
          boss.launchCooldown = baseCadence * (0.9 + randomFn() * 0.22);
        }
      } else {
        boss.windupTimer = 0;
      }

      // Advance approaching red balls along 1..10 zoom depth curve
      for (const ball of boss.redBalls) {
        ball.age += dt;
        ball.zoomProgress += ball.zoomSpeedPerSec * dt;
        ball.zoomPosition = Math.min(
          MARINE_BOSS_MAX_ZOOM,
          Math.floor(ball.zoomProgress) + 1
        );
        const travelT = Math.min(
          1,
          Math.pow(ball.zoomProgress / MARINE_BOSS_MAX_ZOOM, 0.78)
        );
        ball.x = ball.startX + (ball.targetX - ball.startX) * travelT;
        ball.y = ball.startY + (ball.targetY - ball.startY) * travelT;
        ball.radius = getBossRedBallRadius(ball.zoomProgress, state.arenaWidth);

        if (ball.zoomProgress >= MARINE_BOSS_MAX_ZOOM) {
          // Red ball hit maximum zoom position 10 -> Immediate Game Over!
          ball.zoomProgress = MARINE_BOSS_MAX_ZOOM;
          ball.zoomPosition = MARINE_BOSS_MAX_ZOOM;
          ball.radius = getBossRedBallRadius(
            MARINE_BOSS_MAX_ZOOM,
            state.arenaWidth
          );
          state.status = 'lost';
          state.lives = 0;
          state.defeatReason = 'boss-ball';
          state.impactedBossBall = ball;
          state.screenShake = 1;
          state.banner = {
            text: 'BOLA VERMELHA ATINGIU A TELA!',
            tone: 'danger',
            age: 0,
            maxAge: 99,
          };
          lostNow = true;
          defeatReason = 'boss-ball';
          break;
        }
      }

      if (lostNow) {
        return {
          lostNow,
          lostBubble: null,
          defeatReason,
          surpriseExpiredAtSurface: false,
          bossBallLaunched,
          bossExitedNow: false,
        };
      }
    } else if (boss.phase === 'retreating') {
      const retreatProgress = Math.min(1, boss.phaseTimer / 0.75);
      boss.y = boss.baseY + retreatProgress * 65;
      if (retreatProgress >= 1) {
        state.boss = null;
        bossExitedNow = true;
        // Ensure any paused bubble resumes with fair clearance from the sea surface
        for (const bubble of state.bubbles) {
          const minSafeY = state.surfaceY + bubble.radius + 78;
          if (bubble.y < minSafeY) {
            bubble.y = minSafeY;
          }
        }
        state.spawnTimer = 0.55;
      }
    }
  } else {
    // =========================================================================
    // NORMAL FLOW: Bubbles rise continuously and spawn up to max 8
    // =========================================================================
    const survivingBubbles: MarineBubble[] = [];

    for (const bubble of state.bubbles) {
      bubble.age += dt;
      bubble.y -= bubble.riseSpeed * dt;
      const swayedX =
        bubble.baseX +
        Math.sin(bubble.age * bubble.swayFrequency + bubble.swayPhase) *
          bubble.swayAmplitude;
      bubble.x = Math.max(
        bubble.radius + 10,
        Math.min(state.arenaWidth - bubble.radius - 10, swayedX)
      );

      if (bubble.y - bubble.radius <= state.surfaceY) {
        if (bubble.kind === 'animal') {
          // Immediate defeat on first unrescued marine animal (1 life only)
          bubble.y = state.surfaceY + bubble.radius * 0.55;
          state.status = 'lost';
          state.lives = 0;
          state.animalsLost += 1;
          state.lostBubble = bubble;
          state.defeatReason = 'surface-animal';
          state.banner = {
            text: 'ANIMAL NÃO RESGATADO!',
            tone: 'danger',
            age: 0,
            maxAge: 99,
          };
          lostNow = true;
          lostBubble = bubble;
          defeatReason = 'surface-animal';
          survivingBubbles.push(bubble);
          // Preserve remaining bubbles frozen in place
          const remainingIndex = state.bubbles.indexOf(bubble) + 1;
          for (let j = remainingIndex; j < state.bubbles.length; j++) {
            survivingBubbles.push(state.bubbles[j]);
          }
          break;
        } else {
          // Surprise (?) bubble reaching surface never causes defeat
          surpriseExpiredAtSurface = true;
          state.particles.push({
            id: state.nextEntityId++,
            x: bubble.x,
            y: state.surfaceY + 4,
            vx: 0,
            vy: 0,
            radius: bubble.radius * 0.7,
            color: '#FDE047',
            age: 0,
            maxAge: 0.3,
            kind: 'ring',
          });
          continue;
        }
      }

      survivingBubbles.push(bubble);
    }

    state.bubbles = survivingBubbles;

    if (lostNow) {
      return {
        lostNow,
        lostBubble,
        defeatReason,
        surpriseExpiredAtSurface,
        bossBallLaunched: false,
        bossExitedNow: false,
      };
    }

    // Spawn timer (respecting strict 8-bubble cap)
    const difficulty = getLevelDifficulty(state.level);
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      if (state.bubbles.length < MARINE_MAX_BUBBLES) {
        spawnMarineBubble(state, randomFn);
      }
      state.spawnTimer = difficulty.spawnIntervalSec * (0.85 + randomFn() * 0.3);
    }
  }

  // Update projectiles
  state.projectiles = state.projectiles.filter((proj) => {
    proj.progress += dt / proj.duration;
    return proj.progress < 1;
  });

  // Update freed swimming animals with species-specific motion
  state.freedAnimals = state.freedAnimals.filter((animal) => {
    animal.age += dt;
    const t = animal.age;
    if (animal.species === 'golfinho') {
      animal.x += animal.vx * dt;
      animal.y += Math.sin(t * 7) * 95 * dt - 18 * dt;
    } else if (animal.species === 'polvo') {
      const jetBoost = 0.65 + 0.65 * Math.abs(Math.sin(t * 5));
      animal.x += animal.vx * jetBoost * dt;
      animal.y += (animal.vy - 24 * jetBoost) * dt;
    } else if (animal.species === 'cavalo-marinho') {
      animal.x += animal.vx * 0.75 * dt;
      animal.y += Math.sin(t * 9) * 44 * dt;
    } else if (animal.species === 'caranguejo') {
      animal.x += animal.vx * 1.15 * dt;
      animal.y += (Math.sin(t * 12) * 18 + 18) * dt;
    } else if (animal.species === 'estrela-do-mar') {
      animal.x += animal.vx * 0.65 * dt;
      animal.y += (animal.vy + Math.cos(t * 4) * 30) * dt;
    } else {
      animal.x += animal.vx * dt;
      animal.y += (animal.vy + Math.sin(t * 6) * 36) * dt;
    }
    return (
      animal.age < animal.maxAge &&
      animal.x > -80 &&
      animal.x < state.arenaWidth + 80
    );
  });

  // Update particles & popups
  state.particles = state.particles.filter((p) => {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'drop') {
      p.vy += 120 * dt;
    } else if (p.kind === 'ring') {
      p.radius += 90 * dt;
    }
    return p.age < p.maxAge;
  });

  state.popups = state.popups.filter((pop) => {
    pop.age += dt;
    pop.y -= 48 * dt;
    return pop.age < pop.maxAge;
  });

  return {
    lostNow: false,
    lostBubble: null,
    defeatReason: null,
    surpriseExpiredAtSurface,
    bossBallLaunched,
    bossExitedNow,
  };
}

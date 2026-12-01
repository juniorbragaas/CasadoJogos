import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BoardLetterItem,
  BoardObstacleItem,
  GridPoint,
  SnakeDirection,
  SnakeLiveHud,
  SnakeMatchRecord,
  SnakePhraseItem,
  SnakePlayerProfile,
  SnakeSettings,
} from '../../types/snakeEduTypes';
import {
  getSnakeColorPalette,
  SNAKE_MAX_ERRORS,
} from '../../utils/snakeEduCatalog';
import {
  applyPhraseCompletionBonus,
  computeSnakeSpeedCellsPerSec,
  directionVector,
  evaluateLetterCollection,
  formatDurationClock,
  generateBoardLayout,
  isOppositeDirection,
  parsePhraseTokens,
  pickNextUnusedPhrase,
  resolveObstacleCollision,
  SCORE_OBSTACLE_PENALTY,
  SCORE_PHRASE_BONUS,
} from '../../utils/snakeEduEngine';
import { snakeEduAudio } from '../../services/snakeEduAudio';
import {
  drawEducationalSnake,
  drawLetterTile,
  drawMeadowButterflies,
  drawMeadowStaticLayer,
  drawObstacleSprite,
  SnakeAvatarBadge,
  SnakeMood,
} from './SnakeEduArt';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingCue {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

type ActiveModal =
  | null
  | 'paused'
  | 'phrase_complete'
  | 'all_completed'
  | 'game_over';

interface SnakeEduArenaProps {
  profile: SnakePlayerProfile;
  settings: SnakeSettings;
  phrases: SnakePhraseItem[];
  onRecordMatch: (record: SnakeMatchRecord) => void;
  onExitToMenu: () => void;
  onOpenRanking: () => void;
}

const MAX_PARTICLES = 64;
const MAX_CUES = 16;

function createInitialSnake(gridCols: number, gridRows: number): GridPoint[] {
  const cy = Math.floor(gridRows / 2);
  const cx = Math.max(3, Math.min(5, Math.floor(gridCols / 3)));
  return [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
    { x: cx - 3, y: cy },
  ];
}

export const SnakeEduArena: React.FC<SnakeEduArenaProps> = ({
  profile,
  settings,
  phrases,
  onRecordMatch,
  onExitToMenu,
  onOpenRanking,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activePhrases = useMemo(
    () => phrases.filter((p) => p.active),
    [phrases]
  );
  const palette = useMemo(
    () => getSnakeColorPalette(profile.colorId),
    [profile.colorId]
  );

  const [muted, setMuted] = useState(false);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [completedPhraseSnapshot, setCompletedPhraseSnapshot] = useState<{
    text: string;
    category: string;
    totalScore: number;
    hasNextPhrase: boolean;
  } | null>(null);
  const [finalStats, setFinalStats] = useState<{
    score: number;
    phrasesCompleted: number;
    correctLetters: number;
    errors: number;
    elapsedSeconds: number;
  } | null>(null);

  const [hud, setHud] = useState<SnakeLiveHud>({
    score: 0,
    phrasesCompleted: 0,
    totalActivePhrases: activePhrases.length,
    correctLetters: 0,
    errors: 0,
    maxErrors: SNAKE_MAX_ERRORS,
    currentPhraseText: '',
    currentPhraseCategory: 'Educação',
    collectedCount: 0,
    totalCollectibleInPhrase: 0,
    nextExpectedChar: '',
    lastCollectedIndex: -1,
    elapsedSeconds: 0,
    feedbackBanner: null,
  });

  // Mutable simulation ref for 60 FPS zero-allocation rAF loop
  const simRef = useRef({
    gridCols: 18,
    gridRows: 11,
    body: createInitialSnake(18, 11),
    prevBody: createInitialSnake(18, 11),
    dir: 'RIGHT' as SnakeDirection,
    dirQueue: [] as SnakeDirection[],
    moveAcc: 0,
    obstacles: [] as BoardObstacleItem[],
    letters: [] as BoardLetterItem[],
    collectibleChars: [] as string[],
    collectedCount: 0,
    score: 0,
    phrasesCompleted: 0,
    correctLetters: 0,
    errors: 0,
    elapsedSec: 0,
    usedPhraseIds: new Set<string>(),
    currentPhrase: null as SnakePhraseItem | null,
    mood: 'normal' as SnakeMood,
    moodTimer: 0,
    shakeTimer: 0,
    wrongLetterCooldowns: new Map<string, number>(),
    bannerTimer: 0,
    banner: null as SnakeLiveHud['feedbackBanner'],
    paused: false,
    hideBoardItems: false,
    matchSaved: false,
    particles: Array.from({ length: MAX_PARTICLES }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      color: '#22C55E',
      size: 4,
    })),
    particleCursor: 0,
    cues: Array.from({ length: MAX_CUES }, (): FloatingCue => ({
      active: false,
      x: 0,
      y: 0,
      vy: -36,
      text: '',
      color: '#16A34A',
      life: 0,
      maxLife: 0.9,
    })),
    cueCursor: 0,
    layoutMetrics: {
      originX: 16,
      originY: 16,
      cellSize: 40,
    },
  });

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const modalRef = useRef<ActiveModal>(modal);
  modalRef.current = modal;

  // Sync document.body.dataset.state for testability
  useEffect(() => {
    if (modal === 'paused' || modal === 'phrase_complete') {
      document.body.dataset.state = 'paused';
    } else if (modal === 'game_over' || modal === 'all_completed') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [modal]);

  const spawnBurst = useCallback(
    (worldX: number, worldY: number, colors: string[], count = 14) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const p = sim.particles[sim.particleCursor];
        sim.particleCursor = (sim.particleCursor + 1) % MAX_PARTICLES;
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 45 + Math.random() * 115;
        p.active = true;
        p.x = worldX;
        p.y = worldY;
        p.vx = Math.cos(a) * spd;
        p.vy = Math.sin(a) * spd;
        p.life = 0;
        p.maxLife = 0.42 + Math.random() * 0.3;
        p.color = colors[i % colors.length];
        p.size = 3.5 + Math.random() * 3.5;
      }
    },
    []
  );

  const spawnFloatingCue = useCallback(
    (worldX: number, worldY: number, text: string, color: string) => {
      const sim = simRef.current;
      const cue = sim.cues[sim.cueCursor];
      sim.cueCursor = (sim.cueCursor + 1) % MAX_CUES;
      cue.active = true;
      cue.x = worldX;
      cue.y = worldY;
      cue.vy = -44;
      cue.text = text;
      cue.color = color;
      cue.life = 0;
      cue.maxLife = 0.85;
    },
    []
  );

  const syncHudFromSim = useCallback((lastCollectedIndex = -1) => {
    const sim = simRef.current;
    const phrase = sim.currentPhrase;
    setHud((prev) => ({
      score: sim.score,
      phrasesCompleted: sim.phrasesCompleted,
      totalActivePhrases: activePhrases.length,
      correctLetters: sim.correctLetters,
      errors: sim.errors,
      maxErrors: SNAKE_MAX_ERRORS,
      currentPhraseText: phrase?.text ?? '',
      currentPhraseCategory: phrase?.category ?? 'Educação',
      collectedCount: sim.collectedCount,
      totalCollectibleInPhrase: sim.collectibleChars.length,
      nextExpectedChar: sim.collectibleChars[sim.collectedCount] ?? '',
      lastCollectedIndex:
        lastCollectedIndex >= 0 ? lastCollectedIndex : prev.lastCollectedIndex,
      elapsedSeconds: Math.floor(sim.elapsedSec),
      feedbackBanner: sim.banner,
    }));
  }, [activePhrases.length]);

  const persistMatchOnce = useCallback(
    (outcome: SnakeMatchRecord['outcome']) => {
      const sim = simRef.current;
      if (sim.matchSaved) return;
      sim.matchSaved = true;
      onRecordMatch({
        id: `snk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        playedAt: new Date().toISOString(),
        playerName: profile.name.trim() || 'Pequeno Leitor',
        avatarId: profile.avatarId,
        characterId: profile.characterId,
        score: sim.score,
        phrasesCompleted: sim.phrasesCompleted,
        correctLetters: sim.correctLetters,
        errors: sim.errors,
        durationSeconds: Math.max(1, Math.floor(sim.elapsedSec)),
        outcome,
      });
    },
    [onRecordMatch, profile]
  );

  const loadRoundForPhrase = useCallback(
    (phrase: SnakePhraseItem) => {
      const sim = simRef.current;
      const startSnake = createInitialSnake(sim.gridCols, sim.gridRows);
      const { collectibleChars } = parsePhraseTokens(phrase.text);
      const { obstacles, letters } = generateBoardLayout({
        phraseText: phrase.text,
        obstacleCount: settingsRef.current.obstacleCount,
        difficulty: settingsRef.current.difficulty,
        gridCols: sim.gridCols,
        gridRows: sim.gridRows,
        snakeStartCells: startSnake,
      });

      sim.currentPhrase = phrase;
      sim.usedPhraseIds.add(phrase.id);
      sim.collectibleChars = collectibleChars;
      sim.collectedCount = 0;
      sim.obstacles = obstacles;
      sim.letters = letters;
      sim.body = startSnake.map((p) => ({ ...p }));
      sim.prevBody = startSnake.map((p) => ({ ...p }));
      sim.dir = 'RIGHT';
      sim.dirQueue = [];
      sim.moveAcc = 0;
      sim.mood = 'normal';
      sim.moodTimer = 0;
      sim.shakeTimer = 0;
      sim.wrongLetterCooldowns.clear();
      sim.banner = null;
      sim.bannerTimer = 0;
      sim.hideBoardItems = false;
      sim.paused = false;

      setModal(null);
      setCompletedPhraseSnapshot(null);
      syncHudFromSim(-1);
    },
    [syncHudFromSim]
  );

  const startFreshSession = useCallback(() => {
    snakeEduAudio.stopNarration();
    const sim = simRef.current;
    const isNarrow =
      typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    sim.gridCols = isNarrow ? 12 : 18;
    sim.gridRows = isNarrow ? 13 : 11;
    sim.score = 0;
    sim.phrasesCompleted = 0;
    sim.correctLetters = 0;
    sim.errors = 0;
    sim.elapsedSec = 0;
    sim.usedPhraseIds = new Set<string>();
    sim.matchSaved = false;
    setFinalStats(null);

    const firstPhrase = pickNextUnusedPhrase(activePhrases, sim.usedPhraseIds);
    if (firstPhrase) {
      loadRoundForPhrase(firstPhrase);
    }
    if (!mutedRef.current && settingsRef.current.musicEnabled) {
      snakeEduAudio.startMusic(settingsRef.current);
    }
  }, [activePhrases, loadRoundForPhrase]);

  // Initialize session on mount
  useEffect(() => {
    startFreshSession();
    return () => {
      snakeEduAudio.stopMusic();
      snakeEduAudio.stopNarration();
    };
  }, [startFreshSession]);

  // Queue snake direction safely (blocks 180-degree self-reversal)
  const queueDirection = useCallback((nextDir: SnakeDirection) => {
    const sim = simRef.current;
    if (sim.paused || modalRef.current !== null) return;
    const lastPlanned =
      sim.dirQueue.length > 0
        ? sim.dirQueue[sim.dirQueue.length - 1]
        : sim.dir;
    if (nextDir === lastPlanned) return;
    if (isOppositeDirection(lastPlanned, nextDir)) return;
    if (sim.dirQueue.length < 2) {
      sim.dirQueue.push(nextDir);
    } else {
      sim.dirQueue[1] = nextDir;
    }
  }, []);

  // Keyboard controls (Arrows + WASD + Escape/P pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === ' '
      ) {
        e.preventDefault();
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (modalRef.current === null) {
          simRef.current.paused = true;
          setModal('paused');
        } else if (modalRef.current === 'paused') {
          simRef.current.paused = false;
          setModal(null);
        }
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        queueDirection('UP');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        queueDirection('DOWN');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        queueDirection('LEFT');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        queueDirection('RIGHT');
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [queueDirection]);

  // Narrate helper
  const narratePhrase = useCallback((text: string) => {
    if (mutedRef.current) return;
    snakeEduAudio.speakEducationalPhrase(
      text,
      settingsRef.current,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  }, []);

  // Advance to next phrase when user clicks CONTINUAR in celebration modal
  const handleContinueAfterPhrase = useCallback(() => {
    snakeEduAudio.stopNarration();
    setIsSpeaking(false);
    const sim = simRef.current;
    const nextPhrase = pickNextUnusedPhrase(activePhrases, sim.usedPhraseIds);

    if (nextPhrase) {
      if (!mutedRef.current) {
        snakeEduAudio.playEffect('click', settingsRef.current.sfxVolume);
      }
      loadRoundForPhrase(nextPhrase);
    } else {
      // Completed ALL active phrases!
      sim.paused = true;
      sim.hideBoardItems = true;
      persistMatchOnce('all_completed');
      setFinalStats({
        score: sim.score,
        phrasesCompleted: sim.phrasesCompleted,
        correctLetters: sim.correctLetters,
        errors: sim.errors,
        elapsedSeconds: Math.floor(sim.elapsedSec),
      });
      setModal('all_completed');
      if (!mutedRef.current) {
        snakeEduAudio.playEffect('phrase_complete', settingsRef.current.sfxVolume);
      }
    }
  }, [activePhrases, loadRoundForPhrase, persistMatchOnce]);

  const handleEndSessionEarly = useCallback(() => {
    snakeEduAudio.stopNarration();
    snakeEduAudio.stopMusic();
    persistMatchOnce('ended_by_player');
    onExitToMenu();
  }, [onExitToMenu, persistMatchOnce]);

  // Main 60 FPS requestAnimationFrame simulation & Canvas2D render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudSecTicker = 0;
    let meadowCache: HTMLCanvasElement | null = null;
    let cachedCssW = 0;
    let cachedCssH = 0;

    const resizeCanvas = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(280, Math.floor(rect.width));
      const cssH = Math.max(220, Math.floor(rect.height));
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const sim = simRef.current;
      // On desktop screens with D-pad enabled, keep right lane open so D-pad never overlaps letters
      const rightReserve =
        settingsRef.current.showDirectionalPad && cssW >= 1024 ? 196 : 0;
      const availW = cssW - rightReserve;
      const padX = 24;
      const padY = 20;
      const cellSize = Math.floor(
        Math.min((availW - padX) / sim.gridCols, (cssH - padY) / sim.gridRows)
      );
      const boardW = cellSize * sim.gridCols;
      const boardH = cellSize * sim.gridRows;
      sim.layoutMetrics = {
        cellSize: Math.max(18, cellSize),
        originX: Math.floor((availW - boardW) / 2),
        originY: Math.floor((cssH - boardH) / 2),
      };

      // Pre-render static meadow & wooden garden border once per resize
      meadowCache = document.createElement('canvas');
      meadowCache.width = cssW;
      meadowCache.height = cssH;
      cachedCssW = cssW;
      cachedCssH = cssH;
      const cacheCtx = meadowCache.getContext('2d');
      if (cacheCtx) {
        drawMeadowStaticLayer(
          cacheCtx,
          cssW,
          cssH,
          sim.layoutMetrics.originX,
          sim.layoutMetrics.originY,
          sim.gridCols,
          sim.gridRows,
          sim.layoutMetrics.cellSize
        );
      }
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(stage);

    const stepGridMove = () => {
      const sim = simRef.current;
      if (!sim.currentPhrase) return;

      // Consume next buffered valid turn
      if (sim.dirQueue.length > 0) {
        const queued = sim.dirQueue.shift()!;
        if (!isOppositeDirection(sim.dir, queued)) {
          sim.dir = queued;
        }
      }

      const head = sim.body[0];
      const vec = directionVector(sim.dir);
      const nextX = head.x + vec.x;
      const nextY = head.y + vec.y;

      const hitWall =
        nextX < 0 ||
        nextY < 0 ||
        nextX >= sim.gridCols ||
        nextY >= sim.gridRows;
      const hitObstacle = sim.obstacles.some(
        (o) => o.x === nextX && o.y === nextY
      );

      const { originX, originY, cellSize } = sim.layoutMetrics;
      const headWorldX = originX + (head.x + 0.5) * cellSize;
      const headWorldY = originY + (head.y + 0.5) * cellSize;

      if (hitObstacle || hitWall) {
        const resolution = resolveObstacleCollision({
          head,
          currentDir: sim.dir,
          body: sim.body,
          obstacles: sim.obstacles,
          gridCols: sim.gridCols,
          gridRows: sim.gridRows,
          currentScore: sim.score,
        });

        sim.prevBody = sim.body.map((p) => ({ ...p }));
        sim.body = resolution.reversedBody.map((p) => ({ ...p }));
        sim.dir = resolution.nextDir;
        sim.dirQueue = [];

        if (hitObstacle) {
          sim.score = resolution.nextScore;
          sim.mood = 'dizzy';
          sim.moodTimer = 0.65;
          sim.shakeTimer = 0.25;
          sim.banner = {
            text: `Ops! Obstáculo no caminho (${SCORE_OBSTACLE_PENALTY} pts)`,
            tone: 'obstacle',
          };
          sim.bannerTimer = 1.6;
          spawnBurst(headWorldX, headWorldY, ['#F59E0B', '#D97706', '#22C55E'], 12);
          spawnFloatingCue(headWorldX, headWorldY - 12, `${SCORE_OBSTACLE_PENALTY}`, '#D97706');
          if (!mutedRef.current) {
            snakeEduAudio.playEffect('obstacle', settingsRef.current.sfxVolume);
          }
          syncHudFromSim();
        }
        return;
      }

      // Advance snake smoothly by 1 grid cell (fixed size: never grows when collecting letters)
      sim.prevBody = sim.body.map((p) => ({ ...p }));
      const newHead = { x: nextX, y: nextY };

      // Check letter collision on newHead
      const hitLetter = sim.letters.find(
        (l) => !l.collected && l.x === nextX && l.y === nextY
      );

      if (hitLetter) {
        const expectedChar = sim.collectibleChars[sim.collectedCount] ?? '';
        const tileWorldX = originX + (hitLetter.x + 0.5) * cellSize;
        const tileWorldY = originY + (hitLetter.y + 0.5) * cellSize;

        const evalRes = evaluateLetterCollection({
          expectedChar,
          eatenChar: hitLetter.char,
          currentScore: sim.score,
          currentErrors: sim.errors,
          maxErrors: SNAKE_MAX_ERRORS,
        });

        if (evalRes.isCorrect) {
          hitLetter.collected = true;
          sim.score = evalRes.nextScore;
          sim.correctLetters += 1;
          const justCollectedIdx = sim.collectedCount;
          sim.collectedCount += 1;
          sim.mood = 'happy';
          sim.moodTimer = 0.45;
          sim.banner = {
            text: `Muito bem! Letra "${hitLetter.char}" coletada (+10 pts)`,
            tone: 'good',
          };
          sim.bannerTimer = 1.3;

          spawnBurst(
            tileWorldX,
            tileWorldY,
            [hitLetter.tileColor, '#FACC15', '#4ADE80', '#38BDF8'],
            16
          );
          spawnFloatingCue(tileWorldX, tileWorldY - 10, '+10', '#16A34A');
          if (!mutedRef.current) {
            snakeEduAudio.playEffect('correct', settingsRef.current.sfxVolume);
          }

          // Update snake body before checking phrase completion (constant length, no growth)
          sim.body.unshift(newHead);
          sim.body.pop();

          // Check if entire phrase is now complete!
          if (sim.collectedCount >= sim.collectibleChars.length) {
            sim.score = applyPhraseCompletionBonus(sim.score);
            sim.phrasesCompleted += 1;
            sim.paused = true;
            sim.hideBoardItems = true;
            const phraseObj = sim.currentPhrase;
            const remaining = pickNextUnusedPhrase(
              activePhrases,
              sim.usedPhraseIds
            );

            syncHudFromSim(justCollectedIdx);
            setCompletedPhraseSnapshot({
              text: phraseObj.text,
              category: phraseObj.category,
              totalScore: sim.score,
              hasNextPhrase: remaining !== null,
            });
            setModal('phrase_complete');

            if (!mutedRef.current) {
              snakeEduAudio.playEffect(
                'phrase_complete',
                settingsRef.current.sfxVolume
              );
              // Short gentle delay so fanfare rings before clear child narration begins
              window.setTimeout(() => {
                if (modalRef.current === 'phrase_complete') {
                  narratePhrase(phraseObj.text);
                }
              }, 380);
            }
            return;
          }

          syncHudFromSim(justCollectedIdx);
          return;
        } else {
          // Wrong letter eaten! Enforce short per-tile cooldown so passing through counts once
          const cd = sim.wrongLetterCooldowns.get(hitLetter.id) ?? 0;
          if (cd <= 0) {
            sim.wrongLetterCooldowns.set(hitLetter.id, 0.75);
            sim.score = evalRes.nextScore;
            sim.errors = evalRes.nextErrors;
            sim.mood = 'wrong';
            sim.moodTimer = 0.55;
            sim.shakeTimer = 0.22;
            sim.banner = {
              text: `Ops! Agora procure a letra "${expectedChar}" (-5 pts)`,
              tone: 'error',
            };
            sim.bannerTimer = 1.8;

            spawnBurst(tileWorldX, tileWorldY, ['#EF4444', '#FB7185', '#FCA5A5'], 12);
            spawnFloatingCue(tileWorldX, tileWorldY - 10, '-5', '#DC2626');
            if (!mutedRef.current) {
              snakeEduAudio.playEffect('wrong', settingsRef.current.sfxVolume);
            }

            if (evalRes.isGameOver) {
              sim.paused = true;
              persistMatchOnce('game_over');
              setFinalStats({
                score: sim.score,
                phrasesCompleted: sim.phrasesCompleted,
                correctLetters: sim.correctLetters,
                errors: sim.errors,
                elapsedSeconds: Math.floor(sim.elapsedSec),
              });
              setModal('game_over');
              if (!mutedRef.current) {
                snakeEduAudio.playEffect(
                  'game_over',
                  settingsRef.current.sfxVolume
                );
              }
            }
            syncHudFromSim();
          }
        }
      }

      sim.body.unshift(newHead);
      sim.body.pop();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      const timeSec = now / 1000;
      const sim = simRef.current;

      if (!sim.paused) {
        sim.elapsedSec += dt;
        hudSecTicker += dt;
        if (hudSecTicker >= 1) {
          hudSecTicker = 0;
          setHud((prev) => ({
            ...prev,
            elapsedSeconds: Math.floor(sim.elapsedSec),
          }));
        }

        // Decrement timers
        if (sim.moodTimer > 0) {
          sim.moodTimer = Math.max(0, sim.moodTimer - dt);
          if (sim.moodTimer === 0) sim.mood = 'normal';
        }
        if (sim.shakeTimer > 0) {
          sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
        }
        if (sim.bannerTimer > 0) {
          sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
          if (sim.bannerTimer === 0 && sim.banner !== null) {
            sim.banner = null;
            setHud((prev) => ({ ...prev, feedbackBanner: null }));
          }
        }
        sim.wrongLetterCooldowns.forEach((val, key) => {
          const next = val - dt;
          if (next <= 0) sim.wrongLetterCooldowns.delete(key);
          else sim.wrongLetterCooldowns.set(key, next);
        });

        const progressRatio =
          sim.collectibleChars.length > 0
            ? sim.collectedCount / sim.collectibleChars.length
            : 0;
        const speed = computeSnakeSpeedCellsPerSec(
          settingsRef.current,
          progressRatio
        );

        sim.moveAcc += speed * dt;
        while (sim.moveAcc >= 1 && !sim.paused) {
          sim.moveAcc -= 1;
          stepGridMove();
        }
      }

      // Update pooled particles & cues
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = sim.particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      for (let i = 0; i < MAX_CUES; i++) {
        const c = sim.cues[i];
        if (!c.active) continue;
        c.life += dt;
        if (c.life >= c.maxLife) {
          c.active = false;
          continue;
        }
        c.y += c.vy * dt;
      }

      // Render frame (fast blit from cached static meadow)
      const { originX, originY, cellSize } = sim.layoutMetrics;

      ctx.save();
      if (sim.shakeTimer > 0) {
        const mag = (sim.shakeTimer / 0.25) * 4.5;
        ctx.translate(
          (Math.random() - 0.5) * mag * 2,
          (Math.random() - 0.5) * mag * 2
        );
      }

      if (meadowCache && cachedCssW > 0 && cachedCssH > 0) {
        ctx.drawImage(meadowCache, 0, 0, cachedCssW, cachedCssH);
      }
      drawMeadowButterflies(
        ctx,
        originX,
        originY,
        sim.gridCols,
        sim.gridRows,
        cellSize,
        timeSec
      );

      if (!sim.hideBoardItems) {
        // Draw obstacles
        for (let i = 0; i < sim.obstacles.length; i++) {
          drawObstacleSprite(
            ctx,
            sim.obstacles[i],
            originX,
            originY,
            cellSize,
            timeSec
          );
        }

        // Draw uncollected scattered letters
        for (let i = 0; i < sim.letters.length; i++) {
          const ltr = sim.letters[i];
          if (ltr.collected) continue;
          const wrongPulse = sim.wrongLetterCooldowns.get(ltr.id) ?? 0;
          drawLetterTile(
            ctx,
            ltr,
            originX,
            originY,
            cellSize,
            timeSec,
            wrongPulse
          );
        }

        // Interpolate smooth continuous snake positions
        const t = Math.max(0, Math.min(1, sim.moveAcc));
        const worldPts: { x: number; y: number }[] = [];
        for (let i = 0; i < sim.body.length; i++) {
          const cur = sim.body[i];
          const prev = sim.prevBody[i] ?? cur;
          const ix = prev.x + (cur.x - prev.x) * t;
          const iy = prev.y + (cur.y - prev.y) * t;
          worldPts.push({
            x: originX + (ix + 0.5) * cellSize,
            y: originY + (iy + 0.5) * cellSize,
          });
        }

        drawEducationalSnake(
          ctx,
          worldPts,
          sim.dir,
          palette,
          profile.characterId,
          cellSize,
          timeSec,
          sim.mood
        );
      }

      // Draw particles
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = sim.particles[i];
        if (!p.active) continue;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw floating score popups (+10 / -5 / -10)
      for (let i = 0; i < MAX_CUES; i++) {
        const c = sim.cues[i];
        if (!c.active) continue;
        const alpha = Math.max(0, 1 - c.life / c.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '900 18px ui-rounded, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      }

      ctx.restore();

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [
    activePhrases,
    narratePhrase,
    palette,
    persistMatchOnce,
    profile.characterId,
    spawnBurst,
    spawnFloatingCue,
    syncHudFromSim,
  ]);

  // Group phrase tokens into words so spaces are preserved clearly and words never wrap mid-word
  const phraseWords = useMemo(() => {
    const { tokens } = parsePhraseTokens(hud.currentPhraseText);
    const words: typeof tokens[] = [];
    let currentWord: typeof tokens = [];
    for (const tok of tokens) {
      if (tok.isSpace) {
        if (currentWord.length > 0) {
          words.push(currentWord);
          currentWord = [];
        }
      } else {
        currentWord.push(tok);
      }
    }
    if (currentWord.length > 0) words.push(currentWord);
    return words;
  }, [hud.currentPhraseText]);

  const toggleMute = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    setMuted((prev) => {
      const next = !prev;
      if (next) {
        snakeEduAudio.stopMusic();
        snakeEduAudio.stopNarration();
      } else if (settings.musicEnabled) {
        snakeEduAudio.startMusic(settings);
      }
      return next;
    });
  };

  const handleDpadPress =
    (dir: SnakeDirection) => (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.blur();
      queueDirection(dir);
    };

  const errorBadgeColor =
    hud.errors >= 8
      ? 'bg-red-100 text-red-700 border-red-300'
      : hud.errors >= 4
        ? 'bg-amber-100 text-amber-800 border-amber-300'
        : 'bg-emerald-50 text-emerald-800 border-emerald-200';

  return (
    <div className="h-full w-full flex flex-col bg-[#ECFDF5] overflow-hidden select-none">
      {/* ====================================================================
          TOP COMPACT HUD + WHITE EDUCATIONAL PHRASE DISPLAY
          ==================================================================== */}
      <div className="shrink-0 bg-white border-b-2 border-emerald-200 px-3 sm:px-5 py-2 shadow-sm z-20">
        {/* Row 1: Compact Metrics + Actions */}
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <SnakeAvatarBadge avatarId={profile.avatarId} size="sm" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black text-slate-900 truncate max-w-[120px] sm:max-w-[180px]">
                {profile.name || 'Pequeno Leitor'}
              </div>
              <div className="text-[11px] font-bold text-emerald-700">
                {hud.currentPhraseCategory}
              </div>
            </div>
          </div>

          {/* Core Counters */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm font-extrabold tabular-nums">
            <div
              className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900"
              data-testid="snake-score"
            >
              Pontos: <span className="font-black text-amber-700">{hud.score}</span>
            </div>
            <div className="px-2.5 py-1 rounded-xl bg-sky-50 border border-sky-200 text-sky-900">
              Frases:{' '}
              <span className="font-black text-sky-700">
                {hud.phrasesCompleted}/{hud.totalActivePhrases}
              </span>
            </div>
            <div className="hidden md:block px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
              Certas:{' '}
              <span className="font-black text-emerald-700">
                {hud.correctLetters}
              </span>
            </div>
            <div
              className={`px-2.5 py-1 rounded-xl border font-black ${errorBadgeColor}`}
              data-testid="snake-errors"
            >
              ERROS: {hud.errors}/{hud.maxErrors}
            </div>
            <div className="hidden sm:block px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-700">
              {hud.collectedCount}/{hud.totalCollectibleInPhrase} letras
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={toggleMute}
              title={muted ? 'Ativar som' : 'Silenciar som'}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                simRef.current.paused = true;
                setModal('paused');
              }}
              title="Pausar (Esc)"
              className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                handleEndSessionEarly();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-extrabold transition-colors cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Encerrar</span>
            </button>
          </div>
        </div>

        {/* Row 2: Crisp White Educational Phrase Panel (Black -> Vivid Color per letter, spaces preserved) */}
        <div
          className="max-w-5xl mx-auto bg-white border-2 border-slate-200 rounded-2xl px-3 py-2 shadow-inner"
          data-testid="snake-phrase-board"
        >
          <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-5 gap-y-1.5">
            {phraseWords.map((wordTokens, wIdx) => (
              <div
                key={`w-${wIdx}`}
                className="inline-flex items-center gap-1"
                data-phrase-word="true"
              >
                {wordTokens.map((tok) => {
                  const isCollected = tok.collectibleIndex < hud.collectedCount;
                  const isNext = tok.collectibleIndex === hud.collectedCount;
                  const isJustPopped =
                    tok.collectibleIndex === hud.lastCollectedIndex && isCollected;

                  return (
                    <span
                      key={`t-${tok.collectibleIndex}`}
                      data-collected={isCollected ? 'true' : 'false'}
                      style={
                        isCollected
                          ? {
                              color: tok.vividColor,
                              borderColor: tok.vividColor,
                              backgroundColor: `${tok.vividColor}18`,
                              boxShadow: `0 0 10px ${tok.vividColor}40`,
                            }
                          : undefined
                      }
                      className={`w-6 h-7 sm:w-8 sm:h-8 rounded-lg border-2 font-black text-sm sm:text-base flex items-center justify-center transition-all duration-300 ${
                        isCollected
                          ? isJustPopped
                            ? 'scale-110'
                            : 'scale-100'
                          : isNext
                            ? 'bg-white text-black border-slate-400 border-b-4 border-b-emerald-500'
                            : 'bg-white text-black border-slate-300'
                      }`}
                    >
                      {tok.char}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ====================================================================
          LIVE PLAYFIELD CANVAS + RIGHT-SIDE TRANSPARENT DIRECTIONAL PAD
          ==================================================================== */}
      <div
        ref={stageRef}
        className="flex-1 min-h-0 relative overflow-hidden bg-[#A7F3D0]"
      >
        <canvas
          ref={canvasRef}
          className="block w-full h-full touch-none"
          data-testid="snake-canvas"
        />

        {/* Subtle Floating Feedback Banner (Correct / Wrong / Obstacle) */}
        {hud.feedbackBanner && modal === null && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-2xl border-2 shadow-md font-extrabold text-xs sm:text-sm whitespace-nowrap bg-white"
            style={{
              borderColor:
                hud.feedbackBanner.tone === 'good'
                  ? '#22C55E'
                  : hud.feedbackBanner.tone === 'obstacle'
                    ? '#F59E0B'
                    : '#EF4444',
              color:
                hud.feedbackBanner.tone === 'good'
                  ? '#15803D'
                  : hud.feedbackBanner.tone === 'obstacle'
                    ? '#B45309'
                    : '#B91C1C',
            }}
          >
            {hud.feedbackBanner.text}
          </div>
        )}

        {/* Permanent Semi-Transparent Right-Side 4-Arrow Directional Pad (Mouse + Touch) */}
        {settings.showDirectionalPad && modal === null && (
          <div
            data-testid="snake-dpad"
            className="absolute right-2.5 sm:right-5 top-1/2 -translate-y-1/2 z-20 grid grid-cols-3 grid-rows-3 gap-1.5 sm:gap-2 p-2 rounded-3xl bg-white/45 border-2 border-emerald-800/20 shadow-lg"
            aria-label="Controles direcionais da cobrinha"
          >
            <div />
            <button
              type="button"
              tabIndex={-1}
              aria-label="Mover para cima"
              data-dpad="UP"
              onPointerDown={handleDpadPress('UP')}
              onClick={() => queueDirection('UP')}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/80 hover:bg-white active:bg-emerald-500 active:text-white text-emerald-950 border-2 border-emerald-700/30 shadow flex items-center justify-center transition-colors cursor-pointer touch-none"
            >
              <ArrowUp className="w-6 h-6 stroke-[2.75]" />
            </button>
            <div />

            <button
              type="button"
              tabIndex={-1}
              aria-label="Mover para esquerda"
              data-dpad="LEFT"
              onPointerDown={handleDpadPress('LEFT')}
              onClick={() => queueDirection('LEFT')}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/80 hover:bg-white active:bg-emerald-500 active:text-white text-emerald-950 border-2 border-emerald-700/30 shadow flex items-center justify-center transition-colors cursor-pointer touch-none"
            >
              <ArrowLeft className="w-6 h-6 stroke-[2.75]" />
            </button>
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-emerald-600/15 border border-emerald-700/15 flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-600/45" />
            </div>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Mover para direita"
              data-dpad="RIGHT"
              onPointerDown={handleDpadPress('RIGHT')}
              onClick={() => queueDirection('RIGHT')}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/80 hover:bg-white active:bg-emerald-500 active:text-white text-emerald-950 border-2 border-emerald-700/30 shadow flex items-center justify-center transition-colors cursor-pointer touch-none"
            >
              <ArrowRight className="w-6 h-6 stroke-[2.75]" />
            </button>

            <div />
            <button
              type="button"
              tabIndex={-1}
              aria-label="Mover para baixo"
              data-dpad="DOWN"
              onPointerDown={handleDpadPress('DOWN')}
              onClick={() => queueDirection('DOWN')}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/80 hover:bg-white active:bg-emerald-500 active:text-white text-emerald-950 border-2 border-emerald-700/30 shadow flex items-center justify-center transition-colors cursor-pointer touch-none"
            >
              <ArrowDown className="w-6 h-6 stroke-[2.75]" />
            </button>
            <div />
          </div>
        )}

        {/* ====================================================================
            MODAL 1: PHRASE COMPLETION CELEBRATION + CHILD VOICE NARRATION
            ==================================================================== */}
        {modal === 'phrase_complete' && completedPhraseSnapshot && (
          <div
            data-testid="snake-phrase-modal"
            className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-emerald-950/65"
          >
            <div className="relative w-full max-w-2xl bg-white rounded-3xl border-4 border-amber-400 shadow-2xl p-6 sm:p-8 text-center overflow-hidden">
              {/* Cheerful decorative stars & balloons */}
              <div className="pointer-events-none absolute -top-2 left-6 text-amber-400 animate-bounce">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="pointer-events-none absolute -top-2 right-6 text-pink-500 animate-bounce">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="pointer-events-none flex justify-center gap-3 mb-2">
                {['#EF4444', '#FACC15', '#22C55E', '#38BDF8', '#EC4899'].map(
                  (col, i) => (
                    <span
                      key={i}
                      className="w-5 h-6 rounded-full inline-block shadow-sm animate-bounce"
                      style={{
                        backgroundColor: col,
                        animationDelay: `${i * 110}ms`,
                      }}
                    />
                  )
                )}
              </div>

              <p className="text-xs sm:text-sm font-black uppercase tracking-widest text-emerald-600">
                Frase Completa · {completedPhraseSnapshot.category}
              </p>

              {/* Big Colorful Animated Completed Phrase */}
              <div className="my-5 px-3 py-4 rounded-2xl bg-amber-50 border-2 border-amber-200">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-2xl sm:text-4xl font-black tracking-tight leading-snug">
                  {completedPhraseSnapshot.text.split(' ').map((word, wIdx) => (
                    <span
                      key={wIdx}
                      style={{
                        color: [
                          '#EF4444',
                          '#F97316',
                          '#16A34A',
                          '#0284C7',
                          '#7C3AED',
                          '#EC4899',
                        ][wIdx % 6],
                      }}
                    >
                      {word}
                      {wIdx ===
                      completedPhraseSnapshot.text.split(' ').length - 1
                        ? '!'
                        : ''}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bonus Score Row */}
              <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
                <div className="px-4 py-2 rounded-2xl bg-emerald-100 text-emerald-900 font-black text-sm sm:text-base">
                  +{SCORE_PHRASE_BONUS} pontos bônus!
                </div>
                <div className="px-4 py-2 rounded-2xl bg-sky-100 text-sky-900 font-black text-sm sm:text-base">
                  Total: {completedPhraseSnapshot.totalScore} pts
                </div>
              </div>

              {/* Action Buttons: Ouvir Novamente + CONTINUAR */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => narratePhrase(completedPhraseSnapshot.text)}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-extrabold text-sm sm:text-base border-2 transition-all cursor-pointer ${
                    isSpeaking
                      ? 'bg-sky-500 text-white border-sky-600 shadow-md scale-105'
                      : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-300'
                  }`}
                >
                  <Volume2 className="w-5 h-5" />
                  <span>
                    {isSpeaking ? 'Ouvindo frase...' : 'Ouvir Novamente'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="snake-continue-btn"
                  onClick={handleContinueAfterPhrase}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base sm:text-lg shadow-lg transition-transform active:scale-95 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>CONTINUAR</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            MODAL 2: PAUSED
            ==================================================================== */}
        {modal === 'paused' && (
          <div
            data-testid="snake-pause-modal"
            className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/60"
          >
            <div className="w-full max-w-sm bg-white rounded-3xl border-4 border-emerald-400 shadow-2xl p-6 text-center">
              <h3 className="text-2xl font-black text-emerald-900 mb-1">
                Jogo Pausado
              </h3>
              <p className="text-sm font-semibold text-slate-600 mb-5">
                Descanse um pouquinho e volte para continuar sua frase!
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    simRef.current.paused = false;
                    setModal(null);
                  }}
                  className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base shadow cursor-pointer"
                >
                  Continuar Jogando
                </button>
                <button
                  type="button"
                  onClick={startFreshSession}
                  className="w-full py-2.5 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-sm cursor-pointer"
                >
                  Reiniciar Partida
                </button>
                <button
                  type="button"
                  onClick={handleEndSessionEarly}
                  className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm cursor-pointer"
                >
                  Encerrar e Voltar ao Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            MODAL 3: ALL PHRASES COMPLETED VICTORY SCREEN
            ==================================================================== */}
        {modal === 'all_completed' && finalStats && (
          <div
            data-testid="snake-victory-modal"
            className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-emerald-950/75"
          >
            <div className="w-full max-w-lg bg-white rounded-3xl border-4 border-amber-400 shadow-2xl p-6 sm:p-8 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-amber-100 text-amber-600 mb-3">
                <Trophy className="w-9 h-9" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-emerald-900 leading-tight mb-2">
                PARABÉNS! VOCÊ COMPLETOU TODAS AS FRASES EDUCATIVAS!
              </h2>
              <div className="flex items-center justify-center gap-2.5 my-3">
                <SnakeAvatarBadge avatarId={profile.avatarId} size="md" />
                <span className="text-lg font-black text-slate-900">
                  {profile.name}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 my-5 text-left">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                  <div className="text-xs font-bold text-amber-700">Pontuação Final</div>
                  <div className="text-xl font-black text-amber-900">{finalStats.score} pts</div>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs font-bold text-emerald-700">Frases Completadas</div>
                  <div className="text-xl font-black text-emerald-900">{finalStats.phrasesCompleted}</div>
                </div>
                <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                  <div className="text-xs font-bold text-sky-700">Tempo Total</div>
                  <div className="text-xl font-black text-sky-900">
                    {formatDurationClock(finalStats.elapsedSeconds)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                  <div className="text-xs font-bold text-rose-700">Erros</div>
                  <div className="text-xl font-black text-rose-900">
                    {finalStats.errors}/{SNAKE_MAX_ERRORS}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={startFreshSession}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Jogar Novamente</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenRanking}
                  className="px-5 py-3 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-extrabold cursor-pointer"
                >
                  Ver Ranking
                </button>
                <button
                  type="button"
                  onClick={onExitToMenu}
                  className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            MODAL 4: GAME OVER (>10 ERRORS)
            ==================================================================== */}
        {modal === 'game_over' && finalStats && (
          <div
            data-testid="snake-gameover-modal"
            className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-rose-950/75"
          >
            <div className="w-full max-w-md bg-white rounded-3xl border-4 border-rose-400 shadow-2xl p-6 sm:p-7 text-center">
              <h2 className="text-3xl font-black text-rose-600 mb-1">
                GAME OVER
              </h2>
              <p className="text-sm font-bold text-slate-600 mb-4">
                Você ultrapassou o limite de {SNAKE_MAX_ERRORS} erros. Vamos tentar de novo com calma!
              </p>

              <div className="grid grid-cols-2 gap-2.5 mb-5 text-left">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                  <div className="text-xs font-bold text-amber-700">Pontuação</div>
                  <div className="text-lg font-black text-amber-900">{finalStats.score} pts</div>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs font-bold text-emerald-700">Frases Completas</div>
                  <div className="text-lg font-black text-emerald-900">{finalStats.phrasesCompleted}</div>
                </div>
                <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                  <div className="text-xs font-bold text-sky-700">Letras Certas</div>
                  <div className="text-lg font-black text-sky-900">{finalStats.correctLetters}</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200">
                  <div className="text-xs font-bold text-slate-600">Tempo</div>
                  <div className="text-lg font-black text-slate-900">
                    {formatDurationClock(finalStats.elapsedSeconds)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={startFreshSession}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Tentar Novamente</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenRanking}
                  className="px-4 py-3 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-extrabold cursor-pointer"
                >
                  Ranking
                </button>
                <button
                  type="button"
                  onClick={onExitToMenu}
                  className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

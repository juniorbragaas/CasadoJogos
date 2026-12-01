import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Crosshair,
  Heart,
  HelpCircle,
  Home,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  createMarineRescueState,
  CrosshairEffect,
  fireMarineShot,
  formatMarinePlayTime,
  MARINE_BOSS_MAX_ZOOM,
  MARINE_CHARACTERS,
  MARINE_GOAL_SCORE,
  MARINE_MAX_LEVEL,
  MARINE_WEAPONS,
  MarineBossPhase,
  MarineBossSpecies,
  MarineCharacterId,
  MarineDefeatReason,
  MarineGameStatus,
  MarineRankingEntry,
  MarineRescueState,
  MarineWeaponId,
  resizeMarineArena,
  spawnMarineBubble,
  stepMarineRescueState,
} from '../utils/marineRescueEngine';
import {
  clearMarineRanking,
  fetchMarineRanking,
  saveMarineRankingScore,
} from '../utils/marineRescueApi';
import { playMarineSfx } from '../utils/marineRescueAudio';
import {
  MarineCharacterAvatar,
  MarineWeaponIcon,
} from './marine/MarineCharacterAvatar';
import { MarineRankingBoard } from './marine/MarineRankingBoard';
import { renderMarineRescueCanvas } from './marine/marineCanvasRenderer';

const MARINE_BG_URL = '/src/assets/images/marine_rescue_bg_1795808770533.jpg';
const MARINE_EMBLEM_URL =
  '/src/assets/images/marine_rescue_emblem_1795808770884.jpg';

const STORAGE_PREFS_KEY = 'brinque_resgate_marinho_prefs_v1';

interface SavedPrefs {
  playerName: string;
  characterId: MarineCharacterId;
  weaponId: MarineWeaponId;
  soundEnabled: boolean;
  volume: number;
  highContrastCrosshair: boolean;
}

function loadPrefs(): SavedPrefs {
  const defaults: SavedPrefs = {
    playerName: '',
    characterId: 'mergulhador',
    weaponId: 'water',
    soundEnabled: true,
    volume: 0.75,
    highContrastCrosshair: false,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    const validChar = MARINE_CHARACTERS.some((c) => c.id === parsed.characterId)
      ? (parsed.characterId as MarineCharacterId)
      : defaults.characterId;
    const validWeapon = MARINE_WEAPONS.some((w) => w.id === parsed.weaponId)
      ? (parsed.weaponId as MarineWeaponId)
      : defaults.weaponId;
    return {
      playerName:
        typeof parsed.playerName === 'string'
          ? parsed.playerName.slice(0, 28)
          : defaults.playerName,
      characterId: validChar,
      weaponId: validWeapon,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : defaults.soundEnabled,
      volume:
        typeof parsed.volume === 'number'
          ? Math.max(0.1, Math.min(1, parsed.volume))
          : defaults.volume,
      highContrastCrosshair: Boolean(parsed.highContrastCrosshair),
    };
  } catch {
    return defaults;
  }
}

interface HudSnapshot {
  status: MarineGameStatus;
  defeatReason: MarineDefeatReason;
  score: number;
  level: number;
  maxLevelReached: number;
  lives: number;
  elapsedSec: number;
  animalsRescued: number;
  animalsLost: number;
  bubblesPopped: number;
  crosshairEffect: CrosshairEffect;
  effectShotsRemaining: number;
  bossActive: boolean;
  bossNumber: number;
  bossName: string;
  bossSpecies: MarineBossSpecies | null;
  bossPhase: MarineBossPhase | null;
  bossTotalBalls: number;
  bossBallsEliminated: number;
  bossActiveBalls: number;
  bossHp: number;
  bossMaxHp: number;
  bossHitsTaken: number;
  bossesDefeated: number;
}

const INITIAL_HUD: HudSnapshot = {
  status: 'playing',
  defeatReason: null,
  score: 0,
  level: 1,
  maxLevelReached: 1,
  lives: 1,
  elapsedSec: 0,
  animalsRescued: 0,
  animalsLost: 0,
  bubblesPopped: 0,
  crosshairEffect: 'normal',
  effectShotsRemaining: 0,
  bossActive: false,
  bossNumber: 0,
  bossName: '',
  bossSpecies: null,
  bossPhase: null,
  bossTotalBalls: 0,
  bossBallsEliminated: 0,
  bossActiveBalls: 0,
  bossHp: 0,
  bossMaxHp: 0,
  bossHitsTaken: 0,
  bossesDefeated: 0,
};

function readHudSnapshot(state: MarineRescueState): HudSnapshot {
  return {
    status: state.status,
    defeatReason: state.defeatReason,
    score: state.score,
    level: state.level,
    maxLevelReached: state.maxLevelReached,
    lives: state.lives,
    elapsedSec: Math.floor(state.elapsedSec),
    animalsRescued: state.animalsRescued,
    animalsLost: state.animalsLost,
    bubblesPopped: state.bubblesPopped,
    crosshairEffect: state.crosshairEffect,
    effectShotsRemaining: state.effectShotsRemaining,
    bossActive: state.boss !== null,
    bossNumber: state.boss?.bossNumber ?? 0,
    bossName: state.boss?.name ?? '',
    bossSpecies: state.boss?.species ?? null,
    bossPhase: state.boss?.phase ?? null,
    bossTotalBalls: state.boss?.totalBalls ?? 0,
    bossBallsEliminated: state.boss?.ballsEliminated ?? 0,
    bossActiveBalls: state.boss?.redBalls.length ?? 0,
    bossHp: state.boss?.hp ?? 0,
    bossMaxHp: state.boss?.maxHp ?? 0,
    bossHitsTaken: state.boss?.hitsTaken ?? 0,
    bossesDefeated: state.bossesDefeated,
  };
}

function hudChanged(a: HudSnapshot, b: HudSnapshot): boolean {
  return (
    a.status !== b.status ||
    a.defeatReason !== b.defeatReason ||
    a.score !== b.score ||
    a.level !== b.level ||
    a.maxLevelReached !== b.maxLevelReached ||
    a.lives !== b.lives ||
    a.elapsedSec !== b.elapsedSec ||
    a.animalsRescued !== b.animalsRescued ||
    a.animalsLost !== b.animalsLost ||
    a.bubblesPopped !== b.bubblesPopped ||
    a.crosshairEffect !== b.crosshairEffect ||
    a.effectShotsRemaining !== b.effectShotsRemaining ||
    a.bossActive !== b.bossActive ||
    a.bossNumber !== b.bossNumber ||
    a.bossName !== b.bossName ||
    a.bossSpecies !== b.bossSpecies ||
    a.bossPhase !== b.bossPhase ||
    a.bossTotalBalls !== b.bossTotalBalls ||
    a.bossBallsEliminated !== b.bossBallsEliminated ||
    a.bossActiveBalls !== b.bossActiveBalls ||
    a.bossHp !== b.bossHp ||
    a.bossMaxHp !== b.bossMaxHp ||
    a.bossHitsTaken !== b.bossHitsTaken ||
    a.bossesDefeated !== b.bossesDefeated
  );
}

export function MarineRescueView() {
  const initialPrefs = useRef<SavedPrefs>(loadPrefs()).current;

  const [screen, setScreen] = useState<'title' | 'playing'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  const [playerName, setPlayerName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' && !initialPrefs.playerName.trim()) {
        return 'Explorador';
      }
    }
    return initialPrefs.playerName;
  });
  const [nameError, setNameError] = useState<string | null>(null);
  const [characterId, setCharacterId] = useState<MarineCharacterId>(
    initialPrefs.characterId
  );
  const [weaponId, setWeaponId] = useState<MarineWeaponId>(
    initialPrefs.weaponId
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    initialPrefs.soundEnabled
  );
  const [volume, setVolume] = useState<number>(initialPrefs.volume);
  const [highContrastCrosshair, setHighContrastCrosshair] = useState<boolean>(
    initialPrefs.highContrastCrosshair
  );

  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rankingOpen, setRankingOpen] = useState(false);
  const [confirmClearRanking, setConfirmClearRanking] = useState(false);
  const [ranking, setRanking] = useState<MarineRankingEntry[]>([]);
  const [lastSavedEntryId, setLastSavedEntryId] = useState<number | null>(null);
  const [lastSavedRank, setLastSavedRank] = useState<number | null>(null);

  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [bgBroken, setBgBroken] = useState(false);
  const [emblemBroken, setEmblemBroken] = useState(false);

  const playerNameInputRef = useRef<HTMLInputElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const stateRef = useRef<MarineRescueState | null>(null);
  const hudRef = useRef<HudSnapshot>(INITIAL_HUD);
  const matchSavedRef = useRef(false);
  const pausedRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  const volumeRef = useRef(volume);
  const highContrastRef = useRef(highContrastCrosshair);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    volumeRef.current = volume;
    highContrastRef.current = highContrastCrosshair;
    try {
      window.localStorage.setItem(
        STORAGE_PREFS_KEY,
        JSON.stringify({
          playerName,
          characterId,
          weaponId,
          soundEnabled,
          volume,
          highContrastCrosshair,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    playerName,
    characterId,
    weaponId,
    soundEnabled,
    volume,
    highContrastCrosshair,
  ]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Load persisted ranking from SQLite API on mount
  useEffect(() => {
    let active = true;
    void fetchMarineRanking(20).then((rows) => {
      if (active) setRanking(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  // Automatically persist completed match score + play time to ranking once per match
  useEffect(() => {
    if (screen !== 'playing') return;
    if (hud.status !== 'won' && hud.status !== 'lost') return;
    if (matchSavedRef.current) return;

    matchSavedRef.current = true;
    const cleanName = playerName.trim() || 'Explorador';
    const currentState = stateRef.current;
    const durationSec = Math.max(
      0,
      Math.floor(currentState?.elapsedSec ?? hud.elapsedSec)
    );

    void saveMarineRankingScore({
      playerName: cleanName,
      characterId,
      weaponId,
      score: hud.score,
      durationSec,
      levelReached: hud.maxLevelReached,
      animalsRescued: hud.animalsRescued,
      bubblesPopped: hud.bubblesPopped,
      outcome: hud.status,
    }).then((res) => {
      setRanking(res.ranking);
      setLastSavedEntryId(res.entry.id);
      setLastSavedRank(res.rank);
    });
  }, [
    screen,
    hud.status,
    hud.score,
    hud.elapsedSec,
    hud.maxLevelReached,
    hud.animalsRescued,
    hud.bubblesPopped,
    playerName,
    characterId,
    weaponId,
  ]);

  // Preload underwater backdrop image for canvas rendering
  useEffect(() => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = MARINE_BG_URL;
    bgImgRef.current = img;
  }, []);

  // Sync game state to document.body.dataset for deterministic inspection
  useEffect(() => {
    const bodyState =
      screen === 'title'
        ? 'title'
        : paused
          ? 'paused'
          : hud.status === 'playing'
            ? 'playing'
            : 'gameover';
    document.body.dataset.state = bodyState;
    if (screen === 'playing' && hud.bossActive && hud.bossSpecies) {
      document.body.dataset.boss = hud.bossSpecies;
    } else {
      delete document.body.dataset.boss;
    }
    return () => {
      delete document.body.dataset.state;
      delete document.body.dataset.boss;
    };
  }, [screen, paused, hud.status, hud.bossActive, hud.bossSpecies]);

  const initFreshGame = useCallback(
    (charId: MarineCharacterId, weapId: MarineWeaponId) => {
      const container = canvasContainerRef.current;
      const w = container?.clientWidth || window.innerWidth || 960;
      const h = container?.clientHeight || Math.max(420, window.innerHeight - 160);
      let initialScore = 0;
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const startScoreParam = Number(params.get('start_score'));
        if (
          params.get('autostart') === '1' &&
          Number.isFinite(startScoreParam) &&
          startScoreParam > 0
        ) {
          initialScore = Math.min(MARINE_GOAL_SCORE - 50, Math.floor(startScoreParam));
        }
      }
      const fresh = createMarineRescueState({
        arenaWidth: w,
        arenaHeight: h,
        characterId: charId,
        weaponId: weapId,
        initialScore,
      });
      // Seed 3 initial staggered bubbles so the ocean immediately comes alive
      spawnMarineBubble(fresh, Math.random, {
        kind: 'animal',
        size: 'large',
        y: Math.max(fresh.surfaceY + 190, fresh.arenaHeight * 0.78),
      });
      spawnMarineBubble(fresh, Math.random, {
        kind: 'animal',
        size: 'medium',
        y: Math.max(fresh.surfaceY + 230, fresh.arenaHeight * 0.88),
      });
      spawnMarineBubble(fresh, Math.random, {
        kind: 'animal',
        size: 'small',
        y: Math.max(fresh.surfaceY + 260, fresh.arenaHeight * 0.96),
      });

      matchSavedRef.current = false;
      setLastSavedEntryId(null);
      setLastSavedRank(null);
      stateRef.current = fresh;
      const snap = readHudSnapshot(fresh);
      hudRef.current = snap;
      setHud(snap);
      setPaused(false);
    },
    []
  );

  const handleStartGame = useCallback(() => {
    if (playerName.trim().length === 0) {
      setNameError('Informe o nome do jogador para iniciar a partida.');
      playerNameInputRef.current?.focus();
      return;
    }
    setNameError(null);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setHowToPlayOpen(false);
    setSettingsOpen(false);
    setRankingOpen(false);
    setPaused(false);
    document.body.dataset.state = 'playing';
    setScreen('playing');
    playMarineSfx('pop', soundEnabledRef.current, volumeRef.current);
  }, [playerName]);

  const handleRestartMatch = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    initFreshGame(characterId, weaponId);
    playMarineSfx('pop', soundEnabledRef.current, volumeRef.current);
  }, [characterId, weaponId, initFreshGame]);

  const handleReturnToTitle = useCallback(() => {
    setPaused(false);
    stateRef.current = null;
    setScreen('title');
  }, []);

  const handleClearRanking = useCallback(async () => {
    const empty = await clearMarineRanking();
    setRanking(empty);
    setLastSavedEntryId(null);
    setLastSavedRank(null);
    setConfirmClearRanking(false);
  }, []);

  // Keyboard shortcuts: Enter/Space to start on title; P/Escape pause, M mute, R restart while playing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'title') {
        if (howToPlayOpen || settingsOpen || rankingOpen) {
          if (e.key === 'Escape') {
            setHowToPlayOpen(false);
            setSettingsOpen(false);
            setRankingOpen(false);
            setConfirmClearRanking(false);
          }
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          const activeTag = document.activeElement?.tagName;
          if (activeTag === 'INPUT') {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleStartGame();
            }
            return;
          }
          if (activeTag !== 'BUTTON') {
            e.preventDefault();
            handleStartGame();
          }
        }
        return;
      }

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (stateRef.current?.status === 'playing') {
          e.preventDefault();
          setPaused((prev) => !prev);
        }
      } else if (e.key.toLowerCase() === 'm') {
        setSoundEnabled((prev) => !prev);
      } else if (e.key.toLowerCase() === 'r') {
        handleRestartMatch();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    howToPlayOpen,
    settingsOpen,
    rankingOpen,
    handleStartGame,
    handleRestartMatch,
  ]);

  // Mount & drive 60fps Canvas2D loop strictly when screen === 'playing'
  useEffect(() => {
    if (screen !== 'playing') return;

    initFreshGame(characterId, weaponId);

    const canvas = canvasRef.current;
    const container = canvasContainerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(300, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (stateRef.current) {
        resizeMarineArena(stateRef.current, w, h);
      }
    };

    syncCanvasSize();

    let rafId = 0;
    let lastTs = performance.now();
    let frozenRendered = false;

    const syncCanvasSizeWithRedraw = () => {
      syncCanvasSize();
      frozenRendered = false;
      if (stateRef.current) {
        renderMarineRescueCanvas(ctx, stateRef.current, {
          backgroundImage: bgImgRef.current,
          highContrastCrosshair: highContrastRef.current,
        });
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSizeWithRedraw();
    });
    resizeObserver.observe(container);

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      const state = stateRef.current;
      if (state) {
        const isFrozen = pausedRef.current || state.status === 'lost';
        if (!pausedRef.current && state.status !== 'lost') {
          frozenRendered = false;
          const stepRes = stepMarineRescueState(state, dt);
          if (stepRes.bossBallLaunched) {
            playMarineSfx(
              'boss-throw',
              soundEnabledRef.current,
              volumeRef.current
            );
          }
          if (stepRes.lostNow) {
            playMarineSfx('defeat', soundEnabledRef.current, volumeRef.current);
          }
        }

        if (!isFrozen || !frozenRendered) {
          renderMarineRescueCanvas(ctx, state, {
            backgroundImage: bgImgRef.current,
            highContrastCrosshair: highContrastRef.current,
          });
          if (isFrozen) {
            frozenRendered = true;
          }
        }

        const nextHud = readHudSnapshot(state);
        if (hudChanged(hudRef.current, nextHud)) {
          hudRef.current = nextHud;
          setHud(nextHud);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [screen, characterId, weaponId, initFreshGame]);

  const screenToCanvasPoint = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return {
        x: Math.max(0, Math.min(rect.width, clientX - rect.left)),
        y: Math.max(0, Math.min(rect.height, clientY - rect.top)),
      };
    },
    []
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const state = stateRef.current;
      if (!state || pausedRef.current || state.status !== 'playing') return;
      const pt = screenToCanvasPoint(e.clientX, e.clientY);
      if (!pt) return;
      state.crosshairX = pt.x;
      state.crosshairY = pt.y;
    },
    [screenToCanvasPoint]
  );

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      // Only fire on primary mouse button or touch
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const state = stateRef.current;
      if (!state || pausedRef.current || state.status !== 'playing') return;

      const pt = screenToCanvasPoint(e.clientX, e.clientY);
      if (!pt) return;

      playMarineSfx(
        state.weaponId === 'water' ? 'shoot-water' : 'shoot-arrow',
        soundEnabledRef.current,
        volumeRef.current
      );

      const res = fireMarineShot(state, pt.x, pt.y);
      if (res.hit) {
        if (res.hitBossBall) {
          playMarineSfx(
            'boss-ball-hit',
            soundEnabledRef.current,
            volumeRef.current
          );
          if (res.bossDefeatedNow) {
            playMarineSfx(
              'boss-defeat',
              soundEnabledRef.current,
              volumeRef.current
            );
          }
        } else if (res.hitBossBody) {
          playMarineSfx(
            'boss-hit',
            soundEnabledRef.current,
            volumeRef.current
          );
          if (res.bossDefeatedNow) {
            playMarineSfx(
              'boss-defeat',
              soundEnabledRef.current,
              volumeRef.current
            );
          }
        } else {
          playMarineSfx('pop', soundEnabledRef.current, volumeRef.current);
          if (res.surpriseOutcome === 'enlarge') {
            playMarineSfx(
              'item-positive',
              soundEnabledRef.current,
              volumeRef.current
            );
          } else if (res.surpriseOutcome === 'reduce') {
            playMarineSfx(
              'item-negative',
              soundEnabledRef.current,
              volumeRef.current
            );
          } else if (res.poppedBubble?.kind === 'animal') {
            playMarineSfx('rescue', soundEnabledRef.current, volumeRef.current);
          }

          if (res.wonNow) {
            playMarineSfx('victory', soundEnabledRef.current, volumeRef.current);
          } else if (res.bossTriggered) {
            playMarineSfx(
              'boss-appear',
              soundEnabledRef.current,
              volumeRef.current
            );
          } else if (res.leveledUpTo !== null) {
            playMarineSfx('level-up', soundEnabledRef.current, volumeRef.current);
          }
        }
      } else {
        playMarineSfx('miss', soundEnabledRef.current, volumeRef.current);
      }

      const nextHud = readHudSnapshot(state);
      if (hudChanged(hudRef.current, nextHud)) {
        hudRef.current = nextHud;
        setHud(nextHud);
      }
    },
    [screenToCanvasPoint]
  );

  const selectedCharacter =
    MARINE_CHARACTERS.find((c) => c.id === characterId) ?? MARINE_CHARACTERS[0];
  const selectedWeapon =
    MARINE_WEAPONS.find((w) => w.id === weaponId) ?? MARINE_WEAPONS[0];
  const progressPct = Math.min(
    100,
    Math.round((hud.score / MARINE_GOAL_SCORE) * 100)
  );

  // =========================================================================
  // SCREEN 1: TITLE & SETUP SCREEN
  // =========================================================================
  if (screen === 'title') {
    return (
      <section
        aria-label="Resgate Marinho - Tela Inicial"
        className="relative flex-1 w-full h-full overflow-y-auto overflow-x-hidden bg-[#041B30] text-white"
      >
        {/* Underwater Key-Art Backdrop */}
        <div
          aria-hidden="true"
          className="fixed inset-0 top-14 bottom-11 pointer-events-none overflow-hidden"
        >
          {!bgBroken ? (
            <img
              src={MARINE_BG_URL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBgBroken(true)}
              className="w-full h-full object-cover object-center opacity-55"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-b from-[#03233E]/75 via-[#041D35]/70 to-[#021222]/90" />

          {/* Ambient rising bubbles & gentle fish silhouettes */}
          <span className="absolute left-[8%] bottom-6 w-4 h-4 rounded-full border border-sky-200/50 bg-sky-300/20 animate-bounce" />
          <span className="absolute left-[22%] bottom-20 w-7 h-7 rounded-full border border-cyan-100/40 bg-cyan-200/15 animate-pulse" />
          <span className="absolute right-[14%] bottom-12 w-5 h-5 rounded-full border border-sky-100/45 bg-sky-200/20 animate-bounce" />
          <span className="absolute right-[28%] top-20 w-6 h-6 rounded-full border border-cyan-200/35 bg-cyan-200/10 animate-pulse" />
          <svg
            viewBox="0 0 80 40"
            className="absolute left-[6%] top-[18%] w-16 h-8 text-cyan-200/20 animate-pulse"
          >
            <path d="M16 20L4 10v20z" fill="currentColor" />
            <ellipse cx="42" cy="20" rx="24" ry="12" fill="currentColor" />
          </svg>
          <svg
            viewBox="0 0 80 40"
            className="absolute right-[7%] top-[62%] w-20 h-10 text-sky-200/20 -scale-x-100 animate-pulse"
          >
            <path d="M16 20L4 10v20z" fill="currentColor" />
            <ellipse cx="42" cy="20" rx="24" ry="12" fill="currentColor" />
          </svg>
        </div>

        {/* Main Content Container */}
        <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
          {/* Top Hero Header Row */}
          <div className="rounded-2xl border border-cyan-300/25 bg-[#06243E]/85 p-4 sm:p-5 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              {/* Logo + Emblem */}
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl overflow-hidden border-2 border-cyan-300/60 bg-sky-900 shrink-0 shadow-lg flex items-center justify-center">
                  {!emblemBroken ? (
                    <img
                      src={MARINE_EMBLEM_URL}
                      alt="Emblema Resgate Marinho"
                      referrerPolicy="no-referrer"
                      onError={() => setEmblemBroken(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <MarineCharacterAvatar
                      characterId="tartaruga"
                      className="w-14 h-14"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-xs leading-none sm:whitespace-nowrap">
                    RESGATE MARINHO
                  </h1>
                  <p className="text-xs sm:text-sm text-cyan-100/90 mt-1.5 max-w-lg leading-snug">
                    Estoure as bolhas de ar antes que os animais marinhos cheguem
                    à superfície. Alcance{' '}
                    <strong className="text-amber-300 font-bold tabular-nums">
                      10.000 pontos
                    </strong>{' '}
                    com apenas <strong className="text-rose-300">1 vida</strong>.
                  </p>
                </div>
              </div>

              {/* Action Controls: Start + Ranking + Como Jogar + Configurações + Sound Toggle */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-start="true"
                  onClick={handleStartGame}
                  className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-sm tracking-wide shadow-lg transition-all cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>INICIAR JOGO</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRankingOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 h-11 rounded-xl bg-sky-900/90 hover:bg-sky-800 border border-amber-300/40 text-amber-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>RANKING</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHowToPlayOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 h-11 rounded-xl bg-sky-900/90 hover:bg-sky-800 border border-cyan-300/35 text-cyan-50 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>COMO JOGAR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 h-11 rounded-xl bg-sky-900/90 hover:bg-sky-800 border border-cyan-300/35 text-cyan-50 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>CONFIGURAÇÕES</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  aria-label={
                    soundEnabled
                      ? 'Desativar efeitos sonoros'
                      : 'Ativar efeitos sonoros'
                  }
                  aria-pressed={soundEnabled}
                  className={`inline-flex items-center gap-1.5 px-3 h-11 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    soundEnabled
                      ? 'bg-emerald-900/80 border-emerald-400/50 text-emerald-100 hover:bg-emerald-800'
                      : 'bg-slate-900/80 border-slate-500/40 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {soundEnabled ? 'Som ON' : 'Som OFF'}
                  </span>
                </button>
              </div>
            </div>

            {/* Player Name Input Bar */}
            <div className="mt-4 pt-3.5 border-t border-cyan-300/15 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
              <label
                htmlFor="marine-player-name"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-cyan-100 shrink-0"
              >
                <User className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>Nome do Jogador</span>
              </label>
              <div className="flex-1 max-w-md">
                <input
                  ref={playerNameInputRef}
                  id="marine-player-name"
                  type="text"
                  maxLength={28}
                  value={playerName}
                  onChange={(e) => {
                    setPlayerName(e.target.value);
                    if (nameError && e.target.value.trim().length > 0) {
                      setNameError(null);
                    }
                  }}
                  placeholder="Digite seu nome para entrar no ranking..."
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={
                    nameError ? 'marine-player-name-error' : undefined
                  }
                  className={`w-full h-10 px-3.5 rounded-xl bg-[#04182B] border text-sm font-semibold text-white placeholder:text-cyan-200/45 focus:outline-none focus:ring-2 transition-all ${
                    nameError
                      ? 'border-rose-400 focus:ring-rose-400/40'
                      : 'border-cyan-300/30 focus:border-amber-300 focus:ring-amber-300/30'
                  }`}
                />
                {nameError && (
                  <p
                    id="marine-player-name-error"
                    role="alert"
                    className="text-xs font-semibold text-rose-300 mt-1"
                  >
                    {nameError}
                  </p>
                )}
              </div>
              <span className="text-[11px] text-cyan-200/75 hidden md:inline">
                Sua pontuação e tempo de jogo serão salvos automaticamente no
                ranking.
              </span>
            </div>
          </div>

          {/* Selection Grid: 10 Characters (Left) + 2 Weapons (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Character Selection (10 Avatars) */}
            <div className="lg:col-span-8 rounded-2xl border border-cyan-300/20 bg-[#06223A]/85 p-4 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display text-sm sm:text-base font-bold text-white tracking-tight">
                    1. Escolha seu Personagem Marinho
                  </h2>
                  <p className="text-xs text-cyan-200/80">
                    Selecionado:{' '}
                    <strong className="text-amber-300">
                      {selectedCharacter.name}
                    </strong>{' '}
                    — {selectedCharacter.tagline}
                  </p>
                </div>
                <span className="font-mono text-xs text-cyan-200/80 tabular-nums shrink-0">
                  10 avatares
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Seleção de personagem marinho"
                className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 flex-1"
              >
                {MARINE_CHARACTERS.map((char) => {
                  const isSelected = char.id === characterId;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setCharacterId(char.id);
                        playMarineSfx(
                          'pop',
                          soundEnabledRef.current,
                          volumeRef.current
                        );
                      }}
                      className={`group relative rounded-xl p-2.5 border text-center flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-sky-800/90 border-amber-300 ring-2 ring-amber-300/70 scale-[1.02] shadow-lg'
                          : 'bg-[#092C4A]/80 border-cyan-300/15 hover:border-cyan-300/45 hover:bg-sky-900/75'
                      }`}
                    >
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center"
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                      <div
                        className={`transition-transform duration-200 ${
                          isSelected ? 'scale-110' : 'group-hover:scale-105'
                        }`}
                      >
                        <MarineCharacterAvatar
                          characterId={char.id}
                          className="w-12 h-12 sm:w-14 sm:h-14"
                        />
                      </div>
                      <span className="text-[11px] sm:text-xs font-bold text-white leading-tight">
                        {char.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weapon Selection (2 Balanced Models) */}
            <div className="lg:col-span-4 rounded-2xl border border-cyan-300/20 bg-[#06223A]/85 p-4 flex flex-col justify-between gap-3">
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-white tracking-tight">
                  2. Escolha sua Arma
                </h2>
                <p className="text-xs text-cyan-200/80 mt-0.5">
                  Desempenho equilibrado — acompanha a direção da sua mira.
                </p>

                <div
                  role="radiogroup"
                  aria-label="Seleção de arma"
                  className="space-y-2.5 mt-3"
                >
                  {MARINE_WEAPONS.map((w) => {
                    const isSelected = w.id === weaponId;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => {
                          setWeaponId(w.id);
                          playMarineSfx(
                            w.id === 'water' ? 'shoot-water' : 'shoot-arrow',
                            soundEnabledRef.current,
                            volumeRef.current
                          );
                        }}
                        className={`w-full rounded-xl p-3 border text-left flex items-start gap-3 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-sky-800/90 border-amber-300 ring-2 ring-amber-300/70 shadow-md'
                            : 'bg-[#092C4A]/80 border-cyan-300/15 hover:border-cyan-300/45 hover:bg-sky-900/75'
                        }`}
                      >
                        <MarineWeaponIcon
                          weaponId={w.id}
                          className="w-12 h-12 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-white">
                              {w.name}
                            </span>
                            {isSelected && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                Ativa
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-cyan-300 mt-0.5">
                            {w.subtitle}
                          </p>
                          <p className="text-xs text-cyan-100/85 mt-1 leading-snug">
                            {w.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean bottom control hint */}
              <p className="text-[11px] text-cyan-200/80 border-t border-cyan-300/15 pt-2.5 leading-snug">
                Mouse ou toque para mirar e disparar · P para pausar · M para
                som · Meta: 10.000 pts
              </p>
            </div>
          </div>

          {/* Ranking Preview: Melhores Jogadores */}
          <div className="rounded-2xl border border-cyan-300/20 bg-[#06223A]/85 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Trophy
                  className="w-4 h-4 text-amber-300 shrink-0"
                  aria-hidden="true"
                />
                <h2 className="font-display text-sm sm:text-base font-bold text-white tracking-tight">
                  Ranking dos Melhores Jogadores
                </h2>
              </div>
              {ranking.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRankingOpen(true)}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
                >
                  Ver todos ({ranking.length})
                </button>
              )}
            </div>
            <MarineRankingBoard
              entries={ranking}
              highlightId={lastSavedEntryId}
              maxRows={5}
              compact
            />
          </div>
        </div>

        {/* MODAL: RANKING COMPLETO */}
        {rankingOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="marine-ranking-title"
            className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
            onClick={() => {
              setRankingOpen(false);
              setConfirmClearRanking(false);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-2xl bg-[#072642] border border-cyan-300/35 text-white p-5 sm:p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <Trophy
                    className="w-5 h-5 text-amber-300 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <h2
                      id="marine-ranking-title"
                      className="font-display text-lg font-extrabold text-white leading-tight"
                    >
                      Ranking — Melhores Jogadores
                    </h2>
                    <p className="text-[11px] text-cyan-200/80">
                      Ordenado pela maior pontuação e menor tempo de jogo
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRankingOpen(false);
                    setConfirmClearRanking(false);
                  }}
                  aria-label="Fechar ranking"
                  className="p-1.5 rounded-lg text-cyan-200 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 min-h-0">
                <MarineRankingBoard
                  entries={ranking}
                  highlightId={lastSavedEntryId}
                  maxRows={20}
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-cyan-300/15 shrink-0">
                {ranking.length > 0 ? (
                  confirmClearRanking ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-rose-200 font-semibold">
                        Apagar ranking?
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleClearRanking()}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearRanking(false)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearRanking(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-300 hover:text-rose-200 hover:bg-rose-950/60 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Limpar Ranking</span>
                    </button>
                  )
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => {
                    setRankingOpen(false);
                    setConfirmClearRanking(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: COMO JOGAR */}
        {howToPlayOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="marine-howto-title"
            className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
            onClick={() => setHowToPlayOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[#072642] border border-cyan-300/35 text-white p-5 sm:p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="marine-howto-title"
                  className="font-display text-lg font-extrabold text-white"
                >
                  Como Jogar — RESGATE MARINHO
                </h2>
                <button
                  type="button"
                  onClick={() => setHowToPlayOpen(false)}
                  aria-label="Fechar instruções"
                  className="p-1.5 rounded-lg text-cyan-200 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <ul className="space-y-2.5 text-sm text-cyan-50/95 leading-relaxed">
                <li>
                  <strong className="text-amber-300">Objetivo:</strong> Estoure
                  todas as bolhas com animais marinhos antes que cheguem à
                  superfície do mar. Vença ao atingir{' '}
                  <strong className="tabular-nums">10.000 pontos</strong>!
                </li>
                <li>
                  <strong className="text-rose-300">Vida Única:</strong> Você
                  tem apenas <strong>1 vida</strong>. Se qualquer bolha com
                  animal marinho tocar a superfície, a partida termina na hora.
                </li>
                <li>
                  <strong className="text-cyan-300">Pontuação das Bolhas:</strong>{' '}
                  Pequena = <strong>50 pts</strong> · Média ={' '}
                  <strong>100 pts</strong> · Grande = <strong>200 pts</strong> ·
                  Surpresa (?) = <strong>100 pts</strong>.
                </li>
                <li>
                  <strong className="text-yellow-300">Bolhas Surpresa (?):</strong>{' '}
                  Podem ampliar sua mira (3 disparos) ou reduzir sua mira (por
                  exatamente 2 disparos). Elas <strong>nunca</strong> encerram o
                  jogo se chegarem à superfície.
                </li>
                <li>
                  <strong className="text-emerald-300">10 Níveis:</strong> A
                  cada 1.000 pontos o nível sobe e as bolhas sobem mais rápido
                  (sempre no máximo 8 bolhas na tela).
                </li>
                <li>
                  <strong className="text-rose-300">
                    Chefões a cada 1.000 pontos:
                  </strong>{' '}
                  Ao atingir cada múltiplo de 1.000 pontos, as bolhas param de
                  subir e um chefão marinho aparece no fundo do oceano (o
                  primeiro é o <strong>Polvo Abissal</strong> e os seguintes são
                  animais marinhos aleatórios). Além de destruir as{' '}
                  <strong>bolas vermelhas</strong> em efeito de zoom antes que
                  atinjam o <strong>zoom máximo ({MARINE_BOSS_MAX_ZOOM}/10)</strong>
                  , você precisa <strong>atirar diretamente no chefão 5 vezes</strong>{' '}
                  (+1 tiro a cada novo nível de chefão). Enquanto ele não for
                  eliminado, continua gerando novas bolas vermelhas! Ao zerar a
                  vida do chefão e limpar as bolas restantes, o fluxo normal
                  retorna.
                </li>
              </ul>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setHowToPlayOpen(false)}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Entendi
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: CONFIGURAÇÕES */}
        {settingsOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="marine-settings-title"
            className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
            onClick={() => setSettingsOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[#072642] border border-cyan-300/35 text-white p-5 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="marine-settings-title"
                  className="font-display text-lg font-extrabold text-white"
                >
                  Configurações
                </h2>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Fechar configurações"
                  className="p-1.5 rounded-lg text-cyan-200 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Efeitos Sonoros
                    </p>
                    <p className="text-xs text-cyan-200/80">
                      Disparos, bolhas, resgates e alertas
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((prev) => !prev)}
                    aria-pressed={soundEnabled}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      soundEnabled
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {soundEnabled ? 'ATIVADO' : 'DESATIVADO'}
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="marine-volume-slider"
                    className="flex items-center justify-between text-sm font-semibold text-white mb-1.5"
                  >
                    <span>Volume dos Efeitos</span>
                    <span className="font-mono text-xs text-cyan-200 tabular-nums">
                      {Math.round(volume * 100)}%
                    </span>
                  </label>
                  <input
                    id="marine-volume-slider"
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={Math.round(volume * 100)}
                    onChange={(e) => setVolume(Number(e.target.value) / 100)}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Mira em Alto Contraste
                    </p>
                    <p className="text-xs text-cyan-200/80">
                      Realça o anel da mira em amarelo luminoso
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHighContrastCrosshair((prev) => !prev)}
                    aria-pressed={highContrastCrosshair}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      highContrastCrosshair
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {highContrastCrosshair ? 'ATIVO' : 'PADRÃO'}
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  // =========================================================================
  // SCREEN 2: ACTIVE GAMEPLAY + HUD + VICTORY / DEFEAT / PAUSE MODALS
  // =========================================================================
  return (
    <section
      aria-label="Resgate Marinho - Arena de Jogo"
      className="relative flex-1 w-full h-full flex flex-col overflow-hidden bg-[#041B30] text-white select-none"
    >
      {/* TOP HUD BAR (Ocean-matched, zero backdrop-blur over live canvas) */}
      <div
        data-testid="marine-hud"
        className="shrink-0 z-20 bg-[#052038] border-b border-cyan-300/25 px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-4"
      >
        {/* Left: Compact Logo + Single Life */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-7 h-7 rounded-lg overflow-hidden border border-cyan-300/50 bg-sky-900 shrink-0 hidden sm:flex items-center justify-center">
              {!emblemBroken ? (
                <img
                  src={MARINE_EMBLEM_URL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Sparkles className="w-4 h-4 text-cyan-300" />
              )}
            </span>
            <span className="font-display font-extrabold text-xs sm:text-sm tracking-tight text-white truncate">
              RESGATE MARINHO
            </span>
          </div>

          {/* 1 Single Life Socket */}
          <div
            aria-label={hud.lives > 0 ? '1 vida restante' : '0 vidas restantes'}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#092B49] border border-cyan-300/20 shrink-0"
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                hud.lives > 0
                  ? 'text-rose-400 fill-rose-400'
                  : 'text-slate-500'
              }`}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-bold tabular-nums text-white">
              {hud.lives}
            </span>
          </div>
        </div>

        {/* Center: Score + Play Time + Level + Progress Bar toward 10.000 */}
        <div className="flex-1 max-w-lg flex items-center gap-2.5 sm:gap-4 min-w-0">
          <div className="shrink-0">
            <span className="block text-[9px] uppercase tracking-wider font-bold text-cyan-300 leading-none">
              Pontos
            </span>
            <span
              data-testid="marine-score"
              className="font-display text-base sm:text-xl font-black text-amber-300 tabular-nums leading-tight"
            >
              {hud.score.toLocaleString('pt-BR')}
            </span>
          </div>

          {/* Live Play Time */}
          <div className="shrink-0 pl-2 border-l border-cyan-300/20">
            <span className="block text-[9px] uppercase tracking-wider font-bold text-cyan-300 leading-none">
              Tempo
            </span>
            <span
              data-testid="marine-timer"
              className="inline-flex items-center gap-1 font-mono text-sm sm:text-base font-extrabold text-white tabular-nums leading-tight"
            >
              <Clock
                className="w-3.5 h-3.5 text-cyan-300 shrink-0 hidden xs:inline sm:inline"
                aria-hidden="true"
              />
              {formatMarinePlayTime(hud.elapsedSec)}
            </span>
          </div>

          <div className="flex-1 min-w-[64px]">
            <div className="flex items-center justify-between text-[10px] font-bold text-cyan-100/90 tabular-nums mb-1">
              <span data-testid="marine-level">
                Nível {hud.level}/{MARINE_MAX_LEVEL}
              </span>
              <span className="hidden sm:inline text-cyan-200/80">
                Meta: 10.000
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#092C4A] border border-cyan-300/20 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Utility Controls (Sound, Pause, Restart, Menu) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setSoundEnabled((prev) => !prev);
            }}
            aria-label={soundEnabled ? 'Silenciar som' : 'Ativar som'}
            className="w-8 h-8 rounded-lg bg-[#0A2F4F] hover:bg-sky-800 border border-cyan-300/25 flex items-center justify-center text-cyan-100 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            disabled={hud.status !== 'playing'}
            onClick={(e) => {
              e.currentTarget.blur();
              setPaused((prev) => !prev);
            }}
            aria-label={paused ? 'Continuar jogo' : 'Pausar jogo'}
            className="w-8 h-8 rounded-lg bg-[#0A2F4F] hover:bg-sky-800 disabled:opacity-40 border border-cyan-300/25 flex items-center justify-center text-cyan-100 cursor-pointer"
          >
            <Pause className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              handleRestartMatch();
            }}
            aria-label="Reiniciar partida"
            className="w-8 h-8 rounded-lg bg-[#0A2F4F] hover:bg-sky-800 border border-cyan-300/25 flex items-center justify-center text-cyan-100 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              handleReturnToTitle();
            }}
            aria-label="Voltar à tela inicial do jogo"
            className="w-8 h-8 rounded-lg bg-[#0A2F4F] hover:bg-sky-800 border border-cyan-300/25 flex items-center justify-center text-cyan-100 cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* CENTER PLAYFIELD CANVAS (Isolated sibling for smooth 60fps rendering) */}
      <div
        ref={canvasContainerRef}
        className="relative flex-1 w-full min-h-0 overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          data-testid="marine-canvas"
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          className={`block w-full h-full touch-none ${
            hud.status === 'playing' && !paused ? 'cursor-none' : 'cursor-default'
          }`}
        />

        {/* BOSS ENCOUNTER STATUS STRIP (Pointer pass-through, ocean-matched, below surface wave) */}
        {hud.bossActive && hud.status === 'playing' && (
          <div
            data-testid="marine-boss-hud"
            data-boss-species={hud.bossSpecies ?? ''}
            data-boss-hp={hud.bossHp}
            data-boss-max-hp={hud.bossMaxHp}
            data-boss-active-balls={hud.bossActiveBalls}
            data-boss-eliminated-balls={hud.bossBallsEliminated}
            className="pointer-events-none absolute top-[58px] sm:top-[60px] left-1/2 -translate-x-1/2 z-10 flex flex-wrap items-center justify-center gap-2 sm:gap-3 rounded-xl bg-[#2B0A16]/90 border border-rose-400/75 px-3 py-1.5 shadow-lg max-w-[95%]"
          >
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
              <span className="font-display text-[11px] sm:text-xs font-black tracking-wide uppercase text-rose-100 whitespace-nowrap">
                Chefão #{hud.bossNumber} · {hud.bossName}
              </span>
            </div>

            <div
              className="flex items-center gap-1"
              aria-label={`Vida do chefão: ${hud.bossHp} de ${hud.bossMaxHp}`}
            >
              {Array.from({ length: hud.bossMaxHp }).map((_, idx) => {
                const alive = idx < hud.bossHp;
                return (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm border transition-all ${
                      alive
                        ? 'bg-red-500 border-amber-200 shadow-[0_0_5px_rgba(239,68,68,0.85)]'
                        : 'bg-slate-900/80 border-slate-500/60 scale-75'
                    }`}
                  />
                );
              })}
            </div>

            <span
              data-testid="marine-boss-hp"
              className="font-mono text-[11px] font-extrabold text-amber-300 tabular-nums whitespace-nowrap"
            >
              {hud.bossHp > 0
                ? `${hud.bossHp}/${hud.bossMaxHp} tiros`
                : 'Chefão atordoado!'}
            </span>

            <span
              data-testid="marine-boss-balls-counter"
              className="font-mono text-[11px] font-bold text-rose-200 tabular-nums whitespace-nowrap pl-2 border-l border-rose-400/35"
            >
              Bolas ativas: {hud.bossActiveBalls}
            </span>
          </div>
        )}

        {/* BOTTOM OVERLAY CORNERS (Pointer pass-through; center-bottom completely clear for tiny weapon) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-2 px-2.5 sm:px-4 flex items-end justify-between gap-2 z-10">
          {/* Bottom-Left: Discrete Selected Character + Player Name */}
          <div className="flex items-center gap-2 rounded-xl bg-[#051F36]/85 border border-cyan-300/25 px-2.5 py-1.5 shadow-md">
            <MarineCharacterAvatar
              characterId={selectedCharacter.id}
              className="w-8 h-8 sm:w-9 sm:h-9 shrink-0"
            />
            <div className="leading-tight hidden sm:block max-w-[140px]">
              <span
                data-testid="marine-player-badge"
                className="block text-[11px] font-extrabold text-amber-300 truncate"
              >
                {playerName.trim() || 'Explorador'}
              </span>
              <span className="block text-[10px] text-cyan-100/85 truncate">
                {selectedCharacter.name} · {selectedWeapon.name}
              </span>
            </div>
          </div>

          {/* Bottom-Right: Active Crosshair Effect / Rescued Counter */}
          <div className="flex items-center gap-2">
            {hud.crosshairEffect !== 'normal' && hud.effectShotsRemaining > 0 && (
              <div
                data-testid="marine-crosshair-effect"
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 border text-xs font-extrabold tabular-nums shadow-md ${
                  hud.crosshairEffect === 'enlarged'
                    ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                    : 'bg-rose-950/90 border-rose-400 text-rose-200'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {hud.crosshairEffect === 'enlarged'
                    ? `Mira Ampliada (${hud.effectShotsRemaining})`
                    : `Mira Reduzida (${hud.effectShotsRemaining})`}
                </span>
              </div>
            )}

            <div className="rounded-xl bg-[#051F36]/85 border border-cyan-300/25 px-2.5 py-1.5 text-right shadow-md">
              <span className="block text-[9px] uppercase tracking-wider text-cyan-300 font-bold leading-none">
                Resgatados
              </span>
              <span
                data-testid="marine-rescued-count"
                className="font-mono text-xs sm:text-sm font-extrabold text-white tabular-nums"
              >
                {hud.animalsRescued}
              </span>
            </div>
          </div>
        </div>

        {/* PAUSE MODAL */}
        {paused && hud.status === 'playing' && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="marine-pause-title"
            className="absolute inset-0 z-30 bg-[#021222]/75 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#072642] border border-cyan-300/40 p-6 text-center space-y-4 shadow-2xl">
              <h2
                id="marine-pause-title"
                className="font-display text-2xl font-black text-white"
              >
                Jogo Pausado
              </h2>
              <p className="text-xs text-cyan-100/85">
                Jogador:{' '}
                <strong className="text-white">
                  {playerName.trim() || 'Explorador'}
                </strong>{' '}
                · Pontos:{' '}
                <strong className="text-amber-300 tabular-nums">
                  {hud.score.toLocaleString('pt-BR')}
                </strong>{' '}
                · Tempo:{' '}
                <strong className="text-cyan-200 font-mono tabular-nums">
                  {formatMarinePlayTime(hud.elapsedSec)}
                </strong>
              </p>
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm cursor-pointer"
                >
                  CONTINUAR
                </button>
                <button
                  type="button"
                  onClick={handleRestartMatch}
                  className="w-full h-10 rounded-xl bg-sky-900 hover:bg-sky-800 border border-cyan-300/30 text-white font-semibold text-sm cursor-pointer"
                >
                  Reiniciar Partida
                </button>
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="w-full h-10 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-600/40 text-cyan-100 font-semibold text-sm cursor-pointer"
                >
                  Trocar Personagem / Arma
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VICTORY MODAL (>= 10.000 PONTOS) */}
        {hud.status === 'won' && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="marine-victory-title"
            className="absolute inset-0 z-30 bg-[#02182B]/65 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          >
            <div className="w-full max-w-lg rounded-2xl bg-[#062742]/95 border-2 border-amber-300 p-4 sm:p-5 text-center space-y-3.5 shadow-2xl max-h-full overflow-y-auto">
              <div className="flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
                  <Trophy className="w-7 h-7" aria-hidden="true" />
                </div>
                <div className="text-left min-w-0">
                  <h2
                    id="marine-victory-title"
                    className="font-display text-lg sm:text-xl font-black text-amber-300 leading-tight"
                  >
                    PARABÉNS! VOCÊ SALVOU O OCEANO!
                  </h2>
                  <p className="text-xs text-cyan-100 mt-0.5">
                    <strong className="text-white">
                      {playerName.trim() || 'Explorador'}
                    </strong>
                    {lastSavedRank !== null
                      ? ` · ${lastSavedRank}º lugar no ranking!`
                      : ' · Todos os animais nadam livres!'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left">
                <div className="rounded-xl bg-[#093255] border border-cyan-300/20 p-2.5">
                  <span className="block text-[9px] uppercase tracking-wider text-cyan-300 font-bold">
                    Pontuação
                  </span>
                  <span className="font-display text-lg font-black text-amber-300 tabular-nums">
                    {hud.score.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="rounded-xl bg-[#093255] border border-cyan-300/20 p-2.5">
                  <span className="block text-[9px] uppercase tracking-wider text-cyan-300 font-bold">
                    Tempo de Jogo
                  </span>
                  <span className="font-mono text-lg font-black text-white tabular-nums">
                    {formatMarinePlayTime(hud.elapsedSec)}
                  </span>
                </div>
                <div className="rounded-xl bg-[#093255] border border-cyan-300/20 p-2.5">
                  <span className="block text-[9px] uppercase tracking-wider text-cyan-300 font-bold">
                    Resgatados
                  </span>
                  <span className="font-display text-lg font-black text-emerald-300 tabular-nums">
                    {hud.animalsRescued}
                  </span>
                </div>
                <div className="rounded-xl bg-[#093255] border border-cyan-300/20 p-2.5">
                  <span className="block text-[9px] uppercase tracking-wider text-cyan-300 font-bold">
                    Bolhas / Nível
                  </span>
                  <span className="font-display text-sm font-extrabold text-cyan-200 tabular-nums">
                    {hud.bubblesPopped} · Nv {hud.maxLevelReached}
                  </span>
                </div>
              </div>

              <div className="text-left space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
                  Melhores Jogadores
                </p>
                <MarineRankingBoard
                  entries={ranking}
                  highlightId={lastSavedEntryId}
                  maxRows={5}
                  compact
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  data-start="true"
                  onClick={handleRestartMatch}
                  className="flex-1 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm cursor-pointer"
                >
                  JOGAR NOVAMENTE
                </button>
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="h-11 px-4 rounded-xl bg-sky-900 hover:bg-sky-800 border border-cyan-300/30 text-white font-semibold text-sm cursor-pointer"
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DEFEAT MODAL (ANIMAL NA SUPERFÍCIE OU BOLA VERMELHA DO CHEFÃO NO ZOOM 10) */}
        {hud.status === 'lost' && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="marine-defeat-title"
            className="absolute inset-0 z-30 bg-[#1B0710]/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          >
            <div className="w-full max-w-lg rounded-2xl bg-[#1F0E1B]/95 border-2 border-rose-400 p-4 sm:p-5 text-center space-y-3.5 shadow-2xl max-h-full overflow-y-auto">
              <div className="inline-block px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-black tracking-wider uppercase">
                {hud.defeatReason === 'boss-ball'
                  ? 'BOLA VERMELHA ATINGIU A TELA!'
                  : 'ANIMAL NÃO RESGATADO!'}
              </div>

              <div>
                <h2
                  id="marine-defeat-title"
                  className="font-display text-lg sm:text-xl font-black text-white leading-tight"
                >
                  {hud.defeatReason === 'boss-ball'
                    ? 'FIM DE JOGO! A BOLA DO CHEFÃO ALCANÇOU O ZOOM MÁXIMO (10/10)!'
                    : 'FIM DE JOGO! UM ANIMAL PRECISA DE VOCÊ!'}
                </h2>
                <p className="text-xs text-rose-100/85 mt-1">
                  Jogador:{' '}
                  <strong className="text-white">
                    {playerName.trim() || 'Explorador'}
                  </strong>
                  {lastSavedRank !== null
                    ? ` · Posição no ranking: ${lastSavedRank}º`
                    : ''}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left">
                <div className="rounded-xl bg-[#2F1629] border border-rose-300/20 p-2.5">
                  <span className="block text-[9px] uppercase tracking-wider text-rose-200/80 font-bold">
                    Pontuação
                  </span>
                  <span className="font-display text-lg font-black text-amber-300 tabular-nums">
                    {hud.score.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="rounded-xl bg-[#2F1629] border border-rose-300/20 p-2.5">
                  <span className="block text-[9px] uppercase tracking-wider text-rose-200/80 font-bold">
                    Tempo de Jogo
                  </span>
                  <span className="font-mono text-lg font-black text-white tabular-nums">
                    {formatMarinePlayTime(hud.elapsedSec)}
                  </span>
                </div>
                <div className="rounded-xl bg-[#2F1629] border border-rose-300/20 p-2.5">
                  <span className="block text-[9px] uppercase tracking-wider text-rose-200/80 font-bold">
                    Resgatados
                  </span>
                  <span className="font-display text-lg font-extrabold text-emerald-300 tabular-nums">
                    {hud.animalsRescued}
                  </span>
                </div>
                <div className="rounded-xl bg-[#2F1629] border border-rose-300/20 p-2.5">
                  <span className="block text-[9px] uppercase tracking-wider text-rose-200/80 font-bold">
                    Nível / Perdidos
                  </span>
                  <span className="font-display text-sm font-extrabold text-rose-300 tabular-nums">
                    Nv {hud.maxLevelReached} · {hud.animalsLost} perd.
                  </span>
                </div>
              </div>

              <div className="text-left space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-200/90">
                  Ranking — Melhores Jogadores
                </p>
                <MarineRankingBoard
                  entries={ranking}
                  highlightId={lastSavedEntryId}
                  maxRows={5}
                  compact
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  data-start="true"
                  onClick={handleRestartMatch}
                  className="flex-1 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm cursor-pointer"
                >
                  TENTAR NOVAMENTE
                </button>
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="h-11 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-rose-300/25 text-white font-semibold text-sm cursor-pointer"
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DotsAvatarId,
  DotsEdgeKey,
  DotsGameState,
  DotsMovePopupEvent,
  DotsPlayerId,
  DotsRankingRecord,
  DotsScreen,
  DotsSettings,
  DotsSurpriseOutcome,
} from '../types/dotsTypes';
import {
  applyDotsEdgeMove,
  applyDotsReclaimSquareMove,
  buildRankingRecordsFromMatch,
  createDotsGameState,
} from '../utils/dotsEngine';
import {
  clearDotsRanking,
  loadDotsActiveSession,
  loadDotsRanking,
  loadDotsSettings,
  saveDotsActiveSession,
  saveDotsRankingRecords,
  saveDotsSettings,
} from '../services/dotsStorage';
import { playDotsSound } from '../services/dotsAudio';

export interface DotsTransientFx {
  popups: DotsMovePopupEvent[];
  removedEdges: { id: string; edgeKey: DotsEdgeKey }[];
  undoneCells: { id: string; row: number; col: number }[];
  banner: {
    id: string;
    title: string;
    description: string;
    tone: 'gold' | 'purple' | 'negative';
  } | null;
}

export interface StartDotsMatchParams {
  player1Name: string;
  player1Avatar: DotsAvatarId;
  player2Name: string;
  player2Avatar: DotsAvatarId;
  rows: number;
  cols: number;
  startingPlayer: DotsPlayerId;
}

export function useDotsGame() {
  const [settings, setSettings] = useState<DotsSettings>(() =>
    loadDotsSettings()
  );
  const [ranking, setRanking] = useState<DotsRankingRecord[]>(() =>
    loadDotsRanking()
  );
  const [savedSession, setSavedSession] = useState<DotsGameState | null>(() =>
    loadDotsActiveSession()
  );
  const [gameState, setGameState] = useState<DotsGameState | null>(null);
  const [screen, setScreen] = useState<DotsScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'playing';
      }
      if (params.get('dots_tab') === 'ranking') {
        return 'ranking';
      }
    }
    return 'menu';
  });

  const [fx, setFx] = useState<DotsTransientFx>({
    popups: [],
    removedEdges: [],
    undoneCells: [],
    banner: null,
  });

  const fxTimersRef = useRef<number[]>([]);
  const savedMatchIdsRef = useRef<Set<string>>(new Set());

  // Autostart support (?modulo=dots-batalha&autostart=1)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !gameState) {
      const fresh = createDotsGameState({
        player1Name: 'Jogador 1',
        player1Avatar: 'coroa',
        player2Name: 'Jogador 2',
        player2Avatar: 'dragao',
        rows: 10,
        cols: 10,
        startingPlayer: 1,
      });
      setGameState(fresh);
      setScreen('playing');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist settings
  useEffect(() => {
    saveDotsSettings(settings);
  }, [settings]);

  // Persist active session whenever gameState changes
  useEffect(() => {
    if (!gameState) return;
    if (gameState.status === 'finished') {
      saveDotsActiveSession(null);
      setSavedSession(null);
    } else {
      saveDotsActiveSession(gameState);
      setSavedSession(gameState);
    }
  }, [gameState]);

  // Mirror game state to body dataset for accessibility & testability
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (screen === 'playing' && gameState) {
      document.body.dataset.state =
        gameState.status === 'finished'
          ? 'gameover'
          : gameState.status === 'paused'
            ? 'paused'
            : 'playing';
    } else {
      document.body.dataset.state = 'title';
    }
    return () => {
      if (typeof document !== 'undefined') {
        delete document.body.dataset.state;
      }
    };
  }, [screen, gameState]);

  const clearFxTimers = useCallback(() => {
    fxTimersRef.current.forEach((id) => window.clearTimeout(id));
    fxTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearFxTimers();
  }, [clearFxTimers]);

  const clearFx = useCallback(() => {
    clearFxTimers();
    setFx({
      popups: [],
      removedEdges: [],
      undoneCells: [],
      banner: null,
    });
  }, [clearFxTimers]);

  const recordFinishedMatchIfNeeded = useCallback(
    (finishedState: DotsGameState) => {
      if (finishedState.status !== 'finished') return;
      if (savedMatchIdsRef.current.has(finishedState.matchId)) return;
      savedMatchIdsRef.current.add(finishedState.matchId);
      const records = buildRankingRecordsFromMatch(finishedState);
      if (records.length > 0) {
        const updated = saveDotsRankingRecords(records);
        setRanking(updated);
      }
    },
    []
  );

  const scheduleFx = useCallback(
    (
      popups: DotsMovePopupEvent[],
      removedEdgeKeys: DotsEdgeKey[],
      undoneCells: { row: number; col: number }[],
      surpriseOutcomes: DotsSurpriseOutcome[]
    ) => {
      if (!settings.animationsEnabled) {
        // Still show concise non-blocking mystery banner for clarity even if animations are disabled
        if (surpriseOutcomes.length > 0) {
          const last = surpriseOutcomes[surpriseOutcomes.length - 1];
          const bannerId = `ban-${Date.now()}-${Math.random()}`;
          setFx((prev) => ({
            ...prev,
            banner: {
              id: bannerId,
              title: last.title,
              description: last.description,
              tone:
                last.appliedEffect === 'penalty50'
                  ? 'negative'
                  : last.appliedEffect === 'bonus50'
                    ? 'gold'
                    : 'purple',
            },
          }));
          const tid = window.setTimeout(() => {
            setFx((prev) =>
              prev.banner?.id === bannerId ? { ...prev, banner: null } : prev
            );
          }, 2600);
          fxTimersRef.current.push(tid);
        }
        return;
      }

      const now = Date.now();
      const newRemoved = removedEdgeKeys.map((edgeKey, idx) => ({
        id: `re-${now}-${idx}-${edgeKey}`,
        edgeKey,
      }));
      const newUndone = undoneCells.map((cell, idx) => ({
        id: `un-${now}-${idx}-${cell.row}-${cell.col}`,
        row: cell.row,
        col: cell.col,
      }));

      const lastSurprise =
        surpriseOutcomes.length > 0
          ? surpriseOutcomes[surpriseOutcomes.length - 1]
          : null;
      const newBanner = lastSurprise
        ? {
            id: `ban-${now}-${Math.random()}`,
            title: lastSurprise.title,
            description: lastSurprise.description,
            tone: (lastSurprise.appliedEffect === 'penalty50'
              ? 'negative'
              : lastSurprise.appliedEffect === 'bonus50'
                ? 'gold'
                : 'purple') as 'gold' | 'purple' | 'negative',
          }
        : null;

      setFx((prev) => ({
        popups: [...prev.popups.slice(-10), ...popups],
        removedEdges: [...prev.removedEdges, ...newRemoved],
        undoneCells: [...prev.undoneCells, ...newUndone],
        banner: newBanner ?? prev.banner,
      }));

      if (popups.length > 0) {
        const popupIds = new Set(popups.map((p) => p.id));
        const t = window.setTimeout(() => {
          setFx((prev) => ({
            ...prev,
            popups: prev.popups.filter((p) => !popupIds.has(p.id)),
          }));
        }, 1250);
        fxTimersRef.current.push(t);
      }

      if (newRemoved.length > 0) {
        const remIds = new Set(newRemoved.map((r) => r.id));
        const t = window.setTimeout(() => {
          setFx((prev) => ({
            ...prev,
            removedEdges: prev.removedEdges.filter((r) => !remIds.has(r.id)),
          }));
        }, 900);
        fxTimersRef.current.push(t);
      }

      if (newUndone.length > 0) {
        const unIds = new Set(newUndone.map((u) => u.id));
        const t = window.setTimeout(() => {
          setFx((prev) => ({
            ...prev,
            undoneCells: prev.undoneCells.filter((u) => !unIds.has(u.id)),
          }));
        }, 1000);
        fxTimersRef.current.push(t);
      }

      if (newBanner) {
        const t = window.setTimeout(() => {
          setFx((prev) =>
            prev.banner?.id === newBanner.id ? { ...prev, banner: null } : prev
          );
        }, 3200);
        fxTimersRef.current.push(t);
      }
    },
    [settings.animationsEnabled]
  );

  const playOutcomeAudio = useCallback(
    (
      capturedCount: number,
      hasSpecial: boolean,
      surpriseOutcomes: DotsSurpriseOutcome[],
      finishedNow: boolean,
      winner: DotsPlayerId | 'draw' | null
    ) => {
      if (finishedNow) {
        playDotsSound(
          winner === 'draw' ? 'draw' : 'victory',
          settings.soundEnabled,
          settings.volume
        );
        return;
      }
      if (surpriseOutcomes.length > 0) {
        const eff = surpriseOutcomes[surpriseOutcomes.length - 1].appliedEffect;
        const soundMap = {
          bonus50: 'bonus',
          extraTwoMoves: 'extraMoves',
          undoOpponent: 'undo',
          removeEdge: 'removeEdge',
          penalty50: 'penalty',
        } as const;
        playDotsSound(soundMap[eff], settings.soundEnabled, settings.volume);
        return;
      }
      if (hasSpecial) {
        playDotsSound('special', settings.soundEnabled, settings.volume);
        return;
      }
      if (capturedCount > 0) {
        playDotsSound('capture', settings.soundEnabled, settings.volume);
        return;
      }
      playDotsSound('edge', settings.soundEnabled, settings.volume);
    },
    [settings.soundEnabled, settings.volume]
  );

  const startNewMatch = useCallback(
    (params: StartDotsMatchParams) => {
      clearFx();
      const fresh = createDotsGameState(params);
      setGameState(fresh);
      setScreen('playing');
      playDotsSound('click', settings.soundEnabled, settings.volume);
    },
    [clearFx, settings.soundEnabled, settings.volume]
  );

  const resumeSavedMatch = useCallback(() => {
    const existing = gameState ?? savedSession;
    if (!existing || existing.status === 'finished') return;
    clearFx();
    setGameState({ ...existing, status: 'playing' });
    setScreen('playing');
    playDotsSound('click', settings.soundEnabled, settings.volume);
  }, [clearFx, gameState, savedSession, settings.soundEnabled, settings.volume]);

  const handleDrawEdge = useCallback(
    (edgeKey: DotsEdgeKey) => {
      if (!gameState || gameState.status !== 'playing') return;
      const result = applyDotsEdgeMove(gameState, edgeKey);
      if (!result.valid) return;

      setGameState(result.state);
      const hasSpecial = result.capturedCells.some((c) => c.specialFigure !== null);
      playOutcomeAudio(
        result.capturedCells.length,
        hasSpecial,
        result.surpriseOutcomes,
        result.finishedNow,
        result.state.winner
      );
      scheduleFx(
        result.popups,
        result.removedEdgeKeys,
        result.undoneCells,
        result.surpriseOutcomes
      );

      if (result.finishedNow) {
        recordFinishedMatchIfNeeded(result.state);
      }
    },
    [gameState, playOutcomeAudio, recordFinishedMatchIfNeeded, scheduleFx]
  );

  const handleReclaimSquare = useCallback(
    (row: number, col: number) => {
      if (!gameState || gameState.status !== 'playing') return;
      const result = applyDotsReclaimSquareMove(gameState, row, col);
      if (!result.valid) return;

      setGameState(result.state);
      playOutcomeAudio(
        result.capturedCells.length,
        false,
        [],
        result.finishedNow,
        result.state.winner
      );
      scheduleFx(result.popups, [], [], []);

      if (result.finishedNow) {
        recordFinishedMatchIfNeeded(result.state);
      }
    },
    [gameState, playOutcomeAudio, recordFinishedMatchIfNeeded, scheduleFx]
  );

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (!prev || prev.status === 'finished') return prev;
      return {
        ...prev,
        status: prev.status === 'paused' ? 'playing' : 'paused',
      };
    });
    playDotsSound('click', settings.soundEnabled, settings.volume);
  }, [settings.soundEnabled, settings.volume]);

  const restartCurrentMatch = useCallback(() => {
    if (!gameState) return;
    clearFx();
    const fresh = createDotsGameState({
      player1Name: gameState.players[1].name,
      player1Avatar: gameState.players[1].avatar,
      player2Name: gameState.players[2].name,
      player2Avatar: gameState.players[2].avatar,
      rows: gameState.board.rows,
      cols: gameState.board.cols,
      startingPlayer: gameState.startingPlayer,
    });
    setGameState(fresh);
    playDotsSound('click', settings.soundEnabled, settings.volume);
  }, [clearFx, gameState, settings.soundEnabled, settings.volume]);

  const endMatchAndGoToMenu = useCallback(() => {
    clearFx();
    saveDotsActiveSession(null);
    setSavedSession(null);
    setGameState(null);
    setScreen('menu');
    playDotsSound('click', settings.soundEnabled, settings.volume);
  }, [clearFx, settings.soundEnabled, settings.volume]);

  const leaveToMenuKeepingSession = useCallback(() => {
    clearFx();
    if (gameState && gameState.status !== 'finished') {
      const pausedCopy: DotsGameState = { ...gameState, status: 'paused' };
      saveDotsActiveSession(pausedCopy);
      setSavedSession(pausedCopy);
    }
    setScreen('menu');
  }, [clearFx, gameState]);

  const updateSettings = useCallback((patch: Partial<DotsSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearRanking = useCallback(() => {
    clearDotsRanking();
    setRanking([]);
    savedMatchIdsRef.current.clear();
  }, []);

  const dismissBanner = useCallback(() => {
    setFx((prev) => ({ ...prev, banner: null }));
  }, []);

  return {
    screen,
    setScreen,
    settings,
    updateSettings,
    ranking,
    handleClearRanking,
    savedSession,
    gameState,
    fx,
    dismissBanner,
    startNewMatch,
    resumeSavedMatch,
    handleDrawEdge,
    handleReclaimSquare,
    togglePause,
    restartCurrentMatch,
    endMatchAndGoToMenu,
    leaveToMenuKeepingSession,
  };
}

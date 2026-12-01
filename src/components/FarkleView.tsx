import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Dices, History, Settings2, Trophy } from 'lucide-react';
import {
  DEFAULT_FARKLE_CUSTOM_CARDS,
  FARKLE_ROLL_DURATION_MS,
  FarkleCustomCard,
  FarkleDiceDisplayMode,
  FarkleDieState,
  FarkleFaceValue,
  FarkleMatchState,
  FarklePlayerProfile,
  FarkleRoundPreset,
} from '../utils/farkleEngine';
import {
  clearFarkleCardImage,
  createFarklePlayer,
  deleteFarkleMatchFromHistory,
  deleteFarklePlayer,
  FarkleMatchHistoryItem,
  fetchFarkleCards,
  fetchFarkleHistory,
  fetchFarkleMatchDetail,
  fetchFarklePlayers,
  finishFarkleMatch,
  reorderFarklePlayers,
  rollFarkleDice,
  saveFarkleCard,
  startFarkleMatch,
  updateFarklePlayer,
} from '../utils/farkleApi';
import { FarkleSetupPanel } from './farkle/FarkleSetupPanel';
import { FarkleBoardArena } from './farkle/FarkleBoardArena';
import { FarkleResultsView } from './farkle/FarkleResultsView';
import { FarkleHistoryView } from './farkle/FarkleHistoryView';

type FarkleSubTab = 'setup' | 'arena' | 'results' | 'history';

const DISPLAY_MODE_STORAGE_KEY = 'brinque_farkle_display_mode_v1';

interface FarkleViewProps {
  onArenaFullscreenChange?: (isArenaFullscreen: boolean) => void;
}

function loadSavedDisplayMode(): FarkleDiceDisplayMode {
  if (typeof window === 'undefined') return 'numeric';
  const saved = window.localStorage.getItem(DISPLAY_MODE_STORAGE_KEY);
  return saved === 'custom' ? 'custom' : 'numeric';
}

function playFarkleSound(
  kind: 'rattle' | 'score' | 'swap' | 'penalty' | 'victory'
) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      offset: number,
      dur: number,
      vol = 0.05,
      type: OscillatorType = 'triangle'
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(vol, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.01);
    };

    if (kind === 'rattle') {
      tone(220 + Math.random() * 140, 0, 0.045, 0.03, 'square');
      tone(340 + Math.random() * 120, 0.04, 0.04, 0.025, 'triangle');
      window.setTimeout(() => void ctx.close(), 160);
    } else if (kind === 'score') {
      tone(523.25, 0, 0.09, 0.055);
      tone(659.25, 0.08, 0.1, 0.055);
      tone(783.99, 0.16, 0.16, 0.06);
      window.setTimeout(() => void ctx.close(), 420);
    } else if (kind === 'swap') {
      tone(440, 0, 0.09, 0.06, 'sine');
      tone(659.25, 0.09, 0.09, 0.06, 'sine');
      tone(523.25, 0.18, 0.09, 0.06, 'sine');
      tone(880, 0.27, 0.22, 0.065, 'sine');
      window.setTimeout(() => void ctx.close(), 560);
    } else if (kind === 'penalty') {
      tone(260, 0, 0.16, 0.07, 'sawtooth');
      tone(195, 0.15, 0.22, 0.07, 'sawtooth');
      tone(145, 0.34, 0.3, 0.07, 'sawtooth');
      window.setTimeout(() => void ctx.close(), 720);
    } else if (kind === 'victory') {
      tone(523.25, 0, 0.12, 0.06);
      tone(659.25, 0.11, 0.12, 0.06);
      tone(783.99, 0.22, 0.14, 0.06);
      tone(1046.5, 0.34, 0.32, 0.07);
      window.setTimeout(() => void ctx.close(), 760);
    }
  } catch {
    // Ignore browser autoplay restrictions
  }
}

function getEffectiveRollDurationMs(): number {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('fastRoll') === '1') {
      return 1200;
    }
  }
  return FARKLE_ROLL_DURATION_MS; // Exact 8000ms (8s) default
}

export function FarkleView({ onArenaFullscreenChange }: FarkleViewProps) {
  const [activeTab, setActiveTab] = useState<FarkleSubTab>('setup');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [players, setPlayers] = useState<FarklePlayerProfile[]>([]);
  const [customCards, setCustomCards] = useState<FarkleCustomCard[]>([
    ...DEFAULT_FARKLE_CUSTOM_CARDS,
  ]);
  const [history, setHistory] = useState<FarkleMatchHistoryItem[]>([]);

  const [displayMode, setDisplayMode] = useState<FarkleDiceDisplayMode>(() =>
    loadSavedDisplayMode()
  );
  const [roundPreset, setRoundPreset] = useState<FarkleRoundPreset>('free');
  const [customRoundCount, setCustomRoundCount] = useState(8);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [activeMatch, setActiveMatch] = useState<FarkleMatchState | null>(null);
  const [visualDice, setVisualDice] = useState<FarkleDieState[] | null>(null);

  // 8-second roll animation state
  const [isRolling, setIsRolling] = useState(false);
  const [spinCycle, setSpinCycle] = useState(0);
  const [rollSecondsLeft, setRollSecondsLeft] = useState(0);
  const [rollDurationSec, setRollDurationSec] = useState(
    FARKLE_ROLL_DURATION_MS / 1000
  );

  const rollTimeoutRef = useRef<number | null>(null);
  const rollIntervalRef = useRef<number | null>(null);
  const rattleIntervalRef = useRef<number | null>(null);
  const finishTimeoutRef = useRef<number | null>(null);

  const clearRollTimers = useCallback(() => {
    if (rollTimeoutRef.current !== null) {
      window.clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = null;
    }
    if (rollIntervalRef.current !== null) {
      window.clearInterval(rollIntervalRef.current);
      rollIntervalRef.current = null;
    }
    if (rattleIntervalRef.current !== null) {
      window.clearInterval(rattleIntervalRef.current);
      rattleIntervalRef.current = null;
    }
    if (finishTimeoutRef.current !== null) {
      window.clearTimeout(finishTimeoutRef.current);
      finishTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearRollTimers();
  }, [clearRollTimers]);

  const isArenaFullscreen = activeTab === 'arena' && Boolean(activeMatch);

  // Notify parent App so the board occupies 100% of viewport area during gameplay
  useEffect(() => {
    onArenaFullscreenChange?.(isArenaFullscreen);
    return () => {
      onArenaFullscreenChange?.(false);
    };
  }, [isArenaFullscreen, onArenaFullscreenChange]);

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    if (activeTab === 'arena' && activeMatch?.status === 'active') {
      document.body.dataset.state = 'playing';
    } else if (activeTab === 'results') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'title';
    }
    return () => {
      delete document.body.dataset.state;
    };
  }, [activeTab, activeMatch?.status]);

  // Persist display mode preference
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DISPLAY_MODE_STORAGE_KEY, displayMode);
    }
  }, [displayMode]);

  // Load initial SQLite data from backend
  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const [loadedPlayers, loadedCards, loadedHistory] = await Promise.all([
        fetchFarklePlayers(),
        fetchFarkleCards(),
        fetchFarkleHistory(),
      ]);
      setPlayers(loadedPlayers);
      setCustomCards(loadedCards);
      setHistory(loadedHistory);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados do Farkle Imagens.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const resolvedRoundLimit = useMemo(() => {
    if (roundPreset === 'free') return null;
    if (roundPreset === 'custom')
      return Math.max(1, Math.min(100, customRoundCount));
    return roundPreset;
  }, [roundPreset, customRoundCount]);

  /* ====================== PLAYER & CARD HANDLERS ====================== */

  const handleAddPlayer = async (payload: {
    name: string;
    nickname: string;
    color: string;
    avatarUrl: string | null;
  }) => {
    setBusy(true);
    setErrorBanner(null);
    try {
      const next = await createFarklePlayer(payload);
      setPlayers(next);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePlayer = async (
    id: string,
    payload: {
      name: string;
      nickname: string;
      color: string;
      avatarUrl: string | null;
    }
  ) => {
    setBusy(true);
    setErrorBanner(null);
    try {
      const next = await updateFarklePlayer(id, payload);
      setPlayers(next);
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePlayer = async (id: string) => {
    setBusy(true);
    setErrorBanner(null);
    try {
      const next = await deleteFarklePlayer(id);
      setPlayers(next);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Erro ao remover jogador.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleReorderPlayers = async (orderedIds: string[]) => {
    setBusy(true);
    setErrorBanner(null);
    try {
      const next = await reorderFarklePlayers(orderedIds);
      setPlayers(next);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Erro ao reordenar jogadores.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCustomCard = async (
    faceValue: FarkleFaceValue,
    payload: { name: string; description: string; imageUrl: string | null }
  ) => {
    setBusy(true);
    setErrorBanner(null);
    try {
      const next = await saveFarkleCard(faceValue, payload);
      setCustomCards(next);
      if (payload.imageUrl) {
        setDisplayMode('custom');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetCustomCard = async (faceValue: FarkleFaceValue) => {
    setBusy(true);
    setErrorBanner(null);
    try {
      const next = await clearFarkleCardImage(faceValue);
      setCustomCards(next);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Erro ao restaurar carta.'
      );
    } finally {
      setBusy(false);
    }
  };

  /* ====================== MATCH LIFECYCLE HANDLERS ====================== */

  const startMatchWithPlayers = useCallback(
    async (playerIds?: string[]) => {
      clearRollTimers();
      setBusy(true);
      setErrorBanner(null);
      setVisualDice(null);
      setIsRolling(false);
      try {
        const match = await startFarkleMatch({
          playerIds,
          roundLimit: resolvedRoundLimit,
        });
        setActiveMatch(match);
        setSpinCycle(0);
        setActiveTab('arena');
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : 'Não foi possível iniciar a partida.'
        );
      } finally {
        setBusy(false);
      }
    },
    [clearRollTimers, resolvedRoundLimit]
  );

  const handleRollDice = useCallback(async () => {
    if (!activeMatch || isRolling || busy) return;
    setErrorBanner(null);
    setBusy(true);

    try {
      const rollRes = await rollFarkleDice(activeMatch.id);
      const durationMs = getEffectiveRollDurationMs();
      const durationSec = durationMs / 1000;

      // Animate all 6 3D dice cubes toward the backend-rolled target faces
      setVisualDice(rollRes.rolledDice);
      setRollDurationSec(durationSec);
      setRollSecondsLeft(durationSec);
      setIsRolling(true);
      setSpinCycle((prev) => prev + 1);
      setBusy(false);

      const startedAt = Date.now();
      if (soundEnabled) playFarkleSound('rattle');

      rollIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const left = Math.max(0, (durationMs - elapsed) / 1000);
        setRollSecondsLeft(left);
      }, 100);

      rattleIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        if (elapsed < durationMs - 650 && soundEnabled) {
          playFarkleSound('rattle');
        }
      }, 420);

      rollTimeoutRef.current = window.setTimeout(() => {
        clearRollTimers();
        setIsRolling(false);
        setRollSecondsLeft(0);

        // Apply auto-selected combinations, score consolidation, and auto-turn advance without reshuffling dice
        setVisualDice(null);
        setActiveMatch(rollRes.match);
        if (rollRes.players) setPlayers(rollRes.players);
        if (rollRes.history) setHistory(rollRes.history);

        if (soundEnabled) {
          if (rollRes.triggeredSixOnesPenalty) {
            playFarkleSound('penalty');
          } else if (rollRes.triggeredStraightSwap) {
            playFarkleSound('swap');
          } else if (rollRes.match.status === 'finished') {
            playFarkleSound('victory');
          } else if (rollRes.pointsEarned > 0) {
            playFarkleSound('score');
          }
        }

        // If configured round limit finished on this turn, briefly show final board then open Results
        if (rollRes.match.status === 'finished') {
          finishTimeoutRef.current = window.setTimeout(() => {
            setActiveTab('results');
          }, 1600);
        }
      }, durationMs);
    } catch (err) {
      clearRollTimers();
      setIsRolling(false);
      setBusy(false);
      setErrorBanner(
        err instanceof Error ? err.message : 'Erro ao lançar os dados.'
      );
    }
  }, [activeMatch, isRolling, busy, soundEnabled, clearRollTimers]);

  const handleFinishMatch = useCallback(async () => {
    if (!activeMatch || isRolling || busy) return;
    setBusy(true);
    setErrorBanner(null);
    setVisualDice(null);
    try {
      const res = await finishFarkleMatch(activeMatch.id);
      setActiveMatch(res.match);
      setPlayers(res.players);
      setHistory(res.history);
      if (soundEnabled) playFarkleSound('victory');
      setActiveTab('results');
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Erro ao finalizar partida.'
      );
    } finally {
      setBusy(false);
    }
  }, [activeMatch, isRolling, busy, soundEnabled]);

  const handleInspectHistoryMatch = useCallback(async (matchId: string) => {
    try {
      return await fetchFarkleMatchDetail(matchId);
    } catch {
      return null;
    }
  }, []);

  const handleDeleteHistoryMatch = useCallback(async (matchId: string) => {
    try {
      const updated = await deleteFarkleMatchFromHistory(matchId);
      setHistory(updated);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Erro ao remover partida.'
      );
    }
  }, []);

  const boardDiceToRender: readonly FarkleDieState[] =
    visualDice ?? activeMatch?.dice ?? [];

  // Full-Viewport 100% Board Mode when playing the Arena
  if (isArenaFullscreen && activeMatch) {
    return (
      <div
        id="farkle-imagens"
        className="w-full h-full flex-1 flex flex-col overflow-hidden"
      >
        <FarkleBoardArena
          match={activeMatch}
          displayDice={boardDiceToRender}
          displayMode={displayMode}
          customCards={customCards}
          isRolling={isRolling}
          rollDurationSec={rollDurationSec}
          rollSecondsLeft={rollSecondsLeft}
          spinCycle={spinCycle}
          soundEnabled={soundEnabled}
          busy={busy}
          onToggleSound={() => setSoundEnabled((prev) => !prev)}
          onChangeDisplayMode={setDisplayMode}
          onRollDice={() => void handleRollDice()}
          onFinishMatch={() => void handleFinishMatch()}
          onOpenSetup={() => setActiveTab('setup')}
        />
      </div>
    );
  }

  return (
    <div id="farkle-imagens" className="space-y-4 pb-10">
      {/* Module Header Bar + Clean Segmented Sub-Navigation */}
      <section className="bg-white border border-slate-200 rounded-2xl px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#0D6E52] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Dices className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-950 truncate">
              Farkle Imagens
            </h1>
            <p className="text-xs text-slate-500 truncate">
              6 dados 3D · seleção automática · 6×1 zera placar · 1-6 inverte placares
            </p>
          </div>
        </div>

        {/* Interactive Sub-Navigation Tabs */}
        <nav
          aria-label="Navegação do Farkle Imagens"
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200"
        >
          <button
            type="button"
            data-testid="farkle-tab-setup"
            onClick={() => setActiveTab('setup')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'setup'
                ? 'bg-white text-slate-950 shadow-2xs'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cadastro e Config</span>
          </button>

          {activeMatch && activeMatch.status === 'active' && (
            <button
              type="button"
              data-testid="farkle-tab-arena"
              onClick={() => setActiveTab('arena')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer text-slate-600 hover:text-slate-950"
            >
              <Dices className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mesa de Jogo</span>
            </button>
          )}

          {activeMatch && activeMatch.status === 'finished' && (
            <button
              type="button"
              data-testid="farkle-tab-results"
              onClick={() => setActiveTab('results')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'results'
                  ? 'bg-[#0D6E52] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Resultado</span>
            </button>
          )}

          <button
            type="button"
            data-testid="farkle-tab-history"
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white text-slate-950 shadow-2xs'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Histórico ({history.length})</span>
          </button>
        </nav>
      </section>

      {/* Global Error Alert */}
      {errorBanner && (
        <div
          role="alert"
          data-testid="farkle-error-banner"
          className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            {errorBanner}
          </span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer shrink-0"
          >
            Dispensar
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
          Carregando jogadores, cartas personalizadas e histórico...
        </div>
      ) : activeTab === 'results' && activeMatch ? (
        <FarkleResultsView
          match={activeMatch}
          busy={busy}
          onRematchSamePlayers={() =>
            void startMatchWithPlayers(activeMatch.players.map((p) => p.id))
          }
          onNewMatch={() => {
            setActiveMatch(null);
            setActiveTab('setup');
          }}
          onBackToSetup={() => setActiveTab('setup')}
        />
      ) : activeTab === 'history' ? (
        <FarkleHistoryView
          history={history}
          onInspectMatch={handleInspectHistoryMatch}
          onDeleteMatch={handleDeleteHistoryMatch}
        />
      ) : (
        <FarkleSetupPanel
          players={players}
          customCards={customCards}
          displayMode={displayMode}
          roundPreset={roundPreset}
          customRoundCount={customRoundCount}
          busy={busy}
          onChangeDisplayMode={setDisplayMode}
          onChangeRoundPreset={setRoundPreset}
          onChangeCustomRoundCount={setCustomRoundCount}
          onAddPlayer={handleAddPlayer}
          onUpdatePlayer={handleUpdatePlayer}
          onDeletePlayer={handleDeletePlayer}
          onReorderPlayers={handleReorderPlayers}
          onSaveCustomCard={handleSaveCustomCard}
          onResetCustomCard={handleResetCustomCard}
          onStartMatch={() => startMatchWithPlayers()}
        />
      )}
    </div>
  );
}

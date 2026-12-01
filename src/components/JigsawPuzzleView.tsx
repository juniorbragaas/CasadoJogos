import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  ImagePlus,
  Images,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  createJigsawEdgeMap,
  formatPieceCount,
  formatPuzzleDuration,
  JigsawImage,
  JigsawMatchDetail,
  JigsawMatchSummary,
  JigsawPlayer,
  JigsawRankingEntry,
  makePieceId,
  validatePiecePlacement,
} from '../utils/jigsawEngine';
import {
  createJigsawMatch,
  fetchJigsawImages,
  fetchJigsawMatch,
  fetchJigsawPlayers,
  fetchJigsawRanking,
  fetchResumableMatches,
  recordJigsawPiecePlacement,
  updateJigsawMatchStatus,
  upsertJigsawPlayer,
} from '../utils/jigsawApi';
import { playJigsawSound } from '../utils/jigsawAudio';
import { JigsawLogo } from './jigsaw/JigsawLogo';
import { JigsawBoardCanvas } from './jigsaw/JigsawBoardCanvas';
import { JigsawPieceTray } from './jigsaw/JigsawPieceTray';
import { JigsawConfigPanel } from './jigsaw/JigsawConfigPanel';
import { JigsawGalleryPanel } from './jigsaw/JigsawGalleryPanel';
import { JigsawAdminPanel } from './jigsaw/JigsawAdminPanel';
import { JigsawRankingPanel } from './jigsaw/JigsawRankingPanel';
import { JigsawRulesModal } from './jigsaw/JigsawRulesModal';
import { JigsawVictoryModal } from './jigsaw/JigsawVictoryModal';

type JigsawScreen = 'home' | 'gallery' | 'admin' | 'ranking' | 'config' | 'playing';

export function JigsawPuzzleView() {
  const [screen, setScreen] = useState<JigsawScreen>('home');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Persisted entities from SQLite
  const [players, setPlayers] = useState<JigsawPlayer[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [playerNameInput, setPlayerNameInput] = useState('');
  const [images, setImages] = useState<JigsawImage[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
  const [topRanking, setTopRanking] = useState<JigsawRankingEntry[]>([]);
  const [resumableMatches, setResumableMatches] = useState<JigsawMatchSummary[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);

  // Grid configuration (default 4x4 = 16 pieces)
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(4);
  const [startingMatch, setStartingMatch] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  // Active Match state
  const [activeMatch, setActiveMatch] = useState<JigsawMatchDetail | null>(null);
  const [loadedImageEl, setLoadedImageEl] = useState<HTMLImageElement | null>(null);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirmMode, setConfirmMode] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<{
    kind: 'error' | 'info';
    text: string;
  } | null>(null);
  const [lastSnapCell, setLastSnapCell] = useState<{
    row: number;
    col: number;
    nonce: number;
  } | null>(null);
  const [lastErrorCell, setLastErrorCell] = useState<{
    row: number;
    col: number;
    nonce: number;
  } | null>(null);

  // Victory state
  const [victoryInfo, setVictoryInfo] = useState<{
    rankingPosition: number | null;
    elapsedSeconds: number;
  } | null>(null);

  const elapsedRef = useRef(elapsedSeconds);
  elapsedRef.current = elapsedSeconds;
  const autostartDoneRef = useRef(false);

  const activeImages = useMemo(
    () => images.filter((img) => img.status === 'ativo'),
    [images]
  );

  const selectedImage = useMemo(
    () =>
      activeImages.find((img) => img.id === selectedImageId) ??
      activeImages[0] ??
      null,
    [activeImages, selectedImageId]
  );

  const refreshHomeData = useCallback(async (playerIdForResumable?: number | null) => {
    const [playersList, imagesList, rankingList, resumableList] = await Promise.all([
      fetchJigsawPlayers(),
      fetchJigsawImages(),
      fetchJigsawRanking({}),
      fetchResumableMatches(playerIdForResumable ?? undefined),
    ]);
    setPlayers(playersList);
    setImages(imagesList);
    setTopRanking(rankingList.slice(0, 5));
    setResumableMatches(resumableList);

    const firstActive = imagesList.find((img) => img.status === 'ativo');
    setSelectedImageId((prev) =>
      prev && imagesList.some((img) => img.id === prev && img.status === 'ativo')
        ? prev
        : firstActive?.id ?? null
    );
    return { playersList, imagesList };
  }, []);

  // Initial data hydration
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { playersList } = await refreshHomeData();
        if (!active) return;
        if (playersList.length > 0) {
          setSelectedPlayerId(playersList[0].id);
          setPlayerNameInput(playersList[0].nome);
        }
      } catch (err) {
        if (active) {
          setHomeError(
            err instanceof Error ? err.message : 'Erro ao carregar dados do jogo.'
          );
        }
      } finally {
        if (active) setLoadingInitial(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshHomeData]);

  // Sync document.body.dataset.state for predictable game shell state
  useEffect(() => {
    if (screen !== 'playing') {
      document.body.dataset.state = 'title';
    } else if (victoryInfo) {
      document.body.dataset.state = 'gameover';
    } else if (paused) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
    return () => {
      delete document.body.dataset.state;
    };
  }, [screen, paused, victoryInfo]);

  // Load original color HTMLImageElement whenever activeMatch image changes
  useEffect(() => {
    if (!activeMatch) {
      setLoadedImageEl(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setLoadedImageEl(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedImageEl(null);
    };
    img.src = activeMatch.caminhoImagem;
    return () => {
      cancelled = true;
    };
  }, [activeMatch?.caminhoImagem, activeMatch?.id]);

  // Live timer (counts ONLY while playing, not paused, not victorious)
  useEffect(() => {
    if (screen !== 'playing' || !activeMatch || paused || victoryInfo) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [screen, activeMatch, paused, victoryInfo]);

  // Keyboard shortcuts during gameplay
  useEffect(() => {
    if (screen !== 'playing' || !activeMatch || victoryInfo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaused((prev) => {
          const next = !prev;
          updateJigsawMatchStatus(activeMatch.id, {
            tempoSegundos: elapsedRef.current,
            status: next ? 'pausada' : 'em_andamento',
          }).catch(() => {});
          return next;
        });
      } else if (e.key.toLowerCase() === 'm') {
        setSoundEnabled((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeMatch, victoryInfo]);

  // Ensure player profile exists in DB before proceeding
  const resolveActivePlayer = useCallback(async (): Promise<JigsawPlayer | null> => {
    const trimmed = playerNameInput.trim();
    if (!trimmed) {
      setHomeError('Informe seu nome ou selecione um jogador cadastrado.');
      return null;
    }
    setHomeError(null);
    const existing = players.find(
      (p) => p.nome.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setSelectedPlayerId(existing.id);
      return existing;
    }
    const res = await upsertJigsawPlayer(trimmed);
    setPlayers(res.players);
    setSelectedPlayerId(res.player.id);
    setPlayerNameInput(res.player.nome);
    return res.player;
  }, [playerNameInput, players]);

  const handleOpenConfig = useCallback(async () => {
    try {
      const player = await resolveActivePlayer();
      if (!player) return;
      setConfigError(null);
      setScreen('config');
    } catch (err) {
      setHomeError(err instanceof Error ? err.message : 'Erro ao salvar jogador.');
    }
  }, [resolveActivePlayer]);

  const launchMatch = useCallback(
    async (imageToUse: JigsawImage, gridRows: number, gridCols: number) => {
      setStartingMatch(true);
      setConfigError(null);
      try {
        const player = await resolveActivePlayer();
        if (!player) {
          setStartingMatch(false);
          return;
        }
        const match = await createJigsawMatch({
          jogadorId: player.id,
          imagemId: imageToUse.id,
          linhas: gridRows,
          colunas: gridCols,
        });
        setActiveMatch(match);
        setElapsedSeconds(match.tempoSegundos);
        setSelectedPieceId(null);
        setPaused(false);
        setVictoryInfo(null);
        setFeedbackToast(null);
        setLastSnapCell(null);
        setLastErrorCell(null);
        setScreen('playing');
      } catch (err) {
        setConfigError(
          err instanceof Error ? err.message : 'Erro ao iniciar partida.'
        );
      } finally {
        setStartingMatch(false);
      }
    },
    [resolveActivePlayer]
  );

  // Support ?autostart=1 directly into an active 4x4 match
  useEffect(() => {
    if (loadingInitial || autostartDoneRef.current) return;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && selectedImage && players.length > 0) {
      autostartDoneRef.current = true;
      launchMatch(selectedImage, 4, 4);
    }
  }, [loadingInitial, selectedImage, players, launchMatch]);

  const handleResumeMatch = async (summary: JigsawMatchSummary) => {
    try {
      const detail = await fetchJigsawMatch(summary.id);
      await updateJigsawMatchStatus(detail.id, {
        tempoSegundos: detail.tempoSegundos,
        status: 'em_andamento',
      });
      setActiveMatch(detail);
      setElapsedSeconds(detail.tempoSegundos);
      setRows(detail.linhas);
      setCols(detail.colunas);
      setSelectedImageId(detail.imagemId);
      setSelectedPieceId(null);
      setPaused(false);
      setVictoryInfo(null);
      setFeedbackToast(null);
      setScreen('playing');
    } catch (err) {
      setHomeError(err instanceof Error ? err.message : 'Erro ao retomar partida.');
    }
  };

  // Deterministic interlocking edge map for the current match
  const edgeMap = useMemo(() => {
    if (!activeMatch) return createJigsawEdgeMap(4, 4, 1);
    return createJigsawEdgeMap(
      activeMatch.linhas,
      activeMatch.colunas,
      activeMatch.seed
    );
  }, [activeMatch?.linhas, activeMatch?.colunas, activeMatch?.seed]);

  const placedIds = useMemo(() => {
    const set = new Set<string>();
    if (!activeMatch) return set;
    for (const p of activeMatch.pecas) {
      if (p.placed) set.add(p.pieceId);
    }
    return set;
  }, [activeMatch]);

  const showTransientToast = useCallback(
    (kind: 'error' | 'info', text: string) => {
      setFeedbackToast({ kind, text });
    },
    []
  );

  useEffect(() => {
    if (!feedbackToast) return;
    const t = window.setTimeout(() => setFeedbackToast(null), 1900);
    return () => window.clearTimeout(t);
  }, [feedbackToast]);

  const handleSelectPiece = useCallback(
    (pieceId: string) => {
      if (paused || victoryInfo) return;
      setSelectedPieceId((prev) => (prev === pieceId ? null : pieceId));
      playJigsawSound('select', soundEnabled);
    },
    [paused, victoryInfo, soundEnabled]
  );

  const handleCellAttempt = useCallback(
    async (targetRow: number, targetCol: number) => {
      if (!activeMatch || paused || victoryInfo) return;
      if (!selectedPieceId) {
        showTransientToast('info', 'Selecione uma peça colorida abaixo primeiro.');
        return;
      }

      const selectedPiece = activeMatch.pecas.find(
        (p) => p.pieceId === selectedPieceId
      );
      if (!selectedPiece) return;

      const check = validatePiecePlacement(
        selectedPiece,
        targetRow,
        targetCol,
        placedIds
      );

      if (!check.ok) {
        playJigsawSound('error', soundEnabled);
        setLastErrorCell({ row: targetRow, col: targetCol, nonce: Date.now() });
        if (check.reason === 'already-occupied') {
          showTransientToast('error', 'Esta posição já está preenchida.');
        } else {
          showTransientToast('error', 'Peça incorreta para esta posição.');
        }
        return;
      }

      // Valid match by internal piece ID -> lock piece immediately
      const targetId = makePieceId(targetRow, targetCol);
      const currentSec = elapsedRef.current;

      setActiveMatch((prev) => {
        if (!prev) return prev;
        const nextPecas = prev.pecas.map((p) =>
          p.pieceId === targetId ? { ...p, placed: true } : p
        );
        return {
          ...prev,
          pecasEncaixadas: prev.pecasEncaixadas + 1,
          pecas: nextPecas,
        };
      });
      setSelectedPieceId(null);
      setLastSnapCell({ row: targetRow, col: targetCol, nonce: Date.now() });
      playJigsawSound('snap', soundEnabled);

      try {
        const res = await recordJigsawPiecePlacement(
          activeMatch.id,
          targetRow,
          targetCol,
          currentSec
        );
        if (res.completed) {
          playJigsawSound('victory', soundEnabled);
          setVictoryInfo({
            rankingPosition: res.rankingPosition,
            elapsedSeconds: res.tempoSegundos,
          });
          refreshHomeData(selectedPlayerId).catch(() => {});
        }
      } catch (err) {
        showTransientToast(
          'error',
          err instanceof Error ? err.message : 'Erro ao salvar encaixe.'
        );
      }
    },
    [
      activeMatch,
      paused,
      victoryInfo,
      selectedPieceId,
      placedIds,
      soundEnabled,
      showTransientToast,
      refreshHomeData,
      selectedPlayerId,
    ]
  );

  const handleTogglePause = async () => {
    if (!activeMatch || victoryInfo) return;
    const nextPaused = !paused;
    setPaused(nextPaused);
    try {
      await updateJigsawMatchStatus(activeMatch.id, {
        tempoSegundos: elapsedRef.current,
        status: nextPaused ? 'pausada' : 'em_andamento',
      });
    } catch {
      // Non-blocking sync
    }
  };

  const handleRestartMatch = async () => {
    if (!activeMatch) return;
    const img =
      images.find((i) => i.id === activeMatch.imagemId) ?? selectedImage;
    if (!img) return;
    try {
      await updateJigsawMatchStatus(activeMatch.id, {
        tempoSegundos: elapsedRef.current,
        status: 'abandonada',
      });
    } catch {
      // Ignore
    }
    await launchMatch(img, activeMatch.linhas, activeMatch.colunas);
  };

  const handleExitMatch = async () => {
    if (activeMatch && !victoryInfo) {
      try {
        await updateJigsawMatchStatus(activeMatch.id, {
          tempoSegundos: elapsedRef.current,
          status: 'pausada',
        });
      } catch {
        // Ignore
      }
    }
    setActiveMatch(null);
    setVictoryInfo(null);
    setPaused(false);
    setScreen('home');
    refreshHomeData(selectedPlayerId).catch(() => {});
  };

  // ===== PLAYING VIEW (Full-Height Arena) =====
  if (screen === 'playing' && activeMatch) {
    const placedCount = placedIds.size;
    const remainingCount = Math.max(0, activeMatch.totalPecas - placedCount);
    const progressPct =
      activeMatch.totalPecas > 0
        ? Math.round((placedCount / activeMatch.totalPecas) * 100)
        : 0;

    return (
      <div className="flex-1 h-full min-h-0 flex flex-col bg-[#F4F6FB] p-2 sm:p-3 gap-2 overflow-hidden">
        {/* Compact Top Game HUD */}
        <header className="bg-white border border-slate-200 rounded-2xl px-3 py-2 sm:px-4 flex flex-wrap items-center justify-between gap-2 shrink-0 shadow-2xs">
          {/* Left: Image name, theme & progress */}
          <div className="flex items-center gap-3 min-w-0">
            <JigsawLogo className="w-8 h-8 shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-display font-bold text-slate-950 truncate">
                <span className="truncate">{activeMatch.imagemNome}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-xs font-sans font-semibold text-indigo-700 shrink-0">
                  {activeMatch.imagemTema}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] sm:text-xs text-slate-600 tabular-nums mt-0.5">
                <span data-testid="jigsaw-hud-placed">
                  Encaixadas: <strong className="text-emerald-700">{formatPieceCount(placedCount)}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span data-testid="jigsaw-hud-remaining">
                  Restantes: <strong className="text-slate-900">{formatPieceCount(remainingCount)}</strong>
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">
                  Total: <strong>{formatPieceCount(activeMatch.totalPecas)}</strong> ({activeMatch.linhas}×{activeMatch.colunas})
                </span>
              </div>
            </div>
          </div>

          {/* Center: Progress bar & Timer */}
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 w-36 lg:w-44">
              <div
                className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progresso da montagem"
              >
                <div
                  className="h-full bg-emerald-500 transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>
              <span className="font-mono text-xs font-bold text-slate-700 tabular-nums w-9 text-right">
                {progressPct}%
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white font-mono text-sm sm:text-base font-bold tabular-nums">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span data-testid="jigsaw-hud-timer">
                {formatPuzzleDuration(elapsedSeconds)}
              </span>
            </div>
          </div>

          {/* Right: Sound, Pause, Restart, Exit */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Desativar som' : 'Ativar som'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer transition-colors"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleTogglePause}
              data-testid="jigsaw-pause-btn"
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 whitespace-nowrap cursor-pointer transition-colors"
            >
              {paused ? (
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{paused ? 'RETOMAR' : 'PAUSAR'}</span>
            </button>
            <button
              type="button"
              onClick={handleRestartMatch}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 whitespace-nowrap cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">REINICIAR</span>
            </button>
            <button
              type="button"
              onClick={handleExitMatch}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 whitespace-nowrap cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>SAIR</span>
            </button>
          </div>
        </header>

        {/* Subtle Non-Intrusive Feedback Banner */}
        {feedbackToast && (
          <div
            role="status"
            data-testid="jigsaw-feedback-toast"
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold text-center shrink-0 ${
              feedbackToast.kind === 'error'
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
            }`}
          >
            {feedbackToast.text}
          </div>
        )}

        {/* Center/Upper Area: Interactive Grayscale + Jigsaw Cutout Board */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <JigsawBoardCanvas
            image={loadedImageEl}
            rows={activeMatch.linhas}
            cols={activeMatch.colunas}
            edgeMap={edgeMap}
            placedIds={placedIds}
            selectedPieceId={selectedPieceId}
            confirmMode={confirmMode}
            onToggleConfirmMode={() => setConfirmMode((c) => !c)}
            paused={paused || Boolean(victoryInfo)}
            lastSnapCell={lastSnapCell}
            lastErrorCell={lastErrorCell}
            onCellAttempt={handleCellAttempt}
          />

          {/* Pause Overlay */}
          {paused && !victoryInfo && (
            <div
              data-testid="jigsaw-pause-overlay"
              className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/55 rounded-2xl p-4"
            >
              <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-sm w-full p-6 text-center space-y-4">
                <h3 className="font-display text-2xl font-extrabold text-slate-950">
                  Jogo Pausado
                </h3>
                <p className="text-sm text-slate-600">
                  Cronômetro parado em{' '}
                  <strong className="font-mono text-slate-950 tabular-nums">
                    {formatPuzzleDuration(elapsedSeconds)}
                  </strong>
                  . Suas {formatPieceCount(placedCount)} peças encaixadas estão
                  protegidas.
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    data-testid="jigsaw-resume-btn"
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-display text-sm font-bold cursor-pointer"
                  >
                    RETOMAR MONTAGEM
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartMatch}
                    className="w-full py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    REINICIAR PARTIDA
                  </button>
                  <button
                    type="button"
                    onClick={handleExitMatch}
                    className="w-full py-2.5 rounded-xl text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer"
                  >
                    SALVAR E SAIR PARA O MENU
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Lower Area: Single Horizontal Row of Shuffled Colored Jigsaw Pieces */}
        <JigsawPieceTray
          image={loadedImageEl}
          pieces={activeMatch.pecas}
          rows={activeMatch.linhas}
          cols={activeMatch.colunas}
          edgeMap={edgeMap}
          selectedPieceId={selectedPieceId}
          onSelectPiece={handleSelectPiece}
        />

        {/* Victory Modal */}
        <JigsawVictoryModal
          isOpen={Boolean(victoryInfo)}
          image={loadedImageEl}
          imageUrl={activeMatch.caminhoImagem}
          imageName={activeMatch.imagemNome}
          imageTheme={activeMatch.imagemTema}
          edgeMap={edgeMap}
          elapsedSeconds={victoryInfo?.elapsedSeconds ?? elapsedSeconds}
          rows={activeMatch.linhas}
          cols={activeMatch.colunas}
          difficulty={activeMatch.dificuldade}
          rankingPosition={victoryInfo?.rankingPosition ?? null}
          onPlayAgain={handleRestartMatch}
          onBackToMenu={handleExitMatch}
        />
      </div>
    );
  }

  // ===== SUB-SCREENS (Scrollable Clean Studio Canvas) =====
  return (
    <div className="flex-1 h-full overflow-y-auto bg-[#F6F8FC] px-4 sm:px-6 lg:px-8 py-6">
      {screen === 'gallery' ? (
        <JigsawGalleryPanel
          images={images}
          selectedImageId={selectedImage?.id ?? null}
          onSelectImage={(img) => {
            setSelectedImageId(img.id);
            setScreen('config');
          }}
          onOpenAdmin={() => setScreen('admin')}
          onBack={() => setScreen('home')}
        />
      ) : screen === 'admin' ? (
        <JigsawAdminPanel
          images={images}
          onImagesUpdated={(next) => {
            setImages(next);
            const firstActive = next.find((i) => i.status === 'ativo');
            setSelectedImageId((prev) =>
              prev && next.some((i) => i.id === prev && i.status === 'ativo')
                ? prev
                : firstActive?.id ?? null
            );
          }}
          onBack={() => setScreen('home')}
        />
      ) : screen === 'ranking' ? (
        <JigsawRankingPanel images={images} onBack={() => setScreen('home')} />
      ) : screen === 'config' ? (
        <JigsawConfigPanel
          selectedImage={selectedImage}
          playerName={playerNameInput.trim() || 'Jogador'}
          rows={rows}
          cols={cols}
          starting={startingMatch}
          error={configError}
          onChangeRows={setRows}
          onChangeCols={setCols}
          onSelectPreset={(r, c) => {
            setRows(r);
            setCols(c);
          }}
          onOpenGallery={() => setScreen('gallery')}
          onBack={() => setScreen('home')}
          onStartMatch={() => {
            if (selectedImage) {
              launchMatch(selectedImage, rows, cols);
            }
          }}
        />
      ) : (
        /* ===== HOME / TITLE SCREEN ===== */
        <div className="max-w-6xl mx-auto space-y-6 pb-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Primary Hero & Controls */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-2xs">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <JigsawLogo className="w-14 h-14 shrink-0" />
                  <div>
                    <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 headline-balance">
                      MONTE QUEBRA-CABEÇA
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Encaixe peças coloridas recortadas em formato real de quebra-cabeça
                      sobre a imagem de referência em preto e branco — de 16 até 2.500
                      peças.
                    </p>
                  </div>
                </div>

                {/* Player Name Input & Existing Profile Selector */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                  <label
                    htmlFor="jigsaw-player-name"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-800"
                  >
                    <User className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                    <span>Jogador (digite seu nome ou selecione um perfil)</span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="jigsaw-player-name"
                      type="text"
                      maxLength={40}
                      value={playerNameInput}
                      onChange={(e) => {
                        setPlayerNameInput(e.target.value);
                        setHomeError(null);
                      }}
                      placeholder="Digite seu nome..."
                      className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                    {players.length > 0 && (
                      <select
                        aria-label="Selecionar perfil existente"
                        value={
                          players.some(
                            (p) =>
                              p.nome.toLowerCase() ===
                              playerNameInput.trim().toLowerCase()
                          )
                            ? String(
                                players.find(
                                  (p) =>
                                    p.nome.toLowerCase() ===
                                    playerNameInput.trim().toLowerCase()
                                )?.id ?? ''
                              )
                            : ''
                        }
                        onChange={(e) => {
                          const found = players.find(
                            (p) => p.id === Number(e.target.value)
                          );
                          if (found) {
                            setSelectedPlayerId(found.id);
                            setPlayerNameInput(found.nome);
                            setHomeError(null);
                          }
                        }}
                        className="h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 sm:w-48"
                      >
                        <option value="">Perfis salvos</option>
                        {players.map((p) => (
                          <option key={p.id} value={String(p.id)}>
                            {p.nome}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  {homeError && (
                    <p role="alert" className="text-xs font-semibold text-red-700">
                      {homeError}
                    </p>
                  )}
                </div>
              </div>

              {/* 5 Requested Primary Navigation Buttons */}
              <div className="space-y-3">
                <button
                  type="button"
                  data-start="true"
                  data-testid="jigsaw-home-play-btn"
                  onClick={handleOpenConfig}
                  disabled={loadingInitial || activeImages.length === 0}
                  className="w-full py-4 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-display text-lg font-extrabold inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  <span>JOGAR</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setScreen('gallery')}
                    className="py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-indigo-300 text-slate-900 font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Images className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                    <span>GALERIA DE IMAGENS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('admin')}
                    className="py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-emerald-400 text-slate-900 font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>CADASTRAR IMAGEM</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('ranking')}
                    className="py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-amber-400 text-slate-900 font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                    <span>RANKING</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRulesOpen(true)}
                    className="py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-900 font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                    <span>REGRAS DO JOGO</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Right: Featured Selected Image + Best Players Leaderboard */}
            <aside className="lg:col-span-5 flex flex-col gap-5">
              {/* Featured Puzzle Preview */}
              {selectedImage && (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  <div className="aspect-[16/10] w-full bg-slate-100 relative overflow-hidden">
                    <img
                      src={selectedImage.caminhoMiniatura || selectedImage.caminhoImagem}
                      alt={selectedImage.nome}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-4 text-white flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-200">
                          Imagem selecionada · {selectedImage.tema}
                        </p>
                        <h2 className="font-display text-base font-bold truncate">
                          {selectedImage.nome}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setScreen('gallery')}
                        className="px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-900 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Trocar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Top Players & Best Times */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex-1 flex flex-col justify-between gap-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-slate-950 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
                    <span>Melhores Jogadores</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setScreen('ranking')}
                    className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Ver ranking completo
                  </button>
                </div>

                {topRanking.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    Ainda não há tempos registrados. Conclua seu primeiro quebra-cabeça
                    para inaugurar o pódio!
                  </p>
                ) : (
                  <ol className="divide-y divide-slate-100">
                    {topRanking.map((entry) => (
                      <li
                        key={entry.partidaId}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono font-extrabold text-slate-500 tabular-nums w-5">
                            {entry.posicao}º
                          </span>
                          <div className="min-w-0">
                            <span className="block font-semibold text-slate-900 truncate">
                              {entry.jogadorNome}
                            </span>
                            <span className="block text-[11px] text-slate-500 truncate">
                              {entry.imagemNome} · {entry.linhas}×{entry.colunas}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-indigo-700 tabular-nums shrink-0">
                          {formatPuzzleDuration(entry.tempoSegundos)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </aside>
          </div>

          {/* Interrupted / Resumable Matches */}
          {resumableMatches.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950">
                Continuar Partida Salva
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {resumableMatches.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className="border border-slate-200 rounded-xl p-3 flex items-center gap-3 bg-slate-50/70"
                  >
                    <img
                      src={m.caminhoMiniatura || m.caminhoImagem}
                      alt={m.imagemNome}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-sm font-bold text-slate-950 truncate">
                        {m.imagemNome}
                      </p>
                      <p className="text-[11px] text-slate-600 tabular-nums">
                        {m.jogadorNome} · {m.pecasEncaixadas}/{m.totalPecas} peças ·{' '}
                        {formatPuzzleDuration(m.tempoSegundos)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResumeMatch(m)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Retomar
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <JigsawRulesModal isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}

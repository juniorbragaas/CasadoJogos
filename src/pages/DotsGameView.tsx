import { useEffect, useState } from 'react';
import {
  BookOpen,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  DOTS_PLAYER_COLORS,
  DOTS_THEMES,
} from '../types/dotsTypes';
import { formatDotsBoardSize } from '../utils/dotsEngine';
import { useDotsGame } from '../hooks/useDotsGame';
import { DotsBoard } from '../components/dots/DotsBoard';
import { DotsAvatarIcon, DotsLogoLockup } from '../components/dots/DotsIcons';
import {
  DotsPauseModal,
  DotsRulesContent,
  DotsSettingsPanel,
  DotsVictoryModal,
} from '../components/dots/DotsModals';
import { DotsSetupScreen } from '../components/dots/DotsSetupScreen';
import { DotsRankingScreen } from '../components/dots/DotsRankingScreen';

const DOTS_HERO_IMAGE =
  '/src/assets/images/dots_battle_hero_art_1795989123570.jpg';

export function DotsGameView() {
  const {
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
  } = useDotsGame();

  const [inMatchRulesOpen, setInMatchRulesOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'restart' | 'end' | null>(
    null
  );
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const theme = DOTS_THEMES[settings.themeId];

  // Keyboard shortcuts during gameplay (Escape or P to toggle Pause)
  useEffect(() => {
    if (screen !== 'playing' || !gameState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (inMatchRulesOpen && e.key === 'Escape') {
        setInMatchRulesOpen(false);
        return;
      }
      if (gameState.status !== 'finished' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) {
        togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, gameState, inMatchRulesOpen, togglePause]);

  /* ------------------------------------------------------------------------ */
  /* 1. MAIN MENU SCREEN                                                      */
  /* ------------------------------------------------------------------------ */
  if (screen === 'menu') {
    const canContinue = Boolean(savedSession && savedSession.status !== 'finished');

    return (
      <div
        data-testid="dots-menu-screen"
        className="w-full h-full overflow-y-auto bg-[#09111F] text-white"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 min-h-full flex flex-col justify-center">
          <div className="relative rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl bg-[#0D1729] min-h-[480px] sm:min-h-[540px] flex items-center">
            {/* Hero Background Artwork */}
            {!heroImgFailed ? (
              <img
                src={DOTS_HERO_IMAGE}
                alt="Tabuleiro tático de Dots com conexões azuis e vermelhas e figuras premiadas"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-right opacity-90"
              />
            ) : (
              <div
                className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950"
                aria-hidden="true"
              />
            )}

            {/* Measured dark contrast scrim over left negative space */}
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#09111F] via-[#09111F]/92 sm:via-[#09111F]/80 to-[#09111F]/25"
              aria-hidden="true"
            />

            {/* Foreground Left Lockup & Actions */}
            <div className="relative z-10 w-full max-w-xl p-6 sm:p-10 lg:p-12 space-y-7">
              <DotsLogoLockup dark />

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-md">
                Ligue pontos, feche quadrados e dispute território em partidas
                para 2 jogadores com estrelas, diamantes, troféus e quadrados
                surpresa cheios de reviravoltas.
              </p>

              {/* Primary + Menu Buttons */}
              <div className="flex flex-col gap-3 max-w-md">
                <button
                  type="button"
                  data-start="true"
                  data-testid="dots-menu-new-game-btn"
                  onClick={() => setScreen('setup')}
                  className="w-full py-3.5 px-6 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-display text-base font-black tracking-wide inline-flex items-center justify-center gap-2.5 shadow-lg transition-colors cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  NOVA PARTIDA
                </button>

                {canContinue && savedSession && (
                  <button
                    type="button"
                    data-testid="dots-menu-continue-btn"
                    onClick={resumeSavedMatch}
                    className="w-full py-3 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-display text-sm font-bold inline-flex items-center justify-between gap-2 shadow-md transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      CONTINUAR PARTIDA
                    </span>
                    <span className="font-mono text-xs text-emerald-100 tabular-nums">
                      {formatDotsBoardSize(savedSession.board)} ·{' '}
                      {savedSession.capturedSquares}/{savedSession.totalSquares}
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    data-testid="dots-menu-ranking-btn"
                    onClick={() => setScreen('ranking')}
                    className="py-2.5 px-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs sm:text-[13px] font-bold inline-flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trophy className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <span>RANKING</span>
                  </button>

                  <button
                    type="button"
                    data-testid="dots-menu-rules-btn"
                    onClick={() => setScreen('rules')}
                    className="py-2.5 px-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs sm:text-[13px] font-bold inline-flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4 text-sky-400" aria-hidden="true" />
                    <span>COMO JOGAR</span>
                  </button>

                  <button
                    type="button"
                    data-testid="dots-menu-settings-btn"
                    onClick={() => setScreen('settings')}
                    className="py-2.5 px-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs sm:text-[13px] font-bold inline-flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Settings className="w-4 h-4 text-slate-300" aria-hidden="true" />
                    <span>CONFIG.</span>
                  </button>
                </div>
              </div>

              {/* Quiet single-line metadata */}
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                <span>2 Jogadores locais</span>
                <span aria-hidden="true">·</span>
                <span>10×10 até Personalizado</span>
                <span aria-hidden="true">·</span>
                <span>5 Poderes Surpresa</span>
                {ranking.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {ranking.length} pontuações no ranking
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 2. SECONDARY SCREENS (SETUP / RANKING / RULES / SETTINGS)                */
  /* ------------------------------------------------------------------------ */
  if (screen === 'setup') {
    return (
      <div className="w-full h-full overflow-y-auto bg-slate-100 px-4 sm:px-6 py-3 sm:py-4">
        <DotsSetupScreen
          onStartMatch={startNewMatch}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'ranking') {
    return (
      <div className="w-full h-full overflow-y-auto bg-slate-100 px-4 sm:px-6 py-5 sm:py-8">
        <DotsRankingScreen
          records={ranking}
          onClearRanking={handleClearRanking}
          onBack={() => setScreen('menu')}
          onStartNewMatch={() => setScreen('setup')}
        />
      </div>
    );
  }

  if (screen === 'rules') {
    return (
      <div className="w-full h-full overflow-y-auto bg-slate-100 px-4 sm:px-6 py-5 sm:py-8">
        <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <DotsRulesContent />
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setScreen('menu')}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer"
            >
              Voltar ao Menu
            </button>
            <button
              type="button"
              onClick={() => setScreen('setup')}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
            >
              Nova Partida
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'settings') {
    return (
      <div className="w-full h-full overflow-y-auto bg-slate-100 px-4 sm:px-6 py-5 sm:py-8">
        <DotsSettingsPanel
          settings={settings}
          onUpdate={updateSettings}
          onBack={() => setScreen('menu')}
        />
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 3. ACTIVE GAMEPLAY ARENA                                                 */
  /* ------------------------------------------------------------------------ */
  if (!gameState) {
    return null;
  }

  const p1 = gameState.players[1];
  const p2 = gameState.players[2];
  const activePlayer = gameState.players[gameState.currentTurn];
  const activeColors = DOTS_PLAYER_COLORS[gameState.currentTurn];
  const progressPct =
    gameState.totalSquares > 0
      ? Math.round((gameState.capturedSquares / gameState.totalSquares) * 100)
      : 0;

  return (
    <div
      data-testid="dots-arena-screen"
      className="w-full h-full flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.shellBg, color: theme.textPrimary }}
    >
      {/* Match Header: Player 1 (Blue) | Turn Banner | Player 2 (Red) */}
      <div
        className="shrink-0 border-b px-2.5 sm:px-6 py-2"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-12 gap-2 items-center">
          {/* Player 1 Card (Blue) */}
          <div
            data-testid="dots-hud-p1"
            className="col-span-1 md:col-span-4 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 border flex items-center justify-between gap-1.5 sm:gap-2 transition-all"
            style={{
              borderColor:
                gameState.currentTurn === 1
                  ? DOTS_PLAYER_COLORS[1].solid
                  : theme.surfaceBorder,
              backgroundColor:
                gameState.currentTurn === 1
                  ? DOTS_PLAYER_COLORS[1].soft
                  : 'transparent',
              boxShadow:
                gameState.currentTurn === 1
                  ? '0 0 0 2px rgba(37, 99, 235, 0.2)'
                  : 'none',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <DotsAvatarIcon avatar={p1.avatar} color="#FFFFFF" size={18} />
              </span>
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-black truncate">
                  {p1.name}
                </div>
                <div
                  className="text-[10px] sm:text-[11px] font-medium tabular-nums truncate"
                  style={{ color: theme.textSecondary }}
                >
                  {p1.squaresCount}{' '}
                  {p1.squaresCount === 1 ? 'quad.' : 'quads.'}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div
                data-testid="dots-score-p1"
                className="font-mono text-lg sm:text-2xl font-black tabular-nums text-blue-600 leading-none"
              >
                {p1.score}
              </div>
              <div
                className="text-[9px] sm:text-[10px] font-bold uppercase mt-0.5"
                style={{ color: theme.textSecondary }}
              >
                pts
              </div>
            </div>
          </div>

          {/* Center Turn Banner */}
          <div className="col-span-2 md:col-span-4 order-first md:order-none text-center px-1 flex flex-row md:flex-col items-center justify-between md:justify-center gap-1.5 md:gap-1">
            <div
              data-testid="dots-turn-indicator"
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-1 sm:py-1.5 rounded-xl font-display text-[11px] sm:text-sm font-black tracking-wide text-white shadow-xs max-w-full"
              style={{ backgroundColor: activeColors.solid }}
            >
              <DotsAvatarIcon
                avatar={activePlayer.avatar}
                color="#FFFFFF"
                size={15}
                className="shrink-0"
              />
              <span className="truncate">
                VEZ DE JOGAR: {activePlayer.name.toUpperCase()}
              </span>
            </div>

            <div
              className="flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-medium tabular-nums shrink-0"
              style={{ color: theme.textSecondary }}
            >
              <span>{formatDotsBoardSize(gameState.board)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {gameState.capturedSquares}/{gameState.totalSquares} ({progressPct}%)
              </span>
              {gameState.extraMovesRemaining > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    data-testid="dots-extra-moves-badge"
                    className="font-bold text-violet-600 inline-flex items-center gap-0.5"
                  >
                    <Sparkles className="w-3 h-3" aria-hidden="true" />+
                    {gameState.extraMovesRemaining}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Player 2 Card (Red) */}
          <div
            data-testid="dots-hud-p2"
            className="col-span-1 md:col-span-4 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 border flex items-center justify-between gap-1.5 sm:gap-2 transition-all"
            style={{
              borderColor:
                gameState.currentTurn === 2
                  ? DOTS_PLAYER_COLORS[2].solid
                  : theme.surfaceBorder,
              backgroundColor:
                gameState.currentTurn === 2
                  ? DOTS_PLAYER_COLORS[2].soft
                  : 'transparent',
              boxShadow:
                gameState.currentTurn === 2
                  ? '0 0 0 2px rgba(220, 38, 38, 0.2)'
                  : 'none',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0">
                <DotsAvatarIcon avatar={p2.avatar} color="#FFFFFF" size={18} />
              </span>
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-black truncate">
                  {p2.name}
                </div>
                <div
                  className="text-[10px] sm:text-[11px] font-medium tabular-nums truncate"
                  style={{ color: theme.textSecondary }}
                >
                  {p2.squaresCount}{' '}
                  {p2.squaresCount === 1 ? 'quad.' : 'quads.'}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div
                data-testid="dots-score-p2"
                className="font-mono text-lg sm:text-2xl font-black tabular-nums text-red-600 leading-none"
              >
                {p2.score}
              </div>
              <div
                className="text-[9px] sm:text-[10px] font-bold uppercase mt-0.5"
                style={{ color: theme.textSecondary }}
              >
                pts
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Non-blocking Mystery Power / Effect Toast Banner */}
      {fx.banner && (
        <div className="shrink-0 px-3 pt-2">
          <div
            data-testid="dots-power-banner"
            className={`max-w-2xl mx-auto rounded-xl px-4 py-2 border flex items-center justify-between gap-3 text-xs sm:text-sm shadow-xs ${
              fx.banner.tone === 'negative'
                ? 'bg-rose-600 border-rose-700 text-white'
                : fx.banner.tone === 'gold'
                  ? 'bg-amber-400 border-amber-500 text-amber-950'
                  : 'bg-violet-600 border-violet-700 text-white'
            }`}
          >
            <div className="min-w-0">
              <strong className="font-display font-black">
                {fx.banner.title}
              </strong>{' '}
              <span className="opacity-95">{fx.banner.description}</span>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Fechar aviso de poder"
              className="p-1 rounded-lg hover:bg-black/10 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Central Board Area */}
      <div className="flex-1 min-h-0 px-3 sm:px-6 py-2.5 flex flex-col">
        <DotsBoard
          state={gameState}
          settings={settings}
          fx={fx}
          onDrawEdge={handleDrawEdge}
          onReclaimSquare={handleReclaimSquare}
        />
      </div>

      {/* Match Footer Actions: PAUSAR, REINICIAR, ENCERRAR PARTIDA, REGRAS DO JOGO */}
      <div
        className="shrink-0 border-t px-2 sm:px-6 py-1.5 sm:py-2"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-1.5 sm:gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="dots-btn-pause"
              onClick={togglePause}
              className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={{
                borderColor: theme.surfaceBorder,
                color: theme.textPrimary,
              }}
            >
              <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              PAUSAR
            </button>

            {confirmAction === 'restart' ? (
              <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-[11px] sm:text-xs font-semibold whitespace-nowrap">
                <span>Reiniciar?</span>
                <button
                  type="button"
                  onClick={() => {
                    restartCurrentMatch();
                    setConfirmAction(null);
                  }}
                  className="px-2 py-0.5 rounded-md bg-amber-600 text-white font-bold cursor-pointer"
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-slate-700 cursor-pointer"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="dots-btn-restart"
                onClick={() => setConfirmAction('restart')}
                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: theme.surfaceBorder,
                  color: theme.textPrimary,
                }}
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                REINICIAR
              </button>
            )}

            {confirmAction === 'end' ? (
              <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-[11px] sm:text-xs font-semibold whitespace-nowrap">
                <span>Encerrar?</span>
                <button
                  type="button"
                  onClick={() => {
                    endMatchAndGoToMenu();
                    setConfirmAction(null);
                  }}
                  className="px-2 py-0.5 rounded-md bg-rose-600 text-white font-bold cursor-pointer"
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="px-2 py-0.5 rounded-md bg-white border border-rose-200 text-slate-700 cursor-pointer"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="dots-btn-end"
                onClick={() => setConfirmAction('end')}
                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-rose-300/80 text-[11px] sm:text-xs font-bold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">ENCERRAR</span>
                <span className="hidden sm:inline">ENCERRAR PARTIDA</span>
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid="dots-btn-rules"
            onClick={() => setInMatchRulesOpen(true)}
            className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">REGRAS</span>
            <span className="hidden sm:inline">REGRAS DO JOGO</span>
          </button>
        </div>
      </div>

      {/* Pause Modal */}
      {gameState.status === 'paused' && (
        <DotsPauseModal
          onResume={togglePause}
          onRestart={restartCurrentMatch}
          onOpenMenu={leaveToMenuKeepingSession}
        />
      )}

      {/* Victory / Draw Celebration Modal */}
      {gameState.status === 'finished' && (
        <DotsVictoryModal
          state={gameState}
          animationsEnabled={settings.animationsEnabled}
          onPlayAgain={restartCurrentMatch}
          onOpenRanking={() => setScreen('ranking')}
          onReturnMenu={endMatchAndGoToMenu}
        />
      )}

      {/* In-Match Rules Quick Modal */}
      {inMatchRulesOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Regras do jogo Dots"
        >
          <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-white rounded-3xl border border-slate-200 shadow-2xl p-6">
            <DotsRulesContent onClose={() => setInMatchRulesOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

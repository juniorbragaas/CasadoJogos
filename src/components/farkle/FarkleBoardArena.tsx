import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Dices,
  Flag,
  History,
  Layers,
  Settings2,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  FarkleCombination,
  FarkleCustomCard,
  FarkleDiceDisplayMode,
  FarkleDieState,
  FarkleMatchState,
  isSixOnesPenalty,
  isStraightOneToSix,
} from '../../utils/farkleEngine';
import { FarkleDie3D } from './FarkleDie3D';

type InBoardDrawer = 'combos' | 'history' | null;

interface FarkleBoardArenaProps {
  match: FarkleMatchState;
  displayDice: readonly FarkleDieState[];
  displayMode: FarkleDiceDisplayMode;
  customCards: readonly FarkleCustomCard[];
  isRolling: boolean;
  rollDurationSec: number;
  rollSecondsLeft: number;
  spinCycle: number;
  soundEnabled: boolean;
  busy: boolean;
  onToggleSound: () => void;
  onChangeDisplayMode: (mode: FarkleDiceDisplayMode) => void;
  onRollDice: () => void;
  onFinishMatch: () => void;
  onOpenSetup: () => void;
}

export function FarkleBoardArena({
  match,
  displayDice,
  displayMode,
  customCards,
  isRolling,
  rollDurationSec,
  rollSecondsLeft,
  spinCycle,
  soundEnabled,
  busy,
  onToggleSound,
  onChangeDisplayMode,
  onRollDice,
  onFinishMatch,
  onOpenSetup,
}: FarkleBoardArenaProps) {
  const [openDrawer, setOpenDrawer] = useState<InBoardDrawer>(null);

  // Close floating drawer on Escape key
  useEffect(() => {
    if (!openDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDrawer(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openDrawer]);

  const activePlayer =
    match.players[match.currentPlayerIndex] ?? match.players[0];

  const hasRolledAtLeastOnce = match.rollHistory.length > 0;
  const lastEventType = !isRolling && hasRolledAtLeastOnce ? match.lastEventType : null;
  const sixOnesNow =
    !isRolling && hasRolledAtLeastOnce && isSixOnesPenalty(displayDice);
  const straightSwapNow =
    !isRolling && hasRolledAtLeastOnce && isStraightOneToSix(displayDice);

  const autoSelectedSet = new Set(
    !isRolling && hasRolledAtLeastOnce ? (match.lastAutoSelectedIndices ?? []) : []
  );

  const latestCombinations: readonly FarkleCombination[] =
    !isRolling && hasRolledAtLeastOnce ? (match.lastAutoCombinations ?? []) : [];

  const canRoll = !busy && !isRolling && match.status === 'active';
  const canFinishMatch = !busy && !isRolling && match.status === 'active';

  const rollProgressPct =
    isRolling && rollDurationSec > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((rollDurationSec - rollSecondsLeft) / rollDurationSec) * 100
          )
        )
      : 0;

  const getCardNameForFace = (faceVal: number) => {
    if (displayMode !== 'custom') return `Face ${faceVal}`;
    const card = customCards.find((c) => c.faceValue === faceVal);
    return card?.name ? `${card.name} (${faceVal})` : `Face ${faceVal}`;
  };

  return (
    <section
      data-testid="farkle-fullscreen-board"
      aria-label="Tabuleiro do Farkle Imagens"
      className="relative w-full h-full flex-1 flex flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,#12513F_0%,#072A21_68%,#041C16_100%)] text-white"
    >
      {/* 1. Top Strip INSIDE the Board: Active Player + In-Board Icons (Combinações & Histórico) + Utilities */}
      <header className="relative z-20 px-3 sm:px-6 py-2.5 border-b border-white/12 bg-black/20 backdrop-blur-xs flex items-center justify-between gap-2 sm:gap-4 shrink-0">
        {/* Active Turn Indicator */}
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg shrink-0 border border-white/30 flex items-center justify-center font-display text-xs font-bold text-white overflow-hidden shadow-xs"
            style={{ backgroundColor: activePlayer.color }}
            aria-hidden="true"
          >
            {activePlayer.avatarUrl ? (
              <img
                src={activePlayer.avatarUrl}
                alt={activePlayer.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              activePlayer.name.slice(0, 2).toUpperCase()
            )}
          </span>
          <div className="min-w-0">
            <p
              data-testid="farkle-active-turn-label"
              className="font-display text-sm sm:text-base font-bold text-white truncate leading-tight"
            >
              Vez de {activePlayer.name}
            </p>
            <p className="text-[11px] text-emerald-100/75 tabular-nums truncate">
              {match.roundLimit !== null
                ? `Rodada ${match.currentRound} de ${match.roundLimit}`
                : `Rodada ${match.currentRound} · Partida livre`}
            </p>
          </div>
        </div>

        {/* Right Controls: In-Board Icons for Combinações & Histórico + Mode/Sound/Config */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Icon 1: Combinações Identificadas */}
          <button
            type="button"
            data-testid="farkle-board-combos-icon"
            aria-label="Ver combinações identificadas"
            aria-expanded={openDrawer === 'combos'}
            onClick={() =>
              setOpenDrawer((prev) => (prev === 'combos' ? null : 'combos'))
            }
            className={`relative h-9 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              openDrawer === 'combos'
                ? 'bg-amber-400 border-amber-300 text-slate-950'
                : 'bg-white/10 hover:bg-white/18 border-white/20 text-white'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Combinações</span>
            <span
              className={`min-w-5 h-5 px-1 rounded-md font-mono text-[11px] font-bold flex items-center justify-center tabular-nums ${
                openDrawer === 'combos'
                  ? 'bg-slate-950/15 text-slate-950'
                  : 'bg-black/30 text-amber-300'
              }`}
            >
              {latestCombinations.length}
            </span>
          </button>

          {/* Icon 2: Histórico de Lançamentos */}
          <button
            type="button"
            data-testid="farkle-board-history-icon"
            aria-label="Ver histórico de lançamentos"
            aria-expanded={openDrawer === 'history'}
            onClick={() =>
              setOpenDrawer((prev) => (prev === 'history' ? null : 'history'))
            }
            className={`relative h-9 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              openDrawer === 'history'
                ? 'bg-amber-400 border-amber-300 text-slate-950'
                : 'bg-white/10 hover:bg-white/18 border-white/20 text-white'
            }`}
          >
            <History className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Histórico</span>
            <span
              className={`min-w-5 h-5 px-1 rounded-md font-mono text-[11px] font-bold flex items-center justify-center tabular-nums ${
                openDrawer === 'history'
                  ? 'bg-slate-950/15 text-slate-950'
                  : 'bg-black/30 text-emerald-200'
              }`}
            >
              {match.rollHistory.length}
            </span>
          </button>

          {/* Numeric / Custom Cards Toggle */}
          <div className="hidden sm:inline-flex rounded-xl bg-black/30 p-0.5 border border-white/15">
            <button
              type="button"
              onClick={() => onChangeDisplayMode('numeric')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                displayMode === 'numeric'
                  ? 'bg-white text-slate-950'
                  : 'text-emerald-100/80 hover:text-white'
              }`}
            >
              Números
            </button>
            <button
              type="button"
              onClick={() => onChangeDisplayMode('custom')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                displayMode === 'custom'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-emerald-100/80 hover:text-white'
              }`}
            >
              Cartas
            </button>
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={
              soundEnabled
                ? 'Silenciar efeitos sonoros'
                : 'Ativar efeitos sonoros'
            }
            className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-emerald-100 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Back to Setup/Config Icon */}
          <button
            type="button"
            data-testid="farkle-board-config-icon"
            onClick={onOpenSetup}
            aria-label="Voltar para cadastro e configurações"
            className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-emerald-100 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Settings2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* 2. Center Full-Area 3D Dice Tabletop Stage */}
      <div className="relative z-10 flex-1 min-h-0 overflow-hidden px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-center gap-3 sm:gap-5">
        {/* Rolling Countdown OR Last Auto-Turn Result Banner */}
        <div className="w-full max-w-2xl min-h-[44px] flex items-center justify-center">
          {isRolling ? (
            <div
              data-testid="farkle-rolling-timer"
              className="w-full max-w-md space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-amber-200 tabular-nums">
                <span>Girando os 6 dados em 3D...</span>
                <span className="font-mono">{rollSecondsLeft.toFixed(1)}s</span>
              </div>
              <div className="w-full h-2 rounded-full bg-black/35 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-amber-400 transition-[width] duration-100 ease-linear"
                  style={{ width: `${rollProgressPct}%` }}
                />
              </div>
            </div>
          ) : lastEventType === 'six_ones' ? (
            <div
              role="alert"
              data-testid="farkle-penalty-banner"
              className="w-full rounded-2xl bg-rose-600/90 border border-rose-300/60 px-4 py-2.5 text-white flex items-center justify-center gap-2.5 shadow-lg text-center"
            >
              <AlertTriangle
                className="w-5 h-5 shrink-0 text-amber-200"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-semibold leading-snug">
                {match.lastEventSummary ?? match.lastPenaltyMessage}
              </p>
            </div>
          ) : lastEventType === 'straight_swap' ? (
            <div
              role="status"
              data-testid="farkle-swap-banner"
              className="w-full rounded-2xl bg-violet-600/90 border border-violet-300/60 px-4 py-2.5 text-white flex items-center justify-center gap-2.5 shadow-lg text-center"
            >
              <ArrowLeftRight
                className="w-5 h-5 shrink-0 text-amber-200"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-semibold leading-snug">
                {match.lastEventSummary}
              </p>
            </div>
          ) : match.lastEventSummary ? (
            <div
              role="status"
              data-testid="farkle-auto-result-banner"
              className="w-full rounded-2xl bg-black/25 border border-emerald-300/25 px-4 py-2 text-emerald-50 flex items-center justify-center gap-2 text-center"
            >
              <Sparkles
                className="w-4 h-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-medium leading-snug">
                {match.lastEventSummary}
              </p>
            </div>
          ) : (
            <p
              data-testid="farkle-guidance-text"
              className="text-xs sm:text-sm font-medium text-emerald-100/85 text-center"
            >
              Clique em <strong>LANÇAR DADOS</strong> — as combinações são selecionadas e somadas automaticamente ao placar!
            </p>
          )}
        </div>

        {/* 6 Prominent 3D Dice Grid (stays put after each turn without reshuffling) */}
        <div
          data-testid="farkle-dice-grid"
          className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-7 lg:gap-9 place-items-center scale-[0.88] sm:scale-100 lg:scale-110 transition-transform"
        >
          {displayDice.map((die) => (
            <FarkleDie3D
              key={die.index}
              die={die}
              displayMode={displayMode}
              customCards={customCards}
              isRolling={isRolling}
              rollDurationSec={rollDurationSec}
              spinCycle={spinCycle}
              isSelected={autoSelectedSet.has(die.index)}
              isAvailableInCombo={autoSelectedSet.has(die.index)}
              isPenaltySixOnes={sixOnesNow}
              isStraightSwap={straightSwapNow}
              canSelect={false}
            />
          ))}
        </div>

        {/* Floating In-Board Overlay Popover: Combinações Identificadas OR Histórico de Lançamentos */}
        {openDrawer && (
          <div
            role="dialog"
            aria-label={
              openDrawer === 'combos'
                ? 'Combinações Identificadas'
                : 'Histórico de Lançamentos'
            }
            data-testid={
              openDrawer === 'combos'
                ? 'farkle-combos-popover'
                : 'farkle-history-popover'
            }
            className="absolute top-3 right-3 sm:right-6 z-30 w-[calc(100%-1.5rem)] sm:w-96 max-h-[calc(100%-1.5rem)] rounded-2xl bg-[#07211A]/95 border border-white/20 backdrop-blur-md shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-white/12 flex items-center justify-between gap-2 bg-black/25">
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                {openDrawer === 'combos' ? (
                  <>
                    <Layers
                      className="w-4 h-4 text-amber-300"
                      aria-hidden="true"
                    />
                    <span>Combinações Identificadas</span>
                  </>
                ) : (
                  <>
                    <History
                      className="w-4 h-4 text-emerald-300"
                      aria-hidden="true"
                    />
                    <span>Histórico de Lançamentos ({match.rollHistory.length})</span>
                  </>
                )}
              </h2>
              <button
                type="button"
                aria-label="Fechar painel"
                onClick={() => setOpenDrawer(null)}
                className="p-1.5 rounded-lg text-emerald-100/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
              {openDrawer === 'combos' ? (
                !hasRolledAtLeastOnce ? (
                  <p className="text-xs text-emerald-100/75">
                    Lance os dados para identificar automaticamente as combinações de 2 a 6 faces iguais.
                  </p>
                ) : lastEventType === 'six_ones' ? (
                  <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 p-3 text-xs text-rose-100 space-y-1">
                    <p className="font-bold text-rose-200">
                      Penalidade 6×1 — Placar Total Zerado
                    </p>
                    <p>{match.lastEventSummary}</p>
                  </div>
                ) : lastEventType === 'straight_swap' ? (
                  <div className="rounded-xl bg-violet-500/20 border border-violet-400/40 p-3 text-xs text-violet-100 space-y-1">
                    <p className="font-bold text-violet-200">
                      Sequência 1-2-3-4-5-6 — Placares Invertidos
                    </p>
                    <p>{match.lastEventSummary}</p>
                  </div>
                ) : latestCombinations.length === 0 ? (
                  <p className="text-xs text-emerald-100/75">
                    Nenhuma combinação encontrada no último lançamento.
                  </p>
                ) : (
                  <>
                    <p className="text-[11px] font-semibold text-emerald-200/80">
                      Última jogada · {match.lastTurnPlayerName} (+
                      {match.lastTurnPoints ?? 0} pts)
                    </p>
                    <ul
                      data-testid="farkle-detected-combos"
                      className="space-y-2"
                    >
                      {latestCombinations.map((combo) => {
                        const customCard = customCards.find(
                          (c) => c.faceValue === combo.faceValue
                        );
                        return (
                          <li
                            key={combo.id}
                            className="p-2.5 rounded-xl bg-white/8 border border-white/15 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {displayMode === 'custom' && customCard?.imageUrl ? (
                                <img
                                  src={customCard.imageUrl}
                                  alt={customCard.name}
                                  referrerPolicy="no-referrer"
                                  className="w-9 h-9 rounded-lg object-cover border border-white/20 shrink-0"
                                />
                              ) : (
                                <span className="w-9 h-9 rounded-lg bg-amber-400 text-slate-950 font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
                                  {combo.faceValue}
                                </span>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">
                                  {combo.count}× {getCardNameForFace(combo.faceValue)}
                                </p>
                                <p className="text-[11px] font-mono text-emerald-100/75 tabular-nums">
                                  {combo.faceValue} × {combo.count} = {combo.points} pts
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold px-2 py-1 rounded-lg bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 tabular-nums shrink-0">
                              +{combo.points}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )
              ) : match.rollHistory.length === 0 ? (
                <p className="text-xs text-emerald-100/75">
                  Nenhum lançamento registrado nesta partida ainda.
                </p>
              ) : (
                <ul data-testid="farkle-roll-history" className="space-y-2">
                  {match.rollHistory.map((entry) => (
                    <li
                      key={entry.id}
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        entry.isSixOnesPenalty
                          ? 'bg-rose-500/20 border-rose-400/40 text-rose-100'
                          : entry.isStraightSwap
                            ? 'bg-violet-500/20 border-violet-400/40 text-violet-100'
                            : 'bg-white/8 border-white/15 text-emerald-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">
                          R{entry.roundNumber} · {entry.playerName}
                        </span>
                        <span
                          className={`font-mono font-bold tabular-nums shrink-0 ${
                            entry.isSixOnesPenalty
                              ? 'text-rose-200'
                              : entry.isStraightSwap
                                ? 'text-violet-200'
                                : entry.pointsEarned > 0
                                  ? 'text-amber-300'
                                  : 'text-emerald-100/60'
                          }`}
                        >
                          {entry.isSixOnesPenalty
                            ? '6×1 · Zerado'
                            : entry.isStraightSwap
                              ? '1-6 · Invertido'
                              : `+${entry.pointsEarned} pts`}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-emerald-100/75 mt-0.5 tabular-nums">
                        Dados: [{entry.allDiceValues.join(', ')}]
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Bottom Bar INSIDE the Board: LANÇAR DADOS + PLACAR DO JOGO (in place of removed buttons) + FINALIZAR PARTIDA */}
      <footer className="relative z-20 px-3 sm:px-6 py-2.5 sm:py-3 border-t border-white/15 bg-black/30 backdrop-blur-sm shrink-0">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-4">
          {/* Primary Roll Action (desktop left; mobile bottom-left) */}
          <div className="order-2 lg:order-1 flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="farkle-btn-roll"
              disabled={!canRoll}
              onClick={onRollDice}
              className="flex-1 lg:flex-none h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-white/10 disabled:text-white/35 text-slate-950 font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed shadow-md"
            >
              <Dices className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>LANÇAR DADOS</span>
            </button>

            {/* Mobile-only Finish Button beside Roll */}
            <button
              type="button"
              data-testid="farkle-btn-finish-mobile"
              disabled={!canFinishMatch}
              onClick={onFinishMatch}
              className="lg:hidden h-11 px-3.5 rounded-xl bg-rose-600/85 hover:bg-rose-500 disabled:bg-white/10 disabled:text-white/35 text-white font-display text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>FINALIZAR</span>
            </button>
          </div>

          {/* Center Scoreboard — PLACAR DO JOGO (replaces Selecionar Combinações, Continuar & Encerrar Vez) */}
          <div
            data-testid="farkle-board-scoreboard"
            aria-label="Placar do jogo"
            className="order-1 lg:order-2 flex-1 min-w-0 flex items-center justify-start lg:justify-center gap-2 overflow-x-auto py-0.5"
          >
            <div className="hidden xl:flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-200/75 mr-1 shrink-0">
              <Trophy className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Placar</span>
            </div>

            {match.players.map((player, idx) => {
              const isCurrent = idx === match.currentPlayerIndex;
              return (
                <div
                  key={player.id}
                  data-testid={`farkle-arena-player-${idx}`}
                  data-active-player={isCurrent ? 'true' : 'false'}
                  className={`flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-xl border transition-all shrink-0 min-w-[132px] sm:min-w-[152px] ${
                    isCurrent
                      ? 'bg-white/16 border-amber-300/85 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                      : 'bg-white/6 border-white/15 opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white font-display text-[11px] font-bold shrink-0 overflow-hidden border border-white/25"
                      style={{ backgroundColor: player.color }}
                    >
                      {player.avatarUrl ? (
                        <img
                          src={player.avatarUrl}
                          alt={player.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        player.name.slice(0, 2).toUpperCase()
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-white truncate max-w-[82px]">
                        {player.name}
                      </p>
                      <p className="text-[10px] text-emerald-100/75 tabular-nums leading-none mt-0.5">
                        {isCurrent ? 'Sua vez' : `${player.roundsPlayed}R`}
                        {match.roundLimit !== null
                          ? ` · ${player.roundsPlayed}/${match.roundLimit}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-1">
                    <p
                      data-testid={`farkle-arena-player-score-${idx}`}
                      className="font-mono text-base sm:text-lg font-bold text-amber-300 leading-none tabular-nums"
                    >
                      {player.score}
                    </p>
                    <p className="text-[9px] font-semibold text-emerald-100/65 uppercase">
                      pts
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Finish Match Button (right) */}
          <div className="hidden lg:flex order-3 items-center shrink-0">
            <button
              type="button"
              data-testid="farkle-btn-finish"
              disabled={!canFinishMatch}
              onClick={onFinishMatch}
              className="h-11 px-4 rounded-xl bg-rose-600/85 hover:bg-rose-500 disabled:bg-white/10 disabled:text-white/35 text-white font-display text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>FINALIZAR PARTIDA</span>
            </button>
          </div>
        </div>
      </footer>
    </section>
  );
}

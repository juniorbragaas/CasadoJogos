import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Crown,
  FastForward,
  History,
  ImagePlus,
  Layers,
  RotateCcw,
  Swords,
  Trophy,
  UserPen,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DeckChoice,
  formatCardNumber,
  KnightMatchState,
  KnightPlayerId,
  KnightRoundRecord,
} from '../../utils/knightCardsEngine';
import type {
  KnightCustomDeckSnapshot,
  KnightPlayerProfileId,
} from '../../utils/knightCardsApi';
import { resolveKnightPlayerAvatarUrl } from '../../utils/knightPlayerAvatars';
import { getKnightCardTheme } from './KnightCardArtwork';
import { KnightCard3D, KnightCardOutcome } from './KnightCard3D';
import { KnightPlayerPortrait } from './KnightPlayerPortrait';

const ARENA_BG_IMAGE =
  '/src/assets/images/knight_cards_arena_bg_1795804786160.jpg';

export type DuelAnimationStage =
  | 'idle'
  | 'deck-highlight'
  | 'drawing'
  | 'moving'
  | 'flipping'
  | 'clashing'
  | 'resolved';

interface KnightDuelArenaProps {
  match: KnightMatchState;
  deckSnapshot: KnightCustomDeckSnapshot;
  stage: DuelAnimationStage;
  activeRecord: KnightRoundRecord | null;
  highlightedDeck: KnightPlayerId | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onChooseDeck: (choice: DeckChoice) => void;
  onSkipAnimation: () => void;
  onNextRound: () => void;
  onOpenSummary: () => void;
  onOpenCardEditor: () => void;
  onOpenPlayerEditor: (playerId: KnightPlayerProfileId) => void;
  onNewMatch: () => void;
}

function DeckStackButton({
  ownerName,
  remaining,
  used,
  isHighlighted,
  isSelectable,
  accentClass,
  labelAction,
  onClick,
  testId,
}: {
  ownerName: string;
  remaining: number;
  used: number;
  isHighlighted: boolean;
  isSelectable: boolean;
  accentClass: string;
  labelAction: string;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={!isSelectable || remaining === 0}
      onClick={onClick}
      aria-label={`${labelAction} (${ownerName}, ${remaining} cartas restantes)`}
      className={`group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all text-left shrink-0 ${
        isHighlighted
          ? 'bg-[#C9A24B]/20 border-[#E5C77B] ring-2 ring-[#E5C77B]/60 shadow-[0_0_24px_rgba(229,199,123,0.4)] scale-[1.03]'
          : isSelectable && remaining > 0
            ? 'bg-[#101A32]/90 border-white/18 hover:border-[#C9A24B]/70 hover:bg-[#152242] cursor-pointer'
            : 'bg-[#0C1326]/70 border-white/10 opacity-80 cursor-default'
      }`}
    >
      {/* Visual 3D layered card deck stack */}
      <div className="relative w-11 h-14 shrink-0" aria-hidden="true">
        {remaining > 2 && (
          <div className="absolute inset-0 translate-x-1 translate-y-1 rounded-md bg-[#090F1E] border border-[#C9A24B]/35" />
        )}
        {remaining > 1 && (
          <div className="absolute inset-0 translate-x-0.5 translate-y-0.5 rounded-md bg-[#0D162E] border border-[#C9A24B]/55" />
        )}
        <div
          className={`relative w-full h-full rounded-md bg-gradient-to-b from-[#172549] to-[#0B1224] border flex flex-col items-center justify-center transition-transform ${
            isHighlighted
              ? 'border-[#E5C77B] -translate-y-0.5'
              : 'border-[#C9A24B]/75 group-hover:-translate-y-0.5'
          }`}
        >
          <Swords className="w-4 h-4 text-[#E5C77B]" />
          <span className="font-mono text-[10px] font-bold text-slate-200 tabular-nums mt-0.5">
            {remaining}
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <p className={`text-xs font-bold leading-tight truncate ${accentClass}`}>
          Baralho · {ownerName}
        </p>
        <p className="font-mono text-[11px] text-slate-300 tabular-nums mt-0.5">
          {remaining} rest. · {used} usadas
        </p>
        {isSelectable && remaining > 0 && (
          <p className="text-[11px] font-semibold text-[#E5C77B] mt-0.5 truncate">
            {labelAction}
          </p>
        )}
      </div>
    </button>
  );
}

export function KnightDuelArena({
  match,
  deckSnapshot,
  stage,
  activeRecord,
  highlightedDeck,
  soundEnabled,
  onToggleSound,
  onChooseDeck,
  onSkipAnimation,
  onNextRound,
  onOpenSummary,
  onOpenCardEditor,
  onOpenPlayerEditor,
  onNewMatch,
}: KnightDuelArenaProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);

  const p1AvatarUrl = resolveKnightPlayerAvatarUrl(
    'p1',
    deckSnapshot.players?.p1?.avatarUrl
  );
  const p2AvatarUrl = resolveKnightPlayerAvatarUrl(
    'p2',
    deckSnapshot.players?.p2?.avatarUrl
  );

  const isAnimating =
    stage === 'deck-highlight' ||
    stage === 'drawing' ||
    stage === 'moving' ||
    stage === 'flipping' ||
    stage === 'clashing';

  const isMatchFinished = match.status === 'finished';
  const canChooseDeck = stage === 'idle' && !isMatchFinished;

  // Displayed round number (current active round or last finished)
  const displayedRound = activeRecord
    ? activeRecord.roundNumber
    : Math.min(match.history.length + 1, match.totalRounds);

  // During animation before 'resolved', show score prior to the current pending round
  const displayedP1Score =
    activeRecord && stage !== 'resolved'
      ? activeRecord.p1ScoreAfter - (activeRecord.winner === 'p1' ? 1 : 0)
      : match.p1Score;
  const displayedP2Score =
    activeRecord && stage !== 'resolved'
      ? activeRecord.p2ScoreAfter - (activeRecord.winner === 'p2' ? 1 : 0)
      : match.p2Score;

  // Who holds the right of choice right now?
  const activeChooser: KnightPlayerId =
    activeRecord && stage !== 'resolved'
      ? activeRecord.chooser
      : match.currentChooser;

  const activeChooserName =
    activeChooser === 'p1' ? match.player1Name : match.player2Name;

  // Card flip & visual outcome states
  const cardsVisibleOnStage =
    activeRecord !== null &&
    (stage === 'drawing' ||
      stage === 'moving' ||
      stage === 'flipping' ||
      stage === 'clashing' ||
      stage === 'resolved');

  const cardsRevealed =
    activeRecord !== null &&
    (stage === 'flipping' || stage === 'clashing' || stage === 'resolved');

  const p1Outcome: KnightCardOutcome =
    stage === 'resolved' && activeRecord
      ? activeRecord.winner === 'p1'
        ? 'winner'
        : activeRecord.winner === 'p2'
          ? 'loser'
          : 'draw'
      : 'neutral';

  const p2Outcome: KnightCardOutcome =
    stage === 'resolved' && activeRecord
      ? activeRecord.winner === 'p2'
        ? 'winner'
        : activeRecord.winner === 'p1'
          ? 'loser'
          : 'draw'
      : 'neutral';

  // Clicking Deck 1 or Deck 2 translates to 'own' or 'opponent' for the active chooser
  const handleDirectDeckClick = (deckOwner: KnightPlayerId) => {
    if (!canChooseDeck) return;
    const choice: DeckChoice =
      deckOwner === match.currentChooser ? 'own' : 'opponent';
    onChooseDeck(choice);
  };

  // Visible history entries (hide in-flight record until resolved so score & result stay synchronized)
  const visibleHistory =
    activeRecord && stage !== 'resolved'
      ? match.history.filter((r) => r.roundNumber !== activeRecord.roundNumber)
      : match.history;

  const reversedHistory = [...visibleHistory].reverse();

  const stageStatusMessage = (() => {
    if (stage === 'deck-highlight') {
      const targetName =
        highlightedDeck === 'p1' ? match.player1Name : match.player2Name;
      return `Baralho de ${targetName} selecionado...`;
    }
    if (stage === 'drawing') {
      return 'Retirando 1 carta aleatória de cada baralho...';
    }
    if (stage === 'moving') {
      return 'Posicionando as cartas no centro da arena...';
    }
    if (stage === 'flipping') {
      return 'Revelando simultaneamente os dois elementos...';
    }
    if (stage === 'clashing') {
      return 'Calculando confronto pela tabela circular...';
    }
    return null;
  })();

  const renderHistoryList = () => {
    if (reversedHistory.length === 0) {
      return (
        <div className="p-5 text-center text-xs text-slate-400 leading-relaxed">
          Nenhuma rodada realizada ainda. Escolha um baralho para iniciar o
          primeiro confronto.
        </div>
      );
    }

    return (
      <div className="divide-y divide-white/8">
        {reversedHistory.map((item) => {
          const p1Theme = getKnightCardTheme(item.p1Card);
          const p2Theme = getKnightCardTheme(item.p2Card);
          const winnerName =
            item.winner === 'p1'
              ? match.player1Name
              : item.winner === 'p2'
                ? match.player2Name
                : 'Empate';
          const chooserName =
            item.chooser === 'p1' ? match.player1Name : match.player2Name;
          const chosenDeckLabel =
            item.chosenDeckOwner === 'p1'
              ? match.player1Name
              : match.player2Name;

          return (
            <div
              key={item.roundNumber}
              data-testid={`knight-history-row-${item.roundNumber}`}
              className="px-3.5 py-3 space-y-1.5 hover:bg-white/[0.03] transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-[#E5C77B] tabular-nums">
                  Rodada {String(item.roundNumber).padStart(2, '0')}
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-300 tabular-nums">
                  Placar {item.p1ScoreAfter}–{item.p2ScoreAfter}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: p1Theme.primary }}
                  />
                  <span className="text-slate-400 truncate">
                    {match.player1Name}:
                  </span>
                  <span className="font-mono font-bold text-white tabular-nums shrink-0">
                    {formatCardNumber(item.p1Card)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: p2Theme.primary }}
                  />
                  <span className="text-slate-400 truncate">
                    {match.player2Name}:
                  </span>
                  <span className="font-mono font-bold text-white tabular-nums shrink-0">
                    {formatCardNumber(item.p2Card)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                <span className="text-slate-400 truncate">
                  {chooserName} escolheu Baralho {chosenDeckLabel}
                </span>
                <span
                  className={`font-semibold shrink-0 ${
                    item.winner === 'draw'
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                  }`}
                >
                  {item.winner === 'draw' ? 'Empate' : `Venceu: ${winnerName}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="relative w-full min-h-[calc(100dvh-6.25rem)] lg:h-[calc(100dvh-6.25rem)] lg:overflow-hidden bg-[#070B16] text-slate-100 flex flex-col">
      {/* Top Scoreboard HUD Bar (Placar Sempre Visível) */}
      <div
        data-testid="knight-scoreboard-bar"
        className="w-full bg-[#0C1326]/95 border-b border-white/12 px-3 sm:px-5 py-2 shrink-0"
      >
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Scoreboard Readout */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm tabular-nums">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sky-300 truncate max-w-[115px] sm:max-w-[160px]">
                {match.player1Name}
              </span>
              <span
                data-testid="knight-p1-score"
                className="font-mono text-base sm:text-lg font-extrabold text-white"
              >
                {String(displayedP1Score).padStart(2, '0')}
              </span>
              <span className="text-[11px] font-semibold text-slate-400 uppercase">
                pts
              </span>
            </div>

            <span aria-hidden="true" className="text-slate-600 font-bold">
              ×
            </span>

            <div className="flex items-center gap-2">
              <span className="font-semibold text-amber-300 truncate max-w-[115px] sm:max-w-[160px]">
                {match.player2Name}
              </span>
              <span
                data-testid="knight-p2-score"
                className="font-mono text-base sm:text-lg font-extrabold text-white"
              >
                {String(displayedP2Score).padStart(2, '0')}
              </span>
              <span className="text-[11px] font-semibold text-slate-400 uppercase">
                pts
              </span>
            </div>

            <span
              aria-hidden="true"
              className="hidden sm:inline text-slate-600"
            >
              ·
            </span>

            <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm font-bold text-[#E5C77B]">
              <span>RODADA:</span>
              <span data-testid="knight-round-counter">
                {String(displayedRound).padStart(2, '0')} /{' '}
                {String(match.totalRounds).padStart(2, '0')}
              </span>
            </div>
          </div>

          {/* Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileHistoryOpen((prev) => !prev)}
              aria-label="Abrir histórico de rodadas"
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-[#141F3A] hover:bg-[#1B2B4E] border border-white/12 text-xs font-semibold text-slate-100 cursor-pointer"
            >
              <History className="w-4 h-4 text-[#E5C77B]" aria-hidden="true" />
              <span>Histórico ({visibleHistory.length})</span>
            </button>

            <button
              type="button"
              data-testid="knight-open-player-editor-arena-btn"
              onClick={() => onOpenPlayerEditor('p1')}
              aria-label="Editar nome e imagem dos jogadores"
              className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-[#141F3A] hover:bg-[#1B2B4E] border border-[#C9A24B]/35 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPen
                className="w-4 h-4 text-[#E5C77B]"
                aria-hidden="true"
              />
              <span className="hidden md:inline">Jogadores</span>
            </button>

            <button
              type="button"
              data-testid="knight-open-editor-arena-btn"
              onClick={onOpenCardEditor}
              aria-label="Editar cartas e imagens do baralho"
              className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-[#141F3A] hover:bg-[#1B2B4E] border border-[#C9A24B]/35 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImagePlus
                className="w-4 h-4 text-[#E5C77B]"
                aria-hidden="true"
              />
              <span className="hidden md:inline">Editar Cartas</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Desativar som' : 'Ativar som'}
              className="w-9 h-9 rounded-lg bg-[#141F3A] hover:bg-[#1B2B4E] border border-white/12 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#E5C77B]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setRulesOpen((prev) => !prev)}
              aria-label="Ver regras do Cavaleiro das Cartas"
              className="w-9 h-9 rounded-lg bg-[#141F3A] hover:bg-[#1B2B4E] border border-white/12 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#E5C77B]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onNewMatch}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-[#141F3A] hover:bg-[#1B2B4E] border border-white/12 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Nova Partida</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Responsive Split: Left Arena (Top P2 + Center Duel + Bottom P1) | Right Sidebar History */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* ARENA COLUMN (8 cols on lg, 9 cols on xl) */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col justify-between relative overflow-hidden">
          {/* Obsidian Tabletop Art Backdrop */}
          {!bgFailed && (
            <img
              src={ARENA_BG_IMAGE}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#070C18]/85 via-[#080D1B]/68 to-[#070C18]/90 pointer-events-none"
          />

          {/* PARTE SUPERIOR: Jogador 2 + Baralho 2 */}
          <section
            aria-label={`Área de ${match.player2Name}`}
            className={`relative z-10 px-4 sm:px-6 py-2 border-b border-white/10 transition-colors shrink-0 ${
              activeChooser === 'p2' && !isMatchFinished
                ? 'bg-amber-950/25'
                : 'bg-[#090F1E]/60'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <KnightPlayerPortrait
                  playerId="p2"
                  name={match.player2Name}
                  imageUrl={p2AvatarUrl}
                  variant="hud"
                  isActiveChooser={activeChooser === 'p2' && !isMatchFinished}
                  onEditClick={() => onOpenPlayerEditor('p2')}
                  testId="knight-hud-avatar-p2"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                      {match.player2Name}
                    </h2>
                    {activeChooser === 'p2' && !isMatchFinished && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E5C77B]">
                        <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Direito de escolha</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 tabular-nums mt-0.5">
                    <strong className="font-mono text-white">
                      {String(displayedP2Score).padStart(2, '0')} pontos
                    </strong>
                    <span aria-hidden="true" className="mx-1.5 text-slate-500">
                      ·
                    </span>
                    <span>
                      {displayedP2Score === 1
                        ? '1 vitória'
                        : `${displayedP2Score} vitórias`}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-500">
                      ·
                    </span>
                    <span className="font-mono">
                      {match.usedDeck2.length} usadas / {match.deck2.length}{' '}
                      rest.
                    </span>
                  </p>
                </div>
              </div>

              <DeckStackButton
                testId="knight-deck-p2"
                ownerName={match.player2Name}
                remaining={match.deck2.length}
                used={match.usedDeck2.length}
                isHighlighted={highlightedDeck === 'p2'}
                isSelectable={canChooseDeck}
                accentClass="text-amber-300"
                labelAction={
                  activeChooser === 'p2'
                    ? 'Escolher próprio baralho'
                    : 'Escolher baralho adversário'
                }
                onClick={() => handleDirectDeckClick('p2')}
              />
            </div>
          </section>

          {/* CENTRO: Área de Confronto e Revelação das Cartas */}
          <section
            aria-label="Centro de confronto e revelação das cartas"
            className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-2.5 sm:px-6 py-3 gap-3"
          >
            {/* Status / Result Banner */}
            <div className="w-full max-w-2xl text-center">
              {stage === 'idle' && !isMatchFinished && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E5C77B]">
                    {match.history.length === 0
                      ? `Sorteio Inicial · ${activeChooserName} começa`
                      : `Rodada ${displayedRound} de ${match.totalRounds}`}
                  </p>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    {activeChooserName}, escolha de qual baralho retirar a carta
                  </h3>
                </div>
              )}

              {isAnimating && stageStatusMessage && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <p className="font-display text-sm sm:text-base font-bold text-[#E5C77B]">
                    {stageStatusMessage}
                  </p>
                  <button
                    type="button"
                    onClick={onSkipAnimation}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#141F3A] hover:bg-[#1E2E52] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pular</span>
                  </button>
                </div>
              )}

              {stage === 'resolved' && activeRecord && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  data-testid="knight-round-result-banner"
                  className={`rounded-xl border px-4 py-3 text-left sm:text-center space-y-1 ${
                    activeRecord.winner === 'draw'
                      ? 'bg-amber-950/60 border-amber-400/50'
                      : 'bg-emerald-950/55 border-emerald-400/55'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-mono font-semibold text-slate-200 tabular-nums">
                    <span className="text-sky-300">
                      {match.player1Name}: CARTA{' '}
                      {formatCardNumber(activeRecord.p1Card)}
                    </span>
                    <span aria-hidden="true" className="text-slate-500">
                      ×
                    </span>
                    <span className="text-amber-300">
                      {match.player2Name}: CARTA{' '}
                      {formatCardNumber(activeRecord.p2Card)}
                    </span>
                  </div>

                  <p className="font-display text-base sm:text-lg font-extrabold text-white">
                    {activeRecord.winner === 'p1'
                      ? `Resultado: ${match.player1Name} venceu (+1 ponto)`
                      : activeRecord.winner === 'p2'
                        ? `Resultado: ${match.player2Name} venceu (+1 ponto)`
                        : 'Resultado: Empate excepcional (0 pontos)'}
                  </p>

                  <p className="text-xs sm:text-sm text-slate-200">
                    <strong className="text-[#E5C77B]">Motivo:</strong>{' '}
                    {activeRecord.reason}
                  </p>
                </motion.div>
              )}
            </div>

            {/* Dual Cards Battle Stage with 3D Knight Portraits Beside Each Card */}
            <div className="w-full max-w-5xl flex items-center justify-center gap-1.5 sm:gap-4 xl:gap-6 min-h-[258px] sm:min-h-[304px]">
              {/* Desktop/Tablet Player 1 Knight Portrait (Left of P1 Card) */}
              <div className="hidden md:flex flex-col items-center shrink-0">
                <KnightPlayerPortrait
                  playerId="p1"
                  name={match.player1Name}
                  imageUrl={p1AvatarUrl}
                  variant="stage"
                  outcome={p1Outcome}
                  isActiveChooser={activeChooser === 'p1' && !isMatchFinished}
                  onEditClick={() => onOpenPlayerEditor('p1')}
                  testId="knight-stage-portrait-p1"
                />
              </div>

              {!cardsVisibleOnStage ? (
                <div className="flex items-center justify-center gap-2 sm:gap-6 xl:gap-7">
                  {/* Placeholder Face-Down Duel Slots */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <div className="md:hidden">
                        <KnightPlayerPortrait
                          playerId="p1"
                          name={match.player1Name}
                          imageUrl={p1AvatarUrl}
                          variant="mobile-stage"
                          isActiveChooser={
                            activeChooser === 'p1' && !isMatchFinished
                          }
                          onEditClick={() => onOpenPlayerEditor('p1')}
                        />
                      </div>
                      <span className="text-xs font-semibold text-sky-300 max-w-[96px] sm:max-w-[160px] truncate">
                        {match.player1Name}
                      </span>
                    </div>
                    <div className="w-[144px] h-[220px] sm:w-[186px] sm:h-[276px] rounded-2xl border-2 border-dashed border-sky-400/35 bg-[#0A1122]/60 flex flex-col items-center justify-center gap-2 p-4 text-center">
                      <Layers
                        className="w-7 h-7 text-sky-400/60"
                        aria-hidden="true"
                      />
                      <span className="text-xs text-slate-400">
                        Aguardando carta
                      </span>
                    </div>
                  </div>

                  <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#131E38] border border-[#C9A24B]/50 flex items-center justify-center shrink-0">
                    <span className="font-display text-xs sm:text-sm font-extrabold text-[#E5C77B]">
                      VS
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-amber-300 max-w-[96px] sm:max-w-[160px] truncate">
                        {match.player2Name}
                      </span>
                      <div className="md:hidden">
                        <KnightPlayerPortrait
                          playerId="p2"
                          name={match.player2Name}
                          imageUrl={p2AvatarUrl}
                          variant="mobile-stage"
                          isActiveChooser={
                            activeChooser === 'p2' && !isMatchFinished
                          }
                          onEditClick={() => onOpenPlayerEditor('p2')}
                        />
                      </div>
                    </div>
                    <div className="w-[144px] h-[220px] sm:w-[186px] sm:h-[276px] rounded-2xl border-2 border-dashed border-amber-400/35 bg-[#0A1122]/60 flex flex-col items-center justify-center gap-2 p-4 text-center">
                      <Layers
                        className="w-7 h-7 text-amber-400/60"
                        aria-hidden="true"
                      />
                      <span className="text-xs text-slate-400">
                        Aguardando carta
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5 sm:gap-6 xl:gap-7">
                  {/* Player 1 Card */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="md:hidden flex items-center gap-1.5">
                      <KnightPlayerPortrait
                        playerId="p1"
                        name={match.player1Name}
                        imageUrl={p1AvatarUrl}
                        variant="mobile-stage"
                        outcome={p1Outcome}
                        onEditClick={() => onOpenPlayerEditor('p1')}
                      />
                      <span className="text-[11px] font-semibold text-sky-300 max-w-[92px] truncate">
                        {match.player1Name}
                      </span>
                    </div>
                    <motion.div
                      key={`p1-card-${activeRecord?.roundNumber}`}
                      initial={{
                        opacity: 0,
                        y: activeRecord?.p1SourceDeck === 'p1' ? 120 : -120,
                        scale: 0.72,
                      }}
                      animate={{
                        opacity: 1,
                        y: stage === 'drawing' ? 32 : 0,
                        x: stage === 'clashing' ? 14 : 0,
                        scale: stage === 'drawing' ? 0.88 : 1,
                      }}
                      transition={{
                        duration: 0.36,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                    >
                      <KnightCard3D
                        testId="knight-duel-card-p1"
                        cardNumber={activeRecord?.p1Card ?? null}
                        isRevealed={cardsRevealed}
                        outcome={p1Outcome}
                        ownerLabel={match.player1Name}
                        sourceLabel={
                          activeRecord?.p1SourceDeck === 'p1'
                            ? 'Próprio baralho'
                            : 'Baralho adversário'
                        }
                        customName={
                          activeRecord
                            ? deckSnapshot.cards[activeRecord.p1Card]?.name
                            : undefined
                        }
                        customImageUrl={
                          activeRecord
                            ? deckSnapshot.cards[activeRecord.p1Card]?.imageUrl
                            : null
                        }
                        customBackImageUrl={deckSnapshot.backImageUrl}
                      />
                    </motion.div>
                  </div>

                  {/* Center Clash Medallion */}
                  <motion.div
                    animate={
                      stage === 'clashing'
                        ? {
                            scale: [1, 1.35, 1.05],
                            rotate: [0, 14, -14, 0],
                          }
                        : { scale: 1, rotate: 0 }
                    }
                    transition={{ duration: 0.42 }}
                    className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      stage === 'clashing'
                        ? 'bg-[#C9A24B] border-amber-200 text-slate-950 shadow-[0_0_32px_rgba(229,199,123,0.8)]'
                        : stage === 'resolved'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-[#131E38] border-[#C9A24B]/60 text-[#E5C77B]'
                    }`}
                    aria-hidden="true"
                  >
                    <Swords className="w-4 h-4 sm:w-5 sm:h-5" />
                  </motion.div>

                  {/* Player 2 Card */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="md:hidden flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-amber-300 max-w-[92px] truncate">
                        {match.player2Name}
                      </span>
                      <KnightPlayerPortrait
                        playerId="p2"
                        name={match.player2Name}
                        imageUrl={p2AvatarUrl}
                        variant="mobile-stage"
                        outcome={p2Outcome}
                        onEditClick={() => onOpenPlayerEditor('p2')}
                      />
                    </div>
                    <motion.div
                      key={`p2-card-${activeRecord?.roundNumber}`}
                      initial={{
                        opacity: 0,
                        y: activeRecord?.p2SourceDeck === 'p2' ? -120 : 120,
                        scale: 0.72,
                      }}
                      animate={{
                        opacity: 1,
                        y: stage === 'drawing' ? -32 : 0,
                        x: stage === 'clashing' ? -14 : 0,
                        scale: stage === 'drawing' ? 0.88 : 1,
                      }}
                      transition={{
                        duration: 0.36,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                    >
                      <KnightCard3D
                        testId="knight-duel-card-p2"
                        cardNumber={activeRecord?.p2Card ?? null}
                        isRevealed={cardsRevealed}
                        outcome={p2Outcome}
                        ownerLabel={match.player2Name}
                        sourceLabel={
                          activeRecord?.p2SourceDeck === 'p2'
                            ? 'Próprio baralho'
                            : 'Baralho adversário'
                        }
                        customName={
                          activeRecord
                            ? deckSnapshot.cards[activeRecord.p2Card]?.name
                            : undefined
                        }
                        customImageUrl={
                          activeRecord
                            ? deckSnapshot.cards[activeRecord.p2Card]?.imageUrl
                            : null
                        }
                        customBackImageUrl={deckSnapshot.backImageUrl}
                      />
                    </motion.div>
                  </div>
                </div>
              )}

              {/* Desktop/Tablet Player 2 Knight Portrait (Right of P2 Card) */}
              <div className="hidden md:flex flex-col items-center shrink-0">
                <KnightPlayerPortrait
                  playerId="p2"
                  name={match.player2Name}
                  imageUrl={p2AvatarUrl}
                  variant="stage"
                  outcome={p2Outcome}
                  isActiveChooser={activeChooser === 'p2' && !isMatchFinished}
                  onEditClick={() => onOpenPlayerEditor('p2')}
                  testId="knight-stage-portrait-p2"
                />
              </div>
            </div>

            {/* Primary Controls (Deck Choice OR Next Round OR Match Summary) */}
            <div className="w-full max-w-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              {canChooseDeck && (
                <>
                  <button
                    type="button"
                    data-testid="knight-choose-own-deck"
                    onClick={() => onChooseDeck('own')}
                    className="flex-1 h-12 px-5 rounded-xl bg-[#C9A24B] hover:bg-[#D8B45E] active:scale-[0.99] text-slate-950 font-display text-sm sm:text-base font-extrabold shadow-[0_8px_24px_rgba(201,162,75,0.28)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Retirar do Próprio Baralho</span>
                  </button>

                  <button
                    type="button"
                    data-testid="knight-choose-opponent-deck"
                    onClick={() => onChooseDeck('opponent')}
                    className="flex-1 h-12 px-5 rounded-xl bg-[#162344] hover:bg-[#1E305C] active:scale-[0.99] border border-[#C9A24B]/50 text-white font-display text-sm sm:text-base font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Swords
                      className="w-4 h-4 text-[#E5C77B] shrink-0"
                      aria-hidden="true"
                    />
                    <span>Retirar do Baralho do Adversário</span>
                  </button>
                </>
              )}

              {stage === 'resolved' && !isMatchFinished && (
                <button
                  type="button"
                  data-testid="knight-next-round-btn"
                  onClick={onNextRound}
                  className="w-full sm:w-auto min-w-[260px] h-12 px-7 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-display text-base font-extrabold shadow-[0_8px_24px_rgba(16,185,129,0.32)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    Próxima Rodada ({match.history.length + 1}/
                    {match.totalRounds})
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              {isMatchFinished && stage !== 'clashing' && stage !== 'flipping' && (
                <button
                  type="button"
                  data-testid="knight-view-summary-btn"
                  onClick={onOpenSummary}
                  className="w-full sm:w-auto min-w-[260px] h-12 px-7 rounded-xl bg-[#C9A24B] hover:bg-[#D8B45E] text-slate-950 font-display text-base font-extrabold shadow-[0_8px_24px_rgba(201,162,75,0.34)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                  <span>Ver Placar Final</span>
                </button>
              )}
            </div>
          </section>

          {/* PARTE INFERIOR: Jogador 1 + Baralho 1 */}
          <section
            aria-label={`Área de ${match.player1Name}`}
            className={`relative z-10 px-4 sm:px-6 py-2 border-t border-white/10 transition-colors shrink-0 ${
              activeChooser === 'p1' && !isMatchFinished
                ? 'bg-sky-950/30'
                : 'bg-[#090F1E]/60'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <KnightPlayerPortrait
                  playerId="p1"
                  name={match.player1Name}
                  imageUrl={p1AvatarUrl}
                  variant="hud"
                  isActiveChooser={activeChooser === 'p1' && !isMatchFinished}
                  onEditClick={() => onOpenPlayerEditor('p1')}
                  testId="knight-hud-avatar-p1"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                      {match.player1Name}
                    </h2>
                    {activeChooser === 'p1' && !isMatchFinished && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E5C77B]">
                        <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Direito de escolha</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 tabular-nums mt-0.5">
                    <strong className="font-mono text-white">
                      {String(displayedP1Score).padStart(2, '0')} pontos
                    </strong>
                    <span aria-hidden="true" className="mx-1.5 text-slate-500">
                      ·
                    </span>
                    <span>
                      {displayedP1Score === 1
                        ? '1 vitória'
                        : `${displayedP1Score} vitórias`}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-500">
                      ·
                    </span>
                    <span className="font-mono">
                      {match.usedDeck1.length} usadas / {match.deck1.length}{' '}
                      rest.
                    </span>
                  </p>
                </div>
              </div>

              <DeckStackButton
                testId="knight-deck-p1"
                ownerName={match.player1Name}
                remaining={match.deck1.length}
                used={match.usedDeck1.length}
                isHighlighted={highlightedDeck === 'p1'}
                isSelectable={canChooseDeck}
                accentClass="text-sky-300"
                labelAction={
                  activeChooser === 'p1'
                    ? 'Escolher próprio baralho'
                    : 'Escolher baralho adversário'
                }
                onClick={() => handleDirectDeckClick('p1')}
              />
            </div>
          </section>
        </div>

        {/* LATERAL: Informações da Partida e Histórico das Rodadas (Desktop always visible) */}
        <aside
          aria-label="Informações da partida e histórico das rodadas"
          className="hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col bg-[#0B1224] border-l border-white/10 min-h-0 h-full overflow-hidden"
        >
          {/* Match Status Summary */}
          <div className="p-4 border-b border-white/10 space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Trophy
                  className="w-4 h-4 text-[#E5C77B]"
                  aria-hidden="true"
                />
                <span>Resumo da Partida</span>
              </h2>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {visibleHistory.length}/{match.totalRounds}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
              <div className="rounded-lg bg-[#080D1B] border border-white/8 p-2.5">
                <p className="text-sky-300 font-semibold truncate">
                  {match.player1Name}
                </p>
                <p className="font-mono text-lg font-extrabold text-white mt-0.5">
                  {String(displayedP1Score).padStart(2, '0')} pts
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {match.deck1.length} rest. · {match.usedDeck1.length} usadas
                </p>
              </div>
              <div className="rounded-lg bg-[#080D1B] border border-white/8 p-2.5">
                <p className="text-amber-300 font-semibold truncate">
                  {match.player2Name}
                </p>
                <p className="font-mono text-lg font-extrabold text-white mt-0.5">
                  {String(displayedP2Score).padStart(2, '0')} pts
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {match.deck2.length} rest. · {match.usedDeck2.length} usadas
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-[#101A33] border border-[#C9A24B]/25 px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-slate-300">Direito de escolha:</span>
              <span className="font-semibold text-[#E5C77B] truncate max-w-[130px]">
                {isMatchFinished ? 'Partida encerrada' : activeChooserName}
              </span>
            </div>
          </div>

          {/* Scrollable Round History */}
          <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between shrink-0">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-[#E5C77B]" aria-hidden="true" />
              <span>Histórico de Rodadas</span>
            </h3>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {visibleHistory.length} reg.
            </span>
          </div>

          <div
            data-testid="knight-history-list"
            className="flex-1 overflow-y-auto min-h-0"
          >
            {renderHistoryList()}
          </div>
        </aside>
      </div>

      {/* Mobile Slide-Over History Drawer */}
      <AnimatePresence>
        {mobileHistoryOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Histórico de rodadas"
            className="fixed inset-0 z-50 lg:hidden flex justify-end"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileHistoryOpen(false)}
              className="fixed inset-0 bg-slate-950/70"
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-80 max-w-[90vw] bg-[#0B1224] border-l border-white/15 h-full flex flex-col"
            >
              <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-white">
                  Histórico de Rodadas ({visibleHistory.length}/
                  {match.totalRounds})
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileHistoryOpen(false)}
                  aria-label="Fechar histórico"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderHistoryList()}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Rules Modal */}
      <AnimatePresence>
        {rulesOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Regras oficiais do Cavaleiro das Cartas"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-lg bg-[#0D1528] border border-[#C9A24B]/45 rounded-2xl p-6 text-slate-100 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <h2 className="font-display text-lg font-bold text-white">
                  Regras do Cavaleiro das Cartas
                </h2>
                <button
                  type="button"
                  onClick={() => setRulesOpen(false)}
                  aria-label="Fechar regras"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <li>
                  • <strong className="text-white">Baralhos independentes:</strong>{' '}
                  cada jogador recebe 100 cartas numeradas de 001 a 100,
                  embaralhadas separadamente e mantidas viradas para baixo.
                </li>
                <li>
                  • <strong className="text-white">Tabela circular:</strong> cada
                  carta vence exatamente as próximas 50 cartas no sentido
                  circular (após 100 volta para 001) e perde para as outras 49.
                </li>
                <li>
                  • <strong className="text-white">Direito de escolha:</strong>{' '}
                  quem venceu a rodada anterior decide se retira do próprio
                  baralho ou do baralho do adversário; o outro jogador retira do
                  baralho restante.
                </li>
                <li>
                  • <strong className="text-white">Sem repetição:</strong> toda
                  carta retirada sai definitivamente do baralho e fica visível
                  apenas no histórico.
                </li>
              </ul>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                className="w-full h-10 rounded-xl bg-[#C9A24B] hover:bg-[#D8B45E] text-slate-950 font-display text-sm font-bold cursor-pointer"
              >
                Entendi
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

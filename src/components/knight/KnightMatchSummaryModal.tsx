import { RotateCcw, Scale, Settings2, Trophy } from 'lucide-react';
import {
  formatCardNumber,
  KnightMatchState,
} from '../../utils/knightCardsEngine';

interface KnightMatchSummaryModalProps {
  match: KnightMatchState;
  player1AvatarUrl: string;
  player2AvatarUrl: string;
  onRematch: () => void;
  onNewSetup: () => void;
}

export function KnightMatchSummaryModal({
  match,
  player1AvatarUrl,
  player2AvatarUrl,
  onRematch,
  onNewSetup,
}: KnightMatchSummaryModalProps) {
  const isDraw = match.matchWinner === 'draw';
  const championName =
    match.matchWinner === 'p1'
      ? match.player1Name
      : match.matchWinner === 'p2'
        ? match.player2Name
        : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Resultado final da partida Cavaleiro das Cartas"
      data-testid="knight-match-summary-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/82 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] bg-[#0D1528] border border-[#C9A24B]/55 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header Banner */}
        <div className="p-6 border-b border-white/10 bg-gradient-to-b from-[#172442] to-[#0D1528] text-center space-y-2.5 shrink-0">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#C9A24B]/18 border border-[#C9A24B]/60 flex items-center justify-center">
            {isDraw ? (
              <Scale className="w-7 h-7 text-[#E5C77B]" aria-hidden="true" />
            ) : (
              <Trophy className="w-7 h-7 text-[#E5C77B]" aria-hidden="true" />
            )}
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C77B]">
            Partida Concluída · {match.totalRounds} Rodadas
          </p>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            {isDraw
              ? 'Empate no Duelo!'
              : `${championName} venceu a partida!`}
          </h2>
        </div>

        {/* Definitive Scoreboard */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div
              className={`rounded-xl p-4 border text-center flex flex-col items-center ${
                match.matchWinner === 'p1'
                  ? 'bg-emerald-950/50 border-emerald-400/70'
                  : 'bg-[#090F1E] border-white/12'
              }`}
            >
              <img
                src={player1AvatarUrl}
                alt={`Cavaleiro ${match.player1Name}`}
                referrerPolicy="no-referrer"
                className="w-16 h-20 rounded-xl object-cover object-top border border-sky-400/55 mb-2 shadow-md"
              />
              <p className="text-xs font-semibold text-sky-300 truncate max-w-full">
                {match.player1Name}
              </p>
              <p className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums mt-1">
                {String(match.p1Score).padStart(2, '0')}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {match.p1Score === 1 ? '1 vitória' : `${match.p1Score} vitórias`}
              </p>
            </div>

            <div
              className={`rounded-xl p-4 border text-center flex flex-col items-center ${
                match.matchWinner === 'p2'
                  ? 'bg-emerald-950/50 border-emerald-400/70'
                  : 'bg-[#090F1E] border-white/12'
              }`}
            >
              <img
                src={player2AvatarUrl}
                alt={`Cavaleiro ${match.player2Name}`}
                referrerPolicy="no-referrer"
                className="w-16 h-20 rounded-xl object-cover object-top border border-amber-400/55 mb-2 shadow-md"
              />
              <p className="text-xs font-semibold text-amber-300 truncate max-w-full">
                {match.player2Name}
              </p>
              <p className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums mt-1">
                {String(match.p2Score).padStart(2, '0')}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {match.p2Score === 1 ? '1 vitória' : `${match.p2Score} vitórias`}
              </p>
            </div>
          </div>

          {/* Complete Round History */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-slate-200">
              Histórico Completo das Rodadas ({match.history.length}/
              {match.totalRounds})
            </h3>
            <div className="max-h-56 overflow-y-auto rounded-xl border border-white/10 bg-[#090F1E] divide-y divide-white/8">
              {match.history.map((r) => {
                const winnerName =
                  r.winner === 'p1'
                    ? match.player1Name
                    : r.winner === 'p2'
                      ? match.player2Name
                      : 'Empate';
                const chosenDeckName =
                  r.chosenDeckOwner === 'p1'
                    ? `Baralho ${match.player1Name}`
                    : `Baralho ${match.player2Name}`;
                return (
                  <div
                    key={r.roundNumber}
                    className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-slate-400 tabular-nums w-8 shrink-0">
                        #{String(r.roundNumber).padStart(2, '0')}
                      </span>
                      <span className="font-mono font-semibold text-sky-300 tabular-nums">
                        {formatCardNumber(r.p1Card)}
                      </span>
                      <span className="text-slate-500">×</span>
                      <span className="font-mono font-semibold text-amber-300 tabular-nums">
                        {formatCardNumber(r.p2Card)}
                      </span>
                      <span className="text-slate-500 hidden sm:inline">·</span>
                      <span className="text-slate-400 truncate hidden sm:inline">
                        {chosenDeckName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                      <span
                        className={`font-semibold ${
                          r.winner === 'draw'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                        }`}
                      >
                        {winnerName}
                      </span>
                      <span className="font-mono text-slate-300">
                        {r.p1ScoreAfter}–{r.p2ScoreAfter}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-[#0A1020] flex flex-col sm:flex-row gap-3 shrink-0">
          <button
            type="button"
            data-start="true"
            onClick={onRematch}
            className="flex-1 h-12 px-4 rounded-xl bg-[#C9A24B] hover:bg-[#D8B45E] text-slate-950 font-display text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Jogar Novamente</span>
          </button>
          <button
            type="button"
            onClick={onNewSetup}
            className="flex-1 h-12 px-4 rounded-xl bg-[#16213C] hover:bg-[#1E2C4F] border border-white/15 text-white font-display text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Settings2 className="w-4 h-4" aria-hidden="true" />
            <span>Nova Partida</span>
          </button>
        </div>
      </div>
    </div>
  );
}

import { RotateCcw, Sparkles, Trophy, Users } from 'lucide-react';
import {
  FarkleMatchState,
  getFarkleRankingSummary,
} from '../../utils/farkleEngine';

interface FarkleResultsViewProps {
  match: FarkleMatchState;
  busy: boolean;
  onRematchSamePlayers: () => void;
  onNewMatch: () => void;
  onBackToSetup: () => void;
}

export function FarkleResultsView({
  match,
  busy,
  onRematchSamePlayers,
  onNewMatch,
  onBackToSetup,
}: FarkleResultsViewProps) {
  const summary = getFarkleRankingSummary(match.players);
  const winnerDisplay = summary.winners.map((w) => w.name).join(' & ');

  return (
    <div
      data-testid="farkle-results-view"
      className="space-y-6 max-w-4xl mx-auto"
    >
      {/* Champion Banner */}
      <section className="rounded-3xl overflow-hidden border border-[#145340] bg-gradient-to-br from-[#0D6E52] via-[#094C38] to-[#052B20] text-white p-6 sm:p-8 text-center shadow-lg">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md mb-4">
          <Trophy className="w-8 h-8" aria-hidden="true" />
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">
          {summary.isTie ? 'Encerramento · Empate no Topo!' : 'Vencedor da Partida'}
        </p>

        <h2
          data-testid="farkle-winner-name"
          className="font-display text-3xl sm:text-4xl font-bold mt-1.5 text-white"
        >
          {winnerDisplay}
        </h2>

        <p
          data-testid="farkle-winner-score"
          className="mt-3 inline-block px-4 py-1.5 rounded-xl bg-white/15 border border-white/25 font-mono text-base font-bold text-amber-200 tabular-nums"
        >
          Maior pontuação: {summary.topScore}{' '}
          {summary.topScore === 1 ? 'ponto' : 'pontos'}
        </p>

        <p className="text-xs text-emerald-100/80 mt-3 tabular-nums">
          {match.roundLimit !== null
            ? `Modalidade: ${match.roundLimit} rodadas`
            : 'Modalidade: Partida livre'}{' '}
          · {match.rollHistory.length}{' '}
          {match.rollHistory.length === 1 ? 'lançamento' : 'lançamentos'} registrados
        </p>

        {/* Three Required Post-Match Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-testid="farkle-rematch-btn"
            disabled={busy}
            onClick={onRematchSamePlayers}
            className="h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Jogar novamente com os mesmos participantes</span>
          </button>

          <button
            type="button"
            data-testid="farkle-new-match-btn"
            disabled={busy}
            onClick={onNewMatch}
            className="h-11 px-5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-display text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Nova partida</span>
          </button>

          <button
            type="button"
            data-testid="farkle-back-setup-btn"
            onClick={onBackToSetup}
            className="h-11 px-5 rounded-xl bg-black/25 hover:bg-black/40 border border-white/20 text-emerald-100 font-display text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Voltar ao cadastro de jogadores</span>
          </button>
        </div>
      </section>

      {/* General Standings Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-bold text-slate-950">
            Classificação Geral dos Jogadores
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Posição</th>
                <th className="py-3 px-4">Jogador</th>
                <th className="py-3 px-4 text-right">Rodadas jogadas</th>
                <th className="py-3 px-4 text-right">Pontuação final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {summary.ranking.map((player, index) => {
                const isWinner = player.score === summary.topScore;
                return (
                  <tr
                    key={player.id}
                    className={isWinner ? 'bg-emerald-50/50' : 'bg-white'}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700 tabular-nums">
                      {index + 1}º
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white font-display text-xs font-bold shrink-0 overflow-hidden"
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
                        <div>
                          <span className="font-semibold text-slate-950">
                            {player.name}
                          </span>
                          {isWinner && (
                            <span className="ml-2 text-xs font-bold text-[#0D6E52]">
                              · {summary.isTie ? 'Empate' : 'Campeão'}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600 tabular-nums">
                      {player.roundsPlayed}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-950 tabular-nums">
                      {player.score} pts
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Complete Match Roll History */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-base font-bold text-slate-950">
          Histórico da Partida ({match.rollHistory.length} lançamentos)
        </h3>
        {match.rollHistory.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum lançamento foi realizado antes do encerramento.
          </p>
        ) : (
          <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {match.rollHistory.map((entry) => (
              <li
                key={entry.id}
                className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                  entry.isSixOnesPenalty
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : entry.isStraightSwap
                      ? 'bg-violet-50 border-violet-200 text-violet-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="font-bold text-slate-900">
                    Rodada {entry.roundNumber} · {entry.playerName}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                    Dados: [{entry.allDiceValues.join(', ')}]
                    {entry.selectedCombinations.length > 0 &&
                      ` · Combinações: ${entry.selectedCombinations
                        .map((c) => `${c.faceValue}×${c.count}`)
                        .join(', ')}`}
                    {entry.isStraightSwap && entry.swappedWithPlayerName
                      ? ` · Inverteu placar com ${entry.swappedWithPlayerName}`
                      : ''}
                  </p>
                </div>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    entry.isSixOnesPenalty
                      ? 'text-rose-700'
                      : entry.isStraightSwap
                        ? 'text-violet-700'
                        : entry.pointsEarned > 0
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                  }`}
                >
                  {entry.isSixOnesPenalty
                    ? '6×1 · Placar zerado'
                    : entry.isStraightSwap
                      ? '1-6 · Placares invertidos'
                      : `+${entry.pointsEarned} pts`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

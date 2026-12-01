import { useEffect, useState } from 'react';
import { ArrowLeft, History, Trophy, X } from 'lucide-react';
import {
  computePlayerAccuracy,
  formatDurationSeconds,
  LETTER_RESCUE_EQUIPMENTS,
  LetterRescueMatchRecord,
  LetterRescuePlayer,
  LetterRescueRankingSort,
  sortLetterRescueRanking,
} from '../../utils/letterRescueEngine';
import { fetchLetterRescuePlayerHistory } from '../../utils/letterRescueApi';
import { LetterRescueAnimalAvatar } from './LetterRescueAvatars';

interface LetterRescueRankingModalProps {
  players: LetterRescuePlayer[];
  initialHistoryPlayer?: LetterRescuePlayer | null;
  onClose: () => void;
}

const SORT_OPTIONS: Array<{ id: LetterRescueRankingSort; label: string }> = [
  { id: 'score', label: 'Maior Pontuação' },
  { id: 'words', label: 'Palavras Concluídas' },
  { id: 'bestTime', label: 'Melhor Tempo' },
  { id: 'accuracy', label: 'Taxa de Acerto' },
];

export function LetterRescueRankingModal({
  players,
  initialHistoryPlayer = null,
  onClose,
}: LetterRescueRankingModalProps) {
  const [sortBy, setSortBy] = useState<LetterRescueRankingSort>('score');
  const [historyPlayer, setHistoryPlayer] = useState<LetterRescuePlayer | null>(
    initialHistoryPlayer
  );
  const [historyRows, setHistoryRows] = useState<LetterRescueMatchRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const rankedPlayers = sortLetterRescueRanking(players, sortBy);

  useEffect(() => {
    if (!historyPlayer) {
      setHistoryRows([]);
      return;
    }
    let active = true;
    setLoadingHistory(true);
    void fetchLetterRescuePlayerHistory(historyPlayer.id, 30)
      .then((res) => {
        if (active) setHistoryRows(res.history);
      })
      .catch(() => {
        if (active) setHistoryRows([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [historyPlayer]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lr-ranking-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl bg-white border border-sky-200 text-slate-900 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {historyPlayer ? (
              <button
                type="button"
                onClick={() => setHistoryPlayer(null)}
                aria-label="Voltar para o ranking geral"
                className="p-1.5 rounded-lg bg-white border border-amber-200 text-slate-700 hover:bg-amber-100 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <Trophy className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <h2
                id="lr-ranking-modal-title"
                className="font-display text-lg font-extrabold text-slate-950 truncate"
              >
                {historyPlayer
                  ? `Histórico de ${historyPlayer.name}`
                  : 'Ranking Geral — Salve Letras'}
              </h2>
              <p className="text-xs text-slate-600">
                {historyPlayer
                  ? `${historyPlayer.matchesPlayed} partidas · ${historyPlayer.wordsCompleted} palavras concluídas · Melhor tempo: ${formatDurationSeconds(historyPlayer.bestTimeSec)}`
                  : 'Classificação atualizada automaticamente após cada partida'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ranking"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-amber-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {!historyPlayer ? (
            <>
              {/* Sort Segmented Controls */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortBy(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      sortBy === opt.id
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Ranking Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600">
                      <th className="py-2.5 px-3 font-bold">#</th>
                      <th className="py-2.5 px-3 font-bold">Jogador</th>
                      <th className="py-2.5 px-3 font-bold text-right">Pontos</th>
                      <th className="py-2.5 px-3 font-bold text-right">Palavras</th>
                      <th className="py-2.5 px-3 font-bold text-right">Partidas</th>
                      <th className="py-2.5 px-3 font-bold text-right">Melhor Tempo</th>
                      <th className="py-2.5 px-3 font-bold text-right">Acerto</th>
                      <th className="py-2.5 px-3 font-bold text-right">Histórico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rankedPlayers.map((p, idx) => {
                      const acc = computePlayerAccuracy(p);
                      return (
                        <tr key={p.id} className="hover:bg-sky-50/50">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-700 tabular-nums">
                            {idx + 1}º
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <LetterRescueAnimalAvatar
                                avatarId={p.avatarId}
                                className="w-8 h-8 shrink-0"
                              />
                              <div className="min-w-0">
                                <span className="block font-bold text-slate-950 truncate">
                                  {p.name}
                                </span>
                                {p.nickname && (
                                  <span className="block text-[11px] text-slate-500 truncate">
                                    {p.nickname}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-extrabold text-amber-700 tabular-nums">
                            {p.totalScore.toLocaleString('pt-BR')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                            {p.wordsCompleted}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                            {p.matchesPlayed}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                            {formatDurationSeconds(p.bestTimeSec)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-sky-700 tabular-nums">
                            {acc}%
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => setHistoryPlayer(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-100 text-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              <History className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Ver</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : loadingHistory ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Carregando histórico de partidas...
            </p>
          ) : historyRows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              Este jogador ainda não concluiu nenhuma partida.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-3 font-bold">Palavra</th>
                    <th className="py-2.5 px-3 font-bold">Tema</th>
                    <th className="py-2.5 px-3 font-bold">Equipamento</th>
                    <th className="py-2.5 px-3 font-bold">Resultado</th>
                    <th className="py-2.5 px-3 font-bold text-right">Letras</th>
                    <th className="py-2.5 px-3 font-bold text-right">Tempo</th>
                    <th className="py-2.5 px-3 font-bold text-right">Pontos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyRows.map((row) => {
                    const eqName =
                      LETTER_RESCUE_EQUIPMENTS.find(
                        (e) => e.id === row.equipmentId
                      )?.name ?? row.equipmentId;
                    return (
                      <tr key={row.id}>
                        <td className="py-2.5 px-3 font-mono font-extrabold text-slate-950">
                          {row.word}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {row.themeName}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{eqName}</td>
                        <td className="py-2.5 px-3 font-bold">
                          <span
                            className={
                              row.outcome === 'won'
                                ? 'text-emerald-700'
                                : 'text-rose-600'
                            }
                          >
                            {row.outcome === 'won' ? 'Vitória' : 'Tempo Esgotado'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {row.lettersRescued}/{row.wordLength}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {formatDurationSeconds(row.elapsedSec)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-extrabold tabular-nums text-amber-700">
                          {row.score.toLocaleString('pt-BR')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

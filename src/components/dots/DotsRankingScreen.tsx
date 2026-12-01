import { useMemo, useState } from 'react';
import { ArrowLeft, Trash2, Trophy } from 'lucide-react';
import {
  DOTS_PLAYER_COLORS,
  DotsRankingFilter,
  DotsRankingRecord,
} from '../../types/dotsTypes';
import { filterDotsRanking } from '../../utils/dotsEngine';
import { DotsAvatarIcon } from './DotsIcons';

interface DotsRankingScreenProps {
  records: DotsRankingRecord[];
  onClearRanking: () => void;
  onBack: () => void;
  onStartNewMatch: () => void;
}

const FILTER_TABS: { id: DotsRankingFilter; label: string }[] = [
  { id: 'all', label: 'Melhores pontuações gerais' },
  { id: 'champions', label: 'Melhores campeões' },
  { id: 'boardSize', label: 'Por tamanho de tabuleiro' },
  { id: 'recent', label: 'Últimas partidas' },
];

function formatDatePtBr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function DotsRankingScreen({
  records,
  onClearRanking,
  onBack,
  onStartNewMatch,
}: DotsRankingScreenProps) {
  const [filter, setFilter] = useState<DotsRankingFilter>('all');
  const [selectedBoardSize, setSelectedBoardSize] = useState<string>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const availableBoardSizes = useMemo(() => {
    const set = new Set<string>(['10×10', '12×12', '15×15', '20×20']);
    for (const r of records) {
      set.add(r.boardSizeLabel);
    }
    return Array.from(set);
  }, [records]);

  const filtered = useMemo(
    () => filterDotsRanking(records, filter, selectedBoardSize),
    [records, filter, selectedBoardSize]
  );

  return (
    <div
      data-testid="dots-ranking-screen"
      className="max-w-5xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-2xl font-black text-slate-950">
              Ranking Histórico — Dots
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {records.length === 0
                ? 'Nenhuma partida concluída registrada ainda.'
                : `${records.length} registros salvos localmente neste dispositivo.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {records.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Limpar Ranking
            </button>
          )}
          {confirmClear && (
            <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-xl px-2.5 py-1.5">
              <span className="text-xs font-semibold text-rose-800">
                Apagar tudo?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearRanking();
                  setConfirmClear(false);
                }}
                className="px-2 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Sim
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Não
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Voltar
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`dots-ranking-filter-${tab.id}`}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filter === 'boardSize' && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="dots-ranking-size-select"
              className="text-xs font-semibold text-slate-600"
            >
              Tabuleiro:
            </label>
            <select
              id="dots-ranking-size-select"
              value={selectedBoardSize}
              onChange={(e) => setSelectedBoardSize(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900"
            >
              <option value="all">Todos os tamanhos</option>
              {availableBoardSizes.map((sz) => (
                <option key={sz} value={sz}>
                  {sz} pontos
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Table / Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-12 px-6 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            Nenhum registro encontrado para este filtro.
          </p>
          <p className="text-xs text-slate-500">
            Complete uma partida de Dots – Batalha de Pontos para salvar
            automaticamente as pontuações no ranking.
          </p>
          <button
            type="button"
            onClick={onStartNewMatch}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            Iniciar Nova Partida
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3 px-4 w-12">#</th>
                <th className="py-3 px-4">Jogador</th>
                <th className="py-3 px-4 text-right">Pontuação</th>
                <th className="py-3 px-4 text-right">Quadrados</th>
                <th className="py-3 px-4">Tabuleiro</th>
                <th className="py-3 px-4">Resultado</th>
                <th className="py-3 px-4">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((rec, index) => {
                const pColor = DOTS_PLAYER_COLORS[rec.playerId].solid;
                const resultText =
                  rec.result === 'campeao'
                    ? 'Campeão'
                    : rec.result === 'empate'
                      ? 'Empate'
                      : 'Vice-campeão';
                const resultTone =
                  rec.result === 'campeao'
                    ? 'text-amber-700 font-bold'
                    : rec.result === 'empate'
                      ? 'text-violet-700 font-semibold'
                      : 'text-slate-600 font-medium';

                return (
                  <tr
                    key={rec.id}
                    data-testid="dots-ranking-row"
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-500 tabular-nums">
                      {index + 1}º
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor:
                              DOTS_PLAYER_COLORS[rec.playerId].soft,
                          }}
                        >
                          <DotsAvatarIcon
                            avatar={rec.avatar}
                            color={pColor}
                            size={18}
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-950 truncate">
                            {rec.playerName}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            vs {rec.opponentName} ({rec.opponentScore} pts)
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-base font-black text-slate-950 tabular-nums">
                      {rec.score}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {rec.squaresCount}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                      {rec.boardSizeLabel}
                    </td>
                    <td className={`py-3 px-4 text-xs whitespace-nowrap ${resultTone}`}>
                      {resultText}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDatePtBr(rec.playedAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, History, Trash2, Trophy } from 'lucide-react';
import type { FarkleMatchHistoryItem } from '../../utils/farkleApi';
import type { FarkleMatchState } from '../../utils/farkleEngine';

interface FarkleHistoryViewProps {
  history: readonly FarkleMatchHistoryItem[];
  onInspectMatch: (matchId: string) => Promise<FarkleMatchState | null>;
  onDeleteMatch: (matchId: string) => Promise<void>;
}

function formatDatePtBr(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function FarkleHistoryView({
  history,
  onInspectMatch,
  onDeleteMatch,
}: FarkleHistoryViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailCache, setDetailCache] = useState<Record<string, FarkleMatchState>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleToggleExpand = async (matchId: string) => {
    if (expandedId === matchId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(matchId);
    if (!detailCache[matchId]) {
      setLoadingId(matchId);
      try {
        const detail = await onInspectMatch(matchId);
        if (detail) {
          setDetailCache((prev) => ({ ...prev, [matchId]: detail }));
        }
      } finally {
        setLoadingId(null);
      }
    }
  };

  return (
    <section
      data-testid="farkle-history-view"
      aria-labelledby="farkle-history-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="farkle-history-heading"
            className="font-display text-lg font-bold text-slate-950"
          >
            Histórico de Partidas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Todas as partidas encerradas ficam salvas no banco SQLite para consulta a qualquer momento.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
          {history.length}{' '}
          {history.length === 1 ? 'partida registrada' : 'partidas registradas'}
        </span>
      </div>

      {history.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <History className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">
            Nenhuma partida finalizada ainda.
          </p>
          <p className="text-xs text-slate-500">
            Inicie e conclua uma partida de Farkle Imagens para consultar o histórico completo aqui.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {history.map((item) => {
            const isExpanded = expandedId === item.id;
            const detail = detailCache[item.id];
            return (
              <li
                key={item.id}
                data-testid={`farkle-history-item-${item.id}`}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        {formatDatePtBr(item.finishedAt ?? item.startedAt)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {item.roundLimit !== null
                          ? `${item.roundLimit} rodadas`
                          : `Livre (${item.totalRounds} ${
                              item.totalRounds === 1 ? 'rodada' : 'rodadas'
                            })`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {item.participants.length} participantes
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Trophy
                        className="w-4 h-4 text-amber-500 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-display text-base font-bold text-slate-950">
                        {item.isTie ? 'Empate: ' : 'Vencedor: '}
                        {item.winnerNames.join(' & ')}
                      </span>
                      <span className="font-mono text-sm font-bold text-[#0D6E52] tabular-nums">
                        ({item.topScore} pts)
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      {item.participants
                        .map((p) => `${p.name}: ${p.score} pts`)
                        .join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleExpand(item.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <span>{isExpanded ? 'Ocultar detalhes' : 'Ver detalhes'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void onDeleteMatch(item.id)}
                      aria-label="Excluir partida do histórico"
                      className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100 bg-slate-50/70 space-y-4">
                    {/* Individual Results Table */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {item.participants.map((p, idx) => (
                        <div
                          key={p.id}
                          className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-xs font-bold text-slate-400 tabular-nums">
                              {idx + 1}º
                            </span>
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: p.color }}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {p.name}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {p.roundsPlayed}{' '}
                                {p.roundsPlayed === 1 ? 'rodada' : 'rodadas'}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-sm font-bold text-slate-950 tabular-nums">
                            {p.score} pts
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Detailed Roll Log */}
                    {loadingId === item.id ? (
                      <p className="text-xs text-slate-500">
                        Carregando lançamentos da partida...
                      </p>
                    ) : detail && detail.rollHistory.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-slate-700">
                          Lançamentos ({detail.rollHistory.length})
                        </p>
                        <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {detail.rollHistory.map((r) => (
                            <li
                              key={r.id}
                              className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2"
                            >
                              <span className="text-slate-700 truncate">
                                <strong>R{r.roundNumber}</strong> · {r.playerName} · Dados [
                                {r.allDiceValues.join(', ')}]
                              </span>
                              <span
                                className={`font-mono font-bold tabular-nums shrink-0 ${
                                  r.isSixOnesPenalty
                                    ? 'text-rose-600'
                                    : r.isStraightSwap
                                      ? 'text-violet-700'
                                      : r.pointsEarned > 0
                                        ? 'text-emerald-700'
                                        : 'text-slate-500'
                                }`}
                              >
                                {r.isSixOnesPenalty
                                  ? '6×1 · Placar zerado'
                                  : r.isStraightSwap
                                    ? '1-6 · Placares invertidos'
                                    : `+${r.pointsEarned} pts`}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Nenhum lançamento registrado nesta partida.
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

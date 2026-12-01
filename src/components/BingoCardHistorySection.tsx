import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  BINGO_CARD_COLUMNS_COUNT,
  BINGO_CARD_TOTAL_NUMBERS,
  BingoCardHistoryScope,
  BingoGeneratedCardRecord,
  countBingoCardHits,
  evaluateBingoCardRows,
  filterBingoCardHistory,
  formatBingoNumber,
  getBingoBallTheme,
  getBingoDecadeColumns,
} from '../utils/bingoEngine';
import { downloadBingoCardPdf } from '../utils/pdfExporter';

interface BingoCardHistorySectionProps {
  history: BingoGeneratedCardRecord[];
  currentGameNumber: number;
  drawnNumbers: number[];
  onDeleteCard: (cardId: string) => void;
  onClearHistory: () => void;
}

function formatCardTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}

export function BingoCardHistorySection({
  history,
  currentGameNumber,
  drawnNumbers,
  onDeleteCard,
  onClearHistory,
}: BingoCardHistorySectionProps) {
  const [scope, setScope] = useState<BingoCardHistoryScope>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Automatically expand the newest card whenever a new one is added to history
  const newestId = history[0]?.id ?? null;
  useEffect(() => {
    if (!newestId) return;
    setExpandedIds((prev) =>
      prev[newestId] !== undefined ? prev : { ...prev, [newestId]: true }
    );
  }, [newestId]);

  const decadeColumns = useMemo(() => getBingoDecadeColumns(), []);
  const drawnSet = useMemo(() => new Set(drawnNumbers), [drawnNumbers]);
  const lastDrawnNumber =
    drawnNumbers.length > 0 ? drawnNumbers[drawnNumbers.length - 1] : null;

  const currentGameCount = useMemo(
    () => history.filter((c) => c.gameNumber === currentGameNumber).length,
    [history, currentGameNumber]
  );

  const visibleCards = useMemo(
    () => filterBingoCardHistory(history, scope, currentGameNumber),
    [history, scope, currentGameNumber]
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="bingo-historico-cartoes"
      aria-labelledby="titulo-historico-cartoes-bingo"
      data-testid="bingo-card-history-section"
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 scroll-mt-20"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-start gap-2.5">
          <span className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-[#0F5132] flex items-center justify-center shrink-0 mt-0.5">
            <History className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="titulo-historico-cartoes-bingo"
              className="font-display text-lg sm:text-xl font-bold text-slate-950 flex items-center gap-2 flex-wrap"
            >
              <span>Histórico de Cartões Gerados</span>
              <span
                data-testid="bingo-card-history-count"
                className="font-mono text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md tabular-nums"
              >
                {history.length} {history.length === 1 ? 'cartão' : 'cartões'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Cartões armazenados na ordem exata de escolha das 5 linhas horizontais, com conferência ao vivo e download em PDF.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {history.length > 0 && (
            <div
              role="group"
              aria-label="Filtrar histórico de cartões"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setScope('all')}
                aria-pressed={scope === 'all'}
                className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  scope === 'all'
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todos ({history.length})
              </button>
              <button
                type="button"
                onClick={() => setScope('current')}
                aria-pressed={scope === 'current'}
                className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  scope === 'current'
                    ? 'bg-white text-[#0F5132] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Jogo #{currentGameNumber} ({currentGameCount})
              </button>
            </div>
          )}

          {history.length > 0 &&
            (!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                data-testid="bingo-history-clear-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-700 bg-white border border-slate-200 hover:border-red-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Limpar histórico</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 text-xs">
                <span className="font-medium text-red-900">Apagar todos?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  data-testid="bingo-history-confirm-clear-btn"
                  className="font-bold text-red-700 hover:underline cursor-pointer"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="font-medium text-slate-600 hover:underline cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* Empty State or Cards List */}
      {visibleCards.length === 0 ? (
        <div
          data-testid="bingo-card-history-empty"
          className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center space-y-1"
        >
          <p className="text-sm font-semibold text-slate-800">
            {history.length === 0
              ? 'Nenhum cartão gerado ainda.'
              : `Nenhum cartão gerado especificamente para o Jogo #${currentGameNumber}.`}
          </p>
          <p className="text-xs text-slate-500">
            Clique em <strong className="text-slate-700">Gerar Cartão</strong> antes de iniciar o sorteio para escolher ou sortear 50 números e armazená-los automaticamente no histórico.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleCards.map((card) => {
            const isCurrentGame = card.gameNumber === currentGameNumber;
            const totalHits = isCurrentGame
              ? countBingoCardHits(card.numbers, drawnNumbers)
              : 0;
            const rowEvals = evaluateBingoCardRows(
              card.numbers,
              isCurrentGame ? drawnNumbers : []
            );
            const winningRow = isCurrentGame
              ? rowEvals.find((r) => r.isComplete) ?? null
              : null;
            const bestRowHits = isCurrentGame
              ? Math.max(0, ...rowEvals.map((r) => r.hits))
              : 0;
            const isExpanded = Boolean(expandedIds[card.id]);

            return (
              <article
                key={card.id}
                data-testid="bingo-history-card-item"
                data-card-id={card.id}
                className={`rounded-xl border transition-colors ${
                  winningRow
                    ? 'border-amber-400 bg-amber-50/60'
                    : isCurrentGame
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                {/* Card Summary Header */}
                <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md border tabular-nums ${
                          isCurrentGame
                            ? 'bg-[#0F5132] border-[#0F5132] text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        Jogo #{card.gameNumber}
                      </span>
                      <span className="font-display text-sm sm:text-base font-bold text-slate-950">
                        Cartão #{card.cardSequence}
                      </span>
                      {card.label && (
                        <span className="text-xs sm:text-sm font-semibold text-slate-700 truncate">
                          · {card.label}
                        </span>
                      )}
                      {isCurrentGame && (
                        <span
                          data-testid="bingo-history-card-hits"
                          className={`inline-flex items-center gap-1 font-mono text-xs font-bold px-2 py-0.5 rounded-md tabular-nums ${
                            winningRow
                              ? 'bg-amber-400 text-slate-950'
                              : bestRowHits > 0
                                ? 'bg-emerald-100 text-[#0F5132]'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {winningRow && (
                            <Trophy className="w-3 h-3" aria-hidden="true" />
                          )}
                          <span>
                            {winningRow
                              ? `GANHADORA · Linha ${winningRow.rowNumber} (10/10)`
                              : `Melhor linha: ${bestRowHits}/${BINGO_CARD_COLUMNS_COUNT} · ${totalHits}/${BINGO_CARD_TOTAL_NUMBERS}`}
                          </span>
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
                      Gerado em {formatCardTimestamp(card.createdAt)} ·{' '}
                      {card.numbers.length} números (5 linhas horizontais de 10 números)
                    </p>
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleExpand(card.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Ocultar</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Ver números</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadBingoCardPdf(
                          card.numbers,
                          card.gameNumber,
                          card.label
                        )
                      }
                      data-testid="bingo-history-download-pdf-btn"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F5132] bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Baixar PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteCard(card.id)}
                      aria-label={`Excluir Cartão #${card.cardSequence} do Jogo #${card.gameNumber}`}
                      data-testid="bingo-history-delete-btn"
                      className="p-1.5 text-slate-500 hover:text-red-700 bg-white border border-slate-200 hover:border-red-300 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Expanded 5 Horizontal Rows × 10 Decade Columns Grid */}
                {isExpanded && (
                  <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-1 border-t border-slate-200/80">
                    <div className="overflow-x-auto pt-2.5">
                      <div className="space-y-1.5 min-w-[600px]">
                        {/* Column Decade Headers */}
                        <div className="grid grid-cols-12 gap-1 items-center">
                          <span className="font-mono text-[10px] font-bold text-slate-400 text-center">
                            Linha
                          </span>
                          {decadeColumns.map((col) => {
                            const colTheme = getBingoBallTheme(col.min);
                            return (
                              <div
                                key={col.decadeIndex}
                                className="rounded-md py-1 px-1 text-center border border-slate-200/80"
                                style={{ backgroundColor: colTheme.labelBg }}
                              >
                                <span
                                  className="block font-mono text-[10px] font-bold tabular-nums leading-tight"
                                  style={{ color: colTheme.bg }}
                                >
                                  {col.label}
                                </span>
                              </div>
                            );
                          })}
                          <span className="font-mono text-[10px] font-bold text-slate-400 text-center">
                            Acertos
                          </span>
                        </div>

                        {/* 5 Horizontal Rows in Exact Selection Order */}
                        {rowEvals.map((row) => (
                          <div
                            key={row.rowNumber}
                            data-testid={`bingo-history-row-${row.rowNumber}`}
                            data-row-complete={row.isComplete ? 'true' : 'false'}
                            className={`grid grid-cols-12 gap-1 items-center rounded-lg p-0.5 ${
                              row.isComplete
                                ? 'bg-amber-200/70 ring-1 ring-amber-400'
                                : ''
                            }`}
                          >
                            <span
                              className={`font-mono text-[10px] font-bold text-center ${
                                row.isComplete
                                  ? 'text-amber-950'
                                  : 'text-slate-500'
                              }`}
                            >
                              L{row.rowNumber}
                            </span>

                            {row.numbers.map((num) => {
                              const isMarked = isCurrentGame && drawnSet.has(num);
                              const isLatest =
                                isCurrentGame && num === lastDrawnNumber;
                              return (
                                <div
                                  key={num}
                                  className={`h-7 rounded-md flex items-center justify-center font-mono text-xs tabular-nums ${
                                    isLatest
                                      ? 'bg-amber-400 text-slate-950 font-extrabold ring-1 ring-slate-950'
                                      : isMarked
                                        ? 'bg-[#0F5132] text-white font-bold'
                                        : 'bg-white text-slate-800 font-semibold border border-slate-200'
                                  }`}
                                >
                                  {formatBingoNumber(num)}
                                </div>
                              );
                            })}

                            <span
                              className={`font-mono text-[10px] font-bold text-center tabular-nums ${
                                row.isComplete
                                  ? 'text-amber-950'
                                  : row.hits > 0
                                    ? 'text-[#0F5132]'
                                    : 'text-slate-400'
                              }`}
                            >
                              {isCurrentGame ? `${row.hits}/10` : '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

import { Clock, Medal, Trophy } from 'lucide-react';
import {
  formatMarinePlayTime,
  MarineRankingEntry,
} from '../../utils/marineRescueEngine';
import { MarineCharacterAvatar } from './MarineCharacterAvatar';

interface MarineRankingBoardProps {
  entries: MarineRankingEntry[];
  highlightId?: number | null;
  maxRows?: number;
  compact?: boolean;
  emptyMessage?: string;
}

export function MarineRankingBoard({
  entries,
  highlightId = null,
  maxRows = 10,
  compact = false,
  emptyMessage = 'Nenhuma partida registrada ainda. Seja o primeiro no ranking!',
}: MarineRankingBoardProps) {
  const visible = entries.slice(0, maxRows);

  if (visible.length === 0) {
    return (
      <div className="rounded-xl border border-cyan-300/15 bg-[#082B47]/70 px-4 py-4 text-center">
        <p className="text-xs text-cyan-200/80">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div
      data-testid="marine-ranking-list"
      className="rounded-xl border border-cyan-300/20 bg-[#051F36]/85 overflow-hidden"
    >
      <div
        className={`grid grid-cols-[2.25rem_1fr_auto_auto] items-center gap-2 px-3 py-1.5 border-b border-cyan-300/15 bg-[#072947] text-[10px] font-bold uppercase tracking-wider text-cyan-300`}
      >
        <span className="text-center">#</span>
        <span>Jogador</span>
        <span className="text-right">Tempo</span>
        <span className="text-right min-w-[4.5rem]">Pontos</span>
      </div>

      <ul className="divide-y divide-cyan-300/10">
        {visible.map((entry, idx) => {
          const rank = idx + 1;
          const isHighlighted =
            highlightId !== null && entry.id === highlightId;
          const rankColor =
            rank === 1
              ? 'text-amber-300'
              : rank === 2
                ? 'text-slate-200'
                : rank === 3
                  ? 'text-orange-300'
                  : 'text-cyan-200/75';

          return (
            <li
              key={entry.id}
              data-ranking-row={rank}
              className={`grid grid-cols-[2.25rem_1fr_auto_auto] items-center gap-2 px-3 ${
                compact ? 'py-1.5' : 'py-2'
              } text-xs transition-colors ${
                isHighlighted
                  ? 'bg-amber-400/20 ring-1 ring-inset ring-amber-300/60'
                  : 'hover:bg-sky-900/40'
              }`}
            >
              {/* Position */}
              <div className="flex items-center justify-center">
                {rank === 1 ? (
                  <Trophy
                    className="w-4 h-4 text-amber-300"
                    aria-label="1º lugar"
                  />
                ) : rank <= 3 ? (
                  <Medal
                    className={`w-4 h-4 ${rankColor}`}
                    aria-label={`${rank}º lugar`}
                  />
                ) : (
                  <span
                    className={`font-mono text-[11px] font-bold tabular-nums ${rankColor}`}
                  >
                    {rank}º
                  </span>
                )}
              </div>

              {/* Player + Avatar + Level */}
              <div className="flex items-center gap-2 min-w-0">
                <MarineCharacterAvatar
                  characterId={entry.characterId}
                  className={compact ? 'w-6 h-6 shrink-0' : 'w-7 h-7 shrink-0'}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-white truncate">
                      {entry.playerName}
                    </span>
                    {entry.outcome === 'won' && (
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-300 shrink-0">
                        Campeão
                      </span>
                    )}
                  </div>
                  {!compact && (
                    <span className="block text-[10px] text-cyan-200/75 tabular-nums">
                      Nível {entry.levelReached} · {entry.animalsRescued}{' '}
                      resgatados
                    </span>
                  )}
                </div>
              </div>

              {/* Play Time */}
              <div className="inline-flex items-center justify-end gap-1 font-mono text-[11px] font-semibold text-cyan-100 tabular-nums">
                <Clock
                  className="w-3 h-3 text-cyan-300/80 shrink-0"
                  aria-hidden="true"
                />
                <span>{formatMarinePlayTime(entry.durationSec)}</span>
              </div>

              {/* Score */}
              <div className="text-right min-w-[4.5rem] font-display font-extrabold text-amber-300 tabular-nums">
                {entry.score.toLocaleString('pt-BR')}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

import { useState } from 'react';
import { Shield, Swords, Trophy, XCircle } from 'lucide-react';
import {
  formatBeatenRanges,
  formatCardNumber,
  getCardName,
} from '../../utils/knightCardsEngine';
import { getKnightCardTheme, KnightCardArtwork } from './KnightCardArtwork';

const KNIGHT_CREST_IMAGE =
  '/src/assets/images/knight_cards_crest_1795804786764.jpg';

export type KnightCardOutcome = 'neutral' | 'winner' | 'loser' | 'draw';

interface KnightCard3DProps {
  cardNumber: number | null;
  isRevealed: boolean;
  outcome?: KnightCardOutcome;
  ownerLabel?: string;
  sourceLabel?: string;
  customName?: string;
  customImageUrl?: string | null;
  customBackImageUrl?: string | null;
  size?: 'md' | 'lg';
  testId?: string;
}

export function KnightCard3D({
  cardNumber,
  isRevealed,
  outcome = 'neutral',
  ownerLabel,
  sourceLabel,
  customName,
  customImageUrl,
  customBackImageUrl,
  size = 'lg',
  testId,
}: KnightCard3DProps) {
  const [backImgFailed, setBackImgFailed] = useState(false);

  const safeNumber = cardNumber ?? 1;
  const theme = getKnightCardTheme(safeNumber);
  const formattedNumber = cardNumber ? formatCardNumber(cardNumber) : '---';
  const cardName =
    customName && customName.trim().length > 0
      ? customName.trim()
      : cardNumber
        ? getCardName(cardNumber)
        : 'Carta Oculta';
  const beatsLabel = cardNumber ? formatBeatenRanges(cardNumber) : '';

  const sizeClass =
    size === 'lg'
      ? 'w-[152px] h-[232px] sm:w-[192px] sm:h-[286px] xl:w-[208px] xl:h-[308px]'
      : 'w-[140px] h-[212px] sm:w-[168px] sm:h-[252px]';

  // Apply scale strictly on the outer perspective container (never on preserve-3d inner!)
  // so 3D backface-visibility never flattens on the losing card.
  const outerMotionClass =
    outcome === 'winner'
      ? 'scale-[1.03]'
      : outcome === 'loser'
        ? 'scale-[0.97]'
        : 'scale-100';

  const frontOutcomeFrameClass =
    outcome === 'winner'
      ? 'ring-3 ring-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.55)]'
      : outcome === 'loser'
        ? 'ring-3 ring-rose-500 shadow-[0_0_24px_rgba(225,29,72,0.45)]'
        : outcome === 'draw'
          ? 'ring-2 ring-amber-400 shadow-[0_0_22px_rgba(245,158,11,0.45)]'
          : 'ring-1 ring-amber-300/35 shadow-[0_14px_30px_rgba(0,0,0,0.58)]';

  return (
    <div
      data-testid={testId}
      data-revealed={isRevealed ? 'true' : 'false'}
      data-outcome={outcome}
      className="flex flex-col items-center gap-1.5"
    >
      {ownerLabel && (
        <div className="flex items-center justify-center gap-1 text-[11px] sm:text-xs font-semibold tracking-wide text-slate-200 max-w-[156px] sm:max-w-[215px]">
          <span className="truncate">{ownerLabel}</span>
          {sourceLabel && (
            <>
              <span aria-hidden="true" className="text-slate-500 shrink-0">
                ·
              </span>
              <span className="text-[10px] sm:text-[11px] font-medium text-amber-300/90 truncate">
                {sourceLabel}
              </span>
            </>
          )}
        </div>
      )}

      <div
        className={`bks-perspective ${sizeClass} ${outerMotionClass} transition-transform duration-300`}
      >
        <div
          className={`bks-card-inner ${isRevealed ? 'bks-is-flipped' : ''}`}
        >
          {/* BACK FACE (Verso da carta — sem números ou indícios) */}
          <div className="bks-card-face bks-card-face-back rounded-2xl bg-[#0B1224] border-2 border-[#C9A24B]/70 p-1.5 sm:p-2 flex flex-col shadow-[0_14px_30px_rgba(0,0,0,0.58)]">
            <div className="relative flex-1 rounded-xl border border-[#E5C77B]/40 bg-gradient-to-b from-[#111C38] via-[#0B1224] to-[#080D1B] overflow-hidden flex flex-col items-center justify-center p-2.5">
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-lg border border-dashed border-[#C9A24B]/30 pointer-events-none z-10"
              />

              {customBackImageUrl ? (
                <img
                  src={customBackImageUrl}
                  alt="Verso personalizado do baralho Cavaleiro das Cartas"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : !backImgFailed ? (
                <>
                  <img
                    src={KNIGHT_CREST_IMAGE}
                    alt="Verso da carta Cavaleiro das Cartas"
                    referrerPolicy="no-referrer"
                    onError={() => setBackImgFailed(true)}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-[#D4AF37]/80 shadow-[0_0_24px_rgba(212,175,55,0.28)]"
                  />
                  <div className="mt-3 text-center relative z-10">
                    <p className="font-display text-[10px] sm:text-xs font-bold tracking-[0.22em] text-[#E5C77B] uppercase">
                      Cavaleiro
                    </p>
                    <p className="text-[9px] sm:text-[10px] tracking-[0.2em] text-slate-300/80 uppercase mt-0.5">
                      das Cartas
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#162344] border-2 border-[#D4AF37]/80 flex items-center justify-center">
                    <Swords
                      className="w-9 h-9 text-[#E5C77B]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-3 text-center relative z-10">
                    <p className="font-display text-[10px] sm:text-xs font-bold tracking-[0.22em] text-[#E5C77B] uppercase">
                      Cavaleiro
                    </p>
                    <p className="text-[9px] sm:text-[10px] tracking-[0.2em] text-slate-300/80 uppercase mt-0.5">
                      das Cartas
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* FRONT FACE (Frente da carta) */}
          <div
            className={`bks-card-face bks-card-face-front rounded-2xl p-1.5 flex flex-col border-2 ${frontOutcomeFrameClass}`}
            style={{
              background: `linear-gradient(165deg, ${theme.surfaceTop} 0%, #0A0F1D 58%, ${theme.surfaceBottom} 100%)`,
              borderColor:
                outcome === 'winner'
                  ? '#34D399'
                  : outcome === 'loser'
                    ? '#F43F5E'
                    : theme.primary,
            }}
          >
            <div className="relative flex-1 rounded-xl border border-white/12 bg-slate-950/65 flex flex-col overflow-hidden p-1.5 sm:p-2.5">
              {/* Subtle crimson defeat tint inside front face only (never breaks preserve-3d) */}
              {outcome === 'loser' && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-rose-950/25 pointer-events-none z-10"
                />
              )}

              {/* Top Row: Highlighted Card Number + Outcome Marker */}
              <div className="relative z-20 flex items-center justify-between gap-1 shrink-0">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span
                    className="font-mono text-lg sm:text-2xl font-extrabold leading-none tabular-nums tracking-tight shrink-0"
                    style={{ color: theme.primary }}
                  >
                    {formattedNumber}
                  </span>
                  <span className="hidden sm:inline text-[10px] font-medium text-slate-400 truncate max-w-[78px]">
                    {theme.orderName}
                  </span>
                </div>

                {outcome === 'winner' ? (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-[10px] font-bold text-emerald-300 shrink-0 whitespace-nowrap">
                    <Trophy className="w-2.5 h-2.5" aria-hidden="true" />
                    Venceu
                  </span>
                ) : outcome === 'loser' ? (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-[10px] font-bold text-rose-300 shrink-0 whitespace-nowrap">
                    <XCircle className="w-2.5 h-2.5" aria-hidden="true" />
                    Perdeu
                  </span>
                ) : outcome === 'draw' ? (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-[10px] font-bold text-amber-300 shrink-0 whitespace-nowrap">
                    <Shield className="w-2.5 h-2.5" aria-hidden="true" />
                    Empate
                  </span>
                ) : null}
              </div>

              {/* Center: Exclusive Illustration OR Custom Uploaded Image */}
              <div className="relative z-20 flex-1 min-h-0 my-1 flex items-center justify-center">
                {cardNumber !== null && (
                  <div className="w-full h-full max-w-[114px] max-h-[114px] sm:max-w-[144px] sm:max-h-[144px] rounded-xl overflow-hidden">
                    {customImageUrl ? (
                      <img
                        src={customImageUrl}
                        alt={cardName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover rounded-xl border border-white/15"
                      />
                    ) : (
                      <KnightCardArtwork cardNumber={cardNumber} />
                    )}
                  </div>
                )}
              </div>

              {/* Card Name */}
              <div className="relative z-20 text-center shrink-0 mb-1 px-1">
                <p className="font-display text-xs sm:text-sm font-bold text-white leading-tight truncate">
                  {cardName}
                </p>
              </div>

              {/* Bottom Strip: Defeat Ranges */}
              <div className="relative z-20 shrink-0 rounded-lg bg-slate-900/90 border border-white/12 px-1.5 py-1 sm:px-2 sm:py-1.5 text-center">
                <p className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-amber-300 uppercase leading-none">
                  Vence
                </p>
                <p className="font-mono text-[10px] sm:text-[11px] font-semibold text-slate-100 tabular-nums mt-0.5 leading-snug">
                  {beatsLabel}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

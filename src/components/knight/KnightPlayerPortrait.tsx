import { useEffect, useState } from 'react';
import { Crown, Pencil, Shield } from 'lucide-react';
import type { KnightPlayerProfileId } from '../../utils/knightCardsApi';
import type { KnightCardOutcome } from './KnightCard3D';

interface KnightPlayerPortraitProps {
  playerId: KnightPlayerProfileId;
  name: string;
  imageUrl: string;
  variant?: 'stage' | 'hud' | 'setup' | 'mobile-stage';
  outcome?: KnightCardOutcome;
  isActiveChooser?: boolean;
  onEditClick?: () => void;
  testId?: string;
}

export function KnightPlayerPortrait({
  playerId,
  name,
  imageUrl,
  variant = 'stage',
  outcome = 'neutral',
  isActiveChooser = false,
  onEditClick,
  testId,
}: KnightPlayerPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const isP1 = playerId === 'p1';
  const accentText = isP1 ? 'text-sky-300' : 'text-amber-300';
  const fallbackBg = isP1
    ? 'from-[#0E2440] to-[#081224]'
    : 'from-[#3A1E14] to-[#120A0E]';
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || (isP1 ? 'J1' : 'J2');

  if (variant === 'hud') {
    return (
      <button
        type="button"
        onClick={onEditClick}
        data-testid={testId}
        aria-label={`Editar perfil de ${name}`}
        className={`group relative w-11 h-11 rounded-xl overflow-hidden border shrink-0 transition-all cursor-pointer ${
          isActiveChooser
            ? 'border-[#E5C77B] ring-2 ring-[#E5C77B]/45'
            : isP1
              ? 'border-sky-400/55 hover:border-sky-300'
              : 'border-amber-400/55 hover:border-amber-300'
        }`}
      >
        {!imgFailed ? (
          <img
            src={imageUrl}
            alt={`Retrato de ${name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-b ${fallbackBg} flex items-center justify-center font-display text-xs font-extrabold ${accentText}`}
          >
            {initials}
          </div>
        )}
        <span className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/45 transition-colors flex items-center justify-center">
          <Pencil
            className="w-3.5 h-3.5 text-white opacity-0 group-hover:opacity-100 transition-opacity"
            aria-hidden="true"
          />
        </span>
      </button>
    );
  }

  if (variant === 'mobile-stage') {
    const borderClass =
      outcome === 'winner'
        ? 'border-emerald-400 ring-1 ring-emerald-400/60'
        : outcome === 'loser'
          ? 'border-rose-400/70'
          : isActiveChooser
            ? 'border-[#E5C77B]'
            : isP1
              ? 'border-sky-400/50'
              : 'border-amber-400/50';

    return (
      <button
        type="button"
        onClick={onEditClick}
        data-testid={testId}
        aria-label={`Editar jogador ${name}`}
        className={`relative w-10 h-12 rounded-lg overflow-hidden border bg-[#090F1E] shrink-0 cursor-pointer ${borderClass}`}
      >
        {!imgFailed ? (
          <img
            src={imageUrl}
            alt={`Retrato de ${name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-b ${fallbackBg} flex items-center justify-center font-display text-[11px] font-extrabold ${accentText}`}
          >
            {initials}
          </div>
        )}
      </button>
    );
  }

  if (variant === 'setup') {
    return (
      <button
        type="button"
        onClick={onEditClick}
        data-testid={testId}
        aria-label={`Personalizar imagem e nome de ${name}`}
        className={`group relative w-16 h-22 sm:w-[74px] sm:h-[98px] rounded-xl overflow-hidden border shrink-0 shadow-lg transition-all cursor-pointer ${
          isP1
            ? 'border-sky-400/55 hover:border-sky-300'
            : 'border-amber-400/55 hover:border-amber-300'
        }`}
      >
        {!imgFailed ? (
          <img
            src={imageUrl}
            alt={`Cavaleiro de ${name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-b ${fallbackBg} flex flex-col items-center justify-center gap-1`}
          >
            <Shield className={`w-5 h-5 ${accentText}`} aria-hidden="true" />
            <span className={`font-display text-xs font-extrabold ${accentText}`}>
              {initials}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-slate-950/90 to-transparent flex items-end justify-center pb-1"
        >
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/90">
            <Pencil className="w-2.5 h-2.5 text-[#E5C77B]" />
            Editar
          </span>
        </div>
      </button>
    );
  }

  // Default: 'stage' — Dramatic vertical 3:4 portrait right beside the battle card on desktop/tablet
  const stageBorder =
    outcome === 'winner'
      ? 'border-emerald-400 ring-2 ring-emerald-400/55 shadow-[0_0_26px_rgba(16,185,129,0.42)] scale-[1.03]'
      : outcome === 'loser'
        ? 'border-rose-500/60 opacity-80'
        : isActiveChooser
          ? 'border-[#E5C77B] ring-1 ring-[#E5C77B]/50 shadow-[0_0_20px_rgba(201,162,75,0.28)]'
          : isP1
            ? 'border-sky-400/45 hover:border-sky-300'
            : 'border-amber-400/45 hover:border-amber-300';

  return (
    <button
      type="button"
      onClick={onEditClick}
      data-testid={testId}
      aria-label={`Editar nome e imagem de ${name}`}
      className={`group relative w-[108px] h-[162px] lg:w-[116px] lg:h-[176px] xl:w-[140px] xl:h-[208px] rounded-2xl overflow-hidden border-2 bg-[#090F1E] transition-all duration-200 shrink-0 text-left cursor-pointer ${stageBorder}`}
    >
      {!imgFailed ? (
        <img
          src={imageUrl}
          alt={`Cavaleiro ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top group-hover:scale-[1.04] transition-transform duration-300"
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-b ${fallbackBg} flex flex-col items-center justify-center gap-2`}
        >
          <Shield className={`w-8 h-8 ${accentText}`} aria-hidden="true" />
          <span className={`font-display text-lg font-extrabold ${accentText}`}>
            {initials}
          </span>
        </div>
      )}

      {/* Top right subtle status/edit affordance */}
      <div className="absolute top-2 right-2 flex items-center gap-1">
        {outcome === 'winner' ? (
          <span className="w-6 h-6 rounded-lg bg-emerald-500/90 text-slate-950 flex items-center justify-center shadow">
            <Crown className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        ) : (
          <span className="w-6 h-6 rounded-lg bg-slate-950/75 border border-white/15 text-slate-200 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Pencil className="w-3 h-3 text-[#E5C77B]" aria-hidden="true" />
          </span>
        )}
      </div>

      {/* Bottom contrast scrim with player name */}
      <div className="absolute inset-x-0 bottom-0 pt-8 pb-2.5 px-2.5 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent">
        <p className={`text-[10px] font-bold uppercase tracking-wider ${accentText}`}>
          {isP1 ? 'Jogador 1' : 'Jogador 2'}
        </p>
        <p className="font-display text-xs xl:text-sm font-extrabold text-white truncate leading-tight">
          {name}
        </p>
      </div>
    </button>
  );
}

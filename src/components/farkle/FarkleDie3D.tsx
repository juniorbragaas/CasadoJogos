import { motion } from 'motion/react';
import { Check, Lock } from 'lucide-react';
import type {
  FarkleCustomCard,
  FarkleDiceDisplayMode,
  FarkleDieState,
  FarkleFaceValue,
} from '../../utils/farkleEngine';

interface FarkleDie3DProps {
  die: FarkleDieState;
  displayMode: FarkleDiceDisplayMode;
  customCards: readonly FarkleCustomCard[];
  isRolling: boolean;
  rollDurationSec: number;
  spinCycle: number;
  isSelected: boolean;
  isAvailableInCombo: boolean;
  isPenaltySixOnes: boolean;
  isStraightSwap?: boolean;
  canSelect?: boolean;
  onToggleSelect?: (index: number) => void;
}

/**
 * Exact 3D cube Euler rotations that bring each face (1..6) flush to the front camera.
 * Face geometry:
 * 1: front  rotateY(0deg)
 * 2: right  rotateY(90deg)  -> camera sees it when cube rotates Y by -90deg
 * 3: top    rotateX(90deg)  -> camera sees it when cube rotates X by -90deg
 * 4: bottom rotateX(-90deg) -> camera sees it when cube rotates X by +90deg
 * 5: left   rotateY(-90deg) -> camera sees it when cube rotates Y by +90deg
 * 6: back   rotateY(180deg) -> camera sees it when cube rotates Y by 180deg
 */
const FACE_TARGET_ROTATION: Record<
  FarkleFaceValue,
  { rx: number; ry: number }
> = {
  1: { rx: 0, ry: 0 },
  2: { rx: 0, ry: -90 },
  3: { rx: -90, ry: 0 },
  4: { rx: 90, ry: 0 },
  5: { rx: 0, ry: 90 },
  6: { rx: 0, ry: 180 },
};

const PIP_LAYOUTS: Record<FarkleFaceValue, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function NumericFaceContent({ value }: { value: FarkleFaceValue }) {
  const pips = PIP_LAYOUTS[value];
  const isAce = value === 1;

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#FFFFFF] via-[#F8FAFC] to-[#E2E8F0] border-2 border-slate-300/90 rounded-[0.875rem] shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),inset_0_-3px_6px_rgba(15,23,42,0.14)] p-2.5 flex items-center justify-center">
      <div className="grid grid-cols-3 grid-rows-3 w-full h-full gap-1 place-items-center">
        {Array.from({ length: 9 }, (_, cell) => {
          const active = pips.includes(cell);
          return (
            <span
              key={cell}
              className={`rounded-full transition-none ${
                active
                  ? isAce
                    ? 'w-4 h-4 sm:w-5 sm:h-5 bg-[#BE123C] shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]'
                    : 'w-2.5 h-2.5 sm:w-3 sm:h-3 bg-slate-900 shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]'
                  : 'w-2.5 h-2.5 opacity-0'
              }`}
            />
          );
        })}
      </div>
      <span className="absolute bottom-1 right-1.5 font-mono text-[9px] font-bold text-slate-400 tabular-nums select-none">
        {value}
      </span>
    </div>
  );
}

function CustomCardFaceContent({
  value,
  card,
}: {
  value: FarkleFaceValue;
  card: FarkleCustomCard | undefined;
}) {
  const hasImage = Boolean(card?.imageUrl);
  const label = card?.name?.trim() || `Carta ${value}`;

  return (
    <div className="relative w-full h-full bg-white border-2 border-amber-300/90 rounded-[0.875rem] shadow-[inset_0_1px_4px_rgba(255,255,255,0.9),inset_0_-3px_6px_rgba(15,23,42,0.18)] overflow-hidden flex flex-col items-center justify-center">
      {hasImage && card?.imageUrl ? (
        <img
          src={card.imageUrl}
          alt={`${label} (valor ${value})`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover select-none pointer-events-none"
          draggable={false}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-emerald-50 via-white to-amber-50 flex flex-col items-center justify-center p-1.5 text-center">
          <span className="font-display text-2xl sm:text-3xl font-bold text-emerald-900 leading-none tabular-nums">
            {value}
          </span>
          <span className="mt-1 text-[9px] font-semibold text-slate-600 line-clamp-1 px-1">
            {label}
          </span>
        </div>
      )}

      {/* Subtle corner numeric value badge so math stays unmistakable */}
      <span className="absolute top-1 left-1 min-w-5 h-5 px-1 rounded-md bg-slate-950/85 text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs">
        {value}
      </span>

      {hasImage && (
        <span className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-gradient-to-t from-slate-950/85 via-slate-950/55 to-transparent text-[9px] font-semibold text-white text-center truncate">
          {label}
        </span>
      )}
    </div>
  );
}

export function FarkleDie3D({
  die,
  displayMode,
  customCards,
  isRolling,
  rollDurationSec,
  spinCycle,
  isSelected,
  isAvailableInCombo,
  isPenaltySixOnes,
  isStraightSwap = false,
  canSelect = false,
  onToggleSelect,
}: FarkleDie3DProps) {
  const halfCubePx = 44; // Matches w-[88px] h-[88px]
  const target = FACE_TARGET_ROTATION[die.value];

  // Accumulate multi-axis 360-degree spins on every roll so the 8s spin feels weighty and realistic
  const spinsX = spinCycle * (4 + (die.index % 3));
  const spinsY = spinCycle * (5 + ((die.index + 1) % 3));

  const targetRotateX = target.rx + spinsX * 360;
  const targetRotateY = target.ry + spinsY * 360;

  const activeCard = customCards.find((c) => c.faceValue === die.value);
  const faceLabel =
    displayMode === 'custom' && activeCard?.name
      ? `${activeCard.name} (valor ${die.value})`
      : `valor ${die.value}`;

  const renderFace = (faceNum: FarkleFaceValue) => {
    const faceCard = customCards.find((c) => c.faceValue === faceNum);
    return displayMode === 'custom' ? (
      <CustomCardFaceContent value={faceNum} card={faceCard} />
    ) : (
      <NumericFaceContent value={faceNum} />
    );
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        role={canSelect ? 'button' : 'img'}
        tabIndex={canSelect ? 0 : undefined}
        data-testid={`farkle-die-${die.index}`}
        data-die-value={die.value}
        data-die-locked={die.locked ? 'true' : 'false'}
        data-die-selected={isSelected ? 'true' : 'false'}
        onClick={() => {
          if (canSelect && !isRolling && !die.locked && onToggleSelect) {
            onToggleSelect(die.index);
          }
        }}
        onKeyDown={(e) => {
          if (
            canSelect &&
            !isRolling &&
            !die.locked &&
            onToggleSelect &&
            (e.key === 'Enter' || e.key === ' ')
          ) {
            e.preventDefault();
            onToggleSelect(die.index);
          }
        }}
        aria-label={`Dado ${die.index + 1}: ${faceLabel}${
          isPenaltySixOnes
            ? ' (penalidade 6×1)'
            : isStraightSwap
              ? ' (sequência 1 a 6)'
              : isSelected
                ? ' (combinação automática)'
                : ''
        }`}
        className={`group relative p-2.5 sm:p-3 rounded-2xl transition-all duration-200 ${
          isPenaltySixOnes
            ? 'bg-rose-600/35 border-2 border-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.45)]'
            : isStraightSwap
              ? 'bg-violet-500/30 border-2 border-violet-300 -translate-y-1 shadow-[0_12px_28px_rgba(167,139,250,0.4)]'
              : isSelected
                ? 'bg-amber-400/25 border-2 border-amber-300 -translate-y-1 shadow-[0_14px_26px_rgba(251,191,36,0.3)]'
                : isAvailableInCombo
                  ? 'bg-white/10 border-2 border-emerald-300/75 shadow-[0_10px_22px_rgba(0,0,0,0.35)]'
                  : 'bg-white/5 border border-white/15'
        } ${canSelect && !isRolling ? 'cursor-pointer' : 'cursor-default'}`}
      >
        {/* 3D Cube Stage */}
        <motion.div
          animate={
            isRolling && !die.locked
              ? {
                  y: [0, -16, 4, -12, 2, -6, 0],
                  scale: [1, 1.07, 0.96, 1.05, 0.98, 1.02, 1],
                }
              : { y: 0, scale: 1 }
          }
          transition={
            isRolling && !die.locked
              ? {
                  duration: Math.max(0.4, rollDurationSec),
                  ease: 'easeInOut',
                }
              : { duration: 0.2 }
          }
          className="farkle-die-scene w-[88px] h-[88px]"
        >
          <motion.div
            className="farkle-die-cube"
            animate={{
              rotateX: targetRotateX,
              rotateY: targetRotateY,
            }}
            transition={
              isRolling && !die.locked
                ? {
                    duration: Math.max(0.25, rollDurationSec),
                    ease: [0.14, 0.88, 0.22, 1],
                  }
                : {
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
          >
            {/* Face 1: Front */}
            <div
              className="farkle-die-face"
              style={{ transform: `rotateY(0deg) translateZ(${halfCubePx}px)` }}
            >
              {renderFace(1)}
            </div>
            {/* Face 2: Right */}
            <div
              className="farkle-die-face"
              style={{ transform: `rotateY(90deg) translateZ(${halfCubePx}px)` }}
            >
              {renderFace(2)}
            </div>
            {/* Face 3: Top */}
            <div
              className="farkle-die-face"
              style={{ transform: `rotateX(90deg) translateZ(${halfCubePx}px)` }}
            >
              {renderFace(3)}
            </div>
            {/* Face 4: Bottom */}
            <div
              className="farkle-die-face"
              style={{ transform: `rotateX(-90deg) translateZ(${halfCubePx}px)` }}
            >
              {renderFace(4)}
            </div>
            {/* Face 5: Left */}
            <div
              className="farkle-die-face"
              style={{ transform: `rotateY(-90deg) translateZ(${halfCubePx}px)` }}
            >
              {renderFace(5)}
            </div>
            {/* Face 6: Back */}
            <div
              className="farkle-die-face"
              style={{ transform: `rotateY(180deg) translateZ(${halfCubePx}px)` }}
            >
              {renderFace(6)}
            </div>
          </motion.div>
        </motion.div>

        {/* Locked / Selected Corner State Indicator (non-hue-only affordance) */}
        {die.locked && (
          <span
            aria-hidden="true"
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-emerald-500 text-white border-2 border-[#07261E] flex items-center justify-center shadow-sm"
          >
            <Lock className="w-3 h-3" />
          </span>
        )}
        {!die.locked && isSelected && !isStraightSwap && (
          <span
            aria-hidden="true"
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-400 text-slate-950 border-2 border-[#07261E] flex items-center justify-center shadow-sm"
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
        )}
      </div>

      {/* Quiet State Label Under Each Die */}
      <span className="text-[11px] font-medium text-emerald-100/85 tabular-nums whitespace-nowrap">
        {isRolling
          ? 'Girando...'
          : isPenaltySixOnes
            ? 'Zera placar · 1'
            : isStraightSwap
              ? `Inverte · ${die.value}`
              : isSelected
                ? `Combinado · ${die.value}`
                : `Dado ${die.index + 1} · ${die.value}`}
      </span>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatCardNumber,
  ROULETTE_SPIN_DURATION_MS,
  TOTAL_ROULETTE_CARDS,
} from '../utils/russianRouletteEngine';
import {
  computeCardShuffleFrame,
  computeLotteryGlobeFrame,
  computePizzaWheelFrame,
  computeRocketLaunchFrame,
  computeSlotMachineFrame,
  computeSpinningTopFrame,
  computeTvBoardFrame,
  getRouletteModelById,
  PIZZA_SLICE_COUNT,
  RouletteModelId,
} from '../utils/rouletteModels';
import { SpinAnimationPlan } from './RussianRouletteWheel';

interface RussianRouletteModelStageProps {
  modelId: Exclude<RouletteModelId, 'classica'>;
  isSpinning: boolean;
  canSpin: boolean;
  spinPlan: SpinAnimationPlan | null;
  drawnPair: [number, number] | null;
  selectedNumber: number | null;
  chosenCardNumbers: number[];
  soundEnabled: boolean;
  onSpinRequest: () => void;
  onSpinComplete: (plan: SpinAnimationPlan) => void;
}

function playStageTick(
  audioCtxRef: { current: AudioContext | null },
  modelId: Exclude<RouletteModelId, 'classica'>
) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (modelId === 'foguete') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.03);
    } else if (modelId === 'painel-tv' || modelId === 'caca-niquel') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1120, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.025);
    } else if (modelId === 'cartas') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.022);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.028);
    }

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.036);
  } catch {
    // Ignore Web Audio restrictions quietly
  }
}

const PIZZA_OUTER_COLORS = [
  '#DC2626',
  '#F59E0B',
  '#059669',
  '#2563EB',
  '#7C3AED',
  '#EA580C',
  '#DB2777',
  '#0891B2',
  '#16A34A',
  '#CA8A04',
];

const PIZZA_INNER_COLORS = [
  '#1E293B',
  '#991B1B',
  '#0F766E',
  '#1D4ED8',
  '#5B21B6',
];

const STAR_COORDS = Array.from({ length: 34 }, (_, idx) => ({
  id: idx,
  x: ((idx * 97 + 31) % 480) + 30,
  y: ((idx * 137 + 19) % 480) + 30,
  r: (idx % 3) * 0.9 + 1.1,
  opacity: 0.35 + (idx % 4) * 0.16,
}));

export function RussianRouletteModelStage({
  modelId,
  isSpinning,
  canSpin,
  spinPlan,
  drawnPair,
  selectedNumber,
  chosenCardNumbers,
  soundEnabled,
  onSpinRequest,
  onSpinComplete,
}: RussianRouletteModelStageProps) {
  const model = getRouletteModelById(modelId);
  const [animProgress, setAnimProgress] = useState<number>(drawnPair ? 1 : 0);

  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const timerLabelRef = useRef<HTMLSpanElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const onSpinCompleteRef = useRef(onSpinComplete);
  onSpinCompleteRef.current = onSpinComplete;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Reset idle progress cleanly when settled without a drawnPair
  useEffect(() => {
    if (!isSpinning) {
      setAnimProgress(drawnPair ? 1 : 0);
    }
  }, [isSpinning, drawnPair, modelId]);

  // Run exact 8-second rAF animation for the selected roulette model
  useEffect(() => {
    if (!isSpinning || !spinPlan) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setAnimProgress(1);
      if (progressBarRef.current) progressBarRef.current.style.width = '100%';
      if (timerLabelRef.current) timerLabelRef.current.textContent = '8,0s / 8,0s';
      onSpinCompleteRef.current(spinPlan);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    let lastTickValue = -1;
    let lastSoundTime = 0;

    const getTickForProgress = (t: number) => {
      switch (modelId) {
        case 'peao':
          return computeSpinningTopFrame(spinPlan.pair, t).stepTick;
        case 'cartas':
          return computeCardShuffleFrame(spinPlan.pair, t).stepTick;
        case 'pizza':
          return computePizzaWheelFrame(spinPlan.pair, t).stepTick;
        case 'foguete':
          return computeRocketLaunchFrame(spinPlan.pair, t).stepTick;
        case 'globo':
          return computeLotteryGlobeFrame(spinPlan.pair, t).stepTick;
        case 'caca-niquel':
          return computeSlotMachineFrame(spinPlan.pair, t).stepTick;
        case 'painel-tv':
          return computeTvBoardFrame(spinPlan.pair, t).stepTick;
      }
    };

    const step = (now: number) => {
      const elapsed = Math.min(ROULETTE_SPIN_DURATION_MS, now - startTime);
      const t = elapsed / ROULETTE_SPIN_DURATION_MS;
      setAnimProgress(t);

      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${(t * 100).toFixed(1)}%`;
      }
      if (timerLabelRef.current) {
        const secs = (elapsed / 1000).toFixed(1).replace('.', ',');
        timerLabelRef.current.textContent = `${secs}s / 8,0s`;
      }

      const tickVal = getTickForProgress(t);
      if (tickVal !== lastTickValue) {
        lastTickValue = tickVal;
        if (soundEnabledRef.current && now - lastSoundTime > 52) {
          lastSoundTime = now;
          playStageTick(audioCtxRef, modelId);
        }
      }

      if (elapsed < ROULETTE_SPIN_DURATION_MS) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setAnimProgress(1);
        if (progressBarRef.current) progressBarRef.current.style.width = '100%';
        if (timerLabelRef.current) timerLabelRef.current.textContent = '8,0s / 8,0s';
        onSpinCompleteRef.current(spinPlan);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isSpinning, spinPlan, modelId]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const chosenSet = useMemo(() => new Set(chosenCardNumbers), [chosenCardNumbers]);
  const activePair: [number, number] = isSpinning && spinPlan
    ? spinPlan.pair
    : drawnPair ?? [7, 42];
  const hasResult = !isSpinning && drawnPair !== null;
  const effectiveT = isSpinning ? animProgress : hasResult ? 1 : 0;

  return (
    <div
      data-testid="russian-roulette-stage"
      data-roulette-model={modelId}
      data-spinning={isSpinning ? 'true' : 'false'}
      className="rounded-2xl bg-[#0D0F14] border border-amber-500/30 p-4 sm:p-6 shadow-xl flex flex-col items-center"
    >
      {/* Top Stage Status Bar */}
      <div className="w-full flex items-center justify-between text-xs text-amber-200/90 mb-3 gap-2">
        <span className="font-semibold tracking-wide truncate">
          {model.stageTitle}
        </span>
        <span
          ref={timerLabelRef}
          data-testid="roleta-timer-readout"
          className="font-mono tabular-nums text-amber-300 font-semibold shrink-0"
        >
          {isSpinning ? '0,0s / 8,0s' : drawnPair ? '8,0s / 8,0s' : 'Pronta · 8,0s'}
        </span>
      </div>

      {/* Main 1:1 Studio Draw Stage (matches classic wheel footprint cleanly) */}
      <div className="relative w-full max-w-[470px] aspect-square flex items-center justify-center select-none overflow-hidden rounded-xl bg-[#090C12] border border-amber-500/20">
        {modelId === 'peao' && (
          <PeaoStageSvg
            pair={activePair}
            t={effectiveT}
            isSpinning={isSpinning}
            hasResult={hasResult}
            selectedNumber={selectedNumber}
            canSpin={canSpin}
            hubLabel={model.hubLabel}
            onSpinRequest={onSpinRequest}
          />
        )}

        {modelId === 'cartas' && (
          <CartasStageSvg
            pair={activePair}
            t={effectiveT}
            isSpinning={isSpinning}
            hasResult={hasResult}
            selectedNumber={selectedNumber}
            canSpin={canSpin}
            hubLabel={model.hubLabel}
            onSpinRequest={onSpinRequest}
          />
        )}

        {modelId === 'pizza' && (
          <PizzaStageSvg
            pair={activePair}
            t={effectiveT}
            isSpinning={isSpinning}
            hasResult={hasResult}
            selectedNumber={selectedNumber}
            canSpin={canSpin}
            hubLabel={model.hubLabel}
            onSpinRequest={onSpinRequest}
          />
        )}

        {modelId === 'foguete' && (
          <FogueteStageSvg
            pair={activePair}
            t={effectiveT}
            isSpinning={isSpinning}
            hasResult={hasResult}
            selectedNumber={selectedNumber}
            canSpin={canSpin}
            hubLabel={model.hubLabel}
            onSpinRequest={onSpinRequest}
          />
        )}

        {modelId === 'globo' && (
          <GloboStageSvg
            pair={activePair}
            t={effectiveT}
            isSpinning={isSpinning}
            hasResult={hasResult}
            selectedNumber={selectedNumber}
            canSpin={canSpin}
            hubLabel={model.hubLabel}
            onSpinRequest={onSpinRequest}
          />
        )}

        {modelId === 'caca-niquel' && (
          <CacaNiquelStageSvg
            pair={activePair}
            t={effectiveT}
            isSpinning={isSpinning}
            hasResult={hasResult}
            selectedNumber={selectedNumber}
            canSpin={canSpin}
            hubLabel={model.hubLabel}
            onSpinRequest={onSpinRequest}
          />
        )}

        {modelId === 'painel-tv' && (
          <PainelTvStage
            pair={activePair}
            t={effectiveT}
            isSpinning={isSpinning}
            hasResult={hasResult}
            selectedNumber={selectedNumber}
            chosenSet={chosenSet}
            canSpin={canSpin}
            hubLabel={model.hubLabel}
            onSpinRequest={onSpinRequest}
          />
        )}
      </div>

      {/* 8-Second Progress Bar & Legend */}
      <div className="w-full max-w-[470px] mt-4 space-y-1.5">
        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden border border-amber-500/20">
          <div
            ref={progressBarRef}
            className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-red-500 transition-none"
            style={{
              width: isSpinning ? '0%' : drawnPair ? '100%' : '0%',
            }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>{model.name} · Sorteio de 2 números (01 a 60)</span>
          <span
            data-testid="roleta-chosen-legend"
            className="inline-flex items-center gap-1.5 text-slate-200 font-medium tabular-nums"
          >
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full bg-white border border-slate-300 inline-block shrink-0"
            />
            <span>Já abertos: {chosenSet.size}/{TOTAL_ROULETTE_CARDS}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

interface SubStageProps {
  pair: [number, number];
  t: number;
  isSpinning: boolean;
  hasResult: boolean;
  selectedNumber: number | null;
  canSpin: boolean;
  hubLabel: string;
  onSpinRequest: () => void;
}

/* ============================================================================
 * 1. ROLETA PEÃO (PIÃO DA CASA PRÓPRIA / AUDITÓRIO DE TV)
 * ============================================================================ */
function PeaoStageSvg({
  pair,
  t,
  isSpinning,
  hasResult,
  selectedNumber,
  canSpin,
  hubLabel,
  onSpinRequest,
}: SubStageProps) {
  const frame = computeSpinningTopFrame(pair, t);
  const stripeColors = ['#DC2626', '#F59E0B', '#2563EB', '#10B981', '#9333EA', '#E11D48'];
  const stripeOffset = frame.bandOffsetPx % 240;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg
        viewBox="0 0 540 540"
        className="w-full h-full"
        role="img"
        aria-label="Roleta Peão giratória sorteando 2 números de 01 a 60"
      >
        <defs>
          <radialGradient id="peaoBg" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="60%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#06090F" />
          </radialGradient>
          <linearGradient id="peaoGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="35%" stopColor="#FDE68A" />
            <stop offset="68%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id="peaoShade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(0,0,0,0.48)" />
            <stop offset="28%" stopColor="rgba(255,255,255,0.16)" />
            <stop offset="52%" stopColor="rgba(255,255,255,0.02)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.52)" />
          </linearGradient>
          <clipPath id="peaoBodyClip">
            <path d="M126 196 C126 178, 414 178, 414 196 L388 308 C350 374, 294 426, 270 436 C246 426, 190 374, 152 308 Z" />
          </clipPath>
        </defs>

        {/* Auditorium Spotlight Background */}
        <rect width="540" height="540" fill="url(#peaoBg)" />
        <polygon points="80,0 240,0 320,540 160,540" fill="#FDE68A" opacity="0.04" />
        <polygon points="300,0 460,0 380,540 220,540" fill="#F59E0B" opacity="0.04" />

        {/* Studio Stage Floor & Spinning Shadow */}
        <ellipse cx="270" cy="456" rx="165" ry="26" fill="#020617" opacity="0.82" />
        <ellipse
          cx="270"
          cy="456"
          rx={isSpinning ? '132' : '106'}
          ry="14"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2"
          opacity={isSpinning ? '0.65' : '0.35'}
        />

        {/* Animated Spinning Top Group with Authentic Wobble */}
        <g transform={`rotate(${frame.wobbleDeg.toFixed(2)} 270 444)`}>
          {/* Top Golden Handle & Crown */}
          <rect
            x="255"
            y="84"
            width="30"
            height="68"
            rx="12"
            fill="url(#peaoGold)"
            stroke="#78350F"
            strokeWidth="2"
          />
          <ellipse cx="270" cy="84" rx="22" ry="9" fill="#FEF08A" stroke="#B45309" strokeWidth="2" />
          <ellipse cx="270" cy="164" rx="88" ry="22" fill="url(#peaoGold)" stroke="#78350F" strokeWidth="2.5" />

          {/* Rotating Faceted Stripes Body */}
          <g clipPath="url(#peaoBodyClip)">
            <rect x="110" y="170" width="320" height="275" fill="#111827" />
            {Array.from({ length: 12 }, (_, idx) => {
              const xPos = 60 + idx * 40 - (stripeOffset % 240);
              return (
                <rect
                  key={idx}
                  x={xPos}
                  y="170"
                  width="40"
                  height="275"
                  fill={stripeColors[idx % stripeColors.length]}
                />
              );
            })}
            {/* 3D Cylindrical Lighting Overlay */}
            <rect x="110" y="170" width="320" height="275" fill="url(#peaoShade)" />
          </g>

          {/* Outer Brass Trim Bands */}
          <path
            d="M126 196 C126 178, 414 178, 414 196 L388 308 C350 374, 294 426, 270 436 C246 426, 190 374, 152 308 Z"
            fill="none"
            stroke="url(#peaoGold)"
            strokeWidth="6"
          />
          <ellipse cx="270" cy="196" rx="144" ry="18" fill="none" stroke="#FDE68A" strokeWidth="4" />
          <path d="M150 310 Q270 338 390 310" fill="none" stroke="#FDE68A" strokeWidth="4.5" />

          {/* Lower Metal Pivot Tip */}
          <polygon points="254,424 286,424 270,456" fill="url(#peaoGold)" stroke="#78350F" strokeWidth="2" />

          {/* Dual Recessed TV Display Windows on the Top's Facade */}
          {[0, 1].map((idx) => {
            const num = frame.displayPair[idx];
            const locked = idx === 0 ? frame.lockedFirst : frame.lockedSecond;
            const winX = idx === 0 ? 174 : 284;
            const isPicked = hasResult && selectedNumber === num;
            return (
              <g key={idx}>
                <rect
                  x={winX}
                  y="222"
                  width="82"
                  height="74"
                  rx="12"
                  fill="#090D16"
                  stroke={isPicked ? '#FFFFFF' : locked && (isSpinning || hasResult) ? '#FDE68A' : '#B45309'}
                  strokeWidth={isPicked || (locked && hasResult) ? '3.5' : '2.5'}
                />
                <text
                  x={winX + 41}
                  y="241"
                  textAnchor="middle"
                  fill="#FBBF24"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="1"
                >
                  {idx === 0 ? '1º NÚM' : '2º NÚM'}
                </text>
                <text
                  x={winX + 41}
                  y="273"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isSpinning && !locked ? '#FDE68A' : '#FFFFFF'}
                  fontSize="31"
                  fontWeight="900"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {isSpinning || hasResult ? formatCardNumber(num) : '--'}
                </text>
              </g>
            );
          })}
        </g>

        {/* Top Marquee Label */}
        <text
          x="270"
          y="42"
          textAnchor="middle"
          fill="#FDE68A"
          fontSize="15"
          fontWeight="800"
          letterSpacing="3"
        >
          PIÃO DA SORTE
        </text>
      </svg>

      {/* Bottom Interactive Trigger Button */}
      <button
        type="button"
        onClick={onSpinRequest}
        disabled={isSpinning || !canSpin}
        className="absolute bottom-4 px-6 py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 font-black text-xs tracking-[0.16em] shadow-lg hover:from-amber-300 hover:to-amber-500 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
      >
        {isSpinning ? 'RODANDO...' : hubLabel}
      </button>
    </div>
  );
}

/* ============================================================================
 * 2. ROLETA CARTAS EMBARALHADAS (ESTÚDIO DE CARTAS)
 * ============================================================================ */
function CartasStageSvg({
  pair,
  t,
  isSpinning,
  hasResult,
  selectedNumber,
  canSpin,
  hubLabel,
  onSpinRequest,
}: SubStageProps) {
  const frame = computeCardShuffleFrame(pair, t);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg
        viewBox="0 0 540 540"
        className="w-full h-full"
        role="img"
        aria-label="Roleta de Cartas Embaralhadas sorteando 2 cartas numeradas de 01 a 60"
      >
        <defs>
          <radialGradient id="feltTable" cx="50%" cy="46%" r="58%">
            <stop offset="0%" stopColor="#14532D" />
            <stop offset="68%" stopColor="#0B3B20" />
            <stop offset="100%" stopColor="#051E10" />
          </radialGradient>
          <linearGradient id="cardBackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#991B1B" />
            <stop offset="50%" stopColor="#B91C1C" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
          <linearGradient id="cardGoldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>
        </defs>

        {/* Emerald Casino Table with Gold Rail */}
        <rect width="540" height="540" fill="url(#feltTable)" />
        <rect
          x="18"
          y="18"
          width="504"
          height="504"
          rx="24"
          fill="none"
          stroke="url(#cardGoldBorder)"
          strokeWidth="3"
          opacity="0.45"
        />
        <ellipse
          cx="270"
          cy="265"
          rx="195"
          ry="145"
          fill="none"
          stroke="#FDE68A"
          strokeWidth="1.2"
          strokeDasharray="6 8"
          opacity="0.28"
        />

        <text
          x="270"
          y="48"
          textAnchor="middle"
          fill="#FDE68A"
          fontSize="14"
          fontWeight="800"
          letterSpacing="3"
        >
          CARTAS EMBARALHADAS
        </text>

        {/* Render non-winning cards behind winning cards */}
        {[...frame.cards]
          .sort((a, b) => Number(a.isWinner) - Number(b.isWinner))
          .map((card) => {
            const cx = 270 + card.x;
            const cy = 268 + card.y;
            const showFront = card.flipped && (isSpinning || hasResult);
            const isPicked = hasResult && card.isWinner && selectedNumber === card.faceValue;
            const suitSymbol = card.faceValue % 2 === 1 ? '♦' : '♠';
            const suitColor = card.faceValue % 2 === 1 ? '#DC2626' : '#0F172A';

            return (
              <g
                key={card.index}
                transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${card.rotationDeg.toFixed(1)}) scale(${card.scale.toFixed(3)})`}
              >
                {/* Drop shadow */}
                <rect
                  x="-46"
                  y="-66"
                  width="96"
                  height="136"
                  rx="11"
                  fill="#000000"
                  opacity="0.38"
                />

                {showFront ? (
                  <>
                    {/* Crisp White Casino Face Card */}
                    <rect
                      x="-50"
                      y="-70"
                      width="100"
                      height="140"
                      rx="11"
                      fill="#FFFFFF"
                      stroke={isPicked ? '#22C55E' : '#F59E0B'}
                      strokeWidth={isPicked ? '4.5' : '3.5'}
                    />
                    <rect
                      x="-42"
                      y="-62"
                      width="84"
                      height="124"
                      rx="7"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="1.5"
                    />
                    <text x="-35" y="-42" fill={suitColor} fontSize="14" fontWeight="800">
                      {formatCardNumber(card.faceValue)}
                    </text>
                    <text x="35" y="-42" textAnchor="end" fill={suitColor} fontSize="15" fontWeight="800">
                      {suitSymbol}
                    </text>
                    <text
                      x="0"
                      y="6"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={suitColor}
                      fontSize="40"
                      fontWeight="900"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {formatCardNumber(card.faceValue)}
                    </text>
                    <text
                      x="0"
                      y="46"
                      textAnchor="middle"
                      fill="#64748B"
                      fontSize="10"
                      fontWeight="700"
                      letterSpacing="1"
                    >
                      SORTEADA
                    </text>
                  </>
                ) : (
                  <>
                    {/* Ornate Sealed Crimson Card Back */}
                    <rect
                      x="-50"
                      y="-70"
                      width="100"
                      height="140"
                      rx="11"
                      fill="url(#cardBackGrad)"
                      stroke="#FDE68A"
                      strokeWidth="2.5"
                    />
                    <rect
                      x="-41"
                      y="-61"
                      width="82"
                      height="122"
                      rx="6"
                      fill="none"
                      stroke="#FEF08A"
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                      opacity="0.7"
                    />
                    <polygon
                      points="0,-24 18,0 0,24 -18,0"
                      fill="#FDE68A"
                      opacity="0.88"
                    />
                    <text
                      x="0"
                      y="2"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#7F1D1D"
                      fontSize="13"
                      fontWeight="900"
                    >
                      ★
                    </text>
                  </>
                )}
              </g>
            );
          })}

        {!isSpinning && !hasResult && (
          <text
            x="270"
            y="436"
            textAnchor="middle"
            fill="#DCFCE7"
            fontSize="13"
            fontWeight="600"
            opacity="0.9"
          >
            60 cartas embaralhadas · 2 serão reveladas
          </text>
        )}
      </svg>

      <button
        type="button"
        onClick={onSpinRequest}
        disabled={isSpinning || !canSpin}
        className="absolute bottom-4 px-6 py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 font-black text-xs tracking-[0.14em] shadow-lg hover:from-amber-300 hover:to-amber-500 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
      >
        {isSpinning ? 'EMBARALHANDO...' : hubLabel}
      </button>
    </div>
  );
}

/* ============================================================================
 * 3. ROLETA PIZZA (RODA DA FORTUNA EM FATIAS COLORIDAS)
 * ============================================================================ */
function describeArcSlice(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const startRad = ((startAngleDeg - 90) * Math.PI) / 180;
  const endRad = ((endAngleDeg - 90) * Math.PI) / 180;

  const x1 = cx + outerR * Math.cos(startRad);
  const y1 = cy + outerR * Math.sin(startRad);
  const x2 = cx + outerR * Math.cos(endRad);
  const y2 = cy + outerR * Math.sin(endRad);

  const x3 = cx + innerR * Math.cos(endRad);
  const y3 = cy + innerR * Math.sin(endRad);
  const x4 = cx + innerR * Math.cos(startRad);
  const y4 = cy + innerR * Math.sin(startRad);

  return `M ${x1} ${y1} A ${outerR} ${outerR} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 0 0 ${x4} ${y4} Z`;
}

function PizzaStageSvg({
  pair,
  t,
  isSpinning,
  hasResult,
  canSpin,
  hubLabel,
  onSpinRequest,
}: SubStageProps) {
  const frame = computePizzaWheelFrame(pair, t);
  const cx = 270;
  const cy = 278;
  const stepDeg = 360 / PIZZA_SLICE_COUNT;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg
        viewBox="0 0 540 540"
        className="w-full h-full"
        role="img"
        aria-label="Roleta Pizza colorida estilo Roda da Fortuna com 20 fatias"
      >
        <defs>
          <radialGradient id="pizzaBg" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#090D16" />
          </radialGradient>
          <linearGradient id="pizzaGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>
        </defs>

        <rect width="540" height="540" fill="url(#pizzaBg)" />

        {/* Outer Studio Wheel Ring Frame */}
        <circle cx={cx} cy={cy} r="236" fill="#0F172A" stroke="url(#pizzaGold)" strokeWidth="12" />

        {/* Outer Rotating Pizza Slices (Lands slice 0 = pair[0] at top 12 o'clock) */}
        <g transform={`rotate(${frame.outerWheelDeg.toFixed(2)} ${cx} ${cy})`}>
          {frame.sliceNumbersOuter.map((num, idx) => {
            const centerAngle = idx * stepDeg;
            const startAngle = centerAngle - stepDeg / 2;
            const endAngle = centerAngle + stepDeg / 2;
            const midRad = ((centerAngle - 90) * Math.PI) / 180;
            const textR = 192;
            const tx = cx + textR * Math.cos(midRad);
            const ty = cy + textR * Math.sin(midRad);
            const pegRad = ((startAngle - 90) * Math.PI) / 180;
            const px = cx + 225 * Math.cos(pegRad);
            const py = cy + 225 * Math.sin(pegRad);
            const isWinSlice = hasResult && idx === 0;

            return (
              <g key={`outer-${idx}`}>
                <path
                  d={describeArcSlice(cx, cy, 146, 228, startAngle, endAngle)}
                  fill={PIZZA_OUTER_COLORS[idx % PIZZA_OUTER_COLORS.length]}
                  stroke={isWinSlice ? '#FEF08A' : '#0F172A'}
                  strokeWidth={isWinSlice ? '3.5' : '1.4'}
                />
                <text
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FFFFFF"
                  fontSize="15"
                  fontWeight="900"
                  transform={`rotate(${centerAngle} ${tx} ${ty})`}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatCardNumber(num)}
                </text>
                {/* Brass Rim Peg */}
                <circle cx={px} cy={py} r="4.2" fill="#FEF08A" stroke="#78350F" strokeWidth="1.2" />
              </g>
            );
          })}
        </g>

        {/* Separator Ring */}
        <circle cx={cx} cy={cy} r="146" fill="none" stroke="url(#pizzaGold)" strokeWidth="5" />

        {/* Inner Counter-Rotating Pizza Slices (Lands slice 0 = pair[1] at top 12 o'clock) */}
        <g transform={`rotate(${frame.innerWheelDeg.toFixed(2)} ${cx} ${cy})`}>
          {frame.sliceNumbersInner.map((num, idx) => {
            const centerAngle = idx * stepDeg;
            const startAngle = centerAngle - stepDeg / 2;
            const endAngle = centerAngle + stepDeg / 2;
            const midRad = ((centerAngle - 90) * Math.PI) / 180;
            const textR = 104;
            const tx = cx + textR * Math.cos(midRad);
            const ty = cy + textR * Math.sin(midRad);
            const isWinSlice = hasResult && idx === 0;

            return (
              <g key={`inner-${idx}`}>
                <path
                  d={describeArcSlice(cx, cy, 58, 143, startAngle, endAngle)}
                  fill={PIZZA_INNER_COLORS[idx % PIZZA_INNER_COLORS.length]}
                  stroke={isWinSlice ? '#FEF08A' : '#090D16'}
                  strokeWidth={isWinSlice ? '3' : '1.2'}
                />
                <text
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#F8FAFC"
                  fontSize="12.5"
                  fontWeight="800"
                  transform={`rotate(${centerAngle} ${tx} ${ty})`}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatCardNumber(num)}
                </text>
              </g>
            );
          })}
        </g>

        {/* Top Highlight Window Bracket at 12 o'clock */}
        <line
          x1={cx}
          y1="44"
          x2={cx}
          y2="218"
          stroke="#FEF08A"
          strokeWidth="2.5"
          strokeDasharray="5 4"
          opacity={hasResult ? '0.95' : '0.45'}
        />

        {/* Animated Top Crimson/Gold Flapper Clacker */}
        <g transform={`rotate(${frame.flapperTiltDeg.toFixed(1)} ${cx} 28)`}>
          <polygon
            points={`${cx - 18},16 ${cx + 18},16 ${cx},76`}
            fill="#DC2626"
            stroke="#FEF08A"
            strokeWidth="3.5"
          />
          <circle cx={cx} cy="24" r="9" fill="#FEF08A" stroke="#78350F" strokeWidth="2" />
        </g>

        {/* Center Metallic Hub */}
        <circle cx={cx} cy={cy} r="56" fill="#0B0F19" stroke="url(#pizzaGold)" strokeWidth="5.5" />
      </svg>

      {/* Center Interactive Hub Trigger */}
      <button
        type="button"
        onClick={onSpinRequest}
        disabled={isSpinning || !canSpin}
        aria-label={isSpinning ? 'Roleta Pizza girando' : 'Girar Roleta Pizza'}
        className="absolute top-[51.5%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[19%] h-[19%] min-w-[76px] min-h-[76px] rounded-full bg-transparent hover:bg-amber-400/15 active:scale-95 transition-all flex flex-col items-center justify-center cursor-pointer disabled:cursor-not-allowed"
      >
        <span className="font-serif text-xs sm:text-sm font-black tracking-[0.14em] text-[#FEF08A]">
          {isSpinning ? 'GIRANDO' : hubLabel}
        </span>
      </button>
    </div>
  );
}

/* ============================================================================
 * 4. ROLETA FOGUETE COM NÚMERO (DECOLAGEM ESPACIAL)
 * ============================================================================ */
function FogueteStageSvg({
  pair,
  t,
  isSpinning,
  hasResult,
  selectedNumber,
  canSpin,
  hubLabel,
  onSpinRequest,
}: SubStageProps) {
  const frame = computeRocketLaunchFrame(pair, t);
  // Y travels from 382 (launchpad) up to 176 (golden docking gate)
  const r1Y = 382 - frame.rocket1Y * 206;
  const r2Y = 382 - frame.rocket2Y * 206;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg
        viewBox="0 0 540 540"
        className="w-full h-full"
        role="img"
        aria-label="Roleta Foguete com Número sorteando 2 números em lançamento espacial"
      >
        <defs>
          <linearGradient id="spaceSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#020617" />
            <stop offset="55%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id="rocketFlame" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hullWhite" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="45%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
        </defs>

        <rect width="540" height="540" fill="url(#spaceSky)" />

        {/* Parallax Scrolling Starfield */}
        {STAR_COORDS.map((star) => {
          const sy = ((star.y + frame.starOffsetY) % 520) + 10;
          return (
            <circle
              key={star.id}
              cx={star.x}
              cy={sy}
              r={star.r}
              fill="#F8FAFC"
              opacity={star.opacity}
            />
          );
        })}

        {/* Orbital Track Rails & Altitude Markers */}
        <line x1="168" y1="86" x2="168" y2="454" stroke="#334155" strokeWidth="3" strokeDasharray="8 8" />
        <line x1="372" y1="86" x2="372" y2="454" stroke="#334155" strokeWidth="3" strokeDasharray="8 8" />

        {/* Top Golden Docking Gates */}
        {[
          { cx: 168, label: 'FOGUETE 1', locked: frame.dockedFirst, num: frame.displayPair[0] },
          { cx: 372, label: 'FOGUETE 2', locked: frame.dockedSecond, num: frame.displayPair[1] },
        ].map((gate, idx) => {
          const isPicked = hasResult && selectedNumber === gate.num;
          return (
            <g key={idx}>
              <rect
                x={gate.cx - 72}
                y="46"
                width="144"
                height="42"
                rx="10"
                fill={gate.locked && (isSpinning || hasResult) ? '#1E293B' : '#0B1120'}
                stroke={isPicked ? '#22C55E' : gate.locked && (isSpinning || hasResult) ? '#FDE68A' : '#475569'}
                strokeWidth={isPicked || (gate.locked && hasResult) ? '3' : '2'}
              />
              <text
                x={gate.cx}
                y="62"
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="9.5"
                fontWeight="700"
                letterSpacing="1.2"
              >
                {gate.label}
              </text>
              <text
                x={gate.cx}
                y="79"
                textAnchor="middle"
                fill={gate.locked && (isSpinning || hasResult) ? '#FEF08A' : '#64748B'}
                fontSize="12"
                fontWeight="800"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {gate.locked && (isSpinning || hasResult)
                  ? `TRAVADO: ${formatCardNumber(gate.num)}`
                  : isSpinning
                    ? 'EM ÓRBITA...'
                    : 'AGUARDANDO'}
              </text>
            </g>
          );
        })}

        {/* Launchpad Base Platform */}
        <rect x="74" y="452" width="392" height="18" rx="6" fill="#334155" stroke="#64748B" strokeWidth="2" />
        <rect x="128" y="442" width="80" height="12" rx="3" fill="#475569" />
        <rect x="332" y="442" width="80" height="12" rx="3" fill="#475569" />

        {/* Twin Numbered Rockets */}
        {[
          {
            cx: 168,
            cy: r1Y,
            num: frame.displayPair[0],
            noseColor: '#DC2626',
            finColor: '#B91C1C',
            locked: frame.dockedFirst,
          },
          {
            cx: 372,
            cy: r2Y,
            num: frame.displayPair[1],
            noseColor: '#2563EB',
            finColor: '#1D4ED8',
            locked: frame.dockedSecond,
          },
        ].map((rocket, idx) => {
          const flameLen = isSpinning && !rocket.locked ? 48 + Math.sin(t * 70 + idx * 2) * 14 : isSpinning ? 16 : 0;
          const isPicked = hasResult && selectedNumber === rocket.num;
          return (
            <g key={idx} transform={`translate(${rocket.cx} ${rocket.cy.toFixed(1)})`}>
              {/* Thrust Flame Trail */}
              {flameLen > 0 && (
                <>
                  <polygon
                    points={`-16,58 16,58 0,${58 + flameLen * frame.flameIntensity}`}
                    fill="url(#rocketFlame)"
                  />
                  <polygon
                    points={`-8,58 8,58 0,${58 + flameLen * 0.65 * frame.flameIntensity}`}
                    fill="#FEF9C3"
                  />
                </>
              )}

              {/* Side Stabilizer Fins */}
              <polygon points="-28,22 -52,60 -24,52" fill={rocket.finColor} />
              <polygon points="28,22 52,60 24,52" fill={rocket.finColor} />

              {/* Thruster Nozzle */}
              <polygon points="-16,50 16,50 22,62 -22,62" fill="#475569" stroke="#94A3B8" strokeWidth="1.5" />

              {/* Metallic Fuselage */}
              <path
                d="M-30,50 L-30,-22 C-30,-56 0,-76 0,-76 C0,-76 30,-56 30,-22 L30,50 Z"
                fill="url(#hullWhite)"
                stroke={isPicked ? '#22C55E' : '#FDE68A'}
                strokeWidth={isPicked ? '3.5' : '2'}
              />

              {/* Colored Nose Cone */}
              <path
                d="M-26,-32 C-20,-58 0,-76 0,-76 C0,-76 20,-58 26,-32 Z"
                fill={rocket.noseColor}
              />

              {/* Circular Illuminated Number Porthole */}
              <circle
                cx="0"
                cy="6"
                r="24"
                fill="#0F172A"
                stroke={rocket.locked && (isSpinning || hasResult) ? '#FDE68A' : '#38BDF8'}
                strokeWidth="3.5"
              />
              <text
                x="0"
                y="7"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#FFFFFF"
                fontSize="22"
                fontWeight="900"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {isSpinning || hasResult ? formatCardNumber(rocket.num) : '??'}
              </text>
            </g>
          );
        })}
      </svg>

      <button
        type="button"
        onClick={onSpinRequest}
        disabled={isSpinning || !canSpin}
        className="absolute bottom-4 px-6 py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 font-black text-xs tracking-[0.14em] shadow-lg hover:from-amber-300 hover:to-amber-500 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
      >
        {isSpinning ? 'EM VOO...' : hubLabel}
      </button>
    </div>
  );
}

/* ============================================================================
 * 5. GLOBO DE BOLINHAS (LOTERIA / PROGRAMA DE TV)
 * ============================================================================ */
function GloboStageSvg({
  pair,
  t,
  isSpinning,
  hasResult,
  selectedNumber,
  canSpin,
  hubLabel,
  onSpinRequest,
}: SubStageProps) {
  const frame = computeLotteryGlobeFrame(pair, t);
  const cx = 270;
  const cy = 224;
  const globeR = 138;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg
        viewBox="0 0 540 540"
        className="w-full h-full"
        role="img"
        aria-label="Globo de Bolinhas giratório sorteando 2 esferas numeradas de 01 a 60"
      >
        <defs>
          <radialGradient id="globeStageBg" cx="50%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#16233A" />
            <stop offset="100%" stopColor="#070B12" />
          </radialGradient>
          <radialGradient id="glassSphere" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="55%" stopColor="rgba(56,189,248,0.08)" />
            <stop offset="100%" stopColor="rgba(15,23,42,0.45)" />
          </radialGradient>
          <linearGradient id="brassFrame" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="45%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
        </defs>

        <rect width="540" height="540" fill="url(#globeStageBg)" />

        <text
          x="270"
          y="40"
          textAnchor="middle"
          fill="#FDE68A"
          fontSize="14"
          fontWeight="800"
          letterSpacing="3"
        >
          GLOBO DA SORTE
        </text>

        {/* Metallic Pedestal Stand */}
        <path
          d="M158 378 L194 316 L346 316 L382 378 Z"
          fill="#1E293B"
          stroke="url(#brassFrame)"
          strokeWidth="3.5"
        />
        <rect x="132" y="376" width="276" height="18" rx="6" fill="url(#brassFrame)" />

        {/* Rotating Wire Cage Back + Tumbling Spheres */}
        <circle cx={cx} cy={cy} r={globeR} fill="url(#glassSphere)" stroke="url(#brassFrame)" strokeWidth="7" />

        <g transform={`rotate(${frame.cageRotationDeg.toFixed(1)} ${cx} ${cy})`}>
          {/* Brass Meridians & Equator */}
          <ellipse cx={cx} cy={cy} rx={globeR} ry="46" fill="none" stroke="#F59E0B" strokeWidth="2.2" opacity="0.45" />
          <ellipse cx={cx} cy={cy} rx="52" ry={globeR} fill="none" stroke="#F59E0B" strokeWidth="2.2" opacity="0.45" />
          <line x1={cx - globeR} y1={cy} x2={cx + globeR} y2={cy} stroke="#FDE68A" strokeWidth="2" opacity="0.4" />
        </g>

        {/* Tumbling Numbered Balls Inside Globe */}
        {frame.balls.map((ball) => (
          <g key={ball.id} transform={`translate(${(cx + ball.x).toFixed(1)} ${(cy + ball.y).toFixed(1)})`}>
            <circle cx="0" cy="0" r="15.5" fill={ball.color} stroke="#FFFFFF" strokeWidth="1.4" />
            <circle cx="-4" cy="-5" r="4" fill="#FFFFFF" opacity="0.4" />
            <circle cx="0" cy="0" r="8.5" fill="#FFFFFF" />
            <text
              x="0"
              y="0.5"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#0F172A"
              fontSize="8.5"
              fontWeight="900"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatCardNumber(ball.number)}
            </text>
          </g>
        ))}

        {/* Glass Specular Highlight Arc */}
        <path
          d="M178 156 A 110 110 0 0 1 258 104"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.35"
        />

        {/* Golden Showcase Cradle with the 2 Released Winning Spheres */}
        <rect
          x="130"
          y="404"
          width="280"
          height="74"
          rx="16"
          fill="#0B1120"
          stroke="url(#brassFrame)"
          strokeWidth="3"
        />
        {[
          { x: 212, num: frame.displayPair[0], released: frame.releasedFirst, color: '#DC2626' },
          { x: 328, num: frame.displayPair[1], released: frame.releasedSecond, color: '#2563EB' },
        ].map((slot, idx) => {
          const showBall = (isSpinning || hasResult) && slot.released;
          const isPicked = hasResult && selectedNumber === slot.num;
          return (
            <g key={idx} transform={`translate(${slot.x} 441)`}>
              <circle
                cx="0"
                cy="0"
                r="28"
                fill={showBall ? slot.color : '#1E293B'}
                stroke={isPicked ? '#22C55E' : showBall ? '#FEF08A' : '#475569'}
                strokeWidth={isPicked || showBall ? '3.5' : '2'}
              />
              {showBall && <circle cx="0" cy="0" r="18" fill="#FFFFFF" />}
              <text
                x="0"
                y="1"
                textAnchor="middle"
                dominantBaseline="central"
                fill={showBall ? '#0F172A' : '#64748B'}
                fontSize="18"
                fontWeight="900"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {showBall ? formatCardNumber(slot.num) : '--'}
              </text>
            </g>
          );
        })}
      </svg>

      <button
        type="button"
        onClick={onSpinRequest}
        disabled={isSpinning || !canSpin}
        className="absolute bottom-3 px-6 py-2 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 font-black text-xs tracking-[0.14em] shadow-lg hover:from-amber-300 hover:to-amber-500 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
      >
        {isSpinning ? 'GIRANDO...' : hubLabel}
      </button>
    </div>
  );
}

/* ============================================================================
 * 6. CAÇA-NÍQUEL DA SORTE (SLOT MACHINE DE TV)
 * ============================================================================ */
function CacaNiquelStageSvg({
  pair,
  t,
  isSpinning,
  hasResult,
  selectedNumber,
  canSpin,
  hubLabel,
  onSpinRequest,
}: SubStageProps) {
  const frame = computeSlotMachineFrame(pair, t);
  const bulbs = Array.from({ length: 16 }, (_, i) => i);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg
        viewBox="0 0 540 540"
        className="w-full h-full"
        role="img"
        aria-label="Caça-Níquel da Sorte com rolos giratórios de 01 a 60"
      >
        <defs>
          <linearGradient id="slotCabinet" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#991B1B" />
            <stop offset="50%" stopColor="#7F1D1D" />
            <stop offset="100%" stopColor="#450A0A" />
          </linearGradient>
          <linearGradient id="slotGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>
          <linearGradient id="reelCyl" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="22%" stopColor="#F8FAFC" />
            <stop offset="50%" stopColor="#FFFFFF" />
            <stop offset="78%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>

        <rect width="540" height="540" fill="#0B0F1A" />

        {/* Right Side Mechanical Pull Lever */}
        <g transform={`rotate(${frame.leverAngleDeg.toFixed(1)} 452 290)`}>
          <rect x="444" y="160" width="16" height="135" rx="8" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          <circle cx="452" cy="148" r="24" fill="#DC2626" stroke="#FEF08A" strokeWidth="3" />
          <circle cx="445" cy="141" r="6" fill="#FFFFFF" opacity="0.45" />
        </g>
        <rect x="434" y="270" width="32" height="54" rx="8" fill="url(#slotGold)" stroke="#78350F" strokeWidth="2" />

        {/* Main Arcade/TV Slot Cabinet */}
        <rect
          x="64"
          y="58"
          width="376"
          height="412"
          rx="28"
          fill="url(#slotCabinet)"
          stroke="url(#slotGold)"
          strokeWidth="8"
        />

        {/* Top Marquee Sign & Blinking Studio Bulbs */}
        <rect x="92" y="82" width="320" height="54" rx="14" fill="#0F172A" stroke="#FDE68A" strokeWidth="2.5" />
        <text
          x="252"
          y="115"
          textAnchor="middle"
          fill="#FEF08A"
          fontSize="20"
          fontWeight="900"
          letterSpacing="3"
        >
          ROLO DA SORTE
        </text>

        {bulbs.map((idx) => {
          const isLit = (idx + frame.marqueePhase) % 2 === 0;
          const bx = 94 + idx * 21;
          return (
            <circle
              key={idx}
              cx={bx}
              cy="70"
              r="4.2"
              fill={isLit ? '#FEF08A' : '#78350F'}
            />
          );
        })}

        {/* Recessed Twin Vertical Reel Drums */}
        <rect x="92" y="156" width="320" height="224" rx="16" fill="#020617" stroke="#F59E0B" strokeWidth="3" />

        {[
          { x: 112, reel: frame.reel1, label: '1º ROLO' },
          { x: 266, reel: frame.reel2, label: '2º ROLO' },
        ].map((item, idx) => {
          const showNums = isSpinning || hasResult;
          const isPicked = hasResult && selectedNumber === item.reel.current;
          return (
            <g key={idx}>
              <rect
                x={item.x}
                y="174"
                width="126"
                height="188"
                rx="12"
                fill="url(#reelCyl)"
                stroke={isPicked ? '#22C55E' : item.reel.locked && showNums ? '#F59E0B' : '#334155'}
                strokeWidth={isPicked || (item.reel.locked && showNums) ? '4' : '2'}
              />

              {/* Top Previous Number */}
              <text
                x={item.x + 63}
                y="206"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#94A3B8"
                fontSize="24"
                fontWeight="800"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {showNums ? formatCardNumber(item.reel.prev) : '--'}
              </text>

              {/* Center Payline Number */}
              <rect
                x={item.x + 8}
                y="236"
                width="110"
                height="64"
                rx="8"
                fill={item.reel.locked && showNums ? '#FEF3C7' : '#F1F5F9'}
                stroke={item.reel.locked && showNums ? '#D97706' : '#CBD5E1'}
                strokeWidth="2"
              />
              <text
                x={item.x + 63}
                y="269"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#0F172A"
                fontSize="42"
                fontWeight="900"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {showNums ? formatCardNumber(item.reel.current) : '??'}
              </text>

              {/* Bottom Next Number */}
              <text
                x={item.x + 63}
                y="330"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#94A3B8"
                fontSize="24"
                fontWeight="800"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {showNums ? formatCardNumber(item.reel.next) : '--'}
              </text>
            </g>
          );
        })}

        {/* Red Payline Arrows */}
        <polygon points="82,268 106,258 106,278" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.5" />
        <polygon points="422,268 398,258 398,278" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.5" />

        {/* Status Bar inside Cabinet */}
        <rect x="92" y="396" width="320" height="44" rx="10" fill="#0F172A" stroke="#78350F" strokeWidth="2" />
        <text
          x="252"
          y="422"
          textAnchor="middle"
          fill="#FDE68A"
          fontSize="13"
          fontWeight="800"
          letterSpacing="1.2"
        >
          {isSpinning
            ? frame.reel1.locked
              ? `1º TRAVADO (${formatCardNumber(frame.reel1.current)}) · GIRANDO 2º...`
              : 'ROLOS GIRANDO...'
            : hasResult
              ? `SORTEADOS: ${formatCardNumber(pair[0])} E ${formatCardNumber(pair[1])}`
              : 'PUXE A ALAVANCA PARA SORTEAR'}
        </text>
      </svg>

      <button
        type="button"
        onClick={onSpinRequest}
        disabled={isSpinning || !canSpin}
        className="absolute bottom-3 px-6 py-2 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 font-black text-xs tracking-[0.14em] shadow-lg hover:from-amber-300 hover:to-amber-500 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
      >
        {isSpinning ? 'GIRANDO...' : hubLabel}
      </button>
    </div>
  );
}

/* ============================================================================
 * 7. PAINEL LUMINOSO DE TV (60 LUZES DE AUDITÓRIO)
 * ============================================================================ */
function PainelTvStage({
  pair,
  t,
  isSpinning,
  hasResult,
  selectedNumber,
  chosenSet,
  canSpin,
  hubLabel,
  onSpinRequest,
}: SubStageProps & { chosenSet: Set<number> }) {
  const frame = computeTvBoardFrame(pair, t);
  const cells = Array.from({ length: TOTAL_ROULETTE_CARDS }, (_, i) => i + 1);

  return (
    <div className="w-full h-full flex flex-col justify-between p-3.5 sm:p-4 bg-gradient-to-b from-[#0E1525] to-[#060910]">
      {/* Studio Marquee Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-500/25">
        <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.18em] text-amber-300 uppercase">
          Painel Luminoso 01–60
        </span>
        <span className="font-mono text-xs font-bold tabular-nums text-white">
          {isSpinning || hasResult
            ? `${formatCardNumber(frame.displayPair[0])} · ${formatCardNumber(frame.displayPair[1])}`
            : '-- · --'}
        </span>
      </div>

      {/* 10x6 Illuminated Auditorium Grid */}
      <div
        role="img"
        aria-label="Painel Luminoso de auditório com 60 números iluminados"
        className="grid grid-cols-10 gap-1 sm:gap-1.5 my-auto py-2"
      >
        {cells.map((num) => {
          const isSpot1 = (isSpinning || hasResult) && frame.activeCell1 === num;
          const isSpot2 = (isSpinning || hasResult) && frame.activeCell2 === num;
          const isSpotlight = isSpot1 || isSpot2;
          const isPicked = hasResult && selectedNumber === num;
          const isAlreadyOpened = chosenSet.has(num);

          let cellClass =
            'bg-slate-900/90 text-slate-300 border-slate-700/80';

          if (isPicked) {
            cellClass =
              'bg-white text-slate-950 border-white shadow-[0_0_16px_rgba(255,255,255,0.85)] scale-105 z-10';
          } else if (isSpot1) {
            cellClass =
              'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.9)] scale-105 z-10';
          } else if (isSpot2) {
            cellClass =
              'bg-red-500 text-white border-amber-200 shadow-[0_0_16px_rgba(239,68,68,0.9)] scale-105 z-10';
          } else if (isAlreadyOpened) {
            cellClass =
              'bg-slate-100 text-slate-900 border-slate-300 font-extrabold';
          }

          return (
            <div
              key={num}
              data-testid={`roleta-panel-cell-${num}`}
              data-spotlight={isSpotlight ? 'true' : 'false'}
              className={`aspect-square rounded-md border flex items-center justify-center font-mono text-[10px] sm:text-xs font-extrabold tabular-nums transition-transform duration-75 ${cellClass}`}
            >
              {formatCardNumber(num)}
            </div>
          );
        })}
      </div>

      {/* Bottom Stage Action Bar */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-500/20">
        <div className="flex items-center gap-3 text-[10px] sm:text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" aria-hidden="true" />
            <span>1º Luz</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-red-500 inline-block" aria-hidden="true" />
            <span>2º Luz</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onSpinRequest}
          disabled={isSpinning || !canSpin}
          className="px-4 py-1.5 rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 font-black text-xs tracking-[0.12em] shadow hover:from-amber-300 hover:to-amber-500 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {isSpinning ? 'SORTEANDO...' : hubLabel}
        </button>
      </div>
    </div>
  );
}

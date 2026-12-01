import React from 'react';
import {
  BoardLetterItem,
  BoardObstacleItem,
  SnakeAvatarId,
  SnakeCharacterModelId,
  SnakeColorPalette,
  SnakeDirection,
} from '../../types/snakeEduTypes';

export type SnakeMood = 'normal' | 'happy' | 'wrong' | 'dizzy';

/* ============================================================================
 * 1. CUSTOM TITLE LOGO LOCKUP (Playful Storybook Vector Emblem)
 * ============================================================================ */
export const SnakeEduLogoLockup: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        viewBox="0 0 72 72"
        className={compact ? 'w-11 h-11 shrink-0' : 'w-16 h-16 shrink-0'}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="seLogoBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#86EFAC" />
          </linearGradient>
          <linearGradient id="seSnakeHead" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
        </defs>
        <rect
          x="3"
          y="3"
          width="66"
          height="66"
          rx="18"
          fill="url(#seLogoBg)"
          stroke="#15803D"
          strokeWidth="3.5"
        />
        {/* Little wooden ABC block behind */}
        <rect
          x="40"
          y="10"
          width="21"
          height="21"
          rx="5"
          fill="#FFFFFF"
          stroke="#F97316"
          strokeWidth="2.5"
        />
        <text
          x="50.5"
          y="25.5"
          textAnchor="middle"
          fontSize="14"
          fontWeight="900"
          fill="#EA580C"
          fontFamily="sans-serif"
        >
          A
        </text>
        {/* Curving green body */}
        <path
          d="M14 54 C14 38, 30 40, 34 32"
          fill="none"
          stroke="#15803D"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M14 54 C14 38, 30 40, 34 32"
          fill="none"
          stroke="#22C55E"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Smiling snake head */}
        <ellipse
          cx="34"
          cy="34"
          rx="17"
          ry="15"
          fill="url(#seSnakeHead)"
          stroke="#14532D"
          strokeWidth="2.8"
        />
        {/* Cute rosy cheeks */}
        <circle cx="22" cy="37" r="3.2" fill="#FDA4AF" opacity="0.85" />
        <circle cx="46" cy="37" r="3.2" fill="#FDA4AF" opacity="0.85" />
        {/* Eyes */}
        <circle cx="27" cy="30" r="4.6" fill="#FFFFFF" />
        <circle cx="41" cy="30" r="4.6" fill="#FFFFFF" />
        <circle cx="28" cy="30" r="2.4" fill="#0F172A" />
        <circle cx="42" cy="30" r="2.4" fill="#0F172A" />
        <circle cx="29" cy="28.7" r="1" fill="#FFFFFF" />
        <circle cx="43" cy="28.7" r="1" fill="#FFFFFF" />
        {/* Joyful smile */}
        <path
          d="M27 39 Q34 45 41 39"
          fill="none"
          stroke="#14532D"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Little red bow */}
        <path d="M26 19 L34 22 L26 25 Z" fill="#EF4444" />
        <path d="M42 19 L34 22 L42 25 Z" fill="#EF4444" />
        <circle cx="34" cy="22" r="2.5" fill="#FDE047" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-black tracking-tight uppercase ${
            compact ? 'text-base sm:text-lg text-emerald-950' : 'text-2xl sm:text-4xl text-white drop-shadow-[0_3px_0_rgba(20,83,45,0.9)]'
          }`}
        >
          COBRINHA EDUCATIVA
        </span>
        {!compact && (
          <span className="mt-1.5 text-xs sm:text-sm font-bold tracking-wide text-amber-200 drop-shadow">
            Leia, brinque e forme frases divertidas!
          </span>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. CHILD AVATAR BADGES (8 Crisp Illustrated Vector Icons)
 * ============================================================================ */
export const SnakeAvatarBadge: React.FC<{
  avatarId: SnakeAvatarId;
  size?: 'sm' | 'md' | 'lg';
}> = ({ avatarId, size = 'md' }) => {
  const dim =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  const bgMap: Record<SnakeAvatarId, string> = {
    sol: '#FEF3C7',
    arco_iris: '#E0F2FE',
    borboleta: '#FCE7F3',
    coruja: '#EDE9FE',
    estrela: '#FEF9C3',
    flor: '#DCFCE7',
    foguete: '#FFEDD5',
    abelha: '#FEF3C7',
  };

  return (
    <div
      className={`${dim} rounded-2xl border-2 border-slate-900/10 shadow-sm flex items-center justify-center shrink-0`}
      style={{ backgroundColor: bgMap[avatarId] ?? '#FEF3C7' }}
    >
      <svg viewBox="0 0 48 48" className="w-[82%] h-[82%]" aria-hidden="true">
        {avatarId === 'sol' && (
          <g>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="24"
                y1="5"
                x2="24"
                y2="10"
                stroke="#F59E0B"
                strokeWidth="3.5"
                strokeLinecap="round"
                transform={`rotate(${deg} 24 24)`}
              />
            ))}
            <circle cx="24" cy="24" r="11" fill="#FACC15" stroke="#EA580C" strokeWidth="2.2" />
            <circle cx="20" cy="22" r="1.7" fill="#7C2D12" />
            <circle cx="28" cy="22" r="1.7" fill="#7C2D12" />
            <path d="M20 27 Q24 30 28 27" fill="none" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {avatarId === 'arco_iris' && (
          <g>
            <path d="M8 33 A16 16 0 0 1 40 33" fill="none" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
            <path d="M12 33 A12 12 0 0 1 36 33" fill="none" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
            <path d="M16 33 A8 8 0 0 1 32 33" fill="none" stroke="#22C55E" strokeWidth="4" strokeLinecap="round" />
            <path d="M20 33 A4 4 0 0 1 28 33" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="11" cy="35" r="5" fill="#FFFFFF" />
            <circle cx="37" cy="35" r="5" fill="#FFFFFF" />
          </g>
        )}
        {avatarId === 'borboleta' && (
          <g>
            <ellipse cx="15" cy="20" rx="9" ry="7" fill="#EC4899" />
            <ellipse cx="33" cy="20" rx="9" ry="7" fill="#EC4899" />
            <ellipse cx="16" cy="30" rx="6.5" ry="5.5" fill="#F472B6" />
            <ellipse cx="32" cy="30" rx="6.5" ry="5.5" fill="#F472B6" />
            <circle cx="15" cy="19" r="3" fill="#FEF08A" />
            <circle cx="33" cy="19" r="3" fill="#FEF08A" />
            <rect x="22" y="13" width="4" height="22" rx="2" fill="#4C1D95" />
            <path d="M23 14 Q19 8 16 10" fill="none" stroke="#4C1D95" strokeWidth="2" strokeLinecap="round" />
            <path d="M25 14 Q29 8 32 10" fill="none" stroke="#4C1D95" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {avatarId === 'coruja' && (
          <g>
            <ellipse cx="24" cy="27" rx="14" ry="15" fill="#7C3AED" />
            <ellipse cx="24" cy="32" rx="9" ry="8" fill="#DDD6FE" />
            <circle cx="18" cy="21" r="5.5" fill="#FFFFFF" />
            <circle cx="30" cy="21" r="5.5" fill="#FFFFFF" />
            <circle cx="18" cy="21" r="2.6" fill="#0F172A" />
            <circle cx="30" cy="21" r="2.6" fill="#0F172A" />
            <polygon points="24,23 21,28 27,28" fill="#F59E0B" />
            <polygon points="12,13 18,16 14,20" fill="#5B21B6" />
            <polygon points="36,13 30,16 34,20" fill="#5B21B6" />
          </g>
        )}
        {avatarId === 'estrela' && (
          <g>
            <polygon
              points="24,5 29.5,17 42.5,18.5 32.8,27.5 35.5,40.5 24,34 12.5,40.5 15.2,27.5 5.5,18.5 18.5,17"
              fill="#FACC15"
              stroke="#CA8A04"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="23" r="1.8" fill="#713F12" />
            <circle cx="28" cy="23" r="1.8" fill="#713F12" />
            <path d="M20.5 27.5 Q24 30.5 27.5 27.5" fill="none" stroke="#713F12" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {avatarId === 'flor' && (
          <g>
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <circle
                key={deg}
                cx="24"
                cy="12"
                r="6.5"
                fill="#FB7185"
                transform={`rotate(${deg} 24 24)`}
              />
            ))}
            <circle cx="24" cy="24" r="8" fill="#FDE047" stroke="#EAB308" strokeWidth="2" />
            <circle cx="21.5" cy="23" r="1.5" fill="#713F12" />
            <circle cx="26.5" cy="23" r="1.5" fill="#713F12" />
            <path d="M21 26.5 Q24 29 27 26.5" fill="none" stroke="#713F12" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}
        {avatarId === 'foguete' && (
          <g>
            <path d="M24 6 C32 14 33 25 31 35 L17 35 C15 25 16 14 24 6 Z" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
            <polygon points="17,27 10,36 17,34" fill="#EF4444" />
            <polygon points="31,27 38,36 31,34" fill="#EF4444" />
            <circle cx="24" cy="20" r="4.5" fill="#BAE6FD" stroke="#0369A1" strokeWidth="2" />
            <polygon points="20,35 24,44 28,35" fill="#FACC15" />
          </g>
        )}
        {avatarId === 'abelha' && (
          <g>
            <ellipse cx="19" cy="14" rx="6" ry="4.5" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.5" />
            <ellipse cx="29" cy="14" rx="6" ry="4.5" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.5" />
            <ellipse cx="24" cy="26" rx="13" ry="10" fill="#FACC15" stroke="#451A03" strokeWidth="2.2" />
            <rect x="18" y="17" width="3.5" height="18" fill="#451A03" />
            <rect x="25.5" y="17" width="3.5" height="18" fill="#451A03" />
            <circle cx="32" cy="24" r="1.8" fill="#451A03" />
            <path d="M31 28 Q34 30 35 28" fill="none" stroke="#451A03" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

/* ============================================================================
 * 3. SNAKE CHARACTER PREVIEW (SVG showcase for Setup / Character Screens)
 * ============================================================================ */
export const SnakeCharacterPreview: React.FC<{
  characterId: SnakeCharacterModelId;
  palette: SnakeColorPalette;
  size?: 'sm' | 'md' | 'lg';
}> = ({ characterId, palette, size = 'md' }) => {
  const cls =
    size === 'sm'
      ? 'w-20 h-16'
      : size === 'lg'
        ? 'w-48 h-36'
        : 'w-28 h-22';

  return (
    <svg viewBox="0 0 160 112" className={`${cls} select-none`} aria-hidden="true">
      {/* Soft shadow */}
      <ellipse cx="82" cy="96" rx="54" ry="9" fill="#0F172A" opacity="0.12" />

      {/* Curvy friendly snake body */}
      <path
        d="M24 76 C26 48, 52 86, 72 68 C88 53, 94 52, 108 52"
        fill="none"
        stroke={palette.outline}
        strokeWidth="26"
        strokeLinecap="round"
      />
      <path
        d="M24 76 C26 48, 52 86, 72 68 C88 53, 94 52, 108 52"
        fill="none"
        stroke={palette.body}
        strokeWidth="20"
        strokeLinecap="round"
      />
      {/* Cute stripe spots */}
      <circle cx="34" cy="67" r="4.5" fill={palette.stripe} opacity="0.7" />
      <circle cx="52" cy="74" r="5" fill={palette.belly} opacity="0.85" />
      <circle cx="72" cy="68" r="5" fill={palette.stripe} opacity="0.7" />
      <circle cx="88" cy="56" r="4.5" fill={palette.belly} opacity="0.85" />

      {/* Cute little flicking tongue */}
      <path
        d="M134 55 L146 53 M146 53 L151 49 M146 53 L151 57"
        fill="none"
        stroke="#F43F5E"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Head */}
      <ellipse
        cx="114"
        cy="52"
        rx="24"
        ry="21"
        fill={palette.body}
        stroke={palette.outline}
        strokeWidth="3.5"
      />
      {/* Belly chin highlight */}
      <ellipse cx="116" cy="63" rx="13" ry="6" fill={palette.belly} opacity="0.7" />

      {/* Rosy cheeks */}
      <circle cx="101" cy="57" r="4" fill="#FDA4AF" opacity="0.8" />
      <circle cx="128" cy="57" r="4" fill="#FDA4AF" opacity="0.8" />

      {/* Glossy expressive eyes */}
      <circle cx="106" cy="46" r="6.5" fill="#FFFFFF" stroke={palette.outline} strokeWidth="1.5" />
      <circle cx="123" cy="46" r="6.5" fill="#FFFFFF" stroke={palette.outline} strokeWidth="1.5" />
      <circle cx="108" cy="46" r="3.4" fill="#0F172A" />
      <circle cx="125" cy="46" r="3.4" fill="#0F172A" />
      <circle cx="109.5" cy="44" r="1.4" fill="#FFFFFF" />
      <circle cx="126.5" cy="44" r="1.4" fill="#FFFFFF" />

      {/* Big happy smile */}
      <path
        d="M105 58 Q115 66 125 58"
        fill="none"
        stroke={palette.outline}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Character-specific accessory */}
      {characterId === 'classica' && (
        <g transform="translate(114 29)">
          <path d="M-12 -6 L0 0 L-12 6 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.6" />
          <path d="M12 -6 L0 0 L12 6 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="3.8" fill="#FDE047" stroke="#991B1B" strokeWidth="1.4" />
        </g>
      )}
      {characterId === 'aventureira' && (
        <g transform="translate(114 27)">
          <ellipse cx="0" cy="4" rx="22" ry="6" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <path d="M-13 3 Q-10 -12 0 -12 Q10 -12 13 3 Z" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
          <rect x="-12" y="-1" width="24" height="4" rx="1.5" fill="#15803D" />
        </g>
      )}
      {characterId === 'princesa' && (
        <g transform="translate(114 27)">
          <polygon
            points="-13,5 -15,-9 -5,-1 0,-12 5,-1 15,-9 13,5"
            fill="#FACC15"
            stroke="#A16207"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-2" r="2.6" fill="#EC4899" />
          <circle cx="-8" cy="1" r="2" fill="#38BDF8" />
          <circle cx="8" cy="1" r="2" fill="#38BDF8" />
        </g>
      )}
      {characterId === 'cientista' && (
        <g>
          <circle cx="106" cy="46" r="8.2" fill="none" stroke="#1E293B" strokeWidth="2.6" />
          <circle cx="123" cy="46" r="8.2" fill="none" stroke="#1E293B" strokeWidth="2.6" />
          <line x1="114.2" y1="46" x2="114.8" y2="46" stroke="#1E293B" strokeWidth="2.6" />
        </g>
      )}
      {characterId === 'estrelinha' && (
        <g transform="translate(114 22)">
          <polygon
            points="0,-13 3.8,-4 13,-3 6,3.5 8,12.5 0,8 -8,12.5 -6,3.5 -13,-3 -3.8,-4"
            fill="#FDE047"
            stroke="#CA8A04"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      )}
      {characterId === 'esportista' && (
        <g transform="translate(114 29)">
          <path d="M-16 3 Q-14 -12 2 -12 Q16 -12 16 3 Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2" />
          <path d="M4 1 L26 4 Q24 8 6 6 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.8" />
          <circle cx="2" cy="-12" r="2.6" fill="#FFFFFF" />
        </g>
      )}
    </svg>
  );
};

/* ============================================================================
 * 4. CANVAS 2D GAME RENDERERS (Meadow, 6 Obstacles, Letter Blocks, Expressive Snake)
 * ============================================================================ */

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawMeadowStaticLayer(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  originX: number,
  originY: number,
  gridCols: number,
  gridRows: number,
  cellSize: number
): void {
  // Outer sunlit park meadow backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
  bgGrad.addColorStop(0, '#A7F3D0');
  bgGrad.addColorStop(1, '#86EFAC');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  const boardW = gridCols * cellSize;
  const boardH = gridRows * cellSize;

  // Warm wooden storybook garden border frame (fast crisp drop shadow, zero Gaussian blur cost)
  roundRectPath(ctx, originX - 6, originY - 2, boardW + 16, boardH + 16, 18);
  ctx.fillStyle = 'rgba(20, 83, 45, 0.22)';
  ctx.fill();

  roundRectPath(ctx, originX - 8, originY - 8, boardW + 16, boardH + 16, 18);
  ctx.fillStyle = '#D97706';
  ctx.fill();

  roundRectPath(ctx, originX - 6, originY - 6, boardW + 12, boardH + 12, 16);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();

  // Clip board interior for clean rounded meadow tiles
  ctx.save();
  roundRectPath(ctx, originX, originY, boardW, boardH, 12);
  ctx.clip();

  for (let row = 0; row < gridRows; row++) {
    for (let col = 0; col < gridCols; col++) {
      const isEven = (row + col) % 2 === 0;
      ctx.fillStyle = isEven ? '#DCFCE7' : '#CCF5D8';
      ctx.fillRect(
        originX + col * cellSize,
        originY + row * cellSize,
        cellSize + 0.5,
        cellSize + 0.5
      );

      // Subtle meadow grass blade accents on deterministic cells (low contrast so letters pop!)
      if ((row * 7 + col * 13) % 11 === 0) {
        const cx = originX + (col + 0.24) * cellSize;
        const cy = originY + (row + 0.78) * cellSize;
        ctx.strokeStyle = 'rgba(22, 163, 74, 0.22)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - 2, cy - 5);
        ctx.moveTo(cx + 3, cy);
        ctx.lineTo(cx + 5, cy - 4);
        ctx.stroke();
      } else if ((row * 5 + col * 17) % 19 === 0) {
        // Tiny pastel daisy in background
        const fx = originX + (col + 0.8) * cellSize;
        const fy = originY + (row + 0.22) * cellSize;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

export function drawMeadowButterflies(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  gridCols: number,
  gridRows: number,
  cellSize: number,
  timeSec: number
): void {
  const boardW = gridCols * cellSize;
  const boardH = gridRows * cellSize;
  for (let i = 0; i < 2; i++) {
    const phase = timeSec * (0.45 + i * 0.12) + i * 3.1;
    const bx =
      originX + boardW * (0.18 + 0.64 * (0.5 + 0.5 * Math.sin(phase * 0.7)));
    const by =
      originY + boardH * (0.2 + 0.6 * (0.5 + 0.5 * Math.cos(phase * 0.9)));
    const wing = 3.5 + Math.abs(Math.sin(timeSec * 10 + i)) * 3.5;
    ctx.save();
    ctx.translate(bx, by);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = i === 0 ? '#F472B6' : '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(-wing * 0.7, 0, wing, 3.2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(wing * 0.7, 0, wing, 3.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawMeadowBackground(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  originX: number,
  originY: number,
  gridCols: number,
  gridRows: number,
  cellSize: number,
  timeSec: number
): void {
  drawMeadowStaticLayer(
    ctx,
    canvasW,
    canvasH,
    originX,
    originY,
    gridCols,
    gridRows,
    cellSize
  );
  drawMeadowButterflies(
    ctx,
    originX,
    originY,
    gridCols,
    gridRows,
    cellSize,
    timeSec
  );
}

export function drawObstacleSprite(
  ctx: CanvasRenderingContext2D,
  obs: BoardObstacleItem,
  originX: number,
  originY: number,
  cellSize: number,
  timeSec: number
): void {
  const cx = originX + (obs.x + 0.5) * cellSize;
  const cy = originY + (obs.y + 0.5) * cellSize;
  const r = cellSize * 0.42;

  ctx.save();
  ctx.translate(cx, cy);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.78, r * 0.85, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (obs.kind) {
    case 'pedra': {
      // Smooth rounded warm grey-blue storybook boulder with moss tuft
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.6);
      ctx.quadraticCurveTo(-r * 0.95, -r * 0.5, -r * 0.15, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.88, -r * 0.7, r * 0.88, r * 0.55);
      ctx.quadraticCurveTo(0, r * 0.8, -r * 0.85, r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.ellipse(-r * 0.25, -r * 0.22, r * 0.35, r * 0.18, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // Moss patch
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(r * 0.3, -r * 0.48, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'arvore': {
      // Friendly storybook apple tree with gentle sway
      const sway = Math.sin(timeSec * 2 + obs.x) * 1.2;
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.8;
      roundRectPath(ctx, -r * 0.22, 0, r * 0.44, r * 0.72, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#16A34A';
      ctx.strokeStyle = '#14532D';
      ctx.beginPath();
      ctx.arc(sway, -r * 0.25, r * 0.62, 0, Math.PI * 2);
      ctx.arc(-r * 0.42 + sway, 0, r * 0.42, 0, Math.PI * 2);
      ctx.arc(r * 0.42 + sway, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute tiny red apples
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(-r * 0.28 + sway, -r * 0.2, r * 0.12, 0, Math.PI * 2);
      ctx.arc(r * 0.25 + sway, -r * 0.35, r * 0.12, 0, Math.PI * 2);
      ctx.arc(r * 0.15 + sway, r * 0.04, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'tronco': {
      // Warm wooden log with rings and a tiny sprout
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2;
      roundRectPath(ctx, -r * 0.85, -r * 0.35, r * 1.7, r * 0.9, r * 0.35);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.ellipse(-r * 0.58, r * 0.1, r * 0.25, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sprout leaf
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(r * 0.3, -r * 0.45, r * 0.24, r * 0.13, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'arbusto': {
      // Plump flowering hedge bush
      ctx.fillStyle = '#15803D';
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-r * 0.4, r * 0.18, r * 0.48, 0, Math.PI * 2);
      ctx.arc(r * 0.4, r * 0.18, r * 0.48, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.15, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Little colorful flowers
      const dots = [
        { x: -r * 0.35, y: r * 0.1, c: '#F472B6' },
        { x: r * 0.3, y: 0, c: '#FACC15' },
        { x: 0, y: -r * 0.3, c: '#38BDF8' },
      ];
      for (const d of dots) {
        ctx.fillStyle = d.c;
        ctx.beginPath();
        ctx.arc(d.x, d.y, r * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'montanha': {
      // Cute snowy storybook peak
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 0.65);
      ctx.lineTo(0, -r * 0.85);
      ctx.lineTo(r * 0.9, r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Snowy cap
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(-r * 0.36, -r * 0.22);
      ctx.lineTo(-r * 0.1, -r * 0.35);
      ctx.lineTo(r * 0.12, -r * 0.2);
      ctx.lineTo(r * 0.36, -r * 0.24);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'caixa': {
      // Warm wooden toy crate
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, -r * 0.78, -r * 0.72, r * 1.56, r * 1.44, 6);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.58);
      ctx.lineTo(r * 0.65, r * 0.58);
      ctx.moveTo(r * 0.65, -r * 0.58);
      ctx.lineTo(-r * 0.65, r * 0.58);
      ctx.stroke();

      // Inner plank border
      ctx.strokeRect(-r * 0.58, -r * 0.52, r * 1.16, r * 1.04);
      break;
    }
  }

  ctx.restore();
}

export function drawLetterTile(
  ctx: CanvasRenderingContext2D,
  letter: BoardLetterItem,
  originX: number,
  originY: number,
  cellSize: number,
  timeSec: number,
  wrongPulseSec: number
): void {
  const pad = Math.max(2, cellSize * 0.08);
  const w = cellSize - pad * 2;
  const h = cellSize - pad * 2;
  const shakeX =
    wrongPulseSec > 0 ? Math.sin(timeSec * 55) * 3.5 * Math.min(1, wrongPulseSec * 2) : 0;
  const bobY = Math.sin(timeSec * 2.6 + letter.sequenceIndex * 0.8) * 1.4;

  const x = originX + letter.x * cellSize + pad + shakeX;
  const y = originY + letter.y * cellSize + pad + bobY;

  ctx.save();

  // Soft 3D toy block underside shadow
  roundRectPath(ctx, x, y + 3, w, h, Math.max(6, cellSize * 0.22));
  ctx.fillStyle = wrongPulseSec > 0 ? '#DC2626' : '#CBD5E1';
  ctx.fill();

  // Crisp pure-white wooden letter block face
  roundRectPath(ctx, x, y, w, h, Math.max(6, cellSize * 0.22));
  ctx.fillStyle = wrongPulseSec > 0 ? '#FEE2E2' : '#FFFFFF';
  ctx.fill();

  ctx.lineWidth = Math.max(2, cellSize * 0.06);
  ctx.strokeStyle = wrongPulseSec > 0 ? '#EF4444' : '#334155';
  ctx.stroke();

  // Bold high-contrast black letter (clear & legible for children)
  ctx.fillStyle = wrongPulseSec > 0 ? '#B91C1C' : '#0F172A';
  ctx.font = `900 ${Math.round(cellSize * 0.56)}px ui-rounded, system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter.char, x + w / 2, y + h / 2 + 1);

  ctx.restore();
}

export function drawEducationalSnake(
  ctx: CanvasRenderingContext2D,
  worldPoints: { x: number; y: number }[],
  dir: SnakeDirection,
  palette: SnakeColorPalette,
  characterId: SnakeCharacterModelId,
  cellSize: number,
  timeSec: number,
  mood: SnakeMood
): void {
  if (worldPoints.length === 0) return;

  const bodyRadius = cellSize * 0.37;

  ctx.save();

  // 1. Soft ground shadow under full snake body
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (worldPoints.length > 1) {
    ctx.beginPath();
    ctx.moveTo(worldPoints[0].x, worldPoints[0].y + 4);
    for (let i = 1; i < worldPoints.length; i++) {
      ctx.lineTo(worldPoints[i].x, worldPoints[i].y + 4);
    }
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = bodyRadius * 2;
    ctx.stroke();

    // 2. Dark outline stroke
    ctx.beginPath();
    ctx.moveTo(worldPoints[0].x, worldPoints[0].y);
    for (let i = 1; i < worldPoints.length; i++) {
      ctx.lineTo(worldPoints[i].x, worldPoints[i].y);
    }
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = bodyRadius * 2.15;
    ctx.stroke();

    // 3. Vibrant main body stroke
    ctx.beginPath();
    ctx.moveTo(worldPoints[0].x, worldPoints[0].y);
    for (let i = 1; i < worldPoints.length; i++) {
      ctx.lineTo(worldPoints[i].x, worldPoints[i].y);
    }
    ctx.strokeStyle = palette.body;
    ctx.lineWidth = bodyRadius * 1.75;
    ctx.stroke();

    // 4. Playful polka/stripe dots along body segments
    for (let i = 1; i < worldPoints.length; i++) {
      const p = worldPoints[i];
      const dotR = bodyRadius * (i === worldPoints.length - 1 ? 0.32 : 0.44);
      ctx.fillStyle = i % 2 === 0 ? palette.belly : palette.stripe;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(p.x, p.y, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 5. Expressive Snake Head
  const head = worldPoints[0];
  let angle = 0;
  if (dir === 'RIGHT') angle = 0;
  else if (dir === 'DOWN') angle = Math.PI / 2;
  else if (dir === 'LEFT') angle = Math.PI;
  else if (dir === 'UP') angle = -Math.PI / 2;

  const headR = cellSize * 0.45;
  ctx.translate(head.x, head.y);
  ctx.rotate(angle);

  // Cute flicking tongue (only when happy or normal)
  const tongueFlick = Math.sin(timeSec * 8) > 0.4 || mood === 'happy';
  if (tongueFlick && mood !== 'dizzy') {
    const ext = mood === 'happy' ? headR * 0.65 : headR * 0.48;
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = Math.max(2, cellSize * 0.06);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headR * 0.85, 0);
    ctx.lineTo(headR + ext, 0);
    ctx.lineTo(headR + ext + 4, -3.5);
    ctx.moveTo(headR + ext, 0);
    ctx.lineTo(headR + ext + 4, 3.5);
    ctx.stroke();
  }

  // Main rounded head shape
  ctx.fillStyle = palette.body;
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = Math.max(2.2, cellSize * 0.07);
  ctx.beginPath();
  ctx.ellipse(headR * 0.08, 0, headR * 1.08, headR * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = '#FDA4AF';
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(headR * 0.35, -headR * 0.62, headR * 0.2, 0, Math.PI * 2);
  ctx.arc(headR * 0.35, headR * 0.62, headR * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Periodic natural eye blink
  const isBlinking =
    mood === 'normal' && Math.sin(timeSec * 1.7) > 0.96;

  const eyeX = headR * 0.26;
  const eyeY = headR * 0.44;
  const eyeR = headR * 0.3;

  if (mood === 'dizzy') {
    // Cartoon X/spiral dizzy eyes on obstacle bump
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    for (const side of [-1, 1]) {
      const cy = side * eyeY;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(eyeX, cy, eyeR * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(eyeX - eyeR * 0.45, cy - eyeR * 0.45);
      ctx.lineTo(eyeX + eyeR * 0.45, cy + eyeR * 0.45);
      ctx.moveTo(eyeX + eyeR * 0.45, cy - eyeR * 0.45);
      ctx.lineTo(eyeX - eyeR * 0.45, cy + eyeR * 0.45);
      ctx.stroke();
    }
  } else if (isBlinking) {
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 2.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(eyeX, side * eyeY, eyeR * 0.7, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  } else {
    for (const side of [-1, 1]) {
      const cy = side * eyeY;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(eyeX, cy, mood === 'wrong' ? eyeR * 1.15 : eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pupil looking forward
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(
        eyeX + eyeR * 0.26,
        cy,
        mood === 'wrong' ? eyeR * 0.36 : eyeR * 0.52,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Eye shine
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(eyeX + eyeR * 0.4, cy - eyeR * 0.22, eyeR * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Happy chomping mouth
  if (mood === 'happy') {
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(headR * 0.76, 0, headR * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Character-specific head accessory (cleanly placed on crown of head)
  if (characterId === 'classica') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(-headR * 0.45, -headR * 0.45);
    ctx.lineTo(-headR * 0.2, 0);
    ctx.lineTo(-headR * 0.45, headR * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(-headR * 0.25, 0, headR * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'aventureira') {
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.32, 0, headR * 0.44, headR * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(-headR * 0.32, 0, headR * 0.24, headR * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'princesa') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.15, -headR * 0.42);
    ctx.lineTo(-headR * 0.65, -headR * 0.52);
    ctx.lineTo(-headR * 0.45, -headR * 0.14);
    ctx.lineTo(-headR * 0.78, 0);
    ctx.lineTo(-headR * 0.45, headR * 0.14);
    ctx.lineTo(-headR * 0.65, headR * 0.52);
    ctx.lineTo(-headR * 0.15, headR * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (characterId === 'cientista') {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(eyeX, -eyeY, eyeR * 1.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR * 1.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(eyeX, -eyeY + eyeR * 1.25);
    ctx.lineTo(eyeX, eyeY - eyeR * 1.25);
    ctx.stroke();
  } else if (characterId === 'estrelinha') {
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const sx = -headR * 0.36;
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? headR * 0.38 : headR * 0.17;
      const a = (i * Math.PI) / 5;
      const px = sx + Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (characterId === 'esportista') {
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.32, 0, headR * 0.42, headR * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-headR * 0.8, -headR * 0.34, headR * 0.34, headR * 0.68);
  }

  ctx.restore();
}

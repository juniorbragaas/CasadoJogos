import type { DotsAvatarId, DotsSpecialFigureKind } from '../../types/dotsTypes';

interface AvatarSvgProps {
  avatar: DotsAvatarId;
  color?: string;
  size?: number;
  className?: string;
}

export function DotsAvatarIcon({
  avatar,
  color = 'currentColor',
  size = 20,
  className = '',
}: AvatarSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {avatar === 'coroa' && (
        <>
          <path
            d="M3.5 17.5L5 8.5L9.5 12L12 6L14.5 12L19 8.5L20.5 17.5H3.5Z"
            fill={color}
            stroke="#0F172A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect
            x="4"
            y="18"
            width="16"
            height="2.4"
            rx="1.2"
            fill={color}
            stroke="#0F172A"
            strokeWidth="1.2"
          />
        </>
      )}
      {avatar === 'raio' && (
        <path
          d="M13.8 2.8L5.2 13.4H11.5L10.2 21.2L18.8 10.6H12.5L13.8 2.8Z"
          fill={color}
          stroke="#0F172A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {avatar === 'foguete' && (
        <>
          <path
            d="M12 2.8C15.8 5.2 17.2 9.4 16.4 14.5L12 18L7.6 14.5C6.8 9.4 8.2 5.2 12 2.8Z"
            fill={color}
            stroke="#0F172A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="9.6" r="2.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
          <path d="M7.5 13L4.5 16L7.8 16.5" fill={color} stroke="#0F172A" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M16.5 13L19.5 16L16.2 16.5" fill={color} stroke="#0F172A" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M10.2 18.5L12 21.5L13.8 18.5" fill="#F59E0B" />
        </>
      )}
      {avatar === 'dragao' && (
        <>
          <path
            d="M4.5 14C4.5 8.5 8.5 5 13 5C16.8 5 19.5 7.6 19.5 11.2C19.5 14.5 17 17.8 13.2 18.8L8.5 19.5L4.5 14Z"
            fill={color}
            stroke="#0F172A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M8.5 6L6 3L10.5 4.8" fill={color} stroke="#0F172A" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M14.5 5.4L17 3L17.2 6.8" fill={color} stroke="#0F172A" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="14.2" cy="10.4" r="1.6" fill="#FEF08A" stroke="#0F172A" strokeWidth="1" />
          <path d="M11 14.5H15.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {avatar === 'escudo' && (
        <>
          <path
            d="M12 3L19.5 6V11.8C19.5 16.4 16.2 19.8 12 21.3C7.8 19.8 4.5 16.4 4.5 11.8V6L12 3Z"
            fill={color}
            stroke="#0F172A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M12 6.8V17.4" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
          <path d="M8 11.2H16" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
        </>
      )}
      {avatar === 'estrela' && (
        <path
          d="M12 2.8L14.8 8.6L21.2 9.5L16.6 14L17.7 20.4L12 17.4L6.3 20.4L7.4 14L2.8 9.5L9.2 8.6L12 2.8Z"
          fill={color}
          stroke="#0F172A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {avatar === 'raposa' && (
        <>
          <path
            d="M5 5L9 9H15L19 5L19.8 13.5L12 20L4.2 13.5L5 5Z"
            fill={color}
            stroke="#0F172A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M9.5 15L12 19.5L14.5 15H9.5Z" fill="#FFFFFF" />
          <circle cx="9.2" cy="12.5" r="1.2" fill="#0F172A" />
          <circle cx="14.8" cy="12.5" r="1.2" fill="#0F172A" />
        </>
      )}
      {avatar === 'robo' && (
        <>
          <line x1="12" y1="3" x2="12" y2="6.5" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="3" r="1.5" fill={color} stroke="#0F172A" strokeWidth="1.2" />
          <rect x="4.5" y="6.8" width="15" height="12.8" rx="3.2" fill={color} stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="9.2" cy="12" r="1.7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
          <circle cx="14.8" cy="12" r="1.7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
          <rect x="8.5" y="15.8" width="7" height="1.6" rx="0.8" fill="#FFFFFF" />
        </>
      )}
      {avatar === 'leao' && (
        <>
          <circle cx="12" cy="12.2" r="8.4" fill={color} stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="12" cy="12.8" r="5.3" fill="#FEF3C7" stroke="#0F172A" strokeWidth="1.3" />
          <circle cx="10" cy="11.8" r="1.1" fill="#0F172A" />
          <circle cx="14" cy="11.8" r="1.1" fill="#0F172A" />
          <path d="M10.8 14.3L12 15.4L13.2 14.3" stroke="#0F172A" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {avatar === 'trofeu' && (
        <>
          <path
            d="M7 4.5H17V10.5C17 13.3 14.8 15.5 12 15.5C9.2 15.5 7 13.3 7 10.5V4.5Z"
            fill={color}
            stroke="#0F172A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M7 6.5H4.2C4.2 9.4 5.2 11 7 11.4" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M17 6.5H19.8C19.8 9.4 18.8 11 17 11.4" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M12 15.5V19" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="8" y="18.8" width="8" height="2.4" rx="1" fill={color} stroke="#0F172A" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
}

export function DotsSpecialSvg({
  kind,
  size = 24,
}: {
  kind: DotsSpecialFigureKind;
  size?: number;
}) {
  if (kind === 'star') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M14 2.5L17.3 9.4L24.9 10.4L19.4 15.8L20.7 23.3L14 19.7L7.3 23.3L8.6 15.8L3.1 10.4L10.7 9.4L14 2.5Z"
          fill="#FACC15"
          stroke="#92400E"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M14 5.5L16 10.2L11.8 11.6L14 5.5Z"
          fill="#FEF9C3"
          opacity="0.8"
        />
      </svg>
    );
  }
  if (kind === 'diamond') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M7.5 4.5H20.5L25 11.2L14 24L3 11.2L7.5 4.5Z"
          fill="#06B6D4"
          stroke="#164E63"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M7.5 4.5L10.5 11.2L14 24L17.5 11.2L20.5 4.5" stroke="#CFFAFE" strokeWidth="1.3" opacity="0.85" />
        <path d="M3 11.2H25" stroke="#CFFAFE" strokeWidth="1.3" opacity="0.85" />
        <path d="M10.5 11.2L14 4.5L17.5 11.2H10.5Z" fill="#A5F3FC" opacity="0.7" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M8.5 4.5H19.5V11.8C19.5 15 17 17.5 14 17.5C11 17.5 8.5 15 8.5 11.8V4.5Z"
        fill="#F59E0B"
        stroke="#78350F"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M8.5 6.8H5C5 10.4 6.2 12.6 8.5 13.1" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
      <path d="M19.5 6.8H23C23 10.4 21.8 12.6 19.5 13.1" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 17.5V21.5" stroke="#78350F" strokeWidth="2.4" />
      <rect x="8.8" y="21.2" width="10.4" height="3" rx="1.2" fill="#FBBF24" stroke="#78350F" strokeWidth="1.6" />
      <path d="M11 7.2V11.4" stroke="#FEF3C7" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function DotsMysterySvg({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect
        x="3.5"
        y="3.5"
        width="21"
        height="21"
        rx="6"
        fill="#7C3AED"
        stroke="#4C1D95"
        strokeWidth="1.8"
      />
      <rect
        x="5.5"
        y="5.5"
        width="17"
        height="17"
        rx="4"
        fill="#8B5CF6"
        opacity="0.55"
      />
      <text
        x="14"
        y="19.5"
        textAnchor="middle"
        fill="#FEF08A"
        fontSize="15"
        fontWeight="900"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      >
        ?
      </text>
    </svg>
  );
}

export function DotsLogoLockup({ dark = true }: { dark?: boolean }) {
  return (
    <div className="inline-flex items-center gap-3.5 select-none">
      <svg
        width="54"
        height="54"
        viewBox="0 0 54 54"
        fill="none"
        className="shrink-0 drop-shadow-sm"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="3"
          width="48"
          height="48"
          rx="14"
          fill={dark ? '#0F172A' : '#FFFFFF'}
          stroke={dark ? '#334155' : '#CBD5E1'}
          strokeWidth="2"
        />
        {/* Blue captured tile */}
        <rect x="13" y="13" width="14" height="14" rx="2.5" fill="rgba(37, 99, 235, 0.35)" />
        {/* Red captured tile */}
        <rect x="27" y="27" width="14" height="14" rx="2.5" fill="rgba(220, 38, 38, 0.35)" />
        {/* Blue edges */}
        <path d="M13 13H27V27H13V13Z" stroke="#3B82F6" strokeWidth="3.2" strokeLinejoin="round" />
        {/* Red edges */}
        <path d="M27 27H41V41H27V27Z" stroke="#EF4444" strokeWidth="3.2" strokeLinejoin="round" />
        {/* Dots */}
        {[
          [13, 13],
          [27, 13],
          [41, 13],
          [13, 27],
          [27, 27],
          [41, 27],
          [13, 41],
          [27, 41],
          [41, 41],
        ].map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="3.2"
            fill={dark ? '#F8FAFC' : '#0F172A'}
          />
        ))}
      </svg>
      <div>
        <div
          className={`font-display text-2xl sm:text-4xl font-black tracking-tight leading-none ${
            dark ? 'text-white' : 'text-slate-950'
          }`}
        >
          DOTS
        </div>
        <div
          className={`text-xs sm:text-sm font-bold tracking-widest uppercase mt-1 ${
            dark ? 'text-sky-300' : 'text-blue-700'
          }`}
        >
          BATALHA DE PONTOS
        </div>
      </div>
    </div>
  );
}

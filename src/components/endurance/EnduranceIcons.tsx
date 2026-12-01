import { useEffect, useRef } from 'react';
import {
  EnduranceAvatarId,
  EnduranceVehicleSpec,
} from '../../types/enduranceTypes';
import { drawEnduranceVehicle } from '../../utils/enduranceVehicleArt';

export function EnduranceLogoLockup({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3.5 select-none">
      <svg
        viewBox="0 0 60 60"
        width={compact ? 42 : 56}
        height={compact ? 42 : 56}
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="enduranceBadgeBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="enduranceHorizon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="56"
          height="56"
          rx="14"
          fill="#0F172A"
          stroke="url(#enduranceBadgeBg)"
          strokeWidth="3"
        />
        {/* Sunset disc */}
        <circle cx="30" cy="24" r="11" fill="url(#enduranceHorizon)" />
        {/* Perspective Enduro road */}
        <polygon points="24,28 36,28 50,52 10,52" fill="#1E293B" />
        <polygon points="29,28 31,28 32.5,52 27.5,52" fill="#F8FAFC" />
        {/* Side curbs */}
        <line x1="24" y1="28" x2="10" y2="52" stroke="#EF4444" strokeWidth="2.5" />
        <line x1="36" y1="28" x2="50" y2="52" stroke="#EF4444" strokeWidth="2.5" />
        {/* Speed chevron */}
        <path
          d="M21 44 L30 37 L39 44"
          fill="none"
          stroke="#FACC15"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="min-w-0">
        <div
          className={`font-display font-black tracking-tight text-white leading-none ${
            compact ? 'text-xl' : 'text-3xl sm:text-4xl'
          }`}
        >
          ENDURANCE
        </div>
        <div
          className={`font-display font-extrabold tracking-[0.22em] text-amber-400 leading-tight mt-0.5 ${
            compact ? 'text-[10px]' : 'text-xs sm:text-sm'
          }`}
        >
          RACING
        </div>
      </div>
    </div>
  );
}

export function EnduranceAvatarIcon({
  avatarId,
  customAvatarDataUrl,
  size = 32,
  className = '',
}: {
  avatarId: EnduranceAvatarId;
  customAvatarDataUrl?: string;
  size?: number;
  className?: string;
}) {
  if (customAvatarDataUrl) {
    return (
      <img
        src={customAvatarDataUrl}
        alt="Avatar do piloto"
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`rounded-full object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {avatarId === 'capacete_f1' && (
        <>
          <circle cx="18" cy="18" r="16" fill="#DC2626" />
          <path d="M8 19 C8 11 13 7 20 7 C26 7 29 12 29 19 L29 24 C29 26 27 27 24 27 L12 27 C9 27 8 24 8 19 Z" fill="#F8FAFC" />
          <path d="M16 14 L28 14 L27 21 L17 21 Z" fill="#0F172A" />
          <path d="M18 15.5 L26 15.5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {avatarId === 'piloto_moto' && (
        <>
          <circle cx="18" cy="18" r="16" fill="#1D4ED8" />
          <path d="M9 21 C9 11 15 7 22 9 C27 11 29 16 28 23 L14 26 Z" fill="#0F172A" />
          <path d="M16 14 L27 15 L25 20 L16 19 Z" fill="#FACC15" />
          <path d="M10 17 L15 17" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {avatarId === 'bandeira' && (
        <>
          <circle cx="18" cy="18" r="16" fill="#0F172A" />
          <rect x="9" y="10" width="6" height="5" fill="#F8FAFC" />
          <rect x="21" y="10" width="6" height="5" fill="#F8FAFC" />
          <rect x="15" y="15" width="6" height="5" fill="#F8FAFC" />
          <rect x="9" y="20" width="6" height="5" fill="#F8FAFC" />
          <rect x="21" y="20" width="6" height="5" fill="#F8FAFC" />
        </>
      )}
      {avatarId === 'trofeu' && (
        <>
          <circle cx="18" cy="18" r="16" fill="#B45309" />
          <path d="M12 9 H24 V16 C24 20 21 22 18 22 C15 22 12 20 12 16 Z" fill="#FDE047" />
          <rect x="16" y="22" width="4" height="4" fill="#FACC15" />
          <rect x="12" y="26" width="12" height="3" rx="1" fill="#FDE047" />
        </>
      )}
      {avatarId === 'aguia' && (
        <>
          <circle cx="18" cy="18" r="16" fill="#0F766E" />
          <path d="M7 18 L17 11 L29 14 L22 19 L27 25 L16 21 Z" fill="#F8FAFC" />
          <circle cx="20" cy="15" r="1.5" fill="#0F172A" />
        </>
      )}
      {avatarId === 'raio' && (
        <>
          <circle cx="18" cy="18" r="16" fill="#7C3AED" />
          <polygon points="20,6 10,20 17,20 15,30 26,16 19,16" fill="#FDE047" />
        </>
      )}
      {avatarId === 'lobo' && (
        <>
          <circle cx="18" cy="18" r="16" fill="#334155" />
          <polygon points="10,11 14,16 18,14 22,16 26,11 25,25 18,28 11,25" fill="#E2E8F0" />
          <circle cx="14.5" cy="19" r="1.6" fill="#EF4444" />
          <circle cx="21.5" cy="19" r="1.6" fill="#EF4444" />
        </>
      )}
      {avatarId === 'estrela' && (
        <>
          <circle cx="18" cy="18" r="16" fill="#EA580C" />
          <polygon
            points="18,7 21.2,14 28.8,14.8 23,19.8 24.6,27.2 18,23.3 11.4,27.2 13,19.8 7.2,14.8 14.8,14"
            fill="#FEF08A"
          />
        </>
      )}
    </svg>
  );
}

/**
 * Live rear-perspective vehicle preview using the exact same Canvas2D vehicle renderer
 * as the race engine, including custom uploaded sprites and paint color.
 */
export function EnduranceVehiclePreview({
  vehicle,
  colorHex,
  width = 180,
  height = 104,
}: {
  vehicle: EnduranceVehicleSpec;
  colorHex: string;
  width?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let customImg: HTMLImageElement | null = null;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      // Subtle garage floor glow
      const isWater = vehicle.modalityId === 'jetski';
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, isWater ? '#0C4A6E' : '#0F172A');
      grad.addColorStop(1, isWater ? '#0369A1' : '#1E293B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Floor ellipse shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(width / 2, height * 0.82, width * 0.32, height * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEnduranceVehicle(ctx, {
        x: width / 2,
        y: height * 0.82,
        scale: Math.min(width / 150, height / 90) * 0.96,
        vehicle,
        colorHex,
        leanAngle: 0,
        isBraking: false,
        isSkidding: false,
        timeSec: 0.5,
        customImage: customImg,
        isRival: false,
      });
    };

    if (vehicle.customSpriteDataUrl) {
      const img = new Image();
      img.onload = () => {
        customImg = img;
        render();
      };
      img.onerror = () => render();
      img.src = vehicle.customSpriteDataUrl;
    } else {
      render();
    }
  }, [vehicle, colorHex, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className="rounded-xl block shrink-0 border border-slate-700/60"
      aria-label={`Prévia do veículo ${vehicle.name}`}
    />
  );
}

import { EnduranceVehicleSpec } from '../types/enduranceTypes';

export interface DrawVehicleParams {
  x: number;
  y: number; // bottom-center contact point on road/water
  scale: number; // 1.0 ~= player vehicle size
  vehicle: EnduranceVehicleSpec;
  colorHex: string;
  leanAngle: number; // radians
  isBraking: boolean;
  isSkidding: boolean;
  timeSec: number;
  customImage?: HTMLImageElement | null;
  isRival?: boolean;
}

function shadeColor(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + Math.round(2.55 * percent)));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + Math.round(2.55 * percent)));
  const b = Math.max(0, Math.min(255, (num & 255) + Math.round(2.55 * percent)));
  return `rgb(${r}, ${g}, ${b})`;
}

// Small offscreen canvas cache for recoloring custom uploaded rival sprites cleanly
let tintCanvas: HTMLCanvasElement | null = null;

function drawCustomSpriteVehicle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  colorHex: string,
  isRival: boolean,
  w: number,
  h: number
): void {
  if (!isRival) {
    ctx.drawImage(img, -w / 2, -h, w, h);
    return;
  }

  // Tint custom uploaded sprite for rivals so they mirror the exact model in a distinct rival color!
  if (typeof document !== 'undefined') {
    if (!tintCanvas) {
      tintCanvas = document.createElement('canvas');
    }
    const cw = Math.max(32, Math.round(w));
    const ch = Math.max(32, Math.round(h));
    if (tintCanvas.width !== cw || tintCanvas.height !== ch) {
      tintCanvas.width = cw;
      tintCanvas.height = ch;
    }
    const tctx = tintCanvas.getContext('2d');
    if (tctx) {
      tctx.clearRect(0, 0, cw, ch);
      tctx.globalCompositeOperation = 'source-over';
      tctx.drawImage(img, 0, 0, cw, ch);
      tctx.globalCompositeOperation = 'source-atop';
      tctx.fillStyle = colorHex;
      tctx.globalAlpha = 0.48;
      tctx.fillRect(0, 0, cw, ch);
      tctx.globalAlpha = 1;
      tctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(tintCanvas, -w / 2, -h, w, h);
      return;
    }
  }
  ctx.drawImage(img, -w / 2, -h, w, h);
}

/**
 * Draws the player or rival vehicle in crisp rear-perspective view.
 * Rivals automatically reuse the exact same visualKind / customImage as the player,
 * painted in a distinct rival color.
 */
export function drawEnduranceVehicle(
  ctx: CanvasRenderingContext2D,
  p: DrawVehicleParams
): void {
  const s = p.scale;
  if (s < 0.04) return;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.leanAngle);

  const dark = shadeColor(p.colorHex, -26);
  const light = shadeColor(p.colorHex, 24);
  const bounce = Math.sin(p.timeSec * 22) * 1.1 * s;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, -2 * s, 54 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Custom uploaded vehicle sprite
  if (p.customImage && p.customImage.complete && p.customImage.naturalWidth > 0) {
    const aspect = p.customImage.naturalWidth / Math.max(1, p.customImage.naturalHeight);
    const h = 76 * s;
    const w = Math.min(138 * s, Math.max(66 * s, h * aspect));
    drawCustomSpriteVehicle(ctx, p.customImage, p.colorHex, Boolean(p.isRival), w, h);
    if (p.isBraking) {
      ctx.fillStyle = 'rgba(255, 45, 45, 0.82)';
      ctx.beginPath();
      ctx.arc(-w * 0.28, -h * 0.36, 5.5 * s, 0, Math.PI * 2);
      ctx.arc(w * 0.28, -h * 0.36, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const kind = p.vehicle.visualKind;
  const mod = p.vehicle.modalityId;

  if (mod === 'motocicleta' || kind === 'superbike' || kind === 'cafe_racer') {
    // --- MOTORCYCLE REAR PERSPECTIVE ---
    ctx.translate(0, bounce * 0.6);

    // Wide rear tire
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-12 * s, -34 * s, 24 * s, 32 * s, 7 * s);
    ctx.fill();
    // Tire tread highlight
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3 * s, -31 * s, 6 * s, 26 * s);

    // Dual chrome exhaust pipes
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(-17 * s, -22 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.arc(17 * s, -22 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-17 * s, -22 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.arc(17 * s, -22 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted rear tail fairing
    ctx.fillStyle = p.colorHex;
    ctx.beginPath();
    ctx.moveTo(-21 * s, -28 * s);
    ctx.lineTo(-14 * s, -48 * s);
    ctx.lineTo(14 * s, -48 * s);
    ctx.lineTo(21 * s, -28 * s);
    ctx.closePath();
    ctx.fill();

    // Tail highlight stripe
    ctx.fillStyle = light;
    ctx.fillRect(-5 * s, -47 * s, 10 * s, 14 * s);

    // LED taillight
    ctx.fillStyle = p.isBraking ? '#FF2A2A' : '#B91C1C';
    ctx.beginPath();
    ctx.roundRect(-10 * s, -37 * s, 20 * s, 5 * s, 2 * s);
    ctx.fill();

    // Rider back & tucked shoulders
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-17 * s, -68 * s, 34 * s, 26 * s, 10 * s);
    ctx.fill();
    // Racing suit accent stripe matching bike
    ctx.fillStyle = p.colorHex;
    ctx.fillRect(-6 * s, -66 * s, 12 * s, 20 * s);

    // Rider helmet
    ctx.fillStyle = p.colorHex;
    ctx.beginPath();
    ctx.arc(0, -76 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, -78 * s, 8 * s, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (mod === 'kart' || kind === 'kart_pro' || kind === 'kart_shifter') {
    // --- KART REAR PERSPECTIVE ---
    ctx.translate(0, bounce * 0.5);

    // Wide slick rear tires
    ctx.fillStyle = '#0B1120';
    ctx.beginPath();
    ctx.roundRect(-52 * s, -26 * s, 22 * s, 25 * s, 5 * s);
    ctx.roundRect(30 * s, -26 * s, 22 * s, 25 * s, 5 * s);
    ctx.fill();

    // Rear chrome axle & bumper
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-34 * s, -15 * s, 68 * s, 5 * s);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-42 * s, -18 * s, 84 * s, 9 * s, 4 * s);
    ctx.fill();

    // Side pods in player/rival color
    ctx.fillStyle = p.colorHex;
    ctx.beginPath();
    ctx.roundRect(-38 * s, -32 * s, 76 * s, 16 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(-30 * s, -21 * s, 60 * s, 5 * s);

    // Exposed engine block (right rear)
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(14 * s, -39 * s, 14 * s, 14 * s);
    ctx.fillStyle = '#475569';
    ctx.fillRect(16 * s, -37 * s, 10 * s, 3 * s);
    ctx.fillRect(16 * s, -32 * s, 10 * s, 3 * s);

    // Bucket seat & driver torso
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-16 * s, -52 * s, 32 * s, 24 * s, 8 * s);
    ctx.fill();
    ctx.fillStyle = p.colorHex;
    ctx.fillRect(-11 * s, -48 * s, 22 * s, 14 * s);

    // Helmet
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, -61 * s, 12.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.colorHex;
    ctx.fillRect(-10 * s, -64 * s, 20 * s, 5 * s);

    // Brake light
    if (p.isBraking) {
      ctx.fillStyle = '#FF2A2A';
      ctx.fillRect(-8 * s, -16 * s, 16 * s, 4 * s);
    }
  } else if (mod === 'jetski' || kind === 'jetski_turbo' || kind === 'jetski_gp') {
    // --- JETSKI AQUATIC REAR PERSPECTIVE ---
    const waveBob = Math.sin(p.timeSec * 8) * 3 * s;
    ctx.translate(0, waveBob);

    // White foam wake under hull
    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-28 * s, -2 * s, 18 * s, 6 * s, -0.2, 0, Math.PI * 2);
    ctx.ellipse(28 * s, -2 * s, 18 * s, 6 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Rooster tail jet spray
    ctx.fillStyle = 'rgba(240, 249, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-6 * s, -6 * s);
    ctx.lineTo(0, -28 * s - Math.sin(p.timeSec * 30) * 5 * s);
    ctx.lineTo(6 * s, -6 * s);
    ctx.closePath();
    ctx.fill();

    // Lower dark V-hull
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-40 * s, -18 * s);
    ctx.lineTo(-28 * s, -4 * s);
    ctx.lineTo(28 * s, -4 * s);
    ctx.lineTo(40 * s, -18 * s);
    ctx.closePath();
    ctx.fill();

    // Upper sculpted deck in player/rival color
    ctx.fillStyle = p.colorHex;
    ctx.beginPath();
    ctx.moveTo(-42 * s, -18 * s);
    ctx.lineTo(-32 * s, -36 * s);
    ctx.lineTo(32 * s, -36 * s);
    ctx.lineTo(42 * s, -18 * s);
    ctx.closePath();
    ctx.fill();

    // White sport trim
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-26 * s, -25 * s, 52 * s, 4 * s);

    // Jet nozzle
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, -11 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();

    // Rider with life vest
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-16 * s, -62 * s, 32 * s, 28 * s, 9 * s);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.roundRect(-12 * s, -58 * s, 24 * s, 18 * s, 5 * s);
    ctx.fill();

    // Rider helmet / goggles
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, -70 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // --- AUTOMÓVEL (GT COUPE / ENDURO RETRO) REAR PERSPECTIVE ---
    const isRetro = kind === 'enduro_retro';
    ctx.translate(0, bounce);

    // Wide rear tires
    ctx.fillStyle = '#0B1120';
    ctx.beginPath();
    ctx.roundRect(-52 * s, -25 * s, 18 * s, 24 * s, 4 * s);
    ctx.roundRect(34 * s, -25 * s, 18 * s, 24 * s, 4 * s);
    ctx.fill();

    // Lower chassis & diffuser
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(-48 * s, -22 * s, 96 * s, 14 * s, 4 * s);
    ctx.fill();

    // Quad/Dual exhaust tips
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(-22 * s, -14 * s, 3.3 * s, 0, Math.PI * 2);
    ctx.arc(-13 * s, -14 * s, 3.3 * s, 0, Math.PI * 2);
    ctx.arc(13 * s, -14 * s, 3.3 * s, 0, Math.PI * 2);
    ctx.arc(22 * s, -14 * s, 3.3 * s, 0, Math.PI * 2);
    ctx.fill();

    // Main sculpted lower body
    ctx.fillStyle = p.colorHex;
    ctx.beginPath();
    ctx.moveTo(-53 * s, -21 * s);
    ctx.lineTo(-47 * s, -44 * s);
    ctx.lineTo(47 * s, -44 * s);
    ctx.lineTo(53 * s, -21 * s);
    ctx.closePath();
    ctx.fill();

    // Center metallic reflection
    ctx.fillStyle = light;
    ctx.fillRect(-16 * s, -43 * s, 32 * s, 5 * s);

    // Cabin / greenhouse
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-36 * s, -43 * s);
    ctx.lineTo(-26 * s, -63 * s);
    ctx.lineTo(26 * s, -63 * s);
    ctx.lineTo(36 * s, -43 * s);
    ctx.closePath();
    ctx.fill();

    // Rear windshield glass
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-28 * s, -45 * s);
    ctx.lineTo(-21 * s, -59 * s);
    ctx.lineTo(21 * s, -59 * s);
    ctx.lineTo(28 * s, -45 * s);
    ctx.closePath();
    ctx.fill();

    // Windshield specular glint
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(-16 * s, -56 * s);
    ctx.lineTo(8 * s, -56 * s);
    ctx.stroke();

    // Rear wing spoiler (GT Coupe) or classic louver stripe (Enduro Retro)
    if (!isRetro) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-46 * s, -49 * s, 92 * s, 4.5 * s);
      ctx.fillRect(-34 * s, -46 * s, 4 * s, 5 * s);
      ctx.fillRect(30 * s, -46 * s, 4 * s, 5 * s);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-48 * s, -36 * s, 96 * s, 8 * s);
    }

    // Taillights (glow intensely when braking)
    const lampColor = p.isBraking ? '#FF2E2E' : '#991B1B';
    ctx.fillStyle = lampColor;
    if (p.isBraking) {
      ctx.shadowColor = '#FF2E2E';
      ctx.shadowBlur = 14 * s;
    }
    ctx.beginPath();
    ctx.roundRect(-45 * s, -35 * s, 18 * s, 7 * s, 3 * s);
    ctx.roundRect(27 * s, -35 * s, 18 * s, 7 * s, 3 * s);
    ctx.fill();
    ctx.shadowBlur = 0;

    // License plate
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-10 * s, -28 * s, 20 * s, 7 * s);
  }

  // Skid tire smoke puffs on heavy drift
  if (p.isSkidding && mod !== 'jetski') {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.52)';
    const driftShift = Math.sin(p.timeSec * 36) * 4 * s;
    ctx.beginPath();
    ctx.arc(-42 * s + driftShift, -4 * s, 10 * s, 0, Math.PI * 2);
    ctx.arc(42 * s - driftShift, -4 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

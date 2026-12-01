import {
  EnduranceElementSpec,
  EnduranceModalitySpec,
  EnduranceQuality,
  EnduranceScenarioSpec,
  EnduranceVehicleSpec,
  EnduranceWeatherId,
} from '../types/enduranceTypes';
import { drawEnduranceVehicle } from './enduranceVehicleArt';

export interface RivalCar {
  id: number;
  z: number; // world Z distance (meters)
  laneX: number; // -0.78 .. +0.78 road space
  targetLaneX: number;
  speedKmh: number;
  colorHex: string;
  overtaken: boolean;
  laneChangeTimer: number;
}

export interface RoadsideProp {
  z: number; // world Z meters
  side: -1 | 1 | 0; // -1 left, 1 right, 0 road/puddle
  offsetFactor: number; // distance outside road edge (1.15..2.5)
  element: EnduranceElementSpec;
  scale: number;
  seed: number;
}

export interface SkyProp {
  x: number; // 0..1 normalized screen width
  y: number; // 0.05..0.38 normalized screen height
  speed: number;
  scale: number;
  element: EnduranceElementSpec;
  seed: number;
}

export interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'spark' | 'smoke' | 'spray' | 'rain' | 'snow' | 'leaf';
}

export interface RenderFrameState {
  width: number;
  height: number;
  timeSec: number;
  distanceM: number;
  playerX: number; // -1.5..+1.5 (-1..+1 is road)
  speedKmh: number;
  maxSpeedKmh: number;
  steerInput: number;
  isBraking: boolean;
  isSkidding: boolean;
  skidIntensity: number;
  currentCurve: number;
  currentHill: number;
  weather: EnduranceWeatherId;
  weatherEnabled: boolean;
  quality: EnduranceQuality;
  shakeX: number;
  shakeY: number;
  collisionFlash: number;
  checkpointDistRemainingM: number;
  scenario: EnduranceScenarioSpec;
  modality: EnduranceModalitySpec;
  vehicle: EnduranceVehicleSpec;
  playerColor: string;
  rivals: RivalCar[];
  roadsideProps: RoadsideProp[];
  skyProps: SkyProp[];
  particles: PooledParticle[];
  imageCache: Map<string, HTMLImageElement>;
}

/**
 * Computes road curvature at a given world Z (meters) using smooth multi-harmonic waves
 * scaled by scenario curve intensity and modality curve sharpness.
 */
export function sampleRoadCurve(
  zMeters: number,
  scenario: EnduranceScenarioSpec,
  modality: EnduranceModalitySpec,
  stage: number
): number {
  const stageRamp = 1 + Math.min(0.65, (stage - 1) * 0.09);
  const amp =
    scenario.curveIntensity * modality.curveSharpnessMultiplier * stageRamp;
  const w1 = Math.sin(zMeters * 0.0029);
  const w2 = Math.sin(zMeters * 0.0067 + 1.4) * 0.55;
  const w3 = Math.cos(zMeters * 0.0014 + 0.6) * 0.35;
  return (w1 + w2 + w3) * 0.72 * amp;
}

export function sampleRoadHill(
  zMeters: number,
  scenario: EnduranceScenarioSpec
): number {
  if (scenario.hillIntensity <= 0.05) return 0;
  return (
    (Math.sin(zMeters * 0.0036) * 0.65 + Math.cos(zMeters * 0.0079) * 0.35) *
    scenario.hillIntensity
  );
}

function getCachedImage(
  cache: Map<string, HTMLImageElement>,
  dataUrl?: string
): HTMLImageElement | null {
  if (!dataUrl) return null;
  const existing = cache.get(dataUrl);
  if (existing) return existing;
  if (typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = dataUrl;
  cache.set(dataUrl, img);
  return img;
}

function drawRoadsideElement(
  ctx: CanvasRenderingContext2D,
  prop: RoadsideProp,
  sx: number,
  sy: number,
  scale: number,
  timeSec: number,
  weather: EnduranceWeatherId,
  imageCache: Map<string, HTMLImageElement>
): void {
  const el = prop.element;
  // Weather visibility filter
  if (el.weatherBehavior === 'apenas_chuva' && weather !== 'chuva') return;
  if (el.weatherBehavior === 'apenas_neve' && weather !== 'neve') return;
  if (el.weatherBehavior === 'calmo_sol' && weather !== 'sol') return;

  const finalScale = scale * prop.scale * el.scale;
  if (finalScale < 0.04) return;

  const windBoost =
    weather === 'chuva' || weather === 'neve'
      ? el.weatherBehavior === 'vento_forte_chuva'
        ? 2.2
        : 1.4
      : 1.0;

  ctx.save();
  ctx.translate(sx, sy);

  // Custom uploaded image / spritesheet element
  if (el.customImageDataUrl) {
    const img = getCachedImage(imageCache, el.customImageDataUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      const sway =
        el.animationType === 'sway' || el.animationType === 'wave_flag'
          ? Math.sin(timeSec * 3.2 * el.animationSpeed * windBoost + prop.seed) * 0.14
          : 0;
      const hop =
        el.animationType === 'hop'
          ? -Math.abs(Math.sin(timeSec * 4 * el.animationSpeed + prop.seed)) * 18 * finalScale
          : 0;
      ctx.translate(0, hop);
      ctx.rotate(sway);

      const h = 110 * finalScale;
      if (el.isSpritesheet && el.spriteFrames && el.spriteFrames > 1) {
        const frames = Math.max(2, Math.round(el.spriteFrames));
        const frameIdx =
          Math.floor(timeSec * 6 * el.animationSpeed + prop.seed) % frames;
        const fw = img.naturalWidth / frames;
        const aspect = fw / Math.max(1, img.naturalHeight);
        const w = h * aspect;
        ctx.drawImage(
          img,
          frameIdx * fw,
          0,
          fw,
          img.naturalHeight,
          -w / 2,
          -h,
          w,
          h
        );
      } else {
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const w = h * aspect;
        ctx.drawImage(img, -w / 2, -h, w, h);
      }
      ctx.restore();
      return;
    }
  }

  const s = finalScale;
  const t = timeSec * el.animationSpeed;

  switch (el.builtInKind) {
    case 'tree': {
      const sway = Math.sin(t * 2.4 * windBoost + prop.seed) * 7 * s * windBoost;
      // Trunk
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-7 * s, -48 * s, 14 * s, 48 * s);
      // Foliage layers swaying
      ctx.fillStyle = weather === 'neve' ? '#0F766E' : el.accentColor;
      ctx.beginPath();
      ctx.arc(sway * 0.6, -64 * s, 32 * s, 0, Math.PI * 2);
      ctx.arc(-18 * s + sway * 0.4, -52 * s, 22 * s, 0, Math.PI * 2);
      ctx.arc(18 * s + sway * 0.8, -52 * s, 22 * s, 0, Math.PI * 2);
      ctx.fill();
      if (weather === 'neve') {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(sway * 0.6, -72 * s, 20 * s, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'palm': {
      const sway = Math.sin(t * 2.8 * windBoost + prop.seed) * 11 * s * windBoost;
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 10 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway * 0.5, -52 * s, sway, -96 * s);
      ctx.stroke();

      // Swaying palm fronds
      ctx.strokeStyle = el.accentColor;
      ctx.lineWidth = 6 * s;
      const frondAngles = [-2.5, -1.9, -1.2, -0.5, 0.3];
      for (const ang of frondAngles) {
        ctx.beginPath();
        ctx.moveTo(sway, -94 * s);
        const fx = sway + Math.cos(ang + sway * 0.008) * 38 * s;
        const fy = -94 * s + Math.sin(ang) * 26 * s + 14 * s;
        ctx.quadraticCurveTo(sway + (fx - sway) * 0.6, -110 * s, fx, fy);
        ctx.stroke();
      }
      break;
    }

    case 'sign': {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-3 * s, -54 * s, 6 * s, 54 * s);
      ctx.fillStyle = el.accentColor;
      ctx.beginPath();
      ctx.moveTo(0, -82 * s);
      ctx.lineTo(18 * s, -64 * s);
      ctx.lineTo(0, -46 * s);
      ctx.lineTo(-18 * s, -64 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5 * s;
      ctx.stroke();
      break;
    }

    case 'traffic_light': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(-4 * s, -78 * s, 8 * s, 78 * s);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-13 * s, -104 * s, 26 * s, 54 * s, 5 * s);
      ctx.fill();
      // Cycle Green -> Yellow -> Red
      const phase = Math.floor((timeSec * 0.75 * el.animationSpeed + prop.seed) % 3);
      const colors = [
        phase === 2 ? '#EF4444' : '#450A0A',
        phase === 1 ? '#FACC15' : '#422006',
        phase === 0 ? '#22C55E' : '#052E16',
      ];
      colors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, (-94 + i * 16) * s, 5.5 * s, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'animal': {
      const hop = Math.abs(Math.sin(t * 3.8 + prop.seed)) * 12 * s;
      const walkX = Math.sin(t * 1.4 + prop.seed) * 14 * s * (el.movementSpeed || 0.5);
      ctx.translate(walkX, -hop);
      ctx.fillStyle = el.accentColor;
      // Body
      ctx.beginPath();
      ctx.roundRect(-18 * s, -28 * s, 36 * s, 16 * s, 7 * s);
      ctx.fill();
      // Legs
      ctx.fillRect(-14 * s, -14 * s, 4 * s, 14 * s);
      ctx.fillRect(10 * s, -14 * s, 4 * s, 14 * s);
      // Neck & head
      ctx.fillRect(10 * s, -42 * s, 7 * s, 16 * s);
      ctx.beginPath();
      ctx.arc(15 * s, -44 * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      // Antlers
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(14 * s, -50 * s);
      ctx.lineTo(10 * s, -60 * s);
      ctx.moveTo(17 * s, -50 * s);
      ctx.lineTo(22 * s, -60 * s);
      ctx.stroke();
      break;
    }

    case 'building': {
      const h = (85 + (prop.seed % 45)) * s;
      const w = 64 * s;
      ctx.fillStyle = el.accentColor;
      ctx.fillRect(-w / 2, -h, w, h);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-w / 2, -h, w, 7 * s);
      // Lit windows
      ctx.fillStyle = '#FEF08A';
      for (let wy = -h + 15 * s; wy < -16 * s; wy += 16 * s) {
        for (let wx = -w / 2 + 9 * s; wx < w / 2 - 12 * s; wx += 15 * s) {
          ctx.fillRect(wx, wy, 8 * s, 9 * s);
        }
      }
      break;
    }

    case 'spectators': {
      // Bleacher barrier
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-38 * s, -18 * s, 76 * s, 18 * s);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-38 * s, -18 * s, 76 * s, 5 * s);
      // Cheering crowd silhouettes jumping
      const shirtColors = ['#2563EB', '#F59E0B', '#16A34A', '#DC2626', '#A855F7'];
      for (let i = -2; i <= 2; i++) {
        const cheer = Math.abs(Math.sin(t * 5 + prop.seed + i * 1.1)) * 7 * s;
        ctx.fillStyle = shirtColors[(i + 5) % shirtColors.length];
        ctx.fillRect((i * 14 - 5) * s, -34 * s - cheer, 10 * s, 16 * s);
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.arc(i * 14 * s, -39 * s - cheer, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'gas_station': {
      // Canopy & pillars
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-38 * s, -54 * s, 8 * s, 54 * s);
      ctx.fillRect(30 * s, -54 * s, 8 * s, 54 * s);
      ctx.fillStyle = el.accentColor;
      ctx.fillRect(-48 * s, -72 * s, 96 * s, 20 * s);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-44 * s, -56 * s, 88 * s, 4 * s);
      // Fuel pump
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-10 * s, -30 * s, 20 * s, 30 * s);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-6 * s, -24 * s, 12 * s, 8 * s);
      break;
    }

    case 'billboard': {
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-28 * s, -36 * s, 6 * s, 36 * s);
      ctx.fillRect(22 * s, -36 * s, 6 * s, 36 * s);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-44 * s, -84 * s, 88 * s, 50 * s);
      ctx.fillStyle = el.accentColor;
      ctx.fillRect(-40 * s, -80 * s, 80 * s, 42 * s);
      // Shimmer stripe
      const shimmer = ((timeSec * 35 + prop.seed * 10) % 80) - 40;
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(shimmer * s, -80 * s, 12 * s, 42 * s);
      break;
    }

    case 'flag': {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-2.5 * s, -76 * s, 5 * s, 76 * s);
      const wave = Math.sin(t * 5.2 * windBoost + prop.seed) * 7 * s;
      ctx.fillStyle = el.accentColor;
      ctx.beginPath();
      ctx.moveTo(2 * s, -74 * s);
      ctx.quadraticCurveTo(20 * s, -74 * s + wave, 36 * s, -68 * s - wave * 0.6);
      ctx.lineTo(36 * s, -50 * s - wave * 0.6);
      ctx.quadraticCurveTo(20 * s, -56 * s + wave, 2 * s, -54 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'puddle': {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 52 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 1.5 * s;
      const ripple = 0.5 + ((timeSec * 1.4 + prop.seed) % 0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, 42 * s * ripple, 8 * s * ripple, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    default: {
      ctx.fillStyle = el.accentColor;
      ctx.beginPath();
      ctx.arc(0, -28 * s, 20 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawSkyElements(
  ctx: CanvasRenderingContext2D,
  frame: RenderFrameState,
  horizonY: number
): void {
  for (const sp of frame.skyProps) {
    const el = sp.element;
    if (el.weatherBehavior === 'apenas_chuva' && frame.weather !== 'chuva') continue;
    if (el.weatherBehavior === 'apenas_neve' && frame.weather !== 'neve') continue;
    if (el.weatherBehavior === 'calmo_sol' && frame.weather !== 'sol') continue;

    const x = sp.x * frame.width;
    const y = sp.y * horizonY;
    const s = sp.scale * el.scale;

    ctx.save();
    ctx.translate(x, y);

    if (el.customImageDataUrl) {
      const img = getCachedImage(frame.imageCache, el.customImageDataUrl);
      if (img && img.complete && img.naturalWidth > 0) {
        const h = 44 * s;
        const w = h * (img.naturalWidth / Math.max(1, img.naturalHeight));
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
        continue;
      }
    }

    if (el.builtInKind === 'cloud') {
      ctx.fillStyle =
        frame.weather === 'chuva'
          ? 'rgba(100, 116, 139, 0.72)'
          : frame.weather === 'neve'
            ? 'rgba(226, 232, 240, 0.85)'
            : 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, 22 * s, 0, Math.PI * 2);
      ctx.arc(-20 * s, 5 * s, 16 * s, 0, Math.PI * 2);
      ctx.arc(22 * s, 4 * s, 17 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (el.builtInKind === 'bird') {
      const flap = Math.sin(frame.timeSec * 9 * el.animationSpeed + sp.seed) * 6 * s;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-11 * s, flap);
      ctx.quadraticCurveTo(-5 * s, -6 * s, 0, 0);
      ctx.quadraticCurveTo(5 * s, -6 * s, 11 * s, flap);
      ctx.stroke();
    } else if (el.builtInKind === 'helicopter') {
      const rotorW = (18 + Math.sin(frame.timeSec * 45) * 14) * s;
      ctx.fillStyle = el.accentColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-30 * s, -2 * s, 16 * s, 3.5 * s);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(8 * s, -1 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-rotorW, -11 * s);
      ctx.lineTo(rotorW, -11 * s);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawBackdropSilhouette(
  ctx: CanvasRenderingContext2D,
  frame: RenderFrameState,
  horizonY: number
): void {
  const { width, scenario } = frame;
  const customBg = getCachedImage(frame.imageCache, scenario.customBgDataUrl);
  if (customBg && customBg.complete && customBg.naturalWidth > 0) {
    ctx.drawImage(customBg, 0, 0, width, horizonY + 8);
    return;
  }

  const parallax = (frame.currentCurve * -90 + frame.playerX * -35) % width;
  ctx.save();

  if (scenario.backdropStyle === 'cidade') {
    ctx.fillStyle = scenario.lighting === 'noite' ? '#0F172A' : '#334155';
    const step = 62;
    for (let i = -2; i < Math.ceil(width / step) + 3; i++) {
      const bx = i * step + (parallax % step);
      const bh = 38 + ((Math.abs(i * 37) % 5) * 20);
      ctx.fillRect(bx, horizonY - bh, step - 8, bh + 4);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
      for (let wy = horizonY - bh + 8; wy < horizonY - 8; wy += 12) {
        ctx.fillRect(bx + 8, wy, 7, 5);
        ctx.fillRect(bx + 24, wy, 7, 5);
      }
      ctx.fillStyle = scenario.lighting === 'noite' ? '#0F172A' : '#334155';
    }
  } else if (scenario.backdropStyle === 'praia') {
    // Distant ocean band & tropical islands
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(0, horizonY - 22, width, 24);
    ctx.fillStyle = '#0F766E';
    for (let i = -1; i < 4; i++) {
      const ix = i * 420 + (parallax % 420);
      ctx.beginPath();
      ctx.ellipse(ix + 160, horizonY - 18, 95, 22, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  } else if (scenario.backdropStyle === 'deserto') {
    // Stepped red-rock mesas
    ctx.fillStyle = '#9A3412';
    for (let i = -1; i < 6; i++) {
      const mx = i * 310 + (parallax % 310);
      ctx.beginPath();
      ctx.moveTo(mx, horizonY + 4);
      ctx.lineTo(mx + 35, horizonY - 58);
      ctx.lineTo(mx + 145, horizonY - 58);
      ctx.lineTo(mx + 185, horizonY + 4);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Layered mountain / forest / alpine peaks
    const peakColorBack =
      scenario.backdropStyle === 'neve'
        ? '#64748B'
        : scenario.backdropStyle === 'floresta'
          ? '#064E3B'
          : '#312E81';
    const peakColorFront =
      scenario.backdropStyle === 'neve'
        ? '#94A3B8'
        : scenario.backdropStyle === 'floresta'
          ? '#065F46'
          : '#1E293B';

    ctx.fillStyle = peakColorBack;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 4);
    for (let i = -1; i <= 8; i++) {
      const px = i * 240 + (parallax * 0.45 % 240);
      const py = horizonY - (65 + ((Math.abs(i * 29) % 3) * 28));
      ctx.lineTo(px, py);
      ctx.lineTo(px + 120, horizonY + 4);
    }
    ctx.lineTo(width, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = peakColorFront;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 4);
    for (let i = -1; i <= 9; i++) {
      const px = i * 190 + (parallax * 0.85 % 190);
      const py = horizonY - (42 + ((Math.abs(i * 19) % 4) * 16));
      ctx.lineTo(px, py);
      ctx.lineTo(px + 95, horizonY + 4);
    }
    ctx.lineTo(width, horizonY + 4);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Renders one full pseudo-3D frame inspired by Atari Enduro with modern visuals,
 * dynamic weather, perspective roadside elements, mirror-model rivals, and pooled particles.
 */
export function renderEnduranceFrame(
  ctx: CanvasRenderingContext2D,
  frame: RenderFrameState
): void {
  const { width, height, scenario, weather } = frame;
  const isWater = Boolean(scenario.isWaterTrack || frame.modality.isAquatic);

  ctx.save();
  ctx.translate(frame.shakeX, frame.shakeY);

  // Dynamic horizon height responds gently to hills
  const horizonY = Math.round(height * (0.42 + frame.currentHill * 0.045));

  // 1. SKY (Custom uploaded sky image or rich weather-tinted gradient)
  const customSky = getCachedImage(frame.imageCache, scenario.customSkyDataUrl);
  if (customSky && customSky.complete && customSky.naturalWidth > 0) {
    ctx.drawImage(customSky, 0, 0, width, horizonY + 6);
  } else {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    if (weather === 'chuva' && frame.weatherEnabled) {
      skyGrad.addColorStop(0, '#0F172A');
      skyGrad.addColorStop(0.7, '#334155');
      skyGrad.addColorStop(1, '#64748B');
    } else if (weather === 'neve' && frame.weatherEnabled) {
      skyGrad.addColorStop(0, '#475569');
      skyGrad.addColorStop(0.7, '#94A3B8');
      skyGrad.addColorStop(1, '#E2E8F0');
    } else {
      skyGrad.addColorStop(0, scenario.skyTopColor);
      skyGrad.addColorStop(0.78, scenario.skyBottomColor);
      skyGrad.addColorStop(1, scenario.horizonColor);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonY + 6);
  }

  // Sun / Sunset disc when sunny
  if (weather === 'sol' || !frame.weatherEnabled) {
    const sunX = width * 0.5 - frame.currentCurve * 65;
    const sunY = horizonY - height * 0.14;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 72);
    sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
    sunGrad.addColorStop(0.45, 'rgba(251, 146, 60, 0.45)');
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. SKY ANIMATED ELEMENTS & HORIZON SILHOUETTE
  drawSkyElements(ctx, frame, horizonY);
  drawBackdropSilhouette(ctx, frame, horizonY);

  // 3. PSEUDO-3D PERSPECTIVE ROAD / AQUATIC CHANNEL STRIPS
  const roadRows = frame.quality === 'baixa' ? 42 : frame.quality === 'media' ? 68 : 96;
  const roadScreenH = height - horizonY;
  const maxVisibleDist = 260; // meters to horizon

  // Helper that projects world distance ahead (dz in 0..maxVisibleDist) into screen coordinates
  const projectDz = (dz: number) => {
    const clamped = Math.max(0.5, Math.min(maxVisibleDist, dz));
    const depth = 1 - clamped / maxVisibleDist; // 0 at horizon -> 1 at bottom
    const perspective = Math.pow(depth, 2.15); // non-linear Enduro perspective compression
    const sy = horizonY + perspective * roadScreenH;
    const roadHalfW = (0.045 + perspective * 0.43) * width;
    const curveOffset =
      frame.currentCurve * Math.pow(1 - perspective, 2.0) * width * 0.42;
    const playerShift = -frame.playerX * roadHalfW * 0.85;
    const centerX = width * 0.5 + curveOffset + playerShift;
    return { sy, roadHalfW, centerX, perspective };
  };

  // Draw road strips top-to-bottom (horizon -> foreground)
  for (let i = 0; i < roadRows; i++) {
    const t0 = i / roadRows;
    const t1 = (i + 1) / roadRows;
    const p0 = Math.pow(t0, 2.15);
    const p1 = Math.pow(t1, 2.15);
    const y0 = Math.floor(horizonY + p0 * roadScreenH);
    const y1 = Math.ceil(horizonY + p1 * roadScreenH) + 1;

    const dz0 = (1 - t0) * maxVisibleDist;
    const worldZ = frame.distanceM + dz0;
    const band = Math.floor(worldZ / 16) % 2 === 0;

    const roadHalfW0 = (0.045 + p0 * 0.43) * width;
    const roadHalfW1 = (0.045 + p1 * 0.43) * width;

    const curve0 = frame.currentCurve * Math.pow(1 - p0, 2.0) * width * 0.42;
    const curve1 = frame.currentCurve * Math.pow(1 - p1, 2.0) * width * 0.42;

    const cx0 = width * 0.5 + curve0 - frame.playerX * roadHalfW0 * 0.85;
    const cx1 = width * 0.5 + curve1 - frame.playerX * roadHalfW1 * 0.85;

    // Ground / grass / sand / water outside road
    let groundCol = band ? scenario.groundColor : scenario.groundAltColor;
    if (weather === 'neve' && frame.weatherEnabled && !isWater) {
      groundCol = band ? '#E2E8F0' : '#CBD5E1';
    } else if (isWater) {
      groundCol = band ? '#0369A1' : '#075985';
    }
    ctx.fillStyle = groundCol;
    ctx.fillRect(0, y0, width, y1 - y0);

    // Shoulder / rumble curb / aquatic buoy strips (left & right only, zero bleed across asphalt)
    const curbW0 = roadHalfW0 * 0.12;
    const curbW1 = roadHalfW1 * 0.12;
    ctx.fillStyle = band ? scenario.shoulderColor : scenario.shoulderAltColor;
    // Left curb
    ctx.beginPath();
    ctx.moveTo(cx0 - roadHalfW0 - curbW0, y0);
    ctx.lineTo(cx0 - roadHalfW0 + 1, y0);
    ctx.lineTo(cx1 - roadHalfW1 + 1, y1);
    ctx.lineTo(cx1 - roadHalfW1 - curbW1, y1);
    ctx.closePath();
    ctx.fill();
    // Right curb
    ctx.beginPath();
    ctx.moveTo(cx0 + roadHalfW0 - 1, y0);
    ctx.lineTo(cx0 + roadHalfW0 + curbW0, y0);
    ctx.lineTo(cx1 + roadHalfW1 + curbW1, y1);
    ctx.lineTo(cx1 + roadHalfW1 - 1, y1);
    ctx.closePath();
    ctx.fill();

    // Main asphalt or aquatic course surface
    let surfaceCol = band ? scenario.roadColor : scenario.roadAltColor;
    if (isWater) {
      const waveShimmer = Math.sin(worldZ * 0.18 + frame.timeSec * 4) > 0;
      surfaceCol = waveShimmer ? '#0284C7' : '#0EA5E9';
    } else if (weather === 'neve' && frame.weatherEnabled) {
      surfaceCol = band ? '#94A3B8' : '#A8B7C9';
    } else if (weather === 'chuva' && frame.weatherEnabled) {
      surfaceCol = band ? '#1E293B' : '#263449';
    }

    ctx.fillStyle = surfaceCol;
    ctx.beginPath();
    ctx.moveTo(cx0 - roadHalfW0, y0);
    ctx.lineTo(cx0 + roadHalfW0, y0);
    ctx.lineTo(cx1 + roadHalfW1, y1);
    ctx.lineTo(cx1 - roadHalfW1, y1);
    ctx.closePath();
    ctx.fill();

    // Wet rain asphalt reflections or ice sheen
    if (!isWater && frame.weatherEnabled && (weather === 'chuva' || weather === 'neve') && band) {
      ctx.fillStyle =
        weather === 'chuva'
          ? 'rgba(148, 163, 184, 0.14)'
          : 'rgba(248, 250, 252, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx0 - roadHalfW0 * 0.6, y0);
      ctx.lineTo(cx0 + roadHalfW0 * 0.6, y0);
      ctx.lineTo(cx1 + roadHalfW1 * 0.6, y1);
      ctx.lineTo(cx1 - roadHalfW1 * 0.6, y1);
      ctx.closePath();
      ctx.fill();
    }

    // Center & lane dashed markings
    if (band) {
      ctx.fillStyle = isWater ? 'rgba(224, 242, 254, 0.45)' : scenario.laneColor;
      const laneW0 = Math.max(1, roadHalfW0 * 0.025);
      const laneW1 = Math.max(1.5, roadHalfW1 * 0.025);
      for (const lanePos of [-0.34, 0.34]) {
        ctx.beginPath();
        ctx.moveTo(cx0 + roadHalfW0 * lanePos - laneW0, y0);
        ctx.lineTo(cx0 + roadHalfW0 * lanePos + laneW0, y0);
        ctx.lineTo(cx1 + roadHalfW1 * lanePos + laneW1, y1);
        ctx.lineTo(cx1 + roadHalfW1 * lanePos - laneW1, y1);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // 4. CHECKPOINT OVERHEAD ARCH (when within horizon view)
  if (
    frame.checkpointDistRemainingM > 4 &&
    frame.checkpointDistRemainingM < maxVisibleDist - 12
  ) {
    const cp = projectDz(frame.checkpointDistRemainingM);
    const archH = Math.max(16, cp.roadHalfW * 0.72);
    const postW = Math.max(4, cp.roadHalfW * 0.08);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cp.centerX - cp.roadHalfW * 1.12, cp.sy - archH, postW, archH);
    ctx.fillRect(cp.centerX + cp.roadHalfW * 1.12 - postW, cp.sy - archH, postW, archH);

    // Checkered banner beam
    const beamH = Math.max(10, archH * 0.25);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(
      cp.centerX - cp.roadHalfW * 1.15,
      cp.sy - archH,
      cp.roadHalfW * 2.3,
      beamH
    );
    ctx.fillStyle = '#0F172A';
    const checks = 10;
    const cw = (cp.roadHalfW * 2.3) / checks;
    for (let c = 0; c < checks; c += 2) {
      ctx.fillRect(cp.centerX - cp.roadHalfW * 1.15 + c * cw, cp.sy - archH, cw, beamH * 0.45);
    }
    if (cp.roadHalfW > 55) {
      ctx.fillStyle = '#0F172A';
      ctx.font = `900 ${Math.max(10, Math.round(beamH * 0.55))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('CHECKPOINT', cp.centerX, cp.sy - archH + beamH * 0.85);
    }
  }

  // 5. DEPTH-SORTED ROADSIDE ELEMENTS & RIVAL VEHICLES (painter's algorithm: far -> near)
  type DrawableItem =
    | { kind: 'prop'; dz: number; prop: RoadsideProp }
    | { kind: 'rival'; dz: number; rival: RivalCar };

  const drawables: DrawableItem[] = [];

  for (const prop of frame.roadsideProps) {
    const dz = prop.z - frame.distanceM;
    if (dz > 6 && dz < maxVisibleDist - 8) {
      drawables.push({ kind: 'prop', dz, prop });
    }
  }

  for (const rival of frame.rivals) {
    const dz = rival.z - frame.distanceM;
    if (dz > 5 && dz < maxVisibleDist - 10) {
      drawables.push({ kind: 'rival', dz, rival });
    }
  }

  drawables.sort((a, b) => b.dz - a.dz);

  const customVehicleImg = getCachedImage(
    frame.imageCache,
    frame.vehicle.customSpriteDataUrl
  );

  for (const item of drawables) {
    const proj = projectDz(item.dz);
    const spriteScale = Math.max(0.08, proj.perspective * 1.12);

    if (item.kind === 'prop') {
      const px =
        item.prop.side === 0
          ? proj.centerX + (item.prop.offsetFactor - 1.5) * proj.roadHalfW * 0.55
          : proj.centerX + item.prop.side * proj.roadHalfW * item.prop.offsetFactor;
      drawRoadsideElement(
        ctx,
        item.prop,
        px,
        proj.sy,
        spriteScale,
        frame.timeSec,
        weather,
        frame.imageCache
      );
    } else {
      const rx = proj.centerX + item.rival.laneX * proj.roadHalfW * 0.82;
      drawEnduranceVehicle(ctx, {
        x: rx,
        y: proj.sy,
        scale: spriteScale * 0.96,
        vehicle: frame.vehicle,
        colorHex: item.rival.colorHex,
        leanAngle: frame.currentCurve * 0.08,
        isBraking: false,
        isSkidding: false,
        timeSec: frame.timeSec,
        customImage: customVehicleImg,
        isRival: true,
      });
    }
  }

  // 6. PLAYER VEHICLE (Foreground bottom-center)
  const playerY = height - Math.max(26, height * 0.055);
  const playerScale = Math.max(0.85, Math.min(1.22, width / 980));
  const leanRad =
    ((frame.steerInput * frame.modality.maxLeanDeg +
      (frame.isSkidding ? -Math.sign(frame.currentCurve) * frame.skidIntensity * 12 : 0)) *
      Math.PI) /
    180;

  // Skid marks on asphalt right behind player tires
  if (frame.isSkidding && !isWater) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 6 * playerScale;
    ctx.beginPath();
    ctx.moveTo(width * 0.5 - 38 * playerScale, playerY);
    ctx.lineTo(
      width * 0.5 - 38 * playerScale - frame.steerInput * 24,
      playerY + 26
    );
    ctx.moveTo(width * 0.5 + 38 * playerScale, playerY);
    ctx.lineTo(
      width * 0.5 + 38 * playerScale - frame.steerInput * 24,
      playerY + 26
    );
    ctx.stroke();
  }

  drawEnduranceVehicle(ctx, {
    x: width * 0.5,
    y: playerY,
    scale: playerScale,
    vehicle: frame.vehicle,
    colorHex: frame.playerColor,
    leanAngle: leanRad,
    isBraking: frame.isBraking,
    isSkidding: frame.isSkidding,
    timeSec: frame.timeSec,
    customImage: customVehicleImg,
    isRival: false,
  });

  // 7. POOLED PARTICLES (Rain, Snow, Leaves, Spray, Sparks, Smoke)
  for (let i = 0; i < frame.particles.length; i++) {
    const pt = frame.particles[i];
    if (!pt.active) continue;
    if (pt.kind === 'rain') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + pt.vx * 0.028, pt.y + pt.vy * 0.028);
      ctx.stroke();
    } else if (pt.kind === 'snow') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'leaf') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.size * 1.4, pt.size * 0.7, frame.timeSec * 3 + i, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / Math.max(0.05, pt.maxLife)));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // 8. SUBTLE SPEED LINES AT HIGH VELOCITY
  const speedNorm = frame.speedKmh / Math.max(100, frame.maxSpeedKmh);
  if (speedNorm > 0.72 && frame.quality !== 'baixa') {
    const alpha = (speedNorm - 0.72) * 0.45;
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + (frame.timeSec * 2.5) % 0.6;
      const r0 = Math.min(width, height) * 0.42;
      const r1 = Math.max(width, height) * 0.66;
      ctx.beginPath();
      ctx.moveTo(width * 0.5 + Math.cos(ang) * r0, height * 0.5 + Math.sin(ang) * r0);
      ctx.lineTo(width * 0.5 + Math.cos(ang) * r1, height * 0.5 + Math.sin(ang) * r1);
      ctx.stroke();
    }
  }

  // 9. COLLISION IMPACT FLASH
  if (frame.collisionFlash > 0.01) {
    ctx.fillStyle = `rgba(239, 68, 68, ${(frame.collisionFlash * 0.32).toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

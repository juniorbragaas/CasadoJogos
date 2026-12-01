import {
  getCrosshairRadius,
  MarineAnimalSpecies,
  MarineBubble,
  MarineProjectile,
  MarineRescueState,
  MarineWeaponId,
  RescuedAnimalEntity,
} from '../../utils/marineRescueEngine';
import {
  drawBossAtmosphere,
  drawBossRedBall,
  drawMarineBoss,
} from './marineBossRenderer';

export interface MarineRenderOptions {
  backgroundImage: HTMLImageElement | null;
  highContrastCrosshair?: boolean;
}

interface CachedOceanBg {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  hasImage: boolean;
}

let cachedBg: CachedOceanBg | null = null;

function getOceanBackgroundLayer(
  w: number,
  h: number,
  bg: HTMLImageElement | null
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const hasImage = Boolean(bg && bg.complete && bg.naturalWidth > 0);
  if (
    cachedBg &&
    cachedBg.width === w &&
    cachedBg.height === h &&
    cachedBg.hasImage === hasImage
  ) {
    return cachedBg.canvas;
  }

  const offscreen = cachedBg?.canvas ?? document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const octx = offscreen.getContext('2d');
  if (!octx) return null;

  if (hasImage && bg) {
    const imgRatio = bg.naturalWidth / bg.naturalHeight;
    const canvasRatio = w / h;
    let drawW = w;
    let drawH = h;
    let offsetX = 0;
    let offsetY = 0;
    if (canvasRatio > imgRatio) {
      drawH = w / imgRatio;
      offsetY = (h - drawH) * 0.5;
    } else {
      drawW = h * imgRatio;
      offsetX = (w - drawW) * 0.5;
    }
    octx.drawImage(bg, offsetX, offsetY, drawW, drawH);

    const veil = octx.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, 'rgba(3, 35, 62, 0.32)');
    veil.addColorStop(0.55, 'rgba(4, 29, 53, 0.24)');
    veil.addColorStop(1, 'rgba(3, 21, 39, 0.54)');
    octx.fillStyle = veil;
    octx.fillRect(0, 0, w, h);
  } else {
    const oceanGrad = octx.createLinearGradient(0, 0, 0, h);
    oceanGrad.addColorStop(0, '#0284C7');
    oceanGrad.addColorStop(0.35, '#0369A1');
    oceanGrad.addColorStop(0.75, '#0C4A6E');
    oceanGrad.addColorStop(1, '#082F49');
    octx.fillStyle = oceanGrad;
    octx.fillRect(0, 0, w, h);
  }

  cachedBg = { canvas: offscreen, width: w, height: h, hasImage };
  return offscreen;
}

function drawTrappedOrSwimmingAnimal(
  ctx: CanvasRenderingContext2D,
  species: MarineAnimalSpecies,
  x: number,
  y: number,
  scale: number,
  time: number,
  facing: 1 | -1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  const wiggle = Math.sin(time * 6.5 + x * 0.04) * 0.1;
  ctx.rotate(wiggle);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (species) {
    case 'peixe': {
      // Tail
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-22, -9);
      ctx.lineTo(-22, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Body
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.ellipse(2, 0, 15, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fin highlight
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.ellipse(1, 3, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(9, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(10, -3, 1.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'peixe-palhaco': {
      // Tail
      ctx.fillStyle = '#EA580C';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-22, -9);
      ctx.lineTo(-22, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Body
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.ellipse(2, 0, 15, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // White stripes
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(-4, -9);
      ctx.quadraticCurveTo(-2, 0, -4, 9);
      ctx.moveTo(5, -9);
      ctx.quadraticCurveTo(7, 0, 5, 9);
      ctx.stroke();

      // Eye
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(10, -2.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(11, -2.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'tartaruga': {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      // Flippers
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(-6, -10, 6, 3.2, -0.5, 0, Math.PI * 2);
      ctx.ellipse(6, -10, 6, 3.2, 0.5, 0, Math.PI * 2);
      ctx.ellipse(-6, 10, 5, 3, 0.5, 0, Math.PI * 2);
      ctx.ellipse(6, 10, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.arc(14, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shell
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.ellipse(-1, 0, 13, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.ellipse(-1, 0, 6.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(16.2, -2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'golfinho': {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      // Body
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(-19, 3);
      ctx.quadraticCurveTo(-8, -14, 10, -8);
      ctx.quadraticCurveTo(19, -5, 22, 1);
      ctx.quadraticCurveTo(15, 6, 6, 6);
      ctx.quadraticCurveTo(-8, 10, -19, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dorsal fin
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.moveTo(-2, -9);
      ctx.lineTo(2, -17);
      ctx.lineTo(6, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Belly
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.ellipse(3, 3, 9, 3, 0, 0, Math.PI);
      ctx.fill();

      // Eye
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(12, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'polvo': {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      // Tentacles
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        const wave = Math.sin(time * 7 + i) * 2.5;
        ctx.beginPath();
        ctx.moveTo(i * 4.5, 4);
        ctx.quadraticCurveTo(i * 5 + wave, 11, i * 6, 15);
        ctx.stroke();
      }
      // Head
      ctx.fillStyle = '#A855F7';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -3, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-4.5, -1, 3, 0, Math.PI * 2);
      ctx.arc(4.5, -1, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-4, -1, 1.5, 0, Math.PI * 2);
      ctx.arc(4, -1, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cavalo-marinho': {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      // Fin
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.lineTo(-13, 1);
      ctx.lineTo(-4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // S-body
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(2, -9, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Snout
      ctx.beginPath();
      ctx.moveTo(7, -10);
      ctx.lineTo(15, -8);
      ctx.lineTo(7, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Curled tail
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(1, -3);
      ctx.bezierCurveTo(6, 5, 5, 13, -3, 14);
      ctx.stroke();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Eye
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(4, -10, 1.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'estrela-do-mar': {
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        const r = i % 2 === 0 ? 15 : 6.8;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Friendly face
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-3.5, -1, 1.6, 0, Math.PI * 2);
      ctx.arc(3.5, -1, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 1.5, 3, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }

    case 'caranguejo': {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      // Claws
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(-13, -8, 5, 0.3, Math.PI * 1.85);
      ctx.lineTo(-13, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(13, -8, 5, -0.3, Math.PI * 1.35, true);
      ctx.lineTo(13, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Legs
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-12, 5);
      ctx.lineTo(-18, 9);
      ctx.moveTo(12, 5);
      ctx.lineTo(18, 9);
      ctx.stroke();

      // Body
      ctx.fillStyle = '#F87171';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-4.5, -6, 2.8, 0, Math.PI * 2);
      ctx.arc(4.5, -6, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-4.5, -6, 1.3, 0, Math.PI * 2);
      ctx.arc(4.5, -6, 1.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  bubble: MarineBubble,
  surfaceY: number,
  time: number,
  isLostBubble: boolean
): void {
  const { x, y, radius, kind, species } = bubble;
  const distToSurface = y - radius - surfaceY;
  const inDanger = kind === 'animal' && distToSurface < 95;

  ctx.save();

  // Danger halo if an animal bubble is nearing the sea surface
  if (inDanger || isLostBubble) {
    const pulse = 0.55 + 0.45 * Math.sin(time * 13);
    ctx.beginPath();
    ctx.arc(x, y, radius + 6 + pulse * 4, 0, Math.PI * 2);
    ctx.strokeStyle = isLostBubble
      ? 'rgba(248, 113, 113, 0.95)'
      : `rgba(251, 113, 133, ${0.35 + pulse * 0.45})`;
    ctx.lineWidth = isLostBubble ? 4 : 3;
    ctx.stroke();
  }

  if (kind === 'animal' && species) {
    // Draw marine animal visibly trapped inside the translucent bubble
    const animalScale = Math.max(0.62, Math.min(1.22, radius / 33));
    const facing: 1 | -1 = bubble.swayPhase > Math.PI ? -1 : 1;
    drawTrappedOrSwimmingAnimal(
      ctx,
      species,
      x,
      y + Math.sin(time * 3.5 + bubble.id) * 2.2,
      animalScale,
      time + bubble.id * 0.3,
      facing
    );
  }

  // Translucent bubble shell gradient
  const grad = ctx.createRadialGradient(
    x - radius * 0.32,
    y - radius * 0.35,
    radius * 0.1,
    x,
    y,
    radius
  );

  if (kind === 'surprise') {
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.52)');
    grad.addColorStop(0.55, 'rgba(168, 85, 247, 0.32)');
    grad.addColorStop(0.86, 'rgba(250, 204, 21, 0.58)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0.92)');
  } else {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(0.55, 'rgba(125, 211, 252, 0.16)');
    grad.addColorStop(0.84, 'rgba(56, 189, 248, 0.34)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0.85)');
  }

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Crisp iridescent bubble outline
  ctx.lineWidth = kind === 'surprise' ? 2.6 : 2;
  ctx.strokeStyle =
    kind === 'surprise'
      ? '#FDE047'
      : inDanger
        ? '#FDA4AF'
        : 'rgba(224, 242, 254, 0.92)';
  ctx.stroke();

  // Specular glossy highlight arc (top-left)
  ctx.beginPath();
  ctx.ellipse(
    x - radius * 0.36,
    y - radius * 0.36,
    radius * 0.28,
    radius * 0.15,
    -Math.PI / 4,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();

  // Small secondary specular dot
  ctx.beginPath();
  ctx.arc(x + radius * 0.4, y + radius * 0.42, radius * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.fill();

  // Prominent '?' icon for surprise bubbles
  if (kind === 'surprise') {
    const pulseScale = 1 + Math.sin(time * 5 + bubble.id) * 0.07;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulseScale, pulseScale);
    ctx.font = `900 ${Math.round(radius * 1.15)}px "Space Grotesk", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#3B0764';
    ctx.strokeText('?', 0, 2);
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }

  ctx.restore();
}

function drawTinyWeapon(
  ctx: CanvasRenderingContext2D,
  weaponId: MarineWeaponId,
  x: number,
  y: number,
  aimX: number,
  aimY: number,
  recoil: number
): void {
  const angle = Math.atan2(aimY - y, aimX - x) + Math.PI / 2;

  ctx.save();
  ctx.translate(x, y);

  // Subtle base mount pad (very small footprint)
  ctx.fillStyle = 'rgba(7, 25, 44, 0.85)';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 4, 13, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.rotate(angle);
  ctx.translate(0, recoil * 4.5);

  if (weaponId === 'water') {
    // Very compact pressurized water nozzle
    ctx.fillStyle = '#0284C7';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-6, -11, 12, 17, 4);
    ctx.fill();
    ctx.stroke();

    // Water tank highlight
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.roundRect(-3.2, -7, 6.4, 9, 2.5);
    ctx.fill();

    // Tip nozzle
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(-4, -17, 8, 7, 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Very compact aquatic arrow launcher
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.quadraticCurveTo(0, -14, 11, -3);
    ctx.stroke();

    // Bowstring
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-10, -3);
    ctx.lineTo(0, 3);
    ctx.lineTo(10, -3);
    ctx.stroke();

    // Center rail & arrow tip
    ctx.fillStyle = '#0284C7';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-2.4, -14, 4.8, 17, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(-4.5, -12);
    ctx.lineTo(4.5, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawProjectile(
  ctx: CanvasRenderingContext2D,
  proj: MarineProjectile
): void {
  const t = Math.min(1, Math.max(0, proj.progress));
  const curX = proj.startX + (proj.targetX - proj.startX) * t;
  const curY = proj.startY + (proj.targetY - proj.startY) * t;
  const prevT = Math.max(0, t - 0.32);
  const tailX = proj.startX + (proj.targetX - proj.startX) * prevT;
  const tailY = proj.startY + (proj.targetY - proj.startY) * prevT;
  const angle = Math.atan2(proj.targetY - proj.startY, proj.targetX - proj.startX);

  ctx.save();
  if (proj.weapon === 'water') {
    // Pressurized water jet stream + droplets
    const grad = ctx.createLinearGradient(tailX, tailY, curX, curY);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
    grad.addColorStop(0.6, 'rgba(125, 211, 252, 0.85)');
    grad.addColorStop(1, 'rgba(240, 249, 255, 0.98)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(curX, curY);
    ctx.stroke();

    // Leading droplet bulb
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(curX, curY, 4.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Aquatic arrow with crisp trajectory trail
    const grad = ctx.createLinearGradient(tailX, tailY, curX, curY);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.05)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0.92)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(curX, curY);
    ctx.stroke();

    // Arrow body rotated along flight vector
    ctx.translate(curX, curY);
    ctx.rotate(angle);
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-4, -4.5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrosshair(
  ctx: CanvasRenderingContext2D,
  state: MarineRescueState,
  highContrast: boolean
): void {
  if (state.status !== 'playing') return;

  const baseR = getCrosshairRadius(
    state.baseCrosshairRadius,
    state.crosshairEffect
  );
  const pulseBoost = state.crosshairPulse * 6;
  const r = baseR + pulseBoost;
  const x = state.crosshairX;
  const y = state.crosshairY;

  let ringColor = highContrast ? '#FEF08A' : '#E0F2FE';
  let fillTint = 'rgba(56, 189, 248, 0.1)';
  if (state.crosshairEffect === 'enlarged') {
    ringColor = '#4ADE80';
    fillTint = 'rgba(74, 222, 128, 0.16)';
  } else if (state.crosshairEffect === 'reduced') {
    ringColor = '#FB7185';
    fillTint = 'rgba(251, 113, 133, 0.18)';
  }

  if (state.lastShotFeedback && state.lastShotFeedback.age < 0.16) {
    ringColor = state.lastShotFeedback.hit ? '#86EFAC' : '#FCA5A5';
  }

  ctx.save();
  ctx.translate(x, y);

  // Subtle fill disk
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = fillTint;
  ctx.fill();

  // Dark contrast outer outline for clarity over bright water
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(7, 25, 44, 0.72)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Active colored ring
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Crosshair ticks
  const tickIn = Math.max(5, r * 0.45);
  const tickOut = r + 6;
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-tickOut, 0);
  ctx.lineTo(-tickIn, 0);
  ctx.moveTo(tickIn, 0);
  ctx.lineTo(tickOut, 0);
  ctx.moveTo(0, -tickOut);
  ctx.lineTo(0, -tickIn);
  ctx.moveTo(0, tickIn);
  ctx.lineTo(0, tickOut);
  ctx.stroke();

  // Center dot
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();

  // Miss X burst if player missed last shot
  if (
    state.lastShotFeedback &&
    !state.lastShotFeedback.hit &&
    state.lastShotFeedback.age < state.lastShotFeedback.maxAge
  ) {
    const alpha =
      1 - state.lastShotFeedback.age / state.lastShotFeedback.maxAge;
    ctx.save();
    ctx.translate(state.lastShotFeedback.x - x, state.lastShotFeedback.y - y);
    ctx.strokeStyle = `rgba(251, 113, 133, ${alpha})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-7, -7);
    ctx.lineTo(7, 7);
    ctx.moveTo(7, -7);
    ctx.lineTo(-7, 7);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function renderMarineRescueCanvas(
  ctx: CanvasRenderingContext2D,
  state: MarineRescueState,
  options: MarineRenderOptions
): void {
  const { arenaWidth: w, arenaHeight: h, surfaceY, elapsedSec: t } = state;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Subtle decaying trauma screen shake for boss impacts
  if (state.screenShake > 0.01) {
    const mag = state.screenShake * state.screenShake * 10;
    const ox = Math.sin(t * 75) * mag;
    const oy = Math.cos(t * 63) * mag * 0.75;
    ctx.translate(ox, oy);
  }

  // 1. Deep ocean background image (cached 1:1 offscreen blit for crisp 60fps performance)
  const bgLayer = getOceanBackgroundLayer(w, h, options.backgroundImage);
  if (bgLayer) {
    ctx.drawImage(bgLayer, 0, 0, w, h);
  } else {
    ctx.fillStyle = '#041B30';
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Gentle animated caustic sunbeams from the sea surface
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const beamX = ((i + 0.5) / 4) * w + Math.sin(t * 0.6 + i * 1.4) * 32;
    const beamGrad = ctx.createLinearGradient(beamX, surfaceY, beamX, h * 0.78);
    beamGrad.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
    beamGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX - 24, surfaceY);
    ctx.lineTo(beamX + 24, surfaceY);
    ctx.lineTo(beamX + 76, h * 0.78);
    ctx.lineTo(beamX - 76, h * 0.78);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Ambient rising tiny background micro-bubbles (paused gently during boss fight)
  ctx.save();
  ctx.fillStyle = 'rgba(224, 242, 254, 0.26)';
  const microBubbleTime = state.boss ? 0 : t;
  for (let i = 0; i < 14; i++) {
    const bx = ((i * 97 + Math.sin(t * 0.9 + i) * 18) % w + w) % w;
    const travel = h - surfaceY;
    const by =
      h -
      (((microBubbleTime * (18 + (i % 5) * 6) + i * 53) % travel) + travel) %
        travel;
    const br = 2 + (i % 3) * 1.3;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3B. Deep Background Boss Atmosphere & Giant Boss Creature
  if (state.boss) {
    drawBossAtmosphere(ctx, state, t);
    drawMarineBoss(ctx, state.boss, state, t);
  }

  // 4. Sea Surface Zone & Animated Wave Line at surfaceY
  const bossDanger = Boolean(
    state.boss &&
      state.boss.redBalls.some((b) => b.zoomPosition >= 7)
  );
  const dangerNearSurface =
    !state.boss &&
    state.bubbles.some(
      (b) => b.kind === 'animal' && b.y - b.radius - surfaceY < 95
    );
  const surfaceAlert = dangerNearSurface || bossDanger || state.status === 'lost';

  const surfaceGrad = ctx.createLinearGradient(0, 0, 0, surfaceY + 12);
  surfaceGrad.addColorStop(
    0,
    surfaceAlert
      ? 'rgba(225, 29, 72, 0.45)'
      : state.boss
        ? 'rgba(185, 28, 28, 0.34)'
        : 'rgba(125, 211, 252, 0.36)'
  );
  surfaceGrad.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
  ctx.fillStyle = surfaceGrad;
  ctx.fillRect(0, 0, w, surfaceY + 12);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, surfaceY);
  for (let px = 0; px <= w; px += 18) {
    const wy = surfaceY + Math.sin(px * 0.03 + t * 3.4) * 3.5;
    ctx.lineTo(px, wy);
  }
  ctx.strokeStyle = surfaceAlert
    ? '#FB7185'
    : state.boss
      ? 'rgba(252, 165, 165, 0.85)'
      : 'rgba(224, 242, 254, 0.92)';
  ctx.lineWidth = surfaceAlert ? 3.5 : 2.6;
  ctx.stroke();

  // Quiet surface label
  ctx.font = '700 10px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = surfaceAlert
    ? '#FECDD3'
    : state.boss
      ? '#FEE2E2'
      : 'rgba(224, 242, 254, 0.85)';
  ctx.fillText(
    state.boss
      ? 'BOLHAS PAUSADAS — ATIRE NO CHEFÃO E ELIMINE AS BOLAS VERMELHAS!'
      : 'SUPERFÍCIE DO MAR — NÃO DEIXE OS ANIMAIS PASSAREM',
    w / 2,
    Math.max(15, surfaceY - 8)
  );
  ctx.restore();

  // 5. Freed swimming marine animals (and victory celebration swimmers)
  for (const animal of state.freedAnimals as RescuedAnimalEntity[]) {
    const fade = animal.celebration
      ? 1
      : Math.max(0, Math.min(1, 1 - (animal.age / animal.maxAge) * 0.45));
    ctx.save();
    ctx.globalAlpha = fade;
    drawTrappedOrSwimmingAnimal(
      ctx,
      animal.species,
      animal.x,
      animal.y,
      animal.celebration ? 1.1 : 0.96,
      t + animal.id * 0.5,
      animal.facing
    );
    ctx.restore();
  }

  // 6. Active Rising Bubbles (max 8) — paused & gently dimmed during boss fight
  ctx.save();
  if (state.boss) {
    ctx.globalAlpha = 0.4;
  }
  for (const bubble of state.bubbles) {
    const isLost = state.lostBubble?.id === bubble.id;
    drawBubble(ctx, bubble, surfaceY, state.boss ? 0 : t, isLost);
  }
  ctx.restore();

  // 6B. Boss Approaching Red Balls (depth-sorted farthest -> closest to screen!)
  if (state.boss && state.boss.redBalls.length > 0) {
    const sortedBalls = [...state.boss.redBalls].sort(
      (a, b) => a.zoomProgress - b.zoomProgress
    );
    for (const ball of sortedBalls) {
      const isImpacted = state.impactedBossBall?.id === ball.id;
      drawBossRedBall(ctx, ball, t, isImpacted);
    }
  }

  // 7. Projectiles
  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj);
  }

  // 8. Water Splashes, Shock Rings & Sparks
  for (const p of state.particles) {
    const alpha = Math.max(0, 1 - p.age / p.maxAge);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ring') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.age * 10);
      ctx.fillRect(-p.radius, -1.5, p.radius * 2, 3);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Floating Score Popups (+50 / +100 / +200 / ELIMINADA!)
  for (const pop of state.popups) {
    const alpha = Math.max(0, 1 - pop.age / pop.maxAge);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 18px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(7, 25, 44, 0.9)';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  // 10. Very Small Rotating Weapon at Bottom-Center
  drawTinyWeapon(
    ctx,
    state.weaponId,
    w / 2,
    h - 22,
    state.crosshairX,
    state.crosshairY,
    state.crosshairPulse
  );

  // 11. Crosshair Reticle
  drawCrosshair(ctx, state, Boolean(options.highContrastCrosshair));

  // 12. Prominent Notice Banner (MIRA AMPLIADA! / MIRA REDUZIDA! / NÍVEL X! / ANIMAL NÃO RESGATADO!)
  if (state.banner) {
    const b = state.banner;
    const enter = Math.min(1, b.age / 0.16);
    const exit = b.maxAge > 50 ? 1 : Math.max(0, Math.min(1, (b.maxAge - b.age) / 0.35));
    const alpha = Math.min(enter, exit);

    ctx.save();
    ctx.globalAlpha = alpha;
    const bannerY =
      surfaceY + (state.boss ? 68 : 42) + (1 - enter) * -10;
    const fill =
      b.tone === 'positive'
        ? '#065F46'
        : b.tone === 'negative'
          ? '#9F1239'
          : b.tone === 'danger'
            ? '#B91C1C'
            : '#0369A1';
    const border =
      b.tone === 'positive'
        ? '#4ADE80'
        : b.tone === 'negative'
          ? '#FDA4AF'
          : b.tone === 'danger'
            ? '#FECACA'
            : '#7DD3FC';

    ctx.font = '800 15px "Space Grotesk", system-ui, sans-serif';
    const textW = ctx.measureText(b.text).width;
    const pillW = Math.min(w - 32, textW + 36);
    const pillH = 34;

    ctx.fillStyle = fill;
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(w / 2 - pillW / 2, bannerY - pillH / 2, pillW, pillH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, w / 2, bannerY + 0.5);
    ctx.restore();
  }

  ctx.restore();
}

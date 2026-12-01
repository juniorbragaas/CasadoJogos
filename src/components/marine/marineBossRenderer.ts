import {
  BossRedBall,
  MARINE_BOSS_MAX_ZOOM,
  MarineBossState,
  MarineRescueState,
} from '../../utils/marineRescueEngine';

export function drawBossAtmosphere(
  ctx: CanvasRenderingContext2D,
  state: MarineRescueState,
  time: number
): void {
  const boss = state.boss;
  if (!boss) return;

  const { arenaWidth: w, arenaHeight: h } = state;

  let intensity = 1;
  if (boss.phase === 'entering') {
    intensity = Math.min(1, boss.phaseTimer / 0.85);
  } else if (boss.phase === 'retreating') {
    intensity = Math.max(0, 1 - boss.phaseTimer / 0.75);
  }

  // Fast deep-abyss tint behind the boss so the red approaching balls pop sharply
  ctx.save();
  ctx.fillStyle = `rgba(3, 12, 28, ${(0.34 * intensity).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);

  // Peripheral crimson warning pulse when any red ball reaches zoom position >= 8
  const maxZoom = boss.redBalls.reduce(
    (acc, ball) => Math.max(acc, ball.zoomProgress),
    0
  );
  if (maxZoom >= 7) {
    const urgency = Math.min(1, (maxZoom - 7) / 3);
    const pulse = 0.55 + 0.45 * Math.sin(time * 14);
    const borderAlpha = (0.2 + urgency * 0.38) * pulse * intensity;
    ctx.strokeStyle = `rgba(239, 68, 68, ${borderAlpha.toFixed(3)})`;
    ctx.lineWidth = 12 + urgency * 12;
    ctx.strokeRect(0, 0, w, h);
  }
  ctx.restore();
}

function drawBossEyes(
  ctx: CanvasRenderingContext2D,
  eyeY: number,
  spacing: number,
  eyeRadius: number,
  lookDx: number,
  lookDy: number,
  glowColor = '#FACC15'
): void {
  const dist = Math.hypot(lookDx, lookDy) || 1;
  const px = (lookDx / dist) * (eyeRadius * 0.34);
  const py = (lookDy / dist) * (eyeRadius * 0.34);

  for (const side of [-1, 1]) {
    const ex = side * spacing;
    // Glowing eye sclera
    ctx.fillStyle = glowColor;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ex, eyeY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupil tracking player crosshair
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(ex + px, eyeY + py, eyeRadius * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Specular glint
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(
      ex + px - eyeRadius * 0.2,
      eyeY + py - eyeRadius * 0.2,
      eyeRadius * 0.2,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Fierce angled boss eyebrow
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - side * eyeRadius * 1.15, eyeY - eyeRadius * 0.4);
    ctx.lineTo(ex + side * eyeRadius * 1.05, eyeY - eyeRadius * 1.25);
    ctx.stroke();
  }
}

export function drawMarineBoss(
  ctx: CanvasRenderingContext2D,
  boss: MarineBossState,
  state: MarineRescueState,
  time: number
): void {
  const baseScale = state.arenaWidth < 520 ? 0.72 : 1;
  let phaseScale = 1;
  let alpha = 0.94;

  if (boss.phase === 'entering') {
    const p = Math.min(1, boss.phaseTimer / 0.85);
    const eased = 1 - Math.pow(1 - p, 3);
    phaseScale = 0.55 + eased * 0.45;
    alpha = 0.2 + eased * 0.74;
  } else if (boss.phase === 'retreating') {
    const p = Math.min(1, boss.phaseTimer / 0.75);
    phaseScale = 1 - p * 0.42;
    alpha = Math.max(0, (1 - p) * 0.94);
  }

  if (boss.phase === 'fighting' && boss.hp <= 0) {
    alpha *= 0.68;
  }

  const recoilOffsetX =
    boss.recoilTimer > 0
      ? Math.sin(boss.recoilTimer * 60) * 10 * (boss.recoilTimer / 0.28)
      : 0;
  const scale = baseScale * phaseScale * (1 + boss.windupTimer * 0.08);
  const lookDx = state.crosshairX - boss.x;
  const lookDy = state.crosshairY - boss.y;
  const distToCrosshair = Math.hypot(lookDx, lookDy);
  const crosshairOnBoss =
    boss.phase === 'fighting' &&
    boss.hp > 0 &&
    distToCrosshair <= boss.hitRadius + 14;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(boss.x + recoilOffsetX, boss.y);

  // Abyssal silhouette aura behind boss (gives strong background depth cue)
  const aura = ctx.createRadialGradient(0, 0, 20 * scale, 0, 0, 145 * scale);
  aura.addColorStop(
    0,
    boss.windupTimer > 0
      ? 'rgba(239, 68, 68, 0.34)'
      : 'rgba(15, 23, 42, 0.52)'
  );
  aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 145 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (boss.species) {
    case 'polvo': {
      // 8 large waving tentacles fanning in the deep background
      for (let i = 0; i < 8; i++) {
        const norm = (i - 3.5) / 3.5; // -1..1
        const startX = norm * 52;
        const wave = Math.sin(time * 4.2 + i * 0.9) * 16;
        const spreadX = norm * 108 + wave * 0.5;
        const tipY = 74 + Math.cos(time * 3.5 + i) * 10 - Math.abs(norm) * 14;

        ctx.strokeStyle = '#3B0764';
        ctx.lineWidth = 17;
        ctx.beginPath();
        ctx.moveTo(startX, 18);
        ctx.quadraticCurveTo(startX + norm * 32 + wave, 52, spreadX, tipY);
        ctx.stroke();

        ctx.strokeStyle = '#9333EA';
        ctx.lineWidth = 11.5;
        ctx.beginPath();
        ctx.moveTo(startX, 18);
        ctx.quadraticCurveTo(startX + norm * 32 + wave, 52, spreadX, tipY);
        ctx.stroke();

        // Suction cups
        ctx.fillStyle = '#F5D0FE';
        ctx.beginPath();
        ctx.arc(
          (startX + spreadX) * 0.52,
          (18 + tipY) * 0.54,
          3.2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Colossal Octopus Mantle
      const mantleGrad = ctx.createRadialGradient(-18, -32, 10, 0, -10, 68);
      mantleGrad.addColorStop(0, '#C084FC');
      mantleGrad.addColorStop(0.55, '#7E22CE');
      mantleGrad.addColorStop(1, '#3B0764');
      ctx.fillStyle = mantleGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -14, 62, 54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bioluminescent crown spots
      ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-26, -38, 10, 6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(26, -38, 10, 6, 0.4, 0, Math.PI * 2);
      ctx.ellipse(0, -48, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      drawBossEyes(ctx, -4, 21, 11, lookDx, lookDy, '#FDE047');

      // Mouth opening when charging
      ctx.fillStyle = '#1E1B4B';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 18, 11 + boss.windupTimer * 6, 7 + boss.windupTimer * 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'tubarao': {
      // Sweeping dorsal fin
      ctx.fillStyle = '#1D4ED8';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, -42);
      ctx.quadraticCurveTo(0, -96, 18, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pectoral fins
      const finFlap = Math.sin(time * 4) * 6;
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.moveTo(-54, 2);
      ctx.lineTo(-112, 24 + finFlap);
      ctx.lineTo(-46, 30);
      ctx.closePath();
      ctx.moveTo(54, 2);
      ctx.lineTo(112, 24 - finFlap);
      ctx.lineTo(46, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Broad front shark head
      const bodyGrad = ctx.createLinearGradient(0, -52, 0, 52);
      bodyGrad.addColorStop(0, '#3B82F6');
      bodyGrad.addColorStop(0.65, '#1E3A8A');
      bodyGrad.addColorStop(1, '#E2E8F0');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 68, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // White underbelly jaw
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.ellipse(0, 24, 52, 24, 0, 0, Math.PI);
      ctx.fill();

      // Toothy mouth
      ctx.fillStyle = '#450A0A';
      ctx.beginPath();
      ctx.ellipse(0, 22, 34, 14 + boss.windupTimer * 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 9 - 4, 11);
        ctx.lineTo(i * 9, 20);
        ctx.lineTo(i * 9 + 4, 11);
        ctx.closePath();
        ctx.fill();
      }

      drawBossEyes(ctx, -12, 30, 10, lookDx, lookDy, '#FEF08A');
      break;
    }

    case 'caranguejo': {
      // Giant raised armored claws
      const clawSnap = Math.sin(time * 5.2) * 8;
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 82, -26 + side * clawSnap * 0.4);
        ctx.rotate(side * -0.22);
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0.35, Math.PI * 1.8);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Legs
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 7;
      for (const side of [-1, 1]) {
        for (let row = 0; row < 3; row++) {
          ctx.beginPath();
          ctx.moveTo(side * 48, 8 + row * 12);
          ctx.lineTo(side * 96, 22 + row * 15);
          ctx.stroke();
        }
      }

      // Armored shell
      const crabGrad = ctx.createRadialGradient(-14, -18, 8, 0, 6, 72);
      crabGrad.addColorStop(0, '#FB7185');
      crabGrad.addColorStop(0.55, '#DC2626');
      crabGrad.addColorStop(1, '#7F1D1D');
      ctx.fillStyle = crabGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 6, 68, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawBossEyes(ctx, -26, 24, 10.5, lookDx, lookDy, '#FEF08A');
      break;
    }

    case 'lula': {
      // Kraken trailing tentacles
      for (let i = -3; i <= 3; i++) {
        const wave = Math.sin(time * 5 + i) * 14;
        ctx.strokeStyle = '#9D174D';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(i * 12, 22);
        ctx.quadraticCurveTo(i * 18 + wave, 58, i * 22, 82);
        ctx.stroke();
      }

      // Spearhead side fins
      ctx.fillStyle = '#EC4899';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -82);
      ctx.lineTo(-68, -28);
      ctx.lineTo(68, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Long squid mantle
      const squidGrad = ctx.createLinearGradient(0, -76, 0, 32);
      squidGrad.addColorStop(0, '#F472B6');
      squidGrad.addColorStop(0.6, '#BE185D');
      squidGrad.addColorStop(1, '#500724');
      ctx.fillStyle = squidGrad;
      ctx.beginPath();
      ctx.ellipse(0, -14, 46, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawBossEyes(ctx, -2, 20, 11, lookDx, lookDy, '#FDE047');
      break;
    }

    case 'tartaruga': {
      const flap = Math.sin(time * 3.8) * 10;
      ctx.fillStyle = '#10B981';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      // Front flippers
      ctx.beginPath();
      ctx.ellipse(-74, 4 + flap * 0.4, 34, 15, -0.35, 0, Math.PI * 2);
      ctx.ellipse(74, 4 - flap * 0.4, 34, 15, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ancient armored dome shell
      const shellGrad = ctx.createRadialGradient(-16, -24, 10, 0, 0, 74);
      shellGrad.addColorStop(0, '#34D399');
      shellGrad.addColorStop(0.55, '#047857');
      shellGrad.addColorStop(1, '#064E3B');
      ctx.fillStyle = shellGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 68, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shell ridge hexagon
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -4, 36, 26, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Head protruding forward
      ctx.fillStyle = '#34D399';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 16, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawBossEyes(ctx, 10, 14, 8.5, lookDx, lookDy, '#FDE047');
      break;
    }

    case 'golfinho': {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      // Storm dorsal fin
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.moveTo(-16, -42);
      ctx.quadraticCurveTo(0, -88, 16, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wide streamlined body
      const dolGrad = ctx.createRadialGradient(-14, -22, 10, 0, 0, 72);
      dolGrad.addColorStop(0, '#67E8F9');
      dolGrad.addColorStop(0.6, '#0284C7');
      dolGrad.addColorStop(1, '#0C4A6E');
      ctx.fillStyle = dolGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 64, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Snout
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.ellipse(0, 22, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawBossEyes(ctx, -8, 24, 10, lookDx, lookDy, '#FEF08A');
      break;
    }

    case 'cavalo-marinho': {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      // Golden dorsal crown spikes
      ctx.fillStyle = '#F59E0B';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 14 - 8, -42);
        ctx.lineTo(i * 14, -68);
        ctx.lineTo(i * 14 + 8, -42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Golden seahorse boss body
      const shGrad = ctx.createRadialGradient(-14, -20, 8, 0, 4, 70);
      shGrad.addColorStop(0, '#FDE047');
      shGrad.addColorStop(0.6, '#D97706');
      shGrad.addColorStop(1, '#78350F');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 54, 58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Snout cannon
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.roundRect(-14, 12, 28, 22, 10);
      ctx.fill();
      ctx.stroke();

      drawBossEyes(ctx, -10, 22, 10, lookDx, lookDy, '#FEF08A');
      break;
    }

    case 'peixe-palhaco': {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      // Side fins
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.ellipse(-74, 4, 24, 18, -0.3, 0, Math.PI * 2);
      ctx.ellipse(74, 4, 24, 18, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Body
      const clownGrad = ctx.createRadialGradient(-14, -18, 10, 0, 0, 72);
      clownGrad.addColorStop(0, '#FDBA74');
      clownGrad.addColorStop(0.55, '#EA580C');
      clownGrad.addColorStop(1, '#7C2D12');
      ctx.fillStyle = clownGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 66, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bold white stripes
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-36, -42);
      ctx.quadraticCurveTo(-42, 0, -36, 42);
      ctx.moveTo(36, -42);
      ctx.quadraticCurveTo(42, 0, 36, 42);
      ctx.stroke();

      drawBossEyes(ctx, -8, 20, 10.5, lookDx, lookDy, '#FEF08A');
      break;
    }

    case 'estrela-do-mar': {
      ctx.save();
      ctx.rotate(Math.sin(time * 2.2) * 0.14);
      const starGrad = ctx.createRadialGradient(0, -10, 10, 0, 0, 84);
      starGrad.addColorStop(0, '#FDA4AF');
      starGrad.addColorStop(0.55, '#E11D48');
      starGrad.addColorStop(1, '#881337');
      ctx.fillStyle = starGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        const r = i % 2 === 0 ? 84 : 38;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawBossEyes(ctx, -6, 20, 10.5, lookDx, lookDy, '#FEF08A');
      break;
    }
  }

  // Hit flash overlay when player hits the boss directly or destroys a red ball
  if (boss.recoilTimer > 0.08) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.6, ((boss.recoilTimer - 0.08) / 0.2) * 0.58)})`;
    ctx.fillRect(-130, -110, 260, 220);
    ctx.globalCompositeOperation = 'source-over';
  }

  // Telegraph charging red orb right before throwing a red ball
  if (boss.windupTimer > 0 && boss.phase === 'fighting' && boss.hp > 0) {
    const r = 8 + boss.windupTimer * 18;
    const chargeGrad = ctx.createRadialGradient(0, 16, 2, 0, 16, r * 1.5);
    chargeGrad.addColorStop(0, '#FEF2F2');
    chargeGrad.addColorStop(0.45, 'rgba(239, 68, 68, 0.95)');
    chargeGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = chargeGrad;
    ctx.beginPath();
    ctx.arc(0, 16, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Target-lock ring when hovering crosshair directly over boss body
  if (crosshairOnBoss) {
    ctx.save();
    const lockPulse = 0.65 + 0.35 * Math.sin(time * 12);
    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + lockPulse * 0.35).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.hitRadius * 0.96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Diegetic Boss HP bar directly above the boss during fight/entering
  if (boss.phase !== 'retreating') {
    ctx.save();
    const barW = Math.min(188, Math.max(126, boss.maxHp * 16 + 24));
    const barH = 12;
    const bx = boss.x - barW / 2;
    const by = Math.max(state.surfaceY + 56, boss.y - 88 * scale);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle =
      boss.hp > 0 ? 'rgba(251, 113, 133, 0.85)' : 'rgba(74, 222, 128, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx - 3, by - 3, barW + 6, barH + 6, 7);
    ctx.fill();
    ctx.stroke();

    const gap = 3;
    const pipW = (barW - gap * (boss.maxHp - 1)) / Math.max(1, boss.maxHp);
    for (let i = 0; i < boss.maxHp; i++) {
      const px = bx + i * (pipW + gap);
      ctx.fillStyle =
        i < boss.hp
          ? boss.recoilTimer > 0.12
            ? '#FEF08A'
            : '#EF4444'
          : 'rgba(51, 65, 85, 0.75)';
      ctx.beginPath();
      ctx.roundRect(px, by, Math.max(3, pipW), barH, 3);
      ctx.fill();
    }

    ctx.font = '800 10px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.95)';
    const hpText =
      boss.hp > 0
        ? `ATIRE NO CHEFÃO · ${boss.hp}/${boss.maxHp}`
        : 'CHEFÃO ATORDOADO! ELIMINE AS BOLAS!';
    ctx.strokeText(hpText, boss.x, by - 6);
    ctx.fillStyle = boss.hp > 0 ? '#FEF08A' : '#86EFAC';
    ctx.fillText(hpText, boss.x, by - 6);
    ctx.restore();
  }
}

export function drawBossRedBall(
  ctx: CanvasRenderingContext2D,
  ball: BossRedBall,
  time: number,
  isImpacted: boolean
): void {
  const { x, y, radius, zoomProgress, zoomPosition } = ball;
  const depthRatio = Math.min(1, zoomProgress / MARINE_BOSS_MAX_ZOOM);
  const danger = zoomPosition >= 7 || isImpacted;

  ctx.save();

  // Receding motion depth trail from boss toward current ball position (3D zoom illusion)
  if (depthRatio > 0.08) {
    const trailStartX = x + (ball.startX - x) * 0.28;
    const trailStartY = y + (ball.startY - y) * 0.28;
    const trailGrad = ctx.createLinearGradient(trailStartX, trailStartY, x, y);
    trailGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
    trailGrad.addColorStop(1, `rgba(248, 113, 113, ${0.18 + depthRatio * 0.3})`);
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = Math.max(4, radius * 0.55);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(trailStartX, trailStartY);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  // Expanding concentric zoom shock ring so depth escalation feels visceral
  const pulse = 0.5 + 0.5 * Math.sin(time * (danger ? 18 : 9) + ball.id);
  ctx.beginPath();
  ctx.arc(x, y, radius + 5 + pulse * (danger ? 9 : 4), 0, Math.PI * 2);
  ctx.strokeStyle = danger
    ? `rgba(254, 202, 202, ${0.55 + pulse * 0.4})`
    : `rgba(248, 113, 113, ${0.28 + depthRatio * 0.35})`;
  ctx.lineWidth = danger ? 3.6 : 2.2;
  ctx.stroke();

  // Drop shadow underneath for 3D floating separation from background ocean
  ctx.beginPath();
  ctx.arc(x + radius * 0.08, y + radius * 0.12, radius * 1.02, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(15, 23, 42, ${0.26 + depthRatio * 0.22})`;
  ctx.fill();

  // Glossy 3D fiery crimson sphere
  const sphereGrad = ctx.createRadialGradient(
    x - radius * 0.32,
    y - radius * 0.34,
    radius * 0.08,
    x,
    y,
    radius
  );
  sphereGrad.addColorStop(0, '#FEF2F2');
  sphereGrad.addColorStop(0.22, '#FCA5A5');
  sphereGrad.addColorStop(0.52, '#EF4444');
  sphereGrad.addColorStop(0.84, '#B91C1C');
  sphereGrad.addColorStop(1, '#450A0A');

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = sphereGrad;
  ctx.fill();

  // Crisp outer rim
  ctx.lineWidth = Math.max(2, radius * 0.06);
  ctx.strokeStyle = danger ? '#FEF08A' : '#FECACA';
  ctx.stroke();

  // Glossy specular crescent
  ctx.beginPath();
  ctx.ellipse(
    x - radius * 0.32,
    y - radius * 0.32,
    radius * 0.28,
    radius * 0.14,
    -Math.PI / 4,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();

  // Screen impact cracks if this red ball hit maximum zoom position 10
  if (isImpacted) {
    ctx.strokeStyle = 'rgba(254, 242, 242, 0.92)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + 0.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * (radius * 0.85), y + Math.sin(ang) * (radius * 0.85));
      ctx.lineTo(
        x + Math.cos(ang + 0.08) * (radius * 1.45),
        y + Math.sin(ang + 0.08) * (radius * 1.45)
      );
      ctx.lineTo(
        x + Math.cos(ang - 0.05) * (radius * 1.95),
        y + Math.sin(ang - 0.05) * (radius * 1.95)
      );
      ctx.stroke();
    }
  }

  ctx.restore();
}

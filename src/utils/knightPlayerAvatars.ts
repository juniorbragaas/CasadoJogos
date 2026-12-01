import type { KnightPlayerProfileId } from './knightCardsApi';

export const KNIGHT_VIKING_PORTRAIT_URL =
  '/src/assets/images/knight_viking_3d_1795806819041.jpg';
export const KNIGHT_ROMAN_PORTRAIT_URL =
  '/src/assets/images/knight_roman_3d_1795806820817.jpg';

export interface KnightBuiltInPreset {
  token: 'preset:viking' | 'preset:roman';
  label: string;
  subtitle: string;
  imageUrl: string;
}

export const KNIGHT_BUILTIN_AVATAR_PRESETS: KnightBuiltInPreset[] = [
  {
    token: 'preset:viking',
    label: 'Cavaleiro Viking 3D',
    subtitle: 'Elmo nórdico com runas e armadura de ferro',
    imageUrl: KNIGHT_VIKING_PORTRAIT_URL,
  },
  {
    token: 'preset:roman',
    label: 'Cavaleiro Romano 3D',
    subtitle: 'Elmo imperial com crista carmesim e ouro',
    imageUrl: KNIGHT_ROMAN_PORTRAIT_URL,
  },
];

export function resolveKnightPlayerAvatarUrl(
  playerId: KnightPlayerProfileId,
  avatarUrl: string | null | undefined
): string {
  if (!avatarUrl) {
    return playerId === 'p1'
      ? KNIGHT_VIKING_PORTRAIT_URL
      : KNIGHT_ROMAN_PORTRAIT_URL;
  }
  if (avatarUrl === 'preset:viking') return KNIGHT_VIKING_PORTRAIT_URL;
  if (avatarUrl === 'preset:roman') return KNIGHT_ROMAN_PORTRAIT_URL;
  return avatarUrl;
}

export type KnightAvatarPaletteId =
  | 'nordic'
  | 'imperial'
  | 'obsidian'
  | 'emerald'
  | 'amethyst'
  | 'crimson';

export type KnightAvatarEmblemId =
  | 'viking-helm'
  | 'roman-crest'
  | 'crown'
  | 'swords'
  | 'shield'
  | 'star';

export interface KnightAvatarPaletteOption {
  id: KnightAvatarPaletteId;
  label: string;
  bgTop: string;
  bgBottom: string;
  aura: string;
  metalLight: string;
  metalDark: string;
  accent: string;
}

export const KNIGHT_AVATAR_PALETTES: KnightAvatarPaletteOption[] = [
  {
    id: 'nordic',
    label: 'Gelo Nórdico',
    bgTop: '#0F2744',
    bgBottom: '#070E1D',
    aura: '#38BDF8',
    metalLight: '#E2E8F0',
    metalDark: '#64748B',
    accent: '#7DD3FC',
  },
  {
    id: 'imperial',
    label: 'Ouro Imperial',
    bgTop: '#3F1D14',
    bgBottom: '#12080A',
    aura: '#F59E0B',
    metalLight: '#FDE68A',
    metalDark: '#B45309',
    accent: '#FBBF24',
  },
  {
    id: 'crimson',
    label: 'Chama Rubi',
    bgTop: '#450A14',
    bgBottom: '#10060B',
    aura: '#FB7185',
    metalLight: '#FECDD3',
    metalDark: '#BE123C',
    accent: '#F43F5E',
  },
  {
    id: 'emerald',
    label: 'Guardião Esmeralda',
    bgTop: '#093528',
    bgBottom: '#04120E',
    aura: '#34D399',
    metalLight: '#D1FAE5',
    metalDark: '#047857',
    accent: '#10B981',
  },
  {
    id: 'amethyst',
    label: 'Arcano Real',
    bgTop: '#2E1065',
    bgBottom: '#0C061C',
    aura: '#C084FC',
    metalLight: '#F3E8FF',
    metalDark: '#7E22CE',
    accent: '#A855F7',
  },
  {
    id: 'obsidian',
    label: 'Aço Obsidiana',
    bgTop: '#1E293B',
    bgBottom: '#060912',
    aura: '#E5C77B',
    metalLight: '#F8FAFC',
    metalDark: '#475569',
    accent: '#C9A24B',
  },
];

export const KNIGHT_AVATAR_EMBLEMS: Array<{
  id: KnightAvatarEmblemId;
  label: string;
}> = [
  { id: 'viking-helm', label: 'Elmo Viking' },
  { id: 'roman-crest', label: 'Elmo Romano' },
  { id: 'crown', label: 'Coroa Real' },
  { id: 'swords', label: 'Espadas' },
  { id: 'shield', label: 'Escudo' },
  { id: 'star', label: 'Estrela' },
];

export interface CustomKnightAvatarSpec {
  paletteId: KnightAvatarPaletteId;
  emblemId: KnightAvatarEmblemId;
  monogram: string;
  subtitle: string;
}

/**
 * Generates a crisp 480x640 (3:4) metallic heraldic knight portrait PNG data URL
 * directly on an offscreen HTMLCanvasElement so players can create custom avatars.
 */
export function renderCustomKnightAvatarDataUrl(
  spec: CustomKnightAvatarSpec
): string {
  const width = 480;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D indisponível para criar o avatar.');
  }

  const palette =
    KNIGHT_AVATAR_PALETTES.find((p) => p.id === spec.paletteId) ??
    KNIGHT_AVATAR_PALETTES[0];

  // 1. Deep studio gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, palette.bgTop);
  bgGrad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft dramatic radial rim aura behind shield
  const auraGrad = ctx.createRadialGradient(
    width / 2,
    height * 0.42,
    24,
    width / 2,
    height * 0.42,
    240
  );
  auraGrad.addColorStop(0, `${palette.aura}55`);
  auraGrad.addColorStop(0.55, `${palette.aura}18`);
  auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = auraGrad;
  ctx.fillRect(0, 0, width, height);

  // 3. Subtle engraved concentric orbital rings
  ctx.save();
  ctx.strokeStyle = `${palette.accent}30`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(width / 2, height * 0.42, 162, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(width / 2, height * 0.42, 188, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 4. Outer metallic ornate border frame
  ctx.save();
  const borderGrad = ctx.createLinearGradient(0, 0, width, height);
  borderGrad.addColorStop(0, palette.metalLight);
  borderGrad.addColorStop(0.5, palette.accent);
  borderGrad.addColorStop(1, palette.metalDark);
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.strokeStyle = `${palette.accent}55`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, width - 56, height - 56);
  ctx.restore();

  // 5. Center 3D Sculpted Heraldic Shield Plate
  const cx = width / 2;
  const cy = height * 0.41;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;

  ctx.beginPath();
  ctx.moveTo(cx, cy - 135);
  ctx.bezierCurveTo(cx + 95, cy - 125, cx + 128, cy - 95, cx + 122, cy - 20);
  ctx.bezierCurveTo(cx + 116, cy + 75, cx + 52, cy + 128, cx, cy + 158);
  ctx.bezierCurveTo(cx - 52, cy + 128, cx - 116, cy + 75, cx - 122, cy - 20);
  ctx.bezierCurveTo(cx - 128, cy - 95, cx - 95, cy - 125, cx, cy - 135);
  ctx.closePath();

  const shieldGrad = ctx.createLinearGradient(cx - 120, cy - 140, cx + 120, cy + 160);
  shieldGrad.addColorStop(0, palette.bgTop);
  shieldGrad.addColorStop(0.5, '#0B1222');
  shieldGrad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = shieldGrad;
  ctx.fill();

  ctx.lineWidth = 8;
  ctx.strokeStyle = borderGrad;
  ctx.stroke();
  ctx.restore();

  // 6. Sculpted Emblem Icon inside shield
  ctx.save();
  ctx.translate(cx, cy - 8);
  const metalGrad = ctx.createLinearGradient(-70, -80, 70, 80);
  metalGrad.addColorStop(0, palette.metalLight);
  metalGrad.addColorStop(0.5, palette.accent);
  metalGrad.addColorStop(1, palette.metalDark);
  ctx.fillStyle = metalGrad;
  ctx.strokeStyle = palette.metalLight;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (spec.emblemId === 'viking-helm') {
    // Sweeping Norse horns
    ctx.beginPath();
    ctx.moveTo(-48, -12);
    ctx.quadraticCurveTo(-92, -32, -82, -78);
    ctx.quadraticCurveTo(-66, -42, -38, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(48, -12);
    ctx.quadraticCurveTo(92, -32, 82, -78);
    ctx.quadraticCurveTo(66, -42, 38, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Domed helmet
    ctx.beginPath();
    ctx.arc(0, 6, 52, Math.PI, 0);
    ctx.lineTo(52, 46);
    ctx.lineTo(18, 30);
    ctx.lineTo(8, 62);
    ctx.lineTo(-8, 62);
    ctx.lineTo(-18, 30);
    ctx.lineTo(-52, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.emblemId === 'roman-crest') {
    // Imperial plume fan
    ctx.beginPath();
    ctx.arc(0, -18, 72, Math.PI * 1.12, Math.PI * 1.88);
    ctx.lineTo(42, -16);
    ctx.arc(0, -18, 42, Math.PI * 1.88, Math.PI * 1.12, true);
    ctx.closePath();
    ctx.fillStyle = palette.aura;
    ctx.fill();
    ctx.stroke();

    // Galea dome & cheek guards
    ctx.fillStyle = metalGrad;
    ctx.beginPath();
    ctx.arc(0, 12, 46, Math.PI, 0);
    ctx.lineTo(48, 56);
    ctx.lineTo(18, 48);
    ctx.lineTo(14, 18);
    ctx.lineTo(-14, 18);
    ctx.lineTo(-18, 48);
    ctx.lineTo(-48, 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.emblemId === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-64, 42);
    ctx.lineTo(-74, -26);
    ctx.lineTo(-32, 4);
    ctx.lineTo(0, -56);
    ctx.lineTo(32, 4);
    ctx.lineTo(74, -26);
    ctx.lineTo(64, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.emblemId === 'swords') {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.68);
      ctx.beginPath();
      ctx.moveTo(0, -78);
      ctx.lineTo(12, -52);
      ctx.lineTo(9, 28);
      ctx.lineTo(28, 28);
      ctx.lineTo(28, 40);
      ctx.lineTo(8, 40);
      ctx.lineTo(8, 70);
      ctx.lineTo(-8, 70);
      ctx.lineTo(-8, 40);
      ctx.lineTo(-28, 40);
      ctx.lineTo(-28, 28);
      ctx.lineTo(-9, 28);
      ctx.lineTo(-12, -52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (spec.emblemId === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(60, -48);
    ctx.lineTo(52, 22);
    ctx.lineTo(0, 74);
    ctx.lineTo(-52, 22);
    ctx.lineTo(-60, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(0, 56);
    ctx.moveTo(-40, -10);
    ctx.lineTo(40, -10);
    ctx.strokeStyle = palette.bgBottom;
    ctx.lineWidth = 6;
    ctx.stroke();
  } else {
    // 8-point radiant star
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? 74 : 30;
      const a = (i * Math.PI) / 8 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 7. Monogram & Title nameplate at bottom
  const monogram = (spec.monogram || '').trim().toUpperCase().slice(0, 4);
  const subtitle = (spec.subtitle || '').trim().slice(0, 24);

  if (monogram) {
    ctx.save();
    ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette.metalLight;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 12;
    ctx.fillText(monogram, cx, height * 0.78);
    ctx.restore();
  }

  if (subtitle) {
    ctx.save();
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette.accent;
    ctx.fillText(subtitle.toUpperCase(), cx, height * 0.875);
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}

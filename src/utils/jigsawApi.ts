import type {
  JigsawImage,
  JigsawMatchDetail,
  JigsawMatchStatus,
  JigsawMatchSummary,
  JigsawPlayer,
  JigsawRankingEntry,
  JigsawTheme,
} from './jigsawEngine';

const BASE = '/api/jigsaw';

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|png|webp)$/i;
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Erro na requisição (${res.status}).`);
  }
  return data;
}

export function validateImageFileClient(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME.has(file.type.toLowerCase()) && !ALLOWED_IMAGE_EXT_RE.test(file.name)) {
    return 'Formato inválido. Envie uma imagem JPG, JPEG, PNG ou WEBP.';
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return 'A imagem excede o limite de 5 MB.';
  }
  return null;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Não foi possível ler o arquivo de imagem.'));
      }
    };
    reader.onerror = () => reject(new Error('Erro ao ler arquivo selecionado.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Generates an optimized WebP/JPEG thumbnail data URL and also normalizes
 * oversized images (max 1600px on longest side) so up to 50x50 puzzles stay sharp and fast.
 */
export function prepareUploadImagePair(file: File): Promise<{
  imageDataUrl: string;
  thumbnailDataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        // 1. Original (capped at 1600px max dimension for snappy loading while staying razor sharp)
        const maxOrig = 1600;
        const origScale = Math.min(1, maxOrig / Math.max(img.naturalWidth, img.naturalHeight));
        const origW = Math.max(64, Math.round(img.naturalWidth * origScale));
        const origH = Math.max(64, Math.round(img.naturalHeight * origScale));
        const origCanvas = document.createElement('canvas');
        origCanvas.width = origW;
        origCanvas.height = origH;
        const origCtx = origCanvas.getContext('2d');
        if (!origCtx) throw new Error('Canvas indisponível.');
        origCtx.drawImage(img, 0, 0, origW, origH);

        const mime =
          file.type === 'image/png'
            ? 'image/png'
            : file.type === 'image/webp'
              ? 'image/webp'
              : 'image/jpeg';
        const imageDataUrl = origCanvas.toDataURL(mime, 0.9);

        // 2. Thumbnail (480px wide max)
        const maxThumb = 480;
        const thumbScale = Math.min(1, maxThumb / Math.max(img.naturalWidth, img.naturalHeight));
        const thumbW = Math.max(64, Math.round(img.naturalWidth * thumbScale));
        const thumbH = Math.max(64, Math.round(img.naturalHeight * thumbScale));
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = thumbW;
        thumbCanvas.height = thumbH;
        const thumbCtx = thumbCanvas.getContext('2d');
        if (!thumbCtx) throw new Error('Canvas indisponível.');
        thumbCtx.drawImage(img, 0, 0, thumbW, thumbH);
        const thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.82);

        URL.revokeObjectURL(objectUrl);
        resolve({ imageDataUrl, thumbnailDataUrl });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Não foi possível decodificar a imagem selecionada.'));
    };
    img.src = objectUrl;
  });
}

// ===== PLAYERS =====

export async function fetchJigsawPlayers(): Promise<JigsawPlayer[]> {
  const res = await fetch(`${BASE}/players`);
  const data = await parseJson<{ players: JigsawPlayer[] }>(res);
  return data.players;
}

export async function upsertJigsawPlayer(
  nome: string
): Promise<{ player: JigsawPlayer; players: JigsawPlayer[] }> {
  const res = await fetch(`${BASE}/players`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome }),
  });
  return parseJson<{ player: JigsawPlayer; players: JigsawPlayer[] }>(res);
}

// ===== IMAGES =====

export async function fetchJigsawImages(options?: {
  onlyActive?: boolean;
  theme?: string;
}): Promise<JigsawImage[]> {
  const params = new URLSearchParams();
  if (options?.onlyActive) params.set('active', '1');
  if (options?.theme) params.set('theme', options.theme);
  const qs = params.toString();
  const res = await fetch(`${BASE}/images${qs ? `?${qs}` : ''}`);
  const data = await parseJson<{ images: JigsawImage[] }>(res);
  return data.images;
}

export async function createJigsawImage(payload: {
  nome: string;
  tema: JigsawTheme;
  imageDataUrl: string;
  thumbnailDataUrl?: string;
  status?: 'ativo' | 'inativo';
}): Promise<{ image: JigsawImage; images: JigsawImage[] }> {
  const res = await fetch(`${BASE}/images`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<{ image: JigsawImage; images: JigsawImage[] }>(res);
}

export async function updateJigsawImage(
  id: number,
  payload: {
    nome: string;
    tema: JigsawTheme;
    status?: 'ativo' | 'inativo';
    imageDataUrl?: string;
    thumbnailDataUrl?: string;
  }
): Promise<{ image: JigsawImage; images: JigsawImage[] }> {
  const res = await fetch(`${BASE}/images/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<{ image: JigsawImage; images: JigsawImage[] }>(res);
}

export async function toggleJigsawImageStatus(
  id: number,
  status: 'ativo' | 'inativo'
): Promise<{ image: JigsawImage; images: JigsawImage[] }> {
  const res = await fetch(`${BASE}/images/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return parseJson<{ image: JigsawImage; images: JigsawImage[] }>(res);
}

export async function deleteJigsawImage(
  id: number
): Promise<{ ok: boolean; images: JigsawImage[] }> {
  const res = await fetch(`${BASE}/images/${id}`, { method: 'DELETE' });
  return parseJson<{ ok: boolean; images: JigsawImage[] }>(res);
}

// ===== MATCHES =====

export async function fetchResumableMatches(
  jogadorId?: number
): Promise<JigsawMatchSummary[]> {
  const qs = jogadorId ? `?jogadorId=${jogadorId}` : '';
  const res = await fetch(`${BASE}/matches/resumable${qs}`);
  const data = await parseJson<{ matches: JigsawMatchSummary[] }>(res);
  return data.matches;
}

export async function createJigsawMatch(payload: {
  jogadorId: number;
  imagemId: number;
  linhas: number;
  colunas: number;
}): Promise<JigsawMatchDetail> {
  const res = await fetch(`${BASE}/matches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ match: JigsawMatchDetail }>(res);
  return data.match;
}

export async function fetchJigsawMatch(matchId: number): Promise<JigsawMatchDetail> {
  const res = await fetch(`${BASE}/matches/${matchId}`);
  const data = await parseJson<{ match: JigsawMatchDetail }>(res);
  return data.match;
}

export async function recordJigsawPiecePlacement(
  matchId: number,
  row: number,
  col: number,
  tempoSegundos: number
): Promise<{
  placedCount: number;
  totalPecas: number;
  completed: boolean;
  rankingPosition: number | null;
  tempoSegundos: number;
}> {
  const res = await fetch(`${BASE}/matches/${matchId}/place`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ row, col, tempoSegundos }),
  });
  return parseJson(res);
}

export async function updateJigsawMatchStatus(
  matchId: number,
  payload: { tempoSegundos?: number; status?: JigsawMatchStatus }
): Promise<JigsawMatchSummary> {
  const res = await fetch(`${BASE}/matches/${matchId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ match: JigsawMatchSummary }>(res);
  return data.match;
}

// ===== RANKING =====

export interface RankingFilterQuery {
  imageId?: number;
  theme?: string;
  totalPieces?: number;
  difficulty?: string;
  playerName?: string;
}

export async function fetchJigsawRanking(
  filters: RankingFilterQuery = {}
): Promise<JigsawRankingEntry[]> {
  const params = new URLSearchParams();
  if (filters.imageId) params.set('imageId', String(filters.imageId));
  if (filters.theme) params.set('theme', filters.theme);
  if (filters.totalPieces) params.set('totalPieces', String(filters.totalPieces));
  if (filters.difficulty) params.set('difficulty', filters.difficulty);
  if (filters.playerName) params.set('playerName', filters.playerName);
  const qs = params.toString();
  const res = await fetch(`${BASE}/ranking${qs ? `?${qs}` : ''}`);
  const data = await parseJson<{ ranking: JigsawRankingEntry[] }>(res);
  return data.ranking;
}

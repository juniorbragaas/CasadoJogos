export type KnightPlayerProfileId = 'p1' | 'p2';

export interface KnightCustomCardRecord {
  cardNumber: number;
  name: string;
  imageUrl: string | null;
  updatedAt: string;
}

export interface KnightPlayerProfileRecord {
  playerId: KnightPlayerProfileId;
  name: string;
  avatarUrl: string | null;
  updatedAt: string;
}

export interface KnightCustomDeckSnapshot {
  cards: Record<number, KnightCustomCardRecord>;
  backImageUrl: string | null;
  players: Record<KnightPlayerProfileId, KnightPlayerProfileRecord>;
}

export function createDefaultKnightDeckSnapshot(): KnightCustomDeckSnapshot {
  return {
    cards: {},
    backImageUrl: null,
    players: {
      p1: {
        playerId: 'p1',
        name: 'Cavaleiro Viking',
        avatarUrl: null,
        updatedAt: '',
      },
      p2: {
        playerId: 'p2',
        name: 'Cavaleiro Romano',
        avatarUrl: null,
        updatedAt: '',
      },
    },
  };
}

export interface SaveKnightCardResponse extends KnightCustomDeckSnapshot {
  card: KnightCustomCardRecord;
}

export interface SaveKnightPlayerResponse extends KnightCustomDeckSnapshot {
  player: KnightPlayerProfileRecord;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : 'Erro ao comunicar com o servidor.';
    throw new Error(message);
  }
  return data as T;
}

export async function fetchKnightCustomDeck(): Promise<KnightCustomDeckSnapshot> {
  const res = await fetch('/api/knight-cards/cards');
  const raw = await parseJsonResponse<Partial<KnightCustomDeckSnapshot>>(res);
  const fallback = createDefaultKnightDeckSnapshot();
  return {
    cards: raw.cards ?? fallback.cards,
    backImageUrl: raw.backImageUrl ?? null,
    players: {
      p1: raw.players?.p1 ?? fallback.players.p1,
      p2: raw.players?.p2 ?? fallback.players.p2,
    },
  };
}

export async function saveKnightCustomCard(
  cardNumber: number,
  payload: { name?: string; imageUrl?: string | null }
): Promise<SaveKnightCardResponse> {
  const res = await fetch(`/api/knight-cards/cards/${cardNumber}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<SaveKnightCardResponse>(res);
}

export async function resetKnightCustomCard(
  cardNumber: number
): Promise<KnightCustomDeckSnapshot> {
  const res = await fetch(`/api/knight-cards/cards/${cardNumber}`, {
    method: 'DELETE',
  });
  return parseJsonResponse<KnightCustomDeckSnapshot>(res);
}

export async function saveKnightPlayerProfile(
  playerId: KnightPlayerProfileId,
  payload: { name?: string; avatarUrl?: string | null }
): Promise<SaveKnightPlayerResponse> {
  const res = await fetch(`/api/knight-cards/players/${playerId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<SaveKnightPlayerResponse>(res);
}

export async function resetKnightPlayerProfile(
  playerId: KnightPlayerProfileId
): Promise<KnightCustomDeckSnapshot> {
  const res = await fetch(`/api/knight-cards/players/${playerId}`, {
    method: 'DELETE',
  });
  return parseJsonResponse<KnightCustomDeckSnapshot>(res);
}

export async function saveKnightDeckBackImage(
  imageUrl: string | null
): Promise<KnightCustomDeckSnapshot> {
  const res = await fetch('/api/knight-cards/back', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageUrl }),
  });
  return parseJsonResponse<KnightCustomDeckSnapshot>(res);
}

export async function resetKnightDeckBackImage(): Promise<KnightCustomDeckSnapshot> {
  const res = await fetch('/api/knight-cards/back', {
    method: 'DELETE',
  });
  return parseJsonResponse<KnightCustomDeckSnapshot>(res);
}

const ALLOWED_FILE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

/**
 * Validates and compresses an uploaded image file client-side to a crisp,
 * lightweight base64 data URL (<= 640px max side) before saving to SQLite.
 */
export function compressUploadedCardImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_FILE_MIME_TYPES.has(file.type.toLowerCase())) {
      reject(
        new Error('Formato inválido. Envie uma imagem PNG, JPG, WEBP ou GIF.')
      );
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('Arquivo muito grande. Escolha uma imagem até 12 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Não foi possível ler a imagem selecionada.'));
        return;
      }

      // Preserve animated GIFs directly if within size limit
      if (file.type.toLowerCase() === 'image/gif' && rawDataUrl.length < 2_400_000) {
        resolve(rawDataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Imagem corrompida ou não suportada.'));
      img.onload = () => {
        const maxSide = 640;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width <= 0 || height <= 0) {
          reject(new Error('Dimensões da imagem inválidas.'));
          return;
        }

        if (width > maxSide || height > maxSide) {
          const scale = maxSide / Math.max(width, height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const outputMime =
          file.type.toLowerCase() === 'image/png' ? 'image/png' : 'image/jpeg';
        let compressed = canvas.toDataURL(outputMime, 0.86);

        // If PNG is still large, fall back to high-quality JPEG
        if (compressed.length > 1_800_000) {
          compressed = canvas.toDataURL('image/jpeg', 0.82);
        }
        resolve(compressed);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

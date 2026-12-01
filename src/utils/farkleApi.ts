import type {
  FarkleCombination,
  FarkleCustomCard,
  FarkleDieState,
  FarkleFaceValue,
  FarkleMatchState,
  FarklePlayerProfile,
} from './farkleEngine';

export interface FarkleMatchHistoryItem {
  id: string;
  status: 'active' | 'finished';
  roundLimit: number | null;
  startedAt: string;
  finishedAt: string | null;
  winnerNames: string[];
  isTie: boolean;
  topScore: number;
  totalRounds: number;
  participants: Array<{
    id: string;
    name: string;
    nickname: string;
    color: string;
    avatarUrl: string | null;
    score: number;
    roundsPlayed: number;
  }>;
  rollCount: number;
}

export interface FarkleRollResponse {
  match: FarkleMatchState;
  rolledDice: FarkleDieState[];
  detectedCombinations: FarkleCombination[];
  selectedCombinations: FarkleCombination[];
  pointsEarned: number;
  triggeredSixOnesPenalty: boolean;
  triggeredStraightSwap: boolean;
  penaltyPlayerName: string | null;
  swappedPlayerNames: [string, string] | null;
  players?: FarklePlayerProfile[];
  history?: FarkleMatchHistoryItem[];
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & T;

  if (!response.ok) {
    throw new Error(data.error ?? `Erro na requisição (${response.status}).`);
  }

  return data;
}

export async function fetchFarklePlayers(): Promise<FarklePlayerProfile[]> {
  const res = await apiRequest<{ players: FarklePlayerProfile[] }>(
    '/api/farkle/players'
  );
  return res.players;
}

export async function createFarklePlayer(payload: {
  name: string;
  nickname?: string;
  avatarUrl?: string | null;
  color?: string;
}): Promise<FarklePlayerProfile[]> {
  const res = await apiRequest<{ players: FarklePlayerProfile[] }>(
    '/api/farkle/players',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.players;
}

export async function updateFarklePlayer(
  id: string,
  payload: {
    name?: string;
    nickname?: string;
    avatarUrl?: string | null;
    color?: string;
  }
): Promise<FarklePlayerProfile[]> {
  const res = await apiRequest<{ players: FarklePlayerProfile[] }>(
    `/api/farkle/players/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return res.players;
}

export async function deleteFarklePlayer(
  id: string
): Promise<FarklePlayerProfile[]> {
  const res = await apiRequest<{ players: FarklePlayerProfile[] }>(
    `/api/farkle/players/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
  return res.players;
}

export async function reorderFarklePlayers(
  orderedIds: string[]
): Promise<FarklePlayerProfile[]> {
  const res = await apiRequest<{ players: FarklePlayerProfile[] }>(
    '/api/farkle/players-order',
    {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    }
  );
  return res.players;
}

export async function fetchFarkleCards(): Promise<FarkleCustomCard[]> {
  const res = await apiRequest<{ cards: FarkleCustomCard[] }>('/api/farkle/cards');
  return res.cards;
}

export async function saveFarkleCard(
  faceValue: FarkleFaceValue,
  payload: {
    name?: string;
    description?: string;
    imageUrl?: string | null;
  }
): Promise<FarkleCustomCard[]> {
  const res = await apiRequest<{ cards: FarkleCustomCard[] }>(
    `/api/farkle/cards/${faceValue}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return res.cards;
}

export async function clearFarkleCardImage(
  faceValue: FarkleFaceValue
): Promise<FarkleCustomCard[]> {
  const res = await apiRequest<{ cards: FarkleCustomCard[] }>(
    `/api/farkle/cards/${faceValue}/image`,
    {
      method: 'DELETE',
    }
  );
  return res.cards;
}

export async function fetchFarkleHistory(): Promise<FarkleMatchHistoryItem[]> {
  const res = await apiRequest<{ history: FarkleMatchHistoryItem[] }>(
    '/api/farkle/matches'
  );
  return res.history;
}

export async function fetchFarkleMatchDetail(
  matchId: string
): Promise<FarkleMatchState> {
  const res = await apiRequest<{ match: FarkleMatchState }>(
    `/api/farkle/matches/${encodeURIComponent(matchId)}`
  );
  return res.match;
}

export async function startFarkleMatch(payload: {
  playerIds?: string[];
  roundLimit: number | null;
}): Promise<FarkleMatchState> {
  const res = await apiRequest<{ match: FarkleMatchState }>(
    '/api/farkle/matches',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.match;
}

export async function rollFarkleDice(
  matchId: string
): Promise<FarkleRollResponse> {
  return apiRequest<FarkleRollResponse>(
    `/api/farkle/matches/${encodeURIComponent(matchId)}/roll`,
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );
}

export async function finishFarkleMatch(matchId: string): Promise<{
  match: FarkleMatchState;
  players: FarklePlayerProfile[];
  history: FarkleMatchHistoryItem[];
}> {
  return apiRequest<{
    match: FarkleMatchState;
    players: FarklePlayerProfile[];
    history: FarkleMatchHistoryItem[];
  }>(`/api/farkle/matches/${encodeURIComponent(matchId)}/finish`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function deleteFarkleMatchFromHistory(
  matchId: string
): Promise<FarkleMatchHistoryItem[]> {
  const res = await apiRequest<{ history: FarkleMatchHistoryItem[] }>(
    `/api/farkle/matches/${encodeURIComponent(matchId)}`,
    {
      method: 'DELETE',
    }
  );
  return res.history;
}

/**
 * Safely reads and downscales an uploaded image file to a crisp square/contained PNG or JPEG Data URL
 * so dice faces and player avatars stay lightweight, fast, and crisp.
 */
export function readAndResizeImageFile(
  file: File,
  maxDimension = 420
): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Envie uma imagem PNG, JPG, WEBP ou GIF.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem.'));
    reader.onload = () => {
      const rawUrl = String(reader.result ?? '');
      if (typeof Image === 'undefined') {
        resolve(rawUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível decodificar a imagem.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputMime, 0.88));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

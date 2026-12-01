import {
  MarineCharacterId,
  MarineRankingEntry,
  MarineWeaponId,
  sortMarineRankingEntries,
} from './marineRescueEngine';

const LOCAL_RANKING_FALLBACK_KEY = 'brinque_resgate_marinho_ranking_v1';

export interface SaveMarineRankingPayload {
  playerName: string;
  characterId: MarineCharacterId;
  weaponId: MarineWeaponId;
  score: number;
  durationSec: number;
  levelReached: number;
  animalsRescued: number;
  bubblesPopped: number;
  outcome: 'won' | 'lost';
}

export interface SaveMarineRankingResponse {
  entry: MarineRankingEntry;
  ranking: MarineRankingEntry[];
  rank: number;
}

function readLocalFallbackRanking(): MarineRankingEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_RANKING_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MarineRankingEntry[];
    return Array.isArray(parsed) ? sortMarineRankingEntries(parsed).slice(0, 20) : [];
  } catch {
    return [];
  }
}

function writeLocalFallbackRanking(entries: MarineRankingEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      LOCAL_RANKING_FALLBACK_KEY,
      JSON.stringify(sortMarineRankingEntries(entries).slice(0, 20))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchMarineRanking(
  limit = 20
): Promise<MarineRankingEntry[]> {
  try {
    const res = await fetch(`/api/marine-rescue/ranking?limit=${limit}`);
    if (!res.ok) throw new Error('Falha ao carregar ranking.');
    const data = (await res.json()) as { ranking?: MarineRankingEntry[] };
    const ranking = Array.isArray(data.ranking) ? data.ranking : [];
    writeLocalFallbackRanking(ranking);
    return ranking;
  } catch {
    return readLocalFallbackRanking().slice(0, limit);
  }
}

export async function saveMarineRankingScore(
  payload: SaveMarineRankingPayload
): Promise<SaveMarineRankingResponse> {
  try {
    const res = await fetch('/api/marine-rescue/ranking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Falha ao salvar pontuação.');
    const data = (await res.json()) as SaveMarineRankingResponse;
    if (Array.isArray(data.ranking)) {
      writeLocalFallbackRanking(data.ranking);
    }
    return data;
  } catch {
    const current = readLocalFallbackRanking();
    const entry: MarineRankingEntry = {
      id: Date.now(),
      ...payload,
      createdAt: new Date().toISOString(),
    };
    const next = sortMarineRankingEntries([...current, entry]).slice(0, 20);
    writeLocalFallbackRanking(next);
    const idx = next.findIndex((item) => item.id === entry.id);
    return {
      entry,
      ranking: next,
      rank: idx >= 0 ? idx + 1 : next.length,
    };
  }
}

export async function clearMarineRanking(): Promise<MarineRankingEntry[]> {
  try {
    const res = await fetch('/api/marine-rescue/ranking', {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Falha ao limpar ranking.');
  } catch {
    // Clear local fallback as well
  }
  writeLocalFallbackRanking([]);
  return [];
}

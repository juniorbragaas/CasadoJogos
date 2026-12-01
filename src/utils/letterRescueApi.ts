import type {
  LetterRescueAvatarId,
  LetterRescueEquipmentId,
  LetterRescueMatchRecord,
  LetterRescuePlayer,
  LetterRescueRankingSort,
  LetterRescueTheme,
  LetterRescueWord,
} from './letterRescueEngine';

export interface LetterRescueBootstrapData {
  players: LetterRescuePlayer[];
  themes: LetterRescueTheme[];
  words: LetterRescueWord[];
  ranking: LetterRescuePlayer[];
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || 'Erro ao comunicar com o servidor.');
  }
  return data;
}

export function fetchLetterRescueBootstrap(): Promise<LetterRescueBootstrapData> {
  return apiJson<LetterRescueBootstrapData>('/api/letter-rescue/bootstrap');
}

export function createLetterRescuePlayer(payload: {
  name: string;
  nickname: string;
  avatarId: LetterRescueAvatarId;
}): Promise<{ player: LetterRescuePlayer; players: LetterRescuePlayer[] }> {
  return apiJson('/api/letter-rescue/players', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateLetterRescuePlayer(
  id: number,
  payload: {
    name: string;
    nickname: string;
    avatarId: LetterRescueAvatarId;
  }
): Promise<{ player: LetterRescuePlayer; players: LetterRescuePlayer[] }> {
  return apiJson(`/api/letter-rescue/players/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteLetterRescuePlayer(
  id: number
): Promise<{ ok: boolean; players: LetterRescuePlayer[] }> {
  return apiJson(`/api/letter-rescue/players/${id}`, {
    method: 'DELETE',
  });
}

export function fetchLetterRescuePlayerHistory(
  playerId: number,
  limit = 30
): Promise<{ history: LetterRescueMatchRecord[] }> {
  return apiJson(
    `/api/letter-rescue/players/${playerId}/history?limit=${limit}`
  );
}

export function createLetterRescueTheme(
  name: string,
  iconKey = 'star'
): Promise<{ theme: LetterRescueTheme; themes: LetterRescueTheme[] }> {
  return apiJson('/api/letter-rescue/themes', {
    method: 'POST',
    body: JSON.stringify({ name, iconKey }),
  });
}

export function updateLetterRescueTheme(
  id: number,
  name: string
): Promise<{ theme: LetterRescueTheme; themes: LetterRescueTheme[] }> {
  return apiJson(`/api/letter-rescue/themes/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
}

export function deleteLetterRescueTheme(
  id: number
): Promise<{
  ok: boolean;
  themes: LetterRescueTheme[];
  words: LetterRescueWord[];
}> {
  return apiJson(`/api/letter-rescue/themes/${id}`, {
    method: 'DELETE',
  });
}

export function createLetterRescueWord(
  themeId: number,
  word: string
): Promise<{
  word: LetterRescueWord;
  words: LetterRescueWord[];
  themes: LetterRescueTheme[];
}> {
  return apiJson('/api/letter-rescue/words', {
    method: 'POST',
    body: JSON.stringify({ themeId, word }),
  });
}

export function updateLetterRescueWord(
  id: number,
  word: string
): Promise<{ word: LetterRescueWord; words: LetterRescueWord[] }> {
  return apiJson(`/api/letter-rescue/words/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ word }),
  });
}

export function deleteLetterRescueWord(
  id: number
): Promise<{
  ok: boolean;
  words: LetterRescueWord[];
  themes: LetterRescueTheme[];
}> {
  return apiJson(`/api/letter-rescue/words/${id}`, {
    method: 'DELETE',
  });
}

export function recordLetterRescueMatch(payload: {
  playerId: number;
  themeName: string;
  word: string;
  equipmentId: LetterRescueEquipmentId;
  avatarId: LetterRescueAvatarId;
  outcome: 'won' | 'lost';
  score: number;
  elapsedSec: number;
  lettersRescued: number;
  wordLength: number;
  errors: number;
  lostLetters: number;
}): Promise<{
  match: LetterRescueMatchRecord;
  player: LetterRescuePlayer;
  players: LetterRescuePlayer[];
  ranking: LetterRescuePlayer[];
}> {
  return apiJson('/api/letter-rescue/matches', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchLetterRescueRanking(
  sortBy: LetterRescueRankingSort
): Promise<{ ranking: LetterRescuePlayer[] }> {
  return apiJson(`/api/letter-rescue/ranking?sort=${sortBy}`);
}

import {
  DotsGameState,
  DotsRankingRecord,
  DotsSettings,
} from '../types/dotsTypes';
import { mergeDotsRankingRecords } from '../utils/dotsEngine';

const RANKING_STORAGE_KEY = 'brinque_dots_ranking_v1';
const SESSION_STORAGE_KEY = 'brinque_dots_session_v1';
const SETTINGS_STORAGE_KEY = 'brinque_dots_settings_v1';

export const DEFAULT_DOTS_SETTINGS: DotsSettings = {
  soundEnabled: true,
  animationsEnabled: true,
  volume: 0.75,
  themeId: 'estudio',
};

export function loadDotsSettings(): DotsSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_DOTS_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DOTS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<DotsSettings>;
    const validThemes = new Set(['estudio', 'noturno', 'arcade', 'madeira']);
    return {
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_DOTS_SETTINGS.soundEnabled,
      animationsEnabled:
        typeof parsed.animationsEnabled === 'boolean'
          ? parsed.animationsEnabled
          : DEFAULT_DOTS_SETTINGS.animationsEnabled,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_DOTS_SETTINGS.volume,
      themeId:
        typeof parsed.themeId === 'string' && validThemes.has(parsed.themeId)
          ? (parsed.themeId as DotsSettings['themeId'])
          : DEFAULT_DOTS_SETTINGS.themeId,
    };
  } catch {
    return { ...DEFAULT_DOTS_SETTINGS };
  }
}

export function saveDotsSettings(settings: DotsSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDotsRanking(): DotsRankingRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RANKING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: DotsRankingRecord[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.matchId === 'string' &&
        typeof item.playerName === 'string' &&
        typeof item.score === 'number'
      ) {
        valid.push(item as DotsRankingRecord);
      }
    }
    return mergeDotsRankingRecords([], valid);
  } catch {
    return [];
  }
}

export function saveDotsRankingRecords(
  incoming: readonly DotsRankingRecord[]
): DotsRankingRecord[] {
  const existing = loadDotsRanking();
  const merged = mergeDotsRankingRecords(existing, incoming).slice(0, 250);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RANKING_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors
    }
  }
  return merged;
}

export function clearDotsRanking(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RANKING_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadDotsActiveSession(): DotsGameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DotsGameState>;
    if (
      !parsed ||
      typeof parsed.matchId !== 'string' ||
      !parsed.board ||
      !Array.isArray(parsed.cells) ||
      !parsed.players ||
      parsed.status === 'finished'
    ) {
      return null;
    }
    return parsed as DotsGameState;
  } catch {
    return null;
  }
}

export function saveDotsActiveSession(state: DotsGameState | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!state || state.status === 'finished') {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

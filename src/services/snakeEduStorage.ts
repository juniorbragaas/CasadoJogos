import {
  SnakeMatchRecord,
  SnakePhraseItem,
  SnakePlayerProfile,
  SnakeSettings,
} from '../types/snakeEduTypes';
import {
  DEFAULT_SNAKE_PHRASES,
  DEFAULT_SNAKE_PROFILE,
  DEFAULT_SNAKE_SETTINGS,
} from '../utils/snakeEduCatalog';

const KEYS = {
  profile: 'brinque_snake_edu_profile_v1',
  settings: 'brinque_snake_edu_settings_v2',
  phrases: 'brinque_snake_edu_phrases_v1',
  history: 'brinque_snake_edu_history_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSnakeProfile(): SnakePlayerProfile {
  return {
    ...DEFAULT_SNAKE_PROFILE,
    ...safeRead<Partial<SnakePlayerProfile>>(KEYS.profile, {}),
  };
}

export function saveSnakeProfile(profile: SnakePlayerProfile): void {
  safeWrite(KEYS.profile, profile);
}

export function loadSnakeSettings(): SnakeSettings {
  return {
    ...DEFAULT_SNAKE_SETTINGS,
    ...safeRead<Partial<SnakeSettings>>(KEYS.settings, {}),
  };
}

export function saveSnakeSettings(settings: SnakeSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadSnakePhrases(): SnakePhraseItem[] {
  const stored = safeRead<SnakePhraseItem[] | null>(KEYS.phrases, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return DEFAULT_SNAKE_PHRASES.map((p) => ({ ...p }));
  }
  return stored;
}

export function saveSnakePhrases(phrases: SnakePhraseItem[]): void {
  safeWrite(KEYS.phrases, phrases);
}

export function loadSnakeHistory(): SnakeMatchRecord[] {
  return safeRead<SnakeMatchRecord[]>(KEYS.history, []);
}

export function saveSnakeHistory(records: SnakeMatchRecord[]): void {
  safeWrite(KEYS.history, records.slice(0, 120));
}

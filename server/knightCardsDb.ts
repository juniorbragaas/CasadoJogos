import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  getCardName,
  KNIGHT_DECK_SIZE,
} from '../src/utils/knightCardsEngine.ts';

const SAFE_IMAGE_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_DATA_URL_LENGTH = 2_800_000; // ~2 MB decoded
const MAX_CARD_NAME_LENGTH = 40;
const MAX_PLAYER_NAME_LENGTH = 28;

export type KnightPlayerProfileId = 'p1' | 'p2';
export type KnightAvatarPresetToken = 'preset:viking' | 'preset:roman';

export const DEFAULT_KNIGHT_PLAYER_NAMES: Record<KnightPlayerProfileId, string> = {
  p1: 'Cavaleiro Viking',
  p2: 'Cavaleiro Romano',
};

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

export function isValidKnightCardNumber(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= KNIGHT_DECK_SIZE
  );
}

export function isValidKnightPlayerId(
  value: unknown
): value is KnightPlayerProfileId {
  return value === 'p1' || value === 'p2';
}

export function sanitizeKnightCardName(
  input: unknown,
  cardNumber: number
): string {
  if (typeof input !== 'string') {
    throw new Error('Nome da carta inválido.');
  }
  const trimmed = input.trim().slice(0, MAX_CARD_NAME_LENGTH);
  if (trimmed.length === 0) {
    throw new Error('Informe um nome válido para a carta.');
  }
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (cleaned.length === 0) {
    return getCardName(cardNumber);
  }
  return cleaned;
}

export function sanitizeKnightPlayerName(
  input: unknown,
  playerId: KnightPlayerProfileId
): string {
  if (typeof input !== 'string') {
    throw new Error('Nome do jogador inválido.');
  }
  const trimmed = input.trim().slice(0, MAX_PLAYER_NAME_LENGTH);
  if (trimmed.length === 0) {
    throw new Error('Informe um nome válido para o jogador.');
  }
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (cleaned.length === 0) {
    return DEFAULT_KNIGHT_PLAYER_NAMES[playerId];
  }
  return cleaned;
}

export function sanitizeKnightImageDataUrl(input: unknown): string | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input !== 'string') {
    throw new Error('Formato de imagem inválido.');
  }
  const trimmed = input.trim();
  if (trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new Error('A imagem excede o limite máximo de 2 MB.');
  }
  if (!SAFE_IMAGE_DATA_URL_RE.test(trimmed)) {
    throw new Error(
      'Apenas imagens PNG, JPG, WEBP ou GIF em base64 são permitidas.'
    );
  }
  return trimmed;
}

export function sanitizeKnightPlayerAvatar(input: unknown): string | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input !== 'string') {
    throw new Error('Formato de avatar inválido.');
  }
  const trimmed = input.trim();
  if (trimmed === 'preset:viking' || trimmed === 'preset:roman') {
    return trimmed;
  }
  return sanitizeKnightImageDataUrl(trimmed);
}

export class KnightCardsRepository {
  private readonly db: DatabaseSync;

  constructor(dbPath?: string) {
    const resolvedPath =
      dbPath ?? path.resolve(process.cwd(), 'data', 'knight_cards.sqlite');

    if (resolvedPath !== ':memory:') {
      const dir = path.dirname(resolvedPath);
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new DatabaseSync(resolvedPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS knight_custom_cards (
        card_number INTEGER PRIMARY KEY CHECK (card_number BETWEEN 1 AND 100),
        name TEXT NOT NULL,
        image_url TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS knight_deck_settings (
        setting_key TEXT PRIMARY KEY,
        setting_value TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS knight_players (
        player_id TEXT PRIMARY KEY CHECK (player_id IN ('p1', 'p2')),
        name TEXT NOT NULL,
        avatar_url TEXT,
        updated_at TEXT NOT NULL
      );
    `);
  }

  getPlayersSnapshot(): Record<
    KnightPlayerProfileId,
    KnightPlayerProfileRecord
  > {
    const rows = this.db
      .prepare(`
        SELECT player_id, name, avatar_url, updated_at
        FROM knight_players
      `)
      .all() as Array<{
      player_id: KnightPlayerProfileId;
      name: string;
      avatar_url: string | null;
      updated_at: string;
    }>;

    const result: Record<KnightPlayerProfileId, KnightPlayerProfileRecord> = {
      p1: {
        playerId: 'p1',
        name: DEFAULT_KNIGHT_PLAYER_NAMES.p1,
        avatarUrl: null,
        updatedAt: '',
      },
      p2: {
        playerId: 'p2',
        name: DEFAULT_KNIGHT_PLAYER_NAMES.p2,
        avatarUrl: null,
        updatedAt: '',
      },
    };

    for (const row of rows) {
      if (isValidKnightPlayerId(row.player_id)) {
        result[row.player_id] = {
          playerId: row.player_id,
          name: row.name,
          avatarUrl: row.avatar_url,
          updatedAt: row.updated_at,
        };
      }
    }

    return result;
  }

  getDeckSnapshot(): KnightCustomDeckSnapshot {
    const rows = this.db
      .prepare(`
        SELECT card_number, name, image_url, updated_at
        FROM knight_custom_cards
        ORDER BY card_number ASC
      `)
      .all() as Array<{
      card_number: number;
      name: string;
      image_url: string | null;
      updated_at: string;
    }>;

    const cards: Record<number, KnightCustomCardRecord> = {};
    for (const row of rows) {
      cards[row.card_number] = {
        cardNumber: row.card_number,
        name: row.name,
        imageUrl: row.image_url,
        updatedAt: row.updated_at,
      };
    }

    const backRow = this.db
      .prepare(
        'SELECT setting_value FROM knight_deck_settings WHERE setting_key = ?'
      )
      .get('back_image_url') as { setting_value: string | null } | undefined;

    return {
      cards,
      backImageUrl: backRow?.setting_value ?? null,
      players: this.getPlayersSnapshot(),
    };
  }

  upsertCard(
    cardNumber: number,
    input: { name?: unknown; imageUrl?: unknown }
  ): KnightCustomCardRecord {
    if (!isValidKnightCardNumber(cardNumber)) {
      throw new Error('O número da carta deve ser um inteiro entre 1 e 100.');
    }

    const existing = this.db
      .prepare(
        'SELECT card_number, name, image_url, updated_at FROM knight_custom_cards WHERE card_number = ?'
      )
      .get(cardNumber) as
      | {
          card_number: number;
          name: string;
          image_url: string | null;
          updated_at: string;
        }
      | undefined;

    const name =
      input.name !== undefined
        ? sanitizeKnightCardName(input.name, cardNumber)
        : (existing?.name ?? getCardName(cardNumber));

    const imageUrl =
      input.imageUrl !== undefined
        ? sanitizeKnightImageDataUrl(input.imageUrl)
        : (existing?.image_url ?? null);

    const now = new Date().toISOString();

    this.db
      .prepare(`
        INSERT INTO knight_custom_cards (card_number, name, image_url, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(card_number) DO UPDATE SET
          name = excluded.name,
          image_url = excluded.image_url,
          updated_at = excluded.updated_at
      `)
      .run(cardNumber, name, imageUrl, now);

    return {
      cardNumber,
      name,
      imageUrl,
      updatedAt: now,
    };
  }

  resetCard(cardNumber: number): void {
    if (!isValidKnightCardNumber(cardNumber)) {
      throw new Error('O número da carta deve ser um inteiro entre 1 e 100.');
    }
    this.db
      .prepare('DELETE FROM knight_custom_cards WHERE card_number = ?')
      .run(cardNumber);
  }

  upsertPlayer(
    playerId: KnightPlayerProfileId,
    input: { name?: unknown; avatarUrl?: unknown }
  ): KnightPlayerProfileRecord {
    if (!isValidKnightPlayerId(playerId)) {
      throw new Error('Identificador de jogador inválido. Use p1 ou p2.');
    }

    const existing = this.db
      .prepare(
        'SELECT player_id, name, avatar_url, updated_at FROM knight_players WHERE player_id = ?'
      )
      .get(playerId) as
      | {
          player_id: KnightPlayerProfileId;
          name: string;
          avatar_url: string | null;
          updated_at: string;
        }
      | undefined;

    const name =
      input.name !== undefined
        ? sanitizeKnightPlayerName(input.name, playerId)
        : (existing?.name ?? DEFAULT_KNIGHT_PLAYER_NAMES[playerId]);

    const avatarUrl =
      input.avatarUrl !== undefined
        ? sanitizeKnightPlayerAvatar(input.avatarUrl)
        : (existing?.avatar_url ?? null);

    const now = new Date().toISOString();

    this.db
      .prepare(`
        INSERT INTO knight_players (player_id, name, avatar_url, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(player_id) DO UPDATE SET
          name = excluded.name,
          avatar_url = excluded.avatar_url,
          updated_at = excluded.updated_at
      `)
      .run(playerId, name, avatarUrl, now);

    return {
      playerId,
      name,
      avatarUrl,
      updatedAt: now,
    };
  }

  resetPlayer(playerId: KnightPlayerProfileId): void {
    if (!isValidKnightPlayerId(playerId)) {
      throw new Error('Identificador de jogador inválido. Use p1 ou p2.');
    }
    this.db
      .prepare('DELETE FROM knight_players WHERE player_id = ?')
      .run(playerId);
  }

  setDeckBackImage(imageUrlInput: unknown): string | null {
    const imageUrl = sanitizeKnightImageDataUrl(imageUrlInput);
    const now = new Date().toISOString();

    if (imageUrl === null) {
      this.db
        .prepare('DELETE FROM knight_deck_settings WHERE setting_key = ?')
        .run('back_image_url');
      return null;
    }

    this.db
      .prepare(`
        INSERT INTO knight_deck_settings (setting_key, setting_value, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(setting_key) DO UPDATE SET
          setting_value = excluded.setting_value,
          updated_at = excluded.updated_at
      `)
      .run('back_image_url', imageUrl, now);

    return imageUrl;
  }

  close(): void {
    this.db.close();
  }
}

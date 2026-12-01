import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_FARKLE_CUSTOM_CARDS,
  FARKLE_PLAYER_COLORS,
  FarkleCustomCard,
  FarkleFaceValue,
  FarkleMatchState,
  FarklePlayerProfile,
  getFarkleRankingSummary,
  isValidFaceValue,
} from '../src/utils/farkleEngine.ts';

const SAFE_IMAGE_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const SAFE_HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_IMAGE_DATA_URL_LENGTH = 2_800_000; // ~2 MB decoded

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

export function sanitizeImageDataUrl(input: unknown): string | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input !== 'string') {
    throw new Error('Formato de imagem inválido.');
  }
  const trimmed = input.trim();
  if (trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new Error('A imagem excede o limite máximo de 2 MB.');
  }
  if (!SAFE_IMAGE_DATA_URL_RE.test(trimmed)) {
    throw new Error('Apenas imagens PNG, JPG, WEBP ou GIF são permitidas.');
  }
  return trimmed;
}

export function sanitizeHexColor(input: unknown, fallbackIndex = 0): string {
  if (typeof input === 'string' && SAFE_HEX_COLOR_RE.test(input.trim())) {
    return input.trim().toUpperCase();
  }
  return FARKLE_PLAYER_COLORS[fallbackIndex % FARKLE_PLAYER_COLORS.length];
}

export function sanitizeShortText(
  input: unknown,
  maxLength: number,
  required = false,
  fieldLabel = 'Campo'
): string {
  const value = typeof input === 'string' ? input.trim().slice(0, maxLength) : '';
  if (required && value.length === 0) {
    throw new Error(`${fieldLabel} é obrigatório.`);
  }
  return value;
}

export class FarkleRepository {
  private readonly db: DatabaseSync;

  constructor(dbPath?: string) {
    const resolvedPath =
      dbPath ?? path.resolve(process.cwd(), 'data', 'farkle.sqlite');

    if (resolvedPath !== ':memory:') {
      const dir = path.dirname(resolvedPath);
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new DatabaseSync(resolvedPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
    this.seedDefaultsIfEmpty();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS farkle_players (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        nickname TEXT NOT NULL DEFAULT '',
        avatar_url TEXT,
        color TEXT NOT NULL,
        order_index INTEGER NOT NULL DEFAULT 0,
        total_score INTEGER NOT NULL DEFAULT 0,
        rounds_played INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS farkle_cards (
        face_value INTEGER PRIMARY KEY CHECK (face_value BETWEEN 1 AND 6),
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        image_url TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS farkle_matches (
        id TEXT PRIMARY KEY,
        status TEXT NOT NULL,
        round_limit INTEGER,
        state_json TEXT NOT NULL,
        started_at TEXT NOT NULL,
        finished_at TEXT,
        winner_names_json TEXT NOT NULL DEFAULT '[]',
        is_tie INTEGER NOT NULL DEFAULT 0,
        top_score INTEGER NOT NULL DEFAULT 0,
        total_rounds INTEGER NOT NULL DEFAULT 0,
        participants_json TEXT NOT NULL DEFAULT '[]',
        roll_count INTEGER NOT NULL DEFAULT 0
      );
    `);
  }

  private seedDefaultsIfEmpty(): void {
    const playerCountRow = this.db
      .prepare('SELECT COUNT(*) as cnt FROM farkle_players')
      .get() as { cnt: number };

    if (playerCountRow.cnt === 0) {
      const now = new Date().toISOString();
      const insertPlayer = this.db.prepare(`
        INSERT INTO farkle_players (id, name, nickname, avatar_url, color, order_index, total_score, rounds_played, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?)
      `);
      insertPlayer.run(
        'player-default-1',
        'Ana',
        'Estrategista',
        null,
        FARKLE_PLAYER_COLORS[0],
        0,
        now
      );
      insertPlayer.run(
        'player-default-2',
        'Bruno',
        'Sortudo',
        null,
        FARKLE_PLAYER_COLORS[1],
        1,
        now
      );
    }

    const now = new Date().toISOString();
    const insertCard = this.db.prepare(`
      INSERT OR IGNORE INTO farkle_cards (face_value, name, description, image_url, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const card of DEFAULT_FARKLE_CUSTOM_CARDS) {
      insertCard.run(card.faceValue, card.name, card.description, card.imageUrl, now);
    }
  }

  /* ============================ PLAYERS ============================ */

  listPlayers(): FarklePlayerProfile[] {
    const rows = this.db
      .prepare(`
        SELECT id, name, nickname, avatar_url, color, order_index, total_score, rounds_played, created_at
        FROM farkle_players
        ORDER BY order_index ASC, created_at ASC
      `)
      .all() as Array<{
      id: string;
      name: string;
      nickname: string;
      avatar_url: string | null;
      color: string;
      order_index: number;
      total_score: number;
      rounds_played: number;
      created_at: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      nickname: row.nickname,
      avatarUrl: row.avatar_url,
      color: row.color,
      orderIndex: row.order_index,
      totalScore: row.total_score,
      roundsPlayed: row.rounds_played,
      createdAt: row.created_at,
    }));
  }

  createPlayer(input: {
    name: unknown;
    nickname?: unknown;
    avatarUrl?: unknown;
    color?: unknown;
  }): FarklePlayerProfile {
    const name = sanitizeShortText(input.name, 40, true, 'Nome do jogador');
    const nickname = sanitizeShortText(input.nickname, 30, false);
    const avatarUrl = sanitizeImageDataUrl(input.avatarUrl);

    const maxOrderRow = this.db
      .prepare('SELECT COALESCE(MAX(order_index), -1) as max_ord FROM farkle_players')
      .get() as { max_ord: number };
    const nextOrder = maxOrderRow.max_ord + 1;
    const color = sanitizeHexColor(input.color, nextOrder);
    const id = `plr-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    this.db
      .prepare(`
        INSERT INTO farkle_players (id, name, nickname, avatar_url, color, order_index, total_score, rounds_played, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?)
      `)
      .run(id, name, nickname, avatarUrl, color, nextOrder, now);

    return {
      id,
      name,
      nickname,
      avatarUrl,
      color,
      orderIndex: nextOrder,
      totalScore: 0,
      roundsPlayed: 0,
      createdAt: now,
    };
  }

  updatePlayer(
    id: string,
    input: {
      name?: unknown;
      nickname?: unknown;
      avatarUrl?: unknown;
      color?: unknown;
    }
  ): FarklePlayerProfile {
    const existing = this.db
      .prepare('SELECT * FROM farkle_players WHERE id = ?')
      .get(id) as
      | {
          id: string;
          name: string;
          nickname: string;
          avatar_url: string | null;
          color: string;
          order_index: number;
          total_score: number;
          rounds_played: number;
          created_at: string;
        }
      | undefined;

    if (!existing) {
      throw new Error('Jogador não encontrado.');
    }

    const name =
      input.name !== undefined
        ? sanitizeShortText(input.name, 40, true, 'Nome do jogador')
        : existing.name;
    const nickname =
      input.nickname !== undefined
        ? sanitizeShortText(input.nickname, 30, false)
        : existing.nickname;
    const avatarUrl =
      input.avatarUrl !== undefined
        ? sanitizeImageDataUrl(input.avatarUrl)
        : existing.avatar_url;
    const color =
      input.color !== undefined
        ? sanitizeHexColor(input.color, existing.order_index)
        : existing.color;

    this.db
      .prepare(`
        UPDATE farkle_players
        SET name = ?, nickname = ?, avatar_url = ?, color = ?
        WHERE id = ?
      `)
      .run(name, nickname, avatarUrl, color, id);

    return {
      id: existing.id,
      name,
      nickname,
      avatarUrl,
      color,
      orderIndex: existing.order_index,
      totalScore: existing.total_score,
      roundsPlayed: existing.rounds_played,
      createdAt: existing.created_at,
    };
  }

  deletePlayer(id: string): void {
    const result = this.db
      .prepare('DELETE FROM farkle_players WHERE id = ?')
      .run(id);
    if (result.changes === 0) {
      throw new Error('Jogador não encontrado.');
    }
    this.normalizePlayerOrders();
  }

  reorderPlayers(orderedIds: readonly string[]): FarklePlayerProfile[] {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      throw new Error('Lista de ordem dos jogadores inválida.');
    }
    const existing = this.listPlayers();
    const existingIds = new Set(existing.map((p) => p.id));
    const filtered = orderedIds.filter(
      (id): id is string => typeof id === 'string' && existingIds.has(id)
    );

    const remaining = existing
      .map((p) => p.id)
      .filter((id) => !filtered.includes(id));
    const finalOrder = [...filtered, ...remaining];

    const stmt = this.db.prepare(
      'UPDATE farkle_players SET order_index = ? WHERE id = ?'
    );
    finalOrder.forEach((playerId, idx) => {
      stmt.run(idx, playerId);
    });

    return this.listPlayers();
  }

  private normalizePlayerOrders(): void {
    const players = this.listPlayers();
    const stmt = this.db.prepare(
      'UPDATE farkle_players SET order_index = ? WHERE id = ?'
    );
    players.forEach((p, idx) => {
      stmt.run(idx, p.id);
    });
  }

  /* ============================ CUSTOM CARDS (FACES 1..6) ============================ */

  listCards(): FarkleCustomCard[] {
    const rows = this.db
      .prepare(`
        SELECT face_value, name, description, image_url
        FROM farkle_cards
        ORDER BY face_value ASC
      `)
      .all() as Array<{
      face_value: number;
      name: string;
      description: string;
      image_url: string | null;
    }>;

    return rows.map((row) => ({
      faceValue: row.face_value as FarkleFaceValue,
      name: row.name,
      description: row.description,
      imageUrl: row.image_url,
    }));
  }

  upsertCard(
    faceValueRaw: number,
    input: { name?: unknown; description?: unknown; imageUrl?: unknown }
  ): FarkleCustomCard {
    if (!isValidFaceValue(faceValueRaw)) {
      throw new Error('Valor da face deve estar entre 1 e 6.');
    }

    const existing = this.db
      .prepare('SELECT face_value, name, description, image_url FROM farkle_cards WHERE face_value = ?')
      .get(faceValueRaw) as
      | {
          face_value: number;
          name: string;
          description: string;
          image_url: string | null;
        }
      | undefined;

    const fallbackName = `Carta ${faceValueRaw}`;
    const name =
      input.name !== undefined
        ? sanitizeShortText(input.name, 40, true, 'Nome da carta')
        : (existing?.name ?? fallbackName);
    const description =
      input.description !== undefined
        ? sanitizeShortText(input.description, 160, false)
        : (existing?.description ?? '');
    const imageUrl =
      input.imageUrl !== undefined
        ? sanitizeImageDataUrl(input.imageUrl)
        : (existing?.image_url ?? null);

    const now = new Date().toISOString();
    this.db
      .prepare(`
        INSERT INTO farkle_cards (face_value, name, description, image_url, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(face_value) DO UPDATE SET
          name = excluded.name,
          description = excluded.description,
          image_url = excluded.image_url,
          updated_at = excluded.updated_at
      `)
      .run(faceValueRaw, name, description, imageUrl, now);

    return {
      faceValue: faceValueRaw,
      name,
      description,
      imageUrl,
    };
  }

  clearCardImage(faceValueRaw: number): FarkleCustomCard {
    if (!isValidFaceValue(faceValueRaw)) {
      throw new Error('Valor da face deve estar entre 1 e 6.');
    }
    const defaultCard = DEFAULT_FARKLE_CUSTOM_CARDS.find(
      (c) => c.faceValue === faceValueRaw
    )!;
    const now = new Date().toISOString();
    this.db
      .prepare(`
        UPDATE farkle_cards
        SET name = ?, description = ?, image_url = NULL, updated_at = ?
        WHERE face_value = ?
      `)
      .run(defaultCard.name, defaultCard.description, now, faceValueRaw);

    return { ...defaultCard };
  }

  /* ============================ MATCHES & HISTORY ============================ */

  saveMatch(match: FarkleMatchState, creditPlayersIfNewlyFinished = false): void {
    const existingRow = this.db
      .prepare('SELECT status FROM farkle_matches WHERE id = ?')
      .get(match.id) as { status: string } | undefined;
    const wasFinished = existingRow?.status === 'finished';

    const summary = getFarkleRankingSummary(match.players);
    const winnerNames = summary.winners.map((w) => w.name);
    const totalRounds = Math.max(
      0,
      ...match.players.map((p) => p.roundsPlayed)
    );
    const participantsSummary = summary.ranking.map((p) => ({
      id: p.id,
      name: p.name,
      nickname: p.nickname,
      color: p.color,
      avatarUrl: p.avatarUrl,
      score: p.score,
      roundsPlayed: p.roundsPlayed,
    }));

    this.db
      .prepare(`
        INSERT INTO farkle_matches (
          id, status, round_limit, state_json, started_at, finished_at,
          winner_names_json, is_tie, top_score, total_rounds, participants_json, roll_count
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          status = excluded.status,
          round_limit = excluded.round_limit,
          state_json = excluded.state_json,
          finished_at = excluded.finished_at,
          winner_names_json = excluded.winner_names_json,
          is_tie = excluded.is_tie,
          top_score = excluded.top_score,
          total_rounds = excluded.total_rounds,
          participants_json = excluded.participants_json,
          roll_count = excluded.roll_count
      `)
      .run(
        match.id,
        match.status,
        match.roundLimit,
        JSON.stringify(match),
        match.startedAt,
        match.finishedAt,
        JSON.stringify(winnerNames),
        summary.isTie ? 1 : 0,
        summary.topScore,
        totalRounds,
        JSON.stringify(participantsSummary),
        match.rollHistory.length
      );

    // Credit persistent player career totals once when a match transitions into 'finished'
    if (creditPlayersIfNewlyFinished && match.status === 'finished' && !wasFinished) {
      const updateStats = this.db.prepare(`
        UPDATE farkle_players
        SET total_score = total_score + ?,
            rounds_played = rounds_played + ?
        WHERE id = ?
      `);
      for (const mp of match.players) {
        updateStats.run(mp.score, mp.roundsPlayed, mp.id);
      }
    }
  }

  getMatchById(id: string): FarkleMatchState | null {
    const row = this.db
      .prepare('SELECT state_json FROM farkle_matches WHERE id = ?')
      .get(id) as { state_json: string } | undefined;
    if (!row) return null;
    return JSON.parse(row.state_json) as FarkleMatchState;
  }

  listMatchHistory(limit = 50): FarkleMatchHistoryItem[] {
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
    const rows = this.db
      .prepare(`
        SELECT id, status, round_limit, started_at, finished_at,
               winner_names_json, is_tie, top_score, total_rounds, participants_json, roll_count
        FROM farkle_matches
        WHERE status = 'finished'
        ORDER BY COALESCE(finished_at, started_at) DESC
        LIMIT ?
      `)
      .all(safeLimit) as Array<{
      id: string;
      status: 'active' | 'finished';
      round_limit: number | null;
      started_at: string;
      finished_at: string | null;
      winner_names_json: string;
      is_tie: number;
      top_score: number;
      total_rounds: number;
      participants_json: string;
      roll_count: number;
    }>;

    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      roundLimit: r.round_limit,
      startedAt: r.started_at,
      finishedAt: r.finished_at,
      winnerNames: JSON.parse(r.winner_names_json) as string[],
      isTie: r.is_tie === 1,
      topScore: r.top_score,
      totalRounds: r.total_rounds,
      participants: JSON.parse(r.participants_json),
      rollCount: r.roll_count,
    }));
  }

  deleteMatch(id: string): void {
    this.db.prepare('DELETE FROM farkle_matches WHERE id = ?').run(id);
  }

  close(): void {
    this.db.close();
  }
}

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_THEMES_AND_WORDS,
  LETTER_RESCUE_AVATARS,
  LETTER_RESCUE_EQUIPMENTS,
  LetterRescueAvatarId,
  LetterRescueEquipmentId,
  LetterRescueMatchRecord,
  LetterRescuePlayer,
  LetterRescueRankingSort,
  LetterRescueTheme,
  LetterRescueWord,
  sanitizeRescueWord,
  sortLetterRescueRanking,
} from '../src/utils/letterRescueEngine.ts';

const VALID_AVATAR_IDS = new Set<string>(LETTER_RESCUE_AVATARS.map((a) => a.id));
const VALID_EQUIPMENT_IDS = new Set<string>(
  LETTER_RESCUE_EQUIPMENTS.map((e) => e.id)
);
const VALID_ICON_KEYS = new Set<string>(['paw', 'palette', 'apple', 'box', 'star', 'book']);

function sanitizeLabel(input: unknown, field: string, maxLen: number): string {
  if (typeof input !== 'string') {
    throw new Error(`${field} inválido.`);
  }
  const cleaned = input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
  if (cleaned.length === 0) {
    throw new Error(`Informe ${field.toLowerCase()}.`);
  }
  return cleaned;
}

function sanitizeOptionalNickname(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 24);
}

function parsePositiveId(input: unknown, label = 'ID'): number {
  const num = Number(input);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`${label} inválido.`);
  }
  return num;
}

function parseNonNegativeInt(input: unknown, label: string, max = 1_000_000): number {
  const num = Number(input);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${label} inválido.`);
  }
  return Math.min(max, Math.floor(num));
}

function parseElapsedSeconds(input: unknown): number {
  const num = Number(input);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error('Tempo da partida inválido.');
  }
  return Math.round(Math.min(40, Math.max(0, num)) * 10) / 10;
}

export interface CreatePlayerInput {
  name: unknown;
  nickname?: unknown;
  avatarId: unknown;
}

export interface RecordMatchInput {
  playerId: unknown;
  themeName: unknown;
  word: unknown;
  equipmentId: unknown;
  avatarId: unknown;
  outcome: unknown;
  score: unknown;
  elapsedSec: unknown;
  lettersRescued: unknown;
  wordLength: unknown;
  errors: unknown;
  lostLetters: unknown;
}

export class LetterRescueRepository {
  private readonly db: DatabaseSync;

  constructor(dbPath?: string) {
    const resolvedPath =
      dbPath ?? path.resolve(process.cwd(), 'data', 'letter_rescue.sqlite');

    if (resolvedPath !== ':memory:') {
      fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    }

    this.db = new DatabaseSync(resolvedPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
    this.seedDefaultsIfEmpty();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS lr_players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        nickname TEXT NOT NULL DEFAULT '',
        avatar_id TEXT NOT NULL,
        total_score INTEGER NOT NULL DEFAULT 0 CHECK (total_score >= 0),
        matches_played INTEGER NOT NULL DEFAULT 0 CHECK (matches_played >= 0),
        words_completed INTEGER NOT NULL DEFAULT 0 CHECK (words_completed >= 0),
        total_correct INTEGER NOT NULL DEFAULT 0 CHECK (total_correct >= 0),
        total_errors INTEGER NOT NULL DEFAULT 0 CHECK (total_errors >= 0),
        best_time_sec REAL NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS lr_themes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        icon_key TEXT NOT NULL DEFAULT 'star',
        is_default INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS lr_words (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        theme_id INTEGER NOT NULL,
        word TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(theme_id, word),
        FOREIGN KEY (theme_id) REFERENCES lr_themes(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS lr_matches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_id INTEGER NOT NULL,
        theme_name TEXT NOT NULL,
        word TEXT NOT NULL,
        equipment_id TEXT NOT NULL,
        avatar_id TEXT NOT NULL,
        outcome TEXT NOT NULL CHECK (outcome IN ('won', 'lost')),
        score INTEGER NOT NULL CHECK (score >= 0),
        elapsed_sec REAL NOT NULL CHECK (elapsed_sec >= 0),
        letters_rescued INTEGER NOT NULL CHECK (letters_rescued >= 0),
        word_length INTEGER NOT NULL CHECK (word_length >= 1),
        errors INTEGER NOT NULL CHECK (errors >= 0),
        lost_letters INTEGER NOT NULL CHECK (lost_letters >= 0),
        created_at TEXT NOT NULL,
        FOREIGN KEY (player_id) REFERENCES lr_players(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_lr_matches_player
        ON lr_matches (player_id, created_at DESC);
    `);
  }

  private seedDefaultsIfEmpty(): void {
    const now = new Date().toISOString();

    const themeCount = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM lr_themes').get() as {
        cnt: number;
      }
    ).cnt;

    if (themeCount === 0) {
      const insertTheme = this.db.prepare(
        'INSERT INTO lr_themes (name, icon_key, is_default, created_at) VALUES (?, ?, 1, ?)'
      );
      const insertWord = this.db.prepare(
        'INSERT OR IGNORE INTO lr_words (theme_id, word, created_at) VALUES (?, ?, ?)'
      );
      for (const theme of DEFAULT_THEMES_AND_WORDS) {
        const res = insertTheme.run(theme.name, theme.iconKey, now);
        const themeId = Number(res.lastInsertRowid);
        for (const word of theme.words) {
          insertWord.run(themeId, word, now);
        }
      }
    }

    const playerCount = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM lr_players').get() as {
        cnt: number;
      }
    ).cnt;

    if (playerCount === 0) {
      const insertPlayer = this.db.prepare(
        `INSERT INTO lr_players (name, nickname, avatar_id, created_at) VALUES (?, ?, ?, ?)`
      );
      insertPlayer.run('Sofia', 'Cap. Sofia', 'leao', now);
      insertPlayer.run('Lucas', 'Flash', 'raposa', now);
    }
  }

  private mapPlayer(row: Record<string, unknown>): LetterRescuePlayer {
    const rawAvatar = String(row.avatar_id ?? 'leao');
    return {
      id: Number(row.id),
      name: String(row.name),
      nickname: String(row.nickname ?? ''),
      avatarId: VALID_AVATAR_IDS.has(rawAvatar)
        ? (rawAvatar as LetterRescueAvatarId)
        : 'leao',
      totalScore: Number(row.total_score ?? 0),
      matchesPlayed: Number(row.matches_played ?? 0),
      wordsCompleted: Number(row.words_completed ?? 0),
      totalCorrect: Number(row.total_correct ?? 0),
      totalErrors: Number(row.total_errors ?? 0),
      bestTimeSec:
        row.best_time_sec === null || row.best_time_sec === undefined
          ? null
          : Number(row.best_time_sec),
      createdAt: String(row.created_at),
    };
  }

  listPlayers(): LetterRescuePlayer[] {
    const rows = this.db
      .prepare('SELECT * FROM lr_players ORDER BY id ASC')
      .all() as Record<string, unknown>[];
    return rows.map((r) => this.mapPlayer(r));
  }

  getPlayer(id: number): LetterRescuePlayer | null {
    const row = this.db
      .prepare('SELECT * FROM lr_players WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapPlayer(row) : null;
  }

  createPlayer(input: CreatePlayerInput): LetterRescuePlayer {
    const name = sanitizeLabel(input.name, 'Nome do jogador', 32);
    const nickname = sanitizeOptionalNickname(input.nickname);
    const avatarId =
      typeof input.avatarId === 'string' && VALID_AVATAR_IDS.has(input.avatarId)
        ? (input.avatarId as LetterRescueAvatarId)
        : 'leao';
    const createdAt = new Date().toISOString();

    const res = this.db
      .prepare(
        `INSERT INTO lr_players (name, nickname, avatar_id, created_at) VALUES (?, ?, ?, ?)`
      )
      .run(name, nickname, avatarId, createdAt);

    const created = this.getPlayer(Number(res.lastInsertRowid));
    if (!created) throw new Error('Falha ao cadastrar jogador.');
    return created;
  }

  updatePlayer(idRaw: unknown, input: CreatePlayerInput): LetterRescuePlayer {
    const id = parsePositiveId(idRaw, 'ID do jogador');
    const existing = this.getPlayer(id);
    if (!existing) {
      throw new Error('Jogador não encontrado.');
    }

    const name = sanitizeLabel(input.name, 'Nome do jogador', 32);
    const nickname = sanitizeOptionalNickname(input.nickname);
    const avatarId =
      typeof input.avatarId === 'string' && VALID_AVATAR_IDS.has(input.avatarId)
        ? (input.avatarId as LetterRescueAvatarId)
        : existing.avatarId;

    this.db
      .prepare(
        'UPDATE lr_players SET name = ?, nickname = ?, avatar_id = ? WHERE id = ?'
      )
      .run(name, nickname, avatarId, id);

    const updated = this.getPlayer(id);
    if (!updated) throw new Error('Falha ao atualizar jogador.');
    return updated;
  }

  deletePlayer(idRaw: unknown): void {
    const id = parsePositiveId(idRaw, 'ID do jogador');
    const res = this.db.prepare('DELETE FROM lr_players WHERE id = ?').run(id);
    if (res.changes === 0) {
      throw new Error('Jogador não encontrado.');
    }
  }

  listThemes(): LetterRescueTheme[] {
    const rows = this.db
      .prepare(`
        SELECT
          t.id,
          t.name,
          t.icon_key,
          t.is_default,
          t.created_at,
          COUNT(w.id) as word_count
        FROM lr_themes t
        LEFT JOIN lr_words w ON w.theme_id = t.id
        GROUP BY t.id
        ORDER BY t.is_default DESC, t.id ASC
      `)
      .all() as Record<string, unknown>[];

    return rows.map((row) => ({
      id: Number(row.id),
      name: String(row.name),
      iconKey: String(row.icon_key ?? 'star'),
      isDefault: Number(row.is_default) === 1,
      wordCount: Number(row.word_count ?? 0),
      createdAt: String(row.created_at),
    }));
  }

  createTheme(nameRaw: unknown, iconKeyRaw?: unknown): LetterRescueTheme {
    const name = sanitizeLabel(nameRaw, 'Nome do tema', 28).toUpperCase();
    const iconKey =
      typeof iconKeyRaw === 'string' && VALID_ICON_KEYS.has(iconKeyRaw)
        ? iconKeyRaw
        : 'star';
    const createdAt = new Date().toISOString();

    try {
      const res = this.db
        .prepare(
          'INSERT INTO lr_themes (name, icon_key, is_default, created_at) VALUES (?, ?, 0, ?)'
        )
        .run(name, iconKey, createdAt);
      return {
        id: Number(res.lastInsertRowid),
        name,
        iconKey,
        isDefault: false,
        wordCount: 0,
        createdAt,
      };
    } catch {
      throw new Error('Já existe um tema com este nome.');
    }
  }

  updateTheme(idRaw: unknown, nameRaw: unknown): LetterRescueTheme {
    const id = parsePositiveId(idRaw, 'ID do tema');
    const name = sanitizeLabel(nameRaw, 'Nome do tema', 28).toUpperCase();
    try {
      const res = this.db
        .prepare('UPDATE lr_themes SET name = ? WHERE id = ?')
        .run(name, id);
      if (res.changes === 0) {
        throw new Error('Tema não encontrado.');
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'Tema não encontrado.') {
        throw err;
      }
      throw new Error('Já existe outro tema com este nome.');
    }
    const found = this.listThemes().find((t) => t.id === id);
    if (!found) throw new Error('Tema não encontrado.');
    return found;
  }

  deleteTheme(idRaw: unknown): void {
    const id = parsePositiveId(idRaw, 'ID do tema');
    const res = this.db.prepare('DELETE FROM lr_themes WHERE id = ?').run(id);
    if (res.changes === 0) {
      throw new Error('Tema não encontrado.');
    }
  }

  listWords(themeId?: number): LetterRescueWord[] {
    const rows =
      typeof themeId === 'number' && Number.isInteger(themeId) && themeId > 0
        ? (this.db
            .prepare(
              'SELECT id, theme_id, word, created_at FROM lr_words WHERE theme_id = ? ORDER BY word ASC'
            )
            .all(themeId) as Record<string, unknown>[])
        : (this.db
            .prepare(
              'SELECT id, theme_id, word, created_at FROM lr_words ORDER BY theme_id ASC, word ASC'
            )
            .all() as Record<string, unknown>[]);

    return rows.map((row) => ({
      id: Number(row.id),
      themeId: Number(row.theme_id),
      word: String(row.word),
      createdAt: String(row.created_at),
    }));
  }

  createWord(themeIdRaw: unknown, wordRaw: unknown): LetterRescueWord {
    const themeId = parsePositiveId(themeIdRaw, 'Tema');
    if (typeof wordRaw !== 'string') {
      throw new Error('Palavra inválida.');
    }
    const validated = sanitizeRescueWord(wordRaw);
    if (!validated.valid) {
      throw new Error(validated.error ?? 'Palavra inválida.');
    }
    const themeExists = this.db
      .prepare('SELECT id FROM lr_themes WHERE id = ?')
      .get(themeId);
    if (!themeExists) {
      throw new Error('Tema selecionado não encontrado.');
    }

    const createdAt = new Date().toISOString();
    try {
      const res = this.db
        .prepare(
          'INSERT INTO lr_words (theme_id, word, created_at) VALUES (?, ?, ?)'
        )
        .run(themeId, validated.word, createdAt);
      return {
        id: Number(res.lastInsertRowid),
        themeId,
        word: validated.word,
        createdAt,
      };
    } catch {
      throw new Error('Esta palavra já existe neste tema.');
    }
  }

  updateWord(idRaw: unknown, wordRaw: unknown): LetterRescueWord {
    const id = parsePositiveId(idRaw, 'ID da palavra');
    if (typeof wordRaw !== 'string') {
      throw new Error('Palavra inválida.');
    }
    const validated = sanitizeRescueWord(wordRaw);
    if (!validated.valid) {
      throw new Error(validated.error ?? 'Palavra inválida.');
    }

    try {
      const res = this.db
        .prepare('UPDATE lr_words SET word = ? WHERE id = ?')
        .run(validated.word, id);
      if (res.changes === 0) {
        throw new Error('Palavra não encontrada.');
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'Palavra não encontrada.') {
        throw err;
      }
      throw new Error('Esta palavra já existe neste tema.');
    }

    const row = this.db
      .prepare('SELECT id, theme_id, word, created_at FROM lr_words WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    if (!row) throw new Error('Palavra não encontrada.');
    return {
      id: Number(row.id),
      themeId: Number(row.theme_id),
      word: String(row.word),
      createdAt: String(row.created_at),
    };
  }

  deleteWord(idRaw: unknown): void {
    const id = parsePositiveId(idRaw, 'ID da palavra');
    const res = this.db.prepare('DELETE FROM lr_words WHERE id = ?').run(id);
    if (res.changes === 0) {
      throw new Error('Palavra não encontrada.');
    }
  }

  recordMatch(input: RecordMatchInput): {
    match: LetterRescueMatchRecord;
    player: LetterRescuePlayer;
  } {
    const playerId = parsePositiveId(input.playerId, 'Jogador');
    const existing = this.getPlayer(playerId);
    if (!existing) {
      throw new Error('Jogador não encontrado.');
    }

    const themeName = sanitizeLabel(input.themeName, 'Tema', 32).toUpperCase();
    const wordVal = sanitizeRescueWord(String(input.word ?? ''));
    if (!wordVal.valid) {
      throw new Error(wordVal.error ?? 'Palavra inválida.');
    }

    const equipmentId: LetterRescueEquipmentId =
      typeof input.equipmentId === 'string' &&
      VALID_EQUIPMENT_IDS.has(input.equipmentId)
        ? (input.equipmentId as LetterRescueEquipmentId)
        : 'garra';

    const avatarId: LetterRescueAvatarId =
      typeof input.avatarId === 'string' && VALID_AVATAR_IDS.has(input.avatarId)
        ? (input.avatarId as LetterRescueAvatarId)
        : existing.avatarId;

    const outcome: 'won' | 'lost' = input.outcome === 'won' ? 'won' : 'lost';
    const score = parseNonNegativeInt(input.score, 'Pontuação', 100_000);
    const elapsedSec = parseElapsedSeconds(input.elapsedSec);
    const wordLength = Math.max(
      1,
      parseNonNegativeInt(input.wordLength, 'Tamanho da palavra', 32)
    );
    const lettersRescued = Math.min(
      wordLength,
      parseNonNegativeInt(input.lettersRescued, 'Letras resgatadas', 32)
    );
    const errors = parseNonNegativeInt(input.errors, 'Erros', 500);
    const lostLetters = parseNonNegativeInt(
      input.lostLetters,
      'Letras perdidas',
      500
    );
    const createdAt = new Date().toISOString();

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const insertMatch = this.db
        .prepare(`
          INSERT INTO lr_matches (
            player_id,
            theme_name,
            word,
            equipment_id,
            avatar_id,
            outcome,
            score,
            elapsed_sec,
            letters_rescued,
            word_length,
            errors,
            lost_letters,
            created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          playerId,
          themeName,
          wordVal.word,
          equipmentId,
          avatarId,
          outcome,
          score,
          elapsedSec,
          lettersRescued,
          wordLength,
          errors,
          lostLetters,
          createdAt
        );

      const nextBestTime =
        outcome === 'won'
          ? existing.bestTimeSec === null
            ? elapsedSec
            : Math.min(existing.bestTimeSec, elapsedSec)
          : existing.bestTimeSec;

      this.db
        .prepare(`
          UPDATE lr_players
          SET
            avatar_id = ?,
            total_score = total_score + ?,
            matches_played = matches_played + 1,
            words_completed = words_completed + ?,
            total_correct = total_correct + ?,
            total_errors = total_errors + ?,
            best_time_sec = ?
          WHERE id = ?
        `)
        .run(
          avatarId,
          score,
          outcome === 'won' ? 1 : 0,
          lettersRescued,
          errors,
          nextBestTime,
          playerId
        );

      this.db.exec('COMMIT');

      const updatedPlayer = this.getPlayer(playerId)!;
      const match: LetterRescueMatchRecord = {
        id: Number(insertMatch.lastInsertRowid),
        playerId,
        playerName: updatedPlayer.name,
        playerAvatarId: updatedPlayer.avatarId,
        themeName,
        word: wordVal.word,
        equipmentId,
        avatarId,
        outcome,
        score,
        elapsedSec,
        lettersRescued,
        wordLength,
        errors,
        lostLetters,
        createdAt,
      };

      return { match, player: updatedPlayer };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  getRanking(sortBy: LetterRescueRankingSort = 'score'): LetterRescuePlayer[] {
    const players = this.listPlayers();
    return sortLetterRescueRanking(players, sortBy);
  }

  getPlayerHistory(playerIdRaw: unknown, limit = 30): LetterRescueMatchRecord[] {
    const playerId = parsePositiveId(playerIdRaw, 'Jogador');
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const rows = this.db
      .prepare(`
        SELECT
          m.*,
          p.name as player_name,
          p.avatar_id as player_avatar_id
        FROM lr_matches m
        INNER JOIN lr_players p ON p.id = m.player_id
        WHERE m.player_id = ?
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT ?
      `)
      .all(playerId, safeLimit) as Record<string, unknown>[];

    return rows.map((row) => ({
      id: Number(row.id),
      playerId: Number(row.player_id),
      playerName: String(row.player_name ?? ''),
      playerAvatarId: VALID_AVATAR_IDS.has(String(row.player_avatar_id))
        ? (String(row.player_avatar_id) as LetterRescueAvatarId)
        : 'leao',
      themeName: String(row.theme_name),
      word: String(row.word),
      equipmentId: VALID_EQUIPMENT_IDS.has(String(row.equipment_id))
        ? (String(row.equipment_id) as LetterRescueEquipmentId)
        : 'garra',
      avatarId: VALID_AVATAR_IDS.has(String(row.avatar_id))
        ? (String(row.avatar_id) as LetterRescueAvatarId)
        : 'leao',
      outcome: row.outcome === 'won' ? 'won' : 'lost',
      score: Number(row.score),
      elapsedSec: Number(row.elapsed_sec),
      lettersRescued: Number(row.letters_rescued),
      wordLength: Number(row.word_length),
      errors: Number(row.errors),
      lostLetters: Number(row.lost_letters),
      createdAt: String(row.created_at),
    }));
  }

  close(): void {
    this.db.close();
  }
}

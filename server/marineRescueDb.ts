import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  MARINE_CHARACTERS,
  MARINE_MAX_LEVEL,
  MARINE_WEAPONS,
  MarineCharacterId,
  MarineRankingEntry,
  MarineWeaponId,
} from '../src/utils/marineRescueEngine.ts';

const MAX_PLAYER_NAME_LENGTH = 28;
const VALID_CHARACTER_IDS = new Set<string>(MARINE_CHARACTERS.map((c) => c.id));
const VALID_WEAPON_IDS = new Set<string>(MARINE_WEAPONS.map((w) => w.id));

export interface CreateMarineRankingInput {
  playerName: unknown;
  characterId: unknown;
  weaponId: unknown;
  score: unknown;
  durationSec: unknown;
  levelReached: unknown;
  animalsRescued: unknown;
  bubblesPopped: unknown;
  outcome: unknown;
}

export function sanitizeMarinePlayerName(input: unknown): string {
  if (typeof input !== 'string') {
    throw new Error('Nome do jogador inválido.');
  }
  const cleaned = input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, MAX_PLAYER_NAME_LENGTH);
  if (cleaned.length === 0) {
    throw new Error('Informe o nome do jogador.');
  }
  return cleaned;
}

function parseNonNegativeInt(
  value: unknown,
  fieldLabel: string,
  max = 1_000_000
): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${fieldLabel} inválido.`);
  }
  return Math.min(max, Math.floor(num));
}

export class MarineRescueRepository {
  private readonly db: DatabaseSync;

  constructor(dbPath?: string) {
    const resolvedPath =
      dbPath ?? path.resolve(process.cwd(), 'data', 'marine_rescue.sqlite');

    if (resolvedPath !== ':memory:') {
      const dir = path.dirname(resolvedPath);
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new DatabaseSync(resolvedPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS marine_rescue_ranking (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_name TEXT NOT NULL,
        character_id TEXT NOT NULL,
        weapon_id TEXT NOT NULL,
        score INTEGER NOT NULL CHECK (score >= 0),
        duration_sec INTEGER NOT NULL CHECK (duration_sec >= 0),
        level_reached INTEGER NOT NULL CHECK (level_reached BETWEEN 1 AND 10),
        animals_rescued INTEGER NOT NULL CHECK (animals_rescued >= 0),
        bubbles_popped INTEGER NOT NULL CHECK (bubbles_popped >= 0),
        outcome TEXT NOT NULL CHECK (outcome IN ('won', 'lost')),
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_marine_ranking_sort
        ON marine_rescue_ranking (score DESC, duration_sec ASC, animals_rescued DESC, created_at DESC);
    `);
  }

  listRanking(limit = 20): MarineRankingEntry[] {
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const rows = this.db
      .prepare(`
        SELECT
          id,
          player_name,
          character_id,
          weapon_id,
          score,
          duration_sec,
          level_reached,
          animals_rescued,
          bubbles_popped,
          outcome,
          created_at
        FROM marine_rescue_ranking
        ORDER BY score DESC, duration_sec ASC, animals_rescued DESC, created_at DESC
        LIMIT ?
      `)
      .all(safeLimit) as Array<{
      id: number;
      player_name: string;
      character_id: MarineCharacterId;
      weapon_id: MarineWeaponId;
      score: number;
      duration_sec: number;
      level_reached: number;
      animals_rescued: number;
      bubbles_popped: number;
      outcome: 'won' | 'lost';
      created_at: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      playerName: row.player_name,
      characterId: VALID_CHARACTER_IDS.has(row.character_id)
        ? row.character_id
        : 'mergulhador',
      weaponId: VALID_WEAPON_IDS.has(row.weapon_id) ? row.weapon_id : 'water',
      score: row.score,
      durationSec: row.duration_sec,
      levelReached: row.level_reached,
      animalsRescued: row.animals_rescued,
      bubblesPopped: row.bubbles_popped,
      outcome: row.outcome === 'won' ? 'won' : 'lost',
      createdAt: row.created_at,
    }));
  }

  recordMatch(input: CreateMarineRankingInput): {
    entry: MarineRankingEntry;
    ranking: MarineRankingEntry[];
    rank: number;
  } {
    const playerName = sanitizeMarinePlayerName(input.playerName);

    const characterId: MarineCharacterId =
      typeof input.characterId === 'string' &&
      VALID_CHARACTER_IDS.has(input.characterId)
        ? (input.characterId as MarineCharacterId)
        : 'mergulhador';

    const weaponId: MarineWeaponId =
      typeof input.weaponId === 'string' && VALID_WEAPON_IDS.has(input.weaponId)
        ? (input.weaponId as MarineWeaponId)
        : 'water';

    const score = parseNonNegativeInt(input.score, 'Pontuação', 100_000);
    const durationSec = parseNonNegativeInt(
      input.durationSec,
      'Tempo de jogo',
      86_400
    );
    const levelReached = Math.max(
      1,
      Math.min(
        MARINE_MAX_LEVEL,
        parseNonNegativeInt(input.levelReached, 'Nível', MARINE_MAX_LEVEL)
      )
    );
    const animalsRescued = parseNonNegativeInt(
      input.animalsRescued,
      'Animais resgatados',
      10_000
    );
    const bubblesPopped = parseNonNegativeInt(
      input.bubblesPopped,
      'Bolhas estouradas',
      10_000
    );
    const outcome: 'won' | 'lost' = input.outcome === 'won' ? 'won' : 'lost';
    const createdAt = new Date().toISOString();

    const insertResult = this.db
      .prepare(`
        INSERT INTO marine_rescue_ranking (
          player_name,
          character_id,
          weapon_id,
          score,
          duration_sec,
          level_reached,
          animals_rescued,
          bubbles_popped,
          outcome,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        playerName,
        characterId,
        weaponId,
        score,
        durationSec,
        levelReached,
        animalsRescued,
        bubblesPopped,
        outcome,
        createdAt
      );

    const id = Number(insertResult.lastInsertRowid);
    const entry: MarineRankingEntry = {
      id,
      playerName,
      characterId,
      weaponId,
      score,
      durationSec,
      levelReached,
      animalsRescued,
      bubblesPopped,
      outcome,
      createdAt,
    };

    const ranking = this.listRanking(20);
    const rankIdx = ranking.findIndex((item) => item.id === id);
    const rank = rankIdx >= 0 ? rankIdx + 1 : ranking.length + 1;

    return { entry, ranking, rank };
  }

  clearRanking(): void {
    this.db.prepare('DELETE FROM marine_rescue_ranking').run();
  }

  close(): void {
    this.db.close();
  }
}

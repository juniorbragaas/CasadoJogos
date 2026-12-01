import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  clampGridDimension,
  computeDifficultyLabel,
  createShuffledPieces,
  DEFAULT_JIGSAW_DEMO_IMAGES,
  JIGSAW_THEMES,
  JigsawDifficulty,
  JigsawImage,
  JigsawMatchDetail,
  JigsawMatchStatus,
  JigsawMatchSummary,
  JigsawPieceState,
  JigsawPlayer,
  JigsawRankingEntry,
  JigsawTheme,
  makePieceId,
} from '../src/utils/jigsawEngine.ts';

const VALID_THEMES = new Set<string>(JIGSAW_THEMES);
const MAX_ORIGINAL_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_THUMBNAIL_BYTES = 600 * 1024; // 600 KB
const ALLOWED_DATA_URL_REGEX =
  /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i;
const SAFE_UPLOAD_FILENAME_REGEX = /^[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i;

function sanitizeText(input: unknown, label: string, maxLen: number): string {
  if (typeof input !== 'string') {
    throw new Error(`${label} inválido.`);
  }
  const cleaned = input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
  if (cleaned.length === 0) {
    throw new Error(`Informe ${label.toLowerCase()}.`);
  }
  return cleaned;
}

function parsePositiveId(input: unknown, label = 'ID'): number {
  const num = Number(input);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`${label} inválido.`);
  }
  return num;
}

function parseTheme(input: unknown): JigsawTheme {
  if (typeof input !== 'string') {
    throw new Error('Selecione um tema válido.');
  }
  const trimmed = input.trim();
  if (!VALID_THEMES.has(trimmed)) {
    throw new Error('Tema selecionado não é permitido.');
  }
  return trimmed as JigsawTheme;
}

function parseImageStatus(input: unknown): 'ativo' | 'inativo' {
  return input === 'inativo' ? 'inativo' : 'ativo';
}

function parseElapsedSeconds(input: unknown): number {
  const num = Number(input);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error('Tempo de partida inválido.');
  }
  return Math.min(86400 * 7, Math.floor(num));
}

function detectImageMagicBytes(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export function validateAndDecodeImageDataUrl(
  dataUrl: unknown,
  maxBytes = MAX_ORIGINAL_BYTES
): { buffer: Buffer; ext: 'jpg' | 'png' | 'webp' } {
  if (typeof dataUrl !== 'string') {
    throw new Error('Arquivo de imagem obrigatório (JPG, JPEG, PNG ou WEBP).');
  }
  const match = ALLOWED_DATA_URL_REGEX.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Formato de imagem não suportado. Use JPG, JPEG, PNG ou WEBP.');
  }
  const base64Body = match[2];
  const approxBytes = Math.ceil((base64Body.length * 3) / 4);
  if (approxBytes > maxBytes) {
    throw new Error(
      `Imagem muito grande. O limite máximo é ${Math.round(maxBytes / (1024 * 1024))} MB.`
    );
  }
  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    throw new Error('Tamanho da imagem inválido.');
  }
  const detectedExt = detectImageMagicBytes(buffer);
  if (!detectedExt) {
    throw new Error('Conteúdo do arquivo não corresponde a uma imagem JPG, PNG ou WEBP válida.');
  }
  return { buffer, ext: detectedExt };
}

export interface CreateJigsawImageInput {
  nome: unknown;
  tema: unknown;
  imageDataUrl: unknown;
  thumbnailDataUrl?: unknown;
  status?: unknown;
}

export interface UpdateJigsawImageInput {
  nome: unknown;
  tema: unknown;
  status?: unknown;
  imageDataUrl?: unknown;
  thumbnailDataUrl?: unknown;
}

export interface CreateJigsawMatchInput {
  jogadorId: unknown;
  imagemId: unknown;
  linhas: unknown;
  colunas: unknown;
  seed?: unknown;
}

export interface JigsawRankingFilters {
  imageId?: number;
  theme?: string;
  totalPieces?: number;
  difficulty?: string;
  playerName?: string;
  limit?: number;
}

export class JigsawRepository {
  private readonly db: DatabaseSync;
  public readonly uploadsDir: string;
  private readonly persistFiles: boolean;

  constructor(options?: { dbPath?: string; uploadsDir?: string }) {
    const resolvedDbPath =
      options?.dbPath ?? path.resolve(process.cwd(), 'data', 'jigsaw_puzzle.sqlite');
    this.uploadsDir = path.resolve(
      options?.uploadsDir ?? path.resolve(process.cwd(), 'data', 'puzzle_uploads')
    );
    this.persistFiles = resolvedDbPath !== ':memory:' || Boolean(options?.uploadsDir);

    if (resolvedDbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(resolvedDbPath), { recursive: true });
    }
    if (this.persistFiles) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }

    this.db = new DatabaseSync(resolvedDbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
    this.seedDefaultsIfEmpty();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS jogadores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        data_cadastro TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS imagens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        tema TEXT NOT NULL,
        caminho_imagem TEXT NOT NULL,
        caminho_miniatura TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
        data_cadastro TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS partidas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        jogador_id INTEGER NOT NULL,
        imagem_id INTEGER NOT NULL,
        linhas INTEGER NOT NULL CHECK (linhas >= 4 AND linhas <= 50),
        colunas INTEGER NOT NULL CHECK (colunas >= 4 AND colunas <= 50),
        total_pecas INTEGER NOT NULL CHECK (total_pecas >= 16 AND total_pecas <= 2500),
        dificuldade TEXT NOT NULL DEFAULT 'Fácil',
        seed INTEGER NOT NULL DEFAULT 1,
        tempo_segundos INTEGER NOT NULL DEFAULT 0 CHECK (tempo_segundos >= 0),
        data_inicio TEXT NOT NULL,
        data_conclusao TEXT NULL,
        status TEXT NOT NULL DEFAULT 'em_andamento'
          CHECK (status IN ('em_andamento', 'pausada', 'concluida', 'abandonada')),
        FOREIGN KEY (jogador_id) REFERENCES jogadores(id) ON DELETE CASCADE,
        FOREIGN KEY (imagem_id) REFERENCES imagens(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS pecas_partida (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        partida_id INTEGER NOT NULL,
        linha_original INTEGER NOT NULL CHECK (linha_original >= 0),
        coluna_original INTEGER NOT NULL CHECK (coluna_original >= 0),
        posicao_embaralhada INTEGER NOT NULL CHECK (posicao_embaralhada >= 0),
        status_encaixe INTEGER NOT NULL DEFAULT 0 CHECK (status_encaixe IN (0, 1)),
        FOREIGN KEY (partida_id) REFERENCES partidas(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_partidas_status_tempo
        ON partidas (status, tempo_segundos ASC, data_conclusao ASC);

      CREATE INDEX IF NOT EXISTS idx_partidas_jogador
        ON partidas (jogador_id, status, data_inicio DESC);

      CREATE UNIQUE INDEX IF NOT EXISTS idx_pecas_partida_pos
        ON pecas_partida (partida_id, linha_original, coluna_original);

      CREATE INDEX IF NOT EXISTS idx_pecas_partida_ordem
        ON pecas_partida (partida_id, posicao_embaralhada ASC);
    `);
  }

  private seedDefaultsIfEmpty(): void {
    const now = new Date().toISOString();

    const imageCount = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM imagens').get() as { cnt: number }
    ).cnt;

    if (imageCount === 0) {
      const insertImg = this.db.prepare(`
        INSERT INTO imagens (nome, tema, caminho_imagem, caminho_miniatura, status, data_cadastro)
        VALUES (?, ?, ?, ?, 'ativo', ?)
      `);
      for (const img of DEFAULT_JIGSAW_DEMO_IMAGES) {
        insertImg.run(img.nome, img.tema, img.caminhoImagem, img.caminhoMiniatura, now);
      }
    }

    const playerCount = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM jogadores').get() as { cnt: number }
    ).cnt;

    if (playerCount === 0) {
      const insertPlayer = this.db.prepare(
        'INSERT INTO jogadores (nome, data_cadastro) VALUES (?, ?)'
      );
      insertPlayer.run('Ana Clara', now);
      insertPlayer.run('Pedro Henrique', now);
    }
  }

  private saveUploadFile(buffer: Buffer, ext: 'jpg' | 'png' | 'webp'): string {
    const filename = `${crypto.randomUUID()}.${ext}`;
    const resolved = path.resolve(this.uploadsDir, filename);
    if (!resolved.startsWith(this.uploadsDir + path.sep)) {
      throw new Error('Caminho de arquivo inválido.');
    }
    fs.mkdirSync(this.uploadsDir, { recursive: true });
    fs.writeFileSync(resolved, buffer);
    return `/api/jigsaw/uploads/${filename}`;
  }

  private removeUploadFileIfOwned(publicPath: string): void {
    const prefix = '/api/jigsaw/uploads/';
    if (!publicPath.startsWith(prefix)) return;
    const filename = publicPath.slice(prefix.length);
    if (!SAFE_UPLOAD_FILENAME_REGEX.test(filename)) return;
    const resolved = path.resolve(this.uploadsDir, filename);
    if (!resolved.startsWith(this.uploadsDir + path.sep)) return;
    if (fs.existsSync(resolved)) {
      try {
        fs.unlinkSync(resolved);
      } catch {
        // Ignore cleanup race errors
      }
    }
  }

  public resolveSafeUploadPath(filename: string): string | null {
    if (!SAFE_UPLOAD_FILENAME_REGEX.test(filename)) return null;
    const resolved = path.resolve(this.uploadsDir, filename);
    if (!resolved.startsWith(this.uploadsDir + path.sep)) return null;
    if (!fs.existsSync(resolved)) return null;
    return resolved;
  }

  // ===== PLAYERS (jogadores) =====

  private mapPlayer(row: Record<string, unknown>): JigsawPlayer {
    return {
      id: Number(row.id),
      nome: String(row.nome),
      dataCadastro: String(row.data_cadastro),
    };
  }

  listPlayers(): JigsawPlayer[] {
    const rows = this.db
      .prepare('SELECT * FROM jogadores ORDER BY id ASC')
      .all() as Record<string, unknown>[];
    return rows.map((r) => this.mapPlayer(r));
  }

  getPlayer(id: number): JigsawPlayer | null {
    const row = this.db
      .prepare('SELECT * FROM jogadores WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapPlayer(row) : null;
  }

  findOrCreatePlayerByName(nomeRaw: unknown): JigsawPlayer {
    const nome = sanitizeText(nomeRaw, 'Nome do jogador', 40);
    const existing = this.db
      .prepare('SELECT * FROM jogadores WHERE LOWER(nome) = LOWER(?) LIMIT 1')
      .get(nome) as Record<string, unknown> | undefined;
    if (existing) {
      return this.mapPlayer(existing);
    }
    const now = new Date().toISOString();
    const res = this.db
      .prepare('INSERT INTO jogadores (nome, data_cadastro) VALUES (?, ?)')
      .run(nome, now);
    const created = this.getPlayer(Number(res.lastInsertRowid));
    if (!created) throw new Error('Falha ao cadastrar jogador.');
    return created;
  }

  deletePlayer(idRaw: unknown): void {
    const id = parsePositiveId(idRaw, 'ID do jogador');
    const res = this.db.prepare('DELETE FROM jogadores WHERE id = ?').run(id);
    if (res.changes === 0) {
      throw new Error('Jogador não encontrado.');
    }
  }

  // ===== IMAGES (imagens) =====

  private mapImage(row: Record<string, unknown>): JigsawImage {
    const rawTheme = String(row.tema ?? 'Outros');
    return {
      id: Number(row.id),
      nome: String(row.nome),
      tema: VALID_THEMES.has(rawTheme) ? (rawTheme as JigsawTheme) : 'Outros',
      caminhoImagem: String(row.caminho_imagem),
      caminhoMiniatura: String(row.caminho_miniatura),
      status: row.status === 'inativo' ? 'inativo' : 'ativo',
      dataCadastro: String(row.data_cadastro),
    };
  }

  listImages(options?: { onlyActive?: boolean; theme?: string }): JigsawImage[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (options?.onlyActive) {
      clauses.push("status = 'ativo'");
    }
    if (options?.theme && VALID_THEMES.has(options.theme)) {
      clauses.push('tema = ?');
      params.push(options.theme);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM imagens ${where} ORDER BY id DESC`)
      .all(...params) as Record<string, unknown>[];
    return rows.map((r) => this.mapImage(r));
  }

  getImage(id: number): JigsawImage | null {
    const row = this.db
      .prepare('SELECT * FROM imagens WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapImage(row) : null;
  }

  createImage(input: CreateJigsawImageInput): JigsawImage {
    const nome = sanitizeText(input.nome, 'Nome da imagem', 64);
    const tema = parseTheme(input.tema);
    const status = parseImageStatus(input.status);
    const decodedOriginal = validateAndDecodeImageDataUrl(
      input.imageDataUrl,
      MAX_ORIGINAL_BYTES
    );

    const caminhoImagem = this.saveUploadFile(
      decodedOriginal.buffer,
      decodedOriginal.ext
    );

    let caminhoMiniatura = caminhoImagem;
    if (
      typeof input.thumbnailDataUrl === 'string' &&
      input.thumbnailDataUrl.trim().length > 0
    ) {
      const decodedThumb = validateAndDecodeImageDataUrl(
        input.thumbnailDataUrl,
        MAX_THUMBNAIL_BYTES
      );
      caminhoMiniatura = this.saveUploadFile(decodedThumb.buffer, decodedThumb.ext);
    }

    const now = new Date().toISOString();
    const res = this.db
      .prepare(`
        INSERT INTO imagens (nome, tema, caminho_imagem, caminho_miniatura, status, data_cadastro)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(nome, tema, caminhoImagem, caminhoMiniatura, status, now);

    const created = this.getImage(Number(res.lastInsertRowid));
    if (!created) throw new Error('Falha ao salvar imagem.');
    return created;
  }

  updateImage(idRaw: unknown, input: UpdateJigsawImageInput): JigsawImage {
    const id = parsePositiveId(idRaw, 'ID da imagem');
    const existing = this.getImage(id);
    if (!existing) {
      throw new Error('Imagem não encontrada.');
    }

    const nome = sanitizeText(input.nome, 'Nome da imagem', 64);
    const tema = parseTheme(input.tema);
    const status =
      input.status !== undefined ? parseImageStatus(input.status) : existing.status;

    let caminhoImagem = existing.caminhoImagem;
    let caminhoMiniatura = existing.caminhoMiniatura;

    if (
      typeof input.imageDataUrl === 'string' &&
      input.imageDataUrl.trim().length > 0
    ) {
      const decodedOriginal = validateAndDecodeImageDataUrl(
        input.imageDataUrl,
        MAX_ORIGINAL_BYTES
      );
      const nextImg = this.saveUploadFile(
        decodedOriginal.buffer,
        decodedOriginal.ext
      );
      let nextThumb = nextImg;
      if (
        typeof input.thumbnailDataUrl === 'string' &&
        input.thumbnailDataUrl.trim().length > 0
      ) {
        const decodedThumb = validateAndDecodeImageDataUrl(
          input.thumbnailDataUrl,
          MAX_THUMBNAIL_BYTES
        );
        nextThumb = this.saveUploadFile(decodedThumb.buffer, decodedThumb.ext);
      }

      // Clean up old uploaded files if replaced
      if (existing.caminhoImagem !== nextImg) {
        this.removeUploadFileIfOwned(existing.caminhoImagem);
      }
      if (
        existing.caminhoMiniatura !== existing.caminhoImagem &&
        existing.caminhoMiniatura !== nextThumb
      ) {
        this.removeUploadFileIfOwned(existing.caminhoMiniatura);
      }

      caminhoImagem = nextImg;
      caminhoMiniatura = nextThumb;
    }

    this.db
      .prepare(`
        UPDATE imagens
        SET nome = ?, tema = ?, caminho_imagem = ?, caminho_miniatura = ?, status = ?
        WHERE id = ?
      `)
      .run(nome, tema, caminhoImagem, caminhoMiniatura, status, id);

    const updated = this.getImage(id);
    if (!updated) throw new Error('Falha ao atualizar imagem.');
    return updated;
  }

  toggleImageStatus(idRaw: unknown, statusRaw: unknown): JigsawImage {
    const id = parsePositiveId(idRaw, 'ID da imagem');
    const existing = this.getImage(id);
    if (!existing) throw new Error('Imagem não encontrada.');
    const nextStatus = parseImageStatus(statusRaw);
    this.db.prepare('UPDATE imagens SET status = ? WHERE id = ?').run(nextStatus, id);
    return this.getImage(id)!;
  }

  deleteImage(idRaw: unknown): void {
    const id = parsePositiveId(idRaw, 'ID da imagem');
    const existing = this.getImage(id);
    if (!existing) throw new Error('Imagem não encontrada.');
    this.db.prepare('DELETE FROM imagens WHERE id = ?').run(id);
    this.removeUploadFileIfOwned(existing.caminhoImagem);
    if (existing.caminhoMiniatura !== existing.caminhoImagem) {
      this.removeUploadFileIfOwned(existing.caminhoMiniatura);
    }
  }

  // ===== MATCHES (partidas & pecas_partida) =====

  private mapMatchSummary(row: Record<string, unknown>): JigsawMatchSummary {
    const rawTheme = String(row.imagem_tema ?? 'Outros');
    const rawStatus = String(row.status ?? 'em_andamento');
    const status: JigsawMatchStatus =
      rawStatus === 'pausada' ||
      rawStatus === 'concluida' ||
      rawStatus === 'abandonada'
        ? rawStatus
        : 'em_andamento';

    return {
      id: Number(row.id),
      jogadorId: Number(row.jogador_id),
      jogadorNome: String(row.jogador_nome ?? ''),
      imagemId: Number(row.imagem_id),
      imagemNome: String(row.imagem_nome ?? ''),
      imagemTema: VALID_THEMES.has(rawTheme) ? (rawTheme as JigsawTheme) : 'Outros',
      caminhoImagem: String(row.caminho_imagem ?? ''),
      caminhoMiniatura: String(row.caminho_miniatura ?? ''),
      linhas: Number(row.linhas),
      colunas: Number(row.colunas),
      totalPecas: Number(row.total_pecas),
      dificuldade: String(row.dificuldade ?? 'Personalizado') as JigsawDifficulty,
      seed: Number(row.seed ?? 1),
      tempoSegundos: Number(row.tempo_segundos ?? 0),
      pecasEncaixadas: Number(row.pecas_encaixadas ?? 0),
      dataInicio: String(row.data_inicio),
      dataConclusao: row.data_conclusao ? String(row.data_conclusao) : null,
      status,
    };
  }

  createMatch(input: CreateJigsawMatchInput): JigsawMatchDetail {
    const jogadorId = parsePositiveId(input.jogadorId, 'Jogador');
    const imagemId = parsePositiveId(input.imagemId, 'Imagem');
    const player = this.getPlayer(jogadorId);
    if (!player) throw new Error('Jogador não encontrado.');
    const image = this.getImage(imagemId);
    if (!image) throw new Error('Imagem não encontrada.');
    if (image.status !== 'ativo') {
      throw new Error('A imagem selecionada está inativa.');
    }

    const linhas = clampGridDimension(Number(input.linhas));
    const colunas = clampGridDimension(Number(input.colunas));
    const totalPecas = linhas * colunas;
    const dificuldade = computeDifficultyLabel(linhas, colunas);
    const seed =
      Number.isInteger(Number(input.seed)) && Number(input.seed) > 0
        ? Number(input.seed)
        : crypto.randomInt(1, 2_000_000_000);
    const dataInicio = new Date().toISOString();
    const shuffledPieces = createShuffledPieces(linhas, colunas);

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const res = this.db
        .prepare(`
          INSERT INTO partidas (
            jogador_id,
            imagem_id,
            linhas,
            colunas,
            total_pecas,
            dificuldade,
            seed,
            tempo_segundos,
            data_inicio,
            data_conclusao,
            status
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, NULL, 'em_andamento')
        `)
        .run(
          jogadorId,
          imagemId,
          linhas,
          colunas,
          totalPecas,
          dificuldade,
          seed,
          dataInicio
        );

      const partidaId = Number(res.lastInsertRowid);
      const insertPiece = this.db.prepare(`
        INSERT INTO pecas_partida (
          partida_id,
          linha_original,
          coluna_original,
          posicao_embaralhada,
          status_encaixe
        )
        VALUES (?, ?, ?, ?, 0)
      `);

      for (const piece of shuffledPieces) {
        insertPiece.run(partidaId, piece.row, piece.col, piece.shuffledPosition);
      }

      this.db.exec('COMMIT');

      const detail = this.getMatch(partidaId);
      if (!detail) throw new Error('Falha ao iniciar partida.');
      return detail;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  getMatch(idRaw: unknown): JigsawMatchDetail | null {
    const id = parsePositiveId(idRaw, 'ID da partida');
    const row = this.db
      .prepare(`
        SELECT
          p.*,
          j.nome as jogador_nome,
          i.nome as imagem_nome,
          i.tema as imagem_tema,
          i.caminho_imagem as caminho_imagem,
          i.caminho_miniatura as caminho_miniatura,
          (SELECT COUNT(*) FROM pecas_partida pp WHERE pp.partida_id = p.id AND pp.status_encaixe = 1) as pecas_encaixadas
        FROM partidas p
        INNER JOIN jogadores j ON j.id = p.jogador_id
        INNER JOIN imagens i ON i.id = p.imagem_id
        WHERE p.id = ?
      `)
      .get(id) as Record<string, unknown> | undefined;

    if (!row) return null;

    const pieceRows = this.db
      .prepare(`
        SELECT linha_original, coluna_original, posicao_embaralhada, status_encaixe
        FROM pecas_partida
        WHERE partida_id = ?
        ORDER BY posicao_embaralhada ASC
      `)
      .all(id) as Record<string, unknown>[];

    const pecas: JigsawPieceState[] = pieceRows.map((pr) => {
      const r = Number(pr.linha_original);
      const c = Number(pr.coluna_original);
      return {
        pieceId: makePieceId(r, c),
        row: r,
        col: c,
        shuffledPosition: Number(pr.posicao_embaralhada),
        placed: Number(pr.status_encaixe) === 1,
      };
    });

    return {
      ...this.mapMatchSummary(row),
      pecas,
    };
  }

  listResumableMatches(jogadorIdRaw?: unknown): JigsawMatchSummary[] {
    const hasPlayer =
      jogadorIdRaw !== undefined &&
      jogadorIdRaw !== null &&
      String(jogadorIdRaw).trim() !== '';
    const params: Array<number> = [];
    const playerFilter = hasPlayer
      ? (() => {
          params.push(parsePositiveId(jogadorIdRaw, 'Jogador'));
          return 'AND p.jogador_id = ?';
        })()
      : '';

    const rows = this.db
      .prepare(`
        SELECT
          p.*,
          j.nome as jogador_nome,
          i.nome as imagem_nome,
          i.tema as imagem_tema,
          i.caminho_imagem as caminho_imagem,
          i.caminho_miniatura as caminho_miniatura,
          (SELECT COUNT(*) FROM pecas_partida pp WHERE pp.partida_id = p.id AND pp.status_encaixe = 1) as pecas_encaixadas
        FROM partidas p
        INNER JOIN jogadores j ON j.id = p.jogador_id
        INNER JOIN imagens i ON i.id = p.imagem_id
        WHERE p.status IN ('em_andamento', 'pausada')
          AND i.status = 'ativo'
          ${playerFilter}
        ORDER BY p.id DESC
        LIMIT 8
      `)
      .all(...params) as Record<string, unknown>[];

    return rows.map((r) => this.mapMatchSummary(r));
  }

  recordPiecePlacement(
    matchIdRaw: unknown,
    rowRaw: unknown,
    colRaw: unknown,
    tempoSegundosRaw: unknown
  ): {
    placedCount: number;
    totalPecas: number;
    completed: boolean;
    rankingPosition: number | null;
    tempoSegundos: number;
  } {
    const matchId = parsePositiveId(matchIdRaw, 'ID da partida');
    const row = Number(rowRaw);
    const col = Number(colRaw);
    const tempoSegundos = parseElapsedSeconds(tempoSegundosRaw);

    const match = this.db
      .prepare('SELECT id, linhas, colunas, total_pecas, status FROM partidas WHERE id = ?')
      .get(matchId) as
      | { id: number; linhas: number; colunas: number; total_pecas: number; status: string }
      | undefined;

    if (!match) throw new Error('Partida não encontrada.');
    if (match.status === 'concluida') {
      throw new Error('Esta partida já foi concluída.');
    }
    if (
      !Number.isInteger(row) ||
      !Number.isInteger(col) ||
      row < 0 ||
      row >= match.linhas ||
      col < 0 ||
      col >= match.colunas
    ) {
      throw new Error('Posição da peça inválida.');
    }

    const piece = this.db
      .prepare(`
        SELECT status_encaixe
        FROM pecas_partida
        WHERE partida_id = ? AND linha_original = ? AND coluna_original = ?
      `)
      .get(matchId, row, col) as { status_encaixe: number } | undefined;

    if (!piece) throw new Error('Peça não encontrada nesta partida.');
    if (piece.status_encaixe === 1) {
      throw new Error('Esta posição já foi preenchida.');
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db
        .prepare(`
          UPDATE pecas_partida
          SET status_encaixe = 1
          WHERE partida_id = ? AND linha_original = ? AND coluna_original = ?
        `)
        .run(matchId, row, col);

      const placedCount = (
        this.db
          .prepare(
            'SELECT COUNT(*) as cnt FROM pecas_partida WHERE partida_id = ? AND status_encaixe = 1'
          )
          .get(matchId) as { cnt: number }
      ).cnt;

      const completed = placedCount >= match.total_pecas;
      if (completed) {
        const now = new Date().toISOString();
        this.db
          .prepare(`
            UPDATE partidas
            SET tempo_segundos = ?, status = 'concluida', data_conclusao = ?
            WHERE id = ?
          `)
          .run(tempoSegundos, now, matchId);
      } else {
        this.db
          .prepare('UPDATE partidas SET tempo_segundos = ? WHERE id = ?')
          .run(tempoSegundos, matchId);
      }

      this.db.exec('COMMIT');

      let rankingPosition: number | null = null;
      if (completed) {
        const ranking = this.getRanking({ totalPieces: match.total_pecas, limit: 500 });
        const found = ranking.find((entry) => entry.partidaId === matchId);
        rankingPosition = found ? found.posicao : null;
      }

      return {
        placedCount,
        totalPecas: match.total_pecas,
        completed,
        rankingPosition,
        tempoSegundos,
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  updateMatchProgress(
    matchIdRaw: unknown,
    input: { tempoSegundos?: unknown; status?: unknown }
  ): JigsawMatchSummary {
    const matchId = parsePositiveId(matchIdRaw, 'ID da partida');
    const existing = this.getMatch(matchId);
    if (!existing) throw new Error('Partida não encontrada.');

    const tempoSegundos =
      input.tempoSegundos !== undefined
        ? parseElapsedSeconds(input.tempoSegundos)
        : existing.tempoSegundos;

    let nextStatus = existing.status;
    if (
      existing.status !== 'concluida' &&
      (input.status === 'em_andamento' ||
        input.status === 'pausada' ||
        input.status === 'abandonada')
    ) {
      nextStatus = input.status;
    }

    this.db
      .prepare('UPDATE partidas SET tempo_segundos = ?, status = ? WHERE id = ?')
      .run(tempoSegundos, nextStatus, matchId);

    const updated = this.getMatch(matchId);
    if (!updated) throw new Error('Partida não encontrada.');
    return updated;
  }

  // ===== RANKING =====

  getRanking(filters: JigsawRankingFilters = {}): JigsawRankingEntry[] {
    const clauses: string[] = ["p.status = 'concluida'", 'p.data_conclusao IS NOT NULL'];
    const params: Array<string | number> = [];

    if (
      typeof filters.imageId === 'number' &&
      Number.isInteger(filters.imageId) &&
      filters.imageId > 0
    ) {
      clauses.push('p.imagem_id = ?');
      params.push(filters.imageId);
    }

    if (filters.theme && VALID_THEMES.has(filters.theme)) {
      clauses.push('i.tema = ?');
      params.push(filters.theme);
    }

    if (
      typeof filters.totalPieces === 'number' &&
      Number.isInteger(filters.totalPieces) &&
      filters.totalPieces >= 16
    ) {
      clauses.push('p.total_pecas = ?');
      params.push(filters.totalPieces);
    }

    if (
      filters.difficulty &&
      ['Fácil', 'Médio', 'Difícil', 'Personalizado'].includes(filters.difficulty)
    ) {
      clauses.push('p.dificuldade = ?');
      params.push(filters.difficulty);
    }

    if (filters.playerName && filters.playerName.trim().length > 0) {
      clauses.push('LOWER(j.nome) LIKE LOWER(?)');
      params.push(`%${filters.playerName.trim()}%`);
    }

    const limit = Math.max(1, Math.min(200, Math.floor(filters.limit ?? 100)));
    params.push(limit);

    const rows = this.db
      .prepare(`
        SELECT
          p.id as partida_id,
          p.jogador_id,
          j.nome as jogador_nome,
          p.imagem_id,
          i.nome as imagem_nome,
          i.tema as tema,
          p.linhas,
          p.colunas,
          p.total_pecas,
          p.dificuldade,
          p.tempo_segundos,
          p.data_conclusao
        FROM partidas p
        INNER JOIN jogadores j ON j.id = p.jogador_id
        INNER JOIN imagens i ON i.id = p.imagem_id
        WHERE ${clauses.join(' AND ')}
        ORDER BY p.tempo_segundos ASC, p.data_conclusao ASC, p.id ASC
        LIMIT ?
      `)
      .all(...params) as Record<string, unknown>[];

    return rows.map((row, idx) => {
      const rawTheme = String(row.tema ?? 'Outros');
      return {
        posicao: idx + 1,
        partidaId: Number(row.partida_id),
        jogadorId: Number(row.jogador_id),
        jogadorNome: String(row.jogador_nome),
        imagemId: Number(row.imagem_id),
        imagemNome: String(row.imagem_nome),
        tema: VALID_THEMES.has(rawTheme) ? (rawTheme as JigsawTheme) : 'Outros',
        linhas: Number(row.linhas),
        colunas: Number(row.colunas),
        totalPecas: Number(row.total_pecas),
        dificuldade: String(row.dificuldade) as JigsawDifficulty,
        tempoSegundos: Number(row.tempo_segundos),
        dataConclusao: String(row.data_conclusao),
      };
    });
  }

  close(): void {
    this.db.close();
  }
}

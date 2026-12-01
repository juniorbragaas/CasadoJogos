import express, { Router } from 'express';
import path from 'node:path';
import { JigsawRepository } from './jigsawDb.ts';

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export function createJigsawRouter(repo: JigsawRepository): Router {
  const router = express.Router();

  // Safe static serving for user-uploaded puzzle images
  router.get('/uploads/:filename', (req, res) => {
    const safePath = repo.resolveSafeUploadPath(req.params.filename);
    if (!safePath) {
      res.status(404).json({ error: 'Imagem não encontrada.' });
      return;
    }
    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(safePath);
  });

  // ===== PLAYERS =====

  router.get('/players', (_req, res) => {
    try {
      res.json({ players: repo.listPlayers() });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao listar jogadores.',
      });
    }
  });

  router.post('/players', (req, res) => {
    try {
      const player = repo.findOrCreatePlayerByName(req.body?.nome);
      res.status(201).json({ player, players: repo.listPlayers() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao cadastrar jogador.',
      });
    }
  });

  router.delete('/players/:id', (req, res) => {
    try {
      repo.deletePlayer(req.params.id);
      res.json({ ok: true, players: repo.listPlayers() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao remover jogador.',
      });
    }
  });

  // ===== IMAGES =====

  router.get('/images', (req, res) => {
    try {
      const onlyActive = req.query.active === '1' || req.query.active === 'true';
      const theme = typeof req.query.theme === 'string' ? req.query.theme : undefined;
      res.json({ images: repo.listImages({ onlyActive, theme }) });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao listar imagens.',
      });
    }
  });

  router.post('/images', (req, res) => {
    try {
      const image = repo.createImage({
        nome: req.body?.nome,
        tema: req.body?.tema,
        imageDataUrl: req.body?.imageDataUrl,
        thumbnailDataUrl: req.body?.thumbnailDataUrl,
        status: req.body?.status,
      });
      res.status(201).json({ image, images: repo.listImages() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao cadastrar imagem.',
      });
    }
  });

  router.put('/images/:id', (req, res) => {
    try {
      const image = repo.updateImage(req.params.id, {
        nome: req.body?.nome,
        tema: req.body?.tema,
        status: req.body?.status,
        imageDataUrl: req.body?.imageDataUrl,
        thumbnailDataUrl: req.body?.thumbnailDataUrl,
      });
      res.json({ image, images: repo.listImages() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao editar imagem.',
      });
    }
  });

  router.patch('/images/:id/status', (req, res) => {
    try {
      const image = repo.toggleImageStatus(req.params.id, req.body?.status);
      res.json({ image, images: repo.listImages() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao alterar status da imagem.',
      });
    }
  });

  router.delete('/images/:id', (req, res) => {
    try {
      repo.deleteImage(req.params.id);
      res.json({ ok: true, images: repo.listImages() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao excluir imagem.',
      });
    }
  });

  // ===== MATCHES =====

  router.get('/matches/resumable', (req, res) => {
    try {
      const matches = repo.listResumableMatches(req.query.jogadorId);
      res.json({ matches });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao listar partidas em andamento.',
      });
    }
  });

  router.post('/matches', (req, res) => {
    try {
      const match = repo.createMatch({
        jogadorId: req.body?.jogadorId,
        imagemId: req.body?.imagemId,
        linhas: req.body?.linhas,
        colunas: req.body?.colunas,
        seed: req.body?.seed,
      });
      res.status(201).json({ match });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao iniciar partida.',
      });
    }
  });

  router.get('/matches/:id', (req, res) => {
    try {
      const match = repo.getMatch(req.params.id);
      if (!match) {
        res.status(404).json({ error: 'Partida não encontrada.' });
        return;
      }
      res.json({ match });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao carregar partida.',
      });
    }
  });

  router.post('/matches/:id/place', (req, res) => {
    try {
      const result = repo.recordPiecePlacement(
        req.params.id,
        req.body?.row,
        req.body?.col,
        req.body?.tempoSegundos
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao registrar encaixe da peça.',
      });
    }
  });

  router.patch('/matches/:id', (req, res) => {
    try {
      const match = repo.updateMatchProgress(req.params.id, {
        tempoSegundos: req.body?.tempoSegundos,
        status: req.body?.status,
      });
      res.json({ match });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao atualizar partida.',
      });
    }
  });

  // ===== RANKING =====

  router.get('/ranking', (req, res) => {
    try {
      const imageId =
        typeof req.query.imageId === 'string' && req.query.imageId.trim() !== ''
          ? Number(req.query.imageId)
          : undefined;
      const totalPieces =
        typeof req.query.totalPieces === 'string' && req.query.totalPieces.trim() !== ''
          ? Number(req.query.totalPieces)
          : undefined;
      const theme =
        typeof req.query.theme === 'string' && req.query.theme.trim() !== ''
          ? req.query.theme.trim()
          : undefined;
      const difficulty =
        typeof req.query.difficulty === 'string' && req.query.difficulty.trim() !== ''
          ? req.query.difficulty.trim()
          : undefined;
      const playerName =
        typeof req.query.playerName === 'string' && req.query.playerName.trim() !== ''
          ? req.query.playerName.trim()
          : undefined;

      const entries = repo.getRanking({
        imageId: Number.isFinite(imageId) ? imageId : undefined,
        theme,
        totalPieces: Number.isFinite(totalPieces) ? totalPieces : undefined,
        difficulty,
        playerName,
      });
      res.json({ ranking: entries });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao carregar ranking.',
      });
    }
  });

  return router;
}

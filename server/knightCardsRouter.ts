import express, { Router } from 'express';
import {
  isValidKnightCardNumber,
  isValidKnightPlayerId,
  KnightCardsRepository,
} from './knightCardsDb.ts';

export function createKnightCardsRouter(repo: KnightCardsRepository): Router {
  const router = express.Router();

  router.get('/cards', (_req, res) => {
    try {
      const snapshot = repo.getDeckSnapshot();
      res.json(snapshot);
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao carregar cartas personalizadas.',
      });
    }
  });

  router.put('/cards/:cardNumber', (req, res) => {
    try {
      const cardNumber = Number(req.params.cardNumber);
      if (!isValidKnightCardNumber(cardNumber)) {
        res
          .status(400)
          .json({ error: 'Número da carta deve estar entre 1 e 100.' });
        return;
      }

      const card = repo.upsertCard(cardNumber, {
        name: req.body?.name,
        imageUrl: req.body?.imageUrl,
      });
      const snapshot = repo.getDeckSnapshot();
      res.json({ card, ...snapshot });
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao salvar carta personalizada.',
      });
    }
  });

  router.delete('/cards/:cardNumber', (req, res) => {
    try {
      const cardNumber = Number(req.params.cardNumber);
      if (!isValidKnightCardNumber(cardNumber)) {
        res
          .status(400)
          .json({ error: 'Número da carta deve estar entre 1 e 100.' });
        return;
      }

      repo.resetCard(cardNumber);
      const snapshot = repo.getDeckSnapshot();
      res.json(snapshot);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao restaurar carta padrão.',
      });
    }
  });

  router.put('/players/:playerId', (req, res) => {
    try {
      const playerId = req.params.playerId;
      if (!isValidKnightPlayerId(playerId)) {
        res
          .status(400)
          .json({ error: 'Identificador de jogador inválido. Use p1 ou p2.' });
        return;
      }

      const player = repo.upsertPlayer(playerId, {
        name: req.body?.name,
        avatarUrl: req.body?.avatarUrl,
      });
      const snapshot = repo.getDeckSnapshot();
      res.json({ player, ...snapshot });
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao salvar perfil do jogador.',
      });
    }
  });

  router.delete('/players/:playerId', (req, res) => {
    try {
      const playerId = req.params.playerId;
      if (!isValidKnightPlayerId(playerId)) {
        res
          .status(400)
          .json({ error: 'Identificador de jogador inválido. Use p1 ou p2.' });
        return;
      }

      repo.resetPlayer(playerId);
      const snapshot = repo.getDeckSnapshot();
      res.json(snapshot);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao restaurar perfil padrão do jogador.',
      });
    }
  });

  router.put('/back', (req, res) => {
    try {
      repo.setDeckBackImage(req.body?.imageUrl ?? null);
      const snapshot = repo.getDeckSnapshot();
      res.json(snapshot);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao salvar imagem do verso do baralho.',
      });
    }
  });

  router.delete('/back', (_req, res) => {
    try {
      repo.setDeckBackImage(null);
      const snapshot = repo.getDeckSnapshot();
      res.json(snapshot);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao restaurar verso padrão do baralho.',
      });
    }
  });

  return router;
}

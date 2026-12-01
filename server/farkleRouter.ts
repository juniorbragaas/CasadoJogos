import crypto from 'node:crypto';
import express, { Router } from 'express';
import {
  applyDiceRoll,
  applyFinishMatch,
  canStartMatch,
  createNewMatchState,
  FARKLE_DICE_COUNT,
  FarkleFaceValue,
  isValidFaceValue,
} from '../src/utils/farkleEngine.ts';
import { FarkleRepository } from './farkleDb.ts';

function generateCryptographicDiceValues(count: number): FarkleFaceValue[] {
  const values: FarkleFaceValue[] = [];
  for (let i = 0; i < count; i++) {
    values.push(crypto.randomInt(1, 7) as FarkleFaceValue);
  }
  return values;
}

export function createFarkleRouter(repo: FarkleRepository): Router {
  const router = express.Router();

  /* ====================== PLAYERS ====================== */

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
      const player = repo.createPlayer({
        name: req.body?.name,
        nickname: req.body?.nickname,
        avatarUrl: req.body?.avatarUrl,
        color: req.body?.color,
      });
      res.status(201).json({ player, players: repo.listPlayers() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Dados do jogador inválidos.',
      });
    }
  });

  router.put('/players/:id', (req, res) => {
    try {
      const player = repo.updatePlayer(String(req.params.id), {
        name: req.body?.name,
        nickname: req.body?.nickname,
        avatarUrl: req.body?.avatarUrl,
        color: req.body?.color,
      });
      res.json({ player, players: repo.listPlayers() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao atualizar jogador.',
      });
    }
  });

  router.delete('/players/:id', (req, res) => {
    try {
      repo.deletePlayer(String(req.params.id));
      res.json({ players: repo.listPlayers() });
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Jogador não encontrado.',
      });
    }
  });

  router.put('/players-order', (req, res) => {
    try {
      const orderedIds = req.body?.orderedIds;
      const players = repo.reorderPlayers(orderedIds);
      res.json({ players });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao reordenar jogadores.',
      });
    }
  });

  /* ====================== CUSTOM CARDS (FACES 1..6) ====================== */

  router.get('/cards', (_req, res) => {
    try {
      res.json({ cards: repo.listCards() });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao carregar cartas.',
      });
    }
  });

  router.put('/cards/:faceValue', (req, res) => {
    try {
      const faceNum = Number(req.params.faceValue);
      if (!isValidFaceValue(faceNum)) {
        res.status(400).json({ error: 'Face deve ser um número entre 1 e 6.' });
        return;
      }
      const card = repo.upsertCard(faceNum, {
        name: req.body?.name,
        description: req.body?.description,
        imageUrl: req.body?.imageUrl,
      });
      res.json({ card, cards: repo.listCards() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao salvar carta personalizada.',
      });
    }
  });

  router.delete('/cards/:faceValue/image', (req, res) => {
    try {
      const faceNum = Number(req.params.faceValue);
      if (!isValidFaceValue(faceNum)) {
        res.status(400).json({ error: 'Face deve ser um número entre 1 e 6.' });
        return;
      }
      const card = repo.clearCardImage(faceNum);
      res.json({ card, cards: repo.listCards() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao restaurar face padrão.',
      });
    }
  });

  /* ====================== MATCHES & AUTHORITATIVE RULES ====================== */

  router.get('/matches', (_req, res) => {
    try {
      res.json({ history: repo.listMatchHistory() });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao carregar histórico.',
      });
    }
  });

  router.get('/matches/:id', (req, res) => {
    try {
      const match = repo.getMatchById(String(req.params.id));
      if (!match) {
        res.status(404).json({ error: 'Partida não encontrada.' });
        return;
      }
      res.json({ match });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao carregar partida.',
      });
    }
  });

  router.post('/matches', (req, res) => {
    try {
      const allPlayers = repo.listPlayers();
      const requestedPlayerIds: unknown = req.body?.playerIds;
      const selectedPlayers =
        Array.isArray(requestedPlayerIds) && requestedPlayerIds.length > 0
          ? requestedPlayerIds
              .map((id) => allPlayers.find((p) => p.id === id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p))
          : allPlayers;

      const check = canStartMatch(selectedPlayers);
      if (!check.ok) {
        res.status(400).json({ error: check.error });
        return;
      }

      const rawRoundLimit = req.body?.roundLimit;
      let roundLimit: number | null = null;
      if (rawRoundLimit !== null && rawRoundLimit !== undefined && rawRoundLimit !== '') {
        const parsed = Number(rawRoundLimit);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
          res.status(400).json({
            error: 'Quantidade de rodadas deve ser um número inteiro entre 1 e 100.',
          });
          return;
        }
        roundLimit = parsed;
      }

      const match = createNewMatchState({
        id: `match-${crypto.randomUUID()}`,
        players: selectedPlayers,
        roundLimit,
      });

      repo.saveMatch(match, false);
      res.status(201).json({ match });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao iniciar partida.',
      });
    }
  });

  router.post('/matches/:id/roll', (req, res) => {
    try {
      const match = repo.getMatchById(String(req.params.id));
      if (!match) {
        res.status(404).json({ error: 'Partida não encontrada.' });
        return;
      }

      const rolledValues = generateCryptographicDiceValues(FARKLE_DICE_COUNT);
      const outcome = applyDiceRoll(match, rolledValues);
      repo.saveMatch(outcome.nextState, true);

      res.json({
        match: outcome.nextState,
        rolledDice: outcome.rolledDice,
        detectedCombinations: outcome.detectedCombinations,
        selectedCombinations: outcome.selectedCombinations,
        pointsEarned: outcome.pointsEarned,
        triggeredSixOnesPenalty: outcome.triggeredSixOnesPenalty,
        triggeredStraightSwap: outcome.triggeredStraightSwap,
        penaltyPlayerName: outcome.penaltyPlayerName,
        swappedPlayerNames: outcome.swappedPlayerNames,
        players:
          outcome.nextState.status === 'finished'
            ? repo.listPlayers()
            : undefined,
        history:
          outcome.nextState.status === 'finished'
            ? repo.listMatchHistory()
            : undefined,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao lançar dados.',
      });
    }
  });

  router.post('/matches/:id/finish', (req, res) => {
    try {
      const match = repo.getMatchById(String(req.params.id));
      if (!match) {
        res.status(404).json({ error: 'Partida não encontrada.' });
        return;
      }

      const nextState = applyFinishMatch(match);
      repo.saveMatch(nextState, true);
      res.json({
        match: nextState,
        players: repo.listPlayers(),
        history: repo.listMatchHistory(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erro ao finalizar partida.',
      });
    }
  });

  router.delete('/matches/:id', (req, res) => {
    try {
      repo.deleteMatch(String(req.params.id));
      res.json({ history: repo.listMatchHistory() });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao remover partida do histórico.',
      });
    }
  });

  return router;
}

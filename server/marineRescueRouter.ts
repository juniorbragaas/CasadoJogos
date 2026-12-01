import express from 'express';
import { MarineRescueRepository } from './marineRescueDb.ts';

export function createMarineRescueRouter(
  repo: MarineRescueRepository
): express.Router {
  const router = express.Router();

  router.get('/ranking', (req, res, next) => {
    try {
      const limitParam = Number(req.query.limit ?? 20);
      const limit = Number.isFinite(limitParam) ? limitParam : 20;
      const ranking = repo.listRanking(limit);
      res.json({ ranking });
    } catch (err) {
      next(err);
    }
  });

  router.post('/ranking', (req, res, next) => {
    try {
      const body = req.body ?? {};
      const result = repo.recordMatch({
        playerName: body.playerName,
        characterId: body.characterId,
        weaponId: body.weaponId,
        score: body.score,
        durationSec: body.durationSec,
        levelReached: body.levelReached,
        animalsRescued: body.animalsRescued,
        bubblesPopped: body.bubblesPopped,
        outcome: body.outcome,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/ranking', (_req, res, next) => {
    try {
      repo.clearRanking();
      res.json({ ok: true, ranking: [] });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

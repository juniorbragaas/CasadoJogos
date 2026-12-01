import express from 'express';
import type { LetterRescueRankingSort } from '../src/utils/letterRescueEngine.ts';
import { LetterRescueRepository } from './letterRescueDb.ts';

const VALID_SORTS = new Set<string>(['score', 'words', 'bestTime', 'accuracy']);

export function createLetterRescueRouter(repo: LetterRescueRepository) {
  const router = express.Router();

  // Bootstrap everything needed by the UI in a single fast call
  router.get('/bootstrap', (_req, res) => {
    res.json({
      players: repo.listPlayers(),
      themes: repo.listThemes(),
      words: repo.listWords(),
      ranking: repo.getRanking('score'),
    });
  });

  // Players CRUD
  router.get('/players', (_req, res) => {
    res.json({ players: repo.listPlayers() });
  });

  router.post('/players', (req, res, next) => {
    try {
      const player = repo.createPlayer({
        name: req.body?.name,
        nickname: req.body?.nickname,
        avatarId: req.body?.avatarId,
      });
      res.status(201).json({ player, players: repo.listPlayers() });
    } catch (err) {
      next(err);
    }
  });

  router.put('/players/:id', (req, res, next) => {
    try {
      const player = repo.updatePlayer(req.params.id, {
        name: req.body?.name,
        nickname: req.body?.nickname,
        avatarId: req.body?.avatarId,
      });
      res.json({ player, players: repo.listPlayers() });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/players/:id', (req, res, next) => {
    try {
      repo.deletePlayer(req.params.id);
      res.json({ ok: true, players: repo.listPlayers() });
    } catch (err) {
      next(err);
    }
  });

  router.get('/players/:id/history', (req, res, next) => {
    try {
      const limit = Number(req.query.limit ?? 30);
      const history = repo.getPlayerHistory(
        req.params.id,
        Number.isFinite(limit) ? limit : 30
      );
      res.json({ history });
    } catch (err) {
      next(err);
    }
  });

  // Themes CRUD
  router.get('/themes', (_req, res) => {
    res.json({ themes: repo.listThemes() });
  });

  router.post('/themes', (req, res, next) => {
    try {
      const theme = repo.createTheme(req.body?.name, req.body?.iconKey);
      res.status(201).json({ theme, themes: repo.listThemes() });
    } catch (err) {
      next(err);
    }
  });

  router.put('/themes/:id', (req, res, next) => {
    try {
      const theme = repo.updateTheme(req.params.id, req.body?.name);
      res.json({ theme, themes: repo.listThemes() });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/themes/:id', (req, res, next) => {
    try {
      repo.deleteTheme(req.params.id);
      res.json({
        ok: true,
        themes: repo.listThemes(),
        words: repo.listWords(),
      });
    } catch (err) {
      next(err);
    }
  });

  // Words CRUD
  router.get('/words', (req, res) => {
    const themeId = Number(req.query.themeId);
    const words =
      Number.isInteger(themeId) && themeId > 0
        ? repo.listWords(themeId)
        : repo.listWords();
    res.json({ words });
  });

  router.post('/words', (req, res, next) => {
    try {
      const word = repo.createWord(req.body?.themeId, req.body?.word);
      res.status(201).json({
        word,
        words: repo.listWords(),
        themes: repo.listThemes(),
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/words/:id', (req, res, next) => {
    try {
      const word = repo.updateWord(req.params.id, req.body?.word);
      res.json({ word, words: repo.listWords() });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/words/:id', (req, res, next) => {
    try {
      repo.deleteWord(req.params.id);
      res.json({
        ok: true,
        words: repo.listWords(),
        themes: repo.listThemes(),
      });
    } catch (err) {
      next(err);
    }
  });

  // Matches & Ranking
  router.post('/matches', (req, res, next) => {
    try {
      const result = repo.recordMatch({
        playerId: req.body?.playerId,
        themeName: req.body?.themeName,
        word: req.body?.word,
        equipmentId: req.body?.equipmentId,
        avatarId: req.body?.avatarId,
        outcome: req.body?.outcome,
        score: req.body?.score,
        elapsedSec: req.body?.elapsedSec,
        lettersRescued: req.body?.lettersRescued,
        wordLength: req.body?.wordLength,
        errors: req.body?.errors,
        lostLetters: req.body?.lostLetters,
      });
      res.status(201).json({
        match: result.match,
        player: result.player,
        players: repo.listPlayers(),
        ranking: repo.getRanking('score'),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/ranking', (req, res) => {
    const rawSort = String(req.query.sort ?? 'score');
    const sortBy: LetterRescueRankingSort = VALID_SORTS.has(rawSort)
      ? (rawSort as LetterRescueRankingSort)
      : 'score';
    res.json({ ranking: repo.getRanking(sortBy) });
  });

  return router;
}

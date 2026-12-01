import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { FarkleRepository } from './server/farkleDb.ts';
import { createFarkleRouter } from './server/farkleRouter.ts';
import { KnightCardsRepository } from './server/knightCardsDb.ts';
import { createKnightCardsRouter } from './server/knightCardsRouter.ts';
import { MarineRescueRepository } from './server/marineRescueDb.ts';
import { createMarineRescueRouter } from './server/marineRescueRouter.ts';
import { LetterRescueRepository } from './server/letterRescueDb.ts';
import { createLetterRescueRouter } from './server/letterRescueRouter.ts';
import { JigsawRepository } from './server/jigsawDb.ts';
import { createJigsawRouter } from './server/jigsawRouter.ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT ?? 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  const farkleRepo = new FarkleRepository();
  app.use('/api/farkle', createFarkleRouter(farkleRepo));

  const knightCardsRepo = new KnightCardsRepository();
  app.use('/api/knight-cards', createKnightCardsRouter(knightCardsRepo));

  const marineRescueRepo = new MarineRescueRepository();
  app.use('/api/marine-rescue', createMarineRescueRouter(marineRescueRepo));

  const letterRescueRepo = new LetterRescueRepository();
  app.use('/api/letter-rescue', createLetterRescueRouter(letterRescueRepo));

  const jigsawRepo = new JigsawRepository();
  app.use('/api/jigsaw', createJigsawRouter(jigsawRepo));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Safe JSON error handler for API routes
  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const message =
        err instanceof Error ? err.message : 'Erro interno ao processar requisição.';
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 400;
      res.status(status).json({ error: message });
    }
  );

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BRINQUE COM JOGOS server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

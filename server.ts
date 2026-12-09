import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { requireFirebaseAuth } from './server/firebaseAuth.ts';
import type { AuthenticatedRequest } from './server/firebaseAuth.ts';
import {
  GeminiConfigurationError,
  GeminiUpstreamError,
  generatePersonalizedMoodInsights,
  isGeminiKeyConfigured,
  sanitizeMoodSignals,
  sanitizeUserRole,
} from './server/geminiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: isGeminiKeyConfigured(),
    });
  });

  app.post(
    '/api/gemini/weekly-insights',
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const body = (req.body ?? {}) as {
          signals?: unknown;
          role?: unknown;
        };

        const signals = sanitizeMoodSignals(body.signals);
        if (signals.length === 0) {
          res.status(400).json({
            error:
              'Save at least one mood check-in with a valid rating (1–5) before generating AI reflections.',
          });
          return;
        }

        const role = sanitizeUserRole(body.role);
        const result = await generatePersonalizedMoodInsights(signals, role);
        res.json(result);
      } catch (err) {
        if (
          err instanceof GeminiConfigurationError ||
          err instanceof GeminiUpstreamError
        ) {
          res.status(err.statusCode).json({ error: err.message });
          return;
        }
        console.error('Unexpected error in /api/gemini/weekly-insights:', err);
        res.status(500).json({
          error: 'An unexpected server error occurred while generating AI insights.',
        });
      }
    }
  );

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`MoodMate server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MoodMate server:', err);
  process.exit(1);
});

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { isDatabaseConnected } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import leaderboardRoutes from './routes/leaderboardRoutes.js';
import pollRoutes from './routes/pollRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'syndicate-prime-api',
      dbConnected: isDatabaseConnected(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', authRoutes);
  app.use('/api', eventRoutes);
  app.use('/api', teamRoutes);
  app.use('/api', leaderboardRoutes);
  app.use('/api', pollRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  app.use((err, _req, res, _next) => {
    console.error('[api-error]', err);
    res.status(err.status || 500).json({
      error: env.nodeEnv === 'production' ? 'Internal server error' : err.message,
    });
  });

  return app;
}

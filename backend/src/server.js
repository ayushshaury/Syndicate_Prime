import os from 'node:os';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { syncEnvAdmins } from './services/adminAuthService.js';
import { warmupOcrWorker } from './services/screenshotAnalysisService.js';

async function bootstrap() {
  const connected = await connectDatabase();
  if (connected) {
    try {
      await syncEnvAdmins();
    } catch (err) {
      console.error('[admin-sync] Startup admin sync failed:', err.message);
    }
  }
  const app = createApp();

  app.listen(env.port, () => {
    console.log(`[server] Syndicate Prime API listening on http://localhost:${env.port}`);
    // Pre-warm PaddleOCR only on sufficient RAM or when OCR_WARMUP=true (prevents OOM on small containers)
    const shouldWarmup =
      env.ocrWarmup === 'true' ||
      (env.ocrWarmup !== 'false' &&
        env.nodeEnv !== 'production' &&
        os.totalmem() >= 2 * 1024 ** 3);
    if (shouldWarmup) {
      warmupOcrWorker()
        .then(() => console.log('[ocr] PaddleOCR Python worker warmed and ready'))
        .catch((err) => console.warn('[ocr] Background PaddleOCR warmup skipped:', err.message));
    }
  });
}

bootstrap();

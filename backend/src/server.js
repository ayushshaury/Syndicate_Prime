import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { syncEnvAdmins } from './services/adminAuthService.js';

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
  });
}

bootstrap();

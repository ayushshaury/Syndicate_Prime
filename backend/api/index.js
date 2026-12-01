import { createApp } from '../src/app.js';
import { connectDatabase } from '../src/config/db.js';
import { syncEnvAdmins } from '../src/services/adminAuthService.js';

const app = createApp();
let synced = false;

export default async function handler(req, res) {
  const connected = await connectDatabase();
  if (connected && !synced) {
    try {
      await syncEnvAdmins();
      synced = true;
    } catch (err) {
      console.error('[admin-sync] Serverless admin sync failed:', err.message);
    }
  }
  return app(req, res);
}

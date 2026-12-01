import { connectDatabase } from '../config/db.js';
import { syncEnvAdmins } from '../services/adminAuthService.js';

async function run() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('[sync-admins] MONGODB_URI is missing or connection failed.');
    process.exit(1);
  }

  const result = await syncEnvAdmins();
  console.log(`[sync-admins] Active env admin accounts: ${result.synced}`);
  process.exit(0);
}

run().catch((err) => {
  console.error('[sync-admins] Failed:', err);
  process.exit(1);
});

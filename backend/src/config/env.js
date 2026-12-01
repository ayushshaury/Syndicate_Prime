import dotenv from 'dotenv';

dotenv.config();

function normalizeOrigin(value) {
  return String(value || '')
    .trim()
    .replace(/\/+$/, '');
}

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://syndicate-prime.vercel.app',
  'https://syndicate-prime-*.vercel.app',
];

function parseCorsOrigins() {
  const configured = [
    process.env.CORS_ORIGINS || '',
    process.env.FRONTEND_URL || '',
    process.env.SITE_URL || '',
    process.env.RENDER_EXTERNAL_URL || '',
  ]
    .join(',')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  return [...new Set([...DEFAULT_CORS_ORIGINS, ...configured])];
}

function parseAdminAccounts() {
  const byEmail = new Map();

  const register = (email, password, displayName) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const cleanName = String(displayName || '').trim() || cleanEmail.split('@')[0] || 'Admin';
    if (!cleanEmail || !cleanPassword) return;
    byEmail.set(cleanEmail, {
      email: cleanEmail,
      password: cleanPassword,
      displayName: cleanName,
    });
  };

  // 1. Legacy single-admin seed variables
  if (process.env.ADMIN_SEED_EMAIL && process.env.ADMIN_SEED_PASSWORD) {
    register(
      process.env.ADMIN_SEED_EMAIL,
      process.env.ADMIN_SEED_PASSWORD,
      process.env.ADMIN_SEED_NAME || 'Syndicate Admin'
    );
  }

  // 2. Numbered admin accounts: ADMIN_1_EMAIL, ADMIN_1_PASSWORD, ADMIN_1_NAME, ...
  const numberedIndices = Object.keys(process.env)
    .map((key) => {
      const match = /^ADMIN_(\d+)_EMAIL$/.exec(key);
      return match ? Number(match[1]) : null;
    })
    .filter((num) => num !== null)
    .sort((a, b) => a - b);

  for (const idx of numberedIndices) {
    register(
      process.env[`ADMIN_${idx}_EMAIL`],
      process.env[`ADMIN_${idx}_PASSWORD`],
      process.env[`ADMIN_${idx}_NAME`]
    );
  }

  // 3. Compact ADMIN_ACCOUNTS (JSON array or comma/semicolon-separated email:password[:name])
  const rawList = String(process.env.ADMIN_ACCOUNTS || '').trim();
  if (rawList) {
    if (rawList.startsWith('[')) {
      try {
        const parsed = JSON.parse(rawList);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item === 'object') {
              register(item.email, item.password, item.displayName || item.name);
            }
          }
        }
      } catch (err) {
        console.warn('[env] Failed to parse ADMIN_ACCOUNTS JSON:', err.message);
      }
    } else {
      const entries = rawList
        .split(/[;\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const entry of entries) {
        const parts = entry.split(':');
        if (parts.length >= 2) {
          const email = parts[0];
          const password = parts[1];
          const name = parts.slice(2).join(':');
          register(email, password, name);
        }
      }
    }
  }

  // Development fallback only when no admin env variables exist at all
  if (byEmail.size === 0 && process.env.NODE_ENV !== 'production') {
    register('admin@syndicateprime.gg', 'ChangeThisAdminPassword123!', 'Syndicate Admin');
  }

  return [...byEmail.values()];
}

const adminAccounts = parseAdminAccounts();
const primaryAdmin = adminAccounts[0] || {
  email: (process.env.ADMIN_SEED_EMAIL || 'admin@syndicateprime.gg').trim().toLowerCase(),
  password: process.env.ADMIN_SEED_PASSWORD || '',
  displayName: process.env.ADMIN_SEED_NAME || 'Syndicate Admin',
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-in-prod',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-prod',
  corsOrigins: parseCorsOrigins(),
  adminSeedEmail: primaryAdmin.email,
  adminSeedPassword: primaryAdmin.password,
  adminAccounts,
  pythonBin: process.env.PYTHON_BIN || '',
  paddleOcrLang: process.env.PADDLE_OCR_LANG || 'en',
  ocrWarmup: process.env.OCR_WARMUP || '',
};

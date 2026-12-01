import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-in-prod',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-prod',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  adminSeedEmail: process.env.ADMIN_SEED_EMAIL || 'admin@syndicateprime.gg',
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || 'ChangeThisAdminPassword123!',
  pythonBin: process.env.PYTHON_BIN || '',
  paddleOcrLang: process.env.PADDLE_OCR_LANG || 'en',
};

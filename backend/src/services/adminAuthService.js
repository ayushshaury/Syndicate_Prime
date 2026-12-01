import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

function timingSafeMatches(provided, expected) {
  const a = crypto.createHash('sha256').update(String(provided || '')).digest();
  const b = crypto.createHash('sha256').update(String(expected || '')).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Ensures an env-configured admin account exists and matches `.env` credentials/role.
 */
async function upsertEnvAdminAccount(account) {
  const email = account.email.toLowerCase();
  let user = await User.findOne({ email });

  if (!user) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    user = await User.create({
      email,
      passwordHash,
      role: 'admin',
      displayName: account.displayName,
      verifiedAt: new Date(),
      isBanned: false,
    });
    return { user, action: 'created' };
  }

  let updated = false;
  if (user.role !== 'admin') {
    user.role = 'admin';
    updated = true;
  }
  if (user.isBanned) {
    user.isBanned = false;
    updated = true;
  }
  if (!user.verifiedAt) {
    user.verifiedAt = new Date();
    updated = true;
  }
  if (account.displayName && user.displayName !== account.displayName) {
    user.displayName = account.displayName;
    updated = true;
  }
  const passwordMatches = await bcrypt.compare(account.password, user.passwordHash);
  if (!passwordMatches) {
    user.passwordHash = await bcrypt.hash(account.password, 12);
    updated = true;
  }

  if (updated) {
    await user.save();
    return { user, action: 'updated' };
  }

  return { user, action: 'unchanged' };
}

/**
 * Synchronizes all admin accounts configured in environment variables into MongoDB.
 */
export async function syncEnvAdmins() {
  if (!env.adminAccounts.length) {
    return { synced: 0, primaryAdmin: null };
  }

  let primaryAdmin = null;
  let createdCount = 0;
  let updatedCount = 0;

  for (const account of env.adminAccounts) {
    const { user, action } = await upsertEnvAdminAccount(account);
    if (!primaryAdmin) primaryAdmin = user;
    if (action === 'created') createdCount += 1;
    if (action === 'updated') updatedCount += 1;
  }

  if (createdCount > 0 || updatedCount > 0) {
    console.log(
      `[admin-sync] Synced ${env.adminAccounts.length} env admin(s) (${createdCount} created, ${updatedCount} updated)`
    );
  }

  return { synced: env.adminAccounts.length, primaryAdmin };
}

/**
 * Authenticates directly against env-configured admin accounts and ensures the DB user is synced.
 */
export async function authenticateEnvAdmin(email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const match = env.adminAccounts.find((account) => account.email === cleanEmail);
  if (!match || !timingSafeMatches(password, match.password)) {
    return null;
  }

  const { user } = await upsertEnvAdminAccount(match);
  return user;
}

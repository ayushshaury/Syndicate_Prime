import { AuditLog } from '../models/Announcement.js';

export async function recordAudit({ actorId, action, entity, entityId = '', before = null, after = null }) {
  try {
    await AuditLog.create({
      actorId,
      action,
      entity,
      entityId: String(entityId),
      before,
      after,
    });
  } catch (error) {
    console.error('[audit] Failed to write audit log:', error.message);
  }
}

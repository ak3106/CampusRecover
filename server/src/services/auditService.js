import AuditLog from '../models/AuditLog.js';

export async function recordAudit({ performedBy, action, entityType, entityId, previousState, newState, session }) {
  return AuditLog.create([{
    performedBy,
    action,
    entityType,
    entityId,
    previousState,
    newState,
  }], session ? { session } : undefined).then((records) => records[0]);
}

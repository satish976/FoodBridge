const AuditLog = require('../models/AuditLog');

async function logAudit(
  { performedBy, action, targetType, targetId = null, description, metadata = null },
  session = null
) {
  const payload = {
    performedBy,
    action,
    targetType,
    targetId,
    description,
    metadata,
  };
  if (session) {
    const [doc] = await AuditLog.create([payload], { session });
    return doc;
  }
  return AuditLog.create(payload);
}

module.exports = {
  logAudit,
};

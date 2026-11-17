import type { Types } from 'mongoose';
import { AuditLog } from '../models';
import { scoped } from '../logger';

const logger = scoped('audit');

export async function recordAudit(
  actorUserId: string,
  action: string,
  entityType: string,
  entityId: Types.ObjectId | string,
  before: Record<string, unknown> | null = null,
  after: Record<string, unknown> | null = null
): Promise<void> {
  try {
    await AuditLog.create({
      actorUserId,
      action,
      entityType,
      entityId,
      before,
      after
    });
  } catch (error) {
    logger.warn('audit write failed', { action, entityType, error: String(error) });
  }
}

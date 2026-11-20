import type { FilterQuery } from 'mongoose';
import { AuditLog, type IAuditLog } from '../../models';
import { serializeLean } from '../../models/toJson';
import { paginationMeta, type Pagination } from '../../utils/pagination';

export interface AuditListOptions extends Pagination {
  action?: string;
  entityType?: string;
  entityId?: string;
  actorUserId?: string;
  from?: Date;
  to?: Date;
}

type PopulatedAudit = Record<string, unknown> & {
  _id: unknown;
  actorUserId?: { _id?: unknown; fullName?: string; email?: string } | string;
};

function buildFilter(options: AuditListOptions): FilterQuery<IAuditLog> {
  const filter: FilterQuery<IAuditLog> = {};

  if (options.action) filter.action = { $regex: options.action.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (options.entityType) filter.entityType = options.entityType;
  if (options.entityId) filter.entityId = options.entityId;
  if (options.actorUserId) filter.actorUserId = options.actorUserId;

  if (options.from || options.to) {
    filter.createdAt = {};
    if (options.from) filter.createdAt.$gte = options.from;
    if (options.to) filter.createdAt.$lte = options.to;
  }

  return filter;
}

export async function listAudit(options: AuditListOptions) {
  const filter = buildFilter(options);
  const [rows, total] = await Promise.all([
    AuditLog.find(filter)
      .populate({ path: 'actorUserId', select: 'fullName email' })
      .sort({ createdAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    AuditLog.countDocuments(filter)
  ]);

  const items = (rows as unknown as PopulatedAudit[]).map((row) => {
    const base = serializeLean(row) as Record<string, unknown>;
    const actor = typeof row.actorUserId === 'string' ? null : row.actorUserId;
    return {
      ...base,
      actorUserId: actor ? String(actor._id ?? '') : String(row.actorUserId ?? ''),
      actorName: actor?.fullName ?? 'System',
      actorEmail: actor?.email ?? null
    };
  });

  return { items, meta: paginationMeta(options, total) };
}

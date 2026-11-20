import { EventEmitter } from 'node:events';
import type { Types } from 'mongoose';
import type { UserRole, NotificationCategory } from '../../constants/enums';
import { Notification, User } from '../../models';
import { serializeLean } from '../../models/toJson';
import type { Pagination } from '../../utils/pagination';

export const notificationEvents = new EventEmitter();
notificationEvents.setMaxListeners(0);

export interface NotificationInput {
  title: string;
  message: string;
  category: NotificationCategory;
  entityType?: string | null;
  entityId?: Types.ObjectId | string | null;
}

export interface NotificationPayload {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  readAt: Date | null;
  entityType: string | null;
  entityId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function userNotificationChannel(userId: string): string {
  return `user:${userId}`;
}

export function adminNotificationChannel(): string {
  return 'admin:notifications';
}

function toPayload(value: Record<string, unknown>): NotificationPayload {
  return {
    id: String(value.id),
    userId: String(value.userId),
    title: String(value.title),
    message: String(value.message),
    category: value.category as NotificationCategory,
    read: Boolean(value.read),
    readAt: (value.readAt as Date | null) ?? null,
    entityType: (value.entityType as string | null) ?? null,
    entityId: value.entityId ? String(value.entityId) : null,
    createdAt: value.createdAt as Date,
    updatedAt: value.updatedAt as Date
  };
}

export function publishNotification(userId: string, payload: NotificationPayload): void {
  notificationEvents.emit(userNotificationChannel(userId), payload);
}

export function publishAdminNotification(payload: NotificationPayload): void {
  notificationEvents.emit(adminNotificationChannel(), payload);
}

export function toNotificationPayload(value: Record<string, unknown>): NotificationPayload {
  return toPayload(value);
}

export async function notifyUsers(userIds: Array<string | Types.ObjectId>, input: NotificationInput) {
  const uniqueIds = [...new Set(userIds.map(String))].filter(Boolean);

  if (uniqueIds.length === 0) {
    return [];
  }

  const created = await Notification.create(
    uniqueIds.map((userId) => ({
      userId,
      title: input.title,
      message: input.message,
      category: input.category,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null
    }))
  );

  let adminPayload: NotificationPayload | null = null;

  for (const notification of created) {
    const payload = toPayload(notification.toJSON() as unknown as Record<string, unknown>);
    publishNotification(String(notification.userId), payload);
    adminPayload ??= payload;
  }

  if (adminPayload) {
    publishAdminNotification(adminPayload);
  }

  return created;
}

export async function notifyRole(role: UserRole, input: NotificationInput) {
  const users = await User.find({ role, accountStatus: 'ACTIVE' }).select('_id').lean();
  return notifyUsers(
    users.map((user) => String(user._id)),
    input
  );
}

export async function notifyAdmins(input: NotificationInput) {
  return notifyRole('ADMIN', input);
}

export async function listNotifications(userId: string, options: { unreadOnly?: boolean; limit?: number }) {
  const filter: Record<string, unknown> = { userId };

  if (options.unreadOnly) {
    filter.read = false;
  }

  return Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(options.limit ?? 100)
    .lean()
    .then((items) => items.map((item) => serializeLean(item)));
}

export async function countNotifications(userId: string, unreadOnly = false) {
  const filter: Record<string, unknown> = { userId };

  if (unreadOnly) filter.read = false;

  return Notification.countDocuments(filter);
}

export interface AdminNotificationListOptions extends Pagination {
  q?: string;
  category?: NotificationCategory;
  unreadOnly?: boolean;
}

function buildAdminNotificationFilter(options: AdminNotificationListOptions): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (options.q) {
    const pattern = new RegExp(options.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: pattern }, { message: pattern }];
  }
  if (options.category) filter.category = options.category;
  if (options.unreadOnly) filter.read = false;

  return filter;
}

export async function listAllNotifications(options: AdminNotificationListOptions) {
  const filter = buildAdminNotificationFilter(options);
  const rows = await Notification.find(filter)
    .populate({ path: 'userId', select: 'fullName email role' })
    .sort({ createdAt: -1 })
    .skip((options.page - 1) * options.limit)
    .limit(options.limit)
    .lean();

  return rows.map((row) => {
    const base = serializeLean(row) as Record<string, unknown>;
    const recipient = row.userId && typeof row.userId === 'object' ? (row.userId as unknown as Record<string, unknown>) : null;

    return {
      ...base,
      id: String(base.id),
      userId: recipient ? String(recipient._id) : String(base.userId),
      recipientName: recipient ? String(recipient.fullName ?? 'Unknown user') : 'Unknown user',
      recipientEmail: recipient ? String(recipient.email ?? '—') : '—',
      recipientRole: recipient ? (recipient.role as UserRole | undefined) ?? null : null
    };
  });
}

export async function countAllNotifications(options: AdminNotificationListOptions) {
  return Notification.countDocuments(buildAdminNotificationFilter(options));
}

export async function deleteNotificationById(id: string) {
  const notification = await Notification.findByIdAndDelete(id).lean();
  return notification ? serializeLean(notification) : null;
}

export async function setNotificationReadById(id: string, read: boolean) {
  const notification = await Notification.findByIdAndUpdate(
    id,
    { $set: { read, readAt: read ? new Date() : null } },
    { new: true }
  ).lean();

  return notification ? serializeLean(notification) : null;
}

export async function markNotificationRead(userId: string, id: string, read: boolean) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { $set: { read, readAt: read ? new Date() : null } },
    { new: true }
  ).lean();

  if (!notification) {
    return null;
  }

  return serializeLean(notification);
}

export async function markAllNotificationsRead(userId: string) {
  const result = await Notification.updateMany(
    { userId, read: false },
    { $set: { read: true, readAt: new Date() } }
  );

  return result.modifiedCount;
}

export async function deleteNotification(userId: string, id: string) {
  const notification = await Notification.findOneAndDelete({ _id: id, userId }).lean();

  if (!notification) {
    return null;
  }

  return serializeLean(notification);
}

export async function unreadNotificationCount(userId: string) {
  return Notification.countDocuments({ userId, read: false });
}

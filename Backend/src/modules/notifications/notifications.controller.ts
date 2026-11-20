import type { Request, Response } from 'express';
import type { NotificationCategory, UserRole } from '../../constants/enums';
import { created, ok } from '../../utils/apiResponse';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/pagination';
import {
  adminNotificationChannel,
  countAllNotifications,
  countNotifications,
  deleteNotification,
  deleteNotificationById,
  listAllNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationEvents,
  notifyRole,
  notifyUsers,
  publishAdminNotification,
  setNotificationReadById,
  toNotificationPayload,
  unreadNotificationCount,
  userNotificationChannel,
  type NotificationInput
} from './notification.service';

export function stream(req: Request, res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const channels = [userNotificationChannel(req.auth!.userId)];
  if (req.auth!.role === 'ADMIN') channels.push(adminNotificationChannel());

  const onNotification = (payload: unknown): void => {
    res.write(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  for (const channel of channels) notificationEvents.on(channel, onNotification);
  res.write(': connected\n\n');

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 25_000);

  const cleanup = (): void => {
    clearInterval(heartbeat);
    for (const channel of channels) notificationEvents.off(channel, onNotification);
  };

  req.on('close', cleanup);
  res.on('close', cleanup);
}

export async function list(req: Request, res: Response): Promise<void> {
  const { page, limit, unreadOnly } = req.query as unknown as {
    page?: string;
    limit?: string;
    unreadOnly?: 'true' | 'false';
  };
  const pagination = {
    page: Number(page ?? 1),
    limit: Number(limit ?? 20)
  };
  const unreadOnlyValue = unreadOnly === 'true';
  const items = await listNotifications(req.auth!.userId, {
    unreadOnly: unreadOnlyValue,
    limit: pagination.limit
  });
  const [unread, total] = await Promise.all([
    unreadNotificationCount(req.auth!.userId),
    countNotifications(req.auth!.userId, unreadOnlyValue)
  ]);
  const meta = { ...paginationMeta(pagination, total), unread };

  res.json(ok(items, undefined, meta));
}

export async function listAdmin(req: Request, res: Response): Promise<void> {
  const { page, limit, q, category, unreadOnly } = req.query as unknown as {
    page?: string;
    limit?: string;
    q?: string;
    category?: NotificationCategory;
    unreadOnly?: 'true' | 'false';
  };
  const pagination = {
    page: Number(page ?? 1),
    limit: Number(limit ?? 20)
  };
  const options = {
    ...pagination,
    q,
    category,
    unreadOnly: unreadOnly === 'true'
  };
  const [items, total, unread] = await Promise.all([
    listAllNotifications(options),
    countAllNotifications(options),
    countAllNotifications({ ...options, unreadOnly: true })
  ]);

  res.json(ok(items, undefined, { ...paginationMeta(pagination, total), unread }));
}

export async function removeAdmin(req: Request, res: Response): Promise<void> {
  const notification = await deleteNotificationById(req.params.id);

  if (!notification) {
    throw ApiError.notFound('Notification not found', 'NOTIFICATION_NOT_FOUND');
  }

  publishAdminNotification(toNotificationPayload(notification as unknown as Record<string, unknown>));
  res.status(204).send();
}

export async function setReadAdmin(req: Request, res: Response): Promise<void> {
  const notification = await setNotificationReadById(req.params.id, req.body.read as boolean);

  if (!notification) {
    throw ApiError.notFound('Notification not found', 'NOTIFICATION_NOT_FOUND');
  }

  publishAdminNotification(toNotificationPayload(notification as unknown as Record<string, unknown>));
  res.json(ok(notification));
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const notification = await markNotificationRead(
    req.auth!.userId,
    req.params.id,
    Boolean((req.body as { read: boolean }).read)
  );

  if (!notification) {
    throw ApiError.notFound('Notification not found', 'NOTIFICATION_NOT_FOUND');
  }

  res.json(ok(notification, 'Notification updated'));
}

export async function markAllRead(req: Request, res: Response): Promise<void> {
  const count = await markAllNotificationsRead(req.auth!.userId);
  res.json(ok({ updated: count }, 'Notifications updated'));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const notification = await deleteNotification(req.auth!.userId, req.params.id);

  if (!notification) {
    throw ApiError.notFound('Notification not found', 'NOTIFICATION_NOT_FOUND');
  }

  res.status(204).send();
}

export async function create(req: Request, res: Response): Promise<void> {
  const body = req.body as {
    title: string;
    message: string;
    category: NotificationInput['category'];
    userId?: string;
    role?: UserRole;
    entityType?: string | null;
    entityId?: string | null;
  };
  const input: NotificationInput = {
    title: body.title,
    message: body.message,
    category: body.category,
    entityType: body.entityType ?? null,
    entityId: body.entityId ?? null
  };
  const notifications = body.userId
    ? await notifyUsers([body.userId], input)
    : await notifyRole(body.role ?? 'RESIDENT', input);

  res.status(201).json(created(notifications, 'Notification sent'));
}

import { model, Schema, type Model, type Types } from 'mongoose';
import { NOTIFICATION_CATEGORIES, type NotificationCategory } from '../constants/enums';
import { applyToJson } from './toJson';

export interface INotification {
  userId: Types.ObjectId;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  readAt: Date | null;
  entityType: string | null;
  entityId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    category: { type: String, enum: NOTIFICATION_CATEGORIES, required: true, default: 'SYSTEM' },
    read: { type: Boolean, required: true, default: false },
    readAt: { type: Date, default: null },
    entityType: { type: String, default: null },
    entityId: { type: Schema.Types.ObjectId, default: null }
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, createdAt: -1 });
applyToJson(notificationSchema);

export const Notification: Model<INotification> = model<INotification>('Notification', notificationSchema);

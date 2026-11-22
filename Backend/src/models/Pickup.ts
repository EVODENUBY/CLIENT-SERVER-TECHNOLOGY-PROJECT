import { model, Schema, type Model, type Types } from 'mongoose';
import { PICKUP_STATUSES, type PickupStatus } from '../constants/enums';
import { applyToJson } from './toJson';

export interface IPickup {
  scheduleId: Types.ObjectId;
  zoneId: Types.ObjectId;
  truckId: Types.ObjectId;
  scheduledDate: Date;
  startTime: string | null;
  endTime: string | null;
  expectedDeadline: Date | null;
  status: PickupStatus;
  completedAt: Date | null;
  statusReason: string | null;
  recordedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const pickupSchema = new Schema<IPickup>(
  {
    scheduleId: { type: Schema.Types.ObjectId, ref: 'Schedule', required: true },
    zoneId: { type: Schema.Types.ObjectId, ref: 'Zone', required: true },
    truckId: { type: Schema.Types.ObjectId, ref: 'Truck', required: true },
    scheduledDate: { type: Date, required: true },
    startTime: { type: String, default: null },
    endTime: { type: String, default: null },
    expectedDeadline: { type: Date, default: null },
    status: { type: String, enum: PICKUP_STATUSES, required: true, default: 'PENDING' },
    completedAt: { type: Date, default: null },
    statusReason: { type: String, default: null },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true }
);

pickupSchema.index({ scheduleId: 1, scheduledDate: 1 }, { unique: true });
pickupSchema.index({ status: 1, scheduledDate: 1 });
pickupSchema.index({ zoneId: 1, scheduledDate: 1 });
pickupSchema.index({ truckId: 1, scheduledDate: 1 });
applyToJson(pickupSchema);

export const Pickup: Model<IPickup> = model<IPickup>('Pickup', pickupSchema);

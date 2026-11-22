import { model, Schema, type Model, type Types } from 'mongoose';
import {
  ACTIVE_SCHEDULE_STATUSES,
  SCHEDULE_STATUSES,
  WEEKDAYS,
  type ScheduleStatus,
  type Weekday
} from '../constants/enums';
import { applyToJson } from './toJson';

export interface ISchedule {
  zoneId: Types.ObjectId;
  truckId: Types.ObjectId;
  weekday: Weekday;
  startTime: string | null;
  endTime: string | null;
  status: ScheduleStatus;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const scheduleSchema = new Schema<ISchedule>(
  {
    zoneId: { type: Schema.Types.ObjectId, ref: 'Zone', required: true },
    truckId: { type: Schema.Types.ObjectId, ref: 'Truck', required: true },
    weekday: { type: String, enum: WEEKDAYS, required: true },
    startTime: { type: String, default: null },
    endTime: { type: String, default: null },
    status: { type: String, enum: SCHEDULE_STATUSES, required: true, default: 'DRAFT' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true }
);

const activeOnly = { status: { $in: [...ACTIVE_SCHEDULE_STATUSES] } };

scheduleSchema.index({ zoneId: 1, weekday: 1 }, { unique: true, partialFilterExpression: activeOnly });
scheduleSchema.index({ truckId: 1, weekday: 1 }, { unique: true, partialFilterExpression: activeOnly });
scheduleSchema.index({ status: 1, weekday: 1 });
applyToJson(scheduleSchema);

export const Schedule: Model<ISchedule> = model<ISchedule>('Schedule', scheduleSchema);

import { model, Schema, type Model } from 'mongoose';
import { TRUCK_STATUSES, type TruckStatus } from '../constants/enums';
import { applyToJson } from './toJson';

export interface ITruck {
  fleetCode: string;
  normalizedFleetCode: string;
  registrationNumber: string;
  normalizedRegistrationNumber: string;
  displayName: string | null;
  status: TruckStatus;
  capacity: number | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const truckSchema = new Schema<ITruck>(
  {
    fleetCode: { type: String, required: true, trim: true },
    normalizedFleetCode: { type: String, required: true, unique: true },
    registrationNumber: { type: String, required: true, trim: true },
    normalizedRegistrationNumber: { type: String, required: true, unique: true },
    displayName: { type: String, default: null },
    status: { type: String, enum: TRUCK_STATUSES, required: true, default: 'AVAILABLE' },
    capacity: { type: Number, default: null },
    notes: { type: String, default: null }
  },
  { timestamps: true }
);

truckSchema.index({ status: 1 });
applyToJson(truckSchema);

export const Truck: Model<ITruck> = model<ITruck>('Truck', truckSchema);

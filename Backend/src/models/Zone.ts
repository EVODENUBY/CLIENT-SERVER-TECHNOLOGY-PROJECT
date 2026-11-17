import { model, Schema, type Model } from 'mongoose';
import { applyToJson } from './toJson';

export interface IZone {
  name: string;
  normalizedName: string;
  description: string | null;
  addressLabel: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const zoneSchema = new Schema<IZone>(
  {
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, required: true, unique: true },
    description: { type: String, default: null },
    addressLabel: { type: String, default: null },
    isActive: { type: Boolean, required: true, default: true }
  },
  { timestamps: true }
);

zoneSchema.index({ isActive: 1, name: 1 });
applyToJson(zoneSchema);

export const Zone: Model<IZone> = model<IZone>('Zone', zoneSchema);

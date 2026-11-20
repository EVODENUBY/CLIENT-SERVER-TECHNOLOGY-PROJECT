import { model, Schema, type Model, type Types } from 'mongoose';
import { VERIFICATION_STATUSES, type VerificationStatus } from '../constants/enums';
import { applyToJson } from './toJson';

export interface IResident {
  userId: Types.ObjectId;
  district: string | null;
  sector: string | null;
  cell: string | null;
  street: string | null;
  landmark: string | null;
  requestedZoneId: Types.ObjectId | null;
  verifiedZoneId: Types.ObjectId | null;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  verifiedBy: Types.ObjectId | null;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const residentSchema = new Schema<IResident>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    district: { type: String, trim: true, default: null },
    sector: { type: String, trim: true, default: null },
    cell: { type: String, trim: true, default: null },
    street: { type: String, trim: true, default: null },
    landmark: { type: String, trim: true, default: null },
    requestedZoneId: { type: Schema.Types.ObjectId, ref: 'Zone', default: null },
    verifiedZoneId: { type: Schema.Types.ObjectId, ref: 'Zone', default: null },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      required: true,
      default: 'PENDING'
    },
    verificationNote: { type: String, default: null },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

residentSchema.index({ verificationStatus: 1, requestedZoneId: 1 });
residentSchema.index({ verifiedZoneId: 1 });
applyToJson(residentSchema);

export const Resident: Model<IResident> = model<IResident>('Resident', residentSchema);

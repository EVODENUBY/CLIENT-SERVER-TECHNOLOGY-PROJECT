import { model, Schema, type HydratedDocument, type Model } from 'mongoose';
import { ACCOUNT_STATUSES, USER_ROLES, type AccountStatus, type UserRole } from '../constants/enums';
import { applyToJson } from './toJson';

export interface IUser {
  authSubject: string;
  fullName: string;
  email: string;
  normalizedEmail: string;
  passwordHash: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    authSubject: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    normalizedEmail: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, required: true, default: 'RESIDENT' },
    accountStatus: { type: String, enum: ACCOUNT_STATUSES, required: true, default: 'ACTIVE' }
  },
  { timestamps: true }
);

userSchema.index({ role: 1, accountStatus: 1 });
applyToJson(userSchema, ['passwordHash', 'normalizedEmail']);

export type UserDocument = HydratedDocument<IUser>;

export const User: Model<IUser> = model<IUser>('User', userSchema);

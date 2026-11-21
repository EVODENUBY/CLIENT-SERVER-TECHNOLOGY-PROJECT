import { Types, type FilterQuery } from 'mongoose';
import type { AccountStatus, PickupStatus, VerificationStatus } from '../../constants/enums';
import { Resident, User, Zone, type IResident } from '../../models';
import { serializeLean } from '../../models/toJson';
import { ApiError } from '../../utils/ApiError';
import { isDuplicateKeyError } from '../../utils/mongoErrors';
import { normalizeText } from '../../utils/normalize';
import { paginationMeta, type Pagination } from '../../utils/pagination';
import { notifyAdmins, notifyUsers } from '../notifications/notification.service';
import { listPickups, markOverduePickups } from '../pickups/pickups.service';

type PopulatedResident = Record<string, unknown> & {
  _id: unknown;
  userId?: { _id?: unknown; fullName?: string; email?: string; accountStatus?: AccountStatus; createdAt?: Date } | string;
  requestedZoneId?: { _id?: unknown; name?: string } | string | null;
  verifiedZoneId?: { _id?: unknown; name?: string } | string | null;
};

export interface EnrichedResident extends Record<string, unknown> {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  accountStatus: AccountStatus;
  district: string | null;
  sector: string | null;
  cell: string | null;
  street: string | null;
  landmark: string | null;
  requestedZoneId: string | null;
  verifiedZoneId: string | null;
  verificationStatus: VerificationStatus;
  zoneName: string;
}

export interface ResidentListOptions extends Pagination {
  q?: string;
  status?: VerificationStatus;
  accountStatus?: AccountStatus;
  zoneId?: string;
}

export interface MyPickupListOptions extends Pagination {
  status?: PickupStatus;
  from?: Date;
  to?: Date;
}

export interface OwnResidentInput {
  zoneId?: string | null;
  fullName?: string;
  email?: string;
  district?: string;
  sector?: string;
  cell?: string;
  street?: string;
  landmark?: string | null;
}

export interface VerificationInput {
  status: 'VERIFIED' | 'REJECTED';
  zoneId?: string;
  note?: string | null;
}

function populatedId(value: unknown): string {
  if (!value || typeof value === 'string') return typeof value === 'string' ? value : '';
  const object = value as { _id?: unknown };
  return String(object._id ?? '');
}

function enrichResident(value: PopulatedResident): EnrichedResident {
  const base = serializeLean(value) as Record<string, unknown>;
  const user = typeof value.userId === 'string' ? null : value.userId;
  const requestedZone =
    !value.requestedZoneId || typeof value.requestedZoneId === 'string' ? null : value.requestedZoneId;
  const verifiedZone =
    !value.verifiedZoneId || typeof value.verifiedZoneId === 'string' ? null : value.verifiedZoneId;

  return {
    ...base,
    id: String(base.id),
    verificationStatus: base.verificationStatus as VerificationStatus,
    userId: populatedId(value.userId),
    fullName: user?.fullName ?? 'Unknown resident',
    email: user?.email ?? '',
    accountStatus: user?.accountStatus ?? 'ACTIVE',
    district: (base.district as string | null) ?? null,
    sector: (base.sector as string | null) ?? null,
    cell: (base.cell as string | null) ?? null,
    street: (base.street as string | null) ?? null,
    landmark: (base.landmark as string | null) ?? null,
    joined: user?.createdAt ?? (base.createdAt as Date),
    requestedZoneId: value.requestedZoneId ? populatedId(value.requestedZoneId) : null,
    requestedZoneName: requestedZone?.name ?? null,
    verifiedZoneId: value.verifiedZoneId ? populatedId(value.verifiedZoneId) : null,
    verifiedZoneName: verifiedZone?.name ?? null,
    zoneName: verifiedZone?.name ?? requestedZone?.name ?? 'Unassigned'
  };
}

const RESIDENT_POPULATE = [
  { path: 'userId', select: 'fullName email accountStatus createdAt' },
  { path: 'requestedZoneId', select: 'name' },
  { path: 'verifiedZoneId', select: 'name' }
];

async function buildFilter(options: ResidentListOptions): Promise<FilterQuery<IResident>> {
  const filter: FilterQuery<IResident> = {};

  if (options.status) filter.verificationStatus = options.status;
  if (options.accountStatus) {
    const users = await User.find({ accountStatus: options.accountStatus }).select('_id').lean();
    filter.userId = { $in: users.map((user) => user._id) };
  }
  if (options.zoneId) {
    filter.$or = [{ requestedZoneId: options.zoneId }, { verifiedZoneId: options.zoneId }];
  }
  if (options.q) {
    const pattern = new RegExp(options.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const [matchingUsers, matchingZones] = await Promise.all([
      User.find({ $or: [{ fullName: pattern }, { email: pattern }] }).select('_id').lean(),
      Zone.find({ name: pattern }).select('_id').lean()
    ]);

    filter.$and = [
      ...(filter.$and ?? []),
      {
        $or: [
          { userId: { $in: matchingUsers.map((user) => user._id) } },
          { requestedZoneId: { $in: matchingZones.map((zone) => zone._id) } },
          { verifiedZoneId: { $in: matchingZones.map((zone) => zone._id) } },
          { district: pattern },
          { sector: pattern },
          { cell: pattern },
          { street: pattern },
          { landmark: pattern }
        ]
      }
    ];
  }

  return filter;
}

export async function listResidents(options: ResidentListOptions) {
  const filter = await buildFilter(options);
  const rows = await Resident.find(filter)
    .populate(RESIDENT_POPULATE)
    .sort({ createdAt: -1 })
    .skip((options.page - 1) * options.limit)
    .limit(options.limit)
    .lean();

  const items = (rows as unknown as PopulatedResident[]).map(enrichResident);
  const total = await Resident.countDocuments(filter);

  return { items, meta: paginationMeta(options, total) };
}

export async function getResident(id: string) {
  const resident = await Resident.findById(id).populate(RESIDENT_POPULATE).lean();

  if (!resident) {
    throw ApiError.notFound('Resident not found', 'RESIDENT_NOT_FOUND');
  }

  return enrichResident(resident as unknown as PopulatedResident);
}

export async function getOwnResident(userId: string) {
  const resident = await Resident.findOne({ userId }).populate(RESIDENT_POPULATE).lean();

  if (!resident) {
    throw ApiError.notFound('Resident profile not found', 'RESIDENT_NOT_FOUND');
  }

  return enrichResident(resident as unknown as PopulatedResident);
}

export async function getMyPickups(userId: string, options: MyPickupListOptions) {
  const resident = await getOwnResident(userId);

  if (!resident.verifiedZoneId || resident.accountStatus !== 'ACTIVE') {
    return { items: [], meta: paginationMeta(options, 0) };
  }

  await markOverduePickups();
  return listPickups({ ...options, zoneId: resident.verifiedZoneId });
}

async function assertEmailAvailable(email: string, excludeUserId: string): Promise<void> {
  const existing = await User.findOne({
    normalizedEmail: normalizeText(email),
    _id: { $ne: excludeUserId }
  }).lean();

  if (existing) {
    throw ApiError.conflict('Email is already registered', 'EMAIL_IN_USE');
  }
}

async function assertZoneActive(zoneId: string): Promise<void> {
  const zone = await Zone.findById(zoneId);

  if (!zone || !zone.isActive) {
    throw ApiError.badRequest('Select an active zone', 'INACTIVE_ZONE');
  }
}

export async function updateOwnResident(userId: string, input: OwnResidentInput) {
  const resident = await Resident.findOne({ userId });

  if (!resident) {
    throw ApiError.notFound('Resident profile not found', 'RESIDENT_NOT_FOUND');
  }

  if (input.email) {
    await assertEmailAvailable(input.email, userId);
  }

  const finalZoneId = input.zoneId !== undefined ? input.zoneId ?? '' : String(resident.requestedZoneId ?? '');
  const zoneChanged = input.zoneId !== undefined && String(resident.requestedZoneId ?? '') !== finalZoneId;
  const addressChanged =
    (input.district !== undefined && String(resident.district ?? '') !== input.district) ||
    (input.sector !== undefined && String(resident.sector ?? '') !== input.sector) ||
    (input.cell !== undefined && String(resident.cell ?? '') !== input.cell) ||
    (input.street !== undefined && String(resident.street ?? '') !== input.street) ||
    (input.landmark !== undefined && String(resident.landmark ?? '') !== String(input.landmark ?? ''));
  const needsReview =
    resident.verificationStatus !== 'PENDING' || !resident.requestedZoneId;
  const submissionChanged = zoneChanged || addressChanged || needsReview;

  if (submissionChanged && !finalZoneId) {
    throw ApiError.badRequest('A collection zone is required', 'ZONE_REQUIRED');
  }
  if (submissionChanged && finalZoneId) {
    await assertZoneActive(finalZoneId);
  }

  let residentTouched = false;

  try {
    if (input.fullName || input.email) {
      await User.findByIdAndUpdate(
        userId,
        {
          $set: {
            ...(input.fullName ? { fullName: input.fullName } : {}),
            ...(input.email
              ? { email: input.email, normalizedEmail: normalizeText(input.email) }
              : {})
          }
        },
        { runValidators: true }
      );
    }

    if (input.district !== undefined) {
      resident.district = input.district;
      residentTouched = true;
    }
    if (input.sector !== undefined) {
      resident.sector = input.sector;
      residentTouched = true;
    }
    if (input.cell !== undefined) {
      resident.cell = input.cell;
      residentTouched = true;
    }
    if (input.street !== undefined) {
      resident.street = input.street;
      residentTouched = true;
    }
    if (input.landmark !== undefined) {
      resident.landmark = input.landmark || null;
      residentTouched = true;
    }

    if (submissionChanged) {
      resident.requestedZoneId = finalZoneId ? new Types.ObjectId(finalZoneId) : null;
      resident.verifiedZoneId = null;
      resident.verificationStatus = 'PENDING';
      resident.verificationNote = null;
      resident.verifiedBy = null;
      resident.verifiedAt = null;
      residentTouched = true;
    }

    if (residentTouched) {
      await resident.save();
    }
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('Email is already registered', 'EMAIL_IN_USE');
    }
    throw error;
  }

  if (submissionChanged) {
    await notifyAdmins({
      title: 'Zone request submitted',
      message: 'A resident submitted an address and zone assignment request.',
      category: 'RESIDENTS',
      entityType: 'Resident',
      entityId: resident._id
    });
  }

  return getOwnResident(userId);
}

export async function verifyResident(id: string, input: VerificationInput, actorUserId: string) {
  const resident = await Resident.findById(id);

  if (!resident) {
    throw ApiError.notFound('Resident not found', 'RESIDENT_NOT_FOUND');
  }

  const zoneId = input.status === 'VERIFIED' ? input.zoneId ?? String(resident.requestedZoneId ?? '') : null;

  if (input.status === 'VERIFIED' && !zoneId) {
    throw ApiError.badRequest('A requested zone is required for verification', 'ZONE_REQUIRED');
  }

  if (zoneId) {
    await assertZoneActive(zoneId);
  }

  resident.verificationStatus = input.status;
  resident.verifiedZoneId = input.status === 'VERIFIED' && zoneId ? new Types.ObjectId(zoneId) : null;
  resident.verificationNote = input.note ?? null;
  resident.verifiedBy = input.status === 'VERIFIED' ? new Types.ObjectId(actorUserId) : null;
  resident.verifiedAt = input.status === 'VERIFIED' ? new Date() : null;
  await resident.save();

  await notifyUsers([String(resident.userId)], {
    title: input.status === 'VERIFIED' ? 'Zone verified' : 'Zone request rejected',
    message:
      input.status === 'VERIFIED'
        ? 'Your residential zone has been verified. Published schedules are now available.'
        : `Your zone request was rejected.${input.note ? ` Reason: ${input.note}` : ''}`,
    category: 'RESIDENTS',
    entityType: 'Resident',
    entityId: resident._id
  });

  return getResident(id);
}

export async function updateResidentAccountStatus(id: string, accountStatus: AccountStatus) {
  const resident = await Resident.findById(id);

  if (!resident) {
    throw ApiError.notFound('Resident not found', 'RESIDENT_NOT_FOUND');
  }

  const user = await User.findByIdAndUpdate(
    resident.userId,
    { $set: { accountStatus } },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw ApiError.notFound('Resident account not found', 'USER_NOT_FOUND');
  }

  if (accountStatus === 'SUSPENDED') {
    await notifyUsers([String(resident.userId)], {
      title: 'Account suspended',
      message: 'Your PWCS account has been suspended. Contact an administrator for details.',
      category: 'RESIDENTS',
      entityType: 'User',
      entityId: user._id
    });
  }

  return getResident(id);
}

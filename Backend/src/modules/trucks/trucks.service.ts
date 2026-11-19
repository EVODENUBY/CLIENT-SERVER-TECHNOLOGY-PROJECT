import type { FilterQuery } from 'mongoose';
import { Truck, type ITruck } from '../../models';
import { serializeLean } from '../../models/toJson';
import type { TruckStatus } from '../../constants/enums';
import { ApiError } from '../../utils/ApiError';
import { isDuplicateKeyError } from '../../utils/mongoErrors';
import { escapeRegex, normalizeText } from '../../utils/normalize';
import { paginationMeta, type Pagination } from '../../utils/pagination';

export interface TruckListOptions extends Pagination {
  q?: string;
  status?: TruckStatus;
}

export interface TruckInput {
  fleetCode: string;
  registrationNumber: string;
  displayName?: string | null;
  status?: TruckStatus;
  capacity?: number | null;
  notes?: string | null;
}

function buildFilter(options: TruckListOptions): FilterQuery<ITruck> {
  const filter: FilterQuery<ITruck> = {};

  if (options.status) {
    filter.status = options.status;
  }

  if (options.q) {
    const pattern = { $regex: escapeRegex(options.q), $options: 'i' };
    filter.$or = [{ fleetCode: pattern }, { registrationNumber: pattern }, { displayName: pattern }];
  }

  return filter;
}

export async function listTrucks(options: TruckListOptions) {
  const filter = buildFilter(options);
  const [items, total] = await Promise.all([
    Truck.find(filter)
      .sort({ fleetCode: 1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Truck.countDocuments(filter)
  ]);

  return { items: items.map(serializeLean), meta: paginationMeta(options, total) };
}

export async function getTruck(id: string) {
  const truck = await Truck.findById(id).lean();

  if (!truck) {
    throw ApiError.notFound('Truck not found', 'TRUCK_NOT_FOUND');
  }

  return serializeLean(truck);
}

export async function createTruck(input: TruckInput) {
  try {
    return await Truck.create({
      fleetCode: input.fleetCode,
      normalizedFleetCode: normalizeText(input.fleetCode),
      registrationNumber: input.registrationNumber,
      normalizedRegistrationNumber: normalizeText(input.registrationNumber),
      displayName: input.displayName ?? null,
      status: input.status ?? 'AVAILABLE',
      capacity: input.capacity ?? null,
      notes: input.notes ?? null
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('Fleet code or registration number already exists', 'TRUCK_DUPLICATE');
    }
    throw error;
  }
}

export async function updateTruck(id: string, input: Partial<TruckInput>) {
  const update: Record<string, unknown> = { ...input };

  if (input.fleetCode !== undefined) {
    update.normalizedFleetCode = normalizeText(input.fleetCode);
  }

  if (input.registrationNumber !== undefined) {
    update.normalizedRegistrationNumber = normalizeText(input.registrationNumber);
  }

  try {
    const truck = await Truck.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true });

    if (!truck) {
      throw ApiError.notFound('Truck not found', 'TRUCK_NOT_FOUND');
    }

    return truck;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('Fleet code or registration number already exists', 'TRUCK_DUPLICATE');
    }
    throw error;
  }
}

export async function deactivateTruck(id: string) {
  const truck = await Truck.findByIdAndUpdate(id, { $set: { status: 'INACTIVE' } }, { new: true });

  if (!truck) {
    throw ApiError.notFound('Truck not found', 'TRUCK_NOT_FOUND');
  }

  return truck;
}

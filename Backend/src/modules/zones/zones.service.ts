import type { FilterQuery } from 'mongoose';
import { Zone, type IZone } from '../../models';
import { serializeLean } from '../../models/toJson';
import { ApiError } from '../../utils/ApiError';
import { isDuplicateKeyError } from '../../utils/mongoErrors';
import { escapeRegex, normalizeText } from '../../utils/normalize';
import { paginationMeta, type Pagination } from '../../utils/pagination';

const PUBLIC_FIELDS = 'name description addressLabel isActive createdAt updatedAt';

export interface ZoneListOptions extends Pagination {
  q?: string;
  isActive?: 'true' | 'false';
}

export interface ZoneInput {
  name: string;
  description?: string | null;
  addressLabel?: string | null;
}

function buildFilter(options: ZoneListOptions, publicOnly: boolean): FilterQuery<IZone> {
  const filter: FilterQuery<IZone> = {};

  if (publicOnly) {
    filter.isActive = true;
  } else if (options.isActive) {
    filter.isActive = options.isActive === 'true';
  }

  if (options.q) {
    filter.name = { $regex: escapeRegex(options.q), $options: 'i' };
  }

  return filter;
}

export async function listZones(options: ZoneListOptions, publicOnly = false) {
  const filter = buildFilter(options, publicOnly);
  const query = Zone.find(filter);

  if (publicOnly) {
    query.select(PUBLIC_FIELDS);
  }

  const [items, total] = await Promise.all([
    query
      .sort({ name: 1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Zone.countDocuments(filter)
  ]);

  return { items: items.map(serializeLean), meta: paginationMeta(options, total) };
}

export async function getZone(id: string, publicOnly = false) {
  const filter: FilterQuery<IZone> = publicOnly ? { _id: id, isActive: true } : { _id: id };
  const query = Zone.findOne(filter);

  if (publicOnly) {
    query.select(PUBLIC_FIELDS);
  }

  const zone = await query.lean();

  if (!zone) {
    throw ApiError.notFound('Zone not found', 'ZONE_NOT_FOUND');
  }

  return serializeLean(zone);
}

export async function createZone(input: ZoneInput) {
  try {
    return await Zone.create({
      name: input.name,
      normalizedName: normalizeText(input.name),
      description: input.description ?? null,
      addressLabel: input.addressLabel ?? null
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('A zone with this name already exists', 'ZONE_NAME_CONFLICT');
    }
    throw error;
  }
}

export async function updateZone(id: string, input: Partial<ZoneInput>) {
  const update: Record<string, unknown> = { ...input };

  if (input.name !== undefined) {
    update.normalizedName = normalizeText(input.name);
  }

  try {
    const zone = await Zone.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true });

    if (!zone) {
      throw ApiError.notFound('Zone not found', 'ZONE_NOT_FOUND');
    }

    return zone;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('A zone with this name already exists', 'ZONE_NAME_CONFLICT');
    }
    throw error;
  }
}

export async function deactivateZone(id: string) {
  const zone = await Zone.findByIdAndUpdate(id, { $set: { isActive: false } }, { new: true });

  if (!zone) {
    throw ApiError.notFound('Zone not found', 'ZONE_NOT_FOUND');
  }

  return zone;
}

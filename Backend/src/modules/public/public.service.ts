import { Pickup, Resident, Schedule, Truck, Zone } from '../../models';
import { serializeLean } from '../../models/toJson';
import { ApiError } from '../../utils/ApiError';
import { getNextPickup } from '../zones/zones.service';

type NextPickup = Awaited<ReturnType<typeof getNextPickup>>;

async function findNextPickup(zoneId: string): Promise<NextPickup | null> {
  try {
    return await getNextPickup(zoneId);
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NEXT_PICKUP_NOT_FOUND') return null;
    throw error;
  }
}

export async function getPublicOverview() {
  const [activeZonesCount, publishedSchedulesCount, activeTrucksCount, scheduledPickupsCount, registeredResidentsCount] =
    await Promise.all([
      Zone.countDocuments({ isActive: true }),
      Schedule.countDocuments({ status: 'PUBLISHED' }),
      Truck.countDocuments({ status: 'AVAILABLE' }),
      Pickup.countDocuments({ status: { $ne: 'CANCELLED' } }),
      Resident.countDocuments()
    ]);

  const zones = await Zone.find({ isActive: true })
    .select('name description addressLabel isActive createdAt updatedAt')
    .sort({ name: 1 })
    .limit(100)
    .lean();

  const zoneSummaries = await Promise.all(
    zones.map(async (zone) => ({
      ...serializeLean(zone),
      nextPickup: await findNextPickup(String(zone._id))
    }))
  );

  const nextPickup =
    zoneSummaries
      .map((zone) => zone.nextPickup)
      .filter((pickup): pickup is NextPickup => pickup !== null)
      .sort((a, b) => new Date(a.nextPickupDate).getTime() - new Date(b.nextPickupDate).getTime())[0] ?? null;

  return {
    stats: {
      activeZones: activeZonesCount,
      publishedSchedules: publishedSchedulesCount,
      activeTrucks: activeTrucksCount,
      scheduledPickups: scheduledPickupsCount,
      registeredResidents: registeredResidentsCount
    },
    zones: zoneSummaries,
    nextPickup
  };
}

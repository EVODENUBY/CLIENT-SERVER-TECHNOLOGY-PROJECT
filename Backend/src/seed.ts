import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { scoped } from './logger';
import { Truck, User, Zone } from './models';
import { normalizeText } from './utils/normalize';

const logger = scoped('seed');
const SALT_ROUNDS = 12;

const zones = [
  { name: 'Central Zone', description: 'Downtown and central wards', addressLabel: 'Central' },
  { name: 'North Zone', description: 'Northern residential wards', addressLabel: 'North' },
  { name: 'South Zone', description: 'Southern residential wards', addressLabel: 'South' }
];

const trucks = [
  { fleetCode: 'TRUCK-001', registrationNumber: 'REG-001', displayName: 'Green Hauler 1', capacity: 800 },
  { fleetCode: 'TRUCK-002', registrationNumber: 'REG-002', displayName: 'Green Hauler 2', capacity: 800 },
  { fleetCode: 'TRUCK-003', registrationNumber: 'REG-003', displayName: 'Green Hauler 3', capacity: 1200 }
];

async function seedAdmin(): Promise<void> {
  if (env.SEED_ADMIN_PASSWORD.length < 8) {
    throw new Error('Set SEED_ADMIN_PASSWORD to at least 8 characters before running seed');
  }

  const normalizedEmail = normalizeText(env.SEED_ADMIN_EMAIL);
  const existing = await User.findOne({ normalizedEmail });

  if (existing) {
    logger.info('admin already exists', { email: env.SEED_ADMIN_EMAIL });
    return;
  }

  await User.create({
    authSubject: randomUUID(),
    fullName: env.SEED_ADMIN_NAME,
    email: env.SEED_ADMIN_EMAIL,
    normalizedEmail,
    passwordHash: await bcrypt.hash(env.SEED_ADMIN_PASSWORD, SALT_ROUNDS),
    role: 'ADMIN'
  });

  logger.success('admin created', { email: env.SEED_ADMIN_EMAIL });
}

async function seedZones(): Promise<void> {
  for (const zone of zones) {
    await Zone.updateOne(
      { normalizedName: normalizeText(zone.name) },
      {
        $setOnInsert: {
          name: zone.name,
          normalizedName: normalizeText(zone.name),
          description: zone.description,
          addressLabel: zone.addressLabel,
          isActive: true
        }
      },
      { upsert: true }
    );
  }

  logger.success('zones seeded', { count: zones.length });
}

async function seedTrucks(): Promise<void> {
  for (const truck of trucks) {
    await Truck.updateOne(
      { normalizedFleetCode: normalizeText(truck.fleetCode) },
      {
        $setOnInsert: {
          fleetCode: truck.fleetCode,
          normalizedFleetCode: normalizeText(truck.fleetCode),
          registrationNumber: truck.registrationNumber,
          normalizedRegistrationNumber: normalizeText(truck.registrationNumber),
          displayName: truck.displayName,
          status: 'AVAILABLE',
          capacity: truck.capacity,
          notes: null
        }
      },
      { upsert: true }
    );
  }

  logger.success('trucks seeded', { count: trucks.length });
}

async function run(): Promise<void> {
  await connectDatabase();
  await seedAdmin();
  await seedZones();
  await seedTrucks();
  await disconnectDatabase();
}

void run().catch((error: unknown) => {
  logger.error('seed failed', { error: String(error) });
  process.exit(1);
});

import { Router } from 'express';
import analyticsRoutes from '../../modules/analytics/analytics.routes';
import auditRoutes from '../../modules/audit/audit.routes';
import authRoutes from '../../modules/auth/auth.routes';
import adminResidentRoutes from '../../modules/residents/admin-residents.routes';
import adminNotificationRoutes from '../../modules/notifications/admin-notifications.routes';
import notificationRoutes from '../../modules/notifications/notifications.routes';
import pickupRoutes from '../../modules/pickups/pickups.routes';
import publicRoutes from '../../modules/public/public.routes';
import residentRoutes from '../../modules/residents/residents.routes';
import scheduleRoutes from '../../modules/schedules/schedules.routes';
import truckRoutes from '../../modules/trucks/trucks.routes';
import zoneRoutes from '../../modules/zones/zones.routes';
import { ok } from '../../utils/apiResponse';

const router = Router();

router.get('/', (_req, res) => {
  res.json(ok({ name: 'PWCS API', version: 'v1' }));
});

router.use('/auth', authRoutes);
router.use('/public', publicRoutes);
router.use('/zones', zoneRoutes);
router.use('/trucks', truckRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/residents', residentRoutes);
router.use('/admin/residents', adminResidentRoutes);
router.use('/pickups', pickupRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin/notifications', adminNotificationRoutes);
router.use('/audit', auditRoutes);

export default router;

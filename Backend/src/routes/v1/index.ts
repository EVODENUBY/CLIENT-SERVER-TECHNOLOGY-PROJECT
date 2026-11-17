import { Router } from 'express';
import authRoutes from '../../modules/auth/auth.routes';
import truckRoutes from '../../modules/trucks/trucks.routes';
import zoneRoutes from '../../modules/zones/zones.routes';
import { ok } from '../../utils/apiResponse';

const router = Router();

router.get('/', (_req, res) => {
  res.json(ok({ name: 'PWCS API', version: 'v1' }));
});

router.use('/auth', authRoutes);
router.use('/zones', zoneRoutes);
router.use('/trucks', truckRoutes);

export default router;

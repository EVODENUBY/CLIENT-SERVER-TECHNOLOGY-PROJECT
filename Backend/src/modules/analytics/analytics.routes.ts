import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { analyticsQuerySchema } from '../../validators/analytics';
import * as controller from './analytics.controller';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/summary', validate(analyticsQuerySchema), asyncHandler(controller.summary));
router.get('/missed-pickups', validate(analyticsQuerySchema), asyncHandler(controller.missed));

export default router;

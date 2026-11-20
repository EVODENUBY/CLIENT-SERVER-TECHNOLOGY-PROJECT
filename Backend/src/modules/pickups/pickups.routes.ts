import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createPickupSchema,
  generatePickupsSchema,
  getPickupSchema,
  listPickupsSchema,
  updatePickupStatusSchema
} from '../../validators/pickup';
import * as controller from './pickups.controller';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/', validate(listPickupsSchema), asyncHandler(controller.list));
router.post('/', validate(createPickupSchema), asyncHandler(controller.create));
router.post('/generate', validate(generatePickupsSchema), asyncHandler(controller.generate));
router.get('/:id', validate(getPickupSchema), asyncHandler(controller.getOne));
router.patch('/:id/status', validate(updatePickupStatusSchema), asyncHandler(controller.updateStatus));

export default router;

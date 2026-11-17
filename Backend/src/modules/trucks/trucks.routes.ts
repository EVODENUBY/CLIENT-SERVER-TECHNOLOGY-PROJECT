import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { createTruckSchema, getTruckSchema, listTrucksSchema, updateTruckSchema } from '../../validators/truck';
import * as controller from './trucks.controller';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/', validate(listTrucksSchema), asyncHandler(controller.list));
router.get('/:id', validate(getTruckSchema), asyncHandler(controller.getOne));
router.post('/', validate(createTruckSchema), asyncHandler(controller.create));
router.patch('/:id', validate(updateTruckSchema), asyncHandler(controller.update));
router.delete('/:id', validate(getTruckSchema), asyncHandler(controller.deactivate));

export default router;

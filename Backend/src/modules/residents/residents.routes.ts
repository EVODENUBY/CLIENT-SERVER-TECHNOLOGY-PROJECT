import { Router } from 'express';
import { requireAuth, requireResident } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { listMyPickupsSchema } from '../../validators/pickup';
import { updateOwnResidentSchema } from '../../validators/resident';
import * as controller from './residents.controller';

const router = Router();

router.use(requireAuth, requireResident);

router.get('/me', asyncHandler(controller.getMe));
router.get('/me/pickups', validate(listMyPickupsSchema), asyncHandler(controller.getMyPickupList));
router.patch('/me', validate(updateOwnResidentSchema), asyncHandler(controller.updateMe));

export default router;

import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createScheduleSchema,
  getScheduleSchema,
  listSchedulesSchema,
  publishScheduleSchema,
  updateScheduleSchema
} from '../../validators/schedule';
import * as controller from './schedules.controller';

const router = Router();

router.get('/', validate(listSchedulesSchema), asyncHandler(controller.listPublic));
router.get('/admin/all', requireAuth, requireAdmin, validate(listSchedulesSchema), asyncHandler(controller.listAll));
router.get('/:id', validate(getScheduleSchema), asyncHandler(controller.getPublic));

router.use(requireAuth, requireAdmin);

router.post('/', validate(createScheduleSchema), asyncHandler(controller.create));
router.patch('/:id', validate(updateScheduleSchema), asyncHandler(controller.update));
router.post('/:id/publish', validate(publishScheduleSchema), asyncHandler(controller.publish));
router.delete('/:id', validate(getScheduleSchema), asyncHandler(controller.cancel));

export default router;

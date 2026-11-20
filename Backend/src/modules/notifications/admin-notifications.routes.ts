import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { getNotificationSchema, listAdminNotificationsSchema, markNotificationReadSchema } from '../../validators/notification';
import * as controller from './notifications.controller';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/', validate(listAdminNotificationsSchema), asyncHandler(controller.listAdmin));
router.patch('/:id', validate(markNotificationReadSchema), asyncHandler(controller.setReadAdmin));
router.delete('/:id', validate(getNotificationSchema), asyncHandler(controller.removeAdmin));

export default router;

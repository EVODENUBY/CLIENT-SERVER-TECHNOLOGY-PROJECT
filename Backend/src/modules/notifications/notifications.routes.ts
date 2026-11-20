import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createNotificationSchema,
  getNotificationSchema,
  listNotificationsSchema,
  markNotificationReadSchema
} from '../../validators/notification';
import * as controller from './notifications.controller';

const router = Router();

router.use(requireAuth);

router.get('/stream', controller.stream);
router.get('/', validate(listNotificationsSchema), asyncHandler(controller.list));
router.post('/', requireAdmin, validate(createNotificationSchema), asyncHandler(controller.create));
router.patch('/read-all', asyncHandler(controller.markAllRead));
router.patch('/:id', validate(markNotificationReadSchema), asyncHandler(controller.markRead));
router.delete('/:id', validate(getNotificationSchema), asyncHandler(controller.remove));

export default router;

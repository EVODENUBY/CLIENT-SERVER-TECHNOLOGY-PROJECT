import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { createZoneSchema, getZoneSchema, listZonesSchema, updateZoneSchema } from '../../validators/zone';
import * as controller from './zones.controller';

const router = Router();

router.get('/', validate(listZonesSchema), asyncHandler(controller.listPublic));

router.get('/admin/all', requireAuth, requireAdmin, validate(listZonesSchema), asyncHandler(controller.listAll));
router.get('/admin/:id', requireAuth, requireAdmin, validate(getZoneSchema), asyncHandler(controller.getOne));

router.get('/:id/next-pickup', validate(getZoneSchema), asyncHandler(controller.nextPickup));
router.get('/:id', validate(getZoneSchema), asyncHandler(controller.getPublic));
router.post('/', requireAuth, requireAdmin, validate(createZoneSchema), asyncHandler(controller.create));
router.patch('/:id', requireAuth, requireAdmin, validate(updateZoneSchema), asyncHandler(controller.update));
router.delete('/:id', requireAuth, requireAdmin, validate(getZoneSchema), asyncHandler(controller.deactivate));

export default router;

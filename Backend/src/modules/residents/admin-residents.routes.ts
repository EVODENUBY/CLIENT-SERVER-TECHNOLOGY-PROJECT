import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getResidentSchema,
  listAdminResidentsSchema,
  updateResidentAccountStatusSchema,
  updateVerificationSchema
} from '../../validators/resident';
import * as controller from './residents.controller';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/', validate(listAdminResidentsSchema), asyncHandler(controller.list));
router.get('/:id', validate(getResidentSchema), asyncHandler(controller.getOne));
router.patch('/:id/verification', validate(updateVerificationSchema), asyncHandler(controller.verify));
router.patch('/:id/status', validate(updateResidentAccountStatusSchema), asyncHandler(controller.updateStatus));

export default router;

import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { listAuditSchema } from '../../validators/audit';
import * as controller from './audit.controller';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/', validate(listAuditSchema), asyncHandler(controller.list));

export default router;

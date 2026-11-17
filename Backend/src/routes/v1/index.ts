import { Router } from 'express';
import { ok } from '../../utils/apiResponse';

const router = Router();

router.get('/', (_req, res) => {
  res.json(ok({ name: 'PWCS API', version: 'v1' }));
});

export default router;

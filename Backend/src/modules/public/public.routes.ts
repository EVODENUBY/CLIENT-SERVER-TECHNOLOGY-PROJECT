import { Router } from 'express';
import { overview } from './public.controller';

const router = Router();

router.get('/overview', overview);

export default router;

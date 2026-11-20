import rateLimit from 'express-rate-limit';
import { Router } from 'express';
import { requireAuth } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { fail } from '../../utils/apiResponse';
import { googleLoginSchema, loginSchema, registerSchema } from '../../validators/auth';
import * as controller from './auth.controller';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: fail('Too many attempts, please try again later', 'RATE_LIMITED')
});

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(controller.register));
router.post('/google', authLimiter, validate(googleLoginSchema), asyncHandler(controller.googleSignIn));
router.post('/login', authLimiter, validate(loginSchema), asyncHandler(controller.signIn));
router.post('/logout', asyncHandler(controller.signOut));
router.get('/me', requireAuth, asyncHandler(controller.me));

export default router;

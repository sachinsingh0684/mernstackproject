import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getMe, login, register } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { message: 'Too many requests. Please wait a moment.' },
});

router.post('/register', limiter, register);
router.post('/login', limiter, login);
router.get('/me', protect, getMe);

export default router;

import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import {
  signupRules,
  loginRules,
  verifyEmailRules,
  resendCodeRules,
  forgotPasswordRules,
  resetPasswordRules,
} from '../validators/auth.js';
import * as auth from '../controllers/authController.js';

const router = Router();

router.post('/signup', validate(signupRules), auth.signup);
router.post('/verify', validate(verifyEmailRules), auth.verifyEmail);
router.post('/resend-code', validate(resendCodeRules), auth.resendCode);
router.post('/login', validate(loginRules), auth.login);
router.post('/logout', authenticate, auth.logout);
router.get('/me', authenticate, auth.me);
router.post('/forgot-password', validate(forgotPasswordRules), auth.forgotPassword);
router.post('/reset-password', validate(resetPasswordRules), auth.resetPassword);

export default router;

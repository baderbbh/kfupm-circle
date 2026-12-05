import { body } from 'express-validator';
import { requiredString, kfupmEmail } from './common.js';

// Same password rule as the sign-up page: 8+ characters with a letter and a number
const newPassword = body('password')
  .exists({ values: 'falsy' })
  .withMessage('password is required')
  .bail()
  .isString()
  .withMessage('password must be text')
  .bail()
  .isLength({ min: 8, max: 100 })
  .withMessage('password must be between 8 and 100 characters')
  .bail()
  .matches(/[a-zA-Z]/)
  .withMessage('password must contain a letter')
  .bail()
  .matches(/[0-9]/)
  .withMessage('password must contain a number');

const anyEmail = body('email')
  .exists({ values: 'falsy' })
  .withMessage('email is required')
  .bail()
  .isEmail()
  .withMessage('email must be a valid email')
  .bail()
  .normalizeEmail({ gmail_remove_dots: false });

const verificationCode = body('code')
  .exists({ values: 'falsy' })
  .withMessage('code is required')
  .bail()
  .matches(/^[0-9]{6}$/)
  .withMessage('code must be the six-digit verification code');

export const signupRules = [requiredString('name', { min: 2, max: 80 }), kfupmEmail(), newPassword];

export const loginRules = [
  anyEmail,
  body('password').exists({ values: 'falsy' }).withMessage('password is required').bail().isString(),
];

export const verifyEmailRules = [anyEmail, verificationCode];

export const resendCodeRules = [anyEmail];

export const forgotPasswordRules = [anyEmail];

const resetToken = body('token')
  .exists({ values: 'falsy' })
  .withMessage('token is required')
  .bail()
  .matches(/^[0-9a-f]{64}$/)
  .withMessage('token is not valid');

export const resetPasswordRules = [anyEmail, resetToken, newPassword];

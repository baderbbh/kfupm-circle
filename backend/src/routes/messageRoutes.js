import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { conversationRules, sendMessageRules } from '../validators/social.js';
import * as messages from '../controllers/messageController.js';

const router = Router();

router.use(authenticate, requireRole('student'));

router.get('/:studentId', validate(conversationRules), messages.getMessages);
router.post('/:studentId', validate(sendMessageRules), messages.postMessage);

export default router;

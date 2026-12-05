import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { sendConnectionRules, connectionIdRules } from '../validators/social.js';
import * as connections from '../controllers/connectionController.js';

const router = Router();

router.use(authenticate, requireRole('student'));

router.get('/', connections.listConnections);
router.get('/requests', connections.listConnectionRequests);
router.post('/:studentId', validate(sendConnectionRules), connections.requestConnection);
router.patch('/:id/accept', validate(connectionIdRules), connections.decideConnection('accept'));
router.patch('/:id/reject', validate(connectionIdRules), connections.decideConnection('reject'));

export default router;

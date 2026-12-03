import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { createInvitationRules, invitationIdRules } from '../validators/social.js';
import * as invitations from '../controllers/invitationController.js';

const router = Router();

router.use(authenticate);

router.get('/', invitations.listInvitations);
router.post('/', validate(createInvitationRules), invitations.sendInvitation);
router.patch('/:id/accept', validate(invitationIdRules), invitations.decideInvitation('accept'));
router.patch('/:id/decline', validate(invitationIdRules), invitations.decideInvitation('decline'));

export default router;

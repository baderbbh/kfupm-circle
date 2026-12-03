import { Router } from 'express';
import { sendSuccess } from '../utils/apiResponse.js';
import authRoutes from './authRoutes.js';
import profileRoutes from './profileRoutes.js';
import studentRoutes from './studentRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import clubRoutes from './clubRoutes.js';
import activityRoutes from './activityRoutes.js';
import connectionRoutes from './connectionRoutes.js';
import messageRoutes from './messageRoutes.js';
import invitationRoutes from './invitationRoutes.js';
import reportRoutes from './reportRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

// Quick check that the API is running.
router.get('/health', (req, res) => {
  sendSuccess(res, {
    message: 'KFUPM Circle API is running',
    data: { status: 'ok', time: new Date().toISOString() },
  });
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/students', studentRoutes);
router.use('/categories', categoryRoutes);
router.use('/clubs', clubRoutes);
router.use('/activities', activityRoutes);
router.use('/connections', connectionRoutes);
router.use('/messages', messageRoutes);
router.use('/invitations', invitationRoutes);
router.use('/reports', reportRoutes);
router.use('/admin', adminRoutes);

export default router;

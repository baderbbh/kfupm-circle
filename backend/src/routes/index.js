import { Router } from 'express';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

// Quick check that the API is running.
router.get('/health', (req, res) => {
  sendSuccess(res, {
    message: 'KFUPM Circle API is running',
    data: { status: 'ok', time: new Date().toISOString() },
  });
});

// Resource routers (auth, students, clubs, ...) are mounted here as they are added.

export default router;

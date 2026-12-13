import { Router } from 'express';
import { cancel, listAll, listMine } from '../controllers/bookingController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// Admin only: every booking from every user. "/me" is each person's own list.
router.get('/', authenticate, requireAdmin, listAll);
router.get('/me', authenticate, listMine);
router.post('/:id/cancel', authenticate, cancel);

export default router;
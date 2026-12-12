import { Router } from 'express';
import { cancel, listMine } from '../controllers/bookingController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/me', authenticate, listMine);
router.post('/:id/cancel', authenticate, cancel);

export default router;
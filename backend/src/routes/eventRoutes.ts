import { Router } from 'express';
import { create, list } from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, list);
router.post('/', authenticate, requireAdmin, create);

export default router;
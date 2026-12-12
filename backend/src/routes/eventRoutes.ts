import { Router } from 'express';
import { create, list, search } from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// "/search" must stay ABOVE any "/:id" route, or Express would treat "search" as an event id.
router.get('/search', authenticate, search);
router.get('/', authenticate, list);
router.post('/', authenticate, requireAdmin, create);

export default router;
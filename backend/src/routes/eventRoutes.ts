import { Router } from 'express';
import { create, list, remove, search, update } from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// "/search" must stay ABOVE any "/:id" route, or Express would treat "search" as an event id.
router.get('/search', authenticate, search);
router.get('/', authenticate, list);
router.post('/', authenticate, requireAdmin, create);
router.put('/:id', authenticate, requireAdmin, update);
router.delete('/:id', authenticate, requireAdmin, remove);

export default router;
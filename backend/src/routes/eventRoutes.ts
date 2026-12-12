import { Router } from 'express';
import { book } from '../controllers/bookingController';
import { addSeats, create, list, remove, search, update } from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// "/search" must stay ABOVE any "/:id" route, or Express would treat "search" as an event id.
router.get('/search', authenticate, search);
router.get('/', authenticate, list);
router.post('/', authenticate, requireAdmin, create);
router.put('/:id', authenticate, requireAdmin, update);
router.delete('/:id', authenticate, requireAdmin, remove);
router.post('/:id/book', authenticate, book);
router.post('/:id/add-seats', authenticate, requireAdmin, addSeats);

export default router;
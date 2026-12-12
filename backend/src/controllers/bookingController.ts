import type { Response } from 'express';
import { AppError } from '../errors/AppError';
import type { AuthenticatedRequest } from '../middleware/auth';
import { bookTickets } from '../services/bookingService';

function requireUserId(req: AuthenticatedRequest): string {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }
  return req.user.id;
}

export async function book(req: AuthenticatedRequest, res: Response): Promise<void> {
  const booking = await bookTickets(requireUserId(req), String(req.params.id), req.body ?? {});
  res.status(201).json(booking);
}
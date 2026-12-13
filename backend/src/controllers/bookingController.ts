import type { Response } from 'express';
import { AppError } from '../errors/AppError';
import type { AuthenticatedRequest } from '../middleware/auth';
import {
  bookTickets,
  cancelBooking,
  listUserBookings,
  listAllBookings,
} from '../services/bookingService';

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

export async function cancel(req: AuthenticatedRequest, res: Response): Promise<void> {
  const booking = await cancelBooking(requireUserId(req), String(req.params.id));
  res.status(200).json(booking);
}

export async function listMine(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.status(200).json(await listUserBookings(requireUserId(req)));
}

export async function listAll(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.status(200).json(await listAllBookings(req.query as Record<string, unknown>));
}
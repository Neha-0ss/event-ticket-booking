import { Request, Response } from 'express';
import { createEvent, listUpcomingEvents } from '../services/eventService';

export async function create(req: Request, res: Response): Promise<void> {
  const event = await createEvent(req.body ?? {});
  res.status(201).json(event);
}

export async function list(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await listUpcomingEvents());
}
import { Request, Response } from 'express';
import { createEvent } from '../services/eventService';

export async function create(req: Request, res: Response): Promise<void> {
  const event = await createEvent(req.body ?? {});
  res.status(201).json(event);
}
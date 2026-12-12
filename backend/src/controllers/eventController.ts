import { Request, Response } from 'express';
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchUpcomingEvents,
  updateEvent,
} from '../services/eventService';

export async function create(req: Request, res: Response): Promise<void> {
  const event = await createEvent(req.body ?? {});
  res.status(201).json(event);
}

export async function list(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await listUpcomingEvents());
}

export async function search(req: Request, res: Response): Promise<void> {
  res.status(200).json(await searchUpcomingEvents(req.query as Record<string, unknown>));
}

export async function update(req: Request, res: Response): Promise<void> {
  res.status(200).json(await updateEvent(String(req.params.id), req.body ?? {}));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await deleteEvent(String(req.params.id));
  res.status(204).send();
}

export async function addSeats(req: Request, res: Response): Promise<void> {
  res.status(200).json(await addSeatsToEvent(String(req.params.id), req.body ?? {}));
}
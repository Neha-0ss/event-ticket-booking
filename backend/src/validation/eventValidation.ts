import { AppError } from '../errors/AppError';
import { EVENT_CATEGORIES, EventCategory } from '../models/Event';

export function parseRequiredText(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(400, `${label} is required`);
  }
  return value.trim();
}

export function parseEventCode(value: unknown): string {
  return parseRequiredText(value, 'Event code').toUpperCase();
}

export function parseCategory(value: unknown): EventCategory {
  if (!EVENT_CATEGORIES.includes(value as EventCategory)) {
    throw new AppError(400, `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`);
  }
  return value as EventCategory;
}

export function parseFutureDate(value: unknown): Date {
  const date = typeof value === 'string' ? new Date(value) : new Date(NaN);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, 'A valid date and time is required');
  }
  if (date.getTime() <= Date.now()) {
    throw new AppError(400, 'Event date and time must be in the future');
  }
  return date;
}

export function parsePrice(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new AppError(400, 'Ticket price must be a number of 0 or more');
  }
  return value;
}

export function parseSeats(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new AppError(400, 'Seats must be a whole number of 0 or more');
  }
  return value;
}
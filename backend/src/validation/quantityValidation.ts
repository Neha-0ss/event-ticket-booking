import { AppError } from '../errors/AppError';

export function parsePositiveInteger(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new AppError(400, `${label} must be a whole number of at least 1`);
  }
  return value;
}
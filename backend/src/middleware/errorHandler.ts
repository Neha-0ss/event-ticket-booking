import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'Route not found'));
}

// express.json() raises this when the request body is not valid JSON.
function isMalformedJsonError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { type?: unknown }).type === 'entity.parse.failed';
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }
  if (isMalformedJsonError(err)) {
    res.status(400).json({ message: 'Invalid JSON in request body' });
    return;
  }
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
}
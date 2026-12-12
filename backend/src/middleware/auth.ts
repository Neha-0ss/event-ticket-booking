import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { AppError } from '../errors/AppError';
import type { UserRole } from '../models/User';

// A normal Express request, plus the logged-in user once authenticate() has run.
export interface AuthenticatedRequest extends Request {
  user?: { id: string; role: UserRole };
}

// Expects the header "Authorization: Bearer <token>" and returns just the token.
function extractBearerToken(header: string | undefined): string | null {
  if (!header) {
    return null;
  }
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

export function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next(new AppError(401, 'Authentication required'));
    return;
  }

  try {
    // verify() throws if the signature is wrong or the token has expired.
    const payload = jwt.verify(token, config.jwtSecret);

    if (typeof payload === 'string' || !payload.sub || (payload.role !== 'user' && payload.role !== 'admin')) {
      next(new AppError(401, 'Invalid token'));
      return;
    }

    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
}

// Must run after authenticate(). 401 = not logged in, 403 = logged in but not allowed.
export function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, 'Authentication required'));
    return;
  }
  if (req.user.role !== 'admin') {
    next(new AppError(403, 'Admin access required'));
    return;
  }
  next();
}
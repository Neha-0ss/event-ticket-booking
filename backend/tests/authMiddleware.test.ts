import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../src/config/env';
import { AppError } from '../src/errors/AppError';
import { authenticate, requireAdmin, type AuthenticatedRequest } from '../src/middleware/auth';

// These are unit tests: we call the middleware directly with fake req/res/next objects.
const res = {} as Response;

function mockRequest(authorization?: string, user?: AuthenticatedRequest['user']): AuthenticatedRequest {
  return { headers: { authorization }, user } as unknown as AuthenticatedRequest;
}

function expectAppError(next: jest.Mock, statusCode: number): void {
  expect(next).toHaveBeenCalledTimes(1);
  const error = next.mock.calls[0][0];
  expect(error).toBeInstanceOf(AppError);
  expect(error.statusCode).toBe(statusCode);
}

describe('authenticate', () => {
  it('rejects a request with no Authorization header', () => {
    const next = jest.fn();
    authenticate(mockRequest(), res, next);
    expectAppError(next, 401);
  });

  it('rejects an Authorization header that is not a Bearer token', () => {
    const next = jest.fn();
    authenticate(mockRequest('Basic abc123'), res, next);
    expectAppError(next, 401);
  });

  it('rejects a token that is not a valid JWT', () => {
    const next = jest.fn();
    authenticate(mockRequest('Bearer not-a-real-token'), res, next);
    expectAppError(next, 401);
  });

  it('rejects a token signed with a different secret', () => {
    const forged = jwt.sign({ sub: 'user-1', role: 'admin' }, 'some-other-secret');
    const next = jest.fn();
    authenticate(mockRequest(`Bearer ${forged}`), res, next);
    expectAppError(next, 401);
  });

  it('rejects an expired token', () => {
    const expired = jwt.sign({ sub: 'user-1', role: 'user' }, config.jwtSecret, { expiresIn: -10 });
    const next = jest.fn();
    authenticate(mockRequest(`Bearer ${expired}`), res, next);
    expectAppError(next, 401);
  });

  it('rejects a validly signed token that has no user id', () => {
    const token = jwt.sign({ role: 'user' }, config.jwtSecret);
    const next = jest.fn();
    authenticate(mockRequest(`Bearer ${token}`), res, next);
    expectAppError(next, 401);
  });

  it('accepts a valid token, attaches the user and calls next without an error', () => {
    const token = jwt.sign({ sub: 'user-123', role: 'user' }, config.jwtSecret);
    const req = mockRequest(`Bearer ${token}`);
    const next = jest.fn();

    authenticate(req, res, next);

    expect(req.user).toEqual({ id: 'user-123', role: 'user' });
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('requireAdmin', () => {
  it('rejects a request that was never authenticated with 401', () => {
    const next = jest.fn();
    requireAdmin(mockRequest(), res, next);
    expectAppError(next, 401);
  });

  it('rejects a normal user with 403', () => {
    const next = jest.fn();
    requireAdmin(mockRequest(undefined, { id: 'user-1', role: 'user' }), res, next);
    expectAppError(next, 403);
  });

  it('lets an admin through', () => {
    const next = jest.fn();
    requireAdmin(mockRequest(undefined, { id: 'admin-1', role: 'admin' }), res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });
});
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { HydratedDocument } from 'mongoose';
import { config } from '../config/env';
import { AppError } from '../errors/AppError';
import { IUser, User } from '../models/User';
import { isDuplicateKeyError } from '../errors/isDuplicateKeyError';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const BCRYPT_ROUNDS = 10;


export interface RegisterInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function signToken(user: HydratedDocument<IUser>): string {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

// Only these fields are ever sent to the client. The password hash stays private.
function toPublicUser(user: HydratedDocument<IUser>) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function buildAuthResponse(user: HydratedDocument<IUser>) {
  return { token: signToken(user), user: toPublicUser(user) };
}

export async function registerUser(input: RegisterInput) {
  const { name, email, password } = input;

  if (!isNonEmptyString(name)) {
    throw new AppError(400, 'Name is required');
  }
  if (!isNonEmptyString(email) || !EMAIL_PATTERN.test(email.trim())) {
    throw new AppError(400, 'A valid email is required');
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }

 const normalizedEmail = normalizeEmail(email);

  if (await User.findOne({ email: normalizedEmail })) {
    throw new AppError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    // The role is never read from the request, so everyone starts as a normal user.
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    return buildAuthResponse(user);
  } catch (error) {
    // Safety net: two simultaneous sign-ups with the same email hit the unique index.
    if (isDuplicateKeyError(error))  {
      throw new AppError(409, 'Email is already registered');
    }
    throw error;
  }
}

export interface LoginInput {
  email?: unknown;
  password?: unknown;
}

// One shared message, so a response never reveals whether an email is registered.
const INVALID_CREDENTIALS = 'Invalid email or password';

export async function loginUser(input: LoginInput) {
  const { email, password } = input;

  if (!isNonEmptyString(email) || typeof password !== 'string' || password.length === 0) {
    throw new AppError(400, 'Email and password are required');
  }
const user = await User.findOne({ email: normalizeEmail(email) });
  if (!user) {
    throw new AppError(401, INVALID_CREDENTIALS);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, INVALID_CREDENTIALS);
  }

  return buildAuthResponse(user);
}
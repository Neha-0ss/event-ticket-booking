import { User } from '../models/User';
import { normalizeEmail, registerUser } from './authService';

interface AdminInput {
  name: string;
  email: string;
  password: string;
}

// Safe to run repeatedly. Public sign-up can never create admins, so admins are created here.
export async function ensureAdmin(input: AdminInput): Promise<void> {
  const email = normalizeEmail(input.email);

  // Reuses the normal registration rules (validation and password hashing).
  if (!(await User.findOne({ email }))) {
    await registerUser(input);
  }
  // An existing account keeps its password and is simply promoted.
  await User.updateOne({ email }, { role: 'admin' });
}
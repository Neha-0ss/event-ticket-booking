import jwt from 'jsonwebtoken';
import { config } from '../../src/config/env';
import { User, UserRole } from '../../src/models/User';

// Inserts a user directly into the test database and returns a valid token for them.
export async function createUserWithToken(role: UserRole = 'user', email = `${role}@example.com`) {
  const user = await User.create({
    name: `Test ${role}`,
    email,
    passwordHash: 'not-a-real-hash',
    role,
  });
  const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret);
  return { user, token };
}
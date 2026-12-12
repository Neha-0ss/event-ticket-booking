import request from 'supertest';
import app from '../src/app';
import { User } from '../src/models/User';
import { ensureAdmin } from '../src/services/adminSeedService';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

const admin = { name: 'Site Admin', email: 'Admin@Example.com', password: 'Admin@12345' };

describe('ensureAdmin', () => {
  it('creates an admin who can log in with the given password', async () => {
    await ensureAdmin(admin);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin@12345' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
  });

  it('stores a password hash, not the plain password', async () => {
    await ensureAdmin(admin);

    const user = await User.findOne({ email: 'admin@example.com' });

    expect(user?.passwordHash).not.toBe('Admin@12345');
    expect(user?.passwordHash.startsWith('$2')).toBe(true);
  });

  it('does not create a second account when run again', async () => {
    await ensureAdmin(admin);
    await ensureAdmin(admin);

    expect(await User.countDocuments({ email: 'admin@example.com' })).toBe(1);
  });

  it('promotes an existing normal user without changing their password', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Regular', email: 'admin@example.com', password: 'password123' });

    await ensureAdmin({ ...admin, password: 'SomethingElse1!' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
  });

  it('rejects a password that is too short', async () => {
    await expect(ensureAdmin({ ...admin, password: 'abc' })).rejects.toThrow(/at least 6/);
  });
});
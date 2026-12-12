import request from 'supertest';
import app from '../src/app';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import jwt from 'jsonwebtoken';
import { config } from '../src/config/env';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

const validUser = {
  name: 'Test User',
  email: 'test@example.com',
  password: 'password123',
};

describe('POST /api/auth/register', () => {
  it('registers a new user and returns a token without the password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      name: 'Test User',
      email: 'test@example.com',
      role: 'user',
    });
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('stores the email in lowercase', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'Test@Example.COM' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('test@example.com');
  });

  it('ignores a client-supplied role and always creates a normal user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'TEST@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.message).toEqual(expect.any(String));
  });

  it.each(['name', 'email', 'password'])('rejects a missing %s with 400', async (field) => {
    const body: Record<string, string> = { ...validUser };
    delete body[field];

    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
  });

  it('rejects an invalid email with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'not-an-email' });

    expect(res.status).toBe(400);
  });

  it('rejects a password shorter than 6 characters with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, password: '12345' });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validUser);
  });

  it('logs in with correct credentials and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'test@example.com', role: 'user' });
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('puts the user id and role inside the token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    const payload = jwt.verify(res.body.token, config.jwtSecret) as jwt.JwtPayload;
    expect(payload.sub).toBe(res.body.user.id);
    expect(payload.role).toBe('user');
  });

  it('matches the email regardless of letter case', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'TEST@Example.com', password: validUser.password });

    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  it('rejects an unknown email with the same 401 message as a wrong password', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });

    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
  });

  it.each(['email', 'password'])('rejects a missing %s with 400', async (field) => {
    const body: Record<string, string> = {
      email: validUser.email,
      password: validUser.password,
    };
    delete body[field];

    const res = await request(app).post('/api/auth/login').send(body);

    expect(res.status).toBe(400);
  });
});
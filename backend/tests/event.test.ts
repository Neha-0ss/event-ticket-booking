import request from 'supertest';
import app from '../src/app';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

const DAY_MS = 24 * 60 * 60 * 1000;

function validEvent(overrides: Record<string, unknown> = {}) {
  return {
    code: 'CONC-001',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    startsAt: new Date(Date.now() + 7 * DAY_MS).toISOString(),
    ticketPrice: 500,
    seatsAvailable: 100,
    ...overrides,
  };
}

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent());

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      code: 'CONC-001',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      ticketPrice: 500,
      seatsAvailable: 100,
    });
    expect(res.body.id).toEqual(expect.any(String));
    expect(new Date(res.body.startsAt).getTime()).not.toBeNaN();
  });

  it('stores the event code in uppercase', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent({ code: ' conc-001 ' }));

    expect(res.status).toBe(201);
    expect(res.body.code).toBe('CONC-001');
  });

  it('rejects a request without a token with 401', async () => {
    const res = await request(app).post('/api/events').send(validEvent());

    expect(res.status).toBe(401);
  });

  it('rejects a normal user with 403', async () => {
    const { token } = await createUserWithToken('user');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent());

    expect(res.status).toBe(403);
  });

  it('rejects a duplicate event code with 409', async () => {
    const { token } = await createUserWithToken('admin');
    await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(validEvent());

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent({ name: 'Another Show' }));

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/code/i);
  });

  it('treats event codes as the same regardless of letter case', async () => {
    const { token } = await createUserWithToken('admin');
    await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(validEvent());

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent({ code: 'conc-001' }));

    expect(res.status).toBe(409);
  });

  it.each(['code', 'name', 'venue', 'category', 'startsAt', 'ticketPrice', 'seatsAvailable'])(
    'rejects a missing %s with 400',
    async (field) => {
      const { token } = await createUserWithToken('admin');
      const body: Record<string, unknown> = validEvent();
      delete body[field];

      const res = await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(body);

      expect(res.status).toBe(400);
      expect(res.body.message).toEqual(expect.any(String));
    },
  );

  const invalidCases: [string, Record<string, unknown>][] = [
    ['a blank name', { name: '   ' }],
    ['an unknown category', { category: 'festival' }],
    ['an invalid date', { startsAt: 'not-a-date' }],
    ['a date in the past', { startsAt: new Date(Date.now() - DAY_MS).toISOString() }],
    ['a negative price', { ticketPrice: -1 }],
    ['a non-numeric price', { ticketPrice: 'free' }],
    ['a decimal seat count', { seatsAvailable: 10.5 }],
    ['a negative seat count', { seatsAvailable: -5 }],
  ];

  it.each(invalidCases)('rejects %s with 400', async (_label, overrides) => {
    const { token } = await createUserWithToken('admin');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent(overrides));

    expect(res.status).toBe(400);
  });
});
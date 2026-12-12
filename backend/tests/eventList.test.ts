import request from 'supertest';
import app from '../src/app';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { daysFromNow, seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

describe('GET /api/events', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });

  it('lets a normal user list events', async () => {
    const { token } = await createUserWithToken('user');
    await seedEvent({ name: 'Rock Night' });

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('Rock Night');
  });

  it('returns upcoming events soonest first', async () => {
    const { token } = await createUserWithToken('user');
    await seedEvent({ name: 'Later', startsAt: daysFromNow(10) });
    await seedEvent({ name: 'Sooner', startsAt: daysFromNow(2) });
    await seedEvent({ name: 'Middle', startsAt: daysFromNow(5) });

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.body.map((event: { name: string }) => event.name)).toEqual(['Sooner', 'Middle', 'Later']);
  });

  it('excludes events that have already started', async () => {
    const { token } = await createUserWithToken('user');
    await seedEvent({ name: 'Already Over', startsAt: daysFromNow(-1) });
    await seedEvent({ name: 'Still Coming', startsAt: daysFromNow(3) });

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.body.map((event: { name: string }) => event.name)).toEqual(['Still Coming']);
  });

  it('still lists sold-out events so they can be shown as sold out', async () => {
    const { token } = await createUserWithToken('user');
    await seedEvent({ name: 'Sold Out Show', seatsAvailable: 0 });

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].seatsAvailable).toBe(0);
  });

  it('returns an empty list when there are no upcoming events', async () => {
    const { token } = await createUserWithToken('user');

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns only the public event fields', async () => {
    const { token } = await createUserWithToken('user');
    await seedEvent({ code: 'CONC-001', name: 'Rock Night', venue: 'City Arena', ticketPrice: 500, seatsAvailable: 80 });

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.body[0]).toEqual({
      id: expect.any(String),
      code: 'CONC-001',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      startsAt: expect.any(String),
      ticketPrice: 500,
      seatsAvailable: 80,
    });
  });
});
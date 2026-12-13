import request from 'supertest';
import app from '../src/app';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { seedBooking } from './helpers/bookings';
import { daysFromNow, seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

function listAll(token: string, query: Record<string, string> = {}) {
  return request(app).get('/api/bookings').query(query).set('Authorization', `Bearer ${token}`);
}

// Two customers, two events and three bookings: two confirmed, one cancelled.
async function seedScenario() {
  const admin = await createUserWithToken('admin');
  const alice = await createUserWithToken('user', 'alice@example.com');
  const bob = await createUserWithToken('user', 'bob@example.com');
  const rock = await seedEvent({ code: 'ROCK-1', name: 'Rock Night' });
  const tech = await seedEvent({ code: 'TECH-1', name: 'Tech Summit' });
  await seedBooking(alice.user.id, rock.id, { tickets: 2 });
  await seedBooking(bob.user.id, rock.id, { tickets: 1, status: 'cancelled', cancelledAt: new Date() });
  await seedBooking(alice.user.id, tech.id, { tickets: 3 });
  return { admin, alice, bob, rock, tech };
}

describe('GET /api/bookings (admin: all bookings)', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await request(app).get('/api/bookings');

    expect(res.status).toBe(401);
  });

  it('rejects a normal user with 403', async () => {
    const { token } = await createUserWithToken('user');

    const res = await listAll(token);

    expect(res.status).toBe(403);
  });

  it('returns an empty list when nobody has booked yet', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await listAll(token);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("lists every user's bookings, newest first, with user and event details", async () => {
    const admin = await createUserWithToken('admin');
    const alice = await createUserWithToken('user', 'alice@example.com');
    const bob = await createUserWithToken('user', 'bob@example.com');
    const event = await seedEvent({ code: 'CONC-7', name: 'Rock Night', venue: 'City Arena' });
    await seedBooking(alice.user.id, event.id, { tickets: 2, totalPrice: 300, bookedAt: daysFromNow(-2) });
    await seedBooking(bob.user.id, event.id, { tickets: 1, totalPrice: 150, bookedAt: daysFromNow(-1) });

    const res = await listAll(admin.token);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((booking: { user: { email: string } }) => booking.user.email)).toEqual([
      'bob@example.com',
      'alice@example.com',
    ]);
    expect(res.body[1]).toMatchObject({
      id: expect.any(String),
      tickets: 2,
      totalPrice: 300,
      status: 'confirmed',
      user: { id: alice.user.id, name: 'Test user', email: 'alice@example.com' },
      event: { id: event.id, code: 'CONC-7', name: 'Rock Night', venue: 'City Arena' },
    });
    expect(new Date(res.body[1].event.startsAt).getTime()).not.toBeNaN();
    expect(new Date(res.body[1].bookedAt).getTime()).not.toBeNaN();
  });

  it('shares only the id, name and email of each user', async () => {
    const { admin } = await seedScenario();

    const res = await listAll(admin.token);

    expect(res.body.length).toBeGreaterThan(0);
    expect(Object.keys(res.body[0].user).sort()).toEqual(['email', 'id', 'name']);
  });

  it('includes cancelled bookings with their status and cancellation time', async () => {
    const { admin } = await seedScenario();

    const res = await listAll(admin.token);
    const statuses = res.body.map((booking: { status: string }) => booking.status).sort();
    const cancelled = res.body.find((booking: { status: string }) => booking.status === 'cancelled');

    expect(statuses).toEqual(['cancelled', 'confirmed', 'confirmed']);
    expect(new Date(cancelled.cancelledAt).getTime()).not.toBeNaN();
  });

  const statusCases: [string, number][] = [
    ['confirmed', 2],
    ['cancelled', 1],
  ];

  it.each(statusCases)('filters by status %s', async (status, expectedCount) => {
    const { admin } = await seedScenario();

    const res = await listAll(admin.token, { status });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(expectedCount);
    expect(res.body.every((booking: { status: string }) => booking.status === status)).toBe(true);
  });

  it('filters by event', async () => {
    const { admin, rock } = await seedScenario();

    const res = await listAll(admin.token, { event: rock.id });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((booking: { event: { id: string } }) => booking.event.id === rock.id)).toBe(true);
  });

  it('combines the event and status filters', async () => {
    const { admin, rock } = await seedScenario();

    const res = await listAll(admin.token, { event: rock.id, status: 'confirmed' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ tickets: 2, user: { email: 'alice@example.com' } });
  });

  it('ignores blank filters sent by an empty form', async () => {
    const { admin } = await seedScenario();

    const res = await listAll(admin.token, { event: '', status: '' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
  });

  const invalidFilters: [string, Record<string, string>][] = [
    ['an unknown status', { status: 'pending' }],
    ['a malformed event id', { event: 'not-an-id' }],
  ];

  it.each(invalidFilters)('rejects %s with 400', async (_label, query) => {
    const { token } = await createUserWithToken('admin');

    const res = await listAll(token, query);

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
  });

  it('keeps My Bookings separate: each person only sees their own bookings there', async () => {
    const admin = await createUserWithToken('admin');
    const customer = await createUserWithToken('user');
    const event = await seedEvent();
    await seedBooking(admin.user.id, event.id, { tickets: 1 });
    await seedBooking(customer.user.id, event.id, { tickets: 4 });

    const all = await listAll(admin.token);
    const adminMine = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${admin.token}`);
    const customerMine = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${customer.token}`);

    expect(all.status).toBe(200);
    expect(all.body).toHaveLength(2);
    expect(adminMine.body).toHaveLength(1);
    expect(adminMine.body[0].tickets).toBe(1);
    expect(customerMine.body).toHaveLength(1);
    expect(customerMine.body[0].tickets).toBe(4);
  });
});
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { Event } from '../src/models/Event';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

function addSeats(token: string, eventId: string, body: Record<string, unknown>) {
  return request(app)
    .post(`/api/events/${eventId}/add-seats`)
    .set('Authorization', `Bearer ${token}`)
    .send(body);
}

async function seatsOf(eventId: string) {
  return (await Event.findById(eventId))?.seatsAvailable;
}

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats and saves the new total', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent({ seatsAvailable: 20 });

    const res = await addSeats(token, event.id, { seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, seatsAvailable: 70 });
    expect(await seatsOf(event.id)).toBe(70);
  });

  it('can add seats to a sold-out event', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent({ seatsAvailable: 0 });

    const res = await addSeats(token, event.id, { seats: 10 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(10);
  });

  it('rejects a request without a token with 401', async () => {
    const event = await seedEvent({ seatsAvailable: 20 });

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).send({ seats: 5 });

    expect(res.status).toBe(401);
    expect(await seatsOf(event.id)).toBe(20);
  });

  it('rejects a normal user with 403 and keeps the seats', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 20 });

    const res = await addSeats(token, event.id, { seats: 5 });

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(20);
  });

  it('returns 404 for an event that does not exist', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await addSeats(token, new mongoose.Types.ObjectId().toString(), { seats: 5 });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  it('returns 404 for a malformed event id', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await addSeats(token, 'not-an-id', { seats: 5 });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  const invalidSeats: [string, Record<string, unknown>][] = [
    ['zero seats', { seats: 0 }],
    ['negative seats', { seats: -5 }],
    ['a decimal seat count', { seats: 1.5 }],
    ['a seat count sent as text', { seats: '50' }],
    ['a missing seat count', {}],
  ];

  it.each(invalidSeats)('rejects %s with 400 and changes nothing', async (_label, body) => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent({ seatsAvailable: 20 });

    const res = await addSeats(token, event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(20);
  });

  it('adds up correctly when two admins add seats at the same time', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent({ seatsAvailable: 0 });

    const responses = await Promise.all([
      addSeats(token, event.id, { seats: 10 }),
      addSeats(token, event.id, { seats: 10 }),
    ]);

    expect(responses.map((res) => res.status)).toEqual([200, 200]);
    expect(await seatsOf(event.id)).toBe(20);
  });
});
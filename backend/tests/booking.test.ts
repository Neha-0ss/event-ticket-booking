import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { daysFromNow, seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

function book(token: string, eventId: string, body: Record<string, unknown>) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${token}`)
    .send(body);
}

async function seatsOf(eventId: string) {
  return (await Event.findById(eventId))?.seatsAvailable;
}

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores the booking and reduces the seats', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent({ ticketPrice: 150, seatsAvailable: 10 });

    const res = await book(token, event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ event: event.id, tickets: 2, totalPrice: 300, status: 'confirmed' });
    expect(res.body.id).toEqual(expect.any(String));
    expect(new Date(res.body.bookedAt).getTime()).not.toBeNaN();
    expect(await seatsOf(event.id)).toBe(8);

    const saved = await Booking.findById(res.body.id);
    expect(saved?.user.toString()).toBe(user.id);
    expect(saved?.totalPrice).toBe(300);
  });

  it('keeps the price from booking time even if the event price changes later', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ ticketPrice: 100, seatsAvailable: 10 });

    const first = await book(token, event.id, { tickets: 2 });
    await Event.updateOne({ _id: event.id }, { ticketPrice: 999 });
    const second = await book(token, event.id, { tickets: 1 });

    expect(first.body.totalPrice).toBe(200);
    expect((await Booking.findById(first.body.id))?.totalPrice).toBe(200);
    expect(second.body.totalPrice).toBe(999);
  });

  it('allows booking exactly the remaining seats', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 3 });

    const res = await book(token, event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('rejects a request without a token with 401 and keeps the seats', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });

    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an event that does not exist', async () => {
    const { token } = await createUserWithToken('user');

    const res = await book(token, new mongoose.Types.ObjectId().toString(), { tickets: 1 });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  it('returns 404 for a malformed event id', async () => {
    const { token } = await createUserWithToken('user');

    const res = await book(token, 'not-an-id', { tickets: 1 });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  const invalidTickets: [string, Record<string, unknown>][] = [
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -1 }],
    ['a decimal ticket count', { tickets: 1.5 }],
    ['a ticket count sent as text', { tickets: '2' }],
    ['a null ticket count', { tickets: null }],
    ['a missing ticket count', {}],
  ];

  it.each(invalidTickets)('rejects %s with 400 and changes nothing', async (_label, body) => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 10 });

    const res = await book(token, event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects more tickets than the seats available with 409 and changes nothing', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 5 });

    const res = await book(token, event.id, { tickets: 6 });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/available/i);
    expect(await seatsOf(event.id)).toBe(5);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects a booking for a sold-out event with 409', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 0 });

    const res = await book(token, event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/sold out/i);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects a booking for an event that has already started with 409', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ startsAt: daysFromNow(-1), seatsAvailable: 10 });

    const res = await book(token, event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/started/i);
    expect(await seatsOf(event.id)).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('never oversells when many requests compete for the last seats', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 3 });

    const responses = await Promise.all(
      Array.from({ length: 10 }, () => book(token, event.id, { tickets: 1 })),
    );
    const statuses = responses.map((res) => res.status);

    expect(statuses.filter((status) => status === 201)).toHaveLength(3);
    expect(statuses.filter((status) => status === 409)).toHaveLength(7);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await Booking.countDocuments()).toBe(3);
  });
});
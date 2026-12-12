import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { Booking } from '../src/models/Booking';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { seedBooking } from './helpers/bookings';
import { daysFromNow, seatsOf, seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

function cancel(token: string, bookingId: string) {
  return request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);
}

async function bookViaApi(token: string, eventId: string, tickets: number): Promise<string> {
  const res = await request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${token}`)
    .send({ tickets });
  return res.body.id as string;
}

describe('POST /api/bookings/:id/cancel', () => {
  it('lets the owner cancel, marks the booking cancelled and restores the seats', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 10 });
    const bookingId = await bookViaApi(token, event.id, 3);
    expect(await seatsOf(event.id)).toBe(7);

    const res = await cancel(token, bookingId);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: bookingId, status: 'cancelled', tickets: 3 });
    expect(new Date(res.body.cancelledAt).getTime()).not.toBeNaN();
    expect((await Booking.findById(bookingId))?.status).toBe('cancelled');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('does not let another user cancel the booking', async () => {
    const owner = await createUserWithToken('user');
    const other = await createUserWithToken('user', 'other@example.com');
    const event = await seedEvent({ seatsAvailable: 10 });
    const bookingId = await bookViaApi(owner.token, event.id, 3);

    const res = await cancel(other.token, bookingId);

    expect(res.status).toBe(403);
    expect((await Booking.findById(bookingId))?.status).toBe('confirmed');
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('does not let an admin cancel someone else\'s booking', async () => {
    const owner = await createUserWithToken('user');
    const admin = await createUserWithToken('admin');
    const event = await seedEvent({ seatsAvailable: 10 });
    const bookingId = await bookViaApi(owner.token, event.id, 2);

    const res = await cancel(admin.token, bookingId);

    expect(res.status).toBe(403);
    expect((await Booking.findById(bookingId))?.status).toBe('confirmed');
  });

  it('rejects cancelling twice and restores the seats only once', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 10 });
    const bookingId = await bookViaApi(token, event.id, 3);

    const first = await cancel(token, bookingId);
    const second = await cancel(token, bookingId);

    expect(first.status).toBe(200);
    expect(second.status).toBe(409);
    expect(second.body.message).toMatch(/already cancelled/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('lets only one of two simultaneous cancellations succeed', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 10 });
    const bookingId = await bookViaApi(token, event.id, 4);

    const responses = await Promise.all([cancel(token, bookingId), cancel(token, bookingId)]);
    const statuses = responses.map((res) => res.status).sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects cancelling after the event has started', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent({ startsAt: daysFromNow(-1), seatsAvailable: 8 });
    const booking = await seedBooking(user.id, event.id, { tickets: 2 });

    const res = await cancel(token, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/started/i);
    expect((await Booking.findById(booking.id))?.status).toBe('confirmed');
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('returns 404 for a booking that does not exist', async () => {
    const { token } = await createUserWithToken('user');

    const res = await cancel(token, new mongoose.Types.ObjectId().toString());

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Booking not found');
  });

  it('returns 404 for a malformed booking id', async () => {
    const { token } = await createUserWithToken('user');

    const res = await cancel(token, 'not-an-id');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Booking not found');
  });

  it('rejects a request without a token with 401', async () => {
    const res = await request(app).post(`/api/bookings/${new mongoose.Types.ObjectId()}/cancel`);

    expect(res.status).toBe(401);
  });

  it('frees the seats so they can be booked again', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ seatsAvailable: 3 });
    const bookingId = await bookViaApi(token, event.id, 3);
    await cancel(token, bookingId);

    const rebook = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 3 });

    expect(rebook.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });
});
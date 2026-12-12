import request from 'supertest';
import app from '../src/app';
import { Event } from '../src/models/Event';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { seedBooking } from './helpers/bookings';
import { daysFromNow, seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

function myBookings(token: string) {
  return request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);
}

describe('GET /api/bookings/me', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await request(app).get('/api/bookings/me');

    expect(res.status).toBe(401);
  });

  it('returns an empty list when the user has no bookings', async () => {
    const { token } = await createUserWithToken('user');

    const res = await myBookings(token);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns only the logged-in user\'s bookings', async () => {
    const userA = await createUserWithToken('user');
    const userB = await createUserWithToken('user', 'other@example.com');
    const event = await seedEvent();
    await seedBooking(userA.user.id, event.id, { tickets: 1 });
    await seedBooking(userB.user.id, event.id, { tickets: 2 });

    const res = await myBookings(userA.token);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].tickets).toBe(1);
  });

  it('lists the newest booking first', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent();
    await seedBooking(user.id, event.id, { tickets: 1, bookedAt: daysFromNow(-2) });
    await seedBooking(user.id, event.id, { tickets: 2, bookedAt: daysFromNow(-1) });

    const res = await myBookings(token);

    expect(res.body.map((booking: { tickets: number }) => booking.tickets)).toEqual([2, 1]);
  });

  it('includes the event details and the stored total price', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent({ code: 'CONC-9', name: 'Rock Night', venue: 'City Arena', startsAt: daysFromNow(5) });
    await seedBooking(user.id, event.id, { tickets: 2, totalPrice: 240 });

    const res = await myBookings(token);

    expect(res.body[0]).toMatchObject({
      id: expect.any(String),
      tickets: 2,
      totalPrice: 240,
      status: 'confirmed',
      event: { id: event.id, code: 'CONC-9', name: 'Rock Night', venue: 'City Arena' },
    });
    expect(new Date(res.body[0].event.startsAt).getTime()).not.toBeNaN();
    expect(new Date(res.body[0].bookedAt).getTime()).not.toBeNaN();
  });

  it('keeps the booked price after the event price changes', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent({ ticketPrice: 120 });
    await seedBooking(user.id, event.id, { tickets: 2, totalPrice: 240 });
    await Event.updateOne({ _id: event.id }, { ticketPrice: 999 });

    const res = await myBookings(token);

    expect(res.body[0].totalPrice).toBe(240);
  });

  it('includes cancelled bookings with their status', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent();
    await seedBooking(user.id, event.id, { status: 'cancelled', cancelledAt: new Date() });

    const res = await myBookings(token);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].status).toBe('cancelled');
  });

  it('marks a confirmed booking for an upcoming event as cancellable', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent({ startsAt: daysFromNow(5) });
    await seedBooking(user.id, event.id);

    const res = await myBookings(token);

    expect(res.body[0].canCancel).toBe(true);
  });

  it('marks a cancelled booking as not cancellable', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent({ startsAt: daysFromNow(5) });
    await seedBooking(user.id, event.id, { status: 'cancelled', cancelledAt: new Date() });

    const res = await myBookings(token);

    expect(res.body[0].canCancel).toBe(false);
  });

  it('marks a booking for an event that has started as not cancellable', async () => {
    const { user, token } = await createUserWithToken('user');
    const event = await seedEvent({ startsAt: daysFromNow(-1) });
    await seedBooking(user.id, event.id);

    const res = await myBookings(token);

    expect(res.body[0].canCancel).toBe(false);
  });
});
import request from 'supertest';
import app from '../src/app';
import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { seedBooking } from './helpers/bookings';
import { seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

describe('DELETE /api/events/:id for events that have bookings', () => {
  it('refuses to delete an event with a confirmed booking', async () => {
    const admin = await createUserWithToken('admin');
    const customer = await createUserWithToken('user');
    const event = await seedEvent();
    const booking = await seedBooking(customer.user.id, event.id);

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/booking/i);
    expect(await Event.findById(event.id)).not.toBeNull();
    expect(await Booking.findById(booking.id)).not.toBeNull();
  });

  it('also refuses when every booking was cancelled, because booking history is kept', async () => {
    const admin = await createUserWithToken('admin');
    const customer = await createUserWithToken('user');
    const event = await seedEvent();
    await seedBooking(customer.user.id, event.id, { status: 'cancelled', cancelledAt: new Date() });

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(409);
    expect(await Event.findById(event.id)).not.toBeNull();
  });
});
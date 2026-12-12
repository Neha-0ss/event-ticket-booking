import { Types } from 'mongoose';
import { Booking, IBooking } from '../../src/models/Booking';

// Inserts a booking straight into the test database, bypassing the API.
export async function seedBooking(userId: string, eventId: string, overrides: Partial<IBooking> = {}) {
  return Booking.create({
    user: new Types.ObjectId(userId),
    event: new Types.ObjectId(eventId),
    tickets: 1,
    totalPrice: 100,
    ...overrides,
  });
}
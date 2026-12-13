
import { HydratedDocument, Types } from 'mongoose';
import { AppError } from '../errors/AppError';
import { BOOKING_NOT_FOUND, EVENT_NOT_FOUND } from '../errors/messages';
import { Booking, IBooking } from '../models/Booking';
import { Event } from '../models/Event';
import { isObjectId } from '../validation/objectId';
import { parsePositiveInteger } from '../validation/quantityValidation';
import { User } from '../models/User';
import { parseBookingFilters } from '../validation/bookingFilterValidation';

const ALREADY_CANCELLED = 'Booking is already cancelled';

function hasStarted(startsAt: Date): boolean {
  return startsAt.getTime() <= Date.now();
}

// Avoids floating-point noise such as 59.97000000000001.
function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function toPublicBooking(booking: HydratedDocument<IBooking>) {
  return {
    id: booking.id,
    event: booking.event.toString(),
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt,
    status: booking.status,
    cancelledAt: booking.cancelledAt,
  };
}

// Called only after the atomic seat update failed: works out which rule was broken.
async function explainBookingFailure(eventId: string): Promise<AppError> {
  const event = await Event.findById(eventId);
  if (!event) {
    return new AppError(404, EVENT_NOT_FOUND);
  }
  if (hasStarted(event.startsAt)) {
    return new AppError(409, 'Event has already started');
  }
  if (event.seatsAvailable === 0) {
    return new AppError(409, 'Event is sold out');
  }
  const seats = event.seatsAvailable;
  return new AppError(409, `Only ${seats} ${seats === 1 ? 'seat' : 'seats'} available`);
}

export async function bookTickets(userId: string, eventId: string, input: Record<string, unknown>) {
  if (!isObjectId(eventId)) {
    throw new AppError(404, EVENT_NOT_FOUND);
  }
  const tickets = parsePositiveInteger(input.tickets, 'Tickets');

  // One atomic step: take the seats only if the event is upcoming AND enough seats remain.
  // Two simultaneous requests can never both take the last seats.
  const event = await Event.findOneAndUpdate(
    { _id: eventId, startsAt: { $gt: new Date() }, seatsAvailable: { $gte: tickets } },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: 'after' },
  );
  if (!event) {
    throw await explainBookingFailure(eventId);
  }

  try {
    const booking = await Booking.create({
      user: new Types.ObjectId(userId),
      event: event._id,
      tickets,
      // Price snapshot: later price changes never affect this booking.
      totalPrice: roundMoney(event.ticketPrice * tickets),
    });
    return toPublicBooking(booking);
  } catch (error) {
    // Give the seats back if the booking could not be saved.
    await Event.updateOne({ _id: event._id }, { $inc: { seatsAvailable: tickets } });
    throw error;
  }
}

export async function cancelBooking(userId: string, bookingId: string) {
  if (!isObjectId(bookingId)) {
    throw new AppError(404, BOOKING_NOT_FOUND);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError(404, BOOKING_NOT_FOUND);
  }
  if (booking.user.toString() !== userId) {
    throw new AppError(403, 'You can only cancel your own bookings');
  }
  if (booking.status === 'cancelled') {
    throw new AppError(409, ALREADY_CANCELLED);
  }

  const event = await Event.findById(booking.event);
  if (!event) {
    throw new AppError(404, EVENT_NOT_FOUND);
  }
  if (hasStarted(event.startsAt)) {
    throw new AppError(409, 'Cannot cancel a booking after the event has started');
  }

  // Atomic status change: if two cancellations arrive together, only one can win.
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!cancelled) {
    throw new AppError(409, ALREADY_CANCELLED);
  }

  try {
    await Event.updateOne({ _id: booking.event }, { $inc: { seatsAvailable: booking.tickets } });
  } catch (error) {
    // Undo the status change so bookings and seats stay consistent.
    await Booking.updateOne(
      { _id: booking._id },
      { $set: { status: 'confirmed' }, $unset: { cancelledAt: 1 } },
    );
    throw error;
  }

  return toPublicBooking(cancelled);
}

export async function listUserBookings(userId: string) {
  const bookings = await Booking.find({ user: new Types.ObjectId(userId) }).sort({ bookedAt: -1 });
  const events = await Event.find({ _id: { $in: bookings.map((booking) => booking.event) } });
  const eventsById = new Map(events.map((event) => [event.id, event] as const));

  return bookings.map((booking) => {
    const event = eventsById.get(booking.event.toString());
    return {
      ...toPublicBooking(booking),
      event: event
        ? { id: event.id, code: event.code, name: event.name, venue: event.venue, startsAt: event.startsAt }
        : { id: booking.event.toString() },
      // The server decides, so the frontend only has to show or hide the Cancel button.
      canCancel: booking.status === 'confirmed' && event !== undefined && !hasStarted(event.startsAt),
    };
  });
}

export async function listAllBookings(query: Record<string, unknown>) {
  const filters = parseBookingFilters(query);

  const search = Booking.find();
  if (filters.event) search.where('event').equals(filters.event);
  if (filters.status) search.where('status').equals(filters.status);
  const bookings = await search.sort({ bookedAt: -1 });

  const [users, events] = await Promise.all([
    User.find({ _id: { $in: bookings.map((booking) => booking.user) } }),
    Event.find({ _id: { $in: bookings.map((booking) => booking.event) } }),
  ]);
  const usersById = new Map(users.map((user) => [user.id, user] as const));
  const eventsById = new Map(events.map((event) => [event.id, event] as const));

  return bookings.map((booking) => {
    const user = usersById.get(booking.user.toString());
    const event = eventsById.get(booking.event.toString());
    return {
      ...toPublicBooking(booking),
      // Only these three user fields are shared. The password hash never leaves the server.
      user: user ? { id: user.id, name: user.name, email: user.email } : { id: booking.user.toString() },
      event: event
        ? { id: event.id, code: event.code, name: event.name, venue: event.venue, startsAt: event.startsAt }
        : { id: booking.event.toString() },
    };
  });
}

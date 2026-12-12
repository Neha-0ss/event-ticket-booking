import { HydratedDocument, Types } from 'mongoose';
import { AppError } from '../errors/AppError';
import { EVENT_NOT_FOUND } from '../errors/messages';
import { Booking, IBooking } from '../models/Booking';
import { Event } from '../models/Event';
import { isObjectId } from '../validation/objectId';
import { parsePositiveInteger } from '../validation/quantityValidation';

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
  if (event.startsAt.getTime() <= Date.now()) {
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
    { new: true },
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
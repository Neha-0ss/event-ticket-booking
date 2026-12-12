import { HydratedDocument } from 'mongoose';
import { AppError } from '../errors/AppError';
import { Event, IEvent } from '../models/Event';
import { isDuplicateKeyError } from '../errors/isDuplicateKeyError';
import { parseSearchCriteria } from '../validation/eventSearchValidation';
import { parsePositiveInteger } from '../validation/quantityValidation';
import { EVENT_NOT_FOUND } from '../errors/messages';
import { isObjectId } from '../validation/objectId';
import { Booking } from '../models/Booking';



import {
  parseCategory,
  parseEventCode,
  parseFutureDate,
  parsePrice,
  parseRequiredText,
  parseSeats,
} from '../validation/eventValidation';


const DUPLICATE_CODE_MESSAGE = 'An event with this code already exists';

// Only these fields are sent to the client.
export function toPublicEvent(event: HydratedDocument<IEvent>) {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    ticketPrice: event.ticketPrice,
    seatsAvailable: event.seatsAvailable,
  };
}
// Runs a database write and turns a unique-index violation on the event code into a clear 409.
async function withDuplicateCodeCheck<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    // Safety net: two simultaneous requests with the same code hit the unique index.
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, DUPLICATE_CODE_MESSAGE);
    }
    throw error;
  }
}

export async function createEvent(input: Record<string, unknown>) {
  const data: IEvent = {
    code: parseEventCode(input.code),
    name: parseRequiredText(input.name, 'Name'),
    venue: parseRequiredText(input.venue, 'Venue'),
    category: parseCategory(input.category),
    startsAt: parseFutureDate(input.startsAt),
    ticketPrice: parsePrice(input.ticketPrice),
    seatsAvailable: parseSeats(input.seatsAvailable),
  };

  if (await Event.exists({ code: data.code })) {
    throw new AppError(409, DUPLICATE_CODE_MESSAGE);
  }

   return toPublicEvent(await withDuplicateCodeCheck(() => Event.create(data)));
}

export async function listUpcomingEvents() {
  return searchUpcomingEvents({});
}

// Turns user text into a regex that matches it literally, so "(" or ".*" cannot act as patterns.
function containsIgnoringCase(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

export async function searchUpcomingEvents(query: Record<string, unknown>) {
  const criteria = parseSearchCriteria(query);

  // Search only ever covers events that have not started yet.
  const search = Event.find().gt('startsAt', new Date());

  if (criteria.name) search.where('name').regex(containsIgnoringCase(criteria.name));
  if (criteria.venue) search.where('venue').regex(containsIgnoringCase(criteria.venue));
  if (criteria.category) search.where('category').equals(criteria.category);
  if (criteria.from) search.gte('startsAt', criteria.from);
  if (criteria.to) search.lte('startsAt', criteria.to);
  if (criteria.minPrice !== undefined) search.where('ticketPrice').gte(criteria.minPrice);
  if (criteria.maxPrice !== undefined) search.where('ticketPrice').lte(criteria.maxPrice);

  const events = await search.sort({ startsAt: 1 });
  return events.map(toPublicEvent);
}



// A malformed id can never match an event, so it is reported as "not found".
function assertEventId(id: string): void {
  if (!isObjectId(id)) {
    throw new AppError(404, EVENT_NOT_FOUND);
  }
}

export async function updateEvent(id: string, input: Record<string, unknown>) {
  assertEventId(id);

  if (input.seatsAvailable !== undefined) {
    throw new AppError(400, 'Seats cannot be changed here. Use the add-seats endpoint instead');
  }

  // Only the fields that were sent are validated and changed.
  const changes: Partial<IEvent> = {};
  if (input.code !== undefined) changes.code = parseEventCode(input.code);
  if (input.name !== undefined) changes.name = parseRequiredText(input.name, 'Name');
  if (input.venue !== undefined) changes.venue = parseRequiredText(input.venue, 'Venue');
  if (input.category !== undefined) changes.category = parseCategory(input.category);
  if (input.startsAt !== undefined) changes.startsAt = parseFutureDate(input.startsAt);
  if (input.ticketPrice !== undefined) changes.ticketPrice = parsePrice(input.ticketPrice);

  if (Object.keys(changes).length === 0) {
    throw new AppError(400, 'No valid fields to update were provided');
  }

  const event = await Event.findById(id);
  if (!event) {
    throw new AppError(404, EVENT_NOT_FOUND);
  }

  // The event is allowed to keep its own code, but no other event may already use it.
  if (changes.code && (await Event.exists({ code: changes.code, _id: { $ne: event._id } }))) {
    throw new AppError(409, DUPLICATE_CODE_MESSAGE);
  }

    event.set(changes);
  await withDuplicateCodeCheck(() => event.save());
  return toPublicEvent(event);
}

export async function deleteEvent(id: string): Promise<void> {
  assertEventId(id);

  if (!(await Event.exists({ _id: id }))) {
    throw new AppError(404, EVENT_NOT_FOUND);
  }
  // Booking history is kept, so an event that has ever been booked cannot be deleted.
  if (await Booking.exists({ event: id })) {
    throw new AppError(409, 'Cannot delete an event that has bookings');
  }
  await Event.deleteOne({ _id: id });
}

export async function addSeatsToEvent(id: string, input: Record<string, unknown>) {
  assertEventId(id);
  const seats = parsePositiveInteger(input.seats, 'Seats');

  // $inc is atomic, so simultaneous additions add up correctly.
  const event = await Event.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, { returnDocument: 'after' });
  if (!event) {
    throw new AppError(404, EVENT_NOT_FOUND);
  }
  return toPublicEvent(event);
}

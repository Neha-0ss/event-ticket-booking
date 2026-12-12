import { HydratedDocument } from 'mongoose';
import { AppError } from '../errors/AppError';
import { Event, IEvent } from '../models/Event';
import { isDuplicateKeyError } from '../errors/isDuplicateKeyError';
import { parseSearchCriteria } from '../validation/eventSearchValidation';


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

  try {
    return toPublicEvent(await Event.create(data));
  } catch (error) {
    // Safety net: two simultaneous requests with the same code hit the unique index.
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, DUPLICATE_CODE_MESSAGE);
    }
    throw error;
  }
}

export async function listUpcomingEvents() {
  const events = await Event.find({ startsAt: { $gt: new Date() } }).sort({ startsAt: 1 });
  return events.map(toPublicEvent);
}

// Turns user text into a regex that matches it literally, so "(" or ".*" cannot act as patterns.
function containsIgnoringCase(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

export async function searchUpcomingEvents(query: Record<string, unknown>) {
  const criteria = parseSearchCriteria(query);

  // Search only ever covers events that have not started yet.
  const search = Event.find().where('startsAt').gt(new Date());

  if (criteria.name) search.where('name').regex(containsIgnoringCase(criteria.name));
  if (criteria.venue) search.where('venue').regex(containsIgnoringCase(criteria.venue));
  if (criteria.category) search.where('category').equals(criteria.category);
  if (criteria.from) search.where('startsAt').gte(criteria.from);
  if (criteria.to) search.where('startsAt').lte(criteria.to);
  if (criteria.minPrice !== undefined) search.where('ticketPrice').gte(criteria.minPrice);
  if (criteria.maxPrice !== undefined) search.where('ticketPrice').lte(criteria.maxPrice);

  const events = await search.sort({ startsAt: 1 });
  return events.map(toPublicEvent);
}
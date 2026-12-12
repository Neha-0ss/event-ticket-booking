import { Event, IEvent } from '../../src/models/Event';

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY_MS);
}

let counter = 0;

// Inserts an event directly into the test database, with sensible defaults.
// Bypasses the API so tests can create events that are already in the past.
export async function seedEvent(overrides: Partial<IEvent> = {}) {
  counter += 1;
  return Event.create({
    code: `EVT-${counter}`,
    name: 'Sample Event',
    venue: 'Sample Venue',
    category: 'concert',
    startsAt: daysFromNow(7),
    ticketPrice: 100,
    seatsAvailable: 50,
    ...overrides,
  });
}

export async function seatsOf(eventId: string) {
  return (await Event.findById(eventId))?.seatsAvailable;
}
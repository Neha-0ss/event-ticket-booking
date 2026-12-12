import { connectDB, disconnectDB } from '../config/db';
import { config } from '../config/env';
import { Event, IEvent } from '../models/Event';
import { ensureAdmin } from '../services/adminSeedService';

const DAY_MS = 24 * 60 * 60 * 1000;

function inDays(days: number, hour = 19): Date {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setHours(hour, 0, 0, 0);
  return date;
}

const admin = {
  name: 'Site Admin',
  email: process.env.ADMIN_EMAIL ?? 'admin@example.com',
  password: process.env.ADMIN_PASSWORD ?? 'Admin@12345',
};

// Demo events for local development and screenshots.
const demoEvents: IEvent[] = [
  { code: 'CONC-001', name: 'Sunset Rock Night', venue: 'City Arena', category: 'concert', startsAt: inDays(9), ticketPrice: 1500, seatsAvailable: 120 },
  { code: 'CONC-002', name: 'Sold Out Jazz Evening', venue: 'Blue Note Hall', category: 'concert', startsAt: inDays(5), ticketPrice: 2200, seatsAvailable: 0 },
  { code: 'CONF-001', name: 'Cloud and DevOps Summit', venue: 'Grand Convention Centre', category: 'conference', startsAt: inDays(21, 9), ticketPrice: 3500, seatsAvailable: 300 },
  { code: 'CONF-002', name: 'AI in Practice Conference', venue: 'Tech Park Auditorium', category: 'conference', startsAt: inDays(30, 10), ticketPrice: 4500, seatsAvailable: 200 },
  { code: 'SPRT-001', name: 'City Football Derby', venue: 'Central Stadium', category: 'sports', startsAt: inDays(12, 18), ticketPrice: 800, seatsAvailable: 5000 },
  { code: 'SPRT-002', name: 'Inter-College Cricket Final', venue: 'University Ground', category: 'sports', startsAt: inDays(16, 14), ticketPrice: 300, seatsAvailable: 800 },
  { code: 'THTR-001', name: 'Hamlet: A Modern Retelling', venue: 'Royal Theatre', category: 'theatre', startsAt: inDays(7), ticketPrice: 700, seatsAvailable: 150 },
  { code: 'THTR-002', name: 'Comedy Night Live', venue: 'Laugh Lounge', category: 'theatre', startsAt: inDays(3, 20), ticketPrice: 600, seatsAvailable: 80 },
];

async function main(): Promise<void> {
  await connectDB(config.mongoUri);
  await ensureAdmin(admin);

  // Inserts only events whose code does not exist yet, so running this twice is safe.
  for (const event of demoEvents) {
    await Event.updateOne({ code: event.code }, { $setOnInsert: event }, { upsert: true });
  }
  console.log(`Admin ready: ${admin.email}`);
  console.log(`Demo events ensured: ${demoEvents.length}`);
}

main()
  .catch((error) => {
    console.error('Seeding failed:', (error as Error).message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
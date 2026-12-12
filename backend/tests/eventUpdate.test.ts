import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { Event } from '../src/models/Event';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { daysFromNow, seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

function updateEvent(token: string, id: string, body: Record<string, unknown>) {
  return request(app).put(`/api/events/${id}`).set('Authorization', `Bearer ${token}`).send(body);
}

describe('PUT /api/events/:id', () => {
  it('lets an admin update event details and saves them', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent({ code: 'OLD-1' });
    const newDate = daysFromNow(15);

    const res = await updateEvent(token, event.id, {
      name: 'New Name',
      venue: 'New Venue',
      category: 'sports',
      ticketPrice: 750,
      startsAt: newDate.toISOString(),
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: event.id,
      code: 'OLD-1',
      name: 'New Name',
      venue: 'New Venue',
      category: 'sports',
      ticketPrice: 750,
    });
    expect(new Date(res.body.startsAt).getTime()).toBe(newDate.getTime());

    const saved = await Event.findById(event.id);
    expect(saved?.name).toBe('New Name');
    expect(saved?.ticketPrice).toBe(750);
  });

  it('changes only the fields that were sent', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent({ name: 'Original', venue: 'Original Venue', ticketPrice: 100 });

    const res = await updateEvent(token, event.id, { ticketPrice: 250 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Original', venue: 'Original Venue', ticketPrice: 250 });
  });

  it('stores an updated event code in uppercase', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent();

    const res = await updateEvent(token, event.id, { code: ' new-code ' });

    expect(res.status).toBe(200);
    expect(res.body.code).toBe('NEW-CODE');
  });

  it('rejects a request without a token with 401', async () => {
    const event = await seedEvent();

    const res = await request(app).put(`/api/events/${event.id}`).send({ name: 'Hacked' });

    expect(res.status).toBe(401);
  });

  it('rejects a normal user with 403 and leaves the event unchanged', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent({ name: 'Original' });

    const res = await updateEvent(token, event.id, { name: 'Hacked' });

    expect(res.status).toBe(403);
    expect((await Event.findById(event.id))?.name).toBe('Original');
  });

  it('returns 404 for an event that does not exist', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await updateEvent(token, new mongoose.Types.ObjectId().toString(), { name: 'Ghost' });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  it('returns 404 for a malformed event id', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await updateEvent(token, 'not-an-id', { name: 'Ghost' });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  it('rejects a code that belongs to another event with 409', async () => {
    const { token } = await createUserWithToken('admin');
    await seedEvent({ code: 'AAA-1' });
    const second = await seedEvent({ code: 'BBB-1' });

    const res = await updateEvent(token, second.id, { code: 'AAA-1' });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/code/i);
    expect((await Event.findById(second.id))?.code).toBe('BBB-1');
  });

  it('treats codes as the same regardless of letter case when checking duplicates', async () => {
    const { token } = await createUserWithToken('admin');
    await seedEvent({ code: 'AAA-1' });
    const second = await seedEvent({ code: 'BBB-1' });

    const res = await updateEvent(token, second.id, { code: 'aaa-1' });

    expect(res.status).toBe(409);
  });

  it('allows an event to keep its own code', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent({ code: 'KEEP-1' });

    const res = await updateEvent(token, event.id, { code: 'keep-1', name: 'Renamed' });

    expect(res.status).toBe(200);
    expect(res.body.code).toBe('KEEP-1');
  });

  it('rejects a seatsAvailable change and points to the add-seats endpoint', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent({ seatsAvailable: 40 });

    const res = await updateEvent(token, event.id, { seatsAvailable: 10 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/add-seats/i);
    expect((await Event.findById(event.id))?.seatsAvailable).toBe(40);
  });

  it('rejects an empty update with 400', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent();

    const res = await updateEvent(token, event.id, {});

    expect(res.status).toBe(400);
  });

  const invalidCases: [string, Record<string, unknown>][] = [
    ['a blank name', { name: '   ' }],
    ['a blank venue', { venue: '' }],
    ['a blank code', { code: '  ' }],
    ['an unknown category', { category: 'festival' }],
    ['an invalid date', { startsAt: 'not-a-date' }],
    ['a date in the past', { startsAt: daysFromNow(-1).toISOString() }],
    ['a negative price', { ticketPrice: -1 }],
    ['a non-numeric price', { ticketPrice: 'free' }],
  ];

  it.each(invalidCases)('rejects %s with 400', async (_label, body) => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent();

    const res = await updateEvent(token, event.id, body);

    expect(res.status).toBe(400);
  });
});
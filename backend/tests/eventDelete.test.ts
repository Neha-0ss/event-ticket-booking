import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { Event } from '../src/models/Event';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

function deleteEvent(token: string, id: string) {
  return request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${token}`);
}

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent();

    const res = await deleteEvent(token, event.id);

    expect(res.status).toBe(204);
    expect(await Event.findById(event.id)).toBeNull();
  });

 
it('deletes only the requested event', async () => {
  const { token } = await createUserWithToken('admin');
  const doomed = await seedEvent();
  const survivor = await seedEvent();

  const res = await deleteEvent(token, doomed.id);

  expect(res.status).toBe(204);
  expect(await Event.findById(doomed.id)).toBeNull();
  expect(await Event.findById(survivor.id)).not.toBeNull();
});


  it('rejects a request without a token with 401', async () => {
    const event = await seedEvent();

    const res = await request(app).delete(`/api/events/${event.id}`);

    expect(res.status).toBe(401);
    expect(await Event.findById(event.id)).not.toBeNull();
  });

  it('rejects a normal user with 403 and keeps the event', async () => {
    const { token } = await createUserWithToken('user');
    const event = await seedEvent();

    const res = await deleteEvent(token, event.id);

    expect(res.status).toBe(403);
    expect(await Event.findById(event.id)).not.toBeNull();
  });

  it('returns 404 for an event that does not exist', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await deleteEvent(token, new mongoose.Types.ObjectId().toString());

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  it('returns 404 for a malformed event id', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await deleteEvent(token, 'not-an-id');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  it('returns 404 when the same event is deleted twice', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await seedEvent();
    await deleteEvent(token, event.id);

    const res = await deleteEvent(token, event.id);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });
});
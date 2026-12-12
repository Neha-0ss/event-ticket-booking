import request from 'supertest';
import app from '../src/app';
import { connectTestDB, clearDatabase, closeTestDB } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { daysFromNow, seedEvent } from './helpers/events';

beforeAll(connectTestDB);
afterEach(clearDatabase);
afterAll(closeTestDB);

// Four upcoming events with different names, venues, categories, prices and dates.
async function seedCatalog() {
  await seedEvent({ code: 'ROCK-1', name: 'Rock Night', venue: 'City Arena', category: 'concert', ticketPrice: 500, startsAt: daysFromNow(3) });
  await seedEvent({ code: 'TECH-1', name: 'Tech Summit', venue: 'Grand Hall', category: 'conference', ticketPrice: 2000, startsAt: daysFromNow(10) });
  await seedEvent({ code: 'FOOT-1', name: 'Football Final', venue: 'City Stadium', category: 'sports', ticketPrice: 800, startsAt: daysFromNow(20) });
  await seedEvent({ code: 'PLAY-1', name: 'Hamlet', venue: 'Grand Hall', category: 'theatre', ticketPrice: 300, startsAt: daysFromNow(30) });
}

async function searchAs(token: string, query: Record<string, string | number> = {}) {
  return request(app).get('/api/events/search').query(query).set('Authorization', `Bearer ${token}`);
}

function names(res: { body: { name: string }[] }): string[] {
  return res.body.map((event) => event.name);
}

describe('GET /api/events/search', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await request(app).get('/api/events/search');

    expect(res.status).toBe(401);
  });

  it('returns all upcoming events, soonest first, when no filters are given', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token);

    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Rock Night', 'Tech Summit', 'Football Final', 'Hamlet']);
  });

  it('excludes events that have already started', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();
    await seedEvent({ name: 'Old Show', startsAt: daysFromNow(-2) });

    const res = await searchAs(token);

    expect(names(res)).not.toContain('Old Show');
  });

  it('matches part of the name, ignoring letter case', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { name: 'rOcK' });

    expect(names(res)).toEqual(['Rock Night']);
  });

  it('matches part of the venue, ignoring letter case', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { venue: 'GRAND' });

    expect(names(res)).toEqual(['Tech Summit', 'Hamlet']);
  });

  it('filters by category', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { category: 'sports' });

    expect(names(res)).toEqual(['Football Final']);
  });

  it('filters by a price range, including both ends', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { minPrice: 500, maxPrice: 800 });

    expect(names(res)).toEqual(['Rock Night', 'Football Final']);
  });

  it('filters by minimum price only', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { minPrice: 1000 });

    expect(names(res)).toEqual(['Tech Summit']);
  });

  it('filters by maximum price only, including the exact price', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { maxPrice: 300 });

    expect(names(res)).toEqual(['Hamlet']);
  });

  it('filters by a date range', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, {
      from: daysFromNow(5).toISOString(),
      to: daysFromNow(25).toISOString(),
    });

    expect(names(res)).toEqual(['Tech Summit', 'Football Final']);
  });

  it('treats a date-only "to" as the end of that day', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { to: daysFromNow(10).toISOString().slice(0, 10) });

    expect(names(res)).toEqual(['Rock Night', 'Tech Summit']);
  });

  it('combines several filters', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { venue: 'city', category: 'sports' });

    expect(names(res)).toEqual(['Football Final']);
  });

  it('returns an empty list when nothing matches', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { name: 'does not exist' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('ignores blank filters sent by an empty search form', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { name: '', venue: '', category: '' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
  });

  it('matches special characters literally instead of as a regular expression', async () => {
    const { token } = await createUserWithToken('user');
    await seedEvent({ name: 'Rock (Live)', startsAt: daysFromNow(4) });

    const res = await searchAs(token, { name: '(' });

    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Rock (Live)']);
  });

  it('does not treat ".*" as a wildcard', async () => {
    const { token } = await createUserWithToken('user');
    await seedCatalog();

    const res = await searchAs(token, { name: '.*' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  const invalidQueries: [string, Record<string, string | number>][] = [
    ['an unknown category', { category: 'festival' }],
    ['an invalid "from" date', { from: 'not-a-date' }],
    ['an invalid "to" date', { to: 'not-a-date' }],
    ['a non-numeric minPrice', { minPrice: 'cheap' }],
    ['a non-numeric maxPrice', { maxPrice: 'cheap' }],
    ['a negative minPrice', { minPrice: -1 }],
  ];

  it.each(invalidQueries)('rejects %s with 400', async (_label, query) => {
    const { token } = await createUserWithToken('user');

    const res = await searchAs(token, query);

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
  });

  it('rejects a minPrice higher than maxPrice with 400', async () => {
    const { token } = await createUserWithToken('user');

    const res = await searchAs(token, { minPrice: 900, maxPrice: 100 });

    expect(res.status).toBe(400);
  });

  it('rejects a "from" date after the "to" date with 400', async () => {
    const { token } = await createUserWithToken('user');

    const res = await searchAs(token, {
      from: daysFromNow(10).toISOString(),
      to: daysFromNow(2).toISOString(),
    });

    expect(res.status).toBe(400);
  });
});
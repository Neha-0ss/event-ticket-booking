import type { Express } from 'express';
import request from 'supertest';

const ORIGINAL = process.env.CORS_ORIGIN;

// env.ts reads CORS_ORIGIN when it is first imported, so each test loads a fresh copy of the app.
function loadAppWith(origins: string): Express {
  process.env.CORS_ORIGIN = origins;
  jest.resetModules();
  return require('../src/app').default as Express;
}

afterEach(() => {
  if (ORIGINAL === undefined) {
    delete process.env.CORS_ORIGIN;
  } else {
    process.env.CORS_ORIGIN = ORIGINAL;
  }
});

describe('CORS_ORIGIN setting', () => {
  it('lets the app answer to the configured origin', async () => {
    const app = loadAppWith('https://tickethub.example.com');

    const res = await request(app).get('/api/health').set('Origin', 'https://tickethub.example.com');

    expect(res.headers['access-control-allow-origin']).toBe('https://tickethub.example.com');
  });

  it('gives no permission to an origin that is not configured', async () => {
    const app = loadAppWith('https://tickethub.example.com');

    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('supports several configured origins', async () => {
    const app = loadAppWith('https://one.example.com,https://two.example.com');

    const res = await request(app).get('/api/health').set('Origin', 'https://two.example.com');

    expect(res.headers['access-control-allow-origin']).toBe('https://two.example.com');
  });

  it('ignores spaces and a trailing slash in the setting', async () => {
    const app = loadAppWith(' https://tickethub.example.com/ ');

    const res = await request(app).get('/api/health').set('Origin', 'https://tickethub.example.com');

    expect(res.headers['access-control-allow-origin']).toBe('https://tickethub.example.com');
  });
});
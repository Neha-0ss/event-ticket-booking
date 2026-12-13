import cors from 'cors';
import express from 'express';
import request from 'supertest';
import { buildCorsOptions, parseOrigins } from '../src/config/cors';

// A tiny app that uses only the CORS setup, so these tests need no database.
function appWithOrigins(origins: string[]) {
  const app = express();
  app.use(cors(buildCorsOptions(origins)));
  app.get('/ping', (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

describe('parseOrigins', () => {
  it('returns an empty list when nothing is configured', () => {
    expect(parseOrigins(undefined)).toEqual([]);
    expect(parseOrigins('')).toEqual([]);
    expect(parseOrigins('   ')).toEqual([]);
  });

  it('splits a comma-separated list and trims spaces', () => {
    expect(parseOrigins('https://a.example.com, https://b.example.com')).toEqual([
      'https://a.example.com',
      'https://b.example.com',
    ]);
  });

  it('removes trailing slashes, which browsers never send in the Origin header', () => {
    expect(parseOrigins('https://a.example.com/')).toEqual(['https://a.example.com']);
  });

  it('ignores empty entries', () => {
    expect(parseOrigins('https://a.example.com,, ,')).toEqual(['https://a.example.com']);
  });
});

describe('buildCorsOptions', () => {
  it('allows any origin when no origins are configured (development default)', async () => {
    const res = await request(appWithOrigins([])).get('/ping').set('Origin', 'https://anything.example');

    expect(res.headers['access-control-allow-origin']).toBeDefined();
  });

  it('allows a configured origin', async () => {
    const res = await request(appWithOrigins(['https://tickethub.example.com']))
      .get('/ping')
      .set('Origin', 'https://tickethub.example.com');

    expect(res.headers['access-control-allow-origin']).toBe('https://tickethub.example.com');
  });

  it('allows every origin in a list', async () => {
    const app = appWithOrigins(['https://one.example.com', 'https://two.example.com']);

    const res = await request(app).get('/ping').set('Origin', 'https://two.example.com');

    expect(res.headers['access-control-allow-origin']).toBe('https://two.example.com');
  });

  it('does not give permission to an origin that is not configured', async () => {
    const res = await request(appWithOrigins(['https://tickethub.example.com']))
      .get('/ping')
      .set('Origin', 'https://evil.example.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('still serves requests that carry no Origin header, such as curl and health checks', async () => {
    const res = await request(appWithOrigins(['https://tickethub.example.com'])).get('/ping');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('answers a preflight request from an allowed origin', async () => {
    const res = await request(appWithOrigins(['https://tickethub.example.com']))
      .options('/ping')
      .set('Origin', 'https://tickethub.example.com')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('https://tickethub.example.com');
    expect(res.headers['access-control-allow-headers']).toMatch(/authorization/i);
  });

  it('gives no permission in a preflight from another origin', async () => {
    const res = await request(appWithOrigins(['https://tickethub.example.com']))
      .options('/ping')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
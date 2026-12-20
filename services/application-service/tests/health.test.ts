import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('application-service HTTP foundation', () => {
  const app = createApp();

  it('GET /health returns service status and dependency checks', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('application-service');
    expect(res.body.status).toBe('ok');
    expect(res.body.phase).toBe('phase-1-foundation');
    expect(res.body.checks).toHaveProperty('database');
    expect(res.body.checks).toHaveProperty('redis');
    expect(res.body.checks).toHaveProperty('rabbitmq');
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('GET /health/live returns liveness payload', async () => {
    const res = await request(app).get('/health/live');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('application-service');
  });

  it('GET /api/v1/meta returns domain isolation metadata', async () => {
    const res = await request(app).get('/api/v1/meta');
    expect(res.status).toBe(200);
    expect(res.body.databaseIsolation).toBe('parikshahub_application');
  });

  it('returns structured 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.requestId).toBeTruthy();
  });
});

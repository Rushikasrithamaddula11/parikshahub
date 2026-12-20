import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('exam-operations-service HTTP foundation', () => {
  const app = createApp();

  it('GET /health returns service status and infra checks including MinIO', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('exam-operations-service');
    expect(res.body.status).toBe('ok');
    expect(res.body.checks).toHaveProperty('database');
    expect(res.body.checks).toHaveProperty('minio');
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('GET /api/v1/meta returns isolated database name', async () => {
    const res = await request(app).get('/api/v1/meta');
    expect(res.status).toBe(200);
    expect(res.body.databaseIsolation).toBe('parikshahub_exam_ops');
  });
});

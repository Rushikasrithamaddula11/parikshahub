import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('evaluation-service Phase 2 contracts & scoring preview', () => {
  const app = createApp();

  it('POST /api/scoring/preview calculates exact raw marks', async () => {
    const res = await request(app).post('/api/scoring/preview').send({
      rules: [
        { questionNo: 1, acceptedOptions: ['A'], isDropped: false },
        { questionNo: 2, acceptedOptions: ['B', 'D'], isDropped: false },
        { questionNo: 3, acceptedOptions: ['C'], isDropped: false },
        { questionNo: 4, acceptedOptions: ['A'], isDropped: true },
      ],
      responses: { '1': 'A', '2': 'D', '3': 'A', '4': '' },
    });
    expect(res.status).toBe(200);
    expect(res.body.data.rawScore).toBe(2.75);
  });

  it('GET /api/docs/openapi.json serves OpenAPI 3.1 contract', async () => {
    const res = await request(app).get('/api/docs/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.1.0');
  });
});

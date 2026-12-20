export const evaluationOpenApi = {
  openapi: '3.1.0',
  info: {
    title: 'PARIKSHAHUB — Evaluation & Results Service API',
    version: '0.2.0',
    description:
      'Initial API contracts for answer keys, ₹100 objections, scoring jobs, normalisation, merit lists, and result publications, plus a live scoring preview endpoint.',
  },
  servers: [{ url: 'http://localhost:4003' }],
  paths: {
    '/health': { get: { summary: 'Readiness & dependency checks', responses: { '200': { description: 'OK' } } } },
    '/api/scoring/preview': {
      post: {
        summary: 'Pure deterministic calculation preview (+1, -0.25, 0, dropped +1, multi-correct)',
        responses: { '200': { description: 'Raw score breakdown' } },
      },
    },
    '/api/papers': { get: { summary: 'List exam papers (contract)', responses: { '501': { description: 'Phase 3 implementation' } } } },
    '/api/answer-keys': { get: { summary: 'List versioned answer keys (contract)', responses: { '501': { description: 'Phase 3 implementation' } } } },
    '/api/objections': { post: { summary: 'Submit ₹100 answer key objection (contract)', responses: { '501': { description: 'Phase 3 implementation' } } } },
    '/api/results': { get: { summary: 'Fetch published merit lists & results (contract)', responses: { '501': { description: 'Phase 3 implementation' } } } },
  },
} as const;

export const examOpsOpenApi = {
  openapi: '3.1.0',
  info: {
    title: 'PARIKSHAHUB — Exam Operations Service API',
    version: '0.3.0',
    description:
      'Deterministic seat allocation, centre capacity management, chunk-based admit card PDF generation, high-priority reissue, and safe public QR verification.',
  },
  servers: [{ url: 'http://localhost:4002' }],
  paths: {
    '/health': { get: { summary: 'Readiness & dependency checks', responses: { '200': { description: 'OK' } } } },
    '/api/allocations/run': {
      post: {
        summary: 'Trigger deterministic allocation run (EXAM_ADMIN only)',
        responses: {
          '201': { description: 'Allocation run completed' },
          '200': { description: 'Idempotent reuse of identical snapshot run' },
          '409': { description: 'Concurrent run already active' },
        },
      },
    },
    '/api/allocations/summary': {
      get: {
        summary: 'Admin allocation dashboard summary & shift-wise utilization',
        responses: { '200': { description: 'OK' } },
      },
    },
    '/api/allocations/status/{runId}': {
      get: { summary: 'Fetch status & progress of an allocation run', responses: { '200': { description: 'OK' }, '404': { description: 'Not found' } } },
    },
    '/api/allocations/candidate/{candidateId}': {
      get: { summary: 'Fetch active seat allocation for a candidate (ownership enforced)', responses: { '200': { description: 'OK' }, '403': { description: 'Forbidden' } } },
    },
    '/api/allocations/centres/capacity': {
      get: { summary: 'Paginated shift-wise centre capacity utilization', responses: { '200': { description: 'Paginated list' } } },
    },
    '/api/admit-cards/me': {
      get: { summary: 'Authenticated candidate admit card & allocation status', responses: { '200': { description: 'OK' } } },
    },
    '/api/admit-cards/status/{candidateId}': {
      get: { summary: 'Fetch admit card generation status & revision metadata', responses: { '200': { description: 'OK' } } },
    },
    '/api/admit-cards/{id}/download': {
      get: { summary: 'Issue short-lived private MinIO presigned PDF download URL (ownership enforced)', responses: { '200': { description: 'Presigned URL' }, '403': { description: 'Forbidden' } } },
    },
    '/api/admit-cards/{candidateId}/reissue': {
      post: { summary: 'High-priority individual reissue (increments revision, invalidates old QR)', responses: { '201': { description: 'Reissued' } } },
    },
    '/api/admit-cards/verify/{token}': {
      get: { summary: 'Public QR verification (safe masked fields only; never exposes PII)', responses: { '200': { description: 'Valid/invalid verification payload' } } },
    },
  },
} as const;

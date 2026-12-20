export const applicationServiceOpenApi = {
  openapi: '3.1.0',
  info: {
    title: 'PARIKSHAHUB — Application & Payment Service API',
    version: '0.2.0',
    description:
      'Candidate registration, applications (3 distinct district preferences, accessibility, fee waivers), idempotent ₹500 payments, webhook deduplication, and MinIO presigned document uploads.',
  },
  servers: [{ url: 'http://localhost:4001', description: 'Local development server' }],
  paths: {
    '/health': { get: { summary: 'Readiness & dependency checks', responses: { '200': { description: 'OK' } } } },
    '/api/candidates': {
      post: {
        summary: 'Register a new candidate with profile',
        responses: { '201': { description: 'Candidate created' }, '400': { description: 'Validation error' }, '409': { description: 'Duplicate email/phone' } },
      },
    },
    '/api/candidates/{id}': {
      get: { summary: 'Fetch masked candidate profile', responses: { '200': { description: 'OK' }, '404': { description: 'Not found' } } },
      patch: { summary: 'Update candidate contact/profile details', responses: { '200': { description: 'Updated' }, '404': { description: 'Not found' } } },
    },
    '/api/applications': {
      post: {
        summary: 'Submit examination application (3 distinct districts, accessibility, optional fee waiver)',
        responses: { '201': { description: 'Application submitted' }, '409': { description: 'Duplicate application for cycle' } },
      },
      get: {
        summary: 'List applications (paginated & filterable)',
        responses: { '200': { description: 'Paginated list' } },
      },
    },
    '/api/applications/{id}': {
      get: { summary: 'Fetch application by ID', responses: { '200': { description: 'OK' }, '404': { description: 'Not found' } } },
    },
    '/api/payments/initiate': {
      post: {
        summary: 'Initiate idempotent ₹500 application payment',
        responses: { '201': { description: 'Payment initiated' }, '200': { description: 'Idempotent replay' }, '409': { description: 'Already paid or fee waived' } },
      },
    },
    '/api/payments/webhook': {
      post: {
        summary: 'Process payment gateway callback with deduplication & late-callback safety',
        responses: { '200': { description: 'Processed or safely deduplicated' }, '409': { description: 'Conflict with existing successful payment' } },
      },
    },
    '/api/payments/{id}': {
      get: { summary: 'Fetch payment and transaction audit history', responses: { '200': { description: 'OK' }, '404': { description: 'Not found' } } },
    },
    '/api/storage/presign-upload': {
      post: {
        summary: 'Issue short-lived private MinIO presigned upload URL for candidate photo/document',
        responses: { '200': { description: 'Presigned URL issued' }, '503': { description: 'MinIO not configured' } },
      },
    },
  },
} as const;

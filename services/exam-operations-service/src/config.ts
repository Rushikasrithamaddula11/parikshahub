import 'dotenv/config';
import { getCsvEnv, getEnv, getPort, loadInfraConfig } from '@parikshahub/shared';

export const serviceConfig = {
  serviceName: 'exam-operations-service',
  version: '0.1.0',
  nodeEnv: getEnv('NODE_ENV', 'development')!,
  port: getPort('EXAM_OPERATIONS_SERVICE_PORT', getPort('PORT', 4002)),
  corsOrigins: getCsvEnv('CORS_ALLOWED_ORIGINS', [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]),
  domainCapabilities: [
    'exam-centre-management',
    'seat-allocation',
    'admit-card-generation',
    'answer-sheet-scanning',
  ],
  infra: loadInfraConfig('DATABASE_URL'),
} as const;

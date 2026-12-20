import 'dotenv/config';
import { getCsvEnv, getEnv, getPort, loadInfraConfig } from '@parikshahub/shared';

export const serviceConfig = {
  serviceName: 'evaluation-service',
  version: '0.1.0',
  nodeEnv: getEnv('NODE_ENV', 'development')!,
  port: getPort('EVALUATION_SERVICE_PORT', getPort('PORT', 4003)),
  corsOrigins: getCsvEnv('CORS_ALLOWED_ORIGINS', [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]),
  domainCapabilities: [
    'answer-key-management',
    'objection-management',
    'scoring',
    'normalisation',
    'result-publication',
  ],
  infra: loadInfraConfig('DATABASE_URL'),
} as const;

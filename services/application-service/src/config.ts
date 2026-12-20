import 'dotenv/config';
import { getCsvEnv, getEnv, getPort, loadInfraConfig } from '@parikshahub/shared';

export const serviceConfig = {
  serviceName: 'application-service',
  version: '0.1.0',
  nodeEnv: getEnv('NODE_ENV', 'development')!,
  port: getPort('APPLICATION_SERVICE_PORT', getPort('PORT', 4001)),
  corsOrigins: getCsvEnv('CORS_ALLOWED_ORIGINS', [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]),
  domainCapabilities: [
    'candidate-registration',
    'application-management',
    'payment-processing',
  ],
  infra: loadInfraConfig('DATABASE_URL'),
} as const;

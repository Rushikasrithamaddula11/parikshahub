import 'dotenv/config';
import { EXCHANGES, QUEUES, getEnv, getPort, loadInfraConfig } from '@parikshahub/shared';

export const workerConfig = {
  workerName: 'scanning-scoring-worker',
  version: '0.1.0',
  nodeEnv: getEnv('NODE_ENV', 'development')!,
  prefetch: getPort('WORKER_PREFETCH', 3),
  exchange: EXCHANGES.DOMAIN_EVENTS,
  deadLetterExchange: EXCHANGES.DEAD_LETTER,
  queues: [QUEUES.SCANNING_JOBS, QUEUES.SCORING_JOBS],
  infra: loadInfraConfig('EVALUATION_DATABASE_URL'),
} as const;

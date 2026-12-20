import 'dotenv/config';
import { EXCHANGES, QUEUES, getEnv, getPort, loadInfraConfig } from '@parikshahub/shared';

export const workerConfig = {
  workerName: 'allocation-worker',
  version: '0.3.0',
  nodeEnv: getEnv('NODE_ENV', 'development')!,
  prefetch: getPort('WORKER_PREFETCH', 5),
  batchSize: getPort('ALLOCATION_BATCH_SIZE', 100),
  maxRetries: getPort('WORKER_MAX_RETRIES', 3),
  baseBackoffMs: getPort('WORKER_BACKOFF_MS', 500),
  exchange: EXCHANGES.DOMAIN_EVENTS,
  deadLetterExchange: EXCHANGES.DEAD_LETTER,
  queues: [
    QUEUES.ADMIT_CARD_REISSUE_HIGH_PRIORITY,
    QUEUES.ALLOCATION_JOBS,
    QUEUES.ADMIT_CARD_JOBS,
  ],
  infra: loadInfraConfig('EXAM_OPS_DATABASE_URL'),
} as const;

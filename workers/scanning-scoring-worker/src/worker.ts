import {
  QUEUES,
  ROUTING_KEYS,
  RabbitMqBus,
  createLogger,
} from '@parikshahub/shared';
import { workerConfig } from './config';

const logger = createLogger({ service: workerConfig.workerName });

async function bootstrap(): Promise<void> {
  logger.info('Scanning & Scoring worker initialized (Phase 4)', {
    version: workerConfig.version,
    exchange: workerConfig.exchange,
    deadLetterExchange: workerConfig.deadLetterExchange,
    queues: workerConfig.queues,
    prefetch: workerConfig.prefetch,
    rabbitmqConfigured: workerConfig.infra.rabbitmq.configured,
    minioConfigured:
      workerConfig.infra.minio.accessKeyConfigured &&
      Boolean(workerConfig.infra.minio.endPoint),
  });

  if (!workerConfig.infra.rabbitmq.configured) {
    logger.warn(
      'RABBITMQ_URL is not configured. Running in Phase 4 standby mode. Set RABBITMQ_URL in .env to consume live queues.'
    );
    return;
  }

  const bus = new RabbitMqBus({
    url: workerConfig.infra.rabbitmq.url,
    logger,
  });

  const processed = new Set<string>();
  const inbox = {
    hasProcessed: async (eventId: string, consumer: string) =>
      processed.has(`${consumer}:${eventId}`),
    markProcessed: async (eventId: string, _type: string, consumer: string) => {
      processed.add(`${consumer}:${eventId}`);
    },
  };

  await bus.consume({
    queue: QUEUES.SCANNING_JOBS,
    consumerName: `${workerConfig.workerName}:scanning`,
    routingKeys: [
      ROUTING_KEYS.ANSWER_SHEET_UPLOADED,
      ROUTING_KEYS.ANSWER_SHEET_PROCESSING_REQUESTED,
    ],
    prefetch: workerConfig.prefetch,
    maxRetries: 3,
    baseRetryDelayMs: 500,
    inbox,
    handler: async (event) => {
      logger.info('Processing scanning event', {
        eventId: event.eventId,
        eventType: event.eventType,
        aggregateId: event.aggregateId,
      });
    },
  });

  await bus.consume({
    queue: QUEUES.SCORING_JOBS,
    consumerName: `${workerConfig.workerName}:scoring`,
    routingKeys: [
      ROUTING_KEYS.SCORING_REQUESTED,
      ROUTING_KEYS.ANSWER_KEY_REVISED,
      ROUTING_KEYS.RESULT_RECALCULATION_REQUESTED,
    ],
    prefetch: workerConfig.prefetch,
    maxRetries: 3,
    baseRetryDelayMs: 500,
    inbox,
    handler: async (event) => {
      logger.info('Processing scoring/recalculation event', {
        eventId: event.eventId,
        eventType: event.eventType,
        aggregateId: event.aggregateId,
      });
    },
  });

  const shutdown = (signal: string) => {
    logger.info('Worker shutting down gracefully', { signal });
    void bus.close().finally(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void bootstrap().catch((err) => {
  logger.error('Worker bootstrap failed', err);
  process.exit(1);
});

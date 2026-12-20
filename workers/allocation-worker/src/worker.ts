import {
  QUEUES,
  ROUTING_KEYS,
  RabbitMqBus,
  createLogger,
} from '@parikshahub/shared';
import { workerConfig } from './config';

const logger = createLogger({ service: workerConfig.workerName });

async function bootstrap(): Promise<void> {
  logger.info('Allocation & Admit Card worker initialized (Phase 3)', {
    version: workerConfig.version,
    exchange: workerConfig.exchange,
    deadLetterExchange: workerConfig.deadLetterExchange,
    queues: workerConfig.queues,
    prefetch: workerConfig.prefetch,
    batchSize: workerConfig.batchSize,
    rabbitmqConfigured: workerConfig.infra.rabbitmq.configured,
    minioConfigured:
      workerConfig.infra.minio.accessKeyConfigured &&
      Boolean(workerConfig.infra.minio.endPoint),
  });

  if (!workerConfig.infra.rabbitmq.configured) {
    logger.warn(
      'RABBITMQ_URL is not configured. Running in Phase 3 standby mode. Set RABBITMQ_URL in .env to consume live queues.'
    );
    return;
  }

  const bus = new RabbitMqBus({
    url: workerConfig.infra.rabbitmq.url,
    logger,
  });

  const processedIds = new Set<string>();
  const inbox = {
    hasProcessed: async (eventId: string, consumerName: string) =>
      processedIds.has(`${consumerName}:${eventId}`),
    markProcessed: async (eventId: string, _type: string, consumerName: string) => {
      processedIds.add(`${consumerName}:${eventId}`);
    },
  };

  // High-priority individual reissue consumer runs ahead of bulk generation
  await bus.consume({
    queue: QUEUES.ADMIT_CARD_REISSUE_HIGH_PRIORITY,
    consumerName: `${workerConfig.workerName}:reissue`,
    routingKeys: [ROUTING_KEYS.ADMIT_CARD_REISSUED],
    prefetch: 2,
    maxRetries: workerConfig.maxRetries,
    baseRetryDelayMs: workerConfig.baseBackoffMs,
    inbox,
    handler: async (event) => {
      logger.info('Processing high-priority admit card reissue event', {
        eventId: event.eventId,
        aggregateId: event.aggregateId,
      });
    },
  });

  await bus.consume({
    queue: QUEUES.ALLOCATION_JOBS,
    consumerName: `${workerConfig.workerName}:allocation`,
    routingKeys: [ROUTING_KEYS.ALLOCATION_REQUESTED, ROUTING_KEYS.APPLICATION_APPROVED],
    prefetch: workerConfig.prefetch,
    maxRetries: workerConfig.maxRetries,
    baseRetryDelayMs: workerConfig.baseBackoffMs,
    inbox,
    handler: async (event) => {
      logger.info('Processing allocation event', {
        eventId: event.eventId,
        eventType: event.eventType,
        aggregateId: event.aggregateId,
      });
    },
  });

  await bus.consume({
    queue: QUEUES.ADMIT_CARD_JOBS,
    consumerName: `${workerConfig.workerName}:admit-card-bulk`,
    routingKeys: [ROUTING_KEYS.ADMIT_CARD_GENERATION_REQUESTED],
    prefetch: workerConfig.prefetch,
    maxRetries: workerConfig.maxRetries,
    baseRetryDelayMs: workerConfig.baseBackoffMs,
    inbox,
    handler: async (event) => {
      logger.info('Processing bulk admit card generation event', {
        eventId: event.eventId,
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

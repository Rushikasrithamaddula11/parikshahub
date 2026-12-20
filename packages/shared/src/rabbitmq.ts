import amqplib, { type Channel, type ChannelModel, type ConsumeMessage } from 'amqplib';
import {
  EVENT_TYPE_TO_ROUTING_KEY,
  EXCHANGES,
  QUEUES,
  validateDomainEvent,
  type DomainEvent,
} from './events';
import type { Logger } from './logger';

export interface InboxStore {
  hasProcessed(eventId: string, consumerName: string): Promise<boolean>;
  markProcessed(eventId: string, eventType: string, consumerName: string): Promise<void>;
}

export interface ConsumeOptions {
  queue: string;
  consumerName: string;
  routingKeys: string[];
  prefetch?: number;
  maxRetries?: number;
  baseRetryDelayMs?: number;
  inbox: InboxStore;
  handler: (event: DomainEvent) => Promise<void>;
}

/**
 * Reusable RabbitMQ event bus with:
 * - Durable topic exchange, retry exchange, and dead-letter exchange/queue
 * - Persistent message delivery + JSON event validation
 * - Exponential backoff retries via header counter + DLQ routing
 * - Consumer inbox deduplication (idempotent processing)
 */
export class RabbitMqBus {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private readonly url?: string;
  private readonly logger: Logger;

  constructor(params: { url?: string; logger: Logger }) {
    this.url = params.url;
    this.logger = params.logger;
  }

  isConfigured(): boolean {
    return Boolean(this.url);
  }

  async connect(): Promise<Channel> {
    if (!this.url) {
      throw new Error('RABBITMQ_URL is not configured');
    }
    if (this.channel) return this.channel;

    const conn = await amqplib.connect(this.url);
    const ch = await conn.createChannel();

    conn.on('error', (err) => {
      this.logger.error('RabbitMQ connection error', err);
    });
    conn.on('close', () => {
      this.connection = null;
      this.channel = null;
    });

    await this.assertCoreTopology(ch);

    this.connection = conn;
    this.channel = ch;
    return ch;
  }

  async assertCoreTopology(channel: Channel): Promise<void> {
    await channel.assertExchange(EXCHANGES.DOMAIN_EVENTS, 'topic', { durable: true });
    await channel.assertExchange(EXCHANGES.DEAD_LETTER, 'direct', { durable: true });

    await channel.assertQueue(QUEUES.DEAD_LETTER, { durable: true });
    await channel.bindQueue(QUEUES.DEAD_LETTER, EXCHANGES.DEAD_LETTER, 'dead-letter');
  }

  async publish(event: DomainEvent): Promise<void> {
    const validated = validateDomainEvent(event);
    const channel = await this.connect();
    const routingKey = EVENT_TYPE_TO_ROUTING_KEY[validated.eventType];

    channel.publish(
      EXCHANGES.DOMAIN_EVENTS,
      routingKey,
      Buffer.from(JSON.stringify(validated), 'utf8'),
      {
        persistent: true,
        contentType: 'application/json',
        messageId: validated.eventId,
        correlationId: validated.correlationId,
        type: validated.eventType,
        timestamp: Date.now(),
        headers: {
          'x-event-version': validated.eventVersion,
          'x-aggregate-id': validated.aggregateId,
          'x-retry-count': 0,
        },
      }
    );
  }

  async consume(options: ConsumeOptions): Promise<void> {
    const channel = await this.connect();
    const prefetch = options.prefetch ?? 5;
    const maxRetries = options.maxRetries ?? 3;
    const baseRetryDelayMs = options.baseRetryDelayMs ?? 1000;

    await channel.assertQueue(options.queue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': EXCHANGES.DEAD_LETTER,
        'x-dead-letter-routing-key': 'dead-letter',
      },
    });

    for (const routingKey of options.routingKeys) {
      await channel.bindQueue(options.queue, EXCHANGES.DOMAIN_EVENTS, routingKey);
    }

    await channel.prefetch(prefetch);

    await channel.consume(options.queue, (msg) => {
      if (!msg) return;
      void this.handleMessage(channel, msg, options, maxRetries, baseRetryDelayMs);
    });

    this.logger.info('RabbitMQ consumer started', {
      queue: options.queue,
      consumerName: options.consumerName,
      routingKeys: options.routingKeys,
      prefetch,
    });
  }

  private async handleMessage(
    channel: Channel,
    msg: ConsumeMessage,
    options: ConsumeOptions,
    maxRetries: number,
    baseRetryDelayMs: number
  ): Promise<void> {
    let event: DomainEvent;
    try {
      const parsed = JSON.parse(msg.content.toString('utf8')) as unknown;
      event = validateDomainEvent(parsed);
    } catch (err) {
      this.logger.error('Invalid event payload — routing directly to dead-letter queue', err, {
        queue: options.queue,
      });
      channel.nack(msg, false, false);
      return;
    }

    try {
      const alreadyProcessed = await options.inbox.hasProcessed(event.eventId, options.consumerName);
      if (alreadyProcessed) {
        this.logger.info('Duplicate event skipped by consumer inbox', {
          eventId: event.eventId,
          eventType: event.eventType,
          consumerName: options.consumerName,
        });
        channel.ack(msg);
        return;
      }

      await options.handler(event);
      await options.inbox.markProcessed(event.eventId, event.eventType, options.consumerName);
      channel.ack(msg);
    } catch (err) {
      const currentRetries = Number(msg.properties.headers?.['x-retry-count'] ?? 0);
      if (currentRetries >= maxRetries) {
        this.logger.error('Event exhausted retries — routing to DLQ', err, {
          eventId: event.eventId,
          eventType: event.eventType,
          queue: options.queue,
          retries: currentRetries,
        });
        channel.nack(msg, false, false);
        return;
      }

      const nextRetry = currentRetries + 1;
      const delayMs = baseRetryDelayMs * 2 ** currentRetries;
      this.logger.warn('Scheduling event retry with backoff', {
        eventId: event.eventId,
        eventType: event.eventType,
        retry: nextRetry,
        delayMs,
      });

      setTimeout(() => {
        channel.sendToQueue(options.queue, msg.content, {
          ...msg.properties,
          persistent: true,
          headers: {
            ...(msg.properties.headers ?? {}),
            'x-retry-count': nextRetry,
          },
        });
        channel.ack(msg);
      }, delayMs);
    }
  }

  async ping(): Promise<{ ok: boolean; latencyMs?: number; message?: string }> {
    if (!this.url) return { ok: false, message: 'RABBITMQ_URL is not configured' };
    const start = Date.now();
    try {
      await this.connect();
      return { ok: true, latencyMs: Date.now() - start };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async close(): Promise<void> {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
    this.channel = null;
    this.connection = null;
  }
}

/**
 * Pure helper for unit testing idempotent consumer deduplication without a live broker.
 */
export async function processEventIdempotently(params: {
  event: DomainEvent;
  consumerName: string;
  inbox: InboxStore;
  handler: (event: DomainEvent) => Promise<void>;
}): Promise<'processed' | 'duplicate'> {
  const validated = validateDomainEvent(params.event);
  if (await params.inbox.hasProcessed(validated.eventId, params.consumerName)) {
    return 'duplicate';
  }
  await params.handler(validated);
  await params.inbox.markProcessed(validated.eventId, validated.eventType, params.consumerName);
  return 'processed';
}

import Redis from 'ioredis';
import type { Logger } from './logger';

export interface RedisManagerOptions {
  url?: string;
  keyPrefix?: string;
  logger: Logger;
  defaultTtlSeconds?: number;
}

/**
 * Redis integration helper for short-lived caching, temporary request coordination,
 * and idempotency locks. NEVER used as the permanent source of truth for payments,
 * seat allocations, or examination results.
 */
export class RedisManager {
  private client: Redis | null = null;
  private readonly keyPrefix: string;
  private readonly defaultTtlSeconds: number;
  private readonly logger: Logger;
  private readonly url?: string;

  constructor(options: RedisManagerOptions) {
    this.url = options.url;
    this.keyPrefix = options.keyPrefix ?? 'parikshahub:';
    this.defaultTtlSeconds = options.defaultTtlSeconds ?? 300;
    this.logger = options.logger;
  }

  isConfigured(): boolean {
    return Boolean(this.url);
  }

  getClient(): Redis | null {
    if (!this.url) return null;
    if (this.client) return this.client;

    this.client = new Redis(this.url, {
      lazyConnect: true,
      maxRetriesPerRequest: 2,
      enableOfflineQueue: false,
      keyPrefix: this.keyPrefix,
      retryStrategy: (times) => Math.min(times * 250, 3000),
    });

    this.client.on('error', (err) => {
      this.logger.warn('Redis connection error (degraded mode)', { error: err.message });
    });

    return this.client;
  }

  async ping(): Promise<{ ok: boolean; latencyMs?: number; message?: string }> {
    const client = this.getClient();
    if (!client) {
      return { ok: false, message: 'REDIS_URL is not configured' };
    }
    const start = Date.now();
    try {
      if (client.status === 'wait') {
        await client.connect();
      }
      const reply = await client.ping();
      return { ok: reply === 'PONG', latencyMs: Date.now() - start };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async getJson<T>(key: string): Promise<T | null> {
    const client = this.getClient();
    if (!client) return null;
    try {
      const raw = await client.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch (err) {
      this.logger.warn('Redis getJson failed; falling back to source of truth', {
        key,
        error: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }

  async setJson(key: string, value: unknown, ttlSeconds = this.defaultTtlSeconds): Promise<boolean> {
    const client = this.getClient();
    if (!client) return false;
    try {
      const result = await client.set(key, JSON.stringify(value), 'EX', Math.max(1, ttlSeconds));
      return result === 'OK';
    } catch (err) {
      this.logger.warn('Redis setJson failed', {
        key,
        error: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  }

  /** Acquires a short-lived lock (SET NX PX) for temporary request coordination. */
  async acquireLock(key: string, token: string, ttlMs = 10_000): Promise<boolean> {
    const client = this.getClient();
    if (!client) return false;
    try {
      const result = await client.set(`lock:${key}`, token, 'PX', ttlMs, 'NX');
      return result === 'OK';
    } catch (err) {
      this.logger.warn('Redis acquireLock failed', {
        key,
        error: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  }

  async releaseLock(key: string, token: string): Promise<boolean> {
    const client = this.getClient();
    if (!client) return false;
    const lua = `
      if redis.call("GET", KEYS[1]) == ARGV[1] then
        return redis.call("DEL", KEYS[1])
      end
      return 0
    `;
    try {
      const result = await client.eval(lua, 1, `lock:${key}`, token);
      return result === 1;
    } catch {
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (!this.client) return;
    await this.client.quit().catch(() => {
      this.client?.disconnect();
    });
    this.client = null;
  }
}

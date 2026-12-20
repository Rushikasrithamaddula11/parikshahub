import { createHash, createHmac, sign, verify } from 'node:crypto';

export type DeliveryState = 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED' | 'UNKNOWN' | 'EXHAUSTED';
const rank: Record<DeliveryState, number> = { QUEUED: 0, SENT: 1, UNKNOWN: 2, FAILED: 3, DELIVERED: 4, EXHAUSTED: 5 };
export function applyProviderStatus(current: DeliveryState, incoming: DeliveryState): DeliveryState {
  if (current === 'DELIVERED') return current;
  if (incoming === 'DELIVERED') return incoming;
  if (current === 'FAILED' && incoming === 'SENT') return current;
  return rank[incoming] >= rank[current] ? incoming : current;
}
export function retryDelayMs(attempt: number, baseMs = 1_000, capMs = 3_600_000, random = Math.random): number {
  const ceiling = Math.min(capMs, baseMs * 2 ** Math.max(0, attempt - 1));
  return Math.floor(ceiling * (0.5 + random() * 0.5));
}
export interface ProviderMessage { id: string; accepted: boolean; simulator: boolean; response: Record<string, unknown> }
export interface ChannelProvider { send(recipient: string, content: string, idempotencyKey: string): Promise<ProviderMessage> }
export class DevelopmentProvider implements ChannelProvider {
  constructor(private readonly channel: string) {}
  async send(recipient: string, content: string, idempotencyKey: string): Promise<ProviderMessage> {
    return { id: `${this.channel.toLowerCase()}-${createHash('sha256').update(idempotencyKey).digest('hex').slice(0, 20)}`, accepted: true, simulator: true, response: { mode: 'SIMULATOR', channel: this.channel, recipientHint: `***${recipient.slice(-4)}`, contentBytes: Buffer.byteLength(content) } };
  }
}
export function verifyHmacCallback(rawBody: string, signature: string | undefined, secret: string | undefined): boolean {
  if (!signature || !secret) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const { timingSafeEqual } = require('node:crypto') as typeof import('node:crypto');
  const a = Buffer.from(expected); const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function signSelection(payload: string, privateKey: string): { signature: string; checksum: string } {
  return { signature: sign(null, Buffer.from(payload), privateKey).toString('base64'), checksum: createHash('sha256').update(payload).digest('hex') };
}
export function verifySelection(payload: string, signature: string, publicKey: string): boolean {
  return verify(null, Buffer.from(payload), publicKey, Buffer.from(signature, 'base64'));
}

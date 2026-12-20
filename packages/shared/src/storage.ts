import crypto from 'node:crypto';
import * as Minio from 'minio';
import { BadRequestError, ServiceUnavailableError } from './errors';

export const STORAGE_BUCKETS = {
  CANDIDATE_PHOTOS: 'candidate-photos',
  CANDIDATE_DOCUMENTS: 'candidate-documents',
  ADMIT_CARDS: 'admit-cards',
  ANSWER_SHEETS: 'answer-sheets',
  RESULT_PDFS: 'result-pdfs',
} as const;

export type StorageBucketKey = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export interface BucketPolicyRule {
  allowedMimeTypes: string[];
  maxSizeBytes: number;
  extensionByMime: Record<string, string>;
}

const MB = 1024 * 1024;

export const BUCKET_RULES: Record<StorageBucketKey, BucketPolicyRule> = {
  [STORAGE_BUCKETS.CANDIDATE_PHOTOS]: {
    allowedMimeTypes: ['image/jpeg', 'image/png'],
    maxSizeBytes: 2 * MB,
    extensionByMime: { 'image/jpeg': 'jpg', 'image/png': 'png' },
  },
  [STORAGE_BUCKETS.CANDIDATE_DOCUMENTS]: {
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeBytes: 5 * MB,
    extensionByMime: {
      'application/pdf': 'pdf',
      'image/jpeg': 'jpg',
      'image/png': 'png',
    },
  },
  [STORAGE_BUCKETS.ADMIT_CARDS]: {
    allowedMimeTypes: ['application/pdf'],
    maxSizeBytes: 5 * MB,
    extensionByMime: { 'application/pdf': 'pdf' },
  },
  [STORAGE_BUCKETS.ANSWER_SHEETS]: {
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/tiff', 'application/pdf'],
    maxSizeBytes: 25 * MB,
    extensionByMime: {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/tiff': 'tiff',
      'application/pdf': 'pdf',
    },
  },
  [STORAGE_BUCKETS.RESULT_PDFS]: {
    allowedMimeTypes: ['application/pdf'],
    maxSizeBytes: 50 * MB,
    extensionByMime: { 'application/pdf': 'pdf' },
  },
};

export interface MinioStorageOptions {
  endPoint?: string;
  port?: number;
  useSSL?: boolean;
  accessKey?: string;
  secretKey?: string;
}

export function validateUploadMetadata(params: {
  bucket: StorageBucketKey;
  mimeType: string;
  sizeBytes: number;
}): { extension: string } {
  const rule = BUCKET_RULES[params.bucket];
  const normalizedMime = params.mimeType.trim().toLowerCase();

  if (!rule.allowedMimeTypes.includes(normalizedMime)) {
    throw new BadRequestError(
      `File type "${normalizedMime}" is not allowed in bucket "${params.bucket}"`,
      { allowedMimeTypes: rule.allowedMimeTypes }
    );
  }

  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0) {
    throw new BadRequestError('File size must be greater than zero bytes');
  }

  if (params.sizeBytes > rule.maxSizeBytes) {
    throw new BadRequestError(
      `File exceeds maximum allowed size of ${Math.round(rule.maxSizeBytes / MB)} MB`,
      { maxSizeBytes: rule.maxSizeBytes }
    );
  }

  return { extension: rule.extensionByMime[normalizedMime] ?? 'bin' };
}

export function generateUniqueObjectKey(params: {
  ownerId: string;
  category: string;
  extension: string;
}): string {
  const safeOwner = params.ownerId.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeCategory = params.category.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
  const safeExt = params.extension.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  const datePrefix = new Date().toISOString().slice(0, 10);
  return `${safeCategory}/${datePrefix}/${safeOwner}/${crypto.randomUUID()}.${safeExt}`;
}

/**
 * Reusable MinIO (S3-compatible) private storage adapter.
 * Buckets are private by default; clients receive short-lived presigned URLs only.
 */
export class ObjectStorageService {
  private client: Minio.Client | null = null;

  constructor(private readonly options: MinioStorageOptions) {}

  isConfigured(): boolean {
    return Boolean(this.options.endPoint && this.options.accessKey && this.options.secretKey);
  }

  private requireClient(): Minio.Client {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableError('MinIO object storage is not configured');
    }
    if (!this.client) {
      this.client = new Minio.Client({
        endPoint: this.options.endPoint!,
        port: this.options.port ?? 9000,
        useSSL: this.options.useSSL ?? false,
        accessKey: this.options.accessKey!,
        secretKey: this.options.secretKey!,
      });
    }
    return this.client;
  }

  async ensurePrivateBucket(bucket: StorageBucketKey): Promise<void> {
    const client = this.requireClient();
    const exists = await client.bucketExists(bucket);
    if (!exists) {
      await client.makeBucket(bucket);
    }
    // Explicitly enforce private-only policy (no public/anonymous access)
    const denyPublic = JSON.stringify({ Version: '2012-10-17', Statement: [] });
    await client.setBucketPolicy(bucket, denyPublic);
  }

  async createPresignedUploadUrl(params: {
    bucket: StorageBucketKey;
    ownerId: string;
    category: string;
    mimeType: string;
    sizeBytes: number;
    expiresInSeconds?: number;
  }): Promise<{ bucket: StorageBucketKey; objectKey: string; uploadUrl: string; expiresInSeconds: number }> {
    const { extension } = validateUploadMetadata(params);
    const objectKey = generateUniqueObjectKey({
      ownerId: params.ownerId,
      category: params.category,
      extension,
    });
    const expiresInSeconds = Math.min(Math.max(params.expiresInSeconds ?? 300, 60), 900);
    const client = this.requireClient();
    await this.ensurePrivateBucket(params.bucket);
    const uploadUrl = await client.presignedPutObject(params.bucket, objectKey, expiresInSeconds);

    return {
      bucket: params.bucket,
      objectKey,
      uploadUrl,
      expiresInSeconds,
    };
  }

  async createPresignedDownloadUrl(params: {
    bucket: StorageBucketKey;
    objectKey: string;
    expiresInSeconds?: number;
  }): Promise<{ downloadUrl: string; expiresInSeconds: number }> {
    const expiresInSeconds = Math.min(Math.max(params.expiresInSeconds ?? 300, 60), 900);
    const client = this.requireClient();
    const downloadUrl = await client.presignedGetObject(params.bucket, params.objectKey, expiresInSeconds);
    return { downloadUrl, expiresInSeconds };
  }

  async putBuffer(params: {
    bucket: StorageBucketKey;
    objectKey: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<void> {
    const client = this.requireClient();
    await this.ensurePrivateBucket(params.bucket);
    await client.putObject(params.bucket, params.objectKey, params.buffer, params.buffer.length, {
      'Content-Type': params.contentType,
    });
  }

  async ping(): Promise<{ ok: boolean; latencyMs?: number; message?: string }> {
    if (!this.isConfigured()) {
      return { ok: false, message: 'MinIO endpoint or credentials are not configured' };
    }
    const start = Date.now();
    try {
      const client = this.requireClient();
      await client.listBuckets();
      return { ok: true, latencyMs: Date.now() - start };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }
}

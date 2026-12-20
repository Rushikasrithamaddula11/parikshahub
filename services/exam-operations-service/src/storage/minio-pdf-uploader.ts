import {
  ObjectStorageService,
  getBooleanEnv,
  getEnv,
  getPort,
  type StorageBucketKey,
} from '@parikshahub/shared';
import type { PdfObjectUploader } from '../services/allocation-admit-card.service';

export class MinioPdfUploader implements PdfObjectUploader {
  private readonly storage: ObjectStorageService;

  constructor() {
    this.storage = new ObjectStorageService({
      endPoint: getEnv('MINIO_ENDPOINT'),
      port: getPort('MINIO_PORT', 9000),
      useSSL: getBooleanEnv('MINIO_USE_SSL', false),
      accessKey: getEnv('MINIO_ROOT_USER'),
      secretKey: getEnv('MINIO_ROOT_PASSWORD'),
    });
  }

  async putPdf(params: {
    bucket: string;
    objectKey: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<void> {
    await this.storage.putBuffer({
      bucket: params.bucket as StorageBucketKey,
      objectKey: params.objectKey,
      buffer: params.buffer,
      contentType: params.contentType,
    });
  }

  async getPresignedDownloadUrl(params: {
    bucket: string;
    objectKey: string;
    expiresInSeconds: number;
  }): Promise<string> {
    const { downloadUrl } = await this.storage.createPresignedDownloadUrl({
      bucket: params.bucket as StorageBucketKey,
      objectKey: params.objectKey,
      expiresInSeconds: params.expiresInSeconds,
    });
    return downloadUrl;
  }
}

import {
  buildHealthResponse,
  checkConfiguredUrl,
  type HealthResponse,
} from '@parikshahub/shared';
import { serviceConfig } from '../config';

export class HealthService {
  getReadiness(): HealthResponse {
    return buildHealthResponse({
      service: serviceConfig.serviceName,
      version: serviceConfig.version,
      checks: {
        database: checkConfiguredUrl('DATABASE_URL'),
        redis: checkConfiguredUrl('REDIS_URL'),
        rabbitmq: checkConfiguredUrl('RABBITMQ_URL'),
        minio: checkConfiguredUrl('MINIO_ENDPOINT'),
      },
    });
  }

  getLiveness(): { status: 'ok'; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: serviceConfig.serviceName,
      timestamp: new Date().toISOString(),
    };
  }
}

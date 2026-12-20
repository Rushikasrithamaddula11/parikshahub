import { getBooleanEnv, getEnv, getPort } from '../env';

export interface PostgresConfig {
  url: string | undefined;
  configured: boolean;
}

export interface RedisConfig {
  url: string | undefined;
  configured: boolean;
}

export interface RabbitMqConfig {
  url: string | undefined;
  configured: boolean;
}

export interface MinioConfig {
  endPoint: string | undefined;
  port: number;
  useSSL: boolean;
  accessKeyConfigured: boolean;
  secretKeyConfigured: boolean;
  buckets: {
    admitCards: string;
    answerSheets: string;
    results: string;
  };
}

export function loadInfraConfig(databaseUrlEnvKey = 'DATABASE_URL'): {
  postgres: PostgresConfig;
  redis: RedisConfig;
  rabbitmq: RabbitMqConfig;
  minio: MinioConfig;
} {
  const pgUrl = getEnv(databaseUrlEnvKey);
  const redisUrl = getEnv('REDIS_URL');
  const rmqUrl = getEnv('RABBITMQ_URL');
  const minioEndPoint = getEnv('MINIO_ENDPOINT');
  const accessKey = getEnv('MINIO_ROOT_USER');
  const secretKey = getEnv('MINIO_ROOT_PASSWORD');

  return {
    postgres: {
      url: pgUrl,
      configured: Boolean(pgUrl),
    },
    redis: {
      url: redisUrl,
      configured: Boolean(redisUrl),
    },
    rabbitmq: {
      url: rmqUrl,
      configured: Boolean(rmqUrl),
    },
    minio: {
      endPoint: minioEndPoint,
      port: getPort('MINIO_PORT', 9000),
      useSSL: getBooleanEnv('MINIO_USE_SSL', false),
      accessKeyConfigured: Boolean(accessKey),
      secretKeyConfigured: Boolean(secretKey),
      buckets: {
        admitCards: getEnv('MINIO_BUCKET_ADMIT_CARDS', 'admit-cards')!,
        answerSheets: getEnv('MINIO_BUCKET_ANSWER_SHEETS', 'answer-sheets')!,
        results: getEnv('MINIO_BUCKET_RESULTS', 'result-pdfs')!,
      },
    },
  };
}

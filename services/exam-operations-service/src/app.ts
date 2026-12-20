import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import {
  authContextMiddleware,
  createErrorHandler,
  notFoundHandler,
  requestIdMiddleware,
} from '@parikshahub/shared';
import { serviceConfig } from './config';
import { PrismaClient } from './generated/prisma-client';
import { logger } from './logger';
import type { ExamOpsRepository } from './repositories/exam-ops.repository';
import { PrismaExamOpsRepository } from './repositories/prisma-exam-ops.repository';
import { examOpsContractRouter } from './routes/contracts.routes';
import { healthRouter } from './routes/health.routes';
import { createPhase3Router } from './routes/phase3.routes';
import {
  AllocationAdmitCardService,
  type PdfObjectUploader,
} from './services/allocation-admit-card.service';
import { MinioPdfUploader } from './storage/minio-pdf-uploader';

export interface CreateAppOptions {
  repository?: ExamOpsRepository;
  uploader?: PdfObjectUploader;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  const prisma =
    !options.repository && process.env.DATABASE_URL ? new PrismaClient() : null;
  const repository = options.repository ?? new PrismaExamOpsRepository(prisma);
  const uploader = options.uploader ?? new MinioPdfUploader();
  const phase3Service = new AllocationAdmitCardService(repository, uploader);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: serviceConfig.corsOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestIdMiddleware());
  app.use(authContextMiddleware());

  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      logger.info('HTTP request completed', {
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Date.now() - start,
      });
    });
    next();
  });

  app.use(healthRouter);
  app.use('/api', createPhase3Router(phase3Service));
  app.use('/api', examOpsContractRouter);

  app.use(notFoundHandler());
  app.use(createErrorHandler(logger));

  return app;
}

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
import type { ApplicationRepository } from './repositories/application.repository';
import { PrismaApplicationRepository } from './repositories/prisma-application.repository';
import { createApplicationRouter } from './routes/application.routes';
import { healthRouter } from './routes/health.routes';
import { ApplicationDomainService } from './services/application-domain.service';

export interface CreateAppOptions {
  repository?: ApplicationRepository;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  const prisma =
    !options.repository && process.env.DATABASE_URL ? new PrismaClient() : null;
  const repository = options.repository ?? new PrismaApplicationRepository(prisma);
  const domainService = new ApplicationDomainService(repository);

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
  app.use('/api', createApplicationRouter(domainService));

  app.use(notFoundHandler());
  app.use(createErrorHandler(logger));

  return app;
}

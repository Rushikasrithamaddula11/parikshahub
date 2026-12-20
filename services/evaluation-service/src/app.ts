import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import {
  ServiceUnavailableError,
  authContextMiddleware,
  createErrorHandler,
  notFoundHandler,
  requestIdMiddleware,
} from '@parikshahub/shared';
import { serviceConfig } from './config';
import { logger } from './logger';
import type { EvaluationPhase4Repository } from './repositories/evaluation.repository';
import { evaluationContractRouter } from './routes/contracts.routes';
import { healthRouter } from './routes/health.routes';
import { createPhase4Router } from './routes/phase4.routes';
import { EvaluationPhase4Service } from './services/evaluation-phase4.service';

export interface CreateAppOptions {
  phase4Repository?: EvaluationPhase4Repository;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: serviceConfig.corsOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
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

  if (options.phase4Repository) {
    const phase4Service = new EvaluationPhase4Service(options.phase4Repository);
    app.use('/api', createPhase4Router(phase4Service));
  } else {
    // Honest 503 for live Phase 4 DB endpoints until PostgreSQL repository is wired with DATABASE_URL
    app.use('/api/scanning', (_req, _res, next) =>
      next(new ServiceUnavailableError('PostgreSQL DATABASE_URL is not configured for evaluation-service'))
    );
    app.use('/api/reviews', (_req, _res, next) =>
      next(new ServiceUnavailableError('PostgreSQL DATABASE_URL is not configured for evaluation-service'))
    );
    app.use('/api/evaluation', (_req, _res, next) =>
      next(new ServiceUnavailableError('PostgreSQL DATABASE_URL is not configured for evaluation-service'))
    );
  }

  app.use('/api', evaluationContractRouter);

  app.use(notFoundHandler());
  app.use(createErrorHandler(logger));

  return app;
}

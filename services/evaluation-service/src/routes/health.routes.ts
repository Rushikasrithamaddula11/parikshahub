import { Router } from 'express';
import { getHealth, getLiveness, getMeta } from '../controllers/health.controller';

export const healthRouter = Router();

healthRouter.get('/health', getHealth);
healthRouter.get('/health/live', getLiveness);
healthRouter.get('/health/ready', getHealth);
healthRouter.get('/api/v1/meta', getMeta);

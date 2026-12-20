import type { Request, Response } from 'express';
import { serviceConfig } from '../config';
import { HealthService } from '../services/health.service';

const healthService = new HealthService();

export function getHealth(_req: Request, res: Response): void {
  res.status(200).json(healthService.getReadiness());
}

export function getLiveness(_req: Request, res: Response): void {
  res.status(200).json(healthService.getLiveness());
}

export function getMeta(_req: Request, res: Response): void {
  res.status(200).json({
    service: serviceConfig.serviceName,
    version: serviceConfig.version,
    phase: 'phase-1-foundation',
    capabilities: serviceConfig.domainCapabilities,
    databaseIsolation: 'parikshahub_application',
  });
}

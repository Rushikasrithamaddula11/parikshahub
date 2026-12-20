import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { AppError, validateBody } from '@parikshahub/shared';
import { examOpsOpenApi } from '../docs/openapi';

const createAllocationRunContract = z.object({
  examCycleCode: z.string().trim().min(3).max(40).toUpperCase(),
  deterministicSeed: z.string().trim().min(4).max(128),
});

const createScanBatchContract = z.object({
  examCycleCode: z.string().trim().min(3).max(40).toUpperCase(),
  centreCode: z.string().trim().min(2).max(40).toUpperCase(),
  shiftCode: z.string().trim().min(2).max(40).toUpperCase(),
  batchFingerprint: z.string().trim().min(16).max(128),
  expectedSheets: z.number().int().positive(),
  totalChunks: z.number().int().positive(),
});

function notImplementedYet(res: Response, contract: string, message: string): void {
  res.status(501).json({
    error: {
      code: 'CONTRACT_ONLY_PHASE_2',
      contract,
      message,
    },
  });
}

export const examOpsContractRouter = Router();

examOpsContractRouter.get('/docs/openapi.json', (_req: Request, res: Response) => {
  res.status(200).json(examOpsOpenApi);
});

examOpsContractRouter.get('/districts', (_req, res) => {
  notImplementedYet(res, 'GET /api/districts', 'Schema & migration ready; handler scheduled for Phase 3.');
});

examOpsContractRouter.get('/centres', (_req, res) => {
  notImplementedYet(res, 'GET /api/centres', 'Schema & migration ready; handler scheduled for Phase 3.');
});

examOpsContractRouter.get('/shifts', (_req, res) => {
  notImplementedYet(res, 'GET /api/shifts', 'Schema & migration ready; handler scheduled for Phase 3.');
});

examOpsContractRouter.post(
  '/allocations/runs',
  validateBody(createAllocationRunContract),
  (_req, res) => {
    notImplementedYet(
      res,
      'POST /api/allocations/runs',
      'Payload validated. Full allocation engine & worker execution scheduled for Phase 3.'
    );
  }
);

examOpsContractRouter.get('/admit-cards/:rollNumber', (_req, res) => {
  notImplementedYet(res, 'GET /api/admit-cards/:rollNumber', 'Schema & migration ready; PDF generation scheduled for Phase 3.');
});

examOpsContractRouter.post(
  '/scan-batches',
  validateBody(createScanBatchContract),
  (_req, res, next) => {
    if (!process.env.DATABASE_URL) {
      notImplementedYet(
        res,
        'POST /api/scan-batches',
        'Payload validated. Resumable MinIO upload & DB persistence scheduled for Phase 3.'
      );
      return;
    }
    next(new AppError('Scan batch persistence is scheduled for Phase 3', 501, 'CONTRACT_ONLY_PHASE_2'));
  }
);

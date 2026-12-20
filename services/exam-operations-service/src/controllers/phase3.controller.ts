import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import {
  UnauthorizedError,
  asyncHandler,
  sendPaginated,
  sendSuccess,
  type AuthenticatedRequest,
  type RequestWithContext,
} from '@parikshahub/shared';
import type { AllocationAdmitCardService } from '../services/allocation-admit-card.service';

function getParam(req: Request, name: string): string {
  const raw = req.params[name];
  return Array.isArray(raw) ? raw[0] ?? '' : raw ?? '';
}

function getCorrelationId(req: Request): string {
  return (req as RequestWithContext).requestId ?? crypto.randomUUID();
}

export function createPhase3Controllers(service: AllocationAdmitCardService) {
  return {
    triggerAllocationRun: asyncHandler(async (req: Request, res: Response) => {
      const result = await service.triggerAllocationRun(req.body, getCorrelationId(req));
      sendSuccess(req, res, result, result.idempotentReuse ? 200 : 201);
    }),

    getAllocationRunStatus: asyncHandler(async (req: Request, res: Response) => {
      const run = await service.getAllocationRunStatus(getParam(req, 'runId'));
      sendSuccess(req, res, run, 200);
    }),

    getCandidateAllocation: asyncHandler(async (req: Request, res: Response) => {
      const principal = (req as AuthenticatedRequest).principal;
      const candidateId = getParam(req, 'candidateId');
      if (principal && principal.role === 'CANDIDATE' && principal.userId !== candidateId) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Candidates may only view their own seat allocation',
          },
        });
        return;
      }
      const allocation = await service.getCandidateAllocation(candidateId);
      sendSuccess(req, res, allocation, 200);
    }),

    listCentreCapacities: asyncHandler(async (req: Request, res: Response) => {
      const query = req.query as unknown as {
        examCycleCode?: string;
        districtCode?: string;
        shiftCode?: string;
        page: number;
        pageSize: number;
      };
      const result = await service.listCentreCapacities(query);
      sendPaginated(req, res, {
        items: result.items,
        total: result.total,
        page: query.page,
        pageSize: query.pageSize,
      });
    }),

    getAllocationSummary: asyncHandler(async (req: Request, res: Response) => {
      const cycle =
        typeof req.query.examCycleCode === 'string'
          ? req.query.examCycleCode
          : undefined;
      const summary = await service.getSummary(cycle);
      sendSuccess(req, res, summary, 200);
    }),

    getMyAdmitCard: asyncHandler(async (req: Request, res: Response) => {
      const principal = (req as AuthenticatedRequest).principal;
      if (!principal) {
        throw new UnauthorizedError('Authentication required to view your admit card');
      }
      const status = await service.getCandidateAdmitCardStatus(principal.userId);
      sendSuccess(req, res, status, 200);
    }),

    getAdmitCardStatus: asyncHandler(async (req: Request, res: Response) => {
      const candidateId = getParam(req, 'candidateId');
      const status = await service.getCandidateAdmitCardStatus(candidateId);
      sendSuccess(req, res, status, 200);
    }),

    downloadAdmitCard: asyncHandler(async (req: Request, res: Response) => {
      const principal = (req as AuthenticatedRequest).principal;
      if (!principal) {
        throw new UnauthorizedError('Authentication required to download admit card');
      }
      const result = await service.authorizeAndGetDownloadUrl({
        admitCardId: getParam(req, 'id'),
        principal,
      });
      sendSuccess(req, res, result, 200);
    }),

    reissueAdmitCard: asyncHandler(async (req: Request, res: Response) => {
      const result = await service.reissueAdmitCard(
        {
          candidateId: getParam(req, 'candidateId'),
          reason: req.body.reason,
          newPhotoVersion: req.body.newPhotoVersion,
          newPhotoObjectKey: req.body.newPhotoObjectKey,
        },
        getCorrelationId(req)
      );
      sendSuccess(req, res, result, 201);
    }),

    verifyQrToken: asyncHandler(async (req: Request, res: Response) => {
      const result = await service.verifyQrToken(getParam(req, 'token'));
      sendSuccess(req, res, result, 200);
    }),
  };
}

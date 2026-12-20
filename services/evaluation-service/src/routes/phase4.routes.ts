import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import {
  asyncHandler,
  requireRoles,
  sendCreated,
  sendSuccess,
  validateBody,
  type AuthenticatedRequest,
  type RequestWithContext,
} from '@parikshahub/shared';
import type { EvaluationPhase4Service } from '../services/evaluation-phase4.service';
import {
  createAnswerKeySchema,
  createScanBatchSchema,
  publishAnswerKeySchema,
  reviewCorrectionSchema,
  reviewDecisionSchema,
  reviseAnswerKeySchema,
  triggerScoringJobSchema,
  uploadChunkSchema,
} from '../validation/phase4.schemas';

const param = (req: Request, name: string): string => {
  const raw = req.params[name];
  return Array.isArray(raw) ? raw[0] ?? '' : raw ?? '';
};

const corrId = (req: Request): string =>
  (req as RequestWithContext).requestId ?? crypto.randomUUID();

const actorId = (req: Request): string =>
  (req as AuthenticatedRequest).principal?.userId ?? 'system-reviewer';

export function createPhase4Router(service: EvaluationPhase4Service): Router {
  const router = Router();

  // Summaries
  router.get(
    '/scanning/summary',
    asyncHandler(async (req: Request, res: Response) => {
      sendSuccess(req, res, await service.getScanningSummary());
    })
  );
  router.get(
    '/evaluation/summary',
    asyncHandler(async (req: Request, res: Response) => {
      sendSuccess(req, res, await service.getEvaluationSummary());
    })
  );

  // Scanning Hub Upload APIs
  router.post(
    '/scanning/batches',
    validateBody(createScanBatchSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const result = await service.createScanBatch(req.body);
      sendSuccess(req, res, result, result.duplicate ? 200 : 201);
    })
  );
  router.post(
    '/scanning/batches/:batchId/chunks',
    validateBody(uploadChunkSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const result = await service.uploadScanChunk(
        { batchId: param(req, 'batchId'), ...req.body },
        corrId(req)
      );
      sendSuccess(req, res, result, result.duplicateChunk ? 200 : 201);
    })
  );
  router.get(
    '/scanning/batches/:batchId/status',
    asyncHandler(async (req: Request, res: Response) => {
      sendSuccess(req, res, await service.getBatchStatus(param(req, 'batchId')));
    })
  );
  router.post(
    '/scanning/batches/:batchId/resume',
    asyncHandler(async (req: Request, res: Response) => {
      sendSuccess(req, res, await service.resumeBatch(param(req, 'batchId')));
    })
  );
  router.post(
    '/scanning/batches/:batchId/complete',
    asyncHandler(async (req: Request, res: Response) => {
      sendSuccess(req, res, await service.completeScanBatch(param(req, 'batchId'), corrId(req)));
    })
  );

  // Manual Review APIs (authorized review staff only)
  router.get(
    '/reviews/pending',
    requireRoles('EVALUATION_OFFICER', 'EXAM_ADMIN', 'SYSTEM'),
    asyncHandler(async (req: Request, res: Response) => {
      sendSuccess(req, res, await service.listPendingReviews());
    })
  );
  router.get(
    '/reviews/:id',
    requireRoles('EVALUATION_OFFICER', 'EXAM_ADMIN', 'SYSTEM'),
    asyncHandler(async (req: Request, res: Response) => {
      sendSuccess(req, res, await service.getReviewCase(param(req, 'id')));
    })
  );
  router.post(
    '/reviews/:id/approve',
    requireRoles('EVALUATION_OFFICER', 'EXAM_ADMIN', 'SYSTEM'),
    validateBody(reviewDecisionSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const result = await service.decideReviewCase({
        reviewCaseId: param(req, 'id'),
        reviewerId: actorId(req),
        action: 'APPROVE',
        reason: req.body.reason,
      });
      sendSuccess(req, res, result);
    })
  );
  router.post(
    '/reviews/:id/reject',
    requireRoles('EVALUATION_OFFICER', 'EXAM_ADMIN', 'SYSTEM'),
    validateBody(reviewDecisionSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const result = await service.decideReviewCase({
        reviewCaseId: param(req, 'id'),
        reviewerId: actorId(req),
        action: 'REJECT',
        reason: req.body.reason,
      });
      sendSuccess(req, res, result);
    })
  );
  router.post(
    '/reviews/:id/correct',
    requireRoles('EVALUATION_OFFICER', 'EXAM_ADMIN', 'SYSTEM'),
    validateBody(reviewCorrectionSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const result = await service.correctReviewCase(
        {
          reviewCaseId: param(req, 'id'),
          reviewerId: actorId(req),
          reason: req.body.reason,
          correctedResponses: req.body.correctedResponses,
        },
        corrId(req)
      );
      sendSuccess(req, res, result);
    })
  );

  // Answer Key Versioning APIs
  router.get(
    '/answer-keys',
    asyncHandler(async (req: Request, res: Response) => {
      sendSuccess(req, res, await service.listAnswerKeys());
    })
  );
  router.post(
    '/answer-keys',
    requireRoles('EXAM_ADMIN', 'EVALUATION_OFFICER', 'SYSTEM'),
    validateBody(createAnswerKeySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const key = await service.createAnswerKey({
        ...req.body,
        createdBy: actorId(req),
      });
      sendCreated(req, res, key);
    })
  );
  router.post(
    '/answer-keys/:id/publish',
    requireRoles('EXAM_ADMIN', 'SYSTEM'),
    validateBody(publishAnswerKeySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const ver = await service.publishAnswerKeyVersion({
        answerKeyId: param(req, 'id'),
        versionId: req.body.versionId,
        stage: req.body.stage,
        publishedBy: actorId(req),
      });
      sendSuccess(req, res, ver);
    })
  );
  router.post(
    '/answer-keys/:id/revisions',
    requireRoles('EXAM_ADMIN', 'SYSTEM'),
    validateBody(reviseAnswerKeySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const result = await service.reviseAnswerKeyAndRecalculate(
        {
          answerKeyId: param(req, 'id'),
          createdBy: actorId(req),
          changeReason: req.body.changeReason,
          rules: req.body.rules,
          publishImmediately: req.body.publishImmediately,
          recalculateAffectedSheets: req.body.recalculateAffectedSheets,
        },
        corrId(req)
      );
      sendCreated(req, res, result);
    })
  );

  // Scoring Jobs API
  router.post(
    '/scoring/jobs',
    requireRoles('EXAM_ADMIN', 'EVALUATION_OFFICER', 'SYSTEM'),
    validateBody(triggerScoringJobSchema),
    asyncHandler(async (req: Request, res: Response) => {
      sendCreated(req, res, await service.runScoringJob(req.body, corrId(req)));
    })
  );

  return router;
}

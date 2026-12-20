import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  calculateRawScore,
  sendSuccess,
  validateBody,
} from '@parikshahub/shared';
import { evaluationOpenApi } from '../docs/openapi';

const scoringPreviewSchema = z.object({
  rules: z
    .array(
      z.object({
        questionNo: z.number().int().positive(),
        acceptedOptions: z.array(z.string().trim().min(1)).default([]),
        isDropped: z.boolean().default(false),
      })
    )
    .min(1),
  responses: z.record(z.string(), z.string().nullable().optional()),
});

const submitObjectionContract = z.object({
  answerKeyVersionId: z.string().uuid(),
  questionId: z.string().uuid(),
  candidateId: z.string().uuid(),
  proposedOption: z.string().trim().min(1).max(10).optional(),
  rationale: z.string().trim().min(10).max(1000),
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

export const evaluationContractRouter = Router();

evaluationContractRouter.get('/docs/openapi.json', (_req: Request, res: Response) => {
  res.status(200).json(evaluationOpenApi);
});

/** Pure stateless preview of canonical PARIKSHAHUB scoring rules. */
evaluationContractRouter.post(
  '/scoring/preview',
  validateBody(scoringPreviewSchema),
  (req: Request, res: Response) => {
    const numericResponses: Record<number, string | null | undefined> = {};
    for (const [key, value] of Object.entries(req.body.responses as Record<string, string | null | undefined>)) {
      const qNo = Number.parseInt(key, 10);
      if (Number.isInteger(qNo) && qNo > 0) {
        numericResponses[qNo] = value;
      }
    }
    const breakdown = calculateRawScore(req.body.rules, numericResponses);
    sendSuccess(req, res, breakdown, 200);
  }
);

evaluationContractRouter.get('/papers', (_req, res) => {
  notImplementedYet(res, 'GET /api/papers', 'Schema & migration ready; persistence scheduled for Phase 3.');
});

evaluationContractRouter.get('/answer-keys', (_req, res) => {
  notImplementedYet(res, 'GET /api/answer-keys', 'Schema & migration ready; persistence scheduled for Phase 3.');
});

evaluationContractRouter.post(
  '/objections',
  validateBody(submitObjectionContract),
  (_req, res) => {
    notImplementedYet(res, 'POST /api/objections', 'Payload validated. ₹100 objection fee workflow scheduled for Phase 3.');
  }
);

evaluationContractRouter.get('/results', (_req, res) => {
  notImplementedYet(res, 'GET /api/results', 'Schema & migration ready; result publication scheduled for Phase 3.');
});

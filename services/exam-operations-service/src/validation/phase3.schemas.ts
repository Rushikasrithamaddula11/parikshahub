import { z } from 'zod';
import { paginationQuerySchema } from '@parikshahub/shared';

export const triggerAllocationRunSchema = z.object({
  examCycleCode: z.string().trim().min(3).max(40).toUpperCase(),
  deterministicSeed: z.string().trim().min(4).max(128).optional(),
  waitlistWhenPreferencesFull: z.boolean().default(true),
  triggerBulkAdmitCards: z.boolean().default(false),
  admitCardBatchSize: z.number().int().min(1).max(5000).default(500),
});

export const capacityQuerySchema = paginationQuerySchema.extend({
  examCycleCode: z.string().trim().max(40).optional(),
  districtCode: z.string().trim().max(32).optional(),
  shiftCode: z.string().trim().max(40).optional(),
});

export const reissueAdmitCardSchema = z.object({
  reason: z.string().trim().min(5).max(300),
  newPhotoVersion: z.number().int().positive().optional(),
  newPhotoObjectKey: z.string().trim().min(5).max(500).optional(),
  reallocateToCentreCode: z.string().trim().min(2).max(40).optional(),
});

export const triggerBulkAdmitCardsSchema = z.object({
  examCycleCode: z.string().trim().min(3).max(40).toUpperCase(),
  allocationRunId: z.string().uuid(),
  batchSize: z.number().int().min(1).max(5000).default(500),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const runIdParamSchema = z.object({
  runId: z.string().uuid(),
});

export const candidateIdParamSchema = z.object({
  candidateId: z.string().min(1).max(128),
});

export const qrTokenParamSchema = z.object({
  token: z.string().min(4).max(256),
});

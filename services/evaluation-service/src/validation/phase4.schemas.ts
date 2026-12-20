import { z } from 'zod';

const questionRuleSchema = z.object({
  questionId: z.string().min(1),
  questionNumber: z.number().int().positive(),
  acceptedOptions: z.array(z.string().trim().min(1).toUpperCase()).default([]),
  isDropped: z.boolean().default(false),
});

export const createScanBatchSchema = z.object({
  externalBatchId: z.string().trim().min(3).max(128),
  sourceAgency: z.string().trim().min(2).max(120),
  totalFiles: z.number().int().positive(),
  batchChecksum: z.string().trim().min(8).max(128),
  totalChunks: z.number().int().positive().max(10000),
});

export const uploadChunkSchema = z.object({
  chunkNumber: z.number().int().positive(),
  chunkChecksum: z.string().trim().min(8).max(128),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/tiff', 'application/pdf']),
  sizeBytes: z.number().int().positive().max(25 * 1024 * 1024),
  files: z
    .array(
      z.object({
        candidateId: z.string().min(1),
        applicationId: z.string().min(1),
        examShiftId: z.string().min(1),
        examPaperId: z.string().min(1),
        fileChecksum: z.string().trim().min(8).max(128),
        extractedResponses: z.record(z.string(), z.string().nullable()).optional(),
        ocrConfidence: z.number().min(0).max(100).optional(),
      })
    )
    .default([]),
});

export const reviewDecisionSchema = z.object({
  reason: z.string().trim().min(5).max(500),
});

export const reviewCorrectionSchema = z.object({
  reason: z.string().trim().min(5).max(500),
  correctedResponses: z.record(z.string(), z.string().nullable()),
});

export const createAnswerKeySchema = z.object({
  paperId: z.string().min(1),
  examCycleCode: z.string().trim().min(3).max(40).toUpperCase(),
  changeReason: z.string().trim().min(3).max(400).optional(),
  rules: z.array(questionRuleSchema).min(1),
});

export const publishAnswerKeySchema = z.object({
  versionId: z.string().min(1),
  stage: z.enum(['PROVISIONAL', 'REVISED', 'FINAL']).default('PROVISIONAL'),
});

export const reviseAnswerKeySchema = z.object({
  changeReason: z.string().trim().min(5).max(500),
  rules: z.array(questionRuleSchema).min(1),
  publishImmediately: z.boolean().default(true),
  recalculateAffectedSheets: z.boolean().default(true),
});

export const triggerScoringJobSchema = z.object({
  examCycleCode: z.string().trim().min(3).max(40).toUpperCase(),
  examPaperId: z.string().min(1),
  answerKeyVersionId: z.string().min(1),
});

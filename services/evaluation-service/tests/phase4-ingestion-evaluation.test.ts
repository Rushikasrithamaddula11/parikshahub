import crypto from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  createLogger,
  evaluateAnswerSheetExact,
  type DomainEvent,
  type ExactQuestionRule,
} from '@parikshahub/shared';
import { createApp } from '../src/app';
import type {
  AnswerKeyRecord,
  AnswerKeyVersionRecord,
  AnswerSheetRecord,
  EvaluationPhase4Repository,
  ManualReviewCaseRecord,
  ScanBatchRecord,
  ScanUploadChunkRecord,
  ScoringJobRecord,
  SheetScoreRecord,
} from '../src/repositories/evaluation.repository';
import { DeterministicMockOcrAdapter } from '../../../workers/scanning-scoring-worker/src/ocr-adapter';
import {
  processScannedSheetsBatch,
  processScoringBatch,
  type WorkerSheetItem,
} from '../../../workers/scanning-scoring-worker/src/processor';

class InMemoryPhase4Repo implements EvaluationPhase4Repository {
  batches = new Map<string, ScanBatchRecord>();
  chunks = new Map<string, ScanUploadChunkRecord>();
  sheets = new Map<string, AnswerSheetRecord>();
  reviews = new Map<string, ManualReviewCaseRecord>();
  keys = new Map<string, AnswerKeyRecord>();
  jobs = new Map<string, ScoringJobRecord>();
  scores = new Map<string, SheetScoreRecord>();
  outbox: DomainEvent[] = [];
  duplicateBatchCount = 0;

  async withTransaction<T>(fn: (repo: EvaluationPhase4Repository) => Promise<T>) {
    return fn(this);
  }
  async findBatchById(id: string) {
    return this.batches.get(id) ?? null;
  }
  async findBatchByExternalIdOrChecksum(externalBatchId: string, batchChecksum: string) {
    return (
      [...this.batches.values()].find(
        (b) => b.externalBatchId === externalBatchId || b.batchChecksum === batchChecksum
      ) ?? null
    );
  }
  async createScanBatch(input: {
    externalBatchId: string;
    sourceAgency: string;
    totalFiles: number;
    batchChecksum: string;
    expectedChunkNumbers: number[];
  }) {
    const batch: ScanBatchRecord = {
      id: crypto.randomUUID(),
      ...input,
      uploadedFiles: 0,
      processedFiles: 0,
      failedFiles: 0,
      status: 'UPLOADING',
      startedAt: new Date(),
      completedAt: null,
    };
    this.batches.set(batch.id, batch);
    return batch;
  }
  async incrementDuplicateBatchCount() {
    this.duplicateBatchCount += 1;
  }
  async updateScanBatch(batchId: string, patch: Partial<ScanBatchRecord>) {
    const updated = { ...this.batches.get(batchId)!, ...patch };
    this.batches.set(batchId, updated);
    return updated;
  }
  async listChunksByBatch(batchId: string) {
    return [...this.chunks.values()].filter((c) => c.scanBatchId === batchId);
  }
  async upsertChunk(input: {
    scanBatchId: string;
    chunkNumber: number;
    chunkChecksum: string;
    storageKey: string;
    sizeBytes: number;
  }) {
    const key = `${input.scanBatchId}:${input.chunkNumber}`;
    const existing = this.chunks.get(key);
    if (existing) return { chunk: existing, duplicate: true };
    const chunk: ScanUploadChunkRecord = {
      id: crypto.randomUUID(),
      ...input,
      uploadedAt: new Date(),
    };
    this.chunks.set(key, chunk);
    return { chunk, duplicate: false };
  }
  async findAnswerSheetById(id: string) {
    return this.sheets.get(id) ?? null;
  }
  async findAnswerSheetByChecksum(fileChecksum: string) {
    return [...this.sheets.values()].find((s) => s.fileChecksum === fileChecksum) ?? null;
  }
  async createAnswerSheet(input: {
    candidateId: string;
    applicationId: string;
    examShiftId: string;
    examPaperId: string;
    scanBatchId: string;
    storageKey: string;
    fileChecksum: string;
    extractedResponses?: Record<number, string | null>;
    ocrConfidence?: number | null;
  }) {
    const sheet: AnswerSheetRecord = {
      id: crypto.randomUUID(),
      ...input,
      uploadStatus: 'UPLOADED',
      processingStatus: 'PROCESSED',
      reviewStatus: 'NOT_REQUIRED',
      extractedResponses: input.extractedResponses ?? {},
      ocrConfidence: input.ocrConfidence ?? null,
      receivedAt: new Date(),
      processedAt: new Date(),
    };
    this.sheets.set(sheet.id, sheet);
    return sheet;
  }
  async updateAnswerSheet(id: string, patch: Partial<AnswerSheetRecord>) {
    const updated = { ...this.sheets.get(id)!, ...patch };
    this.sheets.set(id, updated);
    return updated;
  }
  async listAnswerSheetsByPaper(examPaperId: string) {
    return [...this.sheets.values()].filter((s) => s.examPaperId === examPaperId);
  }
  async listSheetsByBatch(batchId: string) {
    return [...this.sheets.values()].filter((s) => s.scanBatchId === batchId);
  }
  async createReviewCase(input: {
    answerSheetId: string;
    candidateId: string;
    examShiftId: string;
    storageKey: string;
    reasonCode: string;
    reasonDetails: string;
    originalResponses: Record<number, string | null> | null;
  }) {
    const rc: ManualReviewCaseRecord = {
      id: crypto.randomUUID(),
      ...input,
      correctedResponses: null,
      status: 'PENDING',
      reviewerId: null,
      reviewerNotes: null,
      resolvedAt: null,
      createdAt: new Date(),
      audits: [],
    };
    this.reviews.set(rc.id, rc);
    return rc;
  }
  async listPendingReviews() {
    return [...this.reviews.values()].filter((r) => r.status === 'PENDING');
  }
  async findReviewCaseById(id: string) {
    return this.reviews.get(id) ?? null;
  }
  async resolveReviewCase(input: {
    reviewCaseId: string;
    reviewerId: string;
    action: 'APPROVE' | 'REJECT' | 'CORRECT';
    reason: string;
    status: ManualReviewCaseRecord['status'];
    correctedResponses?: Record<number, string | null>;
  }) {
    const rc = this.reviews.get(input.reviewCaseId)!;
    const prev = rc.correctedResponses ?? rc.originalResponses;
    rc.audits.push({
      id: crypto.randomUUID(),
      reviewCaseId: rc.id,
      reviewerId: input.reviewerId,
      action: input.action,
      reason: input.reason,
      previousResponses: prev,
      newResponses: input.correctedResponses ?? prev,
      createdAt: new Date(),
    });
    rc.status = input.status;
    rc.reviewerId = input.reviewerId;
    rc.reviewerNotes = input.reason;
    if (input.correctedResponses) rc.correctedResponses = input.correctedResponses;
    rc.resolvedAt = new Date();
    return rc;
  }
  async listAnswerKeys() {
    return [...this.keys.values()];
  }
  async findAnswerKeyById(id: string) {
    return this.keys.get(id) ?? null;
  }
  async findAnswerKeyVersionById(versionId: string) {
    for (const k of this.keys.values()) {
      const v = k.versions.find((x) => x.id === versionId);
      if (v) return v;
    }
    return null;
  }
  async createAnswerKey(input: {
    paperId: string;
    examCycleCode: string;
    createdBy: string;
    changeReason?: string;
    rules: ExactQuestionRule[];
  }) {
    const keyId = crypto.randomUUID();
    const verId = crypto.randomUUID();
    const now = new Date();
    const key: AnswerKeyRecord = {
      id: keyId,
      paperId: input.paperId,
      examCycleCode: input.examCycleCode,
      currentVersionNo: 1,
      stage: 'DRAFT',
      createdAt: now,
      updatedAt: now,
      versions: [
        {
          id: verId,
          answerKeyId: keyId,
          versionNumber: 1,
          stage: 'DRAFT',
          changeReason: input.changeReason ?? 'Initial draft',
          createdBy: input.createdBy,
          publishedBy: null,
          publishedAt: null,
          createdAt: now,
          rules: input.rules,
        },
      ],
    };
    this.keys.set(keyId, key);
    return key;
  }
  async publishAnswerKeyVersion(input: {
    answerKeyId: string;
    versionId: string;
    stage: AnswerKeyVersionRecord['stage'];
    publishedBy: string;
  }) {
    const key = this.keys.get(input.answerKeyId)!;
    const ver = key.versions.find((v) => v.id === input.versionId)!;
    ver.stage = input.stage;
    ver.publishedBy = input.publishedBy;
    ver.publishedAt = new Date();
    key.stage = input.stage;
    return ver;
  }
  async createAnswerKeyRevision(input: {
    answerKeyId: string;
    createdBy: string;
    changeReason: string;
    rules: ExactQuestionRule[];
    publishImmediately: boolean;
  }) {
    const key = this.keys.get(input.answerKeyId)!;
    const nextNo = key.currentVersionNo + 1;
    const ver: AnswerKeyVersionRecord = {
      id: crypto.randomUUID(),
      answerKeyId: key.id,
      versionNumber: nextNo,
      stage: input.publishImmediately ? 'REVISED' : 'DRAFT',
      changeReason: input.changeReason,
      createdBy: input.createdBy,
      publishedBy: input.publishImmediately ? input.createdBy : null,
      publishedAt: input.publishImmediately ? new Date() : null,
      createdAt: new Date(),
      rules: input.rules,
    };
    key.versions.push(ver);
    key.currentVersionNo = nextNo;
    if (input.publishImmediately) key.stage = 'REVISED';
    return ver;
  }
  async createScoringJob(input: {
    examCycleCode: string;
    jobType: ScoringJobRecord['jobType'];
    answerKeyVersionId: string;
    totalSheets: number;
  }) {
    const job: ScoringJobRecord = {
      id: crypto.randomUUID(),
      ...input,
      status: 'QUEUED',
      processedSheets: 0,
      failedSheets: 0,
      retryCount: 0,
      startedAt: null,
      completedAt: null,
      createdAt: new Date(),
    };
    this.jobs.set(job.id, job);
    return job;
  }
  async updateScoringJob(id: string, patch: Partial<ScoringJobRecord>) {
    const updated = { ...this.jobs.get(id)!, ...patch };
    this.jobs.set(id, updated);
    return updated;
  }
  async findScoreBySheetAndKeyVersion(answerSheetId: string, answerKeyVersionId: string) {
    return this.scores.get(`${answerSheetId}:${answerKeyVersionId}`) ?? null;
  }
  async listScoresBySheet(answerSheetId: string) {
    return [...this.scores.values()].filter((s) => s.answerSheetId === answerSheetId);
  }
  async saveSheetScore(input: {
    scoringJobId: string;
    answerKeyVersionId: string;
    answerSheetId: string;
    candidateId: string;
    evaluation: SheetScoreRecord['questionResults'] extends infer _ ? {
      rawMarksString: string;
      rawCentimarks: number;
      correctAnswers: number;
      wrongAnswers: number;
      unansweredQuestions: number;
      droppedQuestions: number;
      questionResults: SheetScoreRecord['questionResults'];
    } : never;
  }) {
    const rec: SheetScoreRecord = {
      id: crypto.randomUUID(),
      scoringJobId: input.scoringJobId,
      answerKeyVersionId: input.answerKeyVersionId,
      answerSheetId: input.answerSheetId,
      candidateId: input.candidateId,
      rawMarksString: input.evaluation.rawMarksString,
      rawCentimarks: input.evaluation.rawCentimarks,
      correctAnswers: input.evaluation.correctAnswers,
      wrongAnswers: input.evaluation.wrongAnswers,
      unansweredQuestions: input.evaluation.unansweredQuestions,
      droppedQuestions: input.evaluation.droppedQuestions,
      scoringStatus: 'SCORED',
      scoredAt: new Date(),
      questionResults: input.evaluation.questionResults,
    };
    this.scores.set(`${input.answerSheetId}:${input.answerKeyVersionId}`, rec);
    return rec;
  }
  async getScanningSummary() {
    const all = [...this.batches.values()];
    return {
      totalBatches: all.length,
      uploadingBatches: all.filter((b) => b.status === 'UPLOADING').length,
      completedBatches: all.filter((b) => b.status === 'COMPLETED').length,
      failedBatches: all.filter((b) => b.status === 'FAILED').length,
      duplicateBatchesDetected: this.duplicateBatchCount,
      totalSheetsReceived: this.sheets.size,
      processedSheets: [...this.sheets.values()].filter((s) => s.processingStatus === 'PROCESSED').length,
      pendingReviewCount: (await this.listPendingReviews()).length,
    };
  }
  async getEvaluationSummary() {
    return {
      sheetsAwaitingEvaluation: this.sheets.size,
      scoredSheets: this.scores.size,
      failedSheets: 0,
      activeScoringJobs: [...this.jobs.values()].filter((j) => j.status === 'RUNNING').length,
      totalAnswerKeys: this.keys.size,
      latestKeyVersionNo: 1,
    };
  }
  async enqueueOutboxEvent(event: DomainEvent) {
    this.outbox.push(event);
  }
  async listOutboxEvents() {
    return this.outbox;
  }
}

describe('Phase 4 — Exact Evaluation Engine (Tests 1–6)', () => {
  it('1-6. applies exact +1, -0.25, 0, dropped +1 (no negative), and multi-correct rules', () => {
    const rules: ExactQuestionRule[] = [
      { questionId: 'q1', questionNumber: 1, acceptedOptions: ['A'], isDropped: false },
      { questionId: 'q2', questionNumber: 2, acceptedOptions: ['B'], isDropped: false },
      { questionId: 'q3', questionNumber: 3, acceptedOptions: ['C'], isDropped: false },
      { questionId: 'q4', questionNumber: 4, acceptedOptions: ['D'], isDropped: true }, // dropped!
      { questionId: 'q5', questionNumber: 5, acceptedOptions: ['A', 'C'], isDropped: false }, // multi-correct
    ];

    const res = evaluateAnswerSheetExact({
      rules,
      responses: {
        1: 'A', // +1.00
        2: 'D', // -0.25
        3: '',  //  0.00
        4: 'B', // +1.00 (dropped — NOT -0.25!)
        5: 'C', // +1.00 (multi-correct)
      },
    });

    expect(res.rawCentimarks).toBe(275);
    expect(res.rawMarksString).toBe('2.75');
    expect(res.correctAnswers).toBe(2);
    expect(res.wrongAnswers).toBe(1);
    expect(res.unansweredQuestions).toBe(1);
    expect(res.droppedQuestions).toBe(1);
    expect(res.questionResults[3]?.evaluationStatus).toBe('DROPPED');
    expect(res.questionResults[3]?.awardedMarksString).toBe('1.00');
  });
});

describe('Phase 4 — Scanning Hub, Duplicates, Resume & Review (Tests 7–13)', () => {
  it('7-9. detects duplicate batches/sheets and resumes interrupted chunk uploads', async () => {
    const repo = new InMemoryPhase4Repo();
    const app = createApp({ phase4Repository: repo });

    const b1 = await request(app).post('/api/scanning/batches').send({
      externalBatchId: 'BATCH-EXT-01',
      sourceAgency: 'RegionalScanHub',
      totalFiles: 2,
      batchChecksum: 'sha256-batch-0001',
      totalChunks: 2,
    });
    expect(b1.status).toBe(201);
    const batchId = b1.body.data.batch.id;

    // 8. Duplicate batch does not create new batch or sheets
    const bDup = await request(app).post('/api/scanning/batches').send({
      externalBatchId: 'BATCH-EXT-01',
      sourceAgency: 'RegionalScanHub',
      totalFiles: 2,
      batchChecksum: 'sha256-batch-0001',
      totalChunks: 2,
    });
    expect(bDup.status).toBe(200);
    expect(bDup.body.data.duplicate).toBe(true);

    // Upload chunk 1
    const c1 = await request(app).post(`/api/scanning/batches/${batchId}/chunks`).send({
      chunkNumber: 1,
      chunkChecksum: 'sha256-chunk-01',
      mimeType: 'image/png',
      sizeBytes: 10240,
      files: [
        {
          candidateId: 'cand-1',
          applicationId: 'app-1',
          examShiftId: 'shift-1',
          examPaperId: 'paper-1',
          fileChecksum: 'sha256-sheet-001',
          extractedResponses: { '1': 'A', '2': 'B' },
        },
      ],
    });
    expect(c1.status).toBe(201);
    expect(c1.body.data.acceptedFiles).toBe(1);

    // 9. Resume reports missing chunk 2
    const resume = await request(app).post(`/api/scanning/batches/${batchId}/resume`);
    expect(resume.body.data.missingChunks).toEqual([2]);

    // Upload chunk 2 with duplicate sheet checksum + 1 new sheet
    const c2 = await request(app).post(`/api/scanning/batches/${batchId}/chunks`).send({
      chunkNumber: 2,
      chunkChecksum: 'sha256-chunk-02',
      mimeType: 'image/png',
      sizeBytes: 10240,
      files: [
        {
          candidateId: 'cand-dup',
          applicationId: 'app-dup',
          examShiftId: 'shift-1',
          examPaperId: 'paper-1',
          fileChecksum: 'sha256-sheet-001', // duplicate checksum!
        },
        {
          candidateId: 'cand-2',
          applicationId: 'app-2',
          examShiftId: 'shift-1',
          examPaperId: 'paper-1',
          fileChecksum: 'sha256-sheet-002',
          extractedResponses: { '1': 'B', '2': 'C' },
        },
      ],
    });
    expect(c2.body.data.duplicateFiles).toBe(1);
    expect(c2.body.data.acceptedFiles).toBe(1);

    const complete = await request(app).post(`/api/scanning/batches/${batchId}/complete`);
    expect(complete.status).toBe(200);
    expect(complete.body.data.status).toBe('COMPLETED');
  });

  it('10-12. deduplicates upload events and routes corrupted/uncertain OCR sheets to manual review', async () => {
    const logger = createLogger({ service: 'test', level: 'error', writer: () => undefined });
    const ocr = new DeterministicMockOcrAdapter();
    const processedIds = new Set<string>();
    const reviewReasons: string[] = [];

    const sheets: WorkerSheetItem[] = [
      {
        answerSheetId: 's-ok',
        candidateId: 'c1',
        examShiftId: 'sh1',
        storageKey: 'k1',
        fileChecksum: 'chk1',
        expectedQuestionCount: 2,
        responses: { 1: 'A', 2: 'B' },
      },
      {
        answerSheetId: 's-corrupt',
        candidateId: 'c2',
        examShiftId: 'sh1',
        storageKey: 'k2',
        fileChecksum: 'chk2',
        expectedQuestionCount: 2,
        responses: {},
        simulatedCondition: 'CORRUPTED_IMAGE',
      },
      {
        answerSheetId: 's-uncertain',
        candidateId: 'c3',
        examShiftId: 'sh1',
        storageKey: 'k3',
        fileChecksum: 'chk3',
        expectedQuestionCount: 2,
        responses: { 1: 'A', 2: 'B' },
        simulatedCondition: 'LOW_CONFIDENCE',
      },
    ];

    const run1 = await processScannedSheetsBatch({
      sheets,
      ocrAdapter: ocr,
      logger,
      alreadyProcessedIds: processedIds,
      onProcessed: async () => undefined,
      onReviewRequired: async (_s, code) => {
        reviewReasons.push(code);
      },
    });
    expect(run1.processed).toBe(1);
    expect(run1.reviewQueued).toBe(2);
    expect(reviewReasons).toEqual(['CORRUPTED_IMAGE', 'AMBIGUOUS_OCR_OUTPUT']);

    // 10. Replaying same sheets skips all duplicates
    const run2 = await processScannedSheetsBatch({
      sheets,
      ocrAdapter: ocr,
      logger,
      alreadyProcessedIds: processedIds,
      onProcessed: async () => undefined,
      onReviewRequired: async () => undefined,
    });
    expect(run2.skippedDuplicates).toBe(3);
  });

  it('13. manual correction creates immutable audit record preserving original responses', async () => {
    process.env.ALLOW_GATEWAY_AUTH_HEADERS = 'true';
    const repo = new InMemoryPhase4Repo();
    const sheet = await repo.createAnswerSheet({
      candidateId: 'c1',
      applicationId: 'a1',
      examShiftId: 'sh1',
      examPaperId: 'p1',
      scanBatchId: 'b1',
      storageKey: 'answer-sheets/s1.png',
      fileChecksum: 'chk-rev-1',
      extractedResponses: { 1: 'B' },
    });
    const rc = await repo.createReviewCase({
      answerSheetId: sheet.id,
      candidateId: 'c1',
      examShiftId: 'sh1',
      storageKey: sheet.storageKey,
      reasonCode: 'AMBIGUOUS_OCR_OUTPUT',
      reasonDetails: 'Bubble faint',
      originalResponses: { 1: 'B' },
    });

    const app = createApp({ phase4Repository: repo });
    const res = await request(app)
      .post(`/api/reviews/${rc.id}/correct`)
      .set('x-user-id', 'reviewer-99')
      .set('x-user-role', 'EVALUATION_OFFICER')
      .send({ reason: 'Verified visually against scan', correctedResponses: { '1': 'A' } });

    expect(res.status).toBe(200);
    expect(res.body.data.reviewCase.originalResponses).toEqual({ '1': 'B' });
    expect(res.body.data.reviewCase.correctedResponses).toEqual({ '1': 'A' });
    expect(res.body.data.reviewCase.audits[0].reviewerId).toBe('reviewer-99');
    delete process.env.ALLOW_GATEWAY_AUTH_HEADERS;
  });
});

describe('Phase 4 — Scoring Recovery & Revised Answer Key Recalculation (Tests 14–18)', () => {
  it('14-18. prevents duplicate scoring, recovers from crash, and preserves previous versions on revision', async () => {
    process.env.ALLOW_GATEWAY_AUTH_HEADERS = 'true';
    const repo = new InMemoryPhase4Repo();
    const sheet = await repo.createAnswerSheet({
      candidateId: 'c1',
      applicationId: 'a1',
      examShiftId: 'sh1',
      examPaperId: 'paper-1',
      scanBatchId: 'batch-1',
      storageKey: 'answer-sheets/s1.png',
      fileChecksum: 'chk-score-1',
      extractedResponses: { 1: 'A', 2: 'B' },
    });
    const sheet2 = await repo.createAnswerSheet({
      candidateId: 'c2',
      applicationId: 'a2',
      examShiftId: 'sh1',
      examPaperId: 'paper-1',
      scanBatchId: 'batch-1',
      storageKey: 'answer-sheets/s2.png',
      fileChecksum: 'chk-score-2',
      extractedResponses: { 1: 'C', 2: 'B' },
    });

    const app = createApp({ phase4Repository: repo });
    const createdKey = await request(app)
      .post('/api/answer-keys')
      .set('x-user-id', 'admin-1')
      .set('x-user-role', 'EXAM_ADMIN')
      .send({
        paperId: 'paper-1',
        examCycleCode: 'CSE-2026',
        rules: [
          { questionId: 'q1', questionNumber: 1, acceptedOptions: ['A'], isDropped: false },
          { questionId: 'q2', questionNumber: 2, acceptedOptions: ['B'], isDropped: false },
        ],
      });
    const keyId = createdKey.body.data.id;
    const v1Id = createdKey.body.data.versions[0].id;

    // 14. Score twice with same key version -> second run skips duplicates
    const job1 = await request(app)
      .post('/api/scoring/jobs')
      .set('x-user-id', 'admin-1')
      .set('x-user-role', 'EXAM_ADMIN')
      .send({ examCycleCode: 'CSE-2026', examPaperId: 'paper-1', answerKeyVersionId: v1Id });
    expect(job1.body.data.scoredCount).toBe(2);

    const jobDup = await request(app)
      .post('/api/scoring/jobs')
      .set('x-user-id', 'admin-1')
      .set('x-user-role', 'EXAM_ADMIN')
      .send({ examCycleCode: 'CSE-2026', examPaperId: 'paper-1', answerKeyVersionId: v1Id });
    expect(jobDup.body.data.skippedDuplicates).toBe(2);

    // 15. Scoring worker crash & restart recovery
    const keysSeen = new Set<string>();
    const scoreCrash1 = await processScoringBatch({
      sheets: [
        { answerSheetId: sheet.id, candidateId: 'c1', responses: { 1: 'A', 2: 'B' } },
        { answerSheetId: sheet2.id, candidateId: 'c2', responses: { 1: 'C', 2: 'B' } },
      ],
      answerKeyVersionId: 'worker-v1',
      rules: [{ questionId: 'q1', questionNumber: 1, acceptedOptions: ['A'], isDropped: false }],
      existingScoreKeys: keysSeen,
      stopAfterScored: 1,
      onScoreCommitted: async () => undefined,
    });
    expect(scoreCrash1.interrupted).toBe(true);
    const scoreResume = await processScoringBatch({
      sheets: [
        { answerSheetId: sheet.id, candidateId: 'c1', responses: { 1: 'A', 2: 'B' } },
        { answerSheetId: sheet2.id, candidateId: 'c2', responses: { 1: 'C', 2: 'B' } },
      ],
      answerKeyVersionId: 'worker-v1',
      rules: [{ questionId: 'q1', questionNumber: 1, acceptedOptions: ['A'], isDropped: false }],
      existingScoreKeys: keysSeen,
      onScoreCommitted: async () => undefined,
    });
    expect(scoreResume.skippedDuplicates).toBe(1);
    expect(scoreResume.scored).toBe(1);

    // 16-18. Revise answer key -> recalculates & preserves previous v1 scores
    const revised = await request(app)
      .post(`/api/answer-keys/${keyId}/revisions`)
      .set('x-user-id', 'admin-1')
      .set('x-user-role', 'EXAM_ADMIN')
      .send({
        changeReason: 'Drop Q1 after expert committee review',
        publishImmediately: true,
        recalculateAffectedSheets: true,
        rules: [
          { questionId: 'q1', questionNumber: 1, acceptedOptions: [], isDropped: true },
          { questionId: 'q2', questionNumber: 2, acceptedOptions: ['B'], isDropped: false },
        ],
      });
    expect(revised.status).toBe(201);
    const v2Id = revised.body.data.newVersion.id;
    expect(revised.body.data.recalculatedCount).toBe(2);

    const sheet2Scores = await repo.listScoresBySheet(sheet2.id);
    expect(sheet2Scores).toHaveLength(2);
    expect(sheet2Scores.find((s) => s.answerKeyVersionId === v1Id)?.rawMarksString).toBe('0.75');
    expect(sheet2Scores.find((s) => s.answerKeyVersionId === v2Id)?.rawMarksString).toBe('2.00');
    delete process.env.ALLOW_GATEWAY_AUTH_HEADERS;
  });
});

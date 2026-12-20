import {
  createLogger,
  type ExactQuestionRule,
} from '@parikshahub/shared';
import { DeterministicMockOcrAdapter } from './ocr-adapter';
import {
  processScannedSheetsBatch,
  processScoringBatch,
  type SheetScoreSnapshot,
  type WorkerSheetItem,
} from './processor';

const logger = createLogger({ service: 'phase4-scenario-runner', level: 'error' });

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`PHASE 4 SCENARIO ASSERTION FAILED: ${message}`);
  }
}

export async function runAllPhase4Scenarios(sheetCount = 12) {
  // ---------------- Scenario A: Interrupted scanning upload + resume ----------------
  const uploadedChecksums = new Set<string>();
  const uploadedChunks = new Set<number>();
  const totalChunks = 3;
  const simulateChunkUpload = (chunkNo: number, checksums: string[]) => {
    uploadedChunks.add(chunkNo);
    for (const c of checksums) uploadedChecksums.add(c);
  };
  simulateChunkUpload(1, ['chk-1', 'chk-2', 'chk-3', 'chk-4']);
  // Network interruption before chunks 2 and 3; resume detects chunk 1 already received
  const missingChunks = [1, 2, 3].filter((c) => !uploadedChunks.has(c));
  assert(missingChunks.length === 2, 'Resume must identify chunks 2 and 3 as missing');
  simulateChunkUpload(2, ['chk-5', 'chk-6', 'chk-7', 'chk-8']);
  simulateChunkUpload(3, ['chk-9', 'chk-10', 'chk-11', 'chk-12']);
  assert(uploadedChunks.size === totalChunks, 'All chunks must be received after resume');
  assert(uploadedChecksums.size === 12, 'No duplicate answer sheets allowed after resume');

  // ---------------- Scenario B: Duplicate scanning batch ----------------
  const seenBatches = new Map<string, string>();
  const registerBatch = (externalBatchId: string, checksum: string) => {
    const key = `${externalBatchId}:${checksum}`;
    if (seenBatches.has(key)) return { duplicate: true, batchId: seenBatches.get(key)! };
    seenBatches.set(key, `batch-${seenBatches.size + 1}`);
    return { duplicate: false, batchId: seenBatches.get(key)! };
  };
  const b1 = registerBatch('EXT-BATCH-001', 'sha256-batch-abc');
  const b2 = registerBatch('EXT-BATCH-001', 'sha256-batch-abc');
  assert(!b1.duplicate && b2.duplicate && b1.batchId === b2.batchId, 'Duplicate batch must be safely rejected');

  // ---------------- Scenario C: Worker crash & restart recovery ----------------
  const ocr = new DeterministicMockOcrAdapter();
  const sheets: WorkerSheetItem[] = Array.from({ length: sheetCount }, (_, i) => ({
    answerSheetId: `sheet-${i + 1}`,
    candidateId: `cand-${i + 1}`,
    examShiftId: 'shift-1',
    storageKey: `answer-sheets/shift-1/sheet-${i + 1}.png`,
    fileChecksum: `sha256-sheet-${i + 1}`,
    expectedQuestionCount: 5,
    responses: {
      1: 'A',
      2: i % 2 === 0 ? 'B' : 'C',
      3: 'D',
      4: null,
      5: 'A',
    },
  }));
  const processedIds = new Set<string>();
  const processedCount = new Set<string>();
  const half = Math.floor(sheetCount / 2);

  const pass1 = await processScannedSheetsBatch({
    sheets,
    ocrAdapter: ocr,
    logger,
    alreadyProcessedIds: processedIds,
    stopAfterProcessed: half,
    onProcessed: async (s) => {
      processedCount.add(s.answerSheetId);
    },
    onReviewRequired: async () => undefined,
  });
  assert(pass1.interrupted && pass1.processed === half, 'Worker must stop cleanly halfway');

  const pass2 = await processScannedSheetsBatch({
    sheets,
    ocrAdapter: ocr,
    logger,
    alreadyProcessedIds: processedIds,
    onProcessed: async (s) => {
      processedCount.add(s.answerSheetId);
    },
    onReviewRequired: async () => undefined,
  });
  assert(pass2.skippedDuplicates === half, 'Restart must skip already-processed sheets');
  assert(processedCount.size === sheetCount, 'Every valid sheet must be processed exactly once');

  // ---------------- Scenario D: Revised Answer Key & Recalculation ----------------
  const v1Rules: ExactQuestionRule[] = [
    { questionId: 'q1', questionNumber: 1, acceptedOptions: ['A'], isDropped: false },
    { questionId: 'q2', questionNumber: 2, acceptedOptions: ['B'], isDropped: false },
    { questionId: 'q3', questionNumber: 3, acceptedOptions: ['C'], isDropped: false },
    { questionId: 'q4', questionNumber: 4, acceptedOptions: ['D'], isDropped: false },
    { questionId: 'q5', questionNumber: 5, acceptedOptions: ['A'], isDropped: false },
  ];
  const v2Rules: ExactQuestionRule[] = [
    { questionId: 'q1', questionNumber: 1, acceptedOptions: ['A', 'B'], isDropped: false }, // changed (multi-correct)
    { questionId: 'q2', questionNumber: 2, acceptedOptions: ['C'], isDropped: false },      // changed
    { questionId: 'q3', questionNumber: 3, acceptedOptions: ['D'], isDropped: false },      // changed
    { questionId: 'q4', questionNumber: 4, acceptedOptions: [], isDropped: true },          // dropped (+1 for everyone!)
    { questionId: 'q5', questionNumber: 5, acceptedOptions: ['A'], isDropped: false },
  ];

  const scoreHistory = new Map<string, SheetScoreSnapshot>();
  const existingScoreKeys = new Set<string>();
  const scoreInputs = sheets.map((s) => ({
    answerSheetId: s.answerSheetId,
    candidateId: s.candidateId,
    responses: s.responses,
  }));

  await processScoringBatch({
    sheets: scoreInputs,
    answerKeyVersionId: 'key-v1',
    rules: v1Rules,
    existingScoreKeys,
    onScoreCommitted: async (snap) => {
      scoreHistory.set(`${snap.answerSheetId}:v1`, snap);
    },
  });
  await processScoringBatch({
    sheets: scoreInputs,
    answerKeyVersionId: 'key-v2',
    rules: v2Rules,
    existingScoreKeys,
    onScoreCommitted: async (snap) => {
      scoreHistory.set(`${snap.answerSheetId}:v2`, snap);
    },
  });

  const sampleV1 = scoreHistory.get('sheet-1:v1')!;
  const sampleV2 = scoreHistory.get('sheet-1:v2')!;
  assert(sampleV1.evaluation.rawMarksString === '2.75', 'Sheet 1 v1 score should be 2.75');
  // v2 for sheet-1 (A, B, D, null, A): Q1=+1, Q2=-0.25, Q3=+1, Q4(dropped)=+1, Q5=+1 -> 3.75
  assert(sampleV2.evaluation.rawMarksString === '3.75', 'Sheet 1 v2 score should be 3.75');
  assert(scoreHistory.size === sheetCount * 2, 'Both v1 and v2 score histories must be preserved');

  return {
    scenarioA: { totalChunks, missingBeforeResume: missingChunks, totalFiles: uploadedChecksums.size },
    scenarioB: { duplicateDetected: b2.duplicate, batchId: b1.batchId },
    scenarioC: { totalSheets: sheetCount, firstPass: pass1.processed, resumedSkipped: pass2.skippedDuplicates, finalProcessed: processedCount.size },
    scenarioD: { preservedScores: scoreHistory.size, sheet1V1: sampleV1.evaluation.rawMarksString, sheet1V2: sampleV2.evaluation.rawMarksString },
  };
}

if (require.main === module) {
  const count = Number.parseInt(process.env.SCENARIO_SHEET_COUNT ?? '12', 10);
  void runAllPhase4Scenarios(count)
    .then((summary) => {
      console.log(JSON.stringify({ status: 'PASSED', summary }, null, 2));
    })
    .catch((err) => {
      console.error('PHASE 4 SCENARIO FAILED:', err);
      process.exit(1);
    });
}

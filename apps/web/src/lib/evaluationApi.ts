/**
 * Typed API Client for PARIKSHAHUB Evaluation & Scanning Service (Phase 4).
 *
 * Demo-only client. No browser request is sent to evaluation-service.
 */

export interface ScanningSummaryResponse {
  totalBatches: number;
  uploadingBatches: number;
  completedBatches: number;
  failedBatches: number;
  duplicateBatchesDetected: number;
  totalSheetsReceived: number;
  processedSheets: number;
  pendingReviewCount: number;
}

export interface EvaluationSummaryResponse {
  sheetsAwaitingEvaluation: number;
  scoredSheets: number;
  failedSheets: number;
  activeScoringJobs: number;
  totalAnswerKeys: number;
  latestKeyVersionNo: number | null;
}

export interface ScoringPreviewResponse {
  rawScore: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  droppedCount: number;
}

export function getScanningSummary(): Promise<ScanningSummaryResponse> {
  return Promise.resolve({totalBatches:28,uploadingBatches:2,completedBatches:23,failedBatches:1,duplicateBatchesDetected:2,totalSheetsReceived:18420,processedSheets:16908,pendingReviewCount:37});
}

export function getEvaluationSummary(): Promise<EvaluationSummaryResponse> {
  return Promise.resolve({sheetsAwaitingEvaluation:1512,scoredSheets:16908,failedSheets:14,activeScoringJobs:3,totalAnswerKeys:8,latestKeyVersionNo:4});
}

export function previewScoringCalculation(payload: {
  rules: Array<{ questionNo: number; acceptedOptions: string[]; isDropped: boolean }>;
  responses: Record<string, string | null>;
}): Promise<ScoringPreviewResponse> {
  let rawScore=0,correctCount=0,wrongCount=0,blankCount=0,droppedCount=0;
  for(const rule of payload.rules){const answer=payload.responses[String(rule.questionNo)];if(rule.isDropped){rawScore+=1;droppedCount++;}else if(!answer){blankCount++;}else if(rule.acceptedOptions.includes(answer)){rawScore+=1;correctCount++;}else{rawScore-=0.25;wrongCount++;}}
  return Promise.resolve({rawScore:Number(rawScore.toFixed(2)),correctCount,wrongCount,blankCount,droppedCount});
}

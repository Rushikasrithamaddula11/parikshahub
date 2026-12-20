import crypto from 'node:crypto';
import { BadRequestError } from './errors';
import {
  calculateNormalisedScore,
  calculateStatistics,
  roundToTwoDecimals,
} from './scoring';

/**
 * PARIKSHAHUB — Deterministic Multi-Shift Normalisation & Merit List Engine (Phase 5)
 *
 * Statistical Method:
 *   Population Standard Deviation (ddof = 0):
 *     mean   = (Σ x_i) / N
 *     stdDev = sqrt( (Σ (x_i - mean)^2) / N )
 *   Why population stdDev?
 *     The exam evaluates the entire population of scored candidates in each shift
 *     (not a small random sample). ddof=0 is deterministic and avoids division by zero
 *     when N = 1.
 *
 * Normalisation Formula:
 *   normalised = ((raw - shiftMean) / shiftStdDev) * overallStdDev + overallMean
 *   Rounded to 2 decimal places.
 *   Zero shiftStdDev rule: returns roundToTwoDecimals(overallMean).
 *
 * Official Merit Ranking & Tie-Breaking:
 *   1. Higher normalised marks (DESC)
 *   2. Fewer wrong answers (ASC)
 *   3. Earlier date of birth (ASC, YYYY-MM-DD)
 *   4. Deterministic stability fallback: candidateId (ASC) — never alters merit preference.
 */

export const NORMALISATION_FORMULA_ID = 'z-score-linear-population-v1';

export interface ShiftScoreInput {
  candidateId: string;
  applicationNo: string;
  candidateName: string;
  answerSheetId: string;
  examShiftId: string;
  shiftCode: string;
  answerKeyVersionId: string;
  category: string;
  rawMarks: number;
  correctAnswers: number;
  wrongAnswers: number;
  unansweredQuestions: number;
  dateOfBirthIso: string; // YYYY-MM-DD
}

export interface ComputedShiftStatistics {
  examShiftId: string;
  shiftCode: string;
  totalCandidates: number;
  meanMarks: number;
  standardDeviation: number;
  minRawMarks: number;
  maxRawMarks: number;
}

export interface NormalisedCandidateOutput extends ShiftScoreInput {
  shiftMean: number;
  shiftStdDev: number;
  normalisedMarks: number;
  resultStatus: 'QUALIFIED' | 'NOT_QUALIFIED';
}

export interface RankedMeritEntry extends NormalisedCandidateOutput {
  rank: number;
  tieBreakerDetails: {
    normalisedMarks: number;
    wrongAnswers: number;
    dateOfBirthIso: string;
    tieBreakApplied: boolean;
  };
}

export interface NormalisationComputationResult {
  formula: string;
  overallMean: number;
  overallStandardDeviation: number;
  totalCandidates: number;
  shiftStatistics: ComputedShiftStatistics[];
  normalisedResults: NormalisedCandidateOutput[];
}

export function computeMultiShiftNormalisation(params: {
  scores: ShiftScoreInput[];
  qualifyingCutoff?: number;
}): NormalisationComputationResult {
  if (params.scores.length === 0) {
    throw new BadRequestError('Cannot compute normalisation for an empty score set');
  }

  // CRITICAL: Enforce single answer-key version per normalisation run
  const keyVersions = new Set(params.scores.map((s) => s.answerKeyVersionId));
  if (keyVersions.size > 1) {
    throw new BadRequestError(
      'Cannot mix scores from different answer-key versions during normalisation',
      { answerKeyVersionIds: [...keyVersions] }
    );
  }

  const allRaw = params.scores.map((s) => s.rawMarks);
  const overall = calculateStatistics(allRaw);

  // Group scores stably by examShiftId
  const byShift = new Map<string, ShiftScoreInput[]>();
  for (const score of params.scores) {
    const list = byShift.get(score.examShiftId) ?? [];
    list.push(score);
    byShift.set(score.examShiftId, list);
  }

  const shiftStatsMap = new Map<string, ComputedShiftStatistics>();
  const shiftStatistics: ComputedShiftStatistics[] = [];

  for (const [examShiftId, items] of [...byShift.entries()].sort((a, b) =>
    a[0].localeCompare(b[0])
  )) {
    const values = items.map((i) => i.rawMarks);
    const stats = calculateStatistics(values);
    const computed: ComputedShiftStatistics = {
      examShiftId,
      shiftCode: items[0]!.shiftCode,
      totalCandidates: items.length,
      meanMarks: Number(stats.mean.toFixed(6)),
      standardDeviation: Number(stats.stdDev.toFixed(6)),
      minRawMarks: Math.min(...values),
      maxRawMarks: Math.max(...values),
    };
    shiftStatsMap.set(examShiftId, computed);
    shiftStatistics.push(computed);
  }

  const cutoff = params.qualifyingCutoff ?? 0;
  const normalisedResults: NormalisedCandidateOutput[] = params.scores.map((score) => {
    const stats = shiftStatsMap.get(score.examShiftId)!;
    const normalisedMarks = calculateNormalisedScore({
      rawScore: score.rawMarks,
      shiftMean: stats.meanMarks,
      shiftStdDev: stats.standardDeviation,
      overallMean: overall.mean,
      overallStdDev: overall.stdDev,
    });

    return {
      ...score,
      rawMarks: roundToTwoDecimals(score.rawMarks),
      shiftMean: stats.meanMarks,
      shiftStdDev: stats.standardDeviation,
      normalisedMarks,
      resultStatus: normalisedMarks >= cutoff ? 'QUALIFIED' : 'NOT_QUALIFIED',
    };
  });

  return {
    formula: NORMALISATION_FORMULA_ID,
    overallMean: Number(overall.mean.toFixed(6)),
    overallStandardDeviation: Number(overall.stdDev.toFixed(6)),
    totalCandidates: params.scores.length,
    shiftStatistics,
    normalisedResults,
  };
}

export function generateDeterministicMeritList(
  results: NormalisedCandidateOutput[]
): { entries: RankedMeritEntry[]; checksum: string } {
  const seen = new Set<string>();
  for (const r of results) {
    if (seen.has(r.candidateId)) {
      throw new BadRequestError(`Duplicate candidate result detected: ${r.candidateId}`);
    }
    seen.add(r.candidateId);
  }

  const sorted = [...results].sort((a, b) => {
    if (b.normalisedMarks !== a.normalisedMarks) {
      return b.normalisedMarks - a.normalisedMarks;
    }
    if (a.wrongAnswers !== b.wrongAnswers) {
      return a.wrongAnswers - b.wrongAnswers;
    }
    const dobCmp = a.dateOfBirthIso.localeCompare(b.dateOfBirthIso);
    if (dobCmp !== 0) {
      return dobCmp;
    }
    // Deterministic stability ordering only — does not alter official merit preference
    return a.candidateId.localeCompare(b.candidateId);
  });

  const entries: RankedMeritEntry[] = sorted.map((item, idx) => {
    const prev = sorted[idx - 1];
    const next = sorted[idx + 1];
    const tiedWithNeighbor =
      (prev !== undefined && prev.normalisedMarks === item.normalisedMarks) ||
      (next !== undefined && next.normalisedMarks === item.normalisedMarks);

    return {
      ...item,
      rank: idx + 1,
      tieBreakerDetails: {
        normalisedMarks: item.normalisedMarks,
        wrongAnswers: item.wrongAnswers,
        dateOfBirthIso: item.dateOfBirthIso,
        tieBreakApplied: tiedWithNeighbor,
      },
    };
  });

  const checksumPayload = entries.map((e) => ({
    rank: e.rank,
    candidateId: e.candidateId,
    rawMarks: e.rawMarks,
    normalisedMarks: e.normalisedMarks,
    wrongAnswers: e.wrongAnswers,
    dateOfBirthIso: e.dateOfBirthIso,
  }));

  const checksum = crypto
    .createHash('sha256')
    .update(JSON.stringify(checksumPayload))
    .digest('hex');

  return { entries, checksum };
}

/** Formats a UTC Date cleanly into Asia/Kolkata (IST) local display string. */
export function formatIstTimestamp(utcDate: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'medium',
    hour12: true,
  }).format(utcDate);
}

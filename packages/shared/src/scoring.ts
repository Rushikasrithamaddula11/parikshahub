/**
 * Canonical PARIKSHAHUB Scoring, Normalisation & Tie-Breaking Engine.
 *
 * Scoring Rules:
 * - Correct answer: +1
 * - Wrong answer: -0.25
 * - Blank answer: 0
 * - Dropped question: +1 for everyone
 * - Multiple correct answers: accept any valid answer
 *
 * Normalisation Formula:
 * normalised = ((raw - shiftMean) / shiftStdDev) * overallStdDev + overallMean
 * Rounded to 2 decimal places.
 *
 * Tie-Breaking Order:
 * 1. Higher normalised marks
 * 2. Fewer wrong answers
 * 3. Earlier date of birth
 */

export const SCORING_MARKS = {
  CORRECT: 1,
  WRONG: -0.25,
  BLANK: 0,
  DROPPED: 1,
} as const;

export interface QuestionAnswerRule {
  questionNo: number;
  acceptedOptions: string[];
  isDropped: boolean;
}

export interface RawScoreBreakdown {
  rawScore: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  droppedCount: number;
}

export function roundToTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateRawScore(
  rules: QuestionAnswerRule[],
  responses: Record<number, string | null | undefined>
): RawScoreBreakdown {
  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  let droppedCount = 0;

  for (const rule of rules) {
    if (rule.isDropped) {
      droppedCount += 1;
      continue;
    }

    const rawResponse = responses[rule.questionNo];
    const normalizedResponse = typeof rawResponse === 'string' ? rawResponse.trim().toUpperCase() : '';

    if (!normalizedResponse) {
      blankCount += 1;
      continue;
    }

    const acceptedSet = new Set(rule.acceptedOptions.map((opt) => opt.trim().toUpperCase()));
    if (acceptedSet.has(normalizedResponse)) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  }

  const rawScore = roundToTwoDecimals(
    correctCount * SCORING_MARKS.CORRECT +
      wrongCount * SCORING_MARKS.WRONG +
      blankCount * SCORING_MARKS.BLANK +
      droppedCount * SCORING_MARKS.DROPPED
  );

  return {
    rawScore,
    correctCount,
    wrongCount,
    blankCount,
    droppedCount,
  };
}

export function calculateStatistics(scores: number[]): { mean: number; stdDev: number } {
  if (scores.length === 0) {
    return { mean: 0, stdDev: 0 };
  }
  const sum = scores.reduce((acc, value) => acc + value, 0);
  const mean = sum / scores.length;
  const variance = scores.reduce((acc, value) => acc + (value - mean) ** 2, 0) / scores.length;
  return {
    mean,
    stdDev: Math.sqrt(variance),
  };
}

export function calculateNormalisedScore(params: {
  rawScore: number;
  shiftMean: number;
  shiftStdDev: number;
  overallMean: number;
  overallStdDev: number;
}): number {
  if (params.shiftStdDev === 0) {
    return roundToTwoDecimals(params.overallMean);
  }
  const zScore = (params.rawScore - params.shiftMean) / params.shiftStdDev;
  const normalised = zScore * params.overallStdDev + params.overallMean;
  return roundToTwoDecimals(normalised);
}

export interface RankableCandidate {
  candidateId: string;
  normalisedScore: number;
  wrongCount: number;
  dateOfBirthIso: string; // YYYY-MM-DD (earlier = higher priority)
}

export function compareCandidatesForRank(a: RankableCandidate, b: RankableCandidate): number {
  if (b.normalisedScore !== a.normalisedScore) {
    return b.normalisedScore - a.normalisedScore;
  }
  if (a.wrongCount !== b.wrongCount) {
    return a.wrongCount - b.wrongCount;
  }
  return a.dateOfBirthIso.localeCompare(b.dateOfBirthIso);
}

export function assignMeritRanks<T extends RankableCandidate>(
  candidates: T[]
): Array<T & { rank: number }> {
  const sorted = [...candidates].sort(compareCandidatesForRank);
  return sorted.map((candidate, index) => ({
    ...candidate,
    rank: index + 1,
  }));
}

/**
 * Exact Integer-Scaled Answer Evaluation Engine (Zero Floating-Point Arithmetic).
 *
 * Scale: 1.00 mark = 100 minor units (centimarks).
 *   - Correct answer:     +100 (+1.00 mark)
 *   - Wrong answer:       -25  (-0.25 mark)
 *   - Unanswered (blank):    0 ( 0.00 mark)
 *   - Dropped question:   +100 (+1.00 mark for everyone, NEVER negatively scored)
 *   - Multiple accepted answers: any matching option awards +100
 */

export const EXACT_MARKS = {
  SCALE: 100,
  CORRECT_CENTIMARKS: 100,
  WRONG_CENTIMARKS: -25,
  BLANK_CENTIMARKS: 0,
  DROPPED_CENTIMARKS: 100,
} as const;

export type QuestionEvaluationStatus =
  | 'CORRECT'
  | 'WRONG'
  | 'UNANSWERED'
  | 'DROPPED';

export interface ExactQuestionRule {
  questionId: string;
  questionNumber: number;
  acceptedOptions: string[];
  isDropped: boolean;
}

export interface ExactQuestionResult {
  questionId: string;
  questionNumber: number;
  candidateAnswer: string | null;
  evaluationStatus: QuestionEvaluationStatus;
  awardedCentimarks: number;
  awardedMarksString: string;
}

export interface ExactSheetEvaluationResult {
  rawCentimarks: number;
  rawMarksString: string;
  correctAnswers: number;
  wrongAnswers: number;
  unansweredQuestions: number;
  droppedQuestions: number;
  questionResults: ExactQuestionResult[];
}

/** Formats integer centimarks precisely as a 2-decimal string without float division. */
export function formatCentimarks(centimarks: number): string {
  const isNeg = centimarks < 0;
  const abs = Math.abs(Math.trunc(centimarks));
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  return `${isNeg ? '-' : ''}${whole}.${String(frac).padStart(2, '0')}`;
}

export function evaluateAnswerSheetExact(params: {
  rules: ExactQuestionRule[];
  responses: Record<number, string | null | undefined>;
}): ExactSheetEvaluationResult {
  const orderedRules = [...params.rules].sort((a, b) => a.questionNumber - b.questionNumber);

  let rawCentimarks = 0;
  let correctAnswers = 0;
  let wrongAnswers = 0;
  let unansweredQuestions = 0;
  let droppedQuestions = 0;
  const questionResults: ExactQuestionResult[] = [];

  for (const rule of orderedRules) {
    const rawAns = params.responses[rule.questionNumber];
    const cleanAns =
      typeof rawAns === 'string' && rawAns.trim().length > 0
        ? rawAns.trim().toUpperCase()
        : null;

    if (rule.isDropped) {
      droppedQuestions += 1;
      rawCentimarks += EXACT_MARKS.DROPPED_CENTIMARKS;
      questionResults.push({
        questionId: rule.questionId,
        questionNumber: rule.questionNumber,
        candidateAnswer: cleanAns,
        evaluationStatus: 'DROPPED',
        awardedCentimarks: EXACT_MARKS.DROPPED_CENTIMARKS,
        awardedMarksString: formatCentimarks(EXACT_MARKS.DROPPED_CENTIMARKS),
      });
      continue;
    }

    if (!cleanAns) {
      unansweredQuestions += 1;
      questionResults.push({
        questionId: rule.questionId,
        questionNumber: rule.questionNumber,
        candidateAnswer: null,
        evaluationStatus: 'UNANSWERED',
        awardedCentimarks: EXACT_MARKS.BLANK_CENTIMARKS,
        awardedMarksString: formatCentimarks(EXACT_MARKS.BLANK_CENTIMARKS),
      });
      continue;
    }

    const acceptedSet = new Set(rule.acceptedOptions.map((o) => o.trim().toUpperCase()));
    if (acceptedSet.has(cleanAns)) {
      correctAnswers += 1;
      rawCentimarks += EXACT_MARKS.CORRECT_CENTIMARKS;
      questionResults.push({
        questionId: rule.questionId,
        questionNumber: rule.questionNumber,
        candidateAnswer: cleanAns,
        evaluationStatus: 'CORRECT',
        awardedCentimarks: EXACT_MARKS.CORRECT_CENTIMARKS,
        awardedMarksString: formatCentimarks(EXACT_MARKS.CORRECT_CENTIMARKS),
      });
    } else {
      wrongAnswers += 1;
      rawCentimarks += EXACT_MARKS.WRONG_CENTIMARKS;
      questionResults.push({
        questionId: rule.questionId,
        questionNumber: rule.questionNumber,
        candidateAnswer: cleanAns,
        evaluationStatus: 'WRONG',
        awardedCentimarks: EXACT_MARKS.WRONG_CENTIMARKS,
        awardedMarksString: formatCentimarks(EXACT_MARKS.WRONG_CENTIMARKS),
      });
    }
  }

  return {
    rawCentimarks,
    rawMarksString: formatCentimarks(rawCentimarks),
    correctAnswers,
    wrongAnswers,
    unansweredQuestions,
    droppedQuestions,
    questionResults,
  };
}

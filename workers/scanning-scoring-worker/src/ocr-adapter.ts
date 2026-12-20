/**
 * OCR / OMR Scanning Adapter Boundary.
 *
 * IMPORTANT: `DeterministicMockOcrAdapter` is strictly for local development
 * and automated testing. It is NOT a production optical recognition engine.
 * Plug in a real OCR/OMR engine (e.g., OpenCV/OMR microservice or cloud Vision)
 * by implementing `OcrAdapter`.
 */

export interface OcrScanInput {
  answerSheetId: string;
  candidateId: string | null;
  expectedQuestionCount: number;
  storageKey: string;
  fileChecksum: string;
  /** Optional hint flags carried by mock/test payloads */
  simulatedCondition?:
    | 'VALID'
    | 'CORRUPTED_IMAGE'
    | 'LOW_CONFIDENCE'
    | 'MISSING_CANDIDATE_ID'
    | 'INVALID_QUESTION_COUNT';
  rawMockResponses?: Record<number, string | null>;
}

export interface OcrScanResult {
  adapterName: string;
  isProductionOcr: boolean;
  ok: boolean;
  confidencePercent: number;
  extractedCandidateId: string | null;
  responses: Record<number, string | null>;
  reviewReasonCode?:
    | 'CORRUPTED_IMAGE'
    | 'UNREADABLE_RESPONSES'
    | 'MISSING_CANDIDATE_ID'
    | 'INVALID_QUESTION_COUNT'
    | 'AMBIGUOUS_OCR_OUTPUT';
  reviewReasonDetails?: string;
}

export interface OcrAdapter {
  readonly name: string;
  readonly isProductionOcr: boolean;
  scanSheet(input: OcrScanInput): Promise<OcrScanResult>;
}

export class DeterministicMockOcrAdapter implements OcrAdapter {
  public readonly name = 'deterministic-mock-ocr-v1';
  public readonly isProductionOcr = false;

  async scanSheet(input: OcrScanInput): Promise<OcrScanResult> {
    if (input.simulatedCondition === 'CORRUPTED_IMAGE') {
      return {
        adapterName: this.name,
        isProductionOcr: false,
        ok: false,
        confidencePercent: 0,
        extractedCandidateId: input.candidateId,
        responses: {},
        reviewReasonCode: 'CORRUPTED_IMAGE',
        reviewReasonDetails: 'Image header could not be decoded by OCR adapter.',
      };
    }

    if (input.simulatedCondition === 'MISSING_CANDIDATE_ID' || !input.candidateId) {
      return {
        adapterName: this.name,
        isProductionOcr: false,
        ok: false,
        confidencePercent: 52,
        extractedCandidateId: null,
        responses: input.rawMockResponses ?? {},
        reviewReasonCode: 'MISSING_CANDIDATE_ID',
        reviewReasonDetails: 'Roll/candidate identifier bubble region is blank or smudged.',
      };
    }

    if (input.simulatedCondition === 'LOW_CONFIDENCE') {
      return {
        adapterName: this.name,
        isProductionOcr: false,
        ok: false,
        confidencePercent: 61.5,
        extractedCandidateId: input.candidateId,
        responses: input.rawMockResponses ?? {},
        reviewReasonCode: 'AMBIGUOUS_OCR_OUTPUT',
        reviewReasonDetails: 'Confidence below 85% threshold; double-marked bubbles detected.',
      };
    }

    const responses = input.rawMockResponses ?? {};
    const keysCount = Object.keys(responses).length;

    if (
      input.simulatedCondition === 'INVALID_QUESTION_COUNT' ||
      (keysCount > 0 && keysCount !== input.expectedQuestionCount)
    ) {
      return {
        adapterName: this.name,
        isProductionOcr: false,
        ok: false,
        confidencePercent: 78,
        extractedCandidateId: input.candidateId,
        responses,
        reviewReasonCode: 'INVALID_QUESTION_COUNT',
        reviewReasonDetails: `Expected ${input.expectedQuestionCount} questions but extracted ${keysCount}.`,
      };
    }

    return {
      adapterName: this.name,
      isProductionOcr: false,
      ok: true,
      confidencePercent: 98.4,
      extractedCandidateId: input.candidateId,
      responses,
    };
  }
}

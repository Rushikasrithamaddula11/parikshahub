import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

// =============================================================================
// PARIKSHAHUB — Interactive Demo Database (Client-Side Stateful Store)
// =============================================================================
// Persists to localStorage so every page works end-to-end with realistic
// interconnected records across Application, Exam Ops, Evaluation, Results,
// Notifications, and Department Verification — with zero external DB required.

export type ApplicationStatus = 'APPROVED' | 'PAYMENT_PENDING' | 'UNDER_REVIEW' | 'FLAGGED' | 'REJECTED';
export type PaymentStatus = 'SUCCEEDED' | 'INITIATED' | 'FAILED' | 'WAIVED';
export type AllocationStatus = 'ALLOCATED' | 'WAITLISTED' | 'PENDING';
export type AdmitCardStatus = 'GENERATED' | 'REPLACED' | 'PENDING';
export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CORRECTED';
export type ObjectionStatus = 'OPEN' | 'UNDER_REVIEW' | 'ACCEPTED' | 'REJECTED';
export type DeliveryStatus = 'DELIVERED' | 'QUEUED' | 'RETRY_PENDING' | 'FAILED';

export interface DemoCandidate {
  id: string;
  registrationNo: string;
  applicationNo: string;
  fullName: string;
  email: string;
  phone: string;
  dob: string; // YYYY-MM-DD
  gender: 'FEMALE' | 'MALE' | 'OTHER';
  category: 'GENERAL' | 'OBC_NCL' | 'SC' | 'ST' | 'EWS';
  city: string;
  state: string;
  examCycle: string;
  preferences: [string, string, string];
  requiresGroundFloor: boolean;
  requiresScribe: boolean;
  feeWaived: boolean;
  waiverCode?: string;
  feeAmount: number;
  applicationStatus: ApplicationStatus;
  submittedAt: string;
  photoVersion: number;
  shiftCode: 'D1-S1' | 'D1-S2' | 'D2-S1';
  rawMarks: number;
  correctAnswers: number;
  wrongAnswers: number;
  unanswered: number;
  normalisedMarks?: number;
  rank?: number;
}

export interface DemoPaymentTxn {
  id: string;
  timestamp: string;
  event: string;
  fromStatus: string;
  toStatus: string;
  gatewayRef: string;
}

export interface DemoPayment {
  id: string;
  applicationNo: string;
  candidateId: string;
  candidateName: string;
  amount: number;
  method: 'UPI' | 'NetBanking' | 'Card' | 'Fee Waiver';
  idempotencyKey: string;
  gatewayOrderId: string;
  gatewayRef: string;
  status: PaymentStatus;
  updatedAt: string;
  transactions: DemoPaymentTxn[];
}

export interface DemoCentre {
  id: string;
  code: string;
  name: string;
  districtCode: string;
  districtName: string;
  state: string;
  address: string;
  shiftCode: 'D1-S1' | 'D1-S2' | 'D2-S1';
  totalSeats: number;
  allocatedSeats: number;
  accessibleSeats: number;
  allocatedAccessibleSeats: number;
  scribeSeats: number;
  allocatedScribeSeats: number;
  hasGroundFloor: boolean;
  hasScribeRooms: boolean;
  readiness: 'READY' | 'CHECK' | 'ALERT';
}

export interface DemoAllocation {
  id: string;
  candidateId: string;
  applicationNo: string;
  candidateName: string;
  districtCode: string;
  centreCode: string;
  centreName: string;
  centreAddress: string;
  shiftCode: 'D1-S1' | 'D1-S2' | 'D2-S1';
  examDate: string;
  reportingTime: string;
  examTime: string;
  roomCode: string;
  seatNumber: string;
  preferenceRankUsed: number;
  assignedGroundFloor: boolean;
  assignedScribeRoom: boolean;
  status: AllocationStatus;
  failureReason?: string;
}

export interface DemoAllocationRun {
  id: string;
  runNumber: number;
  examCycle: string;
  algorithmVersion: string;
  snapshotHash: string;
  totalEligible: number;
  totalAllocated: number;
  totalWaitlisted: number;
  status: 'COMPLETED' | 'RUNNING';
  createdAt: string;
}

export interface DemoAdmitCard {
  id: string;
  candidateId: string;
  candidateName: string;
  applicationNo: string;
  registrationNo: string;
  admitCardNumber: string;
  rollNumber: string;
  version: number;
  photoVersion: number;
  qrToken: string;
  status: AdmitCardStatus;
  centreName: string;
  centreAddress: string;
  shiftLabel: string;
  examDate: string;
  reportingTime: string;
  roomSeat: string;
  reason?: string;
  generatedAt: string;
}

export interface DemoScanBatch {
  id: string;
  externalBatchId: string;
  sourceAgency: string;
  shiftCode: 'D1-S1' | 'D1-S2' | 'D2-S1';
  totalChunks: number;
  receivedChunks: number[];
  totalFiles: number;
  uploadedFiles: number;
  processedFiles: number;
  duplicateFiles: number;
  status: 'UPLOADING' | 'INTERRUPTED' | 'COMPLETED' | 'DUPLICATE_DETECTED';
  updatedAt: string;
}

export interface DemoReviewCase {
  id: string;
  answerSheetId: string;
  candidateId: string;
  candidateName: string;
  rollNumber: string;
  shiftCode: string;
  reasonCode: 'AMBIGUOUS_OCR_OUTPUT' | 'CORRUPTED_IMAGE' | 'MISSING_CANDIDATE_ID' | 'INVALID_QUESTION_COUNT';
  reasonDetails: string;
  originalResponses: Record<string, string | null>;
  correctedResponses?: Record<string, string | null>;
  status: ReviewStatus;
  reviewerNotes?: string;
  resolvedAt?: string;
  auditTrail: Array<{ action: string; actor: string; reason: string; at: string }>;
}

export interface DemoAnswerKeyRule {
  questionNo: number;
  section: string;
  acceptedOptions: string[];
  isDropped: boolean;
  dropReason?: string;
}

export interface DemoAnswerKeyVersion {
  id: string;
  versionNumber: number;
  stage: 'PROVISIONAL' | 'REVISED' | 'FINAL';
  paperCode: string;
  changeReason: string;
  publishedBy: string;
  publishedAt: string;
  rules: DemoAnswerKeyRule[];
}

export interface DemoObjection {
  id: string;
  objectionNo: string;
  candidateName: string;
  applicationNo: string;
  paperCode: string;
  questionNo: number;
  proposedOption: string;
  rationale: string;
  feeStatus: 'PAID' | 'REFUNDED' | 'PENDING';
  amount: number;
  status: ObjectionStatus;
  resolutionNotes?: string;
  updatedAt: string;
}

export interface DemoResultRevision {
  id: string;
  revisionNo: number;
  candidateId: string;
  candidateName: string;
  previousRaw: number;
  updatedRaw: number;
  previousNorm: number;
  updatedNorm: number;
  previousRank: number;
  updatedRank: number;
  reason: string;
  revisedBy: string;
  revisedAt: string;
}

export interface DemoNotification {
  id: string;
  candidateName: string;
  applicationNo: string;
  channel: 'SMS' | 'EMAIL' | 'WHATSAPP';
  template: string;
  resultRevision: number;
  status: DeliveryStatus;
  attempts: number;
  updatedAt: string;
}

export interface DemoDepartmentDelivery {
  id: string;
  departmentName: string;
  departmentCode: string;
  endpointStatus: 'HEALTHY' | 'DEGRADED';
  candidatesSent: number;
  acknowledged: number;
  pending: number;
  lastSyncedAt: string;
  status: DeliveryStatus;
}

export interface DemoDatabaseState {
  candidates: DemoCandidate[];
  payments: DemoPayment[];
  centres: DemoCentre[];
  allocations: DemoAllocation[];
  allocationRuns: DemoAllocationRun[];
  admitCards: DemoAdmitCard[];
  scanBatches: DemoScanBatch[];
  reviewCases: DemoReviewCase[];
  answerKeyVersions: DemoAnswerKeyVersion[];
  objections: DemoObjection[];
  publication: {
    status: 'SCHEDULED' | 'PUBLISHED';
    scheduledAtIst: string;
    publishedAtIst?: string;
    publicationVersion: number;
    readinessApproved: boolean;
  };
  resultRevisions: DemoResultRevision[];
  notifications: DemoNotification[];
  departments: DemoDepartmentDelivery[];
}

const STORAGE_KEY = 'parikshahub_demo_db_v1';

const SHIFT_META: Record<'D1-S1' | 'D1-S2' | 'D2-S1', { label: string; date: string; reporting: string; time: string }> = {
  'D1-S1': { label: 'Day 1 · Morning Shift', date: '2027-01-10', reporting: '08:00 AM', time: '09:00 AM – 11:30 AM' },
  'D1-S2': { label: 'Day 1 · Afternoon Shift', date: '2027-01-10', reporting: '01:00 PM', time: '02:00 PM – 04:30 PM' },
  'D2-S1': { label: 'Day 2 · Morning Shift', date: '2027-01-11', reporting: '08:00 AM', time: '09:00 AM – 11:30 AM' },
};

export function getShiftMeta(code: 'D1-S1' | 'D1-S2' | 'D2-S1') {
  return SHIFT_META[code];
}

function makeQrToken(seed: string, version: number) {
  return `qr_${seed.toLowerCase().replace(/[^a-z0-9]/g, '')}_v${version}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createInitialDemoDb(): DemoDatabaseState {
  const candidates: DemoCandidate[] = [
    { id: 'CAND-1001', registrationNo: 'REG-2026-1001', applicationNo: 'PH-2026-004182', fullName: 'Aarav Kulkarni', email: 'aarav.k@example.in', phone: '9820112233', dob: '1998-04-12', gender: 'MALE', category: 'GENERAL', city: 'Pune', state: 'Maharashtra', examCycle: 'CSE-2026', preferences: ['MH-PUN', 'MH-MUM', 'KA-BLR'], requiresGroundFloor: false, requiresScribe: false, feeWaived: false, feeAmount: 500, applicationStatus: 'APPROVED', submittedAt: '2026-12-01T09:10:00Z', photoVersion: 1, shiftCode: 'D1-S1', rawMarks: 118.25, correctAnswers: 122, wrongAnswers: 15, unanswered: 13 },
    { id: 'CAND-1002', registrationNo: 'REG-2026-1002', applicationNo: 'PH-2026-004183', fullName: 'Priya Nair', email: 'priya.n@example.in', phone: '9845011223', dob: '1997-08-21', gender: 'FEMALE', category: 'OBC_NCL', city: 'Bengaluru', state: 'Karnataka', examCycle: 'CSE-2026', preferences: ['KA-BLR', 'TN-MAA', 'TS-HYD'], requiresGroundFloor: true, requiresScribe: false, feeWaived: false, feeAmount: 500, applicationStatus: 'APPROVED', submittedAt: '2026-12-01T09:18:00Z', photoVersion: 1, shiftCode: 'D1-S1', rawMarks: 112.50, correctAnswers: 117, wrongAnswers: 18, unanswered: 15 },
    { id: 'CAND-1003', registrationNo: 'REG-2026-1003', applicationNo: 'PH-2026-004184', fullName: 'Rohan Deshmukh', email: 'rohan.d@example.in', phone: '9764011224', dob: '1999-01-15', gender: 'MALE', category: 'GENERAL', city: 'Hyderabad', state: 'Telangana', examCycle: 'CSE-2026', preferences: ['TS-HYD', 'MH-PUN', 'KA-BLR'], requiresGroundFloor: false, requiresScribe: false, feeWaived: false, feeAmount: 500, applicationStatus: 'PAYMENT_PENDING', submittedAt: '2026-12-01T09:24:00Z', photoVersion: 1, shiftCode: 'D1-S2', rawMarks: 109.75, correctAnswers: 114, wrongAnswers: 17, unanswered: 19 },
    { id: 'CAND-1004', registrationNo: 'REG-2026-1004', applicationNo: 'PH-2026-004185', fullName: 'Meera Iyer', email: 'meera.i@example.in', phone: '9444011225', dob: '1996-11-02', gender: 'FEMALE', category: 'EWS', city: 'Chennai', state: 'Tamil Nadu', examCycle: 'CSE-2026', preferences: ['TN-MAA', 'KA-BLR', 'TS-HYD'], requiresGroundFloor: false, requiresScribe: false, feeWaived: false, feeAmount: 500, applicationStatus: 'UNDER_REVIEW', submittedAt: '2026-12-01T09:30:00Z', photoVersion: 1, shiftCode: 'D1-S2', rawMarks: 115.00, correctAnswers: 119, wrongAnswers: 16, unanswered: 15 },
    { id: 'CAND-1005', registrationNo: 'REG-2026-1005', applicationNo: 'PH-2026-004186', fullName: 'Ananya Verma', email: 'ananya.v@example.in', phone: '9839011226', dob: '1999-05-14', gender: 'FEMALE', category: 'SC', city: 'Lucknow', state: 'Uttar Pradesh', examCycle: 'CSE-2026', preferences: ['UP-LKO', 'DL-NDL', 'MH-PUN'], requiresGroundFloor: true, requiresScribe: true, feeWaived: true, waiverCode: 'EXMPT-2026-SC', feeAmount: 0, applicationStatus: 'APPROVED', submittedAt: '2026-12-01T09:35:00Z', photoVersion: 2, shiftCode: 'D2-S1', rawMarks: 121.00, correctAnswers: 124, wrongAnswers: 12, unanswered: 14 },
    { id: 'CAND-1006', registrationNo: 'REG-2026-1006', applicationNo: 'PH-2026-004187', fullName: 'Kabir Sharma', email: 'kabir.s@example.in', phone: '9811011227', dob: '1997-02-28', gender: 'MALE', category: 'GENERAL', city: 'New Delhi', state: 'Delhi', examCycle: 'CSE-2026', preferences: ['DL-NDL', 'UP-LKO', 'MH-MUM'], requiresGroundFloor: false, requiresScribe: false, feeWaived: false, feeAmount: 500, applicationStatus: 'FLAGGED', submittedAt: '2026-12-01T09:42:00Z', photoVersion: 1, shiftCode: 'D2-S1', rawMarks: 104.50, correctAnswers: 110, wrongAnswers: 22, unanswered: 18 },
    { id: 'CAND-1007', registrationNo: 'REG-2026-1007', applicationNo: 'PH-2026-004188', fullName: 'Vikramjit Singh', email: 'vikram.s@example.in', phone: '9872011228', dob: '1995-07-09', gender: 'MALE', category: 'OBC_NCL', city: 'Mumbai', state: 'Maharashtra', examCycle: 'CSE-2026', preferences: ['MH-MUM', 'MH-PUN', 'DL-NDL'], requiresGroundFloor: false, requiresScribe: false, feeWaived: false, feeAmount: 500, applicationStatus: 'APPROVED', submittedAt: '2026-12-01T09:50:00Z', photoVersion: 1, shiftCode: 'D1-S1', rawMarks: 112.50, correctAnswers: 116, wrongAnswers: 14, unanswered: 20 },
    { id: 'CAND-1008', registrationNo: 'REG-2026-1008', applicationNo: 'PH-2026-004189', fullName: 'Sana Qureshi', email: 'sana.q@example.in', phone: '9866011229', dob: '1998-12-19', gender: 'FEMALE', category: 'ST', city: 'Hyderabad', state: 'Telangana', examCycle: 'CSE-2026', preferences: ['TS-HYD', 'TN-MAA', 'MH-PUN'], requiresGroundFloor: false, requiresScribe: false, feeWaived: true, waiverCode: 'EXMPT-2026-ST', feeAmount: 0, applicationStatus: 'APPROVED', submittedAt: '2026-12-01T10:02:00Z', photoVersion: 1, shiftCode: 'D1-S2', rawMarks: 119.50, correctAnswers: 122, wrongAnswers: 10, unanswered: 18 },
    { id: 'CAND-1009', registrationNo: 'REG-2026-1009', applicationNo: 'PH-2026-004190', fullName: 'Arjun Rao', email: 'arjun.r@example.in', phone: '9900011230', dob: '1997-03-04', gender: 'MALE', category: 'GENERAL', city: 'Bengaluru', state: 'Karnataka', examCycle: 'CSE-2026', preferences: ['KA-BLR', 'MH-PUN', 'TS-HYD'], requiresGroundFloor: true, requiresScribe: false, feeWaived: false, feeAmount: 500, applicationStatus: 'APPROVED', submittedAt: '2026-12-01T10:15:00Z', photoVersion: 1, shiftCode: 'D2-S1', rawMarks: 116.25, correctAnswers: 119, wrongAnswers: 11, unanswered: 20 },
  ];

  const payments: DemoPayment[] = [
    { id: 'PAY-1', applicationNo: 'PH-2026-004182', candidateId: 'CAND-1001', candidateName: 'Aarav Kulkarni', amount: 500, method: 'UPI', idempotencyKey: 'idem-ph-4182', gatewayOrderId: 'ord_8a112c9f', gatewayRef: 'TXN-UPI-78421', status: 'SUCCEEDED', updatedAt: '2026-12-01T09:12:00Z', transactions: [{ id: 't1', timestamp: '2026-12-01T09:11:00Z', event: 'PAYMENT_INITIATED', fromStatus: 'NONE', toStatus: 'INITIATED', gatewayRef: 'ord_8a112c9f' }, { id: 't2', timestamp: '2026-12-01T09:12:00Z', event: 'WEBHOOK_CONFIRMED', fromStatus: 'INITIATED', toStatus: 'SUCCEEDED', gatewayRef: 'TXN-UPI-78421' }] },
    { id: 'PAY-2', applicationNo: 'PH-2026-004183', candidateId: 'CAND-1002', candidateName: 'Priya Nair', amount: 500, method: 'NetBanking', idempotencyKey: 'idem-ph-4183', gatewayOrderId: 'ord_8a112d01', gatewayRef: 'TXN-NB-78422', status: 'SUCCEEDED', updatedAt: '2026-12-01T09:20:00Z', transactions: [{ id: 't3', timestamp: '2026-12-01T09:19:00Z', event: 'PAYMENT_INITIATED', fromStatus: 'NONE', toStatus: 'INITIATED', gatewayRef: 'ord_8a112d01' }, { id: 't4', timestamp: '2026-12-01T09:20:00Z', event: 'WEBHOOK_CONFIRMED', fromStatus: 'INITIATED', toStatus: 'SUCCEEDED', gatewayRef: 'TXN-NB-78422' }] },
    { id: 'PAY-3', applicationNo: 'PH-2026-004184', candidateId: 'CAND-1003', candidateName: 'Rohan Deshmukh', amount: 500, method: 'UPI', idempotencyKey: 'idem-ph-4184', gatewayOrderId: 'ord_8a112d44', gatewayRef: 'Awaiting callback', status: 'INITIATED', updatedAt: '2026-12-01T09:26:00Z', transactions: [{ id: 't5', timestamp: '2026-12-01T09:26:00Z', event: 'PAYMENT_INITIATED', fromStatus: 'NONE', toStatus: 'INITIATED', gatewayRef: 'ord_8a112d44' }] },
    { id: 'PAY-4', applicationNo: 'PH-2026-004185', candidateId: 'CAND-1004', candidateName: 'Meera Iyer', amount: 500, method: 'Card', idempotencyKey: 'idem-ph-4185', gatewayOrderId: 'ord_8a112e08', gatewayRef: 'TXN-CRD-78435', status: 'SUCCEEDED', updatedAt: '2026-12-01T09:32:00Z', transactions: [{ id: 't6', timestamp: '2026-12-01T09:31:00Z', event: 'PAYMENT_INITIATED', fromStatus: 'NONE', toStatus: 'INITIATED', gatewayRef: 'ord_8a112e08' }, { id: 't7', timestamp: '2026-12-01T09:32:00Z', event: 'WEBHOOK_CONFIRMED', fromStatus: 'INITIATED', toStatus: 'SUCCEEDED', gatewayRef: 'TXN-CRD-78435' }] },
    { id: 'PAY-5', applicationNo: 'PH-2026-004186', candidateId: 'CAND-1005', candidateName: 'Ananya Verma', amount: 0, method: 'Fee Waiver', idempotencyKey: 'waiver-ph-4186', gatewayOrderId: 'EXMPT-2026-SC', gatewayRef: 'Full Waiver Approved', status: 'WAIVED', updatedAt: '2026-12-01T09:35:00Z', transactions: [{ id: 't8', timestamp: '2026-12-01T09:35:00Z', event: 'FEE_WAIVER_APPROVED', fromStatus: 'NONE', toStatus: 'WAIVED', gatewayRef: 'EXMPT-2026-SC' }] },
    { id: 'PAY-6', applicationNo: 'PH-2026-004186', candidateId: 'CAND-1006', candidateName: 'Kabir Sharma', amount: 500, method: 'Card', idempotencyKey: 'idem-ph-4187', gatewayOrderId: 'ord_8a112f12', gatewayRef: 'TXN-ERR-78490', status: 'FAILED', updatedAt: '2026-12-01T09:44:00Z', transactions: [{ id: 't9', timestamp: '2026-12-01T09:43:00Z', event: 'PAYMENT_INITIATED', fromStatus: 'NONE', toStatus: 'INITIATED', gatewayRef: 'ord_8a112f12' }, { id: 't10', timestamp: '2026-12-01T09:44:00Z', event: 'WEBHOOK_FAILED', fromStatus: 'INITIATED', toStatus: 'FAILED', gatewayRef: 'BANK_TIMEOUT' }] },
    { id: 'PAY-7', applicationNo: 'PH-2026-004188', candidateId: 'CAND-1007', candidateName: 'Vikramjit Singh', amount: 500, method: 'UPI', idempotencyKey: 'idem-ph-4188', gatewayOrderId: 'ord_8a112f88', gatewayRef: 'TXN-UPI-78502', status: 'SUCCEEDED', updatedAt: '2026-12-01T09:52:00Z', transactions: [{ id: 't11', timestamp: '2026-12-01T09:52:00Z', event: 'WEBHOOK_CONFIRMED', fromStatus: 'INITIATED', toStatus: 'SUCCEEDED', gatewayRef: 'TXN-UPI-78502' }] },
    { id: 'PAY-8', applicationNo: 'PH-2026-004189', candidateId: 'CAND-1008', candidateName: 'Sana Qureshi', amount: 0, method: 'Fee Waiver', idempotencyKey: 'waiver-ph-4189', gatewayOrderId: 'EXMPT-2026-ST', gatewayRef: 'Full Waiver Approved', status: 'WAIVED', updatedAt: '2026-12-01T10:02:00Z', transactions: [{ id: 't12', timestamp: '2026-12-01T10:02:00Z', event: 'FEE_WAIVER_APPROVED', fromStatus: 'NONE', toStatus: 'WAIVED', gatewayRef: 'EXMPT-2026-ST' }] },
    { id: 'PAY-9', applicationNo: 'PH-2026-004190', candidateId: 'CAND-1009', candidateName: 'Arjun Rao', amount: 500, method: 'NetBanking', idempotencyKey: 'idem-ph-4190', gatewayOrderId: 'ord_8a113019', gatewayRef: 'TXN-NB-78540', status: 'SUCCEEDED', updatedAt: '2026-12-01T10:17:00Z', transactions: [{ id: 't13', timestamp: '2026-12-01T10:17:00Z', event: 'WEBHOOK_CONFIRMED', fromStatus: 'INITIATED', toStatus: 'SUCCEEDED', gatewayRef: 'TXN-NB-78540' }] },
  ];

  const centres: DemoCentre[] = [
    { id: 'CTR-1', code: 'PUN-014', name: 'Pune Central Examination Centre', districtCode: 'MH-PUN', districtName: 'Pune', state: 'Maharashtra', address: 'FC Road, Shivajinagar, Pune 411004', shiftCode: 'D1-S1', totalSeats: 700, allocatedSeats: 624, accessibleSeats: 90, allocatedAccessibleSeats: 48, scribeSeats: 30, allocatedScribeSeats: 12, hasGroundFloor: true, hasScribeRooms: true, readiness: 'READY' },
    { id: 'CTR-2', code: 'BLR-021', name: 'Bengaluru Civic Assessment Hall', districtCode: 'KA-BLR', districtName: 'Bengaluru Urban', state: 'Karnataka', address: 'MG Road, Shanthala Nagar, Bengaluru 560001', shiftCode: 'D1-S1', totalSeats: 540, allocatedSeats: 492, accessibleSeats: 75, allocatedAccessibleSeats: 41, scribeSeats: 25, allocatedScribeSeats: 10, hasGroundFloor: true, hasScribeRooms: true, readiness: 'READY' },
    { id: 'CTR-3', code: 'HYD-008', name: 'Hyderabad North Test Campus', districtCode: 'TS-HYD', districtName: 'Hyderabad', state: 'Telangana', address: 'Begumpet Main Rd, Hyderabad 500016', shiftCode: 'D1-S2', totalSeats: 600, allocatedSeats: 518, accessibleSeats: 60, allocatedAccessibleSeats: 32, scribeSeats: 20, allocatedScribeSeats: 8, hasGroundFloor: true, hasScribeRooms: true, readiness: 'READY' },
    { id: 'CTR-4', code: 'MAA-005', name: 'Chennai East Assessment Block', districtCode: 'TN-MAA', districtName: 'Chennai', state: 'Tamil Nadu', address: 'Anna Salai, Guindy, Chennai 600032', shiftCode: 'D1-S2', totalSeats: 560, allocatedSeats: 512, accessibleSeats: 65, allocatedAccessibleSeats: 29, scribeSeats: 20, allocatedScribeSeats: 7, hasGroundFloor: true, hasScribeRooms: true, readiness: 'CHECK' },
    { id: 'CTR-5', code: 'LKO-011', name: 'Lucknow State Examination Bhawan', districtCode: 'UP-LKO', districtName: 'Lucknow', state: 'Uttar Pradesh', address: 'Gomti Nagar, Lucknow 226010', shiftCode: 'D2-S1', totalSeats: 650, allocatedSeats: 580, accessibleSeats: 80, allocatedAccessibleSeats: 50, scribeSeats: 35, allocatedScribeSeats: 19, hasGroundFloor: true, hasScribeRooms: true, readiness: 'READY' },
    { id: 'CTR-6', code: 'NDL-003', name: 'New Delhi Institutional Complex', districtCode: 'DL-NDL', districtName: 'New Delhi', state: 'Delhi', address: 'Lodhi Road, New Delhi 110003', shiftCode: 'D2-S1', totalSeats: 480, allocatedSeats: 460, accessibleSeats: 50, allocatedAccessibleSeats: 38, scribeSeats: 20, allocatedScribeSeats: 14, hasGroundFloor: true, hasScribeRooms: true, readiness: 'ALERT' },
    { id: 'CTR-7', code: 'MUM-009', name: 'Mumbai Suburban University Annex', districtCode: 'MH-MUM', districtName: 'Mumbai Suburban', state: 'Maharashtra', address: 'Kalina Campus, Santacruz East, Mumbai 400098', shiftCode: 'D1-S1', totalSeats: 620, allocatedSeats: 545, accessibleSeats: 60, allocatedAccessibleSeats: 30, scribeSeats: 18, allocatedScribeSeats: 6, hasGroundFloor: true, hasScribeRooms: true, readiness: 'READY' },
  ];

  const allocations: DemoAllocation[] = [
    { id: 'AL-1', candidateId: 'CAND-1001', applicationNo: 'PH-2026-004182', candidateName: 'Aarav Kulkarni', districtCode: 'MH-PUN', centreCode: 'PUN-014', centreName: 'Pune Central Examination Centre', centreAddress: 'FC Road, Shivajinagar, Pune 411004', shiftCode: 'D1-S1', examDate: '2027-01-10', reportingTime: '08:00 AM', examTime: '09:00 AM – 11:30 AM', roomCode: 'RM-04', seatNumber: 'RM-04-S18', preferenceRankUsed: 1, assignedGroundFloor: false, assignedScribeRoom: false, status: 'ALLOCATED' },
    { id: 'AL-2', candidateId: 'CAND-1002', applicationNo: 'PH-2026-004183', candidateName: 'Priya Nair', districtCode: 'KA-BLR', centreCode: 'BLR-021', centreName: 'Bengaluru Civic Assessment Hall', centreAddress: 'MG Road, Shanthala Nagar, Bengaluru 560001', shiftCode: 'D1-S1', examDate: '2027-01-10', reportingTime: '08:00 AM', examTime: '09:00 AM – 11:30 AM', roomCode: 'GF-01', seatNumber: 'GF-01-S06', preferenceRankUsed: 1, assignedGroundFloor: true, assignedScribeRoom: false, status: 'ALLOCATED' },
    { id: 'AL-3', candidateId: 'CAND-1005', applicationNo: 'PH-2026-004186', candidateName: 'Ananya Verma', districtCode: 'UP-LKO', centreCode: 'LKO-011', centreName: 'Lucknow State Examination Bhawan', centreAddress: 'Gomti Nagar, Lucknow 226010', shiftCode: 'D2-S1', examDate: '2027-01-11', reportingTime: '08:00 AM', examTime: '09:00 AM – 11:30 AM', roomCode: 'SR-01', seatNumber: 'SR-01-S02', preferenceRankUsed: 1, assignedGroundFloor: true, assignedScribeRoom: true, status: 'ALLOCATED' },
    { id: 'AL-4', candidateId: 'CAND-1007', applicationNo: 'PH-2026-004188', candidateName: 'Vikramjit Singh', districtCode: 'MH-MUM', centreCode: 'MUM-009', centreName: 'Mumbai Suburban University Annex', centreAddress: 'Kalina Campus, Santacruz East, Mumbai 400098', shiftCode: 'D1-S1', examDate: '2027-01-10', reportingTime: '08:00 AM', examTime: '09:00 AM – 11:30 AM', roomCode: 'RM-07', seatNumber: 'RM-07-S11', preferenceRankUsed: 1, assignedGroundFloor: false, assignedScribeRoom: false, status: 'ALLOCATED' },
    { id: 'AL-5', candidateId: 'CAND-1008', applicationNo: 'PH-2026-004189', candidateName: 'Sana Qureshi', districtCode: 'TS-HYD', centreCode: 'HYD-008', centreName: 'Hyderabad North Test Campus', centreAddress: 'Begumpet Main Rd, Hyderabad 500016', shiftCode: 'D1-S2', examDate: '2027-01-10', reportingTime: '01:00 PM', examTime: '02:00 PM – 04:30 PM', roomCode: 'RM-02', seatNumber: 'RM-02-S09', preferenceRankUsed: 1, assignedGroundFloor: false, assignedScribeRoom: false, status: 'ALLOCATED' },
    { id: 'AL-6', candidateId: 'CAND-1009', applicationNo: 'PH-2026-004190', candidateName: 'Arjun Rao', districtCode: 'KA-BLR', centreCode: 'BLR-021', centreName: 'Bengaluru Civic Assessment Hall', centreAddress: 'MG Road, Shanthala Nagar, Bengaluru 560001', shiftCode: 'D2-S1', examDate: '2027-01-11', reportingTime: '08:00 AM', examTime: '09:00 AM – 11:30 AM', roomCode: 'GF-02', seatNumber: 'GF-02-S03', preferenceRankUsed: 1, assignedGroundFloor: true, assignedScribeRoom: false, status: 'ALLOCATED' },
  ];

  const allocationRuns: DemoAllocationRun[] = [
    { id: 'RUN-001', runNumber: 1, examCycle: 'CSE-2026', algorithmVersion: 'v2-deterministic-accessible', snapshotHash: 'a5575d533aeb9f22', totalEligible: 6, totalAllocated: 6, totalWaitlisted: 0, status: 'COMPLETED', createdAt: '2026-12-12T10:30:00Z' },
  ];

  const admitCards: DemoAdmitCard[] = [
    { id: 'AC-1', candidateId: 'CAND-1001', candidateName: 'Aarav Kulkarni', applicationNo: 'PH-2026-004182', registrationNo: 'REG-2026-1001', admitCardNumber: 'AC-CSE2026-1001-V1', rollNumber: 'RL-26-PUN-0418', version: 1, photoVersion: 1, qrToken: 'qr_cand1001_v1_valid01', status: 'GENERATED', centreName: 'Pune Central Examination Centre', centreAddress: 'FC Road, Shivajinagar, Pune 411004', shiftLabel: 'Day 1 · Morning Shift', examDate: '2027-01-10', reportingTime: '08:00 AM', roomSeat: 'RM-04 / RM-04-S18', generatedAt: '2026-12-13T08:15:00Z' },
    { id: 'AC-2', candidateId: 'CAND-1002', candidateName: 'Priya Nair', applicationNo: 'PH-2026-004183', registrationNo: 'REG-2026-1002', admitCardNumber: 'AC-CSE2026-1002-V1', rollNumber: 'RL-26-BLR-0106', version: 1, photoVersion: 1, qrToken: 'qr_cand1002_v1_valid02', status: 'GENERATED', centreName: 'Bengaluru Civic Assessment Hall', centreAddress: 'MG Road, Shanthala Nagar, Bengaluru 560001', shiftLabel: 'Day 1 · Morning Shift', examDate: '2027-01-10', reportingTime: '08:00 AM', roomSeat: 'GF-01 / GF-01-S06', generatedAt: '2026-12-13T08:18:00Z' },
    { id: 'AC-3-OLD', candidateId: 'CAND-1005', candidateName: 'Ananya Verma', applicationNo: 'PH-2026-004186', registrationNo: 'REG-2026-1005', admitCardNumber: 'AC-CSE2026-1005-V1', rollNumber: 'RL-26-LKO-0102', version: 1, photoVersion: 1, qrToken: 'qr_cand1005_v1_old99', status: 'REPLACED', centreName: 'Lucknow State Examination Bhawan', centreAddress: 'Gomti Nagar, Lucknow 226010', shiftLabel: 'Day 2 · Morning Shift', examDate: '2027-01-11', reportingTime: '08:00 AM', roomSeat: 'SR-01 / SR-01-S02', reason: 'Updated candidate photograph', generatedAt: '2026-12-13T08:20:00Z' },
    { id: 'AC-3', candidateId: 'CAND-1005', candidateName: 'Ananya Verma', applicationNo: 'PH-2026-004186', registrationNo: 'REG-2026-1005', admitCardNumber: 'AC-CSE2026-1005-V2', rollNumber: 'RL-26-LKO-0102-V2', version: 2, photoVersion: 2, qrToken: 'qr_cand1005_v2_valid03', status: 'GENERATED', centreName: 'Lucknow State Examination Bhawan', centreAddress: 'Gomti Nagar, Lucknow 226010', shiftLabel: 'Day 2 · Morning Shift', examDate: '2027-01-11', reportingTime: '08:00 AM', roomSeat: 'SR-01 / SR-01-S02', reason: 'High-priority reissue after photo update', generatedAt: '2026-12-14T11:05:00Z' },
    { id: 'AC-4', candidateId: 'CAND-1007', candidateName: 'Vikramjit Singh', applicationNo: 'PH-2026-004188', registrationNo: 'REG-2026-1007', admitCardNumber: 'AC-CSE2026-1007-V1', rollNumber: 'RL-26-MUM-0711', version: 1, photoVersion: 1, qrToken: 'qr_cand1007_v1_valid04', status: 'GENERATED', centreName: 'Mumbai Suburban University Annex', centreAddress: 'Kalina Campus, Santacruz East, Mumbai 400098', shiftLabel: 'Day 1 · Morning Shift', examDate: '2027-01-10', reportingTime: '08:00 AM', roomSeat: 'RM-07 / RM-07-S11', generatedAt: '2026-12-13T08:25:00Z' },
  ];

  const scanBatches: DemoScanBatch[] = [
    { id: 'SB-1', externalBatchId: 'HUB-PUN-2027-01', sourceAgency: 'WestZone Scanning Hub', shiftCode: 'D1-S1', totalChunks: 4, receivedChunks: [1, 2, 3, 4], totalFiles: 624, uploadedFiles: 624, processedFiles: 620, duplicateFiles: 2, status: 'COMPLETED', updatedAt: '2027-01-10T22:14:00Z' },
    { id: 'SB-2', externalBatchId: 'HUB-BLR-2027-02', sourceAgency: 'SouthZone OMR Services', shiftCode: 'D1-S1', totalChunks: 4, receivedChunks: [1, 2], totalFiles: 492, uploadedFiles: 248, processedFiles: 190, duplicateFiles: 0, status: 'INTERRUPTED', updatedAt: '2027-01-10T23:02:00Z' },
    { id: 'SB-3', externalBatchId: 'HUB-HYD-2027-03', sourceAgency: 'SouthZone OMR Services', shiftCode: 'D1-S2', totalChunks: 3, receivedChunks: [1, 2, 3], totalFiles: 518, uploadedFiles: 518, processedFiles: 516, duplicateFiles: 4, status: 'COMPLETED', updatedAt: '2027-01-11T01:40:00Z' },
    { id: 'SB-4', externalBatchId: 'HUB-PUN-2027-01-DUP', sourceAgency: 'WestZone Scanning Hub', shiftCode: 'D1-S1', totalChunks: 4, receivedChunks: [1, 2, 3, 4], totalFiles: 624, uploadedFiles: 624, processedFiles: 0, duplicateFiles: 624, status: 'DUPLICATE_DETECTED', updatedAt: '2027-01-11T02:10:00Z' },
  ];

  const reviewCases: DemoReviewCase[] = [
    { id: 'REV-1', answerSheetId: 'AS-8821', candidateId: 'CAND-1006', candidateName: 'Kabir Sharma', rollNumber: 'RL-26-NDL-0211', shiftCode: 'D2-S1', reasonCode: 'AMBIGUOUS_OCR_OUTPUT', reasonDetails: 'Confidence 61.5%: Double-marked bubble detected on Q18 and faint mark on Q42.', originalResponses: { '1': 'A', '2': 'C', '18': 'B/C', '42': null, '75': 'D' }, status: 'PENDING', auditTrail: [{ action: 'FLAGGED_BY_WORKER', actor: 'deterministic-mock-ocr-v1', reason: 'Low confidence below 85% threshold', at: '2027-01-11T03:12:00Z' }] },
    { id: 'REV-2', answerSheetId: 'AS-8894', candidateId: 'CAND-1004', candidateName: 'Meera Iyer', rollNumber: 'RL-26-MAA-0114', shiftCode: 'D1-S2', reasonCode: 'MISSING_CANDIDATE_ID', reasonDetails: 'Smudged barcode region on header; manual cross-check with centre attendance sheet required.', originalResponses: { '1': 'B', '2': 'A', '3': 'D', '4': 'C' }, status: 'PENDING', auditTrail: [{ action: 'FLAGGED_BY_WORKER', actor: 'deterministic-mock-ocr-v1', reason: 'Candidate identifier bubble incomplete', at: '2027-01-11T03:45:00Z' }] },
    { id: 'REV-3', answerSheetId: 'AS-8702', candidateId: 'CAND-1002', candidateName: 'Priya Nair', rollNumber: 'RL-26-BLR-0106', shiftCode: 'D1-S1', reasonCode: 'INVALID_QUESTION_COUNT', reasonDetails: 'Scanner returned 149 lines due to corner fold; verified Q150 manually.', originalResponses: { '1': 'A', '149': 'C', '150': null }, correctedResponses: { '1': 'A', '149': 'C', '150': 'B' }, status: 'CORRECTED', reviewerNotes: 'Verified corner fold against original image; Q150 clearly bubbled B.', resolvedAt: '2027-01-11T05:10:00Z', auditTrail: [{ action: 'FLAGGED_BY_WORKER', actor: 'deterministic-mock-ocr-v1', reason: 'Expected 150 questions, extracted 149', at: '2027-01-11T02:55:00Z' }, { action: 'CORRECT', actor: 'evaluation.officer@parikshahub.gov.in', reason: 'Verified Q150 from raw scan', at: '2027-01-11T05:10:00Z' }] },
  ];

  const answerKeyVersions: DemoAnswerKeyVersion[] = [
    {
      id: 'AKV-1',
      versionNumber: 1,
      stage: 'PROVISIONAL',
      paperCode: 'GS-PAPER-1',
      changeReason: 'Initial provisional answer key published after exam conclusion.',
      publishedBy: 'Controller of Examinations',
      publishedAt: '2027-01-12T10:00:00Z',
      rules: [
        { questionNo: 1, section: 'General Studies', acceptedOptions: ['A'], isDropped: false },
        { questionNo: 2, section: 'General Studies', acceptedOptions: ['B'], isDropped: false },
        { questionNo: 3, section: 'Reasoning', acceptedOptions: ['D'], isDropped: false },
        { questionNo: 4, section: 'Quantitative', acceptedOptions: ['C'], isDropped: false },
        { questionNo: 18, section: 'Physics', acceptedOptions: ['B'], isDropped: false },
        { questionNo: 42, section: 'Mathematics', acceptedOptions: ['A'], isDropped: false },
      ],
    },
    {
      id: 'AKV-2',
      versionNumber: 2,
      stage: 'FINAL',
      paperCode: 'GS-PAPER-1',
      changeReason: 'Expert committee upheld objection on Q18 (multi-correct B/C) and dropped Q42 (+1 to all).',
      publishedBy: 'Expert Review Board',
      publishedAt: '2027-01-15T16:30:00Z',
      rules: [
        { questionNo: 1, section: 'General Studies', acceptedOptions: ['A'], isDropped: false },
        { questionNo: 2, section: 'General Studies', acceptedOptions: ['B', 'C'], isDropped: false },
        { questionNo: 3, section: 'Reasoning', acceptedOptions: ['D'], isDropped: false },
        { questionNo: 4, section: 'Quantitative', acceptedOptions: ['C'], isDropped: false },
        { questionNo: 18, section: 'Physics', acceptedOptions: ['B', 'C'], isDropped: false },
        { questionNo: 42, section: 'Mathematics', acceptedOptions: [], isDropped: true, dropReason: 'Ambiguous wording in question stem' },
      ],
    },
  ];

  const objections: DemoObjection[] = [
    { id: 'OBJ-1', objectionNo: 'OBJ-2027-00421', candidateName: 'Aarav Kulkarni', applicationNo: 'PH-2026-004182', paperCode: 'GS-PAPER-1', questionNo: 18, proposedOption: 'C', rationale: 'Both option B and option C satisfy the textbook equation under standard conditions.', feeStatus: 'REFUNDED', amount: 100, status: 'ACCEPTED', resolutionNotes: 'Upheld by Physics committee. Updated in Answer Key v2.', updatedAt: '2027-01-15T14:20:00Z' },
    { id: 'OBJ-2', objectionNo: 'OBJ-2027-00422', candidateName: 'Priya Nair', applicationNo: 'PH-2026-004183', paperCode: 'GS-PAPER-1', questionNo: 42, proposedOption: 'DROP', rationale: 'Missing boundary constraint makes integral ambiguous.', feeStatus: 'REFUNDED', amount: 100, status: 'ACCEPTED', resolutionNotes: 'Question dropped (+1 awarded to all candidates).', updatedAt: '2027-01-15T15:00:00Z' },
    { id: 'OBJ-3', objectionNo: 'OBJ-2027-00423', candidateName: 'Kabir Sharma', applicationNo: 'PH-2026-004187', paperCode: 'GS-PAPER-1', questionNo: 7, proposedOption: 'A', rationale: 'Alternative historical source mentions option A.', feeStatus: 'PAID', amount: 100, status: 'UNDER_REVIEW', updatedAt: '2027-01-15T11:40:00Z' },
    { id: 'OBJ-4', objectionNo: 'OBJ-2027-00424', candidateName: 'Sana Qureshi', applicationNo: 'PH-2026-004189', paperCode: 'GS-PAPER-1', questionNo: 31, proposedOption: 'D', rationale: 'Unit conversion ambiguity in chemistry question.', feeStatus: 'PAID', amount: 100, status: 'OPEN', updatedAt: '2027-01-15T12:05:00Z' },
    { id: 'OBJ-5', objectionNo: 'OBJ-2027-00425', candidateName: 'Arjun Rao', applicationNo: 'PH-2026-004190', paperCode: 'GS-PAPER-1', questionNo: 11, proposedOption: 'B', rationale: 'Disputed polity interpretation.', feeStatus: 'PAID', amount: 100, status: 'REJECTED', resolutionNotes: 'Constitutional article explicitly supports option C.', updatedAt: '2027-01-14T18:10:00Z' },
  ];

  const resultRevisions: DemoResultRevision[] = [
    { id: 'RREV-1', revisionNo: 2, candidateId: 'CAND-1001', candidateName: 'Aarav Kulkarni', previousRaw: 117.25, updatedRaw: 118.25, previousNorm: 117.80, updatedNorm: 118.62, previousRank: 4, updatedRank: 3, reason: 'Answer Key v2 dropped Q42 (+1 mark awarded to all candidates)', revisedBy: 'Controller of Examinations', revisedAt: '2027-01-16T09:00:00Z' },
    { id: 'RREV-2', revisionNo: 2, candidateId: 'CAND-1002', candidateName: 'Priya Nair', previousRaw: 111.50, updatedRaw: 112.50, previousNorm: 111.95, updatedNorm: 112.88, previousRank: 7, updatedRank: 6, reason: 'Manual review verified Q150 corner fold + Q42 dropped', revisedBy: 'Evaluation Officer', revisedAt: '2027-01-16T09:15:00Z' },
  ];

  const notifications: DemoNotification[] = [
    { id: 'NOT-1', candidateName: 'Aarav Kulkarni', applicationNo: 'PH-2026-004182', channel: 'EMAIL', template: 'ADMIT_CARD_READY', resultRevision: 1, status: 'DELIVERED', attempts: 1, updatedAt: '2026-12-13T08:16:00Z' },
    { id: 'NOT-2', candidateName: 'Priya Nair', applicationNo: 'PH-2026-004183', channel: 'SMS', template: 'ADMIT_CARD_READY', resultRevision: 1, status: 'DELIVERED', attempts: 1, updatedAt: '2026-12-13T08:19:00Z' },
    { id: 'NOT-3', candidateName: 'Ananya Verma', applicationNo: 'PH-2026-004186', channel: 'WHATSAPP', template: 'ADMIT_CARD_REISSUED_V2', resultRevision: 2, status: 'DELIVERED', attempts: 1, updatedAt: '2026-12-14T11:06:00Z' },
    { id: 'NOT-4', candidateName: 'Rohan Deshmukh', applicationNo: 'PH-2026-004184', channel: 'SMS', template: 'PAYMENT_REMINDER', resultRevision: 0, status: 'RETRY_PENDING', attempts: 2, updatedAt: '2026-12-14T12:30:00Z' },
    { id: 'NOT-5', candidateName: 'Kabir Sharma', applicationNo: 'PH-2026-004187', channel: 'EMAIL', template: 'APPLICATION_FLAGGED', resultRevision: 0, status: 'FAILED', attempts: 3, updatedAt: '2026-12-14T13:10:00Z' },
    { id: 'NOT-6', candidateName: 'Sana Qureshi', applicationNo: 'PH-2026-004189', channel: 'EMAIL', template: 'RESULT_PUBLISHED', resultRevision: 2, status: 'QUEUED', attempts: 0, updatedAt: '2027-01-16T09:30:00Z' },
  ];

  const departments: DemoDepartmentDelivery[] = [
    { id: 'DEP-1', departmentName: 'Revenue Department', departmentCode: 'REV-MH', endpointStatus: 'HEALTHY', candidatesSent: 420, acknowledged: 420, pending: 0, lastSyncedAt: '2027-01-16T09:40:00Z', status: 'DELIVERED' },
    { id: 'DEP-2', departmentName: 'Public Works Department', departmentCode: 'PWD-KA', endpointStatus: 'DEGRADED', candidatesSent: 310, acknowledged: 298, pending: 12, lastSyncedAt: '2027-01-16T09:22:00Z', status: 'RETRY_PENDING' },
    { id: 'DEP-3', departmentName: 'Education Department', departmentCode: 'EDU-TS', endpointStatus: 'HEALTHY', candidatesSent: 280, acknowledged: 280, pending: 0, lastSyncedAt: '2027-01-16T09:38:00Z', status: 'DELIVERED' },
    { id: 'DEP-4', departmentName: 'Finance & Audit Directorate', departmentCode: 'FIN-DL', endpointStatus: 'HEALTHY', candidatesSent: 195, acknowledged: 195, pending: 0, lastSyncedAt: '2027-01-16T09:35:00Z', status: 'DELIVERED' },
  ];

  return computeNormalisedAndRanked({
    candidates,
    payments,
    centres,
    allocations,
    allocationRuns,
    admitCards,
    scanBatches,
    reviewCases,
    answerKeyVersions,
    objections,
    publication: {
      status: 'SCHEDULED',
      scheduledAtIst: '2027-01-20 06:00 PM IST',
      publicationVersion: 2,
      readinessApproved: true,
    },
    resultRevisions,
    notifications,
    departments,
  });
}

/** Deterministic population z-score normalisation + tie-breaking rank computation. */
export function computeNormalisedAndRanked(state: DemoDatabaseState): DemoDatabaseState {
  const allMarks = state.candidates.map((c) => c.rawMarks);
  const overallMean = allMarks.reduce((a, b) => a + b, 0) / Math.max(1, allMarks.length);
  const overallStd = Math.sqrt(
    allMarks.reduce((a, b) => a + (b - overallMean) ** 2, 0) / Math.max(1, allMarks.length)
  );

  const shiftStats = new Map<string, { mean: number; std: number }>();
  for (const shift of ['D1-S1', 'D1-S2', 'D2-S1']) {
    const vals = state.candidates.filter((c) => c.shiftCode === shift).map((c) => c.rawMarks);
    if (vals.length === 0) continue;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const std = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length);
    shiftStats.set(shift, { mean, std });
  }

  const withNorm = state.candidates.map((c) => {
    const st = shiftStats.get(c.shiftCode) ?? { mean: overallMean, std: overallStd };
    const norm =
      st.std === 0 ? overallMean : ((c.rawMarks - st.mean) / st.std) * overallStd + overallMean;
    return {
      ...c,
      normalisedMarks: Math.round(norm * 100) / 100,
    };
  });

  const sorted = [...withNorm].sort((a, b) => {
    if ((b.normalisedMarks ?? 0) !== (a.normalisedMarks ?? 0)) {
      return (b.normalisedMarks ?? 0) - (a.normalisedMarks ?? 0);
    }
    if (a.wrongAnswers !== b.wrongAnswers) {
      return a.wrongAnswers - b.wrongAnswers;
    }
    return a.dob.localeCompare(b.dob);
  });

  const rankById = new Map(sorted.map((c, idx) => [c.id, idx + 1]));
  return {
    ...state,
    candidates: withNorm.map((c) => ({ ...c, rank: rankById.get(c.id) ?? 1 })),
  };
}

interface DemoDbContextValue {
  db: DemoDatabaseState;
  resetDemoDb: () => void;
  registerDemoCandidate: (input: {
    fullName: string;
    email: string;
    phone: string;
    dob: string;
    gender: 'FEMALE' | 'MALE' | 'OTHER';
    category: 'GENERAL' | 'OBC_NCL' | 'SC' | 'ST' | 'EWS';
    city: string;
    state: string;
    examCycle: string;
    preferences: [string, string, string];
    requiresGroundFloor: boolean;
    requiresScribe: boolean;
    feeWaived: boolean;
    waiverCode?: string;
  }) => DemoCandidate;
  updateApplicationStatus: (candidateId: string, status: ApplicationStatus) => void;
  simulatePaymentWebhook: (paymentId: string, outcome: 'SUCCEEDED' | 'FAILED') => string;
  addDemoCentre: (input: Omit<DemoCentre, 'id' | 'allocatedSeats' | 'allocatedAccessibleSeats' | 'allocatedScribeSeats'>) => void;
  toggleCentreReadiness: (centreId: string) => void;
  runDemoAllocation: () => DemoAllocationRun;
  reissueDemoAdmitCard: (candidateId: string, reason: string) => DemoAdmitCard | null;
  resumeDemoScanBatch: (batchId: string) => void;
  resolveDemoReview: (reviewId: string, action: 'APPROVE' | 'REJECT' | 'CORRECT', reason: string, corrected?: Record<string, string | null>) => void;
  publishRevisedAnswerKey: (changeReason: string, dropQ3: boolean) => DemoAnswerKeyVersion;
  updateDemoObjection: (objectionId: string, status: ObjectionStatus, notes: string) => void;
  togglePublicationStatus: (action: 'PUBLISH' | 'SCHEDULE', scheduledAtIst?: string) => void;
  retryDemoNotification: (notificationId: string) => void;
  retryDepartmentDelivery: (deptId: string) => void;
}

const DemoDbContext = createContext<DemoDbContextValue | null>(null);

function loadPersistedDb(): DemoDatabaseState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoDatabaseState;
    }
  } catch {
    // Ignore storage errors and return fresh seed
  }
  return createInitialDemoDb();
}

export function DemoDbProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DemoDatabaseState>(() => loadPersistedDb());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }
  }, [db]);

  const resetDemoDb = () => {
    const fresh = createInitialDemoDb();
    setDb(fresh);
  };

  const registerDemoCandidate: DemoDbContextValue['registerDemoCandidate'] = (input) => {
    const num = 1000 + db.candidates.length + 1;
    const appSeq = 4180 + db.candidates.length + 1;
    const candidate: DemoCandidate = {
      id: `CAND-${num}`,
      registrationNo: `REG-2026-${num}`,
      applicationNo: `PH-2026-00${appSeq}`,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      dob: input.dob,
      gender: input.gender,
      category: input.category,
      city: input.city,
      state: input.state,
      examCycle: input.examCycle,
      preferences: input.preferences,
      requiresGroundFloor: input.requiresGroundFloor,
      requiresScribe: input.requiresScribe,
      feeWaived: input.feeWaived,
      waiverCode: input.waiverCode,
      feeAmount: input.feeWaived ? 0 : 500,
      applicationStatus: input.feeWaived ? 'APPROVED' : 'PAYMENT_PENDING',
      submittedAt: new Date().toISOString(),
      photoVersion: 1,
      shiftCode: (['D1-S1', 'D1-S2', 'D2-S1'] as const)[db.candidates.length % 3]!,
      rawMarks: 110 + (db.candidates.length % 12),
      correctAnswers: 114 + (db.candidates.length % 10),
      wrongAnswers: 14,
      unanswered: 22 - (db.candidates.length % 10),
    };

    const payment: DemoPayment = {
      id: `PAY-${db.payments.length + 1}`,
      applicationNo: candidate.applicationNo,
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      amount: candidate.feeAmount,
      method: input.feeWaived ? 'Fee Waiver' : 'UPI',
      idempotencyKey: `idem-${candidate.applicationNo.toLowerCase()}`,
      gatewayOrderId: input.feeWaived ? (input.waiverCode ?? 'WAIVER-2026') : `ord_${Math.random().toString(16).slice(2, 10)}`,
      gatewayRef: input.feeWaived ? 'Full Waiver Approved' : 'Awaiting callback',
      status: input.feeWaived ? 'WAIVED' : 'INITIATED',
      updatedAt: new Date().toISOString(),
      transactions: [
        {
          id: `t-${Date.now()}`,
          timestamp: new Date().toISOString(),
          event: input.feeWaived ? 'FEE_WAIVER_APPROVED' : 'PAYMENT_INITIATED',
          fromStatus: 'NONE',
          toStatus: input.feeWaived ? 'WAIVED' : 'INITIATED',
          gatewayRef: input.feeWaived ? (input.waiverCode ?? 'WAIVER') : 'UPI_INIT',
        },
      ],
    };

    setDb((prev) =>
      computeNormalisedAndRanked({
        ...prev,
        candidates: [candidate, ...prev.candidates],
        payments: [payment, ...prev.payments],
      })
    );
    return candidate;
  };

  const updateApplicationStatus = (candidateId: string, status: ApplicationStatus) => {
    setDb((prev) => ({
      ...prev,
      candidates: prev.candidates.map((c) => (c.id === candidateId ? { ...c, applicationStatus: status } : c)),
    }));
  };

  const simulatePaymentWebhook = (paymentId: string, outcome: 'SUCCEEDED' | 'FAILED') => {
    const target = db.payments.find((p) => p.id === paymentId);
    if (!target) return 'Payment not found';
    if (target.status === 'SUCCEEDED' || target.status === 'WAIVED') {
      return `Duplicate callback ignored — ${target.applicationNo} is already ${target.status}.`;
    }
    const now = new Date().toISOString();
    const ref = outcome === 'SUCCEEDED' ? `TXN-UPI-${Math.floor(10000 + Math.random() * 89999)}` : 'BANK_DECLINED';

    setDb((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              status: outcome,
              gatewayRef: ref,
              updatedAt: now,
              transactions: [
                ...p.transactions,
                {
                  id: `txn-${Date.now()}`,
                  timestamp: now,
                  event: outcome === 'SUCCEEDED' ? 'WEBHOOK_CONFIRMED' : 'WEBHOOK_FAILED',
                  fromStatus: p.status,
                  toStatus: outcome,
                  gatewayRef: ref,
                },
              ],
            }
          : p
      ),
      candidates:
        outcome === 'SUCCEEDED'
          ? prev.candidates.map((c) =>
              c.id === target.candidateId ? { ...c, applicationStatus: 'APPROVED' } : c
            )
          : prev.candidates,
    }));
    return `Webhook ${outcome} applied for ${target.applicationNo} (${ref}).`;
  };

  const addDemoCentre: DemoDbContextValue['addDemoCentre'] = (input) => {
    setDb((prev) => ({
      ...prev,
      centres: [
        {
          ...input,
          id: `CTR-${prev.centres.length + 1}`,
          allocatedSeats: 0,
          allocatedAccessibleSeats: 0,
          allocatedScribeSeats: 0,
        },
        ...prev.centres,
      ],
    }));
  };

  const toggleCentreReadiness = (centreId: string) => {
    const nextMap: Record<DemoCentre['readiness'], DemoCentre['readiness']> = {
      READY: 'CHECK',
      CHECK: 'ALERT',
      ALERT: 'READY',
    };
    setDb((prev) => ({
      ...prev,
      centres: prev.centres.map((c) =>
        c.id === centreId ? { ...c, readiness: nextMap[c.readiness] } : c
      ),
    }));
  };

  const runDemoAllocation = () => {
    const eligible = db.candidates.filter((c) => c.applicationStatus === 'APPROVED');
    const alreadyAllocated = new Set(db.allocations.filter((a) => a.status === 'ALLOCATED').map((a) => a.candidateId));
    const newAllocations: DemoAllocation[] = [];
    const newCards: DemoAdmitCard[] = [];
    let waitlisted = 0;

    for (const cand of eligible) {
      if (alreadyAllocated.has(cand.id)) continue;
      const matchedCentre =
        db.centres.find((ctr) => cand.preferences.includes(ctr.districtCode) && ctr.allocatedSeats < ctr.totalSeats) ??
        db.centres[0];

      if (!matchedCentre) {
        waitlisted += 1;
        continue;
      }

      const prefRank = Math.max(1, cand.preferences.indexOf(matchedCentre.districtCode) + 1);
      const shiftInfo = getShiftMeta(matchedCentre.shiftCode);
      const room = cand.requiresScribe ? 'SR-02' : cand.requiresGroundFloor ? 'GF-03' : 'RM-09';
      const seat = `${room}-S${String(Math.floor(1 + Math.random() * 28)).padStart(2, '0')}`;

      const alloc: DemoAllocation = {
        id: `AL-${Date.now()}-${cand.id}`,
        candidateId: cand.id,
        applicationNo: cand.applicationNo,
        candidateName: cand.fullName,
        districtCode: matchedCentre.districtCode,
        centreCode: matchedCentre.code,
        centreName: matchedCentre.name,
        centreAddress: matchedCentre.address,
        shiftCode: matchedCentre.shiftCode,
        examDate: shiftInfo.date,
        reportingTime: shiftInfo.reporting,
        examTime: shiftInfo.time,
        roomCode: room,
        seatNumber: seat,
        preferenceRankUsed: prefRank,
        assignedGroundFloor: cand.requiresGroundFloor,
        assignedScribeRoom: cand.requiresScribe,
        status: 'ALLOCATED',
      };
      newAllocations.push(alloc);

      newCards.push({
        id: `AC-${Date.now()}-${cand.id}`,
        candidateId: cand.id,
        candidateName: cand.fullName,
        applicationNo: cand.applicationNo,
        registrationNo: cand.registrationNo,
        admitCardNumber: `AC-CSE2026-${cand.id.replace('CAND-', '')}-V1`,
        rollNumber: `RL-26-${matchedCentre.code.split('-')[0]}-${cand.id.replace('CAND-', '')}`,
        version: 1,
        photoVersion: cand.photoVersion,
        qrToken: makeQrToken(cand.id, 1),
        status: 'GENERATED',
        centreName: matchedCentre.name,
        centreAddress: matchedCentre.address,
        shiftLabel: shiftInfo.label,
        examDate: shiftInfo.date,
        reportingTime: shiftInfo.reporting,
        roomSeat: `${room} / ${seat}`,
        generatedAt: new Date().toISOString(),
      });
    }

    const run: DemoAllocationRun = {
      id: `RUN-00${db.allocationRuns.length + 1}`,
      runNumber: db.allocationRuns.length + 1,
      examCycle: 'CSE-2026',
      algorithmVersion: 'v2-deterministic-accessible',
      snapshotHash: Math.random().toString(16).slice(2, 18),
      totalEligible: eligible.length,
      totalAllocated: db.allocations.filter((a) => a.status === 'ALLOCATED').length + newAllocations.length,
      totalWaitlisted: waitlisted,
      status: 'COMPLETED',
      createdAt: new Date().toISOString(),
    };

    setDb((prev) => ({
      ...prev,
      allocations: [...newAllocations, ...prev.allocations],
      admitCards: [...newCards, ...prev.admitCards],
      allocationRuns: [run, ...prev.allocationRuns],
    }));

    return run;
  };

  const reissueDemoAdmitCard = (candidateId: string, reason: string) => {
    const active = db.admitCards.find((c) => c.candidateId === candidateId && c.status === 'GENERATED');
    if (!active) return null;
    const nextVersion = active.version + 1;
    const newCard: DemoAdmitCard = {
      ...active,
      id: `AC-${Date.now()}`,
      version: nextVersion,
      photoVersion: active.photoVersion + 1,
      admitCardNumber: `${active.admitCardNumber.replace(/-V\d+$/, '')}-V${nextVersion}`,
      rollNumber: `${active.rollNumber.replace(/-V\d+$/, '')}-V${nextVersion}`,
      qrToken: makeQrToken(candidateId, nextVersion),
      status: 'GENERATED',
      reason,
      generatedAt: new Date().toISOString(),
    };

    setDb((prev) => ({
      ...prev,
      admitCards: [
        newCard,
        ...prev.admitCards.map((c) =>
          c.id === active.id ? { ...c, status: 'REPLACED' as const, reason } : c
        ),
      ],
      candidates: prev.candidates.map((c) =>
        c.id === candidateId ? { ...c, photoVersion: c.photoVersion + 1 } : c
      ),
    }));
    return newCard;
  };

  const resumeDemoScanBatch = (batchId: string) => {
    setDb((prev) => ({
      ...prev,
      scanBatches: prev.scanBatches.map((b) =>
        b.id === batchId
          ? {
              ...b,
              receivedChunks: Array.from({ length: b.totalChunks }, (_, i) => i + 1),
              uploadedFiles: b.totalFiles,
              processedFiles: b.totalFiles,
              status: 'COMPLETED',
              updatedAt: new Date().toISOString(),
            }
          : b
      ),
    }));
  };

  const resolveDemoReview: DemoDbContextValue['resolveDemoReview'] = (reviewId, action, reason, corrected) => {
    const now = new Date().toISOString();
    const statusMap: Record<'APPROVE' | 'REJECT' | 'CORRECT', ReviewStatus> = {
      APPROVE: 'APPROVED',
      REJECT: 'REJECTED',
      CORRECT: 'CORRECTED',
    };
    setDb((prev) => ({
      ...prev,
      reviewCases: prev.reviewCases.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              status: statusMap[action],
              reviewerNotes: reason,
              correctedResponses: corrected ?? r.correctedResponses,
              resolvedAt: now,
              auditTrail: [
                ...r.auditTrail,
                { action, actor: 'Controller Preview', reason, at: now },
              ],
            }
          : r
      ),
    }));
  };

  const publishRevisedAnswerKey = (changeReason: string, dropQ3: boolean) => {
    const latest = db.answerKeyVersions[db.answerKeyVersions.length - 1]!;
    const newVer: DemoAnswerKeyVersion = {
      id: `AKV-${latest.versionNumber + 1}`,
      versionNumber: latest.versionNumber + 1,
      stage: 'REVISED',
      paperCode: latest.paperCode,
      changeReason,
      publishedBy: 'Controller Preview',
      publishedAt: new Date().toISOString(),
      rules: latest.rules.map((rule) =>
        dropQ3 && rule.questionNo === 3
          ? { ...rule, isDropped: true, acceptedOptions: [], dropReason: changeReason }
          : rule
      ),
    };

    setDb((prev) => {
      const bumpedCandidates = prev.candidates.map((c) => ({
        ...c,
        rawMarks: Math.round((c.rawMarks + (dropQ3 ? 1 : 0)) * 100) / 100,
      }));
      const recomputed = computeNormalisedAndRanked({
        ...prev,
        candidates: bumpedCandidates,
        answerKeyVersions: [...prev.answerKeyVersions, newVer],
      });
      const sample = recomputed.candidates[0]!;
      return {
        ...recomputed,
        resultRevisions: [
          {
            id: `RREV-${prev.resultRevisions.length + 1}`,
            revisionNo: newVer.versionNumber,
            candidateId: sample.id,
            candidateName: sample.fullName,
            previousRaw: prev.candidates[0]!.rawMarks,
            updatedRaw: sample.rawMarks,
            previousNorm: prev.candidates[0]!.normalisedMarks ?? 0,
            updatedNorm: sample.normalisedMarks ?? 0,
            previousRank: prev.candidates[0]!.rank ?? 1,
            updatedRank: sample.rank ?? 1,
            reason: changeReason,
            revisedBy: 'Controller Preview',
            revisedAt: new Date().toISOString(),
          },
          ...prev.resultRevisions,
        ],
      };
    });
    return newVer;
  };

  const updateDemoObjection = (objectionId: string, status: ObjectionStatus, notes: string) => {
    setDb((prev) => ({
      ...prev,
      objections: prev.objections.map((o) =>
        o.id === objectionId
          ? {
              ...o,
              status,
              feeStatus: status === 'ACCEPTED' ? 'REFUNDED' : o.feeStatus,
              resolutionNotes: notes,
              updatedAt: new Date().toISOString(),
            }
          : o
      ),
    }));
  };

  const togglePublicationStatus = (action: 'PUBLISH' | 'SCHEDULE', scheduledAtIst?: string) => {
    setDb((prev) => ({
      ...prev,
      publication: {
        ...prev.publication,
        status: action === 'PUBLISH' ? 'PUBLISHED' : 'SCHEDULED',
        scheduledAtIst: scheduledAtIst ?? prev.publication.scheduledAtIst,
        publishedAtIst: action === 'PUBLISH' ? new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST' : undefined,
      },
    }));
  };

  const retryDemoNotification = (notificationId: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId
          ? { ...n, status: 'DELIVERED', attempts: n.attempts + 1, updatedAt: new Date().toISOString() }
          : n
      ),
    }));
  };

  const retryDepartmentDelivery = (deptId: string) => {
    setDb((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.id === deptId
          ? {
              ...d,
              endpointStatus: 'HEALTHY',
              acknowledged: d.candidatesSent,
              pending: 0,
              status: 'DELIVERED',
              lastSyncedAt: new Date().toISOString(),
            }
          : d
      ),
    }));
  };

  return (
    <DemoDbContext.Provider
      value={{
        db,
        resetDemoDb,
        registerDemoCandidate,
        updateApplicationStatus,
        simulatePaymentWebhook,
        addDemoCentre,
        toggleCentreReadiness,
        runDemoAllocation,
        reissueDemoAdmitCard,
        resumeDemoScanBatch,
        resolveDemoReview,
        publishRevisedAnswerKey,
        updateDemoObjection,
        togglePublicationStatus,
        retryDemoNotification,
        retryDepartmentDelivery,
      }}
    >
      {children}
    </DemoDbContext.Provider>
  );
}

export function useDemoDb(): DemoDbContextValue {
  const ctx = useContext(DemoDbContext);
  if (!ctx) {
    throw new Error('useDemoDb must be used inside DemoDbProvider');
  }
  return ctx;
}

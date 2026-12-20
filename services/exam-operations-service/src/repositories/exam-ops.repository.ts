import type {
  AllocationCandidateInput,
  AllocationCentreShiftInput,
  AllocationOutcomeStatus,
  DomainEvent,
} from '@parikshahub/shared';

export type AllocationRunStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'ROLLED_BACK';

export type AdmitCardStatus =
  | 'PENDING'
  | 'GENERATING'
  | 'GENERATED'
  | 'FAILED'
  | 'REPLACED'
  | 'INVALID'
  | 'REVOKED';

export type AdmitCardJobPriority = 'NORMAL' | 'HIGH_PRIORITY_REISSUE';

export type BatchJobStatus = 'QUEUED' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'FAILED';

export interface CandidateReqRecord extends AllocationCandidateInput {
  id: string;
  candidateName: string;
  registrationNo: string;
  photoVersion: number;
  photoObjectKey: string | null;
}

export interface AllocationRunRecord {
  id: string;
  examCycleCode: string;
  runNumber: number;
  algorithmVersion: string;
  deterministicSeed: string;
  inputSnapshotHash: string;
  status: AllocationRunStatus;
  totalRequested: number;
  totalAllocated: number;
  totalWaitlisted: number;
  totalUnallocated: number;
  startedAt: Date | null;
  completedAt: Date | null;
  errorMessage: string | null;
  createdAt: Date;
}

export interface SeatAllocationRecord {
  id: string;
  examCycleCode: string;
  runId: string;
  applicationId: string;
  candidateId: string;
  centreId: string | null;
  centreCode: string | null;
  centreName: string | null;
  centreAddress: string | null;
  districtCode: string | null;
  shiftId: string | null;
  shiftCode: string | null;
  shiftLabel: string | null;
  examDate: string | null;
  reportingTime: string | null;
  examTime: string | null;
  roomCode: string | null;
  seatNumber: string | null;
  assignedGroundFloor: boolean;
  assignedScribeRoom: boolean;
  preferenceRankUsed: number | null;
  status: AllocationOutcomeStatus;
  failureReason: string | null;
  reallocationReason: string | null;
  allocatedAt: Date;
  releasedAt: Date | null;
}

export interface AdmitCardRevisionRecord {
  id: string;
  admitCardId: string;
  version: number;
  storageBucket: string;
  storageObjectKey: string;
  checksumSha256: string;
  photoVersion: number;
  qrToken: string;
  status: AdmitCardStatus;
  changeReason: string | null;
  issuedAt: Date;
}

export interface AdmitCardRecord {
  id: string;
  allocationId: string;
  candidateId: string;
  admitCardNumber: string;
  rollNumber: string;
  currentVersion: number;
  qrToken: string;
  qrVerifiedAt: Date | null;
  status: AdmitCardStatus;
  photoVersion: number;
  generationError: string | null;
  retryCount: number;
  generatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  revisions: AdmitCardRevisionRecord[];
}

export interface AdmitCardBatchJobRecord {
  id: string;
  examCycleCode: string;
  allocationRunId: string;
  batchSize: number;
  lastCheckpointCandidateId: string | null;
  totalQueued: number;
  totalGenerated: number;
  totalFailed: number;
  status: BatchJobStatus;
  startedAt: Date | null;
  completedAt: Date | null;
  errorMessage: string | null;
  createdAt: Date;
}

export interface AdmitCardJobItemRecord {
  id: string;
  batchJobId: string | null;
  allocationId: string;
  candidateId: string;
  cardVersion: number;
  priority: AdmitCardJobPriority;
  status: AdmitCardStatus;
  attempts: number;
  lastError: string | null;
  createdAt: Date;
}

export interface ExamOpsSummary {
  totalEligible: number;
  totalAllocated: number;
  totalWaitlisted: number;
  totalUnallocated: number;
  totalCapacity: number;
  totalSeatsUsed: number;
  utilizationPercent: number;
  shiftSummary: Array<{
    shiftCode: string;
    shiftLabel: string;
    examDate: string;
    totalSeats: number;
    allocatedSeats: number;
    utilizationPercent: number;
  }>;
  latestRun: AllocationRunRecord | null;
  admitCardStats: {
    pending: number;
    generating: number;
    generated: number;
    failed: number;
    replaced: number;
  };
  failedJobsCount: number;
}

export interface ExamOpsRepository {
  withTransaction<T>(fn: (repo: ExamOpsRepository) => Promise<T>): Promise<T>;

  // Inputs & centre capacities
  listCandidateRequirements(examCycleCode: string): Promise<CandidateReqRecord[]>;
  getCandidateRequirementByCandidate(
    examCycleCode: string,
    candidateId: string
  ): Promise<CandidateReqRecord | null>;
  updateCandidatePhotoVersion(
    examCycleCode: string,
    candidateId: string,
    newPhotoVersion: number,
    newPhotoObjectKey?: string
  ): Promise<CandidateReqRecord>;

  listCentreShifts(filter?: {
    examCycleCode?: string;
    districtCode?: string;
    shiftCode?: string;
  }): Promise<AllocationCentreShiftInput[]>;
  updateCentreCapacities(
    updates: Array<{
      centreId: string;
      shiftId: string;
      allocatedSeats: number;
      allocatedAccessibleSeats: number;
      allocatedScribeSeats: number;
    }>
  ): Promise<void>;

  // Allocation runs & seat allocations
  findActiveAllocationRun(examCycleCode: string): Promise<AllocationRunRecord | null>;
  createAllocationRun(input: {
    examCycleCode: string;
    algorithmVersion: string;
    deterministicSeed: string;
    inputSnapshotHash: string;
    totalRequested: number;
  }): Promise<AllocationRunRecord>;
  updateAllocationRun(
    runId: string,
    patch: Partial<{
      status: AllocationRunStatus;
      totalAllocated: number;
      totalWaitlisted: number;
      totalUnallocated: number;
      inputSnapshotHash: string;
      startedAt: Date;
      completedAt: Date;
      errorMessage: string | null;
    }>
  ): Promise<AllocationRunRecord>;
  getAllocationRunById(runId: string): Promise<AllocationRunRecord | null>;
  getLatestAllocationRun(examCycleCode?: string): Promise<AllocationRunRecord | null>;

  createSeatAllocation(
    input: Omit<SeatAllocationRecord, 'id' | 'allocatedAt' | 'releasedAt'>
  ): Promise<SeatAllocationRecord>;
  findActiveAllocationByCandidate(
    candidateId: string,
    examCycleCode?: string
  ): Promise<SeatAllocationRecord | null>;
  findAllocationById(allocationId: string): Promise<SeatAllocationRecord | null>;
  listAllocationsByRun(runId: string): Promise<SeatAllocationRecord[]>;

  // Admit cards & revisions
  findAdmitCardById(id: string): Promise<AdmitCardRecord | null>;
  findActiveAdmitCardByCandidate(candidateId: string): Promise<AdmitCardRecord | null>;
  findAdmitCardsByCandidate(candidateId: string): Promise<AdmitCardRecord[]>;
  findAdmitCardByAllocationAndVersion(
    allocationId: string,
    version: number
  ): Promise<AdmitCardRecord | null>;
  findAdmitCardByQrToken(token: string): Promise<{
    card: AdmitCardRecord;
    revision: AdmitCardRevisionRecord;
    allocation: SeatAllocationRecord;
    candidateName: string;
  } | null>;
  createOrActivateAdmitCard(input: {
    allocationId: string;
    candidateId: string;
    admitCardNumber: string;
    rollNumber: string;
    version: number;
    qrToken: string;
    photoVersion: number;
    storageBucket: string;
    storageObjectKey: string;
    checksumSha256: string;
    changeReason?: string;
  }): Promise<AdmitCardRecord>;
  markAdmitCardStatus(
    id: string,
    status: AdmitCardStatus,
    extra?: { generationError?: string | null; retryCount?: number }
  ): Promise<AdmitCardRecord>;

  // Bulk job items & checkpoint recovery
  createBatchJob(input: {
    examCycleCode: string;
    allocationRunId: string;
    batchSize: number;
    totalQueued: number;
  }): Promise<AdmitCardBatchJobRecord>;
  updateBatchJob(
    id: string,
    patch: Partial<{
      lastCheckpointCandidateId: string | null;
      totalGenerated: number;
      totalFailed: number;
      status: BatchJobStatus;
      startedAt: Date;
      completedAt: Date;
      errorMessage: string | null;
    }>
  ): Promise<AdmitCardBatchJobRecord>;
  enqueueAdmitCardJobItem(input: {
    batchJobId: string | null;
    allocationId: string;
    candidateId: string;
    cardVersion: number;
    priority: AdmitCardJobPriority;
  }): Promise<AdmitCardJobItemRecord>;
  claimNextJobItems(limit: number): Promise<AdmitCardJobItemRecord[]>;
  updateJobItemStatus(
    id: string,
    status: AdmitCardStatus,
    extra?: { attempts?: number; lastError?: string | null }
  ): Promise<AdmitCardJobItemRecord>;
  listJobItemsByBatch(batchJobId: string): Promise<AdmitCardJobItemRecord[]>;

  // Summary & outbox/inbox
  getSummary(examCycleCode?: string): Promise<ExamOpsSummary>;
  enqueueOutboxEvent(event: DomainEvent): Promise<void>;
  listOutboxEvents(): Promise<DomainEvent[]>;
  hasProcessedEvent(eventId: string, consumerName: string): Promise<boolean>;
  markEventProcessed(eventId: string, eventType: string, consumerName: string): Promise<void>;
}

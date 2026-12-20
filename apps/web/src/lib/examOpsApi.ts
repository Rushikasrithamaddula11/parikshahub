/**
 * Typed API Client for PARIKSHAHUB Exam Operations Service (Phase 3).
 *
 * Demo-only client. No browser request is sent to exam-operations-service.
 */

export interface AllocationSummaryResponse {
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
  latestRun: {
    id: string;
    examCycleCode: string;
    runNumber: number;
    algorithmVersion: string;
    status: string;
    totalRequested: number;
    totalAllocated: number;
    totalWaitlisted: number;
    totalUnallocated: number;
    createdAt: string;
  } | null;
  admitCardStats: {
    pending: number;
    generating: number;
    generated: number;
    failed: number;
    replaced: number;
  };
  failedJobsCount: number;
}

export interface AdmitCardStatusResponse {
  candidateId: string;
  allocationStatus: string;
  allocation: {
    id: string;
    examCycleCode: string;
    districtCode: string | null;
    centreName: string | null;
    centreCode: string | null;
    centreAddress: string | null;
    examDate: string | null;
    shiftLabel: string | null;
    reportingTime: string | null;
    examTime: string | null;
    roomCode: string | null;
    seatNumber: string | null;
    assignedGroundFloor: boolean;
    assignedScribeRoom: boolean;
  } | null;
  admitCard: {
    id: string;
    admitCardNumber: string;
    rollNumber: string;
    status: string;
    currentVersion: number;
    photoVersion: number;
    qrToken: string;
    generatedAt: string | null;
  } | null;
  historyCount: number;
}

export interface QrVerifyResponse {
  valid: boolean;
  status: string;
  candidateNameMasked?: string;
  admitCardNumber?: string;
  examDate?: string | null;
  shift?: string | null;
  centreName?: string | null;
  cardRevision?: number;
  message?: string;
}

export async function getAllocationSummary(_examCycleCode?: string): Promise<AllocationSummaryResponse> {
  return { totalEligible: 1240, totalAllocated: 1186, totalWaitlisted: 32, totalUnallocated: 22, totalCapacity: 1300, totalSeatsUsed: 1186, utilizationPercent: 91.2, shiftSummary: [{ shiftCode:'S1',shiftLabel:'Morning',examDate:'2026-08-18',totalSeats:650,allocatedSeats:612,utilizationPercent:94.2 },{shiftCode:'S2',shiftLabel:'Afternoon',examDate:'2026-08-18',totalSeats:650,allocatedSeats:574,utilizationPercent:88.3}],latestRun:{id:'demo-run-42',examCycleCode:'CSE-2026',runNumber:3,algorithmVersion:'demo-v1',status:'COMPLETED (DEMO)',totalRequested:1240,totalAllocated:1186,totalWaitlisted:32,totalUnallocated:22,createdAt:'2026-06-10T09:30:00.000Z'},admitCardStats:{pending:54,generating:0,generated:1124,failed:8,replaced:6},failedJobsCount:2};
}

export function triggerAllocationRun(payload: {
  examCycleCode: string;
  triggerBulkAdmitCards?: boolean;
}) {
  return Promise.resolve({ run: { id: `demo-${payload.examCycleCode.toLowerCase()}-run-43`, status: 'QUEUED (DEMO)' }, idempotentReuse: false });
}

export function getAdmitCardStatus(candidateId: string): Promise<AdmitCardStatusResponse> {
  return Promise.resolve({ candidateId, allocationStatus:'ALLOCATED (DEMO)', allocation:{id:'demo-allocation-17',examCycleCode:'CSE-2026',districtCode:'MH-PUN',centreName:'Pune Central Examination Centre',centreCode:'PUN-014',centreAddress:'Shivajinagar, Pune',examDate:'2026-08-18',shiftLabel:'Morning Shift',reportingTime:'08:00',examTime:'09:00',roomCode:'B-12',seatNumber:'042',assignedGroundFloor:false,assignedScribeRoom:false},admitCard:{id:'demo-card-17',admitCardNumber:'DEMO-2026-00017',rollNumber:'2600017',status:'ACTIVE (DEMO)',currentVersion:2,photoVersion:1,qrToken:'DEMO-QR-2600017',generatedAt:'2026-06-12T10:00:00.000Z'},historyCount:2 });
}

export function verifyQrTokenApi(token: string): Promise<QrVerifyResponse> {
  return Promise.resolve({valid:token.startsWith('DEMO-')||token.includes('demo'),status:'DEMO',candidateNameMasked:'A*** K***',admitCardNumber:'DEMO-2026-00017',examDate:'2026-08-18',shift:'Morning Shift',centreName:'Pune Central Examination Centre',cardRevision:2,message:'Synthetic demonstration verification; no official credential was checked.'});
}

export function getAdmitCardDownloadUrl(admitCardId: string) {
  return Promise.resolve({ downloadUrl: `#demo-admit-card-${encodeURIComponent(admitCardId)}`, expiresInSeconds: 0 });
}

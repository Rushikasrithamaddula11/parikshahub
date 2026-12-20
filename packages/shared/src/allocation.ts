import crypto from 'node:crypto';

/**
 * PARIKSHAHUB — Deterministic Seat Allocation Engine
 *
 * Designed for 900,000 applicants, 450 centres, 30 districts, 3 shifts / 2 days.
 *
 * Determinism guarantees:
 * 1. Eligible applicants are stably sorted by:
 *      (submittedAt ASC, candidateId ASC)
 * 2. Centres within each district are stably sorted by:
 *      (centreCode ASC, shiftCode ASC)
 * 3. No randomness is used anywhere.
 * 4. Identical input snapshot ALWAYS produces identical allocations and snapshotHash.
 */

export const ALLOCATION_ALGORITHM_VERSION = 'v2-deterministic-accessible';

export type AllocationOutcomeStatus =
  | 'PENDING'
  | 'ALLOCATED'
  | 'WAITLISTED'
  | 'UNALLOCATED'
  | 'CANCELLED'
  | 'REALLOCATED';

export interface AllocationCandidateInput {
  candidateId: string;
  applicationId: string;
  applicationNo: string;
  examCycleCode: string;
  submittedAtIso: string;
  isEligible: boolean; // Completed application + confirmed payment or approved fee waiver
  districtPreferences: string[]; // Up to 3 distinct district codes in priority order
  requiresGroundFloor: boolean;
  requiresScribe: boolean;
}

export interface AllocationCentreShiftInput {
  centreId: string;
  centreCode: string;
  centreName: string;
  centreAddress: string;
  districtCode: string;
  shiftId: string;
  shiftCode: string;
  examDateIso: string;
  shiftLabel: string;
  startTime: string;
  endTime: string;
  hasGroundFloor: boolean;
  hasScribeRooms: boolean;
  totalSeats: number;
  allocatedSeats: number;
  accessibleSeats: number;
  allocatedAccessibleSeats: number;
  scribeSeats: number;
  allocatedScribeSeats: number;
}

export interface AllocationDecision {
  candidateId: string;
  applicationId: string;
  applicationNo: string;
  status: AllocationOutcomeStatus;
  centreId: string | null;
  centreCode: string | null;
  shiftId: string | null;
  shiftCode: string | null;
  districtCode: string | null;
  roomCode: string | null;
  seatNumber: string | null;
  assignedGroundFloor: boolean;
  assignedScribeRoom: boolean;
  preferenceRankUsed: number | null;
  failureReason: string | null;
}

export interface AllocationRunResult {
  algorithmVersion: string;
  inputSnapshotHash: string;
  totalEligible: number;
  totalAllocated: number;
  totalWaitlisted: number;
  totalUnallocated: number;
  totalSkippedIneligible: number;
  decisions: AllocationDecision[];
  remainingCapacities: Array<{
    centreId: string;
    shiftId: string;
    centreCode: string;
    shiftCode: string;
    totalSeats: number;
    allocatedSeats: number;
    accessibleSeats: number;
    allocatedAccessibleSeats: number;
    scribeSeats: number;
    allocatedScribeSeats: number;
  }>;
}

/**
 * Valid allocation status transitions for auditing and state-machine enforcement.
 */
export const ALLOWED_ALLOCATION_TRANSITIONS: Record<
  AllocationOutcomeStatus,
  readonly AllocationOutcomeStatus[]
> = {
  PENDING: ['ALLOCATED', 'WAITLISTED', 'UNALLOCATED', 'CANCELLED'],
  ALLOCATED: ['REALLOCATED', 'CANCELLED'],
  WAITLISTED: ['ALLOCATED', 'UNALLOCATED', 'CANCELLED'],
  UNALLOCATED: ['ALLOCATED', 'WAITLISTED', 'CANCELLED'],
  REALLOCATED: ['ALLOCATED', 'CANCELLED'],
  CANCELLED: [],
};

export function canTransitionAllocationStatus(
  from: AllocationOutcomeStatus,
  to: AllocationOutcomeStatus
): boolean {
  return ALLOWED_ALLOCATION_TRANSITIONS[from].includes(to);
}

/**
 * Stable deterministic sort: submittedAt ASC, then candidateId ASC.
 */
export function sortCandidatesDeterministically(
  candidates: AllocationCandidateInput[]
): AllocationCandidateInput[] {
  return [...candidates].sort((a, b) => {
    const timeDiff = Date.parse(a.submittedAtIso) - Date.parse(b.submittedAtIso);
    if (timeDiff !== 0) return timeDiff;
    return a.candidateId.localeCompare(b.candidateId);
  });
}

/**
 * Computes a deterministic SHA-256 hash over the sorted allocation inputs.
 */
export function computeAllocationSnapshotHash(
  candidates: AllocationCandidateInput[],
  slots: AllocationCentreShiftInput[]
): string {
  const sortedCandidates = sortCandidatesDeterministically(candidates).map((c) => ({
    candidateId: c.candidateId,
    applicationId: c.applicationId,
    submittedAtIso: c.submittedAtIso,
    isEligible: c.isEligible,
    districtPreferences: c.districtPreferences,
    requiresGroundFloor: c.requiresGroundFloor,
    requiresScribe: c.requiresScribe,
  }));
  const sortedSlots = [...slots]
    .sort((a, b) => {
      const c = a.centreCode.localeCompare(b.centreCode);
      return c !== 0 ? c : a.shiftCode.localeCompare(b.shiftCode);
    })
    .map((s) => ({
      centreCode: s.centreCode,
      shiftCode: s.shiftCode,
      totalSeats: s.totalSeats,
      allocatedSeats: s.allocatedSeats,
      accessibleSeats: s.accessibleSeats,
      allocatedAccessibleSeats: s.allocatedAccessibleSeats,
      scribeSeats: s.scribeSeats,
      allocatedScribeSeats: s.allocatedScribeSeats,
      hasGroundFloor: s.hasGroundFloor,
      hasScribeRooms: s.hasScribeRooms,
    }));

  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ version: ALLOCATION_ALGORITHM_VERSION, sortedCandidates, sortedSlots }))
    .digest('hex');
}

function canSlotServeCandidate(
  slot: AllocationCentreShiftInput,
  candidate: AllocationCandidateInput
): { ok: boolean; reason?: string } {
  if (slot.allocatedSeats >= slot.totalSeats) {
    return { ok: false, reason: 'CAPACITY_FULL' };
  }
  if (candidate.requiresGroundFloor) {
    if (!slot.hasGroundFloor) {
      return { ok: false, reason: 'NO_GROUND_FLOOR_FACILITY' };
    }
    if (slot.allocatedAccessibleSeats >= slot.accessibleSeats) {
      return { ok: false, reason: 'GROUND_FLOOR_CAPACITY_FULL' };
    }
  }
  if (candidate.requiresScribe) {
    if (!slot.hasScribeRooms) {
      return { ok: false, reason: 'NO_SCRIBE_ROOM_FACILITY' };
    }
    if (slot.allocatedScribeSeats >= slot.scribeSeats) {
      return { ok: false, reason: 'SCRIBE_CAPACITY_FULL' };
    }
  }
  return { ok: true };
}

function formatSeatLocation(
  seatOrdinal: number,
  requiresGroundFloor: boolean,
  requiresScribe: boolean
): { roomCode: string; seatNumber: string } {
  const roomSize = 30;
  const roomIndex = Math.floor((seatOrdinal - 1) / roomSize) + 1;
  const seatInRoom = ((seatOrdinal - 1) % roomSize) + 1;
  const prefix = requiresScribe ? 'SR' : requiresGroundFloor ? 'GF' : 'RM';
  const roomCode = `${prefix}-${String(roomIndex).padStart(2, '0')}`;
  const seatNumber = `${roomCode}-S${String(seatInRoom).padStart(2, '0')}`;
  return { roomCode, seatNumber };
}

/**
 * Runs deterministic seat allocation across centres and shifts.
 * Never assigns ineligible candidates, never exceeds capacity, never discards
 * an eligible candidate silently, and guarantees one active seat per candidate.
 */
export function runDeterministicAllocation(params: {
  candidates: AllocationCandidateInput[];
  centreShifts: AllocationCentreShiftInput[];
  alreadyAllocatedCandidateIds?: Set<string>;
  waitlistWhenPreferencesFull?: boolean;
}): AllocationRunResult {
  const waitlistWhenFull = params.waitlistWhenPreferencesFull ?? true;
  const inputSnapshotHash = computeAllocationSnapshotHash(params.candidates, params.centreShifts);

  // Clone mutable slot state and sort stably by centreCode ASC, shiftCode ASC
  const slots = params.centreShifts
    .map((slot) => ({ ...slot }))
    .sort((a, b) => {
      const codeCmp = a.centreCode.localeCompare(b.centreCode);
      if (codeCmp !== 0) return codeCmp;
      return a.shiftCode.localeCompare(b.shiftCode);
    });

  // Group slots by district code for O(1) lookup
  const slotsByDistrict = new Map<string, AllocationCentreShiftInput[]>();
  for (const slot of slots) {
    const bucket = slotsByDistrict.get(slot.districtCode) ?? [];
    bucket.push(slot);
    slotsByDistrict.set(slot.districtCode, bucket);
  }

  const orderedCandidates = sortCandidatesDeterministically(params.candidates);
  const seenCandidates = new Set<string>(params.alreadyAllocatedCandidateIds ?? []);

  let totalEligible = 0;
  let totalAllocated = 0;
  let totalWaitlisted = 0;
  let totalUnallocated = 0;
  let totalSkippedIneligible = 0;
  const decisions: AllocationDecision[] = [];

  for (const candidate of orderedCandidates) {
    if (!candidate.isEligible) {
      totalSkippedIneligible += 1;
      continue;
    }

    if (seenCandidates.has(candidate.candidateId)) {
      // Already holds an active seat — enforce exactly one active seat per candidate
      continue;
    }

    totalEligible += 1;
    let assignedSlot: AllocationCentreShiftInput | null = null;
    let matchedPrefRank: number | null = null;
    const failureReasons = new Set<string>();

    const prefs = candidate.districtPreferences.slice(0, 3);
    for (let idx = 0; idx < prefs.length; idx += 1) {
      const districtCode = prefs[idx]!;
      const districtSlots = slotsByDistrict.get(districtCode) ?? [];
      if (districtSlots.length === 0) {
        failureReasons.add(`NO_CENTRE_IN_${districtCode}`);
        continue;
      }

      for (const slot of districtSlots) {
        const check = canSlotServeCandidate(slot, candidate);
        if (check.ok) {
          assignedSlot = slot;
          matchedPrefRank = idx + 1;
          break;
        }
        if (check.reason) {
          failureReasons.add(check.reason);
        }
      }

      if (assignedSlot) break;
    }

    if (assignedSlot && matchedPrefRank !== null) {
      assignedSlot.allocatedSeats += 1;
      if (candidate.requiresGroundFloor) {
        assignedSlot.allocatedAccessibleSeats += 1;
      }
      if (candidate.requiresScribe) {
        assignedSlot.allocatedScribeSeats += 1;
      }

      const { roomCode, seatNumber } = formatSeatLocation(
        assignedSlot.allocatedSeats,
        candidate.requiresGroundFloor,
        candidate.requiresScribe
      );

      seenCandidates.add(candidate.candidateId);
      totalAllocated += 1;

      decisions.push({
        candidateId: candidate.candidateId,
        applicationId: candidate.applicationId,
        applicationNo: candidate.applicationNo,
        status: 'ALLOCATED',
        centreId: assignedSlot.centreId,
        centreCode: assignedSlot.centreCode,
        shiftId: assignedSlot.shiftId,
        shiftCode: assignedSlot.shiftCode,
        districtCode: assignedSlot.districtCode,
        roomCode,
        seatNumber,
        assignedGroundFloor: candidate.requiresGroundFloor,
        assignedScribeRoom: candidate.requiresScribe,
        preferenceRankUsed: matchedPrefRank,
        failureReason: null,
      });
    } else {
      const reason =
        failureReasons.size > 0
          ? Array.from(failureReasons).sort().join(';')
          : 'NO_PREFERENCE_DISTRICT_CAPACITY';
      const fallbackStatus: AllocationOutcomeStatus = waitlistWhenFull
        ? 'WAITLISTED'
        : 'UNALLOCATED';

      if (fallbackStatus === 'WAITLISTED') {
        totalWaitlisted += 1;
      } else {
        totalUnallocated += 1;
      }

      decisions.push({
        candidateId: candidate.candidateId,
        applicationId: candidate.applicationId,
        applicationNo: candidate.applicationNo,
        status: fallbackStatus,
        centreId: null,
        centreCode: null,
        shiftId: null,
        shiftCode: null,
        districtCode: null,
        roomCode: null,
        seatNumber: null,
        assignedGroundFloor: false,
        assignedScribeRoom: false,
        preferenceRankUsed: null,
        failureReason: reason,
      });
    }
  }

  return {
    algorithmVersion: ALLOCATION_ALGORITHM_VERSION,
    inputSnapshotHash,
    totalEligible,
    totalAllocated,
    totalWaitlisted,
    totalUnallocated,
    totalSkippedIneligible,
    decisions,
    remainingCapacities: slots.map((s) => ({
      centreId: s.centreId,
      shiftId: s.shiftId,
      centreCode: s.centreCode,
      shiftCode: s.shiftCode,
      totalSeats: s.totalSeats,
      allocatedSeats: s.allocatedSeats,
      accessibleSeats: s.accessibleSeats,
      allocatedAccessibleSeats: s.allocatedAccessibleSeats,
      scribeSeats: s.scribeSeats,
      allocatedScribeSeats: s.allocatedScribeSeats,
    })),
  };
}

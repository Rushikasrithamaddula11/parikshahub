import { Router } from 'express';
import {
  requireAuth,
  requireRoles,
  validateBody,
  validateParams,
  validateQuery,
} from '@parikshahub/shared';
import { createPhase3Controllers } from '../controllers/phase3.controller';
import type { AllocationAdmitCardService } from '../services/allocation-admit-card.service';
import {
  candidateIdParamSchema,
  capacityQuerySchema,
  qrTokenParamSchema,
  reissueAdmitCardSchema,
  runIdParamSchema,
  triggerAllocationRunSchema,
  uuidParamSchema,
} from '../validation/phase3.schemas';

export function createPhase3Router(service: AllocationAdmitCardService): Router {
  const router = Router();
  const ctrl = createPhase3Controllers(service);

  // Public QR verification endpoint (strictly returns safe masked data only)
  router.get(
    '/admit-cards/verify/:token',
    validateParams(qrTokenParamSchema),
    ctrl.verifyQrToken
  );

  // Allocation endpoints
  router.post(
    '/allocations/run',
    requireRoles('EXAM_ADMIN', 'SYSTEM'),
    validateBody(triggerAllocationRunSchema),
    ctrl.triggerAllocationRun
  );
  router.get(
    '/allocations/summary',
    requireRoles('EXAM_ADMIN', 'CENTRE_SUPERINTENDENT', 'SYSTEM'),
    ctrl.getAllocationSummary
  );
  router.get(
    '/allocations/status/:runId',
    requireRoles('EXAM_ADMIN', 'CENTRE_SUPERINTENDENT', 'SYSTEM'),
    validateParams(runIdParamSchema),
    ctrl.getAllocationRunStatus
  );
  router.get(
    '/allocations/centres/capacity',
    validateQuery(capacityQuerySchema),
    ctrl.listCentreCapacities
  );
  router.get(
    '/allocations/candidate/:candidateId',
    requireAuth(),
    validateParams(candidateIdParamSchema),
    ctrl.getCandidateAllocation
  );

  // Admit card endpoints
  router.get('/admit-cards/me', requireAuth(), ctrl.getMyAdmitCard);
  router.get(
    '/admit-cards/status/:candidateId',
    requireAuth(),
    validateParams(candidateIdParamSchema),
    ctrl.getAdmitCardStatus
  );
  router.get(
    '/admit-cards/:id/download',
    requireAuth(),
    validateParams(uuidParamSchema),
    ctrl.downloadAdmitCard
  );
  router.post(
    '/admit-cards/:candidateId/reissue',
    requireRoles('EXAM_ADMIN', 'SYSTEM'),
    validateParams(candidateIdParamSchema),
    validateBody(reissueAdmitCardSchema),
    ctrl.reissueAdmitCard
  );

  return router;
}

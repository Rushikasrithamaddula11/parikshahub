import { Router } from 'express';
import { validateBody, validateParams, validateQuery } from '@parikshahub/shared';
import { createApplicationControllers } from '../controllers/application.controller';
import { applicationServiceOpenApi } from '../docs/openapi';
import type { ApplicationDomainService } from '../services/application-domain.service';
import {
  createApplicationSchema,
  createCandidateSchema,
  initiatePaymentSchema,
  listApplicationsQuerySchema,
  paymentWebhookSchema,
  presignUploadSchema,
  updateCandidateSchema,
  uuidParamSchema,
} from '../validation/application.schemas';

export function createApplicationRouter(service: ApplicationDomainService): Router {
  const router = Router();
  const controllers = createApplicationControllers(service);

  // OpenAPI 3.1 contract
  router.get('/docs/openapi.json', (_req, res) => {
    res.status(200).json(applicationServiceOpenApi);
  });

  // Candidate routes
  router.post('/candidates', validateBody(createCandidateSchema), controllers.registerCandidate);
  router.get('/candidates/:id', validateParams(uuidParamSchema), controllers.getCandidate);
  router.patch(
    '/candidates/:id',
    validateParams(uuidParamSchema),
    validateBody(updateCandidateSchema),
    controllers.updateCandidate
  );

  // Application routes
  router.post('/applications', validateBody(createApplicationSchema), controllers.submitApplication);
  router.get('/applications', validateQuery(listApplicationsQuerySchema), controllers.listApplications);
  router.get('/applications/:id', validateParams(uuidParamSchema), controllers.getApplication);

  // Payment routes
  router.post('/payments/initiate', validateBody(initiatePaymentSchema), controllers.initiatePayment);
  router.post('/payments/webhook', validateBody(paymentWebhookSchema), controllers.paymentWebhook);
  router.get('/payments/:id', validateParams(uuidParamSchema), controllers.getPayment);

  // Private object storage presigned upload URLs
  router.post('/storage/presign-upload', validateBody(presignUploadSchema), controllers.presignUpload);

  return router;
}

import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import {
  ObjectStorageService,
  asyncHandler,
  getBooleanEnv,
  getEnv,
  getPort,
  sendCreated,
  sendPaginated,
  sendSuccess,
  type RequestWithContext,
} from '@parikshahub/shared';
import type { ApplicationStatus } from '../repositories/application.repository';
import type { ApplicationDomainService } from '../services/application-domain.service';

export function createApplicationControllers(service: ApplicationDomainService) {
  const storage = new ObjectStorageService({
    endPoint: getEnv('MINIO_ENDPOINT'),
    port: getPort('MINIO_PORT', 9000),
    useSSL: getBooleanEnv('MINIO_USE_SSL', false),
    accessKey: getEnv('MINIO_ROOT_USER'),
    secretKey: getEnv('MINIO_ROOT_PASSWORD'),
  });

  const correlationId = (req: Request): string =>
    (req as RequestWithContext).requestId ?? crypto.randomUUID();
  const paramId = (req: Request): string => {
    const raw = req.params.id;
    return Array.isArray(raw) ? raw[0] ?? '' : raw ?? '';
  };

  return {
    registerCandidate: asyncHandler(async (req: Request, res: Response) => {
      const candidate = await service.registerCandidate(req.body, correlationId(req));
      sendCreated(req, res, candidate);
    }),

    getCandidate: asyncHandler(async (req: Request, res: Response) => {
      const candidate = await service.getCandidate(paramId(req));
      sendSuccess(req, res, candidate);
    }),

    updateCandidate: asyncHandler(async (req: Request, res: Response) => {
      const candidate = await service.updateCandidate(paramId(req), req.body);
      sendSuccess(req, res, candidate);
    }),

    submitApplication: asyncHandler(async (req: Request, res: Response) => {
      const application = await service.submitApplication(req.body, correlationId(req));
      sendCreated(req, res, application);
    }),

    listApplications: asyncHandler(async (req: Request, res: Response) => {
      const query = req.query as unknown as {
        page: number;
        pageSize: number;
        examCycleCode?: string;
        status?: ApplicationStatus;
        candidateId?: string;
      };
      const result = await service.listApplications(query);
      sendPaginated(req, res, {
        items: result.items,
        total: result.total,
        page: query.page,
        pageSize: query.pageSize,
      });
    }),

    getApplication: asyncHandler(async (req: Request, res: Response) => {
      const application = await service.getApplication(paramId(req));
      sendSuccess(req, res, application);
    }),

    initiatePayment: asyncHandler(async (req: Request, res: Response) => {
      const result = await service.initiatePayment(req.body, correlationId(req));
      sendSuccess(req, res, result, result.idempotentReplay ? 200 : 201);
    }),

    paymentWebhook: asyncHandler(async (req: Request, res: Response) => {
      const result = await service.processPaymentWebhook(req.body, correlationId(req));
      sendSuccess(req, res, result, 200);
    }),

    getPayment: asyncHandler(async (req: Request, res: Response) => {
      const payment = await service.getPayment(paramId(req));
      sendSuccess(req, res, payment);
    }),

    presignUpload: asyncHandler(async (req: Request, res: Response) => {
      const result = await storage.createPresignedUploadUrl({
        bucket: req.body.bucket,
        ownerId: req.body.candidateId,
        category: req.body.documentType,
        mimeType: req.body.mimeType,
        sizeBytes: req.body.sizeBytes,
      });
      sendSuccess(req, res, result, 200);
    }),
  };
}

import type { Request, Response } from 'express';
import { z } from 'zod';
import type { RequestWithContext } from './errors';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export interface ApiEnvelope<TData> {
  data: TData;
  meta: {
    requestId?: string;
    timestamp: string;
    pagination?: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    };
  };
}

export function sendSuccess<TData>(
  req: Request,
  res: Response,
  data: TData,
  statusCode = 200
): void {
  const body: ApiEnvelope<TData> = {
    data,
    meta: {
      requestId: (req as RequestWithContext).requestId,
      timestamp: new Date().toISOString(),
    },
  };
  res.status(statusCode).json(body);
}

export function sendCreated<TData>(req: Request, res: Response, data: TData): void {
  sendSuccess(req, res, data, 201);
}

export function sendPaginated<TItem>(
  req: Request,
  res: Response,
  params: { items: TItem[]; total: number; page: number; pageSize: number }
): void {
  const body: ApiEnvelope<TItem[]> = {
    data: params.items,
    meta: {
      requestId: (req as RequestWithContext).requestId,
      timestamp: new Date().toISOString(),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total: params.total,
        totalPages: Math.max(1, Math.ceil(params.total / params.pageSize)),
      },
    },
  };
  res.status(200).json(body);
}

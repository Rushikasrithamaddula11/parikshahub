import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny } from 'zod';

type ValidationTarget = 'body' | 'query' | 'params';

function validateTarget(target: ValidationTarget, schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      next(result.error);
      return;
    }
    (req as Record<ValidationTarget, unknown>)[target] = result.data;
    next();
  };
}

export const validateBody = (schema: ZodTypeAny): RequestHandler => validateTarget('body', schema);
export const validateQuery = (schema: ZodTypeAny): RequestHandler => validateTarget('query', schema);
export const validateParams = (schema: ZodTypeAny): RequestHandler => validateTarget('params', schema);

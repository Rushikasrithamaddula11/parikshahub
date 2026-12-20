import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from './errors';

export type UserRole =
  | 'CANDIDATE'
  | 'EXAM_ADMIN'
  | 'CENTRE_SUPERINTENDENT'
  | 'EVALUATION_OFFICER'
  | 'DEPARTMENT'
  | 'SUPPORT_AGENT'
  | 'SUPPORT_ADMIN'
  | 'SYSTEM_ADMIN'
  | 'SYSTEM';

export interface AuthPrincipal {
  userId: string;
  role: UserRole;
  email?: string;
  scopes?: string[];
}

export interface AuthenticatedRequest extends Request {
  principal?: AuthPrincipal;
}

const VALID_ROLES = new Set<UserRole>([
  'CANDIDATE',
  'EXAM_ADMIN',
  'CENTRE_SUPERINTENDENT',
  'EVALUATION_OFFICER',
  'DEPARTMENT',
  'SUPPORT_AGENT',
  'SUPPORT_ADMIN',
  'SYSTEM_ADMIN',
  'SYSTEM',
]);

/**
 * Authentication-ready middleware foundation.
 *
 * In Phase 2, structured principal headers (`x-user-id`, `x-user-role`) are parsed ONLY
 * when explicitly enabled via `ALLOW_GATEWAY_AUTH_HEADERS=true` (e.g., behind a trusted
 * API gateway or in automated tests). Full cryptographic JWT verification hooks cleanly
 * into this middleware in Phase 3 without changing downstream controller/RBAC signatures.
 */
export function authContextMiddleware(): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const allowGatewayHeaders = process.env.ALLOW_GATEWAY_AUTH_HEADERS === 'true';
    if (!allowGatewayHeaders) {
      next();
      return;
    }

    const userId = req.header('x-user-id')?.trim();
    const rawRole = req.header('x-user-role')?.trim().toUpperCase() as UserRole | undefined;

    if (userId && rawRole && VALID_ROLES.has(rawRole)) {
      (req as AuthenticatedRequest).principal = {
        userId,
        role: rawRole,
        email: req.header('x-user-email')?.trim(),
      };
    }

    next();
  };
}

export function requireAuth(): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const principal = (req as AuthenticatedRequest).principal;
    if (!principal) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    next();
  };
}

export function requireRoles(...allowedRoles: UserRole[]): RequestHandler {
  const roleSet = new Set<UserRole>(allowedRoles);
  return (req: Request, _res: Response, next: NextFunction): void => {
    const principal = (req as AuthenticatedRequest).principal;
    if (!principal) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (!roleSet.has(principal.role)) {
      next(new ForbiddenError(`Role ${principal.role} is not authorized for this resource`));
      return;
    }
    next();
  };
}

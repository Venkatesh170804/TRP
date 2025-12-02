/**
 * API Middleware
 * Authentication and authorization middleware for API routes
 */

import { NextApiRequest, NextApiResponse } from 'next';
import { verifyAccessToken, JWTPayload, hasPermission, ROLE_PERMISSIONS } from './auth';
import { UserRole } from '@prisma/client';

export interface AuthenticatedRequest extends NextApiRequest {
  user?: JWTPayload;
}

/**
 * Extract token from Authorization header or cookie
 */
function extractToken(req: NextApiRequest): string | null {
  // Check Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Check cookie
  const token = req.cookies.accessToken;
  if (token) {
    return token;
  }

  return null;
}

/**
 * Authentication middleware
 * Verifies JWT token and attaches user to request
 */
export function authenticate(
  req: AuthenticatedRequest,
  res: NextApiResponse,
  next: () => void
): void {
  const token = extractToken(req);

  if (!token) {
    res.status(401).json({ error: 'Unauthorized: No token provided' });
    return;
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
    return;
  }

  req.user = payload;
  next();
}

/**
 * Authorization middleware
 * Checks if user has required role(s)
 */
export function authorize(...requiredRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: NextApiResponse, next: () => void): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const userRole = req.user.role;
    const hasAccess = requiredRoles.some(role => hasPermission(userRole, ROLE_PERMISSIONS[role]));

    if (!hasAccess) {
      res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
      return;
    }

    next();
  };
}

/**
 * Combined auth middleware
 */
export function requireAuth(...requiredRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: NextApiResponse, next: () => void): void => {
    authenticate(req, res, () => {
      if (requiredRoles.length > 0) {
        authorize(...requiredRoles)(req, res, next);
      } else {
        next();
      }
    });
  };
}


/**
 * Authentication Utilities
 * JWT token management, password hashing, and auth helpers
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { UserRole, UserStatus } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'change-me-in-production-refresh';
const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
const REFRESH_TOKEN_EXPIRY = '7d'; // 7 days

export interface JWTPayload {
  userId: string;
  role: UserRole;
  status: UserStatus;
  iat?: number;
  exp?: number;
}

/**
 * Hash password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

/**
 * Verify password against hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate access token (short-lived)
 */
export function generateAccessToken(payload: { userId: string; role: UserRole; status: UserStatus }): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRY,
  });
}

/**
 * Generate refresh token (long-lived)
 */
export function generateRefreshToken(payload: { userId: string; role: UserRole }): string {
  return jwt.sign(payload, JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRY,
  });
}

/**
 * Verify access token
 */
export function verifyAccessToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}

/**
 * Verify refresh token
 */
export function verifyRefreshToken(token: string): { userId: string; role: UserRole } | null {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET) as { userId: string; role: UserRole };
  } catch (error) {
    return null;
  }
}

/**
 * Hash OTP code for storage
 */
export async function hashOTP(code: string): Promise<string> {
  return bcrypt.hash(code, 10);
}

/**
 * Verify OTP code
 */
export async function verifyOTP(code: string, hash: string): Promise<boolean> {
  return bcrypt.compare(code, hash);
}

/**
 * Generate 6-digit OTP
 */
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Check if user role has permission
 */
export function hasPermission(userRole: UserRole, requiredRole: UserRole[]): boolean {
  // Superadmin has all permissions
  if (userRole === 'superadmin') return true;
  
  // Admin has admin permissions
  if (userRole === 'admin' && requiredRole.includes('admin')) return true;
  
  // Check if user role is in required roles
  return requiredRole.includes(userRole);
}

/**
 * Role hierarchy for permission checks
 */
export const ROLE_PERMISSIONS: Record<UserRole, UserRole[]> = {
  farmer: ['farmer'],
  ricemiller: ['ricemiller'],
  driver: ['driver'],
  admin: ['admin', 'farmer', 'ricemiller', 'driver'], // Admin can act as other roles
  superadmin: ['superadmin', 'admin', 'farmer', 'ricemiller', 'driver'],
};


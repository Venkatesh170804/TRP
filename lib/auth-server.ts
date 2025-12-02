/**
 * Server-side Authentication Utilities
 * For fetching user session in getServerSideProps, API routes, etc.
 */

import { NextApiRequest } from 'next';
import { prisma } from './db';
import { verifyAccessToken, verifyRefreshToken } from './auth';
import cookie from 'cookie';

export interface ServerUser {
  id: string;
  role: string;
  name: string;
  email?: string | null;
  phone: string;
  status: string;
  profilePic?: string;
}

/**
 * Get user session from request (checks both access token and refresh token)
 * Returns user data if authenticated, null otherwise
 */
export async function getServerSession(req: NextApiRequest): Promise<ServerUser | null> {
  try {
    // First, try to get access token from Authorization header
    const authHeader = req.headers.authorization;
    const accessToken = authHeader?.replace('Bearer ', '') || null;

    if (accessToken) {
      const payload = verifyAccessToken(accessToken);
      if (payload) {
        const user = await prisma.user.findUnique({
          where: { id: payload.userId },
          select: {
            id: true,
            role: true,
            name: true,
            email: true,
            phone: true,
            status: true,
            meta: true,
          },
        });

        if (user) {
          // Extract profilePic from meta
          const meta = user.meta || {};
          const metaObj = typeof meta === 'string' ? JSON.parse(meta) : meta;
          
          return {
            id: user.id,
            role: user.role,
            name: user.name,
            email: user.email,
            phone: user.phone,
            status: user.status,
            meta: user.meta,
            profilePic: metaObj?.profilePic,
          };
        }
      }
    }

    // If no access token or invalid, try refresh token from cookie
    const cookies = cookie.parse(req.headers.cookie || '');
    const refreshToken = cookies.refreshToken;

    if (refreshToken) {
      const payload = verifyRefreshToken(refreshToken);
      if (payload) {
        // Find active sessions for this user
        const sessions = await prisma.session.findMany({
          where: {
            userId: payload.userId,
            revoked: false,
            expiresAt: {
              gt: new Date(),
            },
          },
          include: {
            user: {
              select: {
                id: true,
                role: true,
                name: true,
                email: true,
                phone: true,
                status: true,
              },
            },
          },
        });

        // Verify the refresh token matches one of the sessions
        const bcrypt = require('bcryptjs');
        for (const session of sessions) {
          const isValid = await bcrypt.compare(refreshToken, session.refreshTokenHash);
          if (isValid && session.user) {
            // Extract profilePic from meta
            const meta = session.user.meta || {};
            const metaObj = typeof meta === 'string' ? JSON.parse(meta) : meta;
            
            return {
              id: session.user.id,
              role: session.user.role,
              name: session.user.name,
              email: session.user.email,
              phone: session.user.phone,
              status: session.user.status,
              meta: session.user.meta,
              profilePic: metaObj?.profilePic,
            };
          }
        }
      }
    }

    return null;
  } catch (error) {
    console.error('Error getting server session:', error);
    return null;
  }
}

/**
 * Get user session from cookies only (for getServerSideProps)
 * This version doesn't require NextApiRequest, works with GetServerSidePropsContext
 */
export async function getSessionFromCookies(cookieHeader: string | undefined): Promise<ServerUser | null> {
  try {
    if (!cookieHeader) return null;

    const cookies = cookie.parse(cookieHeader);
    const refreshToken = cookies.refreshToken;

    if (!refreshToken) return null;

    const payload = verifyRefreshToken(refreshToken);
    if (!payload) return null;

    // Find active sessions for this user
    const sessions = await prisma.session.findMany({
      where: {
        userId: payload.userId,
        revoked: false,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: {
          select: {
            id: true,
            role: true,
            name: true,
            email: true,
            phone: true,
            status: true,
            meta: true,
          },
        },
      },
    });

    // Verify the refresh token matches one of the sessions
    const bcrypt = require('bcryptjs');
    for (const session of sessions) {
      const isValid = await bcrypt.compare(refreshToken, session.refreshTokenHash);
      if (isValid && session.user) {
        // Extract profilePic from meta
        let profilePic: string | undefined;
        if (session.user.meta) {
          try {
            const meta = session.user.meta;
            const metaObj = typeof meta === 'string' ? JSON.parse(meta) : meta;
            profilePic = metaObj?.profilePic;
          } catch (e) {
            console.error('Failed to parse meta in getSessionFromCookies:', e);
          }
        }

        return {
          id: session.user.id,
          role: session.user.role,
          name: session.user.name,
          email: session.user.email,
          phone: session.user.phone,
          status: session.user.status,
          meta: session.user.meta,
          profilePic: profilePic,
        };
      }
    }

    return null;
  } catch (error) {
    console.error('Error getting session from cookies:', error);
    return null;
  }
}


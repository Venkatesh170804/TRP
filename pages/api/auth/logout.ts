/**
 * Logout API Endpoint
 * POST /api/auth/logout
 * Revokes refresh token and clears session
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { hashOTP } from '../../../lib/auth';
import { authenticate, AuthenticatedRequest } from '../../../lib/middleware';
import cookie from 'cookie';

export default async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      // Try to get user from token to revoke all their sessions
      const { verifyRefreshToken } = require('../../../lib/auth');
      const payload = verifyRefreshToken(refreshToken);
      
      if (payload) {
        // Revoke all active sessions for this user
        await prisma.session.updateMany({
          where: {
            userId: payload.userId,
            revoked: false,
          },
          data: { revoked: true },
        });
      }
    }

    // Clear refresh token cookie
    res.setHeader(
      'Set-Cookie',
      cookie.serialize('refreshToken', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 0,
        path: '/',
      })
    );

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error: any) {
    console.error('Logout error:', error);
    // Still clear cookie even if there's an error
    res.setHeader(
      'Set-Cookie',
      cookie.serialize('refreshToken', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 0,
        path: '/',
      })
    );
    res.status(200).json({ message: 'Logged out successfully' });
  }
}


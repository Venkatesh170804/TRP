/**
 * Get Current User Session API
 * GET /api/auth/me
 * Returns current authenticated user data
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { verifyAccessToken, verifyRefreshToken } from '../../../lib/auth';
import cookie from 'cookie';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Try access token first
    const authHeader = req.headers.authorization;
    const accessToken = authHeader?.replace('Bearer ', '') || null;

    let userId: string | null = null;

    if (accessToken) {
      const payload = verifyAccessToken(accessToken);
      if (payload) {
        userId = payload.userId;
      }
    }

    // If no access token, try refresh token
    if (!userId) {
      const cookies = cookie.parse(req.headers.cookie || '');
      const refreshToken = cookies.refreshToken;
      if (refreshToken) {
        const payload = verifyRefreshToken(refreshToken);
        if (payload) {
          userId = payload.userId;
        }
      }
    }

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Get full user data including meta
    const user = await prisma.user.findUnique({
      where: { id: userId },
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

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Extract profilePic from meta
    const meta = user.meta || {};
    const metaObj = typeof meta === 'string' ? JSON.parse(meta) : meta;

    res.status(200).json({ 
      user: {
        ...user,
        profilePic: metaObj?.profilePic,
      }
    });
  } catch (error) {
    console.error('Get user session error:', error);
    res.status(500).json({ error: 'Failed to get user session' });
  }
}


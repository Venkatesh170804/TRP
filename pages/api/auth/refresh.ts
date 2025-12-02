/**
 * Refresh Token API Endpoint
 * POST /api/auth/refresh
 * Issues new access token using refresh token
 * Rotates refresh token
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { verifyRefreshToken, generateAccessToken, generateRefreshToken, hashOTP } from '../../../lib/auth';
import cookie from 'cookie';

const REFRESH_TOKEN_EXPIRY_DAYS = 7;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get refresh token from cookie or body
    const refreshToken =
      req.cookies.refreshToken || (req.body.refreshToken as string) || null;

    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token not provided' });
    }

    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    // Find and revoke old session
    const refreshTokenHash = await hashOTP(refreshToken);
    await prisma.session.updateMany({
      where: {
        userId: user.id,
        refreshTokenHash,
        revoked: false,
      },
      data: { revoked: true },
    });

    // Generate new tokens
    const newAccessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
      status: user.status,
    });

    const newRefreshToken = generateRefreshToken({
      userId: user.id,
      role: user.role,
    });

    // Store new refresh token
    const newRefreshTokenHash = await hashOTP(newRefreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    await prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: newRefreshTokenHash,
        userAgent: req.headers['user-agent'] || null,
        ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress || null,
        expiresAt,
      },
    });

    // Set new refresh token as httpOnly cookie
    res.setHeader(
      'Set-Cookie',
      cookie.serialize('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60,
        path: '/',
      })
    );

    res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error: any) {
    console.error('Refresh token error:', error);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
}


/**
 * Verify OTP API Endpoint
 * POST /api/auth/verify-otp
 * Verifies OTP and issues JWT tokens
 * Creates user if new (with role)
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { verifyOTP, generateAccessToken, generateRefreshToken, hashOTP } from '../../../lib/auth';
import { UserRole, UserStatus } from '@prisma/client';
import { z } from 'zod';
import cookie from 'cookie';

const requestSchema = z.object({
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  role: z.enum(['farmer', 'ricemiller', 'driver', 'admin', 'superadmin']),
});

const REFRESH_TOKEN_EXPIRY_DAYS = 7;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { phone, otp, role } = requestSchema.parse(req.body);

    // Get stored OTP
    const storedOTP = await prisma.oTPCode.findUnique({
      where: { phone },
    });

    if (!storedOTP) {
      return res.status(400).json({ error: 'OTP not found. Please request a new OTP.' });
    }

    // Check expiry
    if (new Date() > storedOTP.expiresAt) {
      await prisma.oTPCode.delete({ where: { phone } });
      return res.status(400).json({ error: 'OTP expired. Please request a new OTP.' });
    }

    // Check attempts
    if (storedOTP.attempts >= 5) {
      await prisma.oTPCode.delete({ where: { phone } });
      return res.status(400).json({ error: 'Too many failed attempts. Please request a new OTP.' });
    }

    // Verify OTP
    const isValid = await verifyOTP(otp, storedOTP.codeHash);
    if (!isValid) {
      await prisma.oTPCode.update({
        where: { phone },
        data: { attempts: storedOTP.attempts + 1 },
      });
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // Delete OTP after successful verification
    await prisma.oTPCode.delete({ where: { phone } });

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { phone },
    });

    const needsDetails = !user;

    if (!user) {
      // Create new user with role
      user = await prisma.user.create({
        data: {
          phone,
          role: role as UserRole,
          name: 'User', // Will be updated in details step
          status: role === 'ricemiller' ? UserStatus.pending_kyc : UserStatus.unverified,
        },
      });
    } else if (user.role !== role) {
      return res.status(403).json({ error: 'Phone number already registered with different role' });
    }

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
      status: user.status,
    });

    const refreshToken = generateRefreshToken({
      userId: user.id,
      role: user.role,
    });

    // Store refresh token in session
    const refreshTokenHash = await hashOTP(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    await prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash,
        userAgent: req.headers['user-agent'] || null,
        ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress || null,
        expiresAt,
      },
    });

    // Set refresh token as httpOnly cookie
    res.setHeader(
      'Set-Cookie',
      cookie.serialize('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60,
        path: '/',
      })
    );

    res.status(200).json({
      accessToken,
      refreshToken, // Also return in response for client storage if needed
      needsDetails,
      user: {
        id: user.id,
        role: user.role,
        name: user.name,
        email: user.email || undefined,
        phone: user.phone,
        status: user.status,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
}


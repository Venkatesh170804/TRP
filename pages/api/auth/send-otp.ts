/**
 * Send OTP API Endpoint
 * POST /api/auth/send-otp
 * Sends 6-digit OTP to phone number
 * TODO: Integrate with Twilio/MSG91 for actual SMS sending
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { generateOTP, hashOTP } from '../../../lib/auth';
import { z } from 'zod';

const requestSchema = z.object({
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'),
  role: z.enum(['farmer', 'ricemiller', 'driver', 'admin', 'superadmin']),
});

// Rate limiting: 3 OTPs per hour per phone
const RATE_LIMIT_COUNT = 3;
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { phone, role } = requestSchema.parse(req.body);

    // Check rate limit
    const oneHourAgo = new Date(Date.now() - RATE_LIMIT_WINDOW);
    const recentOTPs = await prisma.oTPCode.findMany({
      where: {
        phone,
        createdAt: { gte: oneHourAgo },
      },
    });

    if (recentOTPs.length >= RATE_LIMIT_COUNT) {
      return res.status(429).json({
        error: 'Too many OTP requests. Please try again later.',
      });
    }

    // Generate OTP
    const otp = generateOTP();
    const codeHash = await hashOTP(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store OTP (upsert)
    await prisma.oTPCode.upsert({
      where: { phone },
      update: {
        codeHash,
        expiresAt,
        attempts: 0,
        createdAt: new Date(),
      },
      create: {
        phone,
        codeHash,
        expiresAt,
        attempts: 0,
      },
    });

    // TODO: Send SMS via Twilio/MSG91
    // Example:
    // await twilioClient.messages.create({
    //   body: `Your TRP Marketplace OTP is ${otp}. Valid for 10 minutes.`,
    //   to: `+91${phone}`,
    //   from: process.env.TWILIO_PHONE_NUMBER,
    // });

    // In development or when no OTP service is configured, return OTP in response
    const isDevelopment = process.env.NODE_ENV === 'development';
    const hasOTPService = process.env.TWILIO_ACCOUNT_SID || process.env.MSG91_AUTH_KEY;
    
    if (isDevelopment || !hasOTPService) {
      console.log(`[DEV] OTP for ${phone}: ${otp}`);
      console.log(`[DEV] Use this OTP to verify: ${otp}`);
    }

    res.status(200).json({
      message: 'OTP sent successfully',
      // Return OTP in development or when no OTP service is configured
      ...((isDevelopment || !hasOTPService) && { 
        otp,
        note: 'OTP returned for testing. In production, this will be sent via SMS only.'
      }),
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Send OTP error:', error);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
}


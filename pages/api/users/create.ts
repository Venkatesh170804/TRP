/**
 * Create User API Endpoint
 * POST /api/users/create
 * Creates user with role-specific details
 * Requires authentication (from OTP flow)
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { hashPassword, verifyAccessToken } from '../../../lib/auth';
import { UserRole, UserStatus } from '@prisma/client';
import { z } from 'zod';

const baseSchema = z.object({
  role: z.enum(['farmer', 'ricemiller', 'driver', 'admin', 'superadmin']),
  phone: z.string().regex(/^\d{10}$/),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace('Bearer ', '') || req.cookies.accessToken;
    
    console.log('Create user request:', {
      hasAuthHeader: !!authHeader,
      hasToken: !!token,
      phone: req.body.phone,
    });

    if (!token) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    console.log('Token payload:', payload);

    const baseData = baseSchema.parse(req.body);

    // Verify user exists and matches token
    const existingUser = await prisma.user.findUnique({
      where: { phone: baseData.phone },
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found. Please complete OTP verification first.' });
    }

    console.log('Existing user:', {
      id: existingUser.id,
      phone: existingUser.phone,
      tokenUserId: payload.userId,
      match: existingUser.id === payload.userId,
    });

    // Verify the token belongs to this user
    if (existingUser.id !== payload.userId) {
      console.error('Token user ID mismatch:', {
        tokenUserId: payload.userId,
        dbUserId: existingUser.id,
        phone: baseData.phone,
      });
      return res.status(403).json({ error: 'Token does not match user. Please sign in again.' });
    }

    // Role-specific data
    let updateData: any = {};

    // Update name if provided (required for all roles)
    if (req.body.name && req.body.name.trim() !== '') {
      updateData.name = req.body.name.trim();
    } else if (existingUser.name === 'User') {
      // Keep default if no name provided
      updateData.name = existingUser.name;
    }

    // Update email if provided (required for ricemiller/admin)
    if (baseData.email && baseData.email.trim() !== '') {
      updateData.email = baseData.email.trim();
    }

    // Update password if provided (required for ricemiller/admin)
    if (baseData.password && baseData.password.trim() !== '') {
      updateData.passwordHash = await hashPassword(baseData.password);
    }

    // Role-specific metadata
    const meta: any = {};

    switch (baseData.role) {
      case 'farmer':
        meta.village = req.body.village;
        meta.district = req.body.district;
        meta.state = req.body.state;
        meta.gps = req.body.gps;
        meta.yield = req.body.yield;
        meta.unit = req.body.unit;
        break;

      case 'ricemiller':
        meta.businessName = req.body.businessName;
        meta.contactPerson = req.body.contactPerson;
        meta.address = req.body.address;
        meta.gst = req.body.gst;
        meta.pan = req.body.pan;
        meta.capacity = req.body.capacity;
        break;

      case 'driver':
        meta.vehicleType = req.body.vehicleType;
        meta.vehicleNumber = req.body.vehicleNumber;
        meta.capacity = req.body.capacity;
        meta.regions = req.body.regions;
        break;

      case 'admin':
      case 'superadmin':
        // Admin code verification would happen here
        // For now, just update basic info
        break;
    }

    // Only set meta if it has content
    if (Object.keys(meta).length > 0) {
      updateData.meta = meta;
    }

    // Log what we're updating for debugging
    console.log('Updating user with data:', {
      userId: existingUser.id,
      updateData,
      requestBody: req.body,
    });

    // Update user
    const user = await prisma.user.update({
      where: { id: existingUser.id },
      data: updateData,
    });

    console.log('User updated successfully:', {
      id: user.id,
      name: user.name,
      email: user.email,
      hasPassword: !!user.passwordHash,
      status: user.status,
    });

    res.status(200).json({
      message: 'User created successfully',
      user: {
        id: user.id,
        role: user.role,
        name: user.name,
        email: user.email,
        phone: user.phone,
        status: user.status,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
}


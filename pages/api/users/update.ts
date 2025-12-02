/**
 * Update User Profile API Endpoint
 * PUT /api/users/update
 * Updates authenticated user's profile information
 * Requires authentication
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { hashPassword, verifyAccessToken } from '../../../lib/auth';
import { UserRole } from '@prisma/client';
import { z } from 'zod';

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional().nullable(),
  password: z.string().min(6).optional(),
  // Role-specific metadata
  village: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  gps: z.string().optional(),
  yield: z.string().optional(),
  unit: z.string().optional(),
  businessName: z.string().optional(),
  contactPerson: z.string().optional(),
  address: z.string().optional(),
  gst: z.string().optional(),
  pan: z.string().optional(),
  capacity: z.string().optional(),
  vehicleType: z.string().optional(),
  vehicleNumber: z.string().optional(),
  regions: z.string().optional(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'PUT') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace('Bearer ', '') || req.cookies.accessToken;

    if (!token) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Get current user
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Validate request body
    const validatedData = updateSchema.parse(req.body);

    // Build update data
    const updateData: any = {};

    // Update name if provided
    if (validatedData.name) {
      updateData.name = validatedData.name.trim();
    }

    // Update email if provided (check for uniqueness)
    if (validatedData.email !== undefined) {
      if (validatedData.email && validatedData.email.trim() !== '') {
        // Check if email is already taken by another user
        const existingUser = await prisma.user.findUnique({
          where: { email: validatedData.email.trim() },
        });
        if (existingUser && existingUser.id !== user.id) {
          return res.status(400).json({ error: 'Email already in use' });
        }
        updateData.email = validatedData.email.trim();
      } else {
        updateData.email = null;
      }
    }

    // Update password if provided
    if (validatedData.password) {
      updateData.passwordHash = await hashPassword(validatedData.password);
    }

    // Role-specific metadata
    const meta: any = user.meta ? { ...(user.meta as object) } : {};

    switch (user.role) {
      case 'farmer':
        if (validatedData.village !== undefined) meta.village = validatedData.village;
        if (validatedData.district !== undefined) meta.district = validatedData.district;
        if (validatedData.state !== undefined) meta.state = validatedData.state;
        if (validatedData.gps !== undefined) meta.gps = validatedData.gps;
        if (validatedData.yield !== undefined) meta.yield = validatedData.yield;
        if (validatedData.unit !== undefined) meta.unit = validatedData.unit;
        break;

      case 'ricemiller':
        if (validatedData.businessName !== undefined) meta.businessName = validatedData.businessName;
        if (validatedData.contactPerson !== undefined) meta.contactPerson = validatedData.contactPerson;
        if (validatedData.address !== undefined) meta.address = validatedData.address;
        if (validatedData.gst !== undefined) meta.gst = validatedData.gst;
        if (validatedData.pan !== undefined) meta.pan = validatedData.pan;
        if (validatedData.capacity !== undefined) meta.capacity = validatedData.capacity;
        break;

      case 'driver':
        if (validatedData.vehicleType !== undefined) meta.vehicleType = validatedData.vehicleType;
        if (validatedData.vehicleNumber !== undefined) meta.vehicleNumber = validatedData.vehicleNumber;
        if (validatedData.capacity !== undefined) meta.capacity = validatedData.capacity;
        if (validatedData.regions !== undefined) meta.regions = validatedData.regions;
        break;

      case 'admin':
      case 'superadmin':
        // Admins can update basic info only
        break;
    }

    // Update meta if it has content
    if (Object.keys(meta).length > 0) {
      updateData.meta = meta;
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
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

    res.status(200).json({
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
}


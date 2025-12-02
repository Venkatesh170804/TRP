/**
 * Verify KYC API Endpoint
 * POST /api/users/verify-kyc
 * Admin-only endpoint to approve/reject KYC documents
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { requireAuth, AuthenticatedRequest } from '../../../lib/middleware';
import { UserRole, KYCStatus, UserStatus } from '@prisma/client';
import { z } from 'zod';

const requestSchema = z.object({
  kycDocId: z.string(),
  status: z.enum(['approved', 'rejected']),
  notes: z.string().optional(),
});

export default async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Require admin or superadmin role
    requireAuth('admin', 'superadmin')(req, res, async () => {
      const { kycDocId, status, notes } = requestSchema.parse(req.body);

      // Get KYC document
      const kycDoc = await prisma.kYCDoc.findUnique({
        where: { id: kycDocId },
        include: { user: true },
      });

      if (!kycDoc) {
        return res.status(404).json({ error: 'KYC document not found' });
      }

      // Update KYC document
      const updatedKycDoc = await prisma.kYCDoc.update({
        where: { id: kycDocId },
        data: {
          status: status === 'approved' ? KYCStatus.approved : KYCStatus.rejected,
          notes,
          verifiedAt: new Date(),
          verifiedBy: req.user!.userId,
        },
      });

      // Update user status if approved
      if (status === 'approved') {
        await prisma.user.update({
          where: { id: kycDoc.userId },
          data: {
            status: UserStatus.verified,
          },
        });

        // TODO: Send notification email to user
      }

      res.status(200).json({
        message: `KYC document ${status} successfully`,
        kycDoc: updatedKycDoc,
      });
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Verify KYC error:', error);
    res.status(500).json({ error: 'Failed to verify KYC' });
  }
}


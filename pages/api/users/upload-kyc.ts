/**
 * Upload KYC Document API Endpoint
 * POST /api/users/upload-kyc
 * Uploads KYC document (Aadhaar, PAN, License, etc.)
 * TODO: Integrate with S3/Supabase Storage
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { verifyAccessToken } from '../../../lib/auth';
import { DocType, KYCStatus } from '@prisma/client';
import { z } from 'zod';
import formidable from 'formidable';
import fs from 'fs';
import path from 'path';

// Disable default body parser for file uploads
export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Verify authentication
    const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies.accessToken;
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Parse form data
    const form = formidable({
      maxFileSize: MAX_FILE_SIZE,
      keepExtensions: true,
    });

    const [fields, files] = await form.parse(req);
    const file = Array.isArray(files.file) ? files.file[0] : files.file;
    const docType = Array.isArray(fields.docType) ? fields.docType[0] : fields.docType;

    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    if (!docType) {
      return res.status(400).json({ error: 'Document type required' });
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.mimetype || '')) {
      return res.status(400).json({ error: 'Invalid file type. Only JPG, PNG, and PDF allowed.' });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return res.status(400).json({ error: 'File size exceeds 5MB limit' });
    }

    // TODO: Upload to S3/Supabase Storage
    // For now, save to public/uploads (not recommended for production)
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'kyc');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const fileName = `${payload.userId}-${Date.now()}-${file.originalFilename}`;
    const filePath = path.join(uploadDir, fileName);

    // Move file
    const fileData = fs.readFileSync(file.filepath);
    fs.writeFileSync(filePath, fileData);
    fs.unlinkSync(file.filepath); // Delete temp file

    // TODO: Replace with actual storage URL
    const fileUrl = `/uploads/kyc/${fileName}`;

    // Create KYC document record
    const kycDoc = await prisma.kYCDoc.create({
      data: {
        userId: payload.userId,
        docType: docType as DocType,
        fileUrl,
        status: KYCStatus.pending,
      },
    });

    res.status(200).json({
      message: 'KYC document uploaded successfully',
      kycDoc: {
        id: kycDoc.id,
        docType: kycDoc.docType,
        status: kycDoc.status,
      },
    });
  } catch (error: any) {
    console.error('Upload KYC error:', error);
    res.status(500).json({ error: 'Failed to upload KYC document' });
  }
}


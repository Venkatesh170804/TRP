/**
 * Upload Profile Picture API Endpoint
 * POST /api/users/upload-profile-pic
 * Uploads user profile picture
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/db';
import { verifyAccessToken } from '../../../lib/auth';
import formidable from 'formidable';
import fs from 'fs';
import path from 'path';

// Disable default body parser for file uploads
export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];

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
    const file = Array.isArray(files.profilePic) ? files.profilePic[0] : files.profilePic;

    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.mimetype || '')) {
      return res.status(400).json({ error: 'Invalid file type. Only JPG, PNG, and WEBP allowed.' });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return res.status(400).json({ error: 'File size exceeds 2MB limit' });
    }

    // Create upload directory if it doesn't exist
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'profile-pics');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Generate unique filename
    const fileExt = path.extname(file.originalFilename || '');
    const fileName = `${payload.userId}-${Date.now()}${fileExt}`;
    const filePath = path.join(uploadDir, fileName);

    // Move file
    const fileData = fs.readFileSync(file.filepath);
    fs.writeFileSync(filePath, fileData);
    fs.unlinkSync(file.filepath); // Delete temp file

    // Get file URL
    const fileUrl = `/uploads/profile-pics/${fileName}`;

    // Get current user to preserve existing meta
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    // Update user with profile picture URL
    // Store in meta field for now (can be moved to separate field later)
    const meta = user?.meta ? (typeof user.meta === 'string' ? JSON.parse(user.meta) : user.meta) : {};
    meta.profilePic = fileUrl;

    await prisma.user.update({
      where: { id: payload.userId },
      data: {
        meta: meta,
      },
    });

    res.status(200).json({
      message: 'Profile picture uploaded successfully',
      profilePic: fileUrl,
    });
  } catch (error: any) {
    console.error('Upload profile picture error:', error);
    res.status(500).json({ error: 'Failed to upload profile picture' });
  }
}


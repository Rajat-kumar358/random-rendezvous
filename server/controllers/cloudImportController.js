import axios from 'axios';
import Document from '../models/Document.js';
import ActivityLog from '../models/ActivityLog.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// File size limit: 50MB
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// Allowed file types
const ALLOWED_TYPES = {
  'application/pdf': 'pdf',
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/gif': 'image',
  'image/webp': 'image',
  'application/msword': 'document',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'document',
  'application/vnd.ms-excel': 'document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'document',
};

// Helper to log activity
const logActivity = async (userId, action, documentId = null, folderId = null, details = '') => {
  await ActivityLog.create({
    userId,
    action,
    documentId,
    folderId,
    details,
  });
};

// Detect file type from content-type header
const detectFileType = (contentType) => {
  return ALLOWED_TYPES[contentType] || 'other';
};

// Detect file extension from content-disposition or URL
const detectFileExtension = (contentDisposition, url) => {
  // Try content-disposition first
  if (contentDisposition) {
    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (filenameMatch) {
      const filename = filenameMatch[1].replace(/['"]/g, '');
      return path.extname(filename).toLowerCase();
    }
  }
  
  // Try URL extension
  if (url) {
    const urlPath = new URL(url).pathname;
    const ext = path.extname(urlPath).toLowerCase();
    if (ext) return ext;
  }
  
  return '.bin';
};

// Get mime type from extension
const getMimeTypeFromExtension = (ext) => {
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  };
  return mimeTypes[ext] || 'application/octet-stream';
};

// @desc    Import document from URL (Google Drive, Dropbox, etc.)
// @route   POST /api/documents/import-url
// @access  Private
export const importFromUrl = async (req, res) => {
  try {
    const { url, folderId, name } = req.body;

    if (!url) {
      return res.status(400).json({ message: 'URL is required' });
    }

    // Validate URL
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch (error) {
      return res.status(400).json({ message: 'Invalid URL format' });
    }

    const userId = req.user._id;
    const uploadDir = path.join(__dirname, '../../uploads');
    
    // Ensure uploads directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Download the file
    const response = await axios({
      method: 'get',
      url: url,
      responseType: 'arraybuffer',
      maxContentLength: MAX_FILE_SIZE + 1024 * 1024, // Allow slightly more for checking
      maxBodyLength: MAX_FILE_SIZE + 1024 * 1024,
      headers: {
        'User-Agent': 'DocVault/1.0',
      },
    });

    // Check file size
    const fileSize = Buffer.byteLength(response.data);
    if (fileSize > MAX_FILE_SIZE) {
      return res.status(400).json({ message: `File exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit` });
    }

    // Detect file type
    const contentType = response.headers['content-type'];
    const contentDisposition = response.headers['content-disposition'];
    const ext = detectFileExtension(contentDisposition, url);
    const mimeType = contentType || getMimeTypeFromExtension(ext);
    const docType = detectFileType(mimeType);

    if (docType === 'other' && !ALLOWED_TYPES[mimeType]) {
      return res.status(400).json({ message: 'File type not supported' });
    }

    // Generate filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const originalName = name || `imported${ext}`;
    const filename = `${uniqueSuffix}${ext}`;
    const filePath = path.join(uploadDir, filename);

    // Save file
    fs.writeFileSync(filePath, Buffer.from(response.data));

    // Create document record
    const document = await Document.create({
      userId,
      name: path.parse(originalName).name,
      originalName: originalName,
      mimeType: mimeType,
      size: fileSize,
      path: filePath,
      folderId: folderId || null,
      docType: docType,
    });

    // Log activity
    await logActivity(userId, 'upload', document._id, folderId, `Imported from URL: ${originalName}`);

    res.status(201).json(document);
  } catch (error) {
    console.error('Import from URL error:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      return res.status(400).json({ message: 'Could not connect to the provided URL' });
    }
    
    if (error.response) {
      if (error.response.status === 404) {
        return res.status(400).json({ message: 'File not found at the provided URL' });
      }
      if (error.response.status === 403) {
        return res.status(400).json({ message: 'Access denied to the provided URL. Make sure the file is publicly accessible.' });
      }
    }

    if (error.message.includes('maxContentLength')) {
      return res.status(400).json({ message: 'File is too large to download' });
    }

    res.status(500).json({ message: 'Failed to import file from URL' });
  }
};

// @desc    Get supported URL patterns
// @route   GET /api/documents/import-url info
// @access  Private
export const getImportInfo = async (req, res) => {
  res.json({
    supportedProviders: [
      {
        name: 'Google Drive',
        patterns: ['drive.google.com', 'docs.google.com'],
        note: 'Make sure the file is set to "Anyone with the link"',
      },
      {
        name: 'Dropbox',
        patterns: ['dropbox.com', 'www.dropbox.com'],
        note: 'Make sure the file sharing is enabled',
      },
      {
        name: 'OneDrive',
        patterns: ['1drv.ms', 'onedrive.live.com'],
        note: 'Make sure the file is set to "Anyone with the link"',
      },
      {
        name: 'Direct URL',
        patterns: ['Any direct file URL'],
        note: 'URL must point directly to a file (not a webpage)',
      },
    ],
    supportedFileTypes: Object.keys(ALLOWED_TYPES),
    maxFileSize: `${MAX_FILE_SIZE / 1024 / 1024}MB`,
  });
};

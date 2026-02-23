import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { protect } from '../middleware/authMiddleware.js';
import {
  uploadDocuments,
  getDocuments,
  getDocument,
  updateDocument,
  toggleFavorite,
  deleteDocument,
  restoreDocument,
  permanentDeleteDocument,
  downloadDocument,
  getPreviewUrl,
  getFile,
  moveDocument,
  bulkOperation,
  getExpiringDocuments,
  getPopularDocuments,
  getDocumentStats,
  generateQRCode,
  setDocumentPassword,
  verifyDocumentPassword,
  reorderDocuments,
} from '../controllers/documentController.js';
import {
  importFromUrl,
  getImportInfo,
} from '../controllers/cloudImportController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

const router = express.Router();

// All routes require authentication
router.use(protect);

// Upload documents (multiple files)
router.post('/upload', upload.array('files', 10), uploadDocuments);

// Get all documents with filters
router.get('/', getDocuments);

// Get expiring documents
router.get('/expiring', getExpiringDocuments);

// Get popular documents
router.get('/popular', getPopularDocuments);

// Get document statistics
router.get('/stats', getDocumentStats);

// Get single document
router.get('/:id', getDocument);

// Get preview URL
router.get('/:id/preview', getPreviewUrl);

// Get file for preview
router.get('/:id/file', getFile);

// Download document
router.get('/:id/download', downloadDocument);

// Generate QR code
router.get('/:id/qrcode', generateQRCode);

// Set document password
router.put('/:id/password', setDocumentPassword);

// Verify document password
router.post('/:id/verify-password', verifyDocumentPassword);

// Update document
router.put('/:id', updateDocument);

// Toggle favorite
router.put('/:id/favorite', toggleFavorite);

// Move document to folder
router.put('/:id/move', moveDocument);

// Restore document
router.put('/:id/restore', restoreDocument);

// Delete document (soft delete)
router.delete('/:id', deleteDocument);

// Permanent delete
router.delete('/:id/permanent', permanentDeleteDocument);

// Bulk operations
router.post('/bulk', bulkOperation);

// Reorder documents (drag & drop)
router.put('/reorder', reorderDocuments);

// Cloud import routes
router.post('/import-url', importFromUrl);
router.get('/import-info', getImportInfo);

export default router;

import mongoose from 'mongoose';
import Document from '../models/Document.js';
import Folder from '../models/Folder.js';
import ActivityLog from '../models/ActivityLog.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';
import bcrypt from 'bcryptjs';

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

// Get document type from mime type
const getDocType = (mimeType) => {
  return ALLOWED_TYPES[mimeType] || 'other';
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

// @desc    Upload documents
// @route   POST /api/documents/upload
// @access  Private
export const uploadDocuments = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const uploadedDocs = [];
    const userId = req.user._id;
    const folderId = req.body.folderId || null;

    for (const file of req.files) {
      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        return res.status(400).json({ message: `File ${file.originalname} exceeds 50MB limit` });
      }

      // Check file type
      const docType = getDocType(file.mimetype);
      if (docType === 'other' && !ALLOWED_TYPES[file.mimetype]) {
        return res.status(400).json({ message: `File type not allowed for ${file.originalname}` });
      }

      // Save file info to database
      const document = await Document.create({
        userId,
        name: path.parse(file.originalname).name,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        path: file.path,
        folderId,
        docType,
      });

      uploadedDocs.push(document);
      
      // Log activity
      await logActivity(userId, 'upload', document._id, folderId, `Uploaded ${file.originalname}`);
    }

    res.status(201).json(uploadedDocs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all documents for user
// @route   GET /api/documents
// @access  Private
export const getDocuments = async (req, res) => {
  try {
    const { folderId, search, type, favorite, deleted, tags, page = 1, limit = 50 } = req.query;
    const userId = req.user._id;

    const query = { userId };
    
    // Handle deleted filter separately to allow both string 'true' and boolean true
    if (deleted === 'true' || deleted === true) {
      query.isDeleted = true;
    }

    if (folderId) {
      query.folderId = folderId === 'null' ? null : folderId;
    }

    if (search) {
      // Use regex for partial match search across name, tags, notes, and ocrText
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
        { ocrText: { $regex: search, $options: 'i' } }
      ];
    }

    if (type) {
      query.docType = type;
    }

    if (favorite === 'true') {
      query.isFavorite = true;
    }

    if (tags) {
      query.tags = { $in: tags.split(',') };
    }

    const skip = (page - 1) * limit;

    const documents = await Document.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Document.countDocuments(query);

    res.json({
      documents,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single document
// @route   GET /api/documents/:id
// @access  Private
export const getDocument = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    res.json(document);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update document (rename, metadata)
// @route   PUT /api/documents/:id
// @access  Private
export const updateDocument = async (req, res) => {
  try {
    const { name, docType, issueDate, expiryDate, notes, tags } = req.body;

    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (name) document.name = name;
    if (docType) document.docType = docType;
    if (issueDate) document.issueDate = issueDate;
    if (expiryDate) document.expiryDate = expiryDate;
    if (notes !== undefined) document.notes = notes;
    if (tags) document.tags = Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim());

    await document.save();

    // Log activity
    await logActivity(req.user._id, 'update', document._id, null, `Updated document metadata`);

    res.json(document);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle favorite
// @route   PUT /api/documents/:id/favorite
// @access  Private
export const toggleFavorite = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    document.isFavorite = !document.isFavorite;
    await document.save();

    // Log activity
    await logActivity(
      req.user._id,
      'favorite',
      document._id,
      null,
      document.isFavorite ? 'Added to favorites' : 'Removed from favorites'
    );

    res.json(document);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Soft delete document (move to trash)
// @route   DELETE /api/documents/:id
// @access  Private
export const deleteDocument = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    document.isDeleted = true;
    document.deletedAt = new Date();
    await document.save();

    // Log activity
    await logActivity(req.user._id, 'delete', document._id, null, 'Moved to trash');

    res.json({ message: 'Document moved to trash' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Restore document from trash
// @route   PUT /api/documents/:id/restore
// @access  Private
export const restoreDocument = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
      isDeleted: true,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found in trash' });
    }

    document.isDeleted = false;
    document.deletedAt = null;
    await document.save();

    // Log activity
    await logActivity(req.user._id, 'restore', document._id, null, 'Restored from trash');

    res.json(document);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Permanently delete document
// @route   DELETE /api/documents/:id/permanent
// @access  Private
export const permanentDeleteDocument = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
      isDeleted: true,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Delete file from storage
    if (document.path && fs.existsSync(document.path)) {
      fs.unlinkSync(document.path);
    }

    // Delete versions
    for (const version of document.versions) {
      if (version.path && fs.existsSync(version.path)) {
        fs.unlinkSync(version.path);
      }
    }

    await document.deleteOne();

    res.json({ message: 'Document permanently deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Download document
// @route   GET /api/documents/:id/download
// @access  Private
export const downloadDocument = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!document.path || !fs.existsSync(document.path)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    // Increment download count and update last downloaded
    document.downloadCount = (document.downloadCount || 0) + 1;
    document.lastDownloadedAt = new Date();
    await document.save();

    // Log activity
    await logActivity(req.user._id, 'download', document._id, null, `Downloaded ${document.originalName}`);

    res.download(document.path, document.originalName);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get document preview URL
// @route   GET /api/documents/:id/preview
// @access  Private
export const getPreviewUrl = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!document.path || !fs.existsSync(document.path)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    // Increment view count and update last viewed
    document.viewCount = (document.viewCount || 0) + 1;
    document.lastViewedAt = new Date();
    await document.save();

    // Generate signed URL (for now, return the file path - in production, use signed URLs)
    const signedUrl = `/api/documents/${document._id}/file`;

    res.json({
      url: signedUrl,
      mimeType: document.mimeType,
      name: document.name,
      viewCount: document.viewCount,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get file for preview
// @route   GET /api/documents/:id/file
// @access  Private
export const getFile = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!document.path || !fs.existsSync(document.path)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${document.originalName}"`);
    res.sendFile(document.path);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Move document to folder
// @route   PUT /api/documents/:id/move
// @access  Private
export const moveDocument = async (req, res) => {
  try {
    const { folderId } = req.body;

    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    document.folderId = folderId === 'null' ? null : folderId;
    await document.save();

    // Log activity
    await logActivity(req.user._id, 'move', document._id, folderId, 'Moved to folder');

    res.json(document);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Bulk operations
// @route   POST /api/documents/bulk
// @access  Private
export const bulkOperation = async (req, res) => {
  try {
    const { operation, documentIds, folderId, tags } = req.body;

    if (!documentIds || !Array.isArray(documentIds)) {
      return res.status(400).json({ message: 'Document IDs required' });
    }

    const userId = req.user._id;
    let result = { success: 0, failed: 0 };

    for (const docId of documentIds) {
      try {
        const document = await Document.findOne({ _id: docId, userId });
        
        if (!document) {
          result.failed++;
          continue;
        }

        switch (operation) {
          case 'delete':
            document.isDeleted = true;
            document.deletedAt = new Date();
            await document.save();
            await logActivity(userId, 'delete', document._id, null, 'Bulk delete');
            break;
          case 'restore':
            document.isDeleted = false;
            document.deletedAt = null;
            await document.save();
            await logActivity(userId, 'restore', document._id, null, 'Bulk restore');
            break;
          case 'move':
            document.folderId = folderId === 'null' ? null : folderId;
            await document.save();
            await logActivity(userId, 'move', document._id, folderId, 'Bulk move');
            break;
          case 'tag':
            if (tags) {
              const newTags = Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim());
              document.tags = [...new Set([...document.tags, ...newTags])];
              await document.save();
              await logActivity(userId, 'tag', document._id, null, 'Bulk tag');
            }
            break;
          case 'favorite':
            document.isFavorite = true;
            await document.save();
            await logActivity(userId, 'favorite', document._id, null, 'Bulk favorite');
            break;
        }
        result.success++;
      } catch (err) {
        result.failed++;
      }
    }

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get expiring documents
// @route   GET /api/documents/expiring
// @access  Private
export const getExpiringDocuments = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const userId = req.user._id;

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(days));

    const documents = await Document.find({
      userId,
      isDeleted: false,
      expiryDate: {
        $gte: new Date(),
        $lte: futureDate,
      },
    }).sort({ expiryDate: 1 });

    res.json(documents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get popular documents
// @route   GET /api/documents/popular
// @access  Private
export const getPopularDocuments = async (req, res) => {
  try {
    const { sortBy = 'total', limit = 10 } = req.query;
    const userId = req.user._id;

    let sortOption;
    switch (sortBy) {
      case 'views':
        sortOption = { viewCount: -1 };
        break;
      case 'downloads':
        sortOption = { downloadCount: -1 };
        break;
      case 'total':
      default:
        // Sort by combined view + download count
        sortOption = [
          { $addFields: { totalEngagement: { $add: ['$viewCount', '$downloadCount'] } } },
          { $sort: { totalEngagement: -1 } }
        ];
        break;
    }

    let documents;
    if (sortBy === 'total') {
      // Use aggregation for total engagement sorting
      documents = await Document.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId), isDeleted: false } },
        { $addFields: { totalEngagement: { $add: ['$viewCount', '$downloadCount'] } } },
        { $sort: { totalEngagement: -1 } },
        { $limit: parseInt(limit) }
      ]);
    } else {
      documents = await Document.find({ userId, isDeleted: false })
        .sort(sortOption)
        .limit(parseInt(limit));
    }

    res.json(documents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get document statistics
// @route   GET /api/documents/stats
// @access  Private
export const getDocumentStats = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get total documents
    const totalDocs = await Document.countDocuments({ userId, isDeleted: false });

    // Get total views and downloads
    const stats = await Document.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), isDeleted: false } },
      {
        $group: {
          _id: null,
          totalViews: { $sum: '$viewCount' },
          totalDownloads: { $sum: '$downloadCount' },
          totalSize: { $sum: '$size' },
        }
      }
    ]);

    // Get most viewed
    const mostViewed = await Document.find({ userId, isDeleted: false })
      .sort({ viewCount: -1 })
      .limit(5)
      .select('name viewCount');

    // Get most downloaded
    const mostDownloaded = await Document.find({ userId, isDeleted: false })
      .sort({ downloadCount: -1 })
      .limit(5)
      .select('name downloadCount');

    res.json({
      totalDocuments: totalDocs,
      totalViews: stats[0]?.totalViews || 0,
      totalDownloads: stats[0]?.totalDownloads || 0,
      totalStorageUsed: stats[0]?.totalSize || 0,
      mostViewed,
      mostDownloaded,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate QR code for document
// @route   GET /api/documents/:id/qrcode
// @access  Private
export const generateQRCode = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Get base URL from environment or use default
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const documentUrl = `${baseUrl}/dashboard?doc=${document._id}`;

    // Generate QR code as data URL
    const qrCodeDataUrl = await QRCode.toDataURL(documentUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });

    res.json({
      qrCode: qrCodeDataUrl,
      documentUrl,
      documentName: document.name,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Set password protection on document
// @route   PUT /api/documents/:id/password
// @access  Private
export const setDocumentPassword = async (req, res) => {
  try {
    const { password, enable } = req.body;

    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (enable === false) {
      // Remove password protection
      document.isPasswordProtected = false;
      document.passwordHash = null;
    } else if (password) {
      // Set password
      const salt = await bcrypt.genSalt(10);
      document.passwordHash = await bcrypt.hash(password, salt);
      document.isPasswordProtected = true;
    }

    await document.save();

    res.json({ 
      isPasswordProtected: document.isPasswordProtected,
      message: document.isPasswordProtected ? 'Password protection enabled' : 'Password protection removed'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify document password
// @route   POST /api/documents/:id/verify-password
// @access  Private
export const verifyDocumentPassword = async (req, res) => {
  try {
    const { password } = req.body;

    const document = await Document.findOne({
      _id: req.params.id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!document.isPasswordProtected) {
      return res.status(400).json({ message: 'Document is not password protected' });
    }

    const isMatch = await bcrypt.compare(password, document.passwordHash);
    
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect password' });
    }

    // Log activity
    await logActivity(document.userId, 'view', document._id, null, 'Viewed password protected document');

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reorder documents (drag & drop)
// @route   PUT /api/documents/reorder
// @access  Private
export const reorderDocuments = async (req, res) => {
  try {
    const { documentIds, folderId } = req.body;

    if (!documentIds || !Array.isArray(documentIds)) {
      return res.status(400).json({ message: 'Document IDs required' });
    }

    const userId = req.user._id;

    // Update sort order for each document
    for (let i = 0; i < documentIds.length; i++) {
      await Document.findOneAndUpdate(
        { _id: documentIds[i], userId },
        { sortOrder: i }
      );
    }

    res.json({ message: 'Documents reordered' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

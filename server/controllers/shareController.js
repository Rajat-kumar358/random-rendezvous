import Share from '../models/Share.js';
import Document from '../models/Document.js';
import User from '../models/User.js';
import fs from 'fs';
import path from 'path';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Create share link with watermark settings
// @route   POST /api/shares
// @access  Private
export const createShare = async (req, res) => {
  try {
    const { documentId, accessType, expiresAt, password, pin, oneTimeAccess, maxOpens, watermark } = req.body;

    // Verify document exists and belongs to user
    const document = await Document.findOne({
      _id: documentId,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Create share record
    const share = await Share.create({
      documentId,
      userId: req.user._id,
      accessType: accessType || 'view',
      expiresAt: expiresAt || null,
      password: password || null,
      pin: pin || null,
      oneTimeAccess: oneTimeAccess || false,
      maxOpens: maxOpens || null,
      watermark: {
        enabled: watermark?.enabled || false,
        text: watermark?.text || '',
        includeEmail: watermark?.includeEmail ?? true,
        includeDate: watermark?.includeDate ?? true,
        position: watermark?.position || 'diagonal',
        opacity: watermark?.opacity || 0.3,
        fontSize: watermark?.fontSize || 24,
      },
    });

    // Generate share token
    const shareToken = Buffer.from(`${share._id}:${Date.now()}`).toString('base64');

    res.status(201).json({
      shareId: share._id,
      shareToken,
      expiresAt: share.expiresAt,
      accessType: share.accessType,
      watermark: share.watermark,
    });
  } catch (error) {
    console.error('Create share error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all shares for user's document
// @route   GET /api/shares
// @access  Private
export const getShares = async (req, res) => {
  try {
    const shares = await Share.find({ userId: req.user._id })
      .populate('documentId', 'name originalName')
      .sort({ createdAt: -1 });

    res.json(shares);
  } catch (error) {
    console.error('Get shares error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete share
// @route   DELETE /api/shares/:id
// @access  Private
export const deleteShare = async (req, res) => {
  try {
    const share = await Share.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!share) {
      return res.status(404).json({ message: 'Share not found' });
    }

    await share.deleteOne();
    res.json({ message: 'Share deleted successfully' });
  } catch (error) {
    console.error('Delete share error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Access shared document
// @route   GET /api/shares/:token/access
// @access  Public (with optional password/pin)
export const accessSharedDocument = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, pin } = req.body;

    // Decode token
    let shareId;
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      shareId = decoded.split(':')[0];
    } catch {
      return res.status(400).json({ message: 'Invalid share token' });
    }

    const share = await Share.findById(shareId).populate('documentId');

    if (!share) {
      return res.status(404).json({ message: 'Share not found' });
    }

    // Check expiration
    if (share.expiresAt && new Date() > share.expiresAt) {
      return res.status(410).json({ message: 'Share link has expired' });
    }

    // Check one-time access
    if (share.oneTimeAccess && share.used) {
      return res.status(410).json({ message: 'This link has already been used' });
    }

    // Check max opens
    if (share.maxOpens && share.openCount >= share.maxOpens) {
      return res.status(410).json({ message: 'Maximum access limit reached' });
    }

    // Check password
    if (share.password && share.password !== password) {
      return res.status(401).json({ message: 'Invalid password' });
    }

    // Check PIN
    if (share.pin && share.pin !== pin) {
      return res.status(401).json({ message: 'Invalid PIN' });
    }

    // Get the document
    const document = await Document.findById(share.documentId._id);

    if (!document || !fs.existsSync(document.path)) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Update access count
    share.openCount += 1;
    share.accessLog.push({
      accessedAt: new Date(),
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
    });

    if (share.oneTimeAccess) {
      share.used = true;
    }

    await share.save();

    // If watermark is enabled, apply it
    if (share.watermark.enabled) {
      if (document.mimeType === 'application/pdf') {
        try {
          const watermarkedPath = await applyWatermark(document, share);
          return res.json({
            url: `/api/shares/${token}/file`,
            watermarkedPath,
            mimeType: document.mimeType,
            name: document.originalName,
          });
        } catch (watermarkError) {
          console.error('Watermark error:', watermarkError);
          // Return original file if watermark fails
        }
      }
    }

    res.json({
      url: `/api/shares/${token}/file`,
      mimeType: document.mimeType,
      name: document.originalName,
    });
  } catch (error) {
    console.error('Access share error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get shared file
// @route   GET /api/shares/:token/file
// @access  Public
export const getSharedFile = async (req, res) => {
  try {
    const { token } = req.params;

    let shareId;
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      shareId = decoded.split(':')[0];
    } catch {
      return res.status(400).json({ message: 'Invalid share token' });
    }

    const share = await Share.findById(shareId);

    if (!share) {
      return res.status(404).json({ message: 'Share not found' });
    }

    const document = await Document.findById(share.documentId);

    if (!document || !fs.existsSync(document.path)) {
      return res.status(404).json({ message: 'Document not found' });
    }

    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${document.originalName}"`);
    res.sendFile(document.path);
  } catch (error) {
    console.error('Get shared file error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Helper function to apply watermark to PDF
const applyWatermark = async (document, share) => {
  try {
    const pdfBytes = fs.readFileSync(document.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const watermarkText = buildWatermarkText(document, share);

    for (const page of pages) {
      const { width, height } = page.getSize();
      const fontSize = share.watermark.fontSize || 24;
      const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);

      let x, y;
      switch (share.watermark.position) {
        case 'center':
          x = (width - textWidth) / 2;
          y = height / 2;
          break;
        case 'corner':
          x = 50;
          y = 50;
          break;
        case 'diagonal':
        default:
          x = (width - textWidth) / 2;
          y = height / 2;
          break;
      }

      page.drawText(watermarkText, {
        x,
        y,
        size: fontSize,
        font,
        color: rgb(0.5, 0.5, 0.5),
        opacity: share.watermark.opacity || 0.3,
        rotate: share.watermark.position === 'diagonal' ? 45 : 0,
      });
    }

    const modifiedPdfBytes = await pdfDoc.save();
    
    // Save watermarked version
    const watermarkedPath = document.path.replace('.pdf', '_watermarked.pdf');
    fs.writeFileSync(watermarkedPath, modifiedPdfBytes);

    return watermarkedPath;
  } catch (error) {
    console.error('Error applying watermark:', error);
    throw error;
  }
};

// Helper to build watermark text
const buildWatermarkText = (document, share) => {
  const parts = [];
  
  if (share.watermark.text) {
    parts.push(share.watermark.text);
  }
  
  if (share.watermark.includeEmail) {
    parts.push(`User: ${share.userId}`);
  }
  
  if (share.watermark.includeDate) {
    parts.push(new Date().toLocaleDateString());
  }

  return parts.join(' | ');
};

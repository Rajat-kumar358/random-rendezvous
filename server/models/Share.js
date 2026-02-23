import mongoose from 'mongoose';

const shareSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Access settings
  accessType: {
    type: String,
    enum: ['view', 'download'],
    default: 'view',
  },
  // Expiration
  expiresAt: {
    type: Date,
    default: null,
  },
  // Password protection
  password: {
    type: String,
    default: null,
  },
  // PIN protection (4-6 digit)
  pin: {
    type: String,
    default: null,
  },
  // One-time access
  oneTimeAccess: {
    type: Boolean,
    default: false,
  },
  used: {
    type: Boolean,
    default: false,
  },
  // Watermark settings
  watermark: {
    enabled: {
      type: Boolean,
      default: false,
    },
    text: {
      type: String,
      default: '',
    },
    includeEmail: {
      type: Boolean,
      default: true,
    },
    includeDate: {
      type: Boolean,
      default: true,
    },
    position: {
      type: String,
      enum: ['center', 'corner', 'diagonal'],
      default: 'diagonal',
    },
    opacity: {
      type: Number,
      default: 0.3,
    },
    fontSize: {
      type: Number,
      default: 24,
    },
  },
  // Max open limit
  maxOpens: {
    type: Number,
    default: null,
  },
  openCount: {
    type: Number,
    default: 0,
  },
  // Access log
  accessLog: [{
    accessedAt: {
      type: Date,
      default: Date.now,
    },
    ipAddress: String,
    userAgent: String,
  }],
  // Metadata
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for efficient queries
shareSchema.index({ documentId: 1, userId: 1 });
shareSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Share = mongoose.model('Share', shareSchema);

export default Share;

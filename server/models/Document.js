import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  originalName: {
    type: String,
    required: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  path: {
    type: String,
    required: true,
  },
  folderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Folder',
    default: null,
  },
  docType: {
    type: String,
    enum: ['pdf', 'image', 'document', 'other'],
    default: 'other',
  },
  issueDate: {
    type: Date,
    default: null,
  },
  expiryDate: {
    type: Date,
    default: null,
  },
  notes: {
    type: String,
    default: '',
  },
  tags: [{
    type: String,
    trim: true,
  }],
  isFavorite: {
    type: Boolean,
    default: false,
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
  deletedAt: {
    type: Date,
    default: null,
  },
  versions: [{
    version: Number,
    path: String,
    size: Number,
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  version: {
    type: Number,
    default: 1,
  },
  ocrText: {
    type: String,
    default: '',
  },
  // Popular documents tracking
  viewCount: {
    type: Number,
    default: 0,
  },
  downloadCount: {
    type: Number,
    default: 0,
  },
  lastViewedAt: {
    type: Date,
    default: null,
  },
  lastDownloadedAt: {
    type: Date,
    default: null,
  },
  // Password protection
  isPasswordProtected: {
    type: Boolean,
    default: false,
  },
  passwordHash: {
    type: String,
    default: null,
  },
  // Sort order for drag & drop
  sortOrder: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for search
documentSchema.index({ userId: 1, name: 'text', tags: 'text', notes: 'text', ocrText: 'text' });
documentSchema.index({ userId: 1, isDeleted: 1 });
documentSchema.index({ userId: 1, folderId: 1 });
documentSchema.index({ userId: 1, isFavorite: 1 });
documentSchema.index({ expiryDate: 1 });

// Update timestamp on save
documentSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

const Document = mongoose.model('Document', documentSchema);

export default Document;

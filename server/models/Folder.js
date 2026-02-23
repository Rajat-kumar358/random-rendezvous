import mongoose from 'mongoose';

const folderSchema = new mongoose.Schema({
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
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Folder',
    default: null,
  },
  color: {
    type: String,
    default: '#6b7280', // gray-500
  },
  isPinned: {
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
  // Password protection for folder
  isPasswordProtected: {
    type: Boolean,
    default: false,
  },
  passwordHash: {
    type: String,
    default: null,
  },
  // Permission levels: 'owner', 'edit', 'view', 'no-access'
  permissions: {
    type: String,
    enum: ['owner', 'edit', 'view', 'no-access'],
    default: 'owner',
  },
  // For shared folders - list of users with access
  sharedWith: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    permission: {
      type: String,
      enum: ['edit', 'view'],
      default: 'view',
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  }],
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
folderSchema.index({ userId: 1, parentId: 1 });
folderSchema.index({ userId: 1, isDeleted: 1 });

// Update timestamp on save
folderSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

const Folder = mongoose.model('Folder', folderSchema);

export default Folder;

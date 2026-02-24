import Folder from '../models/Folder.js';
import Document from '../models/Document.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';

// Helper to log activity
const logActivity = async (userId, action, folderId = null, details = '') => {
  await ActivityLog.create({
    userId,
    action,
    folderId,
    details,
  });
};

// @desc    Create folder
// @route   POST /api/folders
// @access  Private
export const createFolder = async (req, res) => {
  try {
    const { name, parentId, color } = req.body;

    const folder = await Folder.create({
      userId: req.user._id,
      name,
      parentId: parentId || null,
      color: color || '#6b7280',
    });

    await logActivity(req.user._id, 'create', folder._id, `Created folder: ${name}`);

    res.status(201).json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all folders for user
// @route   GET /api/folders
// @access  Private
export const getFolders = async (req, res) => {
  try {
    const { parentId } = req.query;
    const userId = req.user._id;

    const query = { userId, isDeleted: false };

    if (parentId) {
      query.parentId = parentId === 'null' ? null : parentId;
    } else {
      // Get root folders by default
      query.parentId = null;
    }

    const folders = await Folder.find(query).sort({ isPinned: -1, sortOrder: 1, name: 1 });

    res.json(folders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get folder tree
// @route   GET /api/folders/tree
// @access  Private
export const getFolderTree = async (req, res) => {
  try {
    const userId = req.user._id;

    const folders = await Folder.find({ userId, isDeleted: false }).sort({ name: 1 });

    // Build tree structure
    const buildTree = (parentId = null) => {
      return folders
        .filter(f => String(f.parentId) === String(parentId))
        .map(folder => ({
          ...folder.toObject(),
          children: buildTree(folder._id),
        }));
    };

    const tree = buildTree();

    res.json(tree);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single folder
// @route   GET /api/folders/:id
// @access  Private
export const getFolder = async (req, res) => {
  try {
    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update folder
// @route   PUT /api/folders/:id
// @access  Private
export const updateFolder = async (req, res) => {
  try {
    const { name, color, isPinned } = req.body;

    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    if (name) folder.name = name;
    if (color) folder.color = color;
    if (isPinned !== undefined) folder.isPinned = isPinned;

    await folder.save();

    await logActivity(req.user._id, 'update', folder._id, `Updated folder: ${folder.name}`);

    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete folder
// @route   DELETE /api/folders/:id
// @access  Private
export const deleteFolder = async (req, res) => {
  try {
    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    // Move all documents in this folder to root
    await Document.updateMany(
      { folderId: folder._id, userId: req.user._id },
      { folderId: null }
    );

    // Move all subfolders to root
    await Folder.updateMany(
      { parentId: folder._id, userId: req.user._id },
      { parentId: null }
    );

    // Soft delete the folder
    folder.isDeleted = true;
    folder.deletedAt = new Date();
    await folder.save();

    await logActivity(req.user._id, 'delete', folder._id, `Deleted folder: ${folder.name}`);

    res.json({ message: 'Folder deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get folder contents (folders + documents)
// @route   GET /api/folders/:id/contents
// @access  Private
export const getFolderContents = async (req, res) => {
  try {
    const folderId = req.params.id;
    const userId = req.user._id;

    // Get subfolders
    const subfolders = await Folder.find({
      userId,
      parentId: folderId,
      isDeleted: false,
    }).sort({ isPinned: -1, name: 1 });

    // Get documents in this folder
    const documents = await Document.find({
      userId,
      folderId,
      isDeleted: false,
    }).sort({ isFavorite: -1, name: 1 });

    res.json({
      subfolders,
      documents,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get trash contents
// @route   GET /api/folders/trash
// @access  Private
export const getTrash = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get deleted documents
    const documents = await Document.find({
      userId,
      isDeleted: true,
    }).sort({ deletedAt: -1 });

    // Get deleted folders
    const folders = await Folder.find({
      userId,
      isDeleted: true,
    }).sort({ deletedAt: -1 });

    res.json({
      documents,
      folders,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Empty trash
// @route   DELETE /api/folders/trash
// @access  Private
export const emptyTrash = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get all deleted documents
    const documents = await Document.find({ userId, isDeleted: true });

    // Delete files from storage
    for (const doc of documents) {
      if (doc.path) {
        const fs = await import('fs');
        if (fs.existsSync(doc.path)) {
          fs.unlinkSync(doc.path);
        }
      }
    }

    // Delete all from database
    await Document.deleteMany({ userId, isDeleted: true });
    await Folder.deleteMany({ userId, isDeleted: true });

    await logActivity(userId, 'delete', null, 'Emptied trash');

    res.json({ message: 'Trash emptied' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Restore folder from trash
// @route   PUT /api/folders/:id/restore
// @access  Private
export const restoreFolder = async (req, res) => {
  try {
    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
      isDeleted: true,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found in trash' });
    }

    folder.isDeleted = false;
    folder.deletedAt = null;
    await folder.save();

    await logActivity(req.user._id, 'restore', folder._id, `Restored folder: ${folder.name}`);

    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Permanently delete folder
// @route   DELETE /api/folders/:id/permanent
// @access  Private
export const permanentDeleteFolder = async (req, res) => {
  try {
    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
      isDeleted: true,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    // Get all documents in this folder (including deleted ones)
    const documents = await Document.find({ 
      folderId: folder._id, 
      userId: req.user._id 
    });

    // Delete all document files from storage
    const fs = await import('fs');
    for (const doc of documents) {
      if (doc.path && fs.existsSync(doc.path)) {
        fs.unlinkSync(doc.path);
      }
    }

    // Delete all documents in this folder
    await Document.deleteMany({ folderId: folder._id, userId: req.user._id });

    // Delete all subfolders (including their contents)
    const subfolders = await Folder.find({ 
      parentId: folder._id, 
      userId: req.user._id 
    });
    
    for (const subfolder of subfolders) {
      const subDocs = await Document.find({ 
        folderId: subfolder._id, 
        userId: req.user._id 
      });
      for (const doc of subDocs) {
        if (doc.path && fs.existsSync(doc.path)) {
          fs.unlinkSync(doc.path);
        }
      }
      await Document.deleteMany({ folderId: subfolder._id, userId: req.user._id });
    }
    
    // Delete subfolders and the main folder
    await Folder.deleteMany({ parentId: folder._id, userId: req.user._id });
    await folder.deleteOne();

    await logActivity(req.user._id, 'delete', folder._id, `Permanently deleted folder: ${folder.name}`);

    res.json({ message: 'Folder permanently deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Set password protection on folder
// @route   PUT /api/folders/:id/password
// @access  Private
export const setPassword = async (req, res) => {
  try {
    const { password, isPasswordProtected } = req.body;

    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    if (isPasswordProtected && password) {
      // Hash the password and enable protection
      const salt = await bcrypt.genSalt(10);
      folder.passwordHash = await bcrypt.hash(password, salt);
      folder.isPasswordProtected = true;
    } else {
      // Remove password protection
      folder.passwordHash = null;
      folder.isPasswordProtected = false;
    }

    await folder.save();

    await logActivity(req.user._id, 'update', folder._id, 
      isPasswordProtected ? 'Enabled password protection' : 'Disabled password protection');

    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify folder password
// @route   POST /api/folders/:id/verify-password
// @access  Private
export const verifyPassword = async (req, res) => {
  try {
    const { password } = req.body;

    const folder = await Folder.findOne({
      _id: req.params.id,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    if (!folder.isPasswordProtected) {
      return res.json({ valid: true });
    }

    const isValid = await bcrypt.compare(password, folder.passwordHash);
    res.json({ valid: isValid });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Set folder permissions
// @route   PUT /api/folders/:id/permissions
// @access  Private
export const setPermissions = async (req, res) => {
  try {
    const { permissions } = req.body;

    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    folder.permissions = permissions;
    await folder.save();

    await logActivity(req.user._id, 'update', folder._id, `Set permissions to: ${permissions}`);

    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reorder folders (drag & drop)
// @route   PUT /api/folders/reorder
// @access  Private
export const reorderFolders = async (req, res) => {
  try {
    const { folderIds } = req.body;

    // Update sort order for each folder
    for (let i = 0; i < folderIds.length; i++) {
      await Folder.findOneAndUpdate(
        { _id: folderIds[i], userId: req.user._id },
        { sortOrder: i }
      );
    }

    res.json({ message: 'Folders reordered' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Share folder with another user
// @route   POST /api/folders/:id/share
// @access  Private
export const shareFolder = async (req, res) => {
  try {
    const { email, permission } = req.body;

    // Find user by email
    const sharedUser = await User.findOne({ email });
    if (!sharedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    // Check if already shared with this user
    const existingShare = folder.sharedWith.find(
      s => String(s.userId) === String(sharedUser._id)
    );

    if (existingShare) {
      // Update existing share
      existingShare.permission = permission;
    } else {
      // Add new share
      folder.sharedWith.push({
        userId: sharedUser._id,
        permission,
      });
    }

    await folder.save();

    await logActivity(req.user._id, 'share', folder._id, `Shared folder with ${email}`);

    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Remove user access from folder
// @route   DELETE /api/folders/:id/share/:userId
// @access  Private
export const removeShare = async (req, res) => {
  try {
    const folder = await Folder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }

    // Remove user from sharedWith
    folder.sharedWith = folder.sharedWith.filter(
      s => String(s.userId) !== req.params.userId
    );

    await folder.save();

    await logActivity(req.user._id, 'share', folder._id, 'Removed user access');

    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

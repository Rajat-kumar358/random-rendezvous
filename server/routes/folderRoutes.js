import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createFolder,
  getFolders,
  getFolderTree,
  getFolder,
  updateFolder,
  deleteFolder,
  getFolderContents,
  getTrash,
  emptyTrash,
  restoreFolder,
  permanentDeleteFolder,
} from '../controllers/folderController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Folder routes
router.post('/', createFolder);
router.get('/', getFolders);
router.get('/tree', getFolderTree);
router.get('/trash', getTrash);
router.delete('/trash', emptyTrash);
router.get('/:id', getFolder);
router.get('/:id/contents', getFolderContents);
router.put('/:id', updateFolder);
router.put('/:id/restore', restoreFolder);
router.delete('/:id', deleteFolder);
router.delete('/:id/permanent', permanentDeleteFolder);

export default router;

import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createShare,
  getShares,
  deleteShare,
  accessSharedDocument,
  getSharedFile,
} from '../controllers/shareController.js';

const router = express.Router();

// Public routes (no authentication required)
router.get('/:token/access', accessSharedDocument);
router.get('/:token/file', getSharedFile);

// Protected routes (authentication required)
router.use(protect);

router.post('/', createShare);
router.get('/', getShares);
router.delete('/:id', deleteShare);

export default router;

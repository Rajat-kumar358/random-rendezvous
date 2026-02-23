import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getUsers,
  toggleUserBlock,
  getStats,
  getUserActivity,
  getAuditLogs,
} from '../controllers/adminController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Admin routes
router.get('/users', getUsers);
router.put('/users/:id/block', toggleUserBlock);
router.get('/users/:id/activity', getUserActivity);
router.get('/stats', getStats);
router.get('/audit', getAuditLogs);

export default router;

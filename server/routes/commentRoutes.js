import express from 'express';
import { 
  addComment, 
  getComments, 
  updateComment, 
  deleteComment, 
  addReaction,
  getCommentCount 
} from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// @route   POST /api/comments
// @desc    Add comment to document
router.post('/', addComment);

// @route   GET /api/comments/:documentId
// @desc    Get all comments for a document
router.get('/:documentId', getComments);

// @route   GET /api/comments/:documentId/count
// @desc    Get comment count for a document
router.get('/:documentId/count', getCommentCount);

// @route   PUT /api/comments/:id
// @desc    Update comment
router.put('/:id', updateComment);

// @route   DELETE /api/comments/:id
// @desc    Delete comment
router.delete('/:id', deleteComment);

// @route   POST /api/comments/:id/reactions
// @desc    Add/remove reaction to comment
router.post('/:id/reactions', addReaction);

export default router;

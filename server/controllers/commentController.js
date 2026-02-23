import Comment from '../models/Comment.js';
import Document from '../models/Document.js';

// @desc    Add comment to document
// @route   POST /api/comments
// @access  Private
export const addComment = async (req, res) => {
  try {
    const { documentId, content, parentCommentId } = req.body;

    // Verify document exists
    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Extract mentions from content (@username)
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    let match;
    while ((match = mentionRegex.exec(content)) !== null) {
      // In a real app, you'd look up user IDs by username
      // For now, we'll store the username strings
      mentions.push(match[1]);
    }

    const comment = await Comment.create({
      documentId,
      userId: req.user._id,
      content,
      parentCommentId: parentCommentId || null,
      mentions,
    });

    // Populate user info
    await comment.populate('userId', 'name email');

    res.status(201).json(comment);
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get comments for document
// @route   GET /api/comments/:documentId
// @access  Private
export const getComments = async (req, res) => {
  try {
    const { documentId } = req.params;

    // Get top-level comments (not replies)
    const comments = await Comment.find({
      documentId,
      parentCommentId: null,
      isDeleted: false,
    })
      .populate('userId', 'name email profilePicture')
      .sort({ createdAt: -1 });

    // Get replies for each comment
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replies = await Comment.find({
          parentCommentId: comment._id,
          isDeleted: false,
        })
          .populate('userId', 'name email profilePicture')
          .sort({ createdAt: 1 });

        return {
          ...comment.toObject(),
          replies,
        };
      })
    );

    res.json(commentsWithReplies);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update comment
// @route   PUT /api/comments/:id
// @access  Private (comment owner only)
export const updateComment = async (req, res) => {
  try {
    const { content } = req.body;

    const comment = await Comment.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    comment.content = content;
    comment.isEdited = true;
    comment.editedAt = new Date();

    await comment.save();
    await comment.populate('userId', 'name email');

    res.json(comment);
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete comment
// @route   DELETE /api/comments/:id
// @access  Private (comment owner or document owner)
export const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is comment owner or document owner
    const document = await Document.findById(comment.documentId);
    const isCommentOwner = comment.userId.toString() === req.user._id.toString();
    const isDocOwner = document.userId.toString() === req.user._id.toString();

    if (!isCommentOwner && !isDocOwner) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    // Soft delete
    comment.isDeleted = true;
    comment.deletedAt = new Date();
    comment.content = '[This comment has been deleted]';

    await comment.save();

    res.json({ message: 'Comment deleted' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add reaction to comment
// @route   POST /api/comments/:id/reactions
// @access  Private
export const addReaction = async (req, res) => {
  try {
    const { emoji } = req.body;

    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user already reacted with this emoji
    const existingReaction = comment.reactions.find(
      r => r.userId.toString() === req.user._id.toString() && r.emoji === emoji
    );

    if (existingReaction) {
      // Remove reaction if exists
      comment.reactions = comment.reactions.filter(
        r => !(r.userId.toString() === req.user._id.toString() && r.emoji === emoji)
      );
    } else {
      // Add reaction
      comment.reactions.push({
        userId: req.user._id,
        emoji,
      });
    }

    await comment.save();
    await comment.populate('userId', 'name email');

    res.json(comment);
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get comment count for document
// @route   GET /api/comments/:documentId/count
// @access  Private
export const getCommentCount = async (req, res) => {
  try {
    const { documentId } = req.params;

    const count = await Comment.countDocuments({
      documentId,
      isDeleted: false,
    });

    res.json({ count });
  } catch (error) {
    console.error('Get comment count error:', error);
    res.status(500).json({ message: error.message });
  }
};

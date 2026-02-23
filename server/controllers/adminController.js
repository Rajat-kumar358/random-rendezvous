import User from '../models/User.js';
import Document from '../models/Document.js';
import ActivityLog from '../models/ActivityLog.js';

// @desc    Get all users (admin only)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (status === 'active') {
      query.isBlocked = false;
    } else if (status === 'blocked') {
      query.isBlocked = true;
    }

    const skip = (page - 1) * limit;

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    // Get storage usage for each user
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const documents = await Document.find({ userId: user._id, isDeleted: false });
        const totalSize = documents.reduce((acc, doc) => acc + doc.size, 0);
        const docCount = documents.length;

        return {
          ...user.toObject(),
          storageUsed: totalSize,
          documentCount: docCount,
        };
      })
    );

    res.json({
      users: usersWithStats,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Block/unblock user
// @route   PUT /api/admin/users/:id/block
// @access  Private/Admin
export const toggleUserBlock = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    res.json({ message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getStats = async (req, res) => {
  try {
    // Total users
    const totalUsers = await User.countDocuments();

    // Active users (logged in last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const activeUsers = await ActivityLog.distinct('userId', {
      createdAt: { $gte: thirtyDaysAgo },
    });

    // Total documents
    const totalDocuments = await Document.countDocuments({ isDeleted: false });

    // Total storage used
    const documents = await Document.find({ isDeleted: false });
    const totalStorage = documents.reduce((acc, doc) => acc + doc.size, 0);

    // Documents per day (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const docsPerDay = await Document.aggregate([
      { 
        $match: { 
          createdAt: { $gte: sevenDaysAgo },
          isDeleted: false,
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Document types breakdown
    const docTypes = await Document.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: '$docType',
          count: { $sum: 1 },
        },
      },
    ]);

    // Recent activity
    const recentActivity = await ActivityLog.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      totalUsers,
      activeUsers: activeUsers.length,
      totalDocuments,
      totalStorage,
      docsPerDay,
      docTypes,
      recentActivity,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user activity logs
// @route   GET /api/admin/users/:id/activity
// @access  Private/Admin
export const getUserActivity = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const logs = await ActivityLog.find({ userId: req.params.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ActivityLog.countDocuments({ userId: req.params.id });

    res.json({
      logs,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all activity logs (audit log)
// @route   GET /api/admin/audit
// @access  Private/Admin
export const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, userId, action } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (userId) query.userId = userId;
    if (action) query.action = action;

    const logs = await ActivityLog.find(query)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ActivityLog.countDocuments(query);

    res.json({
      logs,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

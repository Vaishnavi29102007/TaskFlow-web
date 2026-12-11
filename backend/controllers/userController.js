const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');
const logActivity = require('../utils/logActivity');

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

/**
 * @desc    Get all team members with task counts
 * @route   GET /api/users
 * @access  Private
 */
const getUsers = async (req, res, next) => {
  try {
    const [users, taskStats] = await Promise.all([
      User.find().select('-password').sort({ createdAt: 1 }).lean(),
      Task.aggregate([
        { $match: { assignedTo: { $ne: null } } },
        {
          $group: {
            _id: '$assignedTo',
            assignedTaskCount: { $sum: 1 },
            completedTaskCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const statsMap = new Map(
      taskStats.map((item) => [
        item._id.toString(),
        {
          assignedTaskCount: item.assignedTaskCount,
          completedTaskCount: item.completedTaskCount,
        },
      ])
    );

    const enrichedUsers = users.map((u) => {
      const counts = statsMap.get(u._id.toString()) || {
        assignedTaskCount: 0,
        completedTaskCount: 0,
      };
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
        ...counts,
      };
    });

    res.status(200).json({
      success: true,
      count: enrichedUsers.length,
      users: enrichedUsers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin creates a new team member
 * @route   POST /api/users
 * @access  Private (Admin only)
 */
const createMember = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Forbidden. Only admins can add team members.');
    }

    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Please provide name, email, and initial password.');
    }

    if (String(password).length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters long.');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      res.status(409);
      throw new Error('A team member with this email already exists.');
    }

    const memberRole = role === 'admin' ? 'admin' : 'user';

    const created = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: memberRole,
    });

    await logActivity({
      user: req.user._id,
      action: 'USER_REGISTERED',
      description: `${req.user.name} added ${created.name} as ${
        memberRole === 'admin' ? 'Admin' : 'Team Member'
      }`,
    });

    res.status(201).json({
      success: true,
      user: {
        ...sanitizeUser(created),
        assignedTaskCount: 0,
        completedTaskCount: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user by ID
 * @route   GET /api/users/:id
 * @access  Private (Admin or Self)
 */
const getUserById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid user ID.');
    }

    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      res.status(403);
      throw new Error('Forbidden. You can only view your own profile details.');
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404);
      throw new Error('User not found.');
    }

    const [assignedTaskCount, completedTaskCount] = await Promise.all([
      Task.countDocuments({ assignedTo: user._id }),
      Task.countDocuments({ assignedTo: user._id, status: 'Completed' }),
    ]);

    res.status(200).json({
      success: true,
      user: {
        ...sanitizeUser(user),
        assignedTaskCount,
        completedTaskCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile, password, or role
 * @route   PUT /api/users/:id
 * @access  Private (Self for name/password; Admin for role or member updates)
 */
const updateUser = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid user ID.');
    }

    const isSelf = req.user._id.toString() === req.params.id;
    const isAdmin = req.user.role === 'admin';

    if (!isSelf && !isAdmin) {
      res.status(403);
      throw new Error('Forbidden. You do not have permission to update this user.');
    }

    const user = await User.findById(req.params.id).select('+password');
    if (!user) {
      res.status(404);
      throw new Error('User not found.');
    }

    const { name, role, currentPassword, newPassword } = req.body;

    if (role !== undefined && role !== user.role) {
      if (!isAdmin) {
        res.status(403);
        throw new Error('Forbidden. Only admins can change user roles.');
      }
      if (!['admin', 'user'].includes(role)) {
        res.status(400);
        throw new Error('Role must be either admin or user.');
      }
      if (user.role === 'admin' && role === 'user') {
        const adminCount = await User.countDocuments({ role: 'admin' });
        if (adminCount <= 1) {
          res.status(400);
          throw new Error('Cannot demote the last remaining workspace admin.');
        }
      }
      user.role = role;
      await logActivity({
        user: req.user._id,
        action: 'ROLE_UPDATED',
        description: `${req.user.name} updated ${user.name}'s role to ${
          role === 'admin' ? 'Admin' : 'Team Member'
        }`,
      });
    }

    if (name !== undefined) {
      if (!String(name).trim() || String(name).trim().length < 2) {
        res.status(400);
        throw new Error('Name must be at least 2 characters long.');
      }
      user.name = String(name).trim();
    }

    if (newPassword !== undefined && newPassword !== '') {
      if (String(newPassword).length < 6) {
        res.status(400);
        throw new Error('New password must be at least 6 characters long.');
      }
      if (isSelf) {
        if (!currentPassword) {
          res.status(400);
          throw new Error('Current password is required to set a new password.');
        }
        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {
          res.status(401);
          throw new Error('Current password is incorrect.');
        }
      }
      user.password = newPassword;
    }

    await user.save();

    if (name !== undefined && !role) {
      await logActivity({
        user: req.user._id,
        action: 'USER_UPDATED',
        description: `${req.user.name} updated profile details for ${user.name}`,
      });
    }

    res.status(200).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a team member and unassign their tasks
 * @route   DELETE /api/users/:id
 * @access  Private (Admin only)
 */
const deleteUser = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Forbidden. Only admins can remove team members.');
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid user ID.');
    }

    if (req.user._id.toString() === req.params.id) {
      res.status(400);
      throw new Error('You cannot remove your own active admin account.');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found.');
    }

    await Task.updateMany({ assignedTo: user._id }, { $set: { assignedTo: null } });
    const removedName = user.name;
    await user.deleteOne();

    await logActivity({
      user: req.user._id,
      action: 'MEMBER_REMOVED',
      description: `${req.user.name} removed ${removedName} from the team`,
    });

    res.status(200).json({
      success: true,
      message: 'Team member removed successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  createMember,
  getUserById,
  updateUser,
  deleteUser,
};

const Task = require('../models/Task');
const Activity = require('../models/Activity');

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toDateKey = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * @desc    Get dynamic dashboard statistics from MongoDB
 * @route   GET /api/dashboard/stats
 * @access  Private (Admin sees workspace stats; User sees personal stats)
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const scopeFilter = req.user.role === 'admin' ? {} : { assignedTo: req.user._id };

    const tasks = await Task.find(scopeFilter)
      .populate('assignedTo', 'name email role')
      .lean();

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const totalTasks = tasks.length;
    let completedTasks = 0;
    let pendingTasks = 0;
    let inProgressTasks = 0;
    let overdueTasks = 0;

    const priorityCounts = { Low: 0, Medium: 0, High: 0 };

    for (const task of tasks) {
      if (task.status === 'Completed') {
        completedTasks += 1;
      } else if (task.status === 'In Progress') {
        inProgressTasks += 1;
      } else {
        pendingTasks += 1;
      }

      if (
        task.status !== 'Completed' &&
        task.dueDate &&
        new Date(task.dueDate) < startOfToday
      ) {
        overdueTasks += 1;
      }

      if (priorityCounts[task.priority] !== undefined) {
        priorityCounts[task.priority] += 1;
      }
    }

    const completionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const priorityDistribution = [
      { name: 'Low', count: priorityCounts.Low },
      { name: 'Medium', count: priorityCounts.Medium },
      { name: 'High', count: priorityCounts.High },
    ];

    // Build last 7 days productivity series from real DB timestamps
    const weeklyMap = new Map();
    const weeklyProductivity = [];

    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - i);
      const key = toDateKey(d);
      const entry = {
        date: key,
        day: DAY_NAMES[d.getDay()],
        created: 0,
        completed: 0,
      };
      weeklyMap.set(key, entry);
      weeklyProductivity.push(entry);
    }

    for (const task of tasks) {
      if (task.createdAt) {
        const createdKey = toDateKey(task.createdAt);
        if (weeklyMap.has(createdKey)) {
          weeklyMap.get(createdKey).created += 1;
        }
      }
      if (task.status === 'Completed') {
        const completedDate = task.completedAt || task.updatedAt;
        if (completedDate) {
          const completedKey = toDateKey(completedDate);
          if (weeklyMap.has(completedKey)) {
            weeklyMap.get(completedKey).completed += 1;
          }
        }
      }
    }

    // Upcoming & overdue active deadlines sorted soonest first
    const upcomingDeadlines = tasks
      .filter((t) => t.status !== 'Completed' && t.dueDate)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 6);

    res.status(200).json({
      success: true,
      stats: {
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        overdueTasks,
        completionRate,
        priorityDistribution,
        weeklyProductivity,
        upcomingDeadlines,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get recent activity feed
 * @route   GET /api/dashboard/activities
 * @access  Private
 */
const getDashboardActivities = async (req, res, next) => {
  try {
    let filter = {};

    if (req.user.role !== 'admin') {
      const assignedTaskIds = await Task.find({ assignedTo: req.user._id }).distinct('_id');
      filter = {
        $or: [{ user: req.user._id }, { task: { $in: assignedTaskIds } }],
      };
    }

    const activities = await Activity.find(filter)
      .sort({ timestamp: -1 })
      .limit(20)
      .populate('user', 'name email role')
      .populate('task', 'title status priority')
      .lean();

    res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDashboardActivities,
};

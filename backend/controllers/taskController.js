const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const logActivity = require('../utils/logActivity');

const VALID_STATUSES = ['To Do', 'In Progress', 'Completed'];
const VALID_PRIORITIES = ['Low', 'Medium', 'High'];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const populateTask = (query) =>
  query
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

/**
 * @desc    Create a new task
 * @route   POST /api/tasks
 * @access  Private (Admin assigns to anyone; User assigns to self only)
 */
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, assignedTo, dueDate } = req.body;

    if (!title || !String(title).trim()) {
      res.status(400);
      throw new Error('Task title is required.');
    }

    if (status && !VALID_STATUSES.includes(status)) {
      res.status(400);
      throw new Error('Invalid status value.');
    }

    if (priority && !VALID_PRIORITIES.includes(priority)) {
      res.status(400);
      throw new Error('Invalid priority value.');
    }

    let finalAssignee = null;

    if (req.user.role === 'admin') {
      if (assignedTo) {
        if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
          res.status(400);
          throw new Error('Invalid assigned user ID.');
        }
        const assigneeExists = await User.findById(assignedTo);
        if (!assigneeExists) {
          res.status(404);
          throw new Error('Assigned team member not found.');
        }
        finalAssignee = assigneeExists._id;
      }
    } else {
      // Non-admin users can only create tasks assigned to themselves
      if (assignedTo && assignedTo.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Forbidden. Only admins can assign tasks to other team members.');
      }
      finalAssignee = req.user._id;
    }

    let parsedDueDate = null;
    if (dueDate) {
      const dateObj = new Date(dueDate);
      if (Number.isNaN(dateObj.getTime())) {
        res.status(400);
        throw new Error('Invalid due date format.');
      }
      parsedDueDate = dateObj;
    }

    const taskStatus = status || 'To Do';

    const task = await Task.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      status: taskStatus,
      priority: priority || 'Medium',
      assignedTo: finalAssignee,
      createdBy: req.user._id,
      dueDate: parsedDueDate,
      completedAt: taskStatus === 'Completed' ? new Date() : null,
    });

    const populated = await populateTask(Task.findById(task._id));

    await logActivity({
      user: req.user._id,
      action: 'TASK_CREATED',
      task: task._id,
      description: `${req.user.name} created task "${task.title}"${
        populated.assignedTo ? ` assigned to ${populated.assignedTo.name}` : ''
      }`,
    });

    res.status(201).json({
      success: true,
      task: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get tasks with search, filter, and sort
 * @route   GET /api/tasks
 * @access  Private (Admin sees all; User sees assigned tasks only)
 */
const getTasks = async (req, res, next) => {
  try {
    const { search, status, priority, assignedTo, deadline, sort } = req.query;
    const filter = {};

    if (req.user.role !== 'admin') {
      filter.assignedTo = req.user._id;
    } else if (assignedTo) {
      if (assignedTo === 'unassigned') {
        filter.assignedTo = null;
      } else if (mongoose.Types.ObjectId.isValid(assignedTo)) {
        filter.assignedTo = assignedTo;
      } else {
        res.status(400);
        throw new Error('Invalid assignedTo filter ID.');
      }
    }

    if (search && String(search).trim()) {
      filter.title = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
    }

    if (status && status !== 'all') {
      if (!VALID_STATUSES.includes(status)) {
        res.status(400);
        throw new Error('Invalid status filter.');
      }
      filter.status = status;
    }

    if (priority && priority !== 'all') {
      if (!VALID_PRIORITIES.includes(priority)) {
        res.status(400);
        throw new Error('Invalid priority filter.');
      }
      filter.priority = priority;
    }

    if (deadline && deadline !== 'all') {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfToday = new Date(startOfToday);
      endOfToday.setDate(endOfToday.getDate() + 1);

      const endOfWeek = new Date(startOfToday);
      endOfWeek.setDate(endOfWeek.getDate() + 7);

      if (deadline === 'overdue') {
        filter.dueDate = { $lt: startOfToday, $ne: null };
        filter.status = filter.status || { $ne: 'Completed' };
      } else if (deadline === 'today') {
        filter.dueDate = { $gte: startOfToday, $lt: endOfToday };
      } else if (deadline === 'week') {
        filter.dueDate = { $gte: startOfToday, $lte: endOfWeek };
      } else if (deadline === 'upcoming') {
        filter.dueDate = { $gte: startOfToday };
      }
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sort === 'dueDate_asc') {
      sortOption = { dueDate: 1, createdAt: -1 };
    } else if (sort === 'dueDate_desc') {
      sortOption = { dueDate: -1, createdAt: -1 };
    }

    const tasks = await populateTask(Task.find(filter).sort(sortOption));

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single task by ID
 * @route   GET /api/tasks/:id
 * @access  Private
 */
const getTaskById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid task ID.');
    }

    const task = await populateTask(Task.findById(req.params.id));

    if (!task) {
      res.status(404);
      throw new Error('Task not found.');
    }

    if (
      req.user.role !== 'admin' &&
      (!task.assignedTo || task.assignedTo._id.toString() !== req.user._id.toString())
    ) {
      res.status(403);
      throw new Error('Forbidden. You do not have permission to view this task.');
    }

    res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update task details
 * @route   PUT /api/tasks/:id
 * @access  Private (Admin updates any task; User updates permitted details on assigned tasks)
 */
const updateTask = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid task ID.');
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found.');
    }

    const isAssignedUser =
      task.assignedTo && task.assignedTo.toString() === req.user._id.toString();

    if (req.user.role !== 'admin' && !isAssignedUser) {
      res.status(403);
      throw new Error('Forbidden. You can only update tasks assigned to you.');
    }

    const { title, description, status, priority, assignedTo, dueDate } = req.body;

    if (req.user.role !== 'admin' && assignedTo !== undefined) {
      const requestedAssignee = assignedTo ? String(assignedTo) : '';
      const currentAssignee = task.assignedTo ? task.assignedTo.toString() : '';
      if (requestedAssignee !== currentAssignee) {
        res.status(403);
        throw new Error('Forbidden. Only admins can assign or reassign tasks.');
      }
    }

    if (title !== undefined) {
      if (!String(title).trim()) {
        res.status(400);
        throw new Error('Task title cannot be empty.');
      }
      task.title = String(title).trim();
    }

    if (description !== undefined) {
      task.description = String(description).trim();
    }

    if (priority !== undefined) {
      if (!VALID_PRIORITIES.includes(priority)) {
        res.status(400);
        throw new Error('Invalid priority value.');
      }
      task.priority = priority;
    }

    const previousStatus = task.status;
    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        res.status(400);
        throw new Error('Invalid status value.');
      }
      task.status = status;
      if (status === 'Completed' && previousStatus !== 'Completed') {
        task.completedAt = new Date();
      } else if (status !== 'Completed') {
        task.completedAt = null;
      }
    }

    if (dueDate !== undefined) {
      if (!dueDate) {
        task.dueDate = null;
      } else {
        const parsedDate = new Date(dueDate);
        if (Number.isNaN(parsedDate.getTime())) {
          res.status(400);
          throw new Error('Invalid due date format.');
        }
        task.dueDate = parsedDate;
      }
    }

    let assigneeChanged = false;
    if (req.user.role === 'admin' && assignedTo !== undefined) {
      const nextAssignee = assignedTo ? String(assignedTo) : null;
      const currentAssignee = task.assignedTo ? task.assignedTo.toString() : null;

      if (nextAssignee !== currentAssignee) {
        if (nextAssignee) {
          if (!mongoose.Types.ObjectId.isValid(nextAssignee)) {
            res.status(400);
            throw new Error('Invalid assigned user ID.');
          }
          const assigneeExists = await User.findById(nextAssignee);
          if (!assigneeExists) {
            res.status(404);
            throw new Error('Assigned team member not found.');
          }
          task.assignedTo = assigneeExists._id;
        } else {
          task.assignedTo = null;
        }
        assigneeChanged = true;
      }
    }

    await task.save();
    const updatedTask = await populateTask(Task.findById(task._id));

    await logActivity({
      user: req.user._id,
      action: assigneeChanged ? 'TASK_ASSIGNED' : 'TASK_UPDATED',
      task: task._id,
      description: assigneeChanged
        ? `${req.user.name} ${
            updatedTask.assignedTo
              ? `assigned "${task.title}" to ${updatedTask.assignedTo.name}`
              : `unassigned "${task.title}"`
          }`
        : `${req.user.name} updated task "${task.title}"`,
    });

    res.status(200).json({
      success: true,
      task: updatedTask,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update task status (Kanban drag-and-drop or quick toggle)
 * @route   PATCH /api/tasks/:id/status
 * @access  Private (Admin or assigned User)
 */
const updateTaskStatus = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid task ID.');
    }

    const { status } = req.body;
    if (!status || !VALID_STATUSES.includes(status)) {
      res.status(400);
      throw new Error('Status must be To Do, In Progress, or Completed.');
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found.');
    }

    const isAssignedUser =
      task.assignedTo && task.assignedTo.toString() === req.user._id.toString();

    if (req.user.role !== 'admin' && !isAssignedUser) {
      res.status(403);
      throw new Error('Forbidden. You can only change status of tasks assigned to you.');
    }

    const previousStatus = task.status;
    task.status = status;
    if (status === 'Completed' && previousStatus !== 'Completed') {
      task.completedAt = new Date();
    } else if (status !== 'Completed') {
      task.completedAt = null;
    }

    await task.save();
    const updatedTask = await populateTask(Task.findById(task._id));

    if (previousStatus !== status) {
      await logActivity({
        user: req.user._id,
        action: 'TASK_STATUS_CHANGED',
        task: task._id,
        description: `${req.user.name} moved "${task.title}" from ${previousStatus} to ${status}`,
      });
    }

    res.status(200).json({
      success: true,
      task: updatedTask,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete task
 * @route   DELETE /api/tasks/:id
 * @access  Private (Admin only)
 */
const deleteTask = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Forbidden. Only admins can delete tasks.');
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid task ID.');
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found.');
    }

    const title = task.title;
    await task.deleteOne();

    await logActivity({
      user: req.user._id,
      action: 'TASK_DELETED',
      task: null,
      description: `${req.user.name} deleted task "${title}"`,
    });

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
};

const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');
const Activity = require('../models/Activity');

const daysFromNow = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date;
};

const seedDatabase = async () => {
  const connected = await connectDB();
  if (!connected) {
    console.error('Cannot seed: MongoDB connection failed. Check MONGODB_URI in backend/.env.');
    process.exit(1);
  }

  try {
    await Promise.all([
      Activity.deleteMany({}),
      Task.deleteMany({}),
      User.deleteMany({}),
    ]);

    const admin = await User.create({
      name: 'Alex Morgan',
      email: 'admin@taskflow.io',
      password: 'Password123!',
      role: 'admin',
    });

    const member1 = await User.create({
      name: 'Maya Chen',
      email: 'maya@taskflow.io',
      password: 'Password123!',
      role: 'user',
    });

    const member2 = await User.create({
      name: 'Liam Patel',
      email: 'liam@taskflow.io',
      password: 'Password123!',
      role: 'user',
    });

    const tasks = await Task.insertMany([
      {
        title: 'Design Q4 SaaS onboarding flow',
        description: 'Finalize the multi-step workspace onboarding screens and interactive checklist.',
        status: 'Completed',
        priority: 'High',
        assignedTo: member1._id,
        createdBy: admin._id,
        dueDate: daysFromNow(-2),
        completedAt: daysFromNow(-2),
        createdAt: daysFromNow(-5),
        updatedAt: daysFromNow(-2),
      },
      {
        title: 'Configure MongoDB Atlas production cluster',
        description: 'Set up network access rules, connection pooling, and automated daily backups.',
        status: 'Completed',
        priority: 'High',
        assignedTo: admin._id,
        createdBy: admin._id,
        dueDate: daysFromNow(-1),
        completedAt: daysFromNow(-1),
        createdAt: daysFromNow(-4),
        updatedAt: daysFromNow(-1),
      },
      {
        title: 'Implement Kanban drag-and-drop persistence',
        description: 'Connect @dnd-kit column transitions to PATCH /api/tasks/:id/status with optimistic rollback.',
        status: 'In Progress',
        priority: 'High',
        assignedTo: member1._id,
        createdBy: admin._id,
        dueDate: daysFromNow(1),
        createdAt: daysFromNow(-3),
        updatedAt: daysFromNow(-1),
      },
      {
        title: 'Audit JWT role-based access middleware',
        description: 'Verify all protected endpoints return 403 for unauthorized member mutations.',
        status: 'In Progress',
        priority: 'Medium',
        assignedTo: member2._id,
        createdBy: admin._id,
        dueDate: daysFromNow(2),
        createdAt: daysFromNow(-2),
        updatedAt: daysFromNow(0),
      },
      {
        title: 'Prepare Sprint 14 release notes',
        description: 'Summarize customer-facing improvements and API changelog for enterprise workspaces.',
        status: 'To Do',
        priority: 'Low',
        assignedTo: member2._id,
        createdBy: admin._id,
        dueDate: daysFromNow(5),
        createdAt: daysFromNow(-1),
        updatedAt: daysFromNow(-1),
      },
      {
        title: 'Fix overdue billing webhook retry queue',
        description: 'Ensure exponential backoff handles transient payment gateway timeouts cleanly.',
        status: 'To Do',
        priority: 'High',
        assignedTo: member1._id,
        createdBy: admin._id,
        dueDate: daysFromNow(-3),
        createdAt: daysFromNow(-6),
        updatedAt: daysFromNow(-4),
      },
    ]);

    await Activity.insertMany([
      {
        user: admin._id,
        action: 'TASK_CREATED',
        task: tasks[2]._id,
        description: `${admin.name} created task "${tasks[2].title}" assigned to ${member1.name}`,
        timestamp: daysFromNow(-3),
      },
      {
        user: member1._id,
        action: 'TASK_STATUS_CHANGED',
        task: tasks[0]._id,
        description: `${member1.name} moved "${tasks[0].title}" from In Progress to Completed`,
        timestamp: daysFromNow(-2),
      },
      {
        user: admin._id,
        action: 'TASK_STATUS_CHANGED',
        task: tasks[1]._id,
        description: `${admin.name} moved "${tasks[1].title}" from In Progress to Completed`,
        timestamp: daysFromNow(-1),
      },
    ]);

    console.log('Seed completed successfully:');
    console.log('  Admin:  admin@taskflow.io / Password123!');
    console.log('  Member: maya@taskflow.io  / Password123!');
    console.log('  Member: liam@taskflow.io  / Password123!');
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();

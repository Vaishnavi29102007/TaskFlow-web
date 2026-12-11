const Activity = require('../models/Activity');

/**
 * Persist an audit activity record without crashing the request if logging fails.
 */
const logActivity = async ({ user, action, task = null, description }) => {
  try {
    await Activity.create({
      user,
      action,
      task,
      description,
    });
  } catch (error) {
    console.error('Activity log failed:', error.message);
  }
};

module.exports = logActivity;

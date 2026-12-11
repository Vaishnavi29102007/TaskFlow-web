const express = require('express');
const {
  getDashboardStats,
  getDashboardActivities,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/activities', getDashboardActivities);

module.exports = router;

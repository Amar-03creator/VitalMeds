// server/routes/adminDashboardRoutes.js
const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/adminDashboardController');
const { protect } = require('../middleware/adminAuth');
const { apiLimiter } = require('../middleware/rateLimiter');

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin)
router.get('/', apiLimiter, protect, getDashboardStats);

module.exports = router;

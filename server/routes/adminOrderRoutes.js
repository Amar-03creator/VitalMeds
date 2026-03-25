// server/routes/adminOrderRoutes.js
const express = require('express');
const router = express.Router();
const {
  getAllOrders,
  updateOrderStatus,
  getOrderById
} = require('../controllers/adminOrderController');
const { protect } = require('../middleware/adminAuth');
const { apiLimiter } = require('../middleware/rateLimiter');

// All routes require admin authentication
router.use(apiLimiter);
router.use(protect);

// @route   GET /api/admin/orders
// @desc    Get all orders
router.get('/', getAllOrders);

// @route   GET /api/admin/orders/:id
// @desc    Get a specific order
router.get('/:id', getOrderById);

// @route   PUT /api/admin/orders/:id
// @desc    Update order status
router.put('/:id', updateOrderStatus);

module.exports = router;

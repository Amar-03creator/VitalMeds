// server/routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const { placeOrder, getMyOrders, getOrderById } = require('../controllers/orderController');
const { protect } = require('../middleware/auth');
const { apiLimiter, orderLimiter } = require('../middleware/rateLimiter');

// All order routes require authentication
router.use(apiLimiter);
router.use(protect);

// @route   POST /api/orders
// @desc    Place a new order
router.post('/', orderLimiter, placeOrder);

// @route   GET /api/orders
// @desc    Get all orders for the logged-in user
router.get('/', getMyOrders);

// @route   GET /api/orders/:id
// @desc    Get a specific order by ID
router.get('/:id', getOrderById);

module.exports = router;

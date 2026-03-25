// server/controllers/adminOrderController.js
const Order = require('../models/Order');
const User = require('../models/User');

// @desc    Get all orders (admin view)
// @route   GET /api/admin/orders
// @access  Private (Admin)
exports.getAllOrders = async (req, res) => {
  try {
    const {
      status,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt-desc'
    } = req.query;

    const query = {};
    if (status && status !== 'all') query.status = status;

    // Search on indexed fields: orderNumber and denormalized userShopName
    if (search) {
      const term = search.trim();
      query.$or = [
        { orderNumber: { $regex: term, $options: 'i' } },
        { userShopName: { $regex: term, $options: 'i' } }
      ];
    }

    // Build sort
    let sort = {};
    switch (sortBy) {
      case 'createdAt-asc':
        sort.createdAt = 1;
        break;
      case 'amount-desc':
        sort.totalAmount = -1;
        break;
      case 'amount-asc':
        sort.totalAmount = 1;
        break;
      default:
        sort.createdAt = -1;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('user', 'shopName ownerName email')
        .populate('processedBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      Order.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('❌ Admin get orders error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch orders' });
  }
};

// @desc    Update order status
// @route   PUT /api/admin/orders/:id
// @access  Private (Admin)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, note, estimatedDelivery } = req.body;

    const validStatuses = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const previousStatus = order.status;
    order.status = status;
    order.processedBy = req.admin.userId;

    if (estimatedDelivery) {
      order.estimatedDelivery = new Date(estimatedDelivery);
    }

    order.statusHistory.push({
      status,
      changedAt: new Date(),
      changedBy: req.admin.userId,
      note: note || ''
    });

    await order.save();

    console.log(
      `✅ Order ${order.orderNumber} status updated: ${previousStatus} → ${status}`
    );

    res.status(200).json({
      success: true,
      message: `Order status updated to ${status}`,
      data: order
    });
  } catch (error) {
    console.error('❌ Update order status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update order status' });
  }
};

// @desc    Get single order detail (admin)
// @route   GET /api/admin/orders/:id
// @access  Private (Admin)
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'shopName ownerName email address gstin')
      .populate('items.product', 'productName category company packSize')
      .populate('processedBy', 'name email');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    console.error('❌ Admin get order error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch order' });
  }
};

// server/controllers/adminDashboardController.js
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Customer = require('../models/Customer');

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
exports.getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const [
      totalOrders,
      pendingOrders,
      ordersThisMonth,
      revenueThisMonth,
      revenueLastMonth,
      totalProducts,
      activeProducts,
      totalUsers,
      pendingUsers,
      recentOrders,
      ordersByStatus
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'Pending' }),
      Order.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Order.aggregate([
        { $match: { createdAt: { $gte: startOfMonth }, status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
            status: { $ne: 'Cancelled' }
          }
        },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      User.countDocuments(),
      User.countDocuments({ status: 'Pending Approval' }),
      Order.find()
        .populate('user', 'shopName email')
        .sort({ createdAt: -1 })
        .limit(5),
      Order.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ])
    ]);

    const revenueThisMonthValue = revenueThisMonth[0]?.total || 0;
    const revenueLastMonthValue = revenueLastMonth[0]?.total || 0;

    let revenueGrowth = 0;
    if (revenueLastMonthValue > 0) {
      revenueGrowth = parseFloat(
        (((revenueThisMonthValue - revenueLastMonthValue) / revenueLastMonthValue) * 100).toFixed(2)
      );
    }

    // Format orders by status into a map
    const statusMap = {};
    ordersByStatus.forEach(({ _id, count }) => {
      statusMap[_id] = count;
    });

    res.status(200).json({
      success: true,
      data: {
        orders: {
          total: totalOrders,
          pending: pendingOrders,
          thisMonth: ordersThisMonth,
          byStatus: statusMap
        },
        revenue: {
          thisMonth: revenueThisMonthValue,
          lastMonth: revenueLastMonthValue,
          growth: revenueGrowth
        },
        products: {
          total: totalProducts,
          active: activeProducts
        },
        users: {
          total: totalUsers,
          pendingApproval: pendingUsers
        },
        recentOrders
      }
    });
  } catch (error) {
    console.error('❌ Dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard statistics' });
  }
};

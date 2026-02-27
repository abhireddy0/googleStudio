import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { Book } from '../models/Book.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';

const router = express.Router();

router.get('/author/stats', protect, authorize('author'), async (req, res) => {
  try {
    const books = await Book.find({ author: req.user._id });
    const bookIds = books.map(b => b._id);
    const orders = await Order.find({ book: { $in: bookIds }, status: 'paid' });

    const totalSales = orders.length;
    const totalEarnings = orders.reduce((acc, o) => acc + o.authorEarnings, 0);

    res.json({
      totalBooks: books.length,
      totalSales,
      totalEarnings,
      recentOrders: orders.slice(-5)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/overview', protect, authorize('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalBooks = await Book.countDocuments();
    const totalOrders = await Order.countDocuments({ status: 'paid' });
    const orders = await Order.find({ status: 'paid' });
    const totalRevenue = orders.reduce((acc, o) => acc + (o.amount - o.amountAfterCommission), 0);

    res.json({
      totalUsers,
      totalBooks,
      totalOrders,
      totalRevenue
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

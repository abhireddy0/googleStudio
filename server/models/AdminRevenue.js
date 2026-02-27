import mongoose from 'mongoose';

const adminRevenueSchema = new mongoose.Schema({
  totalSales: { type: Number, default: 0 },
  totalCommissionsCollected: { type: Number, default: 0 },
  totalOrders: { type: Number, default: 0 },
  totalBooks: { type: Number, default: 0 },
  totalUsers: { type: Number, default: 0 },
  monthlyData: [{
    month: String,
    revenue: Number,
    sales: Number
  }],
}, { timestamps: true });

export const AdminRevenue = mongoose.model('AdminRevenue', adminRevenueSchema);

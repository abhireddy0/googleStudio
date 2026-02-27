import mongoose from 'mongoose';

const authorEarningsSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  totalEarnings: { type: Number, default: 0 },
  commissionsDeducted: { type: Number, default: 0 },
  netEarnings: { type: Number, default: 0 },
  thisMonthEarnings: { type: Number, default: 0 },
  lastMonthEarnings: { type: Number, default: 0 },
}, { timestamps: true });

export const AuthorEarnings = mongoose.model('AuthorEarnings', authorEarningsSchema);

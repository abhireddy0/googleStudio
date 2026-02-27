import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  amountAfterCommission: { type: Number, required: true },
  authorEarnings: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  paymentId: { type: String },
}, { timestamps: true });

export const Order = mongoose.model('Order', orderSchema);

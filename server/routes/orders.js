import express from 'express';
import { protect } from '../middleware/auth.js';
import { Order } from '../models/Order.js';
import { Book } from '../models/Book.js';
import Razorpay from 'razorpay';

const router = express.Router();

// Expose Razorpay key_id to frontend (NOT the secret)
router.get('/razorpay-key', protect, (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  if (!keyId) return res.status(500).json({ message: 'Razorpay is not configured' });
  res.json({ key: keyId });
});

router.post('/', protect, async (req, res) => {
  const { bookId } = req.body;
  try {
    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: 'Book not found' });

    // Check if already purchased
    const existing = await Order.findOne({ book: bookId, buyer: req.user._id, status: 'paid' });
    if (existing) return res.status(400).json({ message: 'You already own this book' });

    // Free books: create order directly without payment
    if (book.price === 0) {
      const order = await Order.create({
        book: bookId,
        buyer: req.user._id,
        amount: 0,
        amountAfterCommission: 0,
        authorEarnings: 0,
        status: 'paid',
        paymentId: `free_${Date.now()}`
      });
      await Book.findByIdAndUpdate(bookId, { $inc: { purchaseCount: 1 } });
      return res.json({ order, free: true });
    }

    // Paid books need Razorpay
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(500).json({ message: 'Razorpay is not configured on the server. Contact admin.' });
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

    const amount = book.price * 100; // in paise
    const options = {
      amount,
      currency: "INR",
      receipt: `receipt_${Date.now()}`
    };

    const razorpayOrder = await razorpay.orders.create(options);

    const order = await Order.create({
      book: bookId,
      buyer: req.user._id,
      amount: book.price,
      amountAfterCommission: book.price * 0.7,
      authorEarnings: book.price * 0.7,
      status: 'pending',
      paymentId: razorpayOrder.id
    });

    res.json({ order, razorpayOrder });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    const orders = await Order.find({ buyer: req.user._id }).populate('book');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/verify', protect, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id } = req.body;
  try {
    const order = await Order.findOneAndUpdate(
      { paymentId: razorpay_order_id },
      { status: 'paid', paymentId: razorpay_payment_id },
      { new: true }
    );

    if (order) {
      // Update book purchase count
      await Book.findByIdAndUpdate(order.book, { $inc: { purchaseCount: 1 } });
    }

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

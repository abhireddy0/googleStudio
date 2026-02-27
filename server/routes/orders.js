import express from 'express';
import { protect } from '../middleware/auth.js';
import { Order } from '../models/Order.js';
import { Book } from '../models/Book.js';
import Stripe from 'stripe';

const router = express.Router();

const getStripe = () => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) throw new Error('Stripe is not configured on the server.');
  return new Stripe(secretKey);
};

// Expose Stripe publishable key to frontend
router.get('/stripe-key', protect, (req, res) => {
  const key = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!key) return res.status(500).json({ message: 'Stripe is not configured' });
  res.json({ key });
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

    // Paid books need Stripe
    const stripe = getStripe();

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'inr',
          product_data: {
            name: book.title,
            description: book.description?.substring(0, 200) || 'Book purchase',
          },
          unit_amount: book.price * 100, // in paise
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${req.headers.origin || process.env.APP_URL}/books/${bookId}?payment=success`,
      cancel_url: `${req.headers.origin || process.env.APP_URL}/books/${bookId}?payment=cancelled`,
      metadata: {
        bookId,
        buyerId: req.user._id.toString(),
      },
    });

    const order = await Order.create({
      book: bookId,
      buyer: req.user._id,
      amount: book.price,
      amountAfterCommission: book.price * 0.7,
      authorEarnings: book.price * 0.7,
      status: 'pending',
      paymentId: session.id
    });

    res.json({ order, sessionId: session.id, url: session.url });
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
  const { sessionId } = req.body;
  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === 'paid') {
      const order = await Order.findOneAndUpdate(
        { paymentId: sessionId },
        { status: 'paid', paymentId: session.payment_intent },
        { new: true }
      );

      if (order) {
        await Book.findByIdAndUpdate(order.book, { $inc: { purchaseCount: 1 } });
      }

      res.json({ success: true, order });
    } else {
      res.status(400).json({ success: false, message: 'Payment not completed' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

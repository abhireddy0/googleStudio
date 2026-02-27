import express from 'express';
import { protect } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { Subscription } from '../models/Subscription.js';
import Razorpay from 'razorpay';

const router = express.Router();

const plans = {
  free: { name: 'Free', price: 0, features: ['3 books max', 'No analytics'] },
  pro: { name: 'Pro', price: 9, features: ['Unlimited books', 'Sales analytics'] },
  premium: { name: 'Premium', price: 19, features: ['Unlimited books', 'Advanced analytics', 'Marketing tools'] }
};

router.get('/plans', (req, res) => {
  const list = Object.entries(plans).map(([id, p]) => ({ id, ...p }));
  res.json(list);
});

router.post('/upgrade', protect, async (req, res) => {
  const { planId } = req.body;

  if (!plans[planId] || planId === 'free') {
    return res.status(400).json({ message: 'Invalid plan' });
  }

  const currentPlan = req.user.subscription?.plan || 'free';
  if (currentPlan === planId) {
    return res.status(400).json({ message: 'You are already on this plan' });
  }

  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(500).json({ message: 'Razorpay is not configured on the server.' });
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

    // Price in INR (USD price * 80 approx conversion)
    const amount = plans[planId].price * 100 * 80;
    const options = {
      amount,
      currency: "INR",
      receipt: `sub_${req.user._id}_${Date.now()}`
    };

    const razorpayOrder = await razorpay.orders.create(options);
    res.json({ razorpayOrder, planId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/verify', protect, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, planId } = req.body;

  if (!plans[planId] || planId === 'free') {
    return res.status(400).json({ message: 'Invalid plan' });
  }

  try {
    const now = new Date();
    const endDate = new Date(now);
    endDate.setMonth(endDate.getMonth() + 1); // 1 month subscription

    // Update user subscription
    await User.findByIdAndUpdate(req.user._id, {
      subscription: {
        plan: planId,
        status: 'active',
        startDate: now,
        endDate,
        renewalDate: endDate
      }
    });

    // Create subscription record
    await Subscription.create({
      user: req.user._id,
      plan: planId,
      status: 'active',
      startDate: now,
      endDate,
      nextBillingDate: endDate,
      paymentId: razorpay_payment_id
    });

    res.json({ success: true, plan: planId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

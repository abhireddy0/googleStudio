import express from 'express';
import { protect } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { Subscription } from '../models/Subscription.js';
import Stripe from 'stripe';

const router = express.Router();

const getStripe = () => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) throw new Error('Stripe is not configured on the server.');
  return new Stripe(secretKey);
};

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
    const stripe = getStripe();

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `StoryVerse ${plans[planId].name} Plan`,
            description: plans[planId].features.join(', '),
          },
          unit_amount: plans[planId].price * 100, // in cents
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${req.headers.origin || process.env.APP_URL}/pricing?payment=success&plan=${planId}`,
      cancel_url: `${req.headers.origin || process.env.APP_URL}/pricing?payment=cancelled`,
      metadata: {
        userId: req.user._id.toString(),
        planId,
      },
    });

    res.json({ sessionId: session.id, url: session.url, planId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/verify', protect, async (req, res) => {
  const { sessionId, planId } = req.body;

  if (!plans[planId] || planId === 'free') {
    return res.status(400).json({ message: 'Invalid plan' });
  }

  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return res.status(400).json({ success: false, message: 'Payment not completed' });
    }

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
      paymentId: session.payment_intent
    });

    res.json({ success: true, plan: planId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

import { useState, useEffect } from 'react';
import axios from 'axios';
import { Check, Loader2, Crown, Zap, Star } from 'lucide-react';
import { motion } from 'motion/react';

const planIcons = { free: Star, pro: Zap, premium: Crown };
const planColors = {
  free: { bg: 'bg-neutral-50', border: 'border-neutral-200', btn: 'bg-neutral-800 hover:bg-neutral-900', badge: 'bg-neutral-100 text-neutral-600' },
  pro: { bg: 'bg-indigo-50', border: 'border-indigo-300', btn: 'bg-indigo-600 hover:bg-indigo-700', badge: 'bg-indigo-100 text-indigo-600' },
  premium: { bg: 'bg-amber-50', border: 'border-amber-300', btn: 'bg-amber-600 hover:bg-amber-700', badge: 'bg-amber-100 text-amber-700' },
};

export default function Pricing() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(null);

  const user = (() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  })();

  const currentPlan = user?.subscription?.plan || 'free';

  useEffect(() => {
    axios.get('/api/subscriptions/plans')
      .then(({ data }) => setPlans(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (document.getElementById('razorpay-script')) return resolve(true);
      const script = document.createElement('script');
      script.id = 'razorpay-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleUpgrade = async (planId) => {
    if (!user) {
      alert('Please log in to upgrade your plan.');
      return;
    }
    if (planId === 'free' || planId === currentPlan) return;

    setUpgrading(planId);
    try {
      const { data } = await axios.post('/api/subscriptions/upgrade', { planId });

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        alert('Failed to load payment gateway. Please try again.');
        setUpgrading(null);
        return;
      }

      const { data: keyData } = await axios.get('/api/orders/razorpay-key');

      const options = {
        key: keyData.key,
        amount: data.razorpayOrder.amount,
        currency: data.razorpayOrder.currency,
        name: 'StoryVerse',
        description: `Upgrade to ${planId.charAt(0).toUpperCase() + planId.slice(1)} Plan`,
        order_id: data.razorpayOrder.id,
        handler: async (response) => {
          try {
            await axios.post('/api/subscriptions/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              planId,
            });
            // Update localStorage with new plan
            const updated = { ...user, subscription: { ...user.subscription, plan: planId, status: 'active' } };
            localStorage.setItem('user', JSON.stringify(updated));
            alert(`Successfully upgraded to ${planId.charAt(0).toUpperCase() + planId.slice(1)}! Refreshing...`);
            window.location.reload();
          } catch {
            alert('Payment verification failed. Contact support.');
          }
        },
        prefill: { name: user.name, email: user.email },
        theme: { color: '#4f46e5' },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => alert('Payment failed. Please try again.'));
      rzp.open();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to initiate upgrade.');
    } finally {
      setUpgrading(null);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div></div>;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight mb-3">Choose Your Plan</h1>
        <p className="text-lg text-neutral-500">Unlock more features to grow your publishing journey</p>
        {user && (
          <p className="mt-2 text-sm font-medium text-indigo-600">
            Current plan: {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}
          </p>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((plan, i) => {
          const colors = planColors[plan.id] || planColors.free;
          const Icon = planIcons[plan.id] || Star;
          const isCurrent = currentPlan === plan.id;
          const isDowngrade = plan.id === 'free' && currentPlan !== 'free';

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`${colors.bg} border-2 ${colors.border} rounded-3xl p-8 flex flex-col ${
                plan.id === 'pro' ? 'md:-mt-4 md:mb-0 shadow-xl' : ''
              }`}
            >
              <div className="flex items-center gap-2 mb-4">
                <div className={`p-2 rounded-xl ${colors.badge}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold">{plan.name}</h3>
                {plan.id === 'pro' && (
                  <span className="ml-auto text-xs font-bold bg-indigo-600 text-white px-2 py-1 rounded-full">Popular</span>
                )}
              </div>

              <div className="mb-6">
                <span className="text-4xl font-bold">
                  {plan.price === 0 ? 'Free' : `$${plan.price}`}
                </span>
                {plan.price > 0 && <span className="text-neutral-500 ml-1">/month</span>}
              </div>

              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map((feature, j) => (
                  <li key={j} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-green-500 shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleUpgrade(plan.id)}
                disabled={isCurrent || isDowngrade || upgrading === plan.id}
                className={`w-full py-3 rounded-xl font-bold text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${colors.btn}`}
              >
                {upgrading === plan.id ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isCurrent ? (
                  'Current Plan'
                ) : isDowngrade ? (
                  'Downgrade N/A'
                ) : plan.price === 0 ? (
                  'Get Started'
                ) : (
                  'Upgrade Now'
                )}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

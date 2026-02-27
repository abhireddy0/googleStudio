import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Book, DollarSign, ShoppingBag, TrendingUp, Star, Lock, Crown, MessageSquare } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function AuthorDashboard() {
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const { user } = useSelector((state) => state.auth);

  const plan = user?.subscription?.plan || 'free';
  const isPro = plan === 'pro' || plan === 'premium';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await axios.get('/api/dashboard/author/stats');
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      }

      // Fetch reviews for all plans - authors should see feedback
      try {
        const { data } = await axios.get('/api/reviews/author/my-reviews');
        setReviews(data);
      } catch {}
    };
    fetchData();
  }, []);

  if (!stats) return <div className="animate-pulse space-y-8">
    <div className="h-32 bg-neutral-200 rounded-3xl" />
    <div className="grid grid-cols-3 gap-8">
      <div className="h-40 bg-neutral-200 rounded-3xl" />
      <div className="h-40 bg-neutral-200 rounded-3xl" />
      <div className="h-40 bg-neutral-200 rounded-3xl" />
    </div>
  </div>;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-indigo-600 p-8 rounded-3xl text-white flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Welcome, {user.name}</h1>
          <p className="opacity-80">Here's how your books are performing</p>
        </div>
        <Link to="/pricing" className="bg-white/20 px-4 py-2 rounded-full text-sm font-semibold backdrop-blur hover:bg-white/30 transition-colors flex items-center gap-2">
          {isPro && <Crown className="w-4 h-4" />}
          {plan.toUpperCase()} PLAN
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { icon: Book, label: "Total Books", value: stats.totalBooks, color: "text-blue-600", bg: "bg-blue-50" },
          { icon: ShoppingBag, label: "Total Sales", value: stats.totalSales, color: "text-emerald-600", bg: "bg-emerald-50" },
          { icon: DollarSign, label: "Total Earnings", value: `₹${stats.totalEarnings}`, color: "text-indigo-600", bg: "bg-indigo-50" }
        ].map((item, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm flex items-center gap-4">
            <div className={`${item.bg} p-4 rounded-2xl`}>
              <item.icon className={`w-8 h-8 ${item.color}`} />
            </div>
            <div>
              <p className="text-neutral-500 text-sm">{item.label}</p>
              <p className="text-2xl font-bold">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Revenue Chart - Pro/Premium only */}
        <div className="bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm relative">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <TrendingUp className="text-indigo-600" />
            Revenue Overview
          </h3>
          {isPro ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { name: 'Jan', revenue: 400 },
                  { name: 'Feb', revenue: 300 },
                  { name: 'Mar', revenue: 600 },
                  { name: 'Apr', revenue: 800 },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f5f5f5' }} />
                  <Bar dataKey="revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center">
              <Lock className="w-12 h-12 text-neutral-300 mb-3" />
              <p className="font-semibold text-neutral-600">Sales Analytics</p>
              <p className="text-sm text-neutral-400 mb-4">Upgrade to Pro to unlock revenue charts</p>
              <Link to="/pricing" className="bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors">
                Upgrade Now
              </Link>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm">
          <h3 className="text-xl font-bold mb-6">Recent Activity</h3>
          <div className="space-y-4">
            {stats.recentOrders.length > 0 ? stats.recentOrders.map((order) => (
              <div key={order._id} className="flex items-center justify-between p-4 bg-neutral-50 rounded-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold">
                    {order.buyerName?.[0] || 'U'}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">New Purchase</p>
                    <p className="text-xs text-neutral-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <p className="font-bold text-indigo-600">+₹{order.authorEarnings}</p>
              </div>
            )) : (
              <p className="text-center text-neutral-500 py-10">No recent sales yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Section - visible to all authors */}
      <div className="bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
          <MessageSquare className="text-indigo-600" />
          Reader Reviews ({reviews.length})
        </h3>

        {reviews.length === 0 ? (
          <div className="text-center py-10">
            <Star className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
            <p className="text-neutral-500">No reviews yet. Reviews will appear here once readers rate your books.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review._id} className="flex gap-4 p-4 bg-neutral-50 rounded-2xl">
                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold shrink-0">
                  {review.user?.name?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div>
                      <span className="font-semibold text-sm">{review.user?.name || 'Anonymous'}</span>
                      <span className="text-neutral-400 text-xs ml-2">on</span>
                      <span className="text-indigo-600 text-sm font-medium ml-1">{review.book?.title || 'Unknown Book'}</span>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${s <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-neutral-200'}`}
                        />
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-neutral-600 text-sm">{review.comment}</p>
                  )}
                  <p className="text-xs text-neutral-400 mt-1">
                    {new Date(review.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Plan Feature Summary */}
      {!isPro && (
        <div className="bg-linear-to-r from-indigo-50 to-purple-50 p-6 rounded-3xl border border-indigo-100 flex items-center justify-between">
          <div>
            <p className="font-bold text-lg">Unlock more with Pro</p>
            <p className="text-sm text-neutral-600">
              Revenue analytics, unlimited book publishing, and more.
              Free plan: {stats.totalBooks}/3 books used.
            </p>
          </div>
          <Link to="/pricing" className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors whitespace-nowrap">
            Upgrade Plan
          </Link>
        </div>
      )}
    </div>
  );
}

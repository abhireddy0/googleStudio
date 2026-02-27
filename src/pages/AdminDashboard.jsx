import { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, Book, DollarSign, ShieldAlert, ShoppingBag } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await axios.get('/api/dashboard/admin/overview');
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch admin stats:", error);
      }
    };
    fetchStats();
  }, []);

  if (!stats) return <div>Loading...</div>;

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold tracking-tight">Platform Overview</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { icon: Users, label: "Total Users", value: stats.totalUsers, color: "text-blue-600", bg: "bg-blue-50" },
          { icon: Book, label: "Total Books", value: stats.totalBooks, color: "text-purple-600", bg: "bg-purple-50" },
          { icon: ShoppingBag, label: "Total Orders", value: stats.totalOrders, color: "text-emerald-600", bg: "bg-emerald-50" },
          { icon: DollarSign, label: "Platform Revenue", value: `₹${stats.totalRevenue}`, color: "text-indigo-600", bg: "bg-indigo-50" }
        ].map((item, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm">
            <div className={`${item.bg} w-12 h-12 rounded-2xl flex items-center justify-center mb-4`}>
              <item.icon className={`w-6 h-6 ${item.color}`} />
            </div>
            <p className="text-neutral-500 text-sm">{item.label}</p>
            <p className="text-2xl font-bold">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
          <ShieldAlert className="text-red-500" />
          Pending Approvals
        </h3>
        <p className="text-neutral-500 text-center py-10">No books currently awaiting approval.</p>
      </div>
    </div>
  );
}

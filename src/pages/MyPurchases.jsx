import { useState, useEffect } from 'react';
import axios from 'axios';
import { BookOpen, Download, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function MyPurchases() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPurchases = async () => {
      try {
        const { data } = await axios.get('/api/orders');
        setPurchases(data.filter(o => o.status === 'paid'));
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchPurchases();
  }, []);

  const handleReadBook = async (bookId) => {
    try {
      const { data } = await axios.get(`/api/books/${bookId}/read`);
      window.open(data.fileUrl, '_blank');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to open book');
    }
  };

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-12 bg-neutral-200 rounded-xl" /></div>;

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold tracking-tight">My Library</h1>

      {purchases.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-neutral-200">
          <BookOpen className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
          <p className="text-neutral-500 text-lg">You haven't purchased any books yet.</p>
          <Link to="/books" className="text-indigo-600 font-bold mt-2 inline-block hover:underline">Browse Books</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {purchases.map((order) => (
            <div key={order._id} className="bg-white p-6 rounded-3xl border border-neutral-100 shadow-sm flex gap-4">
              <img
                src={order.book?.coverImage}
                className="w-24 h-32 object-cover rounded-xl shadow-sm"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-lg line-clamp-1">{order.book?.title}</h3>
                  <p className="text-sm text-neutral-500">by {order.book?.authorName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleReadBook(order.book?._id)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Read
                  </button>
                  <Link
                    to={`/books/${order.book?._id}`}
                    className="border border-neutral-200 px-3 py-2 rounded-lg text-sm font-medium hover:bg-neutral-50 transition-colors"
                  >
                    Details
                  </Link>
                  <div className="flex items-center gap-1 text-amber-500 text-sm font-bold ml-auto">
                    ★ {order.book?.averageRating?.toFixed(1) || '0.0'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Star, ShoppingCart, Share2, CheckCircle, Loader2, Send, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';

export default function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buyLoading, setBuyLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  const user = (() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  })();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [bookRes, reviewsRes] = await Promise.all([
          axios.get(`/api/books/${id}`),
          axios.get(`/api/reviews/book/${id}`)
        ]);
        setBook(bookRes.data);
        setReviews(reviewsRes.data);

        // Check if current user already reviewed
        if (user?._id) {
          const userReview = reviewsRes.data.find(r => r.user?._id === user._id);
          if (userReview) setHasReviewed(true);
        }

        // Check if current user has purchased this book
        if (user?.token) {
          try {
            const { data: orders } = await axios.get('/api/orders');
            const purchased = orders.some(o => o.book?._id === id && o.status === 'paid');
            setHasPurchased(purchased);
          } catch {}
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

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

  const handleBuy = async () => {
    if (!user) {
      alert('Please log in to purchase this book.');
      return;
    }

    if (hasPurchased) {
      alert('You have already purchased this book!');
      return;
    }

    setBuyLoading(true);
    try {
      // Create order on backend
      const { data } = await axios.post('/api/orders', { bookId: id });

      // Free book - no payment needed
      if (data.free) {
        setHasPurchased(true);
        setBook(prev => ({ ...prev, purchaseCount: (prev.purchaseCount || 0) + 1 }));
        alert('Book added to your library for free!');
        setBuyLoading(false);
        return;
      }

      // Load Razorpay checkout
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        alert('Failed to load payment gateway. Please try again.');
        setBuyLoading(false);
        return;
      }

      // Get Razorpay key from server
      const { data: keyData } = await axios.get('/api/orders/razorpay-key');

      const options = {
        key: keyData.key,
        amount: data.razorpayOrder.amount,
        currency: data.razorpayOrder.currency,
        name: 'StoryVerse',
        description: `Purchase: ${book.title}`,
        order_id: data.razorpayOrder.id,
        handler: async (response) => {
          try {
            await axios.post('/api/orders/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
            });
            setHasPurchased(true);
            setBook(prev => ({ ...prev, purchaseCount: (prev.purchaseCount || 0) + 1 }));
            alert('Payment successful! Book added to your library.');
          } catch {
            alert('Payment verification failed. Contact support.');
          }
        },
        prefill: {
          name: user.name,
          email: user.email,
        },
        theme: { color: '#4f46e5' },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => {
        alert('Payment failed. Please try again.');
      });
      rzp.open();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to initiate purchase. Please try again.');
    } finally {
      setBuyLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      alert('Please write a comment.');
      return;
    }
    setReviewLoading(true);
    try {
      const { data } = await axios.post('/api/reviews', {
        bookId: id,
        rating: reviewRating,
        comment: reviewComment,
      });
      // Refetch reviews to get populated user data
      const { data: updatedReviews } = await axios.get(`/api/reviews/book/${id}`);
      setReviews(updatedReviews);
      setHasReviewed(true);
      setReviewComment('');
      // Update book rating display
      const avg = updatedReviews.reduce((acc, r) => acc + r.rating, 0) / updatedReviews.length;
      setBook(prev => ({ ...prev, averageRating: avg, ratingsCount: updatedReviews.length }));
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to submit review.');
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div></div>;
  if (!book) return <div className="text-center py-20 text-2xl font-bold">Book not found</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid md:grid-cols-2 gap-12">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-6"
        >
          <div className="aspect-3/4 rounded-3xl overflow-hidden shadow-2xl border border-neutral-200">
            <img
              src={book.coverImage || 'https://picsum.photos/600/800'}
              alt={book.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-8"
        >
          <div>
            <div className="flex items-center gap-2 text-indigo-600 font-semibold mb-2">
              <span className="px-3 py-1 bg-indigo-50 rounded-full text-sm uppercase tracking-wider">{book.category}</span>
            </div>
            <h1 className="text-5xl font-bold tracking-tight mb-4">{book.title}</h1>
            <p className="text-xl text-neutral-500">by <span className="text-neutral-900 font-medium">{book.authorName}</span></p>
          </div>

          <div className="flex items-center gap-6 py-4 border-y border-neutral-100">
            <div className="flex items-center gap-1 text-amber-500 text-xl font-bold">
              <Star className="fill-current" />
              {book.averageRating?.toFixed(1) || '0.0'}
              <span className="text-neutral-400 text-sm font-normal ml-1">({book.ratingsCount || 0} reviews)</span>
            </div>
            <div className="w-px h-8 bg-neutral-100" />
            <div className="text-neutral-500">
              <span className="text-neutral-900 font-bold">{book.purchaseCount || 0}</span> Purchases
            </div>
          </div>

          <p className="text-lg text-neutral-600 leading-relaxed">
            {book.description}
          </p>

          <div className="flex flex-wrap gap-2">
            {book.tags?.map((tag, i) => (
              <span key={i} className="px-3 py-1 bg-neutral-100 text-neutral-600 rounded-full text-sm">#{tag}</span>
            ))}
          </div>

          <div className="flex items-center gap-4 pt-4">
            {hasPurchased ? (
              <button
                onClick={async () => {
                  try {
                    const { data } = await axios.get(`/api/books/${id}/read`);
                    window.open(data.fileUrl, '_blank');
                  } catch { alert('Failed to open book'); }
                }}
                className="flex-1 bg-green-600 text-white px-8 py-4 rounded-2xl text-xl font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-6 h-6" />
                Read Book
              </button>
            ) : (
              <button
                onClick={handleBuy}
                disabled={buyLoading}
                className="flex-1 bg-indigo-600 text-white px-8 py-4 rounded-2xl text-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {buyLoading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    <ShoppingCart className="w-6 h-6" />
                    Buy for {book.price === 0 ? 'FREE' : `₹${book.price}`}
                  </>
                )}
              </button>
            )}
            <button
              onClick={handleShare}
              className="p-4 border border-neutral-200 rounded-2xl hover:bg-neutral-50 transition-all relative"
              title="Copy link"
            >
              <Share2 className="w-6 h-6" />
              {copied && (
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-neutral-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  Link copied!
                </span>
              )}
            </button>
          </div>
        </motion.div>
      </div>

      {/* Reviews Section */}
      <div className="mt-16 space-y-8">
        <h2 className="text-3xl font-bold">Reviews ({reviews.length})</h2>

        {/* Review Form - only for logged-in users who purchased and haven't reviewed */}
        {user && hasPurchased && !hasReviewed && (
          <form onSubmit={handleSubmitReview} className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-4">
            <h3 className="font-bold text-lg">Write a Review</h3>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-neutral-600">Rating:</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="focus:outline-none"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        star <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-neutral-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-sm text-neutral-500 ml-2">{reviewRating}/5</span>
            </div>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-indigo-500 outline-none h-28 resize-none"
              placeholder="Share your thoughts about this book..."
              required
            />
            <button
              type="submit"
              disabled={reviewLoading}
              className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center gap-2 disabled:opacity-60"
            >
              {reviewLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Submit Review
            </button>
          </form>
        )}

        {hasReviewed && (
          <div className="bg-green-50 text-green-700 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            You have already reviewed this book.
          </div>
        )}

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <div className="text-center py-12 text-neutral-400">
            <Star className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">No reviews yet</p>
            <p className="text-sm">Be the first to review this book!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review._id} className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold">
                      {review.user?.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <p className="font-semibold">{review.user?.name || 'Anonymous'}</p>
                      <p className="text-xs text-neutral-400">
                        {new Date(review.createdAt).toLocaleDateString('en-IN', {
                          year: 'numeric', month: 'short', day: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-neutral-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                {review.comment && (
                  <p className="text-neutral-600 leading-relaxed">{review.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

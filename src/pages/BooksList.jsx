import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, BookOpen } from 'lucide-react';

export default function BooksList() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [priceFilter, setPriceFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    const fetchBooks = async () => {
      setLoading(true);
      try {
        let url = `/api/books?search=${search}&category=${category}`;
        if (priceFilter === 'free') url += '&maxPrice=0';
        else if (priceFilter === 'under100') url += '&minPrice=1&maxPrice=100';
        else if (priceFilter === 'under500') url += '&minPrice=1&maxPrice=500';
        else if (priceFilter === 'over500') url += '&minPrice=500';

        const { data } = await axios.get(url);

        // Client-side sorting
        if (sortBy === 'price-low') data.sort((a, b) => a.price - b.price);
        else if (sortBy === 'price-high') data.sort((a, b) => b.price - a.price);
        else if (sortBy === 'rating') data.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
        else if (sortBy === 'popular') data.sort((a, b) => (b.purchaseCount || 0) - (a.purchaseCount || 0));

        setBooks(data);
      } catch (error) {
        console.error("Failed to fetch books:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchBooks();
  }, [search, category, priceFilter, sortBy]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <h1 className="text-4xl font-bold tracking-tight">Explore Books</h1>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        {/* Filters row */}
        <div className="flex flex-wrap gap-3 items-center">
          <SlidersHorizontal className="w-4 h-4 text-neutral-400" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-200 outline-none text-sm"
          >
            <option value="">All Categories</option>
            <option value="Fiction">Fiction</option>
            <option value="Non-Fiction">Non-Fiction</option>
            <option value="Sci-Fi">Sci-Fi</option>
            <option value="Mystery">Mystery</option>
            <option value="Romance">Romance</option>
          </select>
          <select
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-200 outline-none text-sm"
          >
            <option value="">Any Price</option>
            <option value="free">Free</option>
            <option value="under100">Under ₹100</option>
            <option value="under500">Under ₹500</option>
            <option value="over500">₹500+</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-200 outline-none text-sm"
          >
            <option value="newest">Newest First</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="popular">Most Popular</option>
          </select>
          <span className="text-sm text-neutral-400 ml-auto">{books.length} books</span>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[1,2,3,4].map(i => (
            <div key={i} className="animate-pulse">
              <div className="aspect-3/4 bg-neutral-200 rounded-3xl mb-4" />
              <div className="h-4 bg-neutral-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-neutral-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-neutral-200">
          <BookOpen className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
          <p className="text-neutral-500 text-lg font-medium">No books found</p>
          <p className="text-neutral-400 text-sm mt-1">Try adjusting your filters or search term</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {books.map((book) => (
            <Link key={book._id} to={`/books/${book._id}`} className="group">
              <div className="bg-white rounded-3xl border border-neutral-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300">
                <div className="aspect-3/4 relative overflow-hidden">
                  <img
                    src={book.coverImage || 'https://picsum.photos/400/600'}
                    alt={book.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-sm font-bold text-indigo-600">
                    {book.price === 0 ? 'FREE' : `₹${book.price}`}
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold mb-1 line-clamp-1">{book.title}</h3>
                  <p className="text-neutral-500 text-sm mb-4">by {book.authorName}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold px-2 py-1 bg-neutral-100 rounded-md text-neutral-600 uppercase tracking-wider">
                      {book.category}
                    </span>
                    <div className="flex items-center gap-1 text-amber-500 font-bold">
                      ★ {book.averageRating?.toFixed(1) || '0.0'}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

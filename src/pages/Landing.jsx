import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Sparkles, ShieldCheck, Zap, BookOpen, Users, Star, ArrowRight } from 'lucide-react';
import axios from 'axios';

export default function Landing() {
  const [featuredBooks, setFeaturedBooks] = useState([]);

  useEffect(() => {
    axios.get('/api/books').then(({ data }) => {
      setFeaturedBooks(data.slice(0, 4));
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-24">
      {/* Hero */}
      <section className="text-center space-y-8 py-12">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-6xl md:text-8xl font-bold tracking-tight text-neutral-900 leading-tight"
        >
          Publish Your Story <br />
          <span className="text-indigo-600 italic">Powered by AI</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-xl text-neutral-500 max-w-2xl mx-auto"
        >
          The ultimate platform for authors and readers. AI-assisted writing,
          seamless publishing, and a vibrant community of book lovers.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="flex justify-center gap-4"
        >
          <Link to="/signup" className="bg-indigo-600 text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200">
            Start Writing Free
          </Link>
          <Link to="/books" className="bg-white border border-neutral-200 text-neutral-900 px-8 py-4 rounded-xl text-lg font-semibold hover:bg-neutral-50 transition-all">
            Browse Books
          </Link>
        </motion.div>
      </section>

      {/* Features */}
      <section className="grid md:grid-cols-3 gap-8">
        {[
          { icon: Sparkles, title: "AI Writing Assistant", desc: "Generate titles, descriptions, and get writing tips from Gemini AI." },
          { icon: Zap, title: "Instant Publishing", desc: "Upload PDFs and covers. Set your price and reach readers globally." },
          { icon: ShieldCheck, title: "Secure Payments", desc: "Integrated Razorpay for safe transactions and automated author payouts." }
        ].map((feature, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.1 }}
            className="p-8 bg-white rounded-3xl border border-neutral-100 shadow-sm hover:shadow-md transition-shadow"
          >
            <feature.icon className="w-12 h-12 text-indigo-600 mb-6" />
            <h3 className="text-2xl font-bold mb-4">{feature.title}</h3>
            <p className="text-neutral-500 leading-relaxed">{feature.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* How it works */}
      <section>
        <h2 className="text-4xl font-bold text-center mb-12">How It Works</h2>
        <div className="grid md:grid-cols-4 gap-6">
          {[
            { step: "1", title: "Sign Up", desc: "Create your free author or reader account" },
            { step: "2", title: "Write & Upload", desc: "Use AI tools to craft your book, then upload" },
            { step: "3", title: "Set Your Price", desc: "Free or paid - you decide what your work is worth" },
            { step: "4", title: "Earn & Grow", desc: "Readers buy your book, you earn 70% royalties" },
          ].map((item, i) => (
            <div key={i} className="text-center">
              <div className="w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                {item.step}
              </div>
              <h4 className="font-bold text-lg mb-2">{item.title}</h4>
              <p className="text-neutral-500 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Books */}
      {featuredBooks.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-4xl font-bold">Featured Books</h2>
            <Link to="/books" className="text-indigo-600 font-semibold flex items-center gap-1 hover:underline">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredBooks.map((book) => (
              <Link key={book._id} to={`/books/${book._id}`} className="group">
                <div className="bg-white rounded-2xl border border-neutral-100 overflow-hidden shadow-sm hover:shadow-lg transition-all">
                  <div className="aspect-3/4 overflow-hidden">
                    <img
                      src={book.coverImage || 'https://picsum.photos/400/600'}
                      alt={book.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold line-clamp-1">{book.title}</h3>
                    <p className="text-sm text-neutral-500">{book.authorName}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-indigo-600 font-bold text-sm">{book.price === 0 ? 'FREE' : `₹${book.price}`}</span>
                      <span className="text-amber-500 text-sm font-bold">★ {book.averageRating?.toFixed(1) || '0.0'}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Stats */}
      <section className="bg-indigo-600 text-white p-12 rounded-3xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { icon: BookOpen, label: "Books Published", value: "100+" },
            { icon: Users, label: "Active Users", value: "500+" },
            { icon: Star, label: "Reviews Given", value: "1K+" },
            { icon: Sparkles, label: "AI Generations", value: "5K+" },
          ].map((stat, i) => (
            <div key={i}>
              <stat.icon className="w-8 h-8 mx-auto mb-2 opacity-80" />
              <p className="text-3xl font-bold">{stat.value}</p>
              <p className="text-sm opacity-80">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="text-center py-8">
        <h2 className="text-4xl font-bold mb-4">Ready to Share Your Story?</h2>
        <p className="text-neutral-500 mb-8 max-w-lg mx-auto">Join thousands of authors who are publishing their work and earning with StoryVerse.</p>
        <Link to="/signup" className="bg-indigo-600 text-white px-10 py-4 rounded-xl text-lg font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 inline-block">
          Get Started Free
        </Link>
      </section>
    </div>
  );
}

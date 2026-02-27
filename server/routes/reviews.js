import express from 'express';
import { protect } from '../middleware/auth.js';
import { Review } from '../models/Review.js';
import { Book } from '../models/Book.js';
import { Order } from '../models/Order.js';

const router = express.Router();

router.post('/', protect, async (req, res) => {
  const { bookId, rating, comment } = req.body;
  try {
    // Verify purchase
    const order = await Order.findOne({ book: bookId, buyer: req.user._id, status: 'paid' });
    if (!order) return res.status(403).json({ message: 'You must purchase the book to review it' });

    const review = await Review.create({
      book: bookId,
      user: req.user._id,
      rating,
      comment
    });

    // Update book average rating
    const reviews = await Review.find({ book: bookId });
    const avg = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
    await Book.findByIdAndUpdate(bookId, { averageRating: avg, ratingsCount: reviews.length });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/book/:id', async (req, res) => {
  try {
    const reviews = await Review.find({ book: req.params.id }).populate('user', 'name avatar').sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all reviews for the logged-in author's books
router.get('/author/my-reviews', protect, async (req, res) => {
  try {
    const books = await Book.find({ author: req.user._id }).select('_id title coverImage');
    const bookIds = books.map(b => b._id);
    const reviews = await Review.find({ book: { $in: bookIds } })
      .populate('user', 'name avatar')
      .populate('book', 'title coverImage')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

import express from 'express';
import { Book } from '../models/Book.js';
import { Order } from '../models/Order.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// List all published books
router.get('/', async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice } = req.query;
    let query = { status: 'published' };

    if (category) query.category = category;
    if (search) query.title = { $regex: search, $options: 'i' };
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const books = await Book.find(query).sort({ createdAt: -1 });
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get book detail
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });
    res.json(book);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create book (Author only) — status set to 'published' so it appears in listings
router.post('/', protect, authorize('author'), async (req, res) => {
  try {
    const { title, description, price, coverImage, fileUrl, category, tags } = req.body;

    // Check subscription limits if needed
    const user = req.user;
    if (user.subscription.plan === 'free') {
      const count = await Book.countDocuments({ author: user._id });
      if (count >= 3) {
        return res.status(403).json({ message: 'Free plan limit reached (3 books). Upgrade to Pro for unlimited.' });
      }
    }

    const book = await Book.create({
      title,
      description,
      price,
      coverImage,
      fileUrl,
      author: user._id,
      authorName: user.name,
      category,
      tags,
      status: 'published'
    });

    res.status(201).json(book);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update book
router.put('/:id', protect, authorize('author'), async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });

    if (book.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this book' });
    }

    const updatedBook = await Book.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updatedBook);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get PDF URL (only if purchased or author)
router.get('/:id/read', protect, async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });

    // Author can always read their own book
    if (book.author.toString() === req.user._id.toString()) {
      return res.json({ fileUrl: book.fileUrl });
    }

    // Check if buyer has purchased
    const order = await Order.findOne({ book: req.params.id, buyer: req.user._id, status: 'paid' });
    if (!order) return res.status(403).json({ message: 'You must purchase this book to read it' });

    res.json({ fileUrl: book.fileUrl });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

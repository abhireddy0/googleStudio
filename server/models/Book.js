import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, default: 0 },
  coverImage: { type: String, required: true },
  fileUrl: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  published: { type: Boolean, default: false },
  category: { type: String, required: true },
  tags: [{ type: String }],
  averageRating: { type: Number, default: 0 },
  ratingsCount: { type: Number, default: 0 },
  purchaseCount: { type: Number, default: 0 },
}, { timestamps: true });

export const Book = mongoose.model('Book', bookSchema);

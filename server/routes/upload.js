import express from 'express';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

// Upload a single file (image or PDF)
router.post('/', protect, upload.single('file'), async (req, res) => {
  try {
    // Configure at request time so dotenv vars are available
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const fileType = req.body.type || 'image'; // 'image' or 'pdf'

    const uploadOptions = {
      folder: 'storyverse',
      resource_type: fileType === 'pdf' ? 'raw' : 'image',
    };

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
      stream.end(req.file.buffer);
    });

    res.json({
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

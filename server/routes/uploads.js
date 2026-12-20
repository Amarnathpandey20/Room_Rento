const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const { requireAuth } = require('../middleware/auth');
const { UPLOADS_DIR } = require('../utils/fileCleanup');

const router = express.Router();

try {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
} catch {
  // Ignore if directory already exists or is read-only during static analysis
}

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.bmp',
  '.svg',
  '.avif',
  '.heic',
  '.heif',
  '.tif',
  '.tiff',
  '.ico',
  '.jfif',
  '.apng',
  '.raw',
  '.dng'
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = ext.replace(/[^a-z0-9.]/gi, '') || '.jpg';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `room-${unique}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB per image
    files: 8
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isImageMime = Boolean(file.mimetype && file.mimetype.startsWith('image/'));
    const isKnownImageExt = ALLOWED_IMAGE_EXTENSIONS.has(ext);
    if (isImageMime || isKnownImageExt) {
      return cb(null, true);
    }
    return cb(new Error('Please select image files only (JPG, PNG, WEBP, GIF, HEIC, AVIF, SVG, BMP, TIFF, etc.).'));
  }
});

// POST /api/uploads (Upload up to 8 room photos in any image format)
router.post('/', requireAuth, (req, res, next) => {
  upload.array('photos', 8)(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Photo upload failed.' });
    }

    const uploadedFiles = req.files || [];
    if (uploadedFiles.length === 0) {
      return res.status(400).json({ error: 'No photo files were received.' });
    }

    const uploaded = uploadedFiles.map((file) => ({
      url: `/uploads/${file.filename}`,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    }));

    return res.status(201).json({
      message: `${uploaded.length} photo(s) uploaded successfully!`,
      files: uploaded.map((u) => u.url),
      uploaded
    });
  });
});

module.exports = router;

const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Listing = require('../models/Listing');
const User = require('../models/User');
const { requireAuth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

// GET /api/reviews/mine (Current user's submitted reviews)
router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await Review.find({ user_id: req.user.id })
      .sort({ created_at: -1 })
      .populate('listing_id', 'title address location price');

    const reviews = rows
      .filter((row) => row.listing_id)
      .map((row) => ({
        ...row.toJSON(),
        listing_id: row.listing_id._id.toString(),
        listing_title: row.listing_id.title,
        listing_address: row.listing_id.address,
        listing_price: row.listing_id.price
      }));

    res.json({
      total: reviews.length,
      reviews
    });
  })
);

// GET /api/reviews/:listingId (Public reviews for a listing)
router.get(
  '/:listingId',
  asyncHandler(async (req, res) => {
    const { listingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({ error: 'Invalid listing ID' });
    }

    const docs = await Review.find({ listing_id: listingId }).sort({ created_at: -1 });
    const reviews = docs.map((d) => d.toJSON());
    const total = reviews.length;
    const averageRating =
      total > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1))
        : 0;

    res.json({
      total,
      averageRating,
      reviews
    });
  })
);

// POST /api/reviews/:listingId
router.post(
  '/:listingId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { listingId } = req.params;
    const { rating, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({ error: 'Invalid listing ID' });
    }

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({ error: 'Please write a short review comment.' });
    }

    const listing = await Listing.findById(listingId).select('_id user_id');
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (listing.user_id && listing.user_id.toString() === req.user.id) {
      return res.status(403).json({ error: 'Hosts cannot review their own listing.' });
    }

    const user = await User.findById(req.user.id).select('name avatar');
    const authorName = user ? user.name : req.user.name || 'Verified Member';
    const authorAvatar =
      user?.avatar ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        authorName
      )}&background=0F5132&color=fff`;

    const review = await Review.create({
      listing_id: listing._id,
      user_id: req.user.id,
      author_name: authorName,
      author_avatar: authorAvatar,
      rating: Math.round(numericRating),
      comment: comment.trim()
    });

    return res.status(201).json({
      message: 'Thank you! Your review has been posted.',
      review: review.toJSON()
    });
  })
);

// DELETE /api/reviews/:reviewId
router.delete(
  '/:reviewId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { reviewId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ error: 'Invalid review ID.' });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ error: 'Review not found.' });
    }

    const currentUser = await User.findById(req.user.id).select('role');
    const isAdmin = currentUser?.role === 'admin';
    const isAuthor = review.user_id.toString() === req.user.id;

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to delete this review.' });
    }

    await Review.deleteOne({ _id: review._id });
    return res.json({ message: 'Review deleted.' });
  })
);

module.exports = router;

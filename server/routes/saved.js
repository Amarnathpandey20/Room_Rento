const express = require('express');
const mongoose = require('mongoose');
const SavedListing = require('../models/SavedListing');
const Listing = require('../models/Listing');
const { requireAuth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

// GET /api/saved
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await SavedListing.find({ user_id: req.user.id })
      .sort({ created_at: -1 })
      .populate('listing_id');

    const savedListings = rows
      .filter((row) => row.listing_id)
      .map((row) => ({
        ...row.listing_id.toJSON(),
        saved_at: row.created_at,
        is_saved: true
      }));

    res.json({
      total: savedListings.length,
      listings: savedListings
    });
  })
);

// POST /api/saved/:listingId (toggle save)
router.post(
  '/:listingId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { listingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({ error: 'Invalid listing ID' });
    }

    const listing = await Listing.findById(listingId).select('_id');
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    const existing = await SavedListing.findOne({
      user_id: req.user.id,
      listing_id: listingId
    });

    if (existing) {
      await SavedListing.deleteOne({ _id: existing._id });
      return res.json({
        saved: false,
        message: 'Room removed from saved'
      });
    }

    await SavedListing.create({
      user_id: req.user.id,
      listing_id: listingId
    });

    return res.json({
      saved: true,
      message: 'Room added to saved'
    });
  })
);

// DELETE /api/saved/:listingId
router.delete(
  '/:listingId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { listingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({ error: 'Invalid listing ID' });
    }

    await SavedListing.deleteOne({
      user_id: req.user.id,
      listing_id: listingId
    });

    return res.json({
      saved: false,
      message: 'Room removed from saved'
    });
  })
);

module.exports = router;

const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const User = require('../models/User');
const { requireAuth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_BOOKING_STATUSES = ['Confirmed', 'Pending', 'Completed', 'Cancelled'];

// GET /api/bookings (Current user's scheduled tours)
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await Booking.find({ user_id: req.user.id })
      .sort({ created_at: -1 })
      .populate('listing_id', 'title address host_name price');

    const bookings = rows
      .filter((row) => row.listing_id)
      .map((row) => {
        const obj = row.toJSON();
        const listing = row.listing_id;
        return {
          ...obj,
          listing_id: listing._id.toString(),
          listing_title: listing.title,
          listing_address: listing.address,
          host_name: listing.host_name,
          price: listing.price
        };
      });

    res.json({
      total: bookings.length,
      bookings
    });
  })
);

// GET /api/bookings/host (Incoming tour requests for listings owned by current user)
router.get(
  '/host',
  requireAuth,
  asyncHandler(async (req, res) => {
    const myListings = await Listing.find({ user_id: req.user.id }).select('_id');
    const listingIds = myListings.map((l) => l._id);

    if (listingIds.length === 0) {
      return res.json({ total: 0, bookings: [] });
    }

    const rows = await Booking.find({ listing_id: { $in: listingIds } })
      .sort({ created_at: -1 })
      .populate('listing_id', 'title address price')
      .populate('user_id', 'name email');

    const bookings = rows
      .filter((row) => row.listing_id && row.user_id)
      .map((row) => {
        const obj = row.toJSON();
        return {
          ...obj,
          listing_id: row.listing_id._id.toString(),
          listing_title: row.listing_id.title,
          listing_address: row.listing_id.address,
          guest_name: row.user_id.name,
          guest_email: row.user_id.email
        };
      });

    return res.json({
      total: bookings.length,
      bookings
    });
  })
);

// POST /api/bookings
router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { listingId, tourDate, tourTime, guests, phone, notes } = req.body;

    if (!listingId || !mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({ error: 'Valid listing ID is required.' });
    }
    if (!tourDate || !/^\d{4}-\d{2}-\d{2}$/.test(tourDate)) {
      return res.status(400).json({ error: 'Valid tour date (YYYY-MM-DD) is required.' });
    }
    const todayStr = new Date().toISOString().split('T')[0];
    if (tourDate < todayStr) {
      return res.status(400).json({ error: 'Tour date cannot be in the past.' });
    }
    if (!tourTime) {
      return res.status(400).json({ error: 'Preferred time is required.' });
    }
    const trimmedPhone = phone ? phone.trim() : '';
    const phoneDigits = trimmedPhone.replace(/[^\d]/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      return res.status(400).json({ error: 'Please enter a valid contact phone number (7-15 digits).' });
    }

    const listing = await Listing.findById(listingId).select('title host_name address user_id');
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (listing.user_id && listing.user_id.toString() === req.user.id) {
      return res.status(400).json({ error: 'You cannot schedule a tour on your own listing.' });
    }

    const duplicate = await Booking.findOne({
      user_id: req.user.id,
      listing_id: listing._id,
      tour_date: tourDate,
      tour_time: tourTime,
      status: { $ne: 'Cancelled' }
    });
    if (duplicate) {
      return res.status(409).json({ error: 'You already have a tour scheduled for this listing at that time.' });
    }

    const booking = await Booking.create({
      user_id: req.user.id,
      listing_id: listing._id,
      tour_date: tourDate,
      tour_time: tourTime,
      guests: guests || 'Just me',
      phone: trimmedPhone,
      notes: notes ? notes.trim() : '',
      status: 'Confirmed'
    });

    return res.status(201).json({
      message: 'Tour requested successfully! The host will contact you shortly.',
      booking: {
        id: booking.id,
        listingId: listing._id.toString(),
        listingTitle: listing.title,
        hostName: listing.host_name,
        tourDate,
        tourTime,
        status: 'Confirmed'
      }
    });
  })
);

// PATCH /api/bookings/:id/status (Host of the listing or admin can update status)
router.patch(
  '/:id/status',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }
    if (!ALLOWED_BOOKING_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid booking status' });
    }

    const booking = await Booking.findById(id).populate('listing_id', 'user_id');
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const currentUser = await User.findById(req.user.id).select('role');
    const isAdmin = currentUser?.role === 'admin';
    const isHost = booking.listing_id?.user_id?.toString() === req.user.id;
    const isRequester = booking.user_id?.toString() === req.user.id;

    if (!isAdmin && !isHost && !(isRequester && status === 'Cancelled')) {
      return res.status(403).json({ error: 'Not authorized to update this tour.' });
    }

    booking.status = status;
    await booking.save();

    return res.json({
      message: `Tour status updated to ${status}`,
      booking: booking.toJSON()
    });
  })
);

// DELETE /api/bookings/:id
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }

    const deleted = await Booking.findOneAndDelete({
      _id: id,
      user_id: req.user.id
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Booking not found or not authorized' });
    }

    return res.json({
      message: 'Tour cancelled successfully'
    });
  })
);

module.exports = router;

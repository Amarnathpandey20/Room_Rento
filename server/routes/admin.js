const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Listing = require('../models/Listing');
const SavedListing = require('../models/SavedListing');
const Booking = require('../models/Booking');
const Message = require('../models/Message');
const Review = require('../models/Review');
const { requireAuth, requireAdmin, asyncHandler } = require('../middleware/auth');
const { deleteUnreferencedUploads } = require('../utils/fileCleanup');

const router = express.Router();

// Protect all /api/admin routes
router.use(requireAuth, requireAdmin);

// GET /api/admin/stats
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      totalAdmins,
      totalListings,
      verifiedListings,
      totalBookings,
      totalSaved,
      totalMessages,
      rentAgg,
      recentUsers,
      recentListings,
      recentBookings
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      Listing.countDocuments(),
      Listing.countDocuments({ verified_landlord: true }),
      Booking.countDocuments(),
      SavedListing.countDocuments(),
      Message.countDocuments(),
      Listing.aggregate([{ $group: { _id: null, avgPrice: { $avg: '$price' } } }]),
      User.find().sort({ created_at: -1 }).limit(5),
      Listing.find().sort({ created_at: -1 }).limit(5),
      Booking.find()
        .sort({ created_at: -1 })
        .limit(5)
        .populate('user_id', 'name email')
        .populate('listing_id', 'title address')
    ]);

    const averageRent =
      rentAgg.length > 0 && rentAgg[0].avgPrice ? Math.round(rentAgg[0].avgPrice) : 0;

    res.json({
      stats: {
        totalUsers,
        totalAdmins,
        totalListings,
        verifiedListings,
        totalBookings,
        totalSaved,
        totalMessages,
        averageRent
      },
      recent: {
        users: recentUsers.map((u) => u.toJSON()),
        listings: recentListings.map((l) => l.toJSON()),
        bookings: recentBookings
          .filter((b) => b.user_id && b.listing_id)
          .map((b) => ({
            ...b.toJSON(),
            user_name: b.user_id.name,
            user_email: b.user_id.email,
            listing_title: b.listing_id.title
          }))
      }
    });
  })
);

// GET /api/admin/users
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { search } = req.query;
    const filter = {};
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [users, listingCounts, bookingCounts, savedCounts] = await Promise.all([
      User.find(filter).sort({ created_at: -1 }),
      Listing.aggregate([{ $group: { _id: '$user_id', count: { $sum: 1 } } }]),
      Booking.aggregate([{ $group: { _id: '$user_id', count: { $sum: 1 } } }]),
      SavedListing.aggregate([{ $group: { _id: '$user_id', count: { $sum: 1 } } }])
    ]);

    const toMap = (arr) =>
      new Map(arr.filter((a) => a._id).map((a) => [a._id.toString(), a.count]));

    const listingMap = toMap(listingCounts);
    const bookingMap = toMap(bookingCounts);
    const savedMap = toMap(savedCounts);

    const payload = users.map((u) => {
      const obj = u.toJSON();
      return {
        ...obj,
        listingsCount: listingMap.get(obj.id) || 0,
        bookingsCount: bookingMap.get(obj.id) || 0,
        savedCount: savedMap.get(obj.id) || 0
      };
    });

    res.json({ total: payload.length, users: payload });
  })
);

// PATCH /api/admin/users/:id/role
router.patch(
  '/users/:id/role',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }
    if (role !== 'user' && role !== 'admin') {
      return res.status(400).json({ error: 'Role must be "user" or "admin".' });
    }
    if (id === req.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'You cannot demote your own admin account.' });
    }

    const user = await User.findByIdAndUpdate(id, { role }, { new: true });
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.json({
      message: `Updated ${user.name}'s role to ${role}.`,
      user: user.toJSON()
    });
  })
);

// DELETE /api/admin/users/:id
router.delete(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }
    if (id === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own active admin account.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const userListings = await Listing.find({ user_id: user._id }).select('_id images');
    const listingIds = userListings.map((l) => l._id);
    const allImages = userListings.flatMap((l) => l.images || []);

    await deleteUnreferencedUploads(allImages, listingIds);

    await Promise.all([
      SavedListing.deleteMany({ $or: [{ user_id: user._id }, { listing_id: { $in: listingIds } }] }),
      Booking.deleteMany({ $or: [{ user_id: user._id }, { listing_id: { $in: listingIds } }] }),
      Message.deleteMany({ $or: [{ user_id: user._id }, { listing_id: { $in: listingIds } }] }),
      Review.deleteMany({ $or: [{ user_id: user._id }, { listing_id: { $in: listingIds } }] }),
      Listing.deleteMany({ user_id: user._id }),
      User.deleteOne({ _id: user._id })
    ]);

    return res.json({ message: `Deleted user ${user.email}.` });
  })
);

// GET /api/admin/listings
router.get(
  '/listings',
  asyncHandler(async (req, res) => {
    const { search } = req.query;
    const filter = {};
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { title: regex },
        { location: regex },
        { address: regex },
        { host_name: regex }
      ];
    }

    const docs = await Listing.find(filter)
      .sort({ created_at: -1 })
      .populate('user_id', 'name email');

    const listings = docs.map((doc) => {
      const obj = doc.toJSON();
      return {
        ...obj,
        owner_email: doc.user_id?.email || ''
      };
    });

    res.json({ total: listings.length, listings });
  })
);

// PATCH /api/admin/listings/:id/verify
router.patch(
  '/listings/:id/verify',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid listing ID.' });
    }

    const listing = await Listing.findById(id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    listing.verified_landlord = !listing.verified_landlord;
    await listing.save();

    return res.json({
      message: listing.verified_landlord
        ? 'Listing marked as verified.'
        : 'Listing verification removed.',
      listing: listing.toJSON()
    });
  })
);

// DELETE /api/admin/listings/:id
router.delete(
  '/listings/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid listing ID.' });
    }

    const listing = await Listing.findById(id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    await deleteUnreferencedUploads(listing.images, listing._id);

    await Promise.all([
      SavedListing.deleteMany({ listing_id: listing._id }),
      Booking.deleteMany({ listing_id: listing._id }),
      Message.deleteMany({ listing_id: listing._id }),
      Review.deleteMany({ listing_id: listing._id }),
      Listing.deleteOne({ _id: listing._id })
    ]);

    return res.json({ message: 'Listing deleted by admin.' });
  })
);

// GET /api/admin/bookings
router.get(
  '/bookings',
  asyncHandler(async (_req, res) => {
    const rows = await Booking.find()
      .sort({ created_at: -1 })
      .populate('user_id', 'name email')
      .populate('listing_id', 'title address host_name price');

    const bookings = rows
      .filter((row) => row.listing_id && row.user_id)
      .map((row) => ({
        ...row.toJSON(),
        user_name: row.user_id.name,
        user_email: row.user_id.email,
        listing_title: row.listing_id.title,
        listing_address: row.listing_id.address,
        host_name: row.listing_id.host_name,
        price: row.listing_id.price
      }));

    res.json({ total: bookings.length, bookings });
  })
);

// PATCH /api/admin/bookings/:id/status
router.patch(
  '/bookings/:id/status',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ['Confirmed', 'Pending', 'Completed', 'Cancelled'];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }
    if (!valid.includes(status)) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }

    const booking = await Booking.findByIdAndUpdate(id, { status }, { new: true });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    return res.json({
      message: `Booking status set to ${status}.`,
      booking: booking.toJSON()
    });
  })
);

// DELETE /api/admin/bookings/:id
router.delete(
  '/bookings/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }

    const deleted = await Booking.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    return res.json({ message: 'Booking deleted by admin.' });
  })
);

module.exports = router;

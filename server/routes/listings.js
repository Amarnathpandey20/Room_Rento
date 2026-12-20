const express = require('express');
const mongoose = require('mongoose');
const Listing = require('../models/Listing');
const SavedListing = require('../models/SavedListing');
const Booking = require('../models/Booking');
const Message = require('../models/Message');
const Review = require('../models/Review');
const User = require('../models/User');
const { requireAuth, optionalAuth, asyncHandler } = require('../middleware/auth');
const { deleteUnreferencedUploads } = require('../utils/fileCleanup');

const router = express.Router();

function isValidImageUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed) || /^\/uploads\/[^/]+$/.test(trimmed);
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeListing(doc, savedSet = new Set()) {
  const obj = doc.toJSON();
  return {
    ...obj,
    is_saved: savedSet.has(obj.id)
  };
}

// GET /api/listings
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      search,
      minPrice,
      maxPrice,
      roomType,
      petFriendly,
      furnished,
      privateBath,
      verifiedLandlord,
      utilitiesIncluded,
      vibe,
      moveIn
    } = req.query;

    const filter = {};
    const andConditions = [];

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      andConditions.push({
        $or: [
          { title: regex },
          { location: regex },
          { address: regex },
          { neighborhood: regex },
          { description: regex }
        ]
      });
    }

    if (minPrice !== undefined && minPrice !== '') {
      const min = Number.parseInt(minPrice, 10);
      if (!Number.isNaN(min)) {
        filter.price = { ...filter.price, $gte: min };
      }
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number.parseInt(maxPrice, 10);
      if (!Number.isNaN(max)) {
        filter.price = { ...filter.price, $lte: max };
      }
    }

    if (roomType && roomType !== 'All' && roomType !== 'Any') {
      filter.room_type = roomType;
    }

    if (petFriendly === 'true' || petFriendly === '1') {
      filter.pet_friendly = true;
    }

    if (furnished === 'true' || furnished === '1') {
      filter.furnished = true;
    }

    if (privateBath === 'true' || privateBath === '1') {
      andConditions.push({
        $or: [{ private_bath: true }, { bathrooms: 'Private Bath' }]
      });
    }

    if (verifiedLandlord === 'true' || verifiedLandlord === '1') {
      filter.verified_landlord = true;
    }

    if (utilitiesIncluded === 'true' || utilitiesIncluded === '1') {
      filter.utilities_included = true;
    }

    if (vibe && vibe.trim()) {
      const vibeList = vibe
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      if (vibeList.length > 0) {
        filter.vibe = {
          $in: vibeList.map((v) => new RegExp(escapeRegex(v), 'i'))
        };
      }
    }

    if (moveIn && moveIn.trim()) {
      andConditions.push({
        $or: [
          { move_in_date: { $lte: moveIn.trim() } },
          { move_in_date: 'Immediate' },
          { move_in_date: null },
          { move_in_date: '' }
        ]
      });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const docs = await Listing.find(filter).sort({ created_at: -1, _id: -1 });

    let savedSet = new Set();
    if (req.user) {
      const savedDocs = await SavedListing.find({ user_id: req.user.id }).select('listing_id');
      savedSet = new Set(savedDocs.map((s) => s.listing_id.toString()));
    }

    const listings = docs.map((doc) => serializeListing(doc, savedSet));

    res.json({
      total: listings.length,
      listings
    });
  })
);

// GET /api/listings/mine (User's posted listings)
router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const docs = await Listing.find({ user_id: req.user.id }).sort({ created_at: -1 });
    const listings = docs.map((doc) => serializeListing(doc));
    res.json({
      total: listings.length,
      listings
    });
  })
);

// GET /api/listings/:id
router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid listing ID.' });
    }

    const doc = await Listing.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    const savedSet = new Set();
    if (req.user) {
      const saved = await SavedListing.findOne({
        user_id: req.user.id,
        listing_id: doc._id
      });
      if (saved) savedSet.add(doc._id.toString());
    }

    return res.json(serializeListing(doc, savedSet));
  })
);

// POST /api/listings
router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const {
      title,
      description,
      price,
      deposit,
      utilities_est,
      address,
      location,
      neighborhood,
      room_type,
      bathrooms,
      bedrooms,
      furnished,
      pet_friendly,
      private_bath,
      utilities_included,
      move_in_date,
      vibe,
      min_lease,
      rules,
      amenities,
      images
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Listing title is required.' });
    }
    if (!address || !address.trim()) {
      return res.status(400).json({ error: 'Street address is required.' });
    }
    if (price === undefined || price === null || Number.isNaN(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({ error: 'Valid monthly rent price is required.' });
    }

    const user = await User.findById(req.user.id).select('name avatar');
    const hostName = user ? user.name : req.user.name || 'Verified Member';
    const hostAvatar =
      user && user.avatar
        ? user.avatar
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(
            hostName
          )}&background=0F5132&color=fff`;

    const sanitizedImages = Array.isArray(images)
      ? images.map((u) => String(u || '').trim()).filter(isValidImageUrl)
      : [];

    if (Array.isArray(images) && images.length > 0 && sanitizedImages.length === 0) {
      return res.status(400).json({ error: 'Please provide valid image URLs (http/https or uploaded file).' });
    }

    const photoList =
      sanitizedImages.length > 0
        ? sanitizedImages
        : [
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80',
            'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=400&q=80'
          ];

    const rulesList =
      Array.isArray(rules) && rules.length > 0
        ? rules
        : ['No Smoking Indoors', 'Quiet Hours after 10 PM', 'Respectful of shared spaces'];

    const amenitiesList =
      Array.isArray(amenities) && amenities.length > 0
        ? amenities
        : ['High-Speed Wi-Fi', 'Central AC', 'Fully Equipped Kitchen'];

    const addressParts = address.split(',');
    const derivedLocation =
      (location && location.trim()) ||
      (addressParts.length > 1 ? addressParts.slice(1).join(',').trim() : 'New York, NY');

    const parsedDeposit =
      deposit !== undefined &&
      deposit !== '' &&
      deposit !== null &&
      !Number.isNaN(Number(deposit)) &&
      Number(deposit) >= 0
        ? Number(deposit)
        : Number(price);

    const created = await Listing.create({
      title: title.trim(),
      description:
        description && description.trim()
          ? description.trim()
          : 'Newly listed space with great lighting and convenient subway transit.',
      price: Number(price),
      deposit: parsedDeposit,
      utilities_est: utilities_est || '~₹400/mo',
      location: derivedLocation,
      address: address.trim(),
      neighborhood: neighborhood || derivedLocation.split(',')[0].trim() || 'New York',
      room_type: room_type || 'Private Room',
      bathrooms: bathrooms || 'Shared Bath',
      bedrooms: bedrooms ? Number(bedrooms) : 1,
      furnished: furnished !== undefined ? Boolean(furnished) : true,
      pet_friendly: Boolean(pet_friendly),
      private_bath: Boolean(private_bath || bathrooms === 'Private Bath'),
      utilities_included: Boolean(utilities_included),
      verified_landlord: req.user.role === 'admin',
      move_in_date: move_in_date || 'Immediate',
      vibe: vibe || 'Social & Friendly',
      cleanliness: '5/5 (Immaculate)',
      schedule: 'Flexible',
      lifestyle: 'Quiet & Professional',
      match_score: 95,
      min_lease: min_lease || '6 months',
      rules: rulesList,
      amenities: amenitiesList,
      images: photoList,
      host_name: hostName,
      host_avatar: hostAvatar,
      host_details: 'Verified Host • New Member',
      user_id: req.user.id
    });

    return res.status(201).json({
      message: 'Listing published successfully!',
      listing: serializeListing(created)
    });
  })
);

// PATCH /api/listings/:id
router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid listing ID.' });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    if (!listing.user_id || listing.user_id.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this listing.' });
    }

    const { title, price, deposit, address, move_in_date, description, room_type, bathrooms } = req.body;
    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ error: 'Listing title cannot be empty.' });
      }
      listing.title = String(title).trim();
    }
    if (address !== undefined) {
      if (!String(address).trim()) {
        return res.status(400).json({ error: 'Street address cannot be empty.' });
      }
      listing.address = String(address).trim();
    }
    if (price !== undefined) {
      const priceNum = Number(price);
      if (Number.isNaN(priceNum) || priceNum <= 0) {
        return res.status(400).json({ error: 'Monthly rent must be greater than 0.' });
      }
      listing.price = priceNum;
    }
    if (deposit !== undefined) {
      const depNum = Number(deposit);
      if (Number.isNaN(depNum) || depNum < 0) {
        return res.status(400).json({ error: 'Security deposit cannot be negative.' });
      }
      listing.deposit = depNum;
    }
    if (move_in_date !== undefined) listing.move_in_date = move_in_date || 'Immediate';
    if (description !== undefined) listing.description = String(description).trim();
    if (room_type !== undefined) listing.room_type = room_type;
    if (bathrooms !== undefined) {
      listing.bathrooms = bathrooms;
      listing.private_bath = bathrooms === 'Private Bath';
    }

    await listing.save();
    return res.json({
      message: 'Listing updated successfully!',
      listing: serializeListing(listing)
    });
  })
);

// DELETE /api/listings/:id
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid listing ID.' });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    if (!listing.user_id || listing.user_id.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this listing.' });
    }

    await deleteUnreferencedUploads(listing.images, listing._id);

    await Promise.all([
      SavedListing.deleteMany({ listing_id: listing._id }),
      Booking.deleteMany({ listing_id: listing._id }),
      Message.deleteMany({ listing_id: listing._id }),
      Review.deleteMany({ listing_id: listing._id }),
      Listing.deleteOne({ _id: listing._id })
    ]);

    return res.json({ message: 'Listing deleted successfully.' });
  })
);

module.exports = router;

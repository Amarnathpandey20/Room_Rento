const express = require('express');
const mongoose = require('mongoose');
const Message = require('../models/Message');
const Listing = require('../models/Listing');
const User = require('../models/User');
const { requireAuth, asyncHandler } = require('../middleware/auth');

const router = express.Router();

const DEFAULT_HOST_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80';

// GET /api/messages/inbox (Host inbox: threads for listings owned by current user)
router.get(
  '/inbox',
  requireAuth,
  asyncHandler(async (req, res) => {
    const myListings = await Listing.find({ user_id: req.user.id }).select('title address');
    const listingIds = myListings.map((l) => l._id);
    if (listingIds.length === 0) {
      return res.json({ total: 0, threads: [] });
    }

    const allMsgs = await Message.find({ listing_id: { $in: listingIds } })
      .sort({ created_at: 1 })
      .populate('listing_id', 'title address')
      .populate('user_id', 'name email avatar');

    const threadMap = new Map();
    for (const msg of allMsgs) {
      if (!msg.listing_id || !msg.user_id) continue;
      // Skip host's own inquiry thread if any existed previously
      if (msg.user_id._id.toString() === req.user.id) continue;

      const key = `${msg.listing_id._id.toString()}:${msg.user_id._id.toString()}`;
      if (!threadMap.has(key)) {
        threadMap.set(key, {
          key,
          listingId: msg.listing_id._id.toString(),
          listingTitle: msg.listing_id.title,
          listingAddress: msg.listing_id.address,
          tenantId: msg.user_id._id.toString(),
          tenantName: msg.user_id.name,
          tenantEmail: msg.user_id.email,
          tenantAvatar: msg.user_id.avatar,
          messages: []
        });
      }
      threadMap.get(key).messages.push(msg.toJSON());
    }

    const threads = Array.from(threadMap.values()).sort((a, b) => {
      const lastA = a.messages[a.messages.length - 1]?.created_at || '';
      const lastB = b.messages[b.messages.length - 1]?.created_at || '';
      return String(lastB).localeCompare(String(lastA));
    });

    return res.json({
      total: threads.length,
      threads
    });
  })
);

// GET /api/messages/:listingId (Tenant chat history for a listing)
router.get(
  '/:listingId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { listingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({ error: 'Invalid listing ID' });
    }

    let messages = await Message.find({
      listing_id: listingId,
      user_id: req.user.id
    }).sort({ created_at: 1 });

    if (messages.length === 0) {
      const listing = await Listing.findById(listingId).select('host_name host_avatar title user_id');
      if (listing && listing.user_id?.toString() !== req.user.id) {
        const welcomeMsg = await Message.create({
          listing_id: listing._id,
          user_id: req.user.id,
          sender_type: 'host',
          sender_name: listing.host_name,
          sender_avatar: listing.host_avatar || DEFAULT_HOST_AVATAR,
          message: `Hi there! Thanks for checking out ${listing.title} 🌿 Send a message below and ${listing.host_name} will see it in their inbox.`
        });
        messages = [welcomeMsg];
      }
    }

    res.json({
      total: messages.length,
      messages: messages.map((m) => m.toJSON())
    });
  })
);

// POST /api/messages/:listingId (Tenant sends message to host)
router.post(
  '/:listingId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { listingId } = req.params;
    const { message } = req.body;

    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({ error: 'Invalid listing ID' });
    }
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    const listing = await Listing.findById(listingId).select('title host_name host_avatar user_id');
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }
    if (listing.user_id && listing.user_id.toString() === req.user.id) {
      return res.status(400).json({ error: 'You cannot send an inquiry to your own listing. Use your User Dashboard Inbox to reply to tenants.' });
    }

    const user = await User.findById(req.user.id).select('name avatar');
    const userName = user ? user.name : req.user.name || 'You';
    const userAvatar =
      user && user.avatar
        ? user.avatar
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(
            userName
          )}&background=0F5132&color=fff`;

    const userMessage = await Message.create({
      listing_id: listing._id,
      user_id: req.user.id,
      sender_type: 'user',
      sender_name: userName,
      sender_avatar: userAvatar,
      message: message.trim()
    });

    return res.status(201).json({
      userMessage: userMessage.toJSON()
    });
  })
);

// POST /api/messages/:listingId/reply (Host replies to a tenant thread)
router.post(
  '/:listingId/reply',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { listingId } = req.params;
    const { tenantId, message } = req.body;

    if (!mongoose.Types.ObjectId.isValid(listingId) || !mongoose.Types.ObjectId.isValid(tenantId)) {
      return res.status(400).json({ error: 'Valid listing ID and tenant ID are required.' });
    }
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Reply cannot be empty.' });
    }

    const listing = await Listing.findById(listingId).select('user_id host_name host_avatar');
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (!listing.user_id || listing.user_id.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the listing owner can reply to inquiries.' });
    }

    const hostUser = await User.findById(req.user.id).select('name avatar');
    const hostMessage = await Message.create({
      listing_id: listing._id,
      user_id: tenantId,
      sender_type: 'host',
      sender_name: hostUser?.name || listing.host_name,
      sender_avatar: hostUser?.avatar || listing.host_avatar || DEFAULT_HOST_AVATAR,
      message: message.trim()
    });

    return res.status(201).json({
      hostMessage: hostMessage.toJSON()
    });
  })
);

module.exports = router;

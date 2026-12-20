const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Listing = require('../models/Listing');
const Message = require('../models/Message');
const SavedListing = require('../models/SavedListing');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

const DEMO_USERS = [
  {
    name: 'John Doe',
    email: 'john.doe@email.com',
    role: 'user',
    avatar:
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'
  },
  {
    name: 'Sarah Jenkins',
    email: 'sarah@roomiefind.com',
    role: 'user',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
  },
  {
    name: 'Alex Rivera',
    email: 'alex@roomiefind.com',
    role: 'user',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'
  },
  {
    name: 'Elena Rostova',
    email: 'elena@roomiefind.com',
    role: 'user',
    avatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80'
  },
  {
    name: 'Amarnath Pandey',
    email: 'amarnathpandey093@gmail.com',
    role: 'user',
    avatar:
      'https://ui-avatars.com/api/?name=Amarnath+Pandey&background=0F5132&color=fff&bold=true'
  },
  {
    name: 'RoomieFind Admin',
    email: 'admin@roomiefind.com',
    role: 'admin',
    avatar:
      'https://ui-avatars.com/api/?name=Admin&background=065f46&color=fff&bold=true'
  }
];

const INR_PRICE_MIGRATIONS = [
  { title: 'Sunny Private Room near Astoria Park', price: 2500, deposit: 2500, utilities_est: '~₹350/mo', legacyPrice: 780 },
  { title: 'Charming Brownstone Studio with Garden Patio', price: 5500, deposit: 5500, utilities_est: 'Included', legacyPrice: 1450 },
  { title: 'Bright Bohemian Loft in Williamsburg', price: 3800, deposit: 3800, utilities_est: '~₹400/mo', legacyPrice: 950 },
  { title: 'Modern Master Suite with Skyline View', price: 4500, deposit: 4500, utilities_est: 'Included', legacyPrice: 1100 },
  { title: 'Cozy Private Room in Sunnyside Apartment', price: 3200, deposit: 3200, utilities_est: '~₹400/mo', legacyPrice: 850 }
];

async function ensureDemoUsers() {
  const hashedPassword = await bcrypt.hash('password123', 10);
  const userMap = {};

  for (const item of DEMO_USERS) {
    let user = await User.findOne({ email: item.email });
    if (!user) {
      user = await User.create({
        name: item.name,
        email: item.email,
        password: hashedPassword,
        avatar: item.avatar,
        role: item.role || 'user'
      });
    } else if (item.role === 'admin' && user.role !== 'admin') {
      user.role = 'admin';
      await user.save();
    } else if (!user.role) {
      user.role = item.role || 'user';
      await user.save();
    }
    userMap[item.email] = user;
  }

  return userMap;
}

async function seedListingsAndMessages(userMap) {
  const now = Date.now();
  const john = userMap['john.doe@email.com'];
  const sarah = userMap['sarah@roomiefind.com'];
  const amarnath = userMap['amarnathpandey093@gmail.com'];

  const listingsPayload = [
    {
      title: 'Sunny Private Room near Astoria Park',
      description:
        'Bright queen bedroom in a friendly 2-bedroom Astoria apartment. Steps from Astoria Park with outdoor tennis courts and Olympic pool. Flatmate is a 27yo UX designer who loves cooking and weekend farmer markets.',
      price: 2500,
      deposit: 2500,
      utilities_est: '~₹350/mo',
      location: 'Queens, NY',
      address: '23-14 Ditmars Blvd, Queens, NY',
      neighborhood: 'Astoria',
      room_type: 'Private Room',
      bathrooms: 'Shared Bath',
      bedrooms: 1,
      furnished: true,
      pet_friendly: false,
      private_bath: false,
      utilities_included: false,
      verified_landlord: true,
      move_in_date: '2026-08-20',
      vibe: 'Social & Friendly',
      cleanliness: '4.7/5 (Clean & Organized)',
      schedule: 'Flexible',
      lifestyle: 'Friendly & Balanced',
      match_score: 93,
      min_lease: '6 months',
      rules: ['No Smoking Indoors', 'No Pets', 'Chore rotation for kitchen & bath'],
      amenities: ['High-Speed Wi-Fi', 'Balcony', 'Dishwasher', 'Bike Storage', 'Air Conditioning'],
      images: [
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80'
      ],
      host_name: 'Alex Rivera',
      host_avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      host_details: 'Member since January 2023 • Verified Host',
      user_id: john._id,
      created_at: new Date(now - 40000)
    },
    {
      title: 'Charming Brownstone Studio with Garden Patio',
      description:
        'Private garden studio on the ground floor of an authentic Victorian brownstone in Park Slope. Private entrance, direct access to a tranquil garden patio, decorative marble fireplace, and chef-grade gas range kitchen.',
      price: 5500,
      deposit: 5500,
      utilities_est: 'Included',
      location: 'Brooklyn, NY',
      address: '84 7th Ave, Brooklyn, NY',
      neighborhood: 'Park Slope',
      room_type: 'Entire Place',
      bathrooms: 'Private Bath',
      bedrooms: 1,
      furnished: true,
      pet_friendly: true,
      private_bath: true,
      utilities_included: true,
      verified_landlord: true,
      move_in_date: '2026-09-01',
      vibe: 'Quiet & Studious',
      cleanliness: '5/5 (Immaculate)',
      schedule: 'Early Bird',
      lifestyle: 'Private & Peaceful',
      match_score: 91,
      min_lease: '12 months',
      rules: [
        'No Smoking Indoors',
        'Cats & Well-Behaved Dogs OK',
        'Quiet Residential Neighborhood'
      ],
      amenities: [
        'High-Speed Wi-Fi',
        'Private Garden',
        'In-Unit Laundry',
        'Central Heat/AC',
        'Dishwasher',
        'Storage Space'
      ],
      images: [
        'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=400&q=80'
      ],
      host_name: 'Sarah Jenkins',
      host_avatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      host_details: 'Member since March 2022 • Verified ID & Background',
      user_id: sarah._id,
      created_at: new Date(now - 30000)
    },
    {
      title: 'Bright Bohemian Loft in Williamsburg',
      description:
        'Spacious room in a converted industrial artist loft in prime Williamsburg. Exposed brick, soaring 14-foot ceilings, original timber beams, and south-facing windows flooded with natural sunlight. Surrounded by top cafes and music venues.',
      price: 3800,
      deposit: 3800,
      utilities_est: '~₹400/mo',
      location: 'Brooklyn, NY',
      address: '210 Bedford Ave, Brooklyn, NY',
      neighborhood: 'Williamsburg',
      room_type: 'Private Room',
      bathrooms: 'Private Bath',
      bedrooms: 1,
      furnished: true,
      pet_friendly: true,
      private_bath: true,
      utilities_included: false,
      verified_landlord: true,
      move_in_date: '2026-09-15',
      vibe: 'LGBTQ+ Friendly',
      cleanliness: '4.9/5 (Spotless)',
      schedule: 'Night Owl Friendly',
      lifestyle: 'Creative & Warm',
      match_score: 96,
      min_lease: '3 months minimum',
      rules: [
        'No Smoking Indoors',
        'All Pets Welcome',
        'Respectful Volume in Common Areas',
        'LGBTQ+ Welcoming Space'
      ],
      amenities: [
        'High-Speed Wi-Fi',
        'Central AC',
        'In-Unit Laundry',
        'Dishwasher',
        'Balcony',
        'Plant Friendly'
      ],
      images: [
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=400&q=80'
      ],
      host_name: 'Elena Rostova',
      host_avatar:
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
      host_details: 'Member since October 2021 • Superhost',
      user_id: sarah._id,
      created_at: new Date(now - 20000)
    },
    {
      title: 'Modern Master Suite with Skyline View',
      description:
        'Huge high-rise master bedroom in luxury doorman building located in the heart of Downtown. Features floor-to-ceiling windows, modern kitchen with stainless steel appliances, 24/7 concierge, gym, and heated rooftop pool.',
      price: 4500,
      deposit: 4500,
      utilities_est: 'Included',
      location: 'Downtown, NY',
      address: '120 Wall Street, New York, NY',
      neighborhood: 'Financial District',
      room_type: 'Private Room',
      bathrooms: 'Shared Bath',
      bedrooms: 1,
      furnished: false,
      pet_friendly: false,
      private_bath: false,
      utilities_included: true,
      verified_landlord: true,
      move_in_date: '2026-08-15',
      vibe: 'Social & Friendly',
      cleanliness: '4.8/5 (Very Clean)',
      schedule: 'Flexible',
      lifestyle: 'Social & Active',
      match_score: 89,
      min_lease: '12 months',
      rules: [
        'No Smoking Indoors',
        'No Pets',
        'Quiet Hours after 11 PM',
        'Overnight guests allowed with advance notice'
      ],
      amenities: [
        'High-Speed Wi-Fi',
        'Central AC',
        'In-Unit Laundry',
        'Building Gym',
        'Doorman 24/7',
        'Rooftop Pool'
      ],
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=400&q=80'
      ],
      host_name: 'Alex Rivera',
      host_avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      host_details: 'Member since January 2023 • Verified Host',
      user_id: john._id,
      created_at: new Date(now - 10000)
    },
    {
      title: 'Cozy Private Room in Sunnyside Apartment',
      description:
        'Beautiful sunny bedroom with huge bay windows in a calm, tree-lined Sunnyside street. High ceilings, hardwood floors, and access to a shared rooftop with skyline views. Just 10 minutes walk to the 7 subway train with quick 15-min ride to Midtown Manhattan.',
      price: 3200,
      deposit: 3200,
      utilities_est: '~₹400/mo',
      location: 'Queens, NY',
      address: '452 Sunnyside Ave, Queens, NY',
      neighborhood: 'Sunnyside',
      room_type: 'Private Room',
      bathrooms: 'Private Bath',
      bedrooms: 1,
      furnished: true,
      pet_friendly: true,
      private_bath: true,
      utilities_included: false,
      verified_landlord: true,
      move_in_date: '2026-09-01',
      vibe: 'Quiet & Studious',
      cleanliness: '5/5 (Immaculate)',
      schedule: 'Early Bird',
      lifestyle: 'Quiet & Professional',
      match_score: 94,
      min_lease: '6 months',
      rules: [
        'No Smoking Indoors',
        'Small Pets Allowed',
        'Quiet Hours after 10 PM',
        'Guest Policy: Max 2 visitors'
      ],
      amenities: [
        'High-Speed Wi-Fi',
        'Central AC',
        'In-Unit Laundry',
        'Free Parking',
        'Building Gym',
        'Fully Equipped Kitchen'
      ],
      images: [
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=400&q=80'
      ],
      host_name: 'Sarah Jenkins',
      host_avatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      host_details: 'Member since March 2022 • Verified ID & Background',
      user_id: sarah._id,
      created_at: new Date(now)
    }
  ];

  const createdListings = await Listing.insertMany(listingsPayload);
  const sunnyside = createdListings[createdListings.length - 1];

  const hostAvatar =
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80';

  const seedMessages = [john, amarnath].filter(Boolean).flatMap((u) => [
    {
      listing_id: sunnyside._id,
      user_id: u._id,
      sender_type: 'host',
      sender_name: 'Sarah Jenkins',
      sender_avatar: hostAvatar,
      message:
        'Hi there! Thanks for your interest in the Sunnyside room 🌿 Happy to answer any questions.'
    },
    {
      listing_id: sunnyside._id,
      user_id: u._id,
      sender_type: 'host',
      sender_name: 'Sarah Jenkins',
      sender_avatar: hostAvatar,
      message: "Let me know if you'd like to schedule a tour or need details about the lease."
    }
  ]);

  if (seedMessages.length > 0) {
    await Message.insertMany(seedMessages);
  }
}

async function seedInitialReviews(userMap) {
  const reviewCount = await Review.countDocuments();
  if (reviewCount > 0) return;

  const john = userMap['john.doe@email.com'];
  const elena = userMap['elena@roomiefind.com'];
  const amarnath = userMap['amarnathpandey093@gmail.com'];

  const sunnyside = await Listing.findOne({ title: 'Cozy Private Room in Sunnyside Apartment' });
  const loft = await Listing.findOne({ title: 'Bright Bohemian Loft in Williamsburg' });

  const seedReviews = [];
  if (sunnyside && john && elena) {
    seedReviews.push(
      {
        listing_id: sunnyside._id,
        user_id: john._id,
        author_name: john.name,
        author_avatar: john.avatar,
        rating: 5,
        comment:
          'Super clean apartment and very quiet street! Sarah was super welcoming during the tour and the rent is really budget-friendly.'
      },
      {
        listing_id: sunnyside._id,
        user_id: elena._id,
        author_name: elena.name,
        author_avatar: elena.avatar,
        rating: 5,
        comment:
          'Great natural sunlight in the bedroom and high-speed Wi-Fi worked smoothly for remote calls.'
      }
    );
  }
  if (loft && amarnath) {
    seedReviews.push({
      listing_id: loft._id,
      user_id: amarnath._id,
      author_name: amarnath.name,
      author_avatar: amarnath.avatar,
      rating: 4,
      comment:
        'Really spacious loft with artistic vibes and plenty of cafes nearby. Worth checking out!'
    });
  }

  if (seedReviews.length > 0) {
    await Review.insertMany(seedReviews);
  }
}

async function migrateSeedListingsToInr() {
  for (const item of INR_PRICE_MIGRATIONS) {
    await Listing.updateMany(
      { title: item.title, price: item.legacyPrice },
      {
        $set: {
          price: item.price,
          deposit: item.deposit,
          utilities_est: item.utilities_est
        }
      }
    );
  }
}

async function seedIfEmpty() {
  const userMap = await ensureDemoUsers();
  const listingCount = await Listing.countDocuments();
  if (listingCount === 0) {
    await seedListingsAndMessages(userMap);
    console.log('🌱 Seeded initial RoomieFind listings & welcome messages.');
  } else {
    await migrateSeedListingsToInr();
  }
  await seedInitialReviews(userMap);
}

async function resetAndSeed() {
  await Promise.all([
    Review.deleteMany({}),
    Message.deleteMany({}),
    Booking.deleteMany({}),
    SavedListing.deleteMany({}),
    Listing.deleteMany({}),
    User.deleteMany({})
  ]);
  const userMap = await ensureDemoUsers();
  await seedListingsAndMessages(userMap);
  await seedInitialReviews(userMap);
  console.log('🌱 Database reset and seeded with RoomieFind demo data.');
}

module.exports = {
  seedIfEmpty,
  resetAndSeed
};

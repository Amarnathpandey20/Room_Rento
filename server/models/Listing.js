const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Listing title is required'],
      trim: true
    },
    description: {
      type: String,
      default: 'Newly listed room in a quiet and well-maintained apartment.'
    },
    price: {
      type: Number,
      required: [true, 'Monthly rent price is required'],
      min: 0
    },
    deposit: {
      type: Number,
      default: 0
    },
    utilities_est: {
      type: String,
      default: '~₹400/mo'
    },
    location: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true
    },
    neighborhood: {
      type: String,
      default: 'New York'
    },
    room_type: {
      type: String,
      required: true,
      enum: ['Private Room', 'Shared Room', 'Entire Place'],
      default: 'Private Room'
    },
    bathrooms: {
      type: String,
      required: true,
      default: 'Shared Bath'
    },
    bedrooms: {
      type: Number,
      default: 1
    },
    furnished: {
      type: Boolean,
      default: true
    },
    pet_friendly: {
      type: Boolean,
      default: false
    },
    private_bath: {
      type: Boolean,
      default: false
    },
    utilities_included: {
      type: Boolean,
      default: false
    },
    verified_landlord: {
      type: Boolean,
      default: true
    },
    move_in_date: {
      type: String,
      default: 'Immediate'
    },
    vibe: {
      type: String,
      default: 'Social & Friendly'
    },
    cleanliness: {
      type: String,
      default: '5/5 (Immaculate)'
    },
    schedule: {
      type: String,
      default: 'Early Bird'
    },
    lifestyle: {
      type: String,
      default: 'Quiet & Professional'
    },
    match_score: {
      type: Number,
      default: 94
    },
    min_lease: {
      type: String,
      default: '6 months'
    },
    rules: {
      type: [String],
      default: []
    },
    amenities: {
      type: [String],
      default: []
    },
    images: {
      type: [String],
      default: []
    },
    host_name: {
      type: String,
      required: true
    },
    host_avatar: {
      type: String,
      default: ''
    },
    host_details: {
      type: String,
      default: 'Verified ID & Background'
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

listingSchema.index({ price: 1, room_type: 1 });
listingSchema.index({ location: 1, vibe: 1 });

listingSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Listing', listingSchema);

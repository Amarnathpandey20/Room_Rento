const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    listing_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true
    },
    tour_date: {
      type: String,
      required: [true, 'Tour date is required']
    },
    tour_time: {
      type: String,
      required: [true, 'Preferred time is required']
    },
    guests: {
      type: String,
      default: 'Just me'
    },
    phone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true
    },
    notes: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      default: 'Confirmed'
    }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

bookingSchema.index({ user_id: 1, created_at: -1 });

bookingSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Booking', bookingSchema);

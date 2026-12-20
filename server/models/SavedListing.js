const mongoose = require('mongoose');

const savedListingSchema = new mongoose.Schema(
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
    }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

savedListingSchema.index({ user_id: 1, listing_id: 1 }, { unique: true });

savedListingSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('SavedListing', savedListingSchema);

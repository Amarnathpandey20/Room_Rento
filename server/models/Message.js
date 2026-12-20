const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    listing_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    sender_type: {
      type: String,
      enum: ['user', 'host'],
      required: true
    },
    sender_name: {
      type: String,
      required: true
    },
    sender_avatar: {
      type: String,
      default: ''
    },
    message: {
      type: String,
      required: [true, 'Message cannot be empty'],
      trim: true
    }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

messageSchema.index({ listing_id: 1, user_id: 1, created_at: 1 });

messageSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Message', messageSchema);

import mongoose from 'mongoose';

export const PIN_CATEGORIES = ['cafe', 'parking', 'traffic', 'event', 'safety'];

const placePinSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 90 },
    description: { type: String, trim: true, default: '', maxlength: 400 },
    category: { type: String, enum: PIN_CATEGORIES, default: 'cafe' },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point', required: true },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    upvoteCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Geospatial index enabling real MongoDB $near proximity queries
placePinSchema.index({ location: '2dsphere' });
placePinSchema.index({ category: 1, upvoteCount: -1 });

export const PlacePin = mongoose.model('PlacePin', placePinSchema);

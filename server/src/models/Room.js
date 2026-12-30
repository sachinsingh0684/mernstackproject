import mongoose from 'mongoose';

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  { _id: false }
);

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    color: { type: String, default: '#2563eb' },
    status: { type: String, default: 'On my way', maxlength: 60 },
    location: { type: pointSchema, required: true },
    sos: { type: Boolean, default: false },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    meetingPoint: {
      label: { type: String, default: '' },
      location: { type: pointSchema, default: null },
    },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true }
);

export const Room = mongoose.model('Room', roomSchema);

// Donor-specific fields
const mongoose = require('mongoose');

const DonorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    bloodGroup: { type: String, required: true },
    age: { type: Number },
    totalDonations: { type: Number, default: 0 },
    nextEligibleDate: { type: Date },
    bloodscore: { type: Number, default: 0 },
    badges: [{ type: String }],
    available: { type: Boolean, default: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: '2dsphere' }, // [lng, lat]
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Donor', DonorSchema);



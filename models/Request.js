// Patient blood request schema
const mongoose = require('mongoose');

const RequestSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    bloodGroup: { type: String, required: true },
    urgency: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'high' },
    hospitalLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: '2dsphere' }, // [lng, lat]
    },
    status: { type: String, enum: ['open', 'matched', 'accepted', 'declined', 'fulfilled', 'cancelled'], default: 'open' },
    matchedDonors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Donor' }],
    acceptedDonor: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Request', RequestSchema);



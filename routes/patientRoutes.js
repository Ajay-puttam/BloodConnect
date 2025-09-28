const express = require('express');
const { body, validationResult } = require('express-validator');
const axios = require('axios');
const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');
const auth = require('../middleware/auth');
const router = express.Router();

router.post('/request', auth, [
  body('bloodType').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  body('urgency').isIn(['low', 'medium', 'high', 'critical']),
  body('hospital.name').notEmpty(),
  body('hospital.location.coordinates').isArray({ min: 2, max: 2 }),
  body('requiredUnits').optional().isInt({ min: 1 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { bloodType, urgency, hospital, requiredUnits = 1, description, medicalNotes } = req.body;
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required' });

    const bloodRequest = new BloodRequest({ patient: userId, bloodType, urgency, hospital, requiredUnits, description, medicalNotes });
    await bloodRequest.save();
    await bloodRequest.populate('patient', 'name phone email');

    // Find nearby compatible donors
    const compatible = bloodRequest.getCompatibleBloodTypes();
    const [lng, lat] = bloodRequest.hospital.location.coordinates;
    const nearbyDonors = await User.find({ userType: 'donor', isAvailable: true, isVerified: true, bloodType: { $in: compatible }, location: { $near: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: 20000 } } }).select('name phone bloodType location');
    if (nearbyDonors.length) {
      bloodRequest.matchedDonors = nearbyDonors.map(d => ({ donor: d._id, status: 'pending' }));
      await bloodRequest.save();
    }

    // Notify donors via Fast2SMS microservice
    const smsServiceUrl = process.env.SMS_SERVICE_URL || 'http://localhost:3000/api/send-blood-sms';
    const msg = `Urgent ${bloodRequest.bloodType} needed at ${bloodRequest.hospital.name}. Please help.`;
    try { await Promise.all(nearbyDonors.map(d => axios.post(smsServiceUrl, { phone: d.phone, message: msg }))); } catch (e) { console.warn('SMS notify failed:', e?.message); }

    res.status(201).json({ message: 'Blood request created successfully', request: bloodRequest, matchedDonors: nearbyDonors });
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/requests', auth, async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const requests = await BloodRequest.find({ patient: userId }).populate('matchedDonors.donor', 'name phone bloodType location address').sort({ createdAt: -1 });
    res.json({ requests });
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;



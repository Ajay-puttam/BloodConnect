
const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');
const geolib = require('geolib');
const auth = require('../middleware/auth');
const router = express.Router();

router.get('/available', async (req, res) => {
  try {
    const { bloodType, lat, lng, radius = 50 } = req.query;
    const allowUnverified = process.env.ALLOW_UNVERIFIED_DONORS === 'true';
    console.log('[donorRoutes] /available called with', req.query, 'allowUnverified:', allowUnverified);
    if (!lat || !lng) return res.status(400).json({ message: 'Latitude and longitude are required' });
    
    // First, let's check how many donors exist in total
    const totalDonors = await User.countDocuments({ userType: 'donor' });
    const availableDonors = await User.countDocuments({ userType: 'donor', isAvailable: true });
    const verifiedDonors = await User.countDocuments({ userType: 'donor', isVerified: true });
    console.log('[donorRoutes] Total donors:', totalDonors, 'Available:', availableDonors, 'Verified:', verifiedDonors);
    
    // Build query with optional verification requirement
    const query = {
      userType: 'donor',
      isAvailable: true,
      ...(allowUnverified ? {} : { isVerified: true }),
      bloodType: bloodType ? { $in: getCompatibleBloodTypes(bloodType) } : { $exists: true },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: Number(radius) * 1000
        }
      }
    };
    const donors = await User.find(query).select('-password -medicalHistory');
    
    console.log('[donorRoutes] Found donors matching criteria:', donors.length);
    
    const eligibleDonors = donors
      .filter(d => {
        // Custom eligibility to optionally skip verification requirement
        if (!d.isAvailable) return false;
        if (!allowUnverified && !d.isVerified) return false;
        if (d.lastDonationDate) {
          const days = (Date.now() - d.lastDonationDate.getTime()) / (1000 * 60 * 60 * 24);
          if (days < 56) return false;
        }
        return true;
      })
      .map(d => {
        const distance = geolib.getDistance({ latitude: parseFloat(lat), longitude: parseFloat(lng) }, { latitude: d.location.coordinates[1], longitude: d.location.coordinates[0] });
        return { ...d.toObject(), distance: Math.round(distance / 1000 * 10) / 10 };
      })
      .sort((a, b) => a.distance - b.distance);
    console.log('[donorRoutes] returning donors count:', eligibleDonors.length);
    res.json({ donors: eligibleDonors });
  } catch (error) {
    console.error('Get donors error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.put('/availability', auth, async (req, res) => {
  try {
    const { isAvailable, lastDonationDate } = req.body;
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const updateData = {};
    if (isAvailable !== undefined) updateData.isAvailable = isAvailable;
    if (lastDonationDate) updateData.lastDonationDate = new Date(lastDonationDate);
    const donor = await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-password');
    if (!donor) return res.status(404).json({ message: 'Donor not found' });
    res.json({ message: 'Availability updated successfully', donor });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/location', auth, [
  body('coordinates').isArray({ min: 2, max: 2 }),
  body('address').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { coordinates, address } = req.body;
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const donor = await User.findByIdAndUpdate(userId, { location: { type: 'Point', coordinates }, address: address || undefined }, { new: true }).select('-password');
    if (!donor) return res.status(404).json({ message: 'Donor not found' });
    res.json({ message: 'Location updated successfully', donor });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/profile', auth, async (req, res) => {
  try {
    const { name, phone, email, bloodType, age, medicalHistory } = req.body;
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    
    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (email) updateData.email = email;
    if (bloodType) updateData.bloodType = bloodType;
    if (age) updateData.age = age;
    if (medicalHistory) updateData.medicalHistory = [{ condition: medicalHistory, date: new Date(), notes: 'Profile update' }];
    
    const donor = await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-password');
    if (!donor) return res.status(404).json({ message: 'Donor not found' });
    res.json({ message: 'Profile updated successfully', donor });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

function getCompatibleBloodTypes(bloodType) {
  const compatibility = {
    'A+': ['A+', 'A-', 'O+', 'O-'],
    'A-': ['A-', 'O-'],
    'B+': ['B+', 'B-', 'O+', 'O-'],
    'B-': ['B-', 'O-'],
    'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    'AB-': ['A-', 'B-', 'AB-', 'O-'],
    'O+': ['O+', 'O-'],
    'O-': ['O-']
  };
  return compatibility[bloodType] || [];
}

module.exports = router;
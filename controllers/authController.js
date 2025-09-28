// Handles registration and login for donors and patients
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Donor = require('../models/Donor');

function generateToken(user) {
  return jwt.sign({ userId: user._id, userType: user.userType }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

exports.register = async (req, res) => {
  try {
    const { 
      name, 
      email, 
      password, 
      role, 
      phone, 
      bloodGroup, 
      age, 
      location, 
      lastDonationDate, 
      medicalHistory, 
      isAvailable, 
      isVerified 
    } = req.body;
    
    // Map role to userType for User model compatibility
    const userType = role;
    
    if (!name || !email || !password || !userType) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already in use' });

    // Create user with all the fields from the frontend
    const user = await User.create({
      name,
      email,
      password, // User model has pre-save hook to hash password
      phone,
      userType,
      bloodType: bloodGroup, // Map bloodGroup to bloodType for User model
      location: location?.coordinates ? { type: 'Point', coordinates: location.coordinates } : undefined,
      lastDonationDate: lastDonationDate ? new Date(lastDonationDate) : undefined,
      medicalHistory: medicalHistory ? [{ condition: medicalHistory, date: new Date(), notes: 'Initial registration' }] : undefined,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
      isVerified: isVerified !== undefined ? isVerified : false
    });

    // If donor, create donor profile (keeping existing logic)
    if (userType === 'donor') {
      await Donor.create({
        user: user._id,
        bloodGroup,
        age,
        location: location?.coordinates ? { type: 'Point', coordinates: location.coordinates } : undefined,
      });
    }

    const token = generateToken(user);
    res.status(201).json({ token, user: { id: user._id, name: user.name, userType: user.userType } });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, phone, password } = req.body;
    
    // Support login with either email or phone
    let user;
    if (email) {
      user = await User.findOne({ email });
    } else if (phone) {
      user = await User.findOne({ phone });
    } else {
      return res.status(400).json({ message: 'Email or phone is required' });
    }
    
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    const token = generateToken(user);
    res.json({ token, user: { id: user._id, name: user.name, userType: user.userType } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (err) {
    console.error('Get profile error:', err);
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};



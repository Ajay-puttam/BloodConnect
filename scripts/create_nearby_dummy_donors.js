// Script to create nearby dummy donors in MongoDB Atlas
const mongoose = require('mongoose');
const Donor = require('../models/Donor');
const User = require('../models/User');

const MONGO_URI = 'mongodb+srv://ajayputtam3_db_user:ijrPrgUwT8M9Jpjt@cluster0.oyweqev.mongodb.net/blood_donor_matcher?retryWrites=true&w=majority&appName=Cluster0';

const args = process.argv.slice(2);
const baseLat = args[0] ? parseFloat(args[0]) : 17.408566708802923;
const baseLng = args[1] ? parseFloat(args[1]) : 78.44942536399635;

const donorsData = [
  { name: 'Test Donor 1', bloodType: 'A+', phone: '9000000101' },
  { name: 'Test Donor 2', bloodType: 'B+', phone: '9000000102' },
  { name: 'Test Donor 3', bloodType: 'O+', phone: '9000000103' },
  { name: 'Test Donor 4', bloodType: 'AB+', phone: '9000000104' },
  { name: 'Test Donor 5', bloodType: 'A-', phone: '9000000105' },
  { name: 'Test Donor 6', bloodType: 'O-', phone: '9000000106' },
  { name: 'Ravi shanker', bloodType: 'B-', phone: '9000000111' },
  { name: 'Srija', bloodType: 'AB-', phone: '9000000112' },
  { name: 'Naresh 3', bloodType: 'A+', phone: '9000000113' },
  { name: 'Ajay 4', bloodType: 'O+', phone: '9959614052' }
];

function randomEmail(name) {
  const user = name.toLowerCase().replace(/\s+/g, '') + Math.floor(Math.random()*10000);
  return `${user}@test.com`;
}

async function createDonors() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');
  for (let i = 0; i < donorsData.length; i++) {
    const donorInfo = donorsData[i];
    // Create User
    const user = await User.create({
      name: donorInfo.name,
      email: randomEmail(donorInfo.name),
      password: 'password123',
      phone: donorInfo.phone,
      userType: 'donor',
      bloodType: donorInfo.bloodType,
      location: {
        type: 'Point',
        coordinates: [baseLng + (Math.random() - 0.5) * 0.01, baseLat + (Math.random() - 0.5) * 0.01]
      },
      isVerified: true,
      isAvailable: true
    });
    // Create Donor profile
    await Donor.create({
      user: user._id,
      bloodGroup: donorInfo.bloodType,
      age: 30 + Math.floor(Math.random()*10),
      available: true,
      location: {
        type: 'Point',
        coordinates: user.location.coordinates
      }
    });
    console.log(`Created donor: ${donorInfo.name}`);
  }
  await mongoose.disconnect();
  console.log('Done!');
}

createDonors().catch(err => {
  console.error('Error creating donors:', err);
});

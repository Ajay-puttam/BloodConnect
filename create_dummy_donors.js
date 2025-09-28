// Script to create dummy donors in MongoDB Atlas
const mongoose = require('mongoose');
const Donor = require('./models/Donor');
const User = require('./models/User');

const MONGO_URI = 'mongodb+srv://ajayputtam3_db_user:ijrPrgUwT8M9Jpjt@cluster0.oyweqev.mongodb.net/blood_donor_matcher?retryWrites=true&w=majority&appName=Cluster0';

const baseLat = 17.408566708802923;
const baseLng = 78.44942536399635;
const donorsData = [
    { name: 'Test Donor A', bloodType: 'A+', phone: '9000000001' },
    { name: 'Test Donor B', bloodType: 'B+', phone: '9000000002' },
    { name: 'Test Donor C', bloodType: 'O+', phone: '9000000003' },
    { name: 'Test Donor D', bloodType: 'AB+', phone: '9000000004' },
    { name: 'Test Donor E', bloodType: 'A-', phone: '9000000005' }
];

async function createDonors() {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
    for (let i = 0; i < donorsData.length; i++) {
        const donorInfo = donorsData[i];
        // Create User
        const user = await User.create({
            name: donorInfo.name,
            email: `donor${i}@test.com`,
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
            age: 30,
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

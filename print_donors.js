// Script to print all donors from the database
const mongoose = require('mongoose');
const Donor = require('./models/Donor');
const User = require('./models/User');

const MONGO_URI = 'mongodb+srv://ajayputtam3_db_user:ijrPrgUwT8M9Jpjt@cluster0.oyweqev.mongodb.net/blood_donor_matcher?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(async () => {
        console.log('Connected to MongoDB');
        const donors = await Donor.find({}).populate('user');
        if (donors.length === 0) {
            console.log('No donors found in the database.');
        } else {
            donors.forEach((donor, idx) => {
                console.log(`Donor #${idx + 1}:`);
                console.log('Name:', donor.user?.name);
                console.log('Blood Group:', donor.bloodGroup);
                console.log('Available:', donor.available);
                console.log('Location:', donor.location?.coordinates);
                console.log('Phone:', donor.user?.phone);
                console.log('---');
            });
        }
        mongoose.disconnect();
    })
    .catch(err => {
        console.error('MongoDB connection error:', err);
    });

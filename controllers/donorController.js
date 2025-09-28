// Donor dashboard, accept/decline requests
const Donor = require('../models/Donor');
const Request = require('../models/Request');
const { sendNotification } = require('../utils/notification');

exports.getDashboard = async (req, res) => {
  try {
    const donor = await Donor.findOne({ user: req.user.userId }).populate('user');
    if (!donor) return res.status(404).json({ message: 'Donor profile not found' });
    res.json({
      donor,
      stats: {
        totalDonations: donor.totalDonations,
        nextEligibleDate: donor.nextEligibleDate,
        bloodscore: donor.bloodscore,
        badges: donor.badges,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateAvailability = async (req, res) => {
  try {
    const { available } = req.body;
    const donor = await Donor.findOneAndUpdate(
      { user: req.user.userId },
      { available },
      { new: true }
    );
    res.json(donor);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.respondToRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { action } = req.body; // 'accept' or 'decline'
    const donor = await Donor.findOne({ user: req.user.userId }).populate('user');
    if (!donor) return res.status(404).json({ message: 'Donor not found' });

    const requestDoc = await Request.findById(requestId).populate('patient');
    if (!requestDoc) return res.status(404).json({ message: 'Request not found' });

    if (action === 'accept') {
      requestDoc.status = 'accepted';
      requestDoc.acceptedDonor = donor._id;
    } else if (action === 'decline') {
      requestDoc.status = 'declined';
    }
    await requestDoc.save();

    // Notify patient
    await sendNotification({
      to: requestDoc.patient.email,
      subject: `Donor ${action}ed your request`,
      message: `Donor ${donor.user.name} has ${action}ed your request.`
    });

    res.json({ message: `Request ${action}ed` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};



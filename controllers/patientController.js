// Patient features: create blood request, find nearby donors, show on map
const User = require('../models/User');
const Request = require('../models/Request');
const { sendNotification } = require('../utils/notification');
const geolib = require('geolib');

exports.createRequest = async (req, res) => {
  try {
    const { bloodType, urgency, hospital } = req.body; // expect hospital.location.coordinates
    const hospitalCoords = hospital?.location?.coordinates;
    if (!bloodType || !hospitalCoords) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Create request
    const requestDoc = await Request.create({
      patient: req.user.userId,
      bloodType,
      urgency: urgency || 'high',
      hospital: {
        name: hospital.name || '',
        address: hospital.address || {},
        location: { type: 'Point', coordinates: hospitalCoords }
      }
    });

    // Find nearby compatible donors by blood type and availability using geospatial query on User model
    const compatible = Request.prototype.getCompatibleBloodTypes ? requestDoc.getCompatibleBloodTypes() : [bloodType];
    const [lng, lat] = hospitalCoords;
    const nearbyDonors = await User.find({ userType: 'donor', isAvailable: true, isVerified: true, bloodType: { $in: compatible }, location: { $near: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: 20000 } } }).select('name phone bloodType location email');

    // Build matched donors list and compute distances
    const matchedDonors = nearbyDonors.map(d => {
      const coords = d.location?.coordinates || null;
      let distance = null;
      if (coords) {
        const meters = geolib.getDistance({ latitude: lat, longitude: lng }, { latitude: coords[1], longitude: coords[0] });
        distance = Math.round((meters / 1000) * 10) / 10;
      }
      return { donor: d._id, name: d.name, phone: d.phone, bloodType: d.bloodType, location: d.location, distance };
    });

    requestDoc.matchedDonors = matchedDonors.map(m => ({ donor: m.donor, status: 'pending' }));
    requestDoc.status = matchedDonors.length ? 'matched' : 'open';
    await requestDoc.save();

    // Send notifications (placeholder)
    await Promise.all(
      matchedDonors.map(m =>
        sendNotification({
          to: m.email || m.phone || undefined,
          subject: 'Urgent Blood Request',
          message: `Patient needs ${bloodType} near you. Request ID: ${requestDoc._id}`
        })
      )
    );

    res.status(201).json({ request: requestDoc, matchedDonors });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getMyRequests = async (req, res) => {
  try {
    const requests = await Request.find({ patient: req.user.userId }).populate('matchedDonors.donor', 'name phone bloodType location');
    res.json(requests);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};



// Location + geospatial routes for Leaflet integration
// Donors are stored as User documents (userType: 'donor') in this project.
const User = require('../models/User');
const geolib = require('geolib');

exports.nearbyDonors = async (req, res) => {
  try {
    const { lng, lat, radius = 20000, bloodGroup } = req.query; // radius expected in meters
    console.log('[mapController] nearbyDonors called with query:', req.query);
    if (!lng || !lat) return res.status(400).json({ message: 'Missing coordinates' });

    const parsedLng = parseFloat(lng);
    const parsedLat = parseFloat(lat);
    const parsedRadius = Number(radius) || 20000;

    // Build query using User model fields (isAvailable, bloodType)
    const query = {
      userType: 'donor',
      isAvailable: true,
      // Temporarily removing isVerified check
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parsedLng, parsedLat] },
          $maxDistance: parsedRadius
        }
      }
    };
    if (bloodGroup) query.bloodType = bloodGroup;

    console.log('[mapController] executing query:', JSON.stringify(query, null, 2));

    // First check if we have any donors at all
    const totalDonors = await User.countDocuments({ userType: 'donor' });
    console.log('[mapController] total donors in database:', totalDonors);

    const verifiedDonors = await User.countDocuments({ userType: 'donor', isVerified: true });
    console.log('[mapController] verified donors:', verifiedDonors);

    const availableDonors = await User.countDocuments({ userType: 'donor', isAvailable: true });
    console.log('[mapController] available donors:', availableDonors);

    const donorsWithLocation = await User.countDocuments({
      userType: 'donor',
      'location.coordinates': { $exists: true, $type: 'array' }
    });
    console.log('[mapController] donors with location:', donorsWithLocation);

    const users = await User.find(query).select('name phone email bloodType location').limit(200);
    console.log('[mapController] found users count:', users.length);

    // Debug: Print raw user data
    console.log('[mapController] raw users:', users.map(u => ({
      name: u.name,
      bloodType: u.bloodType,
      coordinates: u.location?.coordinates
    })));

    // Map to a shape expected by frontend code: { user: { name, phone, email }, bloodGroup, location, distance }
    const donors = users.map(u => {
      const coords = u.location && Array.isArray(u.location.coordinates) ? u.location.coordinates : null; // [lng, lat]
      console.log(`[mapController] Processing donor ${u.name}:`, {
        hasLocation: !!u.location,
        hasCoords: !!coords,
        coords: coords
      });

      let distanceKm = null;
      if (coords) {
        const meters = geolib.getDistance({ latitude: parsedLat, longitude: parsedLng }, { latitude: coords[1], longitude: coords[0] });
        distanceKm = Math.round((meters / 1000) * 10) / 10; // one decimal place
      }
      return {
        user: { name: u.name, phone: u.phone, email: u.email },
        bloodGroup: u.bloodType || null,
        location: u.location,
        distance: distanceKm
      };
    }).sort((a, b) => (a.distance || 0) - (b.distance || 0));

    res.json(donors);
  } catch (err) {
    console.error('nearbyDonors error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};



const express = require('express');
const router = express.Router();
const mapController = require('../controllers/mapController');

// GET /api/map/nearby-donors?lng=...&lat=...&radius=...&bloodGroup=...
router.get('/nearby-donors', mapController.nearbyDonors);

module.exports = router;



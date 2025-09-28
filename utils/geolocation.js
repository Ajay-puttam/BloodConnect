// Geospatial helpers using geolib
const geolib = require('geolib');

// Calculate distance in meters between two { latitude, longitude } points
function getDistanceMeters(pointA, pointB) {
  return geolib.getDistance(pointA, pointB);
}

// Determine if a point is within a given radius (meters)
function isWithinRadius(center, point, radiusMeters) {
  const distance = getDistanceMeters(center, point);
  return distance <= radiusMeters;
}

module.exports = { getDistanceMeters, isWithinRadius };



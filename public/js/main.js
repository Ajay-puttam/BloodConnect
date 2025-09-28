// Expose contactDonor globally for donor card buttons
window.contactDonor = function (name, phone) {
  if (!phone || phone === 'N/A') {
    alert(`No contact info available for ${name}`);
    return;
  }
  alert(`Contacting ${name} at ${phone}`);
  // You can add actual call/SMS logic here if needed
};
// Frontend JS for homepage: map + request creation

const token = localStorage.getItem('token');

// Initialize Leaflet map only once, and suppress toast on dashboard navigation
window.suppressMapToast = function () {
  window._suppressMapToast = true;
};
let mapInitialized = false;
const mapEl = document.getElementById('map');
if (mapEl && !mapInitialized) {
  mapInitialized = true;
  const map = L.map('map').setView([20.5937, 78.9629], 5);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

  let hospitalMarker;
  let donorLayer = L.layerGroup().addTo(map);

  map.on('click', (e) => {
    document.getElementById('locationInput').value = `${e.latlng.lng},${e.latlng.lat}`;
    if (hospitalMarker) map.removeLayer(hospitalMarker);
    hospitalMarker = L.marker(e.latlng).addTo(map).bindPopup('Hospital location');
  });

  async function loadNearbyDonors(lng, lat, bloodGroup) {
    const params = new URLSearchParams({ lng, lat, bloodGroup, radius: 20000 });
    let donors = [];
    try {
      console.log('[DEBUG] loadNearbyDonors called with:', lng, lat, bloodGroup);
      console.log('[DEBUG] Querying donor API:', `/api/map/nearby-donors?${params.toString()}`);
      const res = await fetch(`/api/map/nearby-donors?${params.toString()}`);
      console.log('[DEBUG] Donor API fetch response object:', res);
      if (!res.ok) {
        console.error('[DEBUG] Donor API error:', res.status, await res.text());
        document.getElementById('matches').innerHTML = '<span class="text-red-600">Error loading donors from backend</span>';
        document.getElementById('donors-list').innerHTML = '<div class="text-center py-8 text-red-600">Backend error. Check server logs.</div>';
        return;
      }
      donors = await res.json();
      console.log('[DEBUG] Donor API response (parsed):', donors);
    } catch (err) {
      console.error('[DEBUG] Donor API fetch failed:', err);
      document.getElementById('matches').innerHTML = '<span class="text-red-600">Could not reach backend API</span>';
      document.getElementById('donors-list').innerHTML = '<div class="text-center py-8 text-red-600">Could not reach backend API</div>';
      return;
    }
    donorLayer.clearLayers();
    let donorCount = 0;
    console.log('[DEBUG] Rendering donor pins and list. Donors:', donors);
    donors.forEach(d => {
      if (d.location?.coordinates?.length === 2) {
        donorCount++;
        const [dlng, dlat] = d.location.coordinates;
        // Custom donor pin (blood drop)
        const donorIcon = L.divIcon({
          className: 'donor-marker',
          html: `<div style="background: #e53935; border-radius: 50%; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(229,57,53,0.15);">
            <img src="/public/img/donor-pin.png" alt="Donor" style="width: 28px; height: 28px;" />
          </div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 36]
        });
        L.marker([dlat, dlng], { icon: donorIcon })
          .addTo(donorLayer)
          .bindTooltip(
            `<div style='min-width:160px;'>
              <strong>${d.user?.name || 'Donor'}</strong><br>
              <span class='badge badge-blood'>${d.bloodGroup}</span><br>
              <span><i class='fas fa-phone'></i> ${d.user?.phone || 'N/A'}</span><br>
              <span><i class='fas fa-map-marker-alt'></i> ${d.location.coordinates.join(', ')}</span>
            </div>`,
            { direction: 'top', offset: [0, -10], className: 'donor-tooltip' }
          );
      }
    });
    // Update donor count and friendly message
    document.getElementById('matches').innerHTML = donorCount > 0
      ? `<span class='font-bold text-red-600'>${donorCount}</span> donors nearby`
      : `<span class='text-gray-500'>No donors available nearby</span>`;
    // Update Available Donors list
    const list = document.getElementById('donors-list');
    list.innerHTML = '';
    if (donors.length === 0) {
      list.innerHTML = `
        <div class="text-center py-8 text-gray-500">
          <i class="fas fa-search text-4xl mb-2"></i>
          <p>No donors available nearby</p>
        </div>
      `;
      return;
    }
    donors.forEach((donor, idx) => {
      const card = document.createElement('div');
      card.className = 'donor-card-modern bg-white shadow-lg rounded-xl p-4 flex items-center justify-between mb-2 animate-fadeInUp';
      card.style.animationDelay = `${idx * 0.07}s`;
      card.innerHTML = `
        <div class="flex items-center space-x-4">
          <div class="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center shadow">
            <img src="/public/img/donor-pin.png" alt="Donor" style="width:28px;height:28px;" />
          </div>
          <div>
            <h4 class="font-semibold text-gray-900">${donor.user?.name || 'Donor'}</h4>
            <span class="inline-block px-2 py-1 text-xs font-bold rounded bg-red-600 text-white shadow badge-blood">${donor.bloodGroup}</span>
            <p class="text-xs text-gray-500 mt-1"><i class="fas fa-map-marker-alt mr-1"></i> ${donor.distance ? donor.distance + ' km' : 'Nearby'}</p>
            <p class="text-xs text-gray-500 mt-1"><i class="fas fa-phone-alt mr-1"></i> ${donor.user?.phone || 'N/A'}</p>
          </div>
        </div>
        <div class="flex flex-col items-end">
          <button class="contact-btn bg-gradient-to-r from-red-500 to-red-700 text-white px-3 py-1 rounded shadow hover:from-red-600 hover:to-red-800 transition" onclick="window.contactDonor && contactDonor('${donor.user?.name || 'Donor'}', '${donor.user?.phone || 'N/A'}')">
            <i class="fas fa-phone-alt mr-1"></i> Contact
          </button>
        </div>
      `;
      list.appendChild(card);
    });
  }

  const requestFormEl = document.getElementById('requestForm');
  if (!requestFormEl) {
    console.error('[DEBUG] requestForm element not found. Check your HTML for id="requestForm"');
    // Show visible error on page
    const matchesDiv = document.getElementById('matches');
    if (matchesDiv) {
      matchesDiv.innerHTML = '<span style="color:red;font-weight:bold">ERROR: Blood request form not found. Check your HTML for id="requestForm".</span>';
    }
    return;
  }
  console.log('[DEBUG] requestForm event handler attached.');
  requestFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log('[DEBUG] requestForm submit event fired');
    if (!token) { alert('Please login as patient to create a request.'); return; }
    const form = new FormData(e.target);
    const bloodGroup = form.get('bloodGroup');
    const urgency = form.get('urgency');
    const coordsStr = document.getElementById('locationInput').value;
    if (!coordsStr) { alert('Please click on the map to choose hospital location'); return; }
    const coords = coordsStr.split(',').map(Number);

    // Normalize payload to match backend: routes expect `bloodType` and `hospital.location.coordinates`
    // Build payload matching backend validators: uses `bloodType` and `hospital.location.coordinates`
    const payload = {
      bloodType: bloodGroup,
      urgency,
      hospital: {
        name: 'Selected Hospital', // index form doesn't collect name, provide a default
        address: { street: '' },
        location: { type: 'Point', coordinates: coords }
      },
      description: ''
    };
    console.log('[DEBUG] Submitting blood request with payload:', payload);
    // Open a blank window synchronously to avoid popup blockers
    const newWin = window.open('', '_blank');
    const res = await fetch('/api/patients/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok) {
      const [lng, lat] = coords;
      const url = `/nearbyDonorsMap.html?lng=${lng}&lat=${lat}&bloodGroup=${encodeURIComponent(bloodGroup)}`;
      console.log('[DEBUG] Blood request created successfully. Opening map in new tab with:', url);
      if (newWin) {
        newWin.location.href = url;
      } else {
        // Fallback if popup blocked
        window.location.href = url;
      }
    } else {
      console.error('[DEBUG] Blood request creation failed:', data);
      if (newWin) newWin.close();
      alert(data.message || 'Failed to create request');
    }
  });
}



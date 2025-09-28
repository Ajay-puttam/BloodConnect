// This script loads the map and nearby donors based on query params
window.onload = async function () {
  const urlParams = new URLSearchParams(window.location.search);
  const lng = urlParams.get('lng');
  const lat = urlParams.get('lat');
  const bloodGroup = urlParams.get('bloodGroup');
  if (!lng || !lat) {
    document.getElementById('matches').innerHTML = '<span style="color:red">Missing location parameters</span>';
    return;
  }
  const map = L.map('map').setView([lat, lng], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
  const hospitalMarker = L.marker([lat, lng]).addTo(map).bindPopup('Hospital location').openPopup();
  let donorLayer = L.layerGroup().addTo(map);

  async function loadNearbyDonors(lng, lat, bloodGroup) {
    const params = new URLSearchParams({ lng, lat, bloodGroup, radius: 20000 });
    let donors = [];
    try {
      console.log('Fetching donors with params:', { lng, lat, bloodGroup });
      const apiUrl = `http://localhost:10000/api/map/nearby-donors?${params.toString()}`;
      console.log('API URL:', apiUrl);
      const res = await fetch(apiUrl);
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Backend error:', errorText);
        document.getElementById('matches').innerHTML = '<span class="text-red-600">Error loading donors from backend</span>';
        document.getElementById('donors-list').innerHTML = '<div class="text-center py-8 text-red-600">Backend error. Check server logs.</div>';
        return;
      }
      donors = await res.json();
      console.log('Received donors:', donors);
    } catch (err) {
      document.getElementById('matches').innerHTML = '<span class="text-red-600">Could not reach backend API</span>';
      document.getElementById('donors-list').innerHTML = '<div class="text-center py-8 text-red-600">Could not reach backend API</div>';
      return;
    }
    donorLayer.clearLayers();
    let donorCount = 0;
    donors.forEach(d => {
      if (d.location?.coordinates?.length === 2) {
        donorCount++;
        console.log('Creating marker for donor:', d);
        const [dlng, dlat] = d.location.coordinates;
        console.log('Donor coordinates:', { dlat, dlng });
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
    document.getElementById('matches').innerHTML = donorCount > 0
      ? `<span class='font-bold text-red-600'>${donorCount}</span> donors nearby`
      : `<span class='text-gray-500'>No donors available nearby</span>`;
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

  await loadNearbyDonors(lng, lat, bloodGroup);
};

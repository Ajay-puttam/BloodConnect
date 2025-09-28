// Donor Dashboard UI and Logic
// Lightweight, mobile-friendly dashboard for donor profile
// API endpoints: GET /api/auth/me, PUT /api/donors/availability, PUT /api/donors/location

// Utility: Mask phone number
function maskPhone(phone) {
    if (!phone) return '';
    return phone.replace(/(\d{2})\d{6}(\d{2})/, '$1******$2');
}

// Utility: Format date
function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString();
}

// Utility: Calculate next eligible donation date (assume 90 days)
function nextEligibleDate(lastDonationDate) {
    if (!lastDonationDate) return '';
    const d = new Date(lastDonationDate);
    d.setDate(d.getDate() + 90);
    return d.toLocaleDateString();
}

// Toast helper (reuse global toast if available)
function showToast(msg, type = 'success') {
    if (typeof toast === 'function') toast(msg, type);
    else alert(msg);
}

// Render donor dashboard
async function renderDonorDashboard() {
    const container = document.getElementById('donor-dashboard');
    if (!container) return;
    container.innerHTML = '<div class="text-center py-6">Loading profile...</div>';
    let token = localStorage.getItem('jwt');
    try {
        // Fetch profile
        const resp = await fetch('/api/auth/me', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (!resp.ok) throw new Error('Failed to fetch profile');
        const user = await resp.json();
        // Destructure fields
        const { name, bloodType, phone, age, lastDonationDate, location, isVerified, isAvailable, medicalHistory, hospital } = user;
        // Dashboard UI
        container.innerHTML = `
        <div class="max-w-md mx-auto bg-white rounded-xl shadow-lg p-4 mt-4 mb-8">
            <div class="flex items-center justify-between mb-2">
                <h2 class="text-xl font-bold">${name || 'Donor'}</h2>
                <span class="inline-block px-2 py-1 rounded bg-red-100 text-red-700 text-xs font-semibold">${bloodType || ''}</span>
            </div>
            <div class="mb-2 text-sm text-gray-700">
                <span class="font-medium">Phone:</span> ${maskPhone(phone)}<br>
                <span class="font-medium">Age:</span> ${age || ''}<br>
                <span class="font-medium">Last Donation:</span> ${formatDate(lastDonationDate)}<br>
                <span class="font-medium">Location:</span> ${location ? `${location.lat}, ${location.lng}` : 'Not set'}<br>
                ${isVerified ? '<span class="inline-block px-2 py-1 rounded bg-green-100 text-green-700 text-xs font-semibold">Verified</span>' : ''}
            </div>
            <div class="mb-2">
                <button id="edit-profile-btn" class="bg-blue-500 text-white px-3 py-1 rounded shadow">Edit</button>
            </div>
            <div class="mb-4 flex items-center justify-between">
                <span class="font-medium">Available to Donate:</span>
                <label class="switch">
                    <input type="checkbox" id="availability-toggle" ${isAvailable ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
                <span class="ml-2 text-xs text-gray-500" title="Next eligible: ${nextEligibleDate(lastDonationDate)}">?</span>
            </div>
            <div class="mb-2">
                <button id="set-location-btn" class="bg-green-500 text-white px-3 py-1 rounded shadow">Set my location</button>
            </div>
            <div id="dashboard-map" class="w-full h-40 rounded mb-2" style="background:#f3f4f6;"></div>
        </div>
        `;
        // Availability toggle logic
        const toggle = document.getElementById('availability-toggle');
        toggle.addEventListener('change', async function () {
            const newStatus = toggle.checked;
            try {
                // PUT /api/donors/availability
                const resp = await fetch('/api/donors/availability', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ isAvailable: newStatus })
                });
                if (!resp.ok) throw new Error('Failed to update availability');
                showToast('Availability updated!', 'success');
            } catch (err) {
                showToast('Failed to update availability', 'error');
                toggle.checked = !newStatus;
            }
        });
        // Set location logic
        document.getElementById('set-location-btn').addEventListener('click', function () {
            if (!navigator.geolocation) return showToast('Geolocation not supported', 'error');
            navigator.geolocation.getCurrentPosition(async pos => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                try {
                    // PUT /api/donors/location (update endpoint if needed)
                    const resp = await fetch('/api/donors/location', {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': 'Bearer ' + token
                        },
                        body: JSON.stringify({ lat, lng })
                    });
                    if (!resp.ok) throw new Error('Failed to update location');
                    showToast('Location updated!', 'success');
                    // Show marker on map
                    showDashboardMap(lat, lng);
                } catch (err) {
                    showToast('Failed to update location', 'error');
                }
            }, () => showToast('Unable to get location', 'error'), { enableHighAccuracy: true });
        });
        // Show map marker
        function showDashboardMap(lat, lng) {
            const mapDiv = document.getElementById('dashboard-map');
            if (!mapDiv) return;
            mapDiv.innerHTML = '';
            // Use leaflet if available, else fallback
            if (window.L) {
                mapDiv._leaflet_map && mapDiv._leaflet_map.remove();
                const map = L.map(mapDiv).setView([lat, lng], 14);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
                L.marker([lat, lng]).addTo(map).bindPopup('Your location').openPopup();
                mapDiv._leaflet_map = map;
            } else {
                mapDiv.innerHTML = `<div class='text-xs text-gray-500'>Lat: ${lat}, Lng: ${lng}</div>`;
            }
        }
        if (location && location.lat && location.lng) showDashboardMap(location.lat, location.lng);
        // Edit button logic (show modal or inline form)
        document.getElementById('edit-profile-btn').addEventListener('click', function () {
            showToast('Edit profile feature coming soon!', 'info');
            // TODO: Implement edit modal or inline form
        });
    } catch (err) {
        container.innerHTML = '<div class="text-center py-6 text-red-500">Failed to load profile</div>';
        showToast('Failed to load profile', 'error');
    }
}

// To show dashboard after login/register, call renderDonorDashboard() and ensure <div id="donor-dashboard"></div> exists in your HTML.
// To show via "My Profile" button, call renderDonorDashboard() on click.
// Update endpoint names in fetch() if your server routes differ.

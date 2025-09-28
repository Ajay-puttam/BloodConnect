// Modern Donor Dashboard - Medical Theme
// API endpoints: GET /api/auth/me, PUT /api/donors/availability, PUT /api/donors/location
// Color palette: #0077b6 (blue), #e63946 (red), #38b000 (green), #f8f9fa (bg), #343a40 (text)

function maskPhone(phone) {
    if (!phone) return '';
    return phone.replace(/(\d{2})\d{5,6}(\d{3,4})/, '$1*****$2');
}
function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function nextEligibleDate(lastDonationDate) {
    if (!lastDonationDate) return '';
    const d = new Date(lastDonationDate);
    d.setDate(d.getDate() + 90);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function showToast(msg, type = 'success') {
    if (typeof toast === 'function') toast(msg, type);
    else alert(msg);
}

async function renderDonorDashboardModern() {
    const container = document.getElementById('donor-dashboard');
    if (!container) return;
    container.innerHTML = '<div class="text-center py-8">Loading profile...</div>';
    let token = localStorage.getItem('jwt');
    try {
        const resp = await fetch('/api/auth/me', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (!resp.ok) throw new Error('Failed to fetch profile');
        const data = await resp.json();
        const user = data.user || {};
        console.log('Fetched donor data:', user);

        // Helper for missing fields
        function safe(val, fallback = 'Not provided') {
            return (val !== undefined && val !== null && val !== '') ? val : fallback;
        }
        const name = safe(user.name);
        const bloodType = safe(user.bloodType);
        const phone = safe(user.phone);
        const age = safe(user.age);
        const lastDonationDate = safe(user.lastDonationDate);
        const location = user.location || {};
        const address = safe(user.address);
        const isVerified = !!user.isVerified;
        const isAvailable = !!user.isAvailable;
        const medicalHistory = Array.isArray(user.medicalHistory) ? user.medicalHistory.map(m => m.notes || JSON.stringify(m)).join(', ') : safe(user.medicalHistory);
        // Avatar initials
        const initials = name ? name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'D';
        // Format location string for display
        let locationDisplay = 'Not provided';
        if (location && typeof location.lat === 'number' && typeof location.lng === 'number') {
            locationDisplay = `Lat: ${location.lat}, Lng: ${location.lng}`;
        } else if (address !== 'Not provided') {
            locationDisplay = address;
        }
        container.innerHTML = `
        <div class="dashboard-modern fade-in bg-[#f8f9fa] min-h-screen flex flex-col items-center px-2 py-6">
            <div class="w-full flex justify-between items-center mb-2">
                <button id="home-btn" class="bg-[#0077b6] text-white px-4 py-2 rounded-lg shadow hover:bg-[#0096c7] transition flex items-center gap-2"><i class="material-icons">home</i>Home</button>
            </div>
            <div class="header-card flex flex-col items-center mb-6">
                <div class="avatar-circle bg-gray-300 flex items-center justify-center rounded-full w-24 h-24 mb-2 text-3xl font-bold text-[#343a40]">${initials}</div>
                <div class="flex items-center gap-2">
                    <span class="text-2xl font-bold text-[#0077b6]">${name}</span>
                    ${isVerified ? '<span class="ml-1"><i class="material-icons" style="color:#38b000;font-size:1.5rem;vertical-align:middle;">check_circle</i></span>' : ''}
                </div>
                <span class="inline-block px-3 py-1 rounded-full bg-[#e63946] text-white font-semibold text-lg mt-2">${bloodType}</span>
            </div>
            <div class="details-card grid gap-4 w-full max-w-md mb-6">
                <div class="card-row flex items-center justify-between bg-white rounded-xl shadow p-4">
                    <span class="flex items-center gap-2 text-[#343a40]"><i class="material-icons">call</i> <span class="font-medium">Phone:</span></span>
                    <span class="font-mono">${phone !== 'Not provided' ? maskPhone(phone) : 'Not provided'}</span>
                </div>
                <div class="card-row flex items-center justify-between bg-white rounded-xl shadow p-4">
                    <span class="flex items-center gap-2 text-[#343a40]"><i class="material-icons">cake</i> <span class="font-medium">Age:</span></span>
                    <span>${age}</span>
                </div>
                <div class="card-row flex items-center justify-between bg-white rounded-xl shadow p-4">
                    <span class="flex items-center gap-2 text-[#343a40]"><i class="material-icons">water_drop</i> <span class="font-medium">Last Donation:</span></span>
                    <span>${lastDonationDate !== 'Not provided' ? formatDate(lastDonationDate) : 'Not provided'}</span>
                </div>
                <div class="card-row flex items-center justify-between bg-white rounded-xl shadow p-4">
                    <span class="flex items-center gap-2 text-[#343a40]"><i class="material-icons">location_on</i> <span class="font-medium">Location:</span></span>
                    <span>${locationDisplay}</span>
                </div>
                <div class="card-row flex items-center justify-between bg-white rounded-xl shadow p-4">
                    <span class="flex items-center gap-2 text-[#343a40]"><i class="material-icons">description</i> <span class="font-medium">Medical History:</span></span>
                    <span>${medicalHistory || 'Not provided'}</span>
                </div>
                <div class="flex justify-end">
                    <button id="edit-details-btn" class="edit-btn bg-[#0077b6] text-white px-4 py-2 rounded-lg shadow hover:bg-[#0096c7] transition">Edit Details</button>
                </div>
            </div>
            <div class="availability-card bg-white rounded-xl shadow p-4 w-full max-w-md mb-6 flex flex-col gap-2">
                <div class="flex items-center justify-between mb-2">
                    <span class="font-semibold text-[#343a40] flex items-center gap-2"><i class="material-icons">check_circle</i>Available to Donate</span>
                    <label class="switch">
                        <input type="checkbox" id="availability-toggle" ${isAvailable ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                </div>
                <span class="text-xs text-gray-500" title="Next eligible: ${nextEligibleDate(lastDonationDate)}">Next eligible: ${lastDonationDate !== 'Not provided' ? nextEligibleDate(lastDonationDate) : 'Not provided'}</span>
            </div>
        </div>
        <div id="edit-modal" class="fixed inset-0 bg-black bg-opacity-40 z-50 hidden flex items-center justify-center fade-in">
            <div class="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm">
                <h3 class="text-xl font-bold text-[#0077b6] mb-4">Edit Details</h3>
                <form id="edit-details-form" class="grid gap-4">
                    <input type="text" id="edit-name" value="${name}" class="form-input px-3 py-2 rounded border border-gray-300">
                    <input type="tel" id="edit-phone" value="${phone !== 'Not provided' ? phone : ''}" class="form-input px-3 py-2 rounded border border-gray-300">
                    <input type="text" id="edit-hospital" value="" class="form-input px-3 py-2 rounded border border-gray-300" placeholder="Hospital (optional)">
                    <textarea id="edit-medical-history" rows="2" class="form-input px-3 py-2 rounded border border-gray-300" placeholder="Medical History">${medicalHistory || ''}</textarea>
                    <div class="flex justify-end gap-2 mt-2">
                        <button type="button" id="close-edit-modal" class="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400 transition">Cancel</button>
                        <button type="submit" class="bg-[#0077b6] text-white px-4 py-2 rounded hover:bg-[#0096c7] transition">Save</button>
                    </div>
                </form>
            </div>
        </div>
        `;
        // Home button navigation
        const homeBtn = document.getElementById('home-btn');
        if (homeBtn) {
            homeBtn.addEventListener('click', function (e) {
                e.preventDefault();
                // If on donor-dashboard.html, always redirect to index.html
                if (window.location.pathname.endsWith('donor-dashboard.html')) {
                    window.location.href = '/index.html';
                    return;
                }
                // ...existing code for other flows...
                // Hide dashboard, show main content (without reload)
                document.getElementById('donor-dashboard').style.display = 'none';
                var mainContent = document.querySelector('.min-h-screen');
                if (mainContent) mainContent.style.display = '';
                if (window.suppressMapToast) window.suppressMapToast();
            });
        }
        // Availability toggle logic
        const toggle = document.getElementById('availability-toggle');
        toggle.addEventListener('change', async function () {
            const newStatus = toggle.checked;
            try {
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
        // ...existing code...
        // Edit modal logic
        const editBtn = document.getElementById('edit-details-btn');
        const editModal = document.getElementById('edit-modal');
        const closeEditModal = document.getElementById('close-edit-modal');
        editBtn.addEventListener('click', () => { editModal.style.display = 'flex'; });
        closeEditModal.addEventListener('click', () => { editModal.style.display = 'none'; });
        document.getElementById('edit-details-form').addEventListener('submit', async function (e) {
            e.preventDefault();
            const newName = document.getElementById('edit-name').value;
            const newPhone = document.getElementById('edit-phone').value;
            const newHospital = document.getElementById('edit-hospital').value;
            const newMedicalHistory = document.getElementById('edit-medical-history').value;
            try {
                // PUT /api/donors/profile (update endpoint if needed)
                const resp = await fetch('/api/donors/profile', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ name: newName, phone: newPhone, hospital: newHospital, medicalHistory: newMedicalHistory })
                });
                if (!resp.ok) throw new Error('Failed to update profile');
                showToast('Profile updated!', 'success');
                editModal.style.display = 'none';
                renderDonorDashboardModern();
            } catch (err) {
                showToast('Failed to update profile', 'error');
            }
        });
    } catch (err) {
        container.innerHTML = '<div class="text-center py-8 text-[#e63946]">Failed to load profile</div>';
        showToast('Failed to load profile', 'error');
    }
}
// To show dashboard after login/register, call renderDonorDashboardModern() and ensure <div id="donor-dashboard"></div> exists in your HTML.
// To show via profile icon, call renderDonorDashboardModern() on click.
// Update endpoint names in fetch() if your server routes differ.

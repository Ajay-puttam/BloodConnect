// Blood Donor Matcher - Main Application Logic
// Maintains all existing functionality with enhanced UI

// Toast notification system
function toast(message, type = 'success') {
    const container = document.getElementById('toasts');
    const toast = document.createElement('div');

    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️',
        warning: '⚠️'
    };

    toast.className = `toast-enter bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-4 py-3 rounded-lg shadow-lg border-l-4 ${type === 'success' ? 'border-green-500' :
        type === 'error' ? 'border-red-500' :
            type === 'warning' ? 'border-yellow-500' : 'border-blue-500'
        } min-w-80 max-w-sm`;

    toast.innerHTML = `
        <div class="flex items-center space-x-3">
            <span class="text-lg">${icons[type] || icons.info}</span>
            <span class="text-sm font-medium">${message}</span>
        </div>
    `;

    container.appendChild(toast);

    // Auto remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove('toast-enter');
        toast.classList.add('toast-exit');
        setTimeout(() => {
            if (container.contains(toast)) {
                container.removeChild(toast);
            }
        }, 300);
    }, 4000);
}
// ...rest of the code remains unchanged, as the file already matches the requested solution.

// Geocoding function
async function geocode(place) {
    try {
        const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(place)}`);
        const data = await resp.json();
        if (data && data.length > 0) {
            return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
        }
        throw new Error('Location not found');
    } catch (error) {
        console.error('Geocoding error:', error);
        throw error;
    }
}

// Map initialization and management
let map, hospitalMarker, donorLayer, userLocationMarker, miniMap;
const defaultCenter = [20.5937, 78.9629];

function initializeMap() {
    map = L.map('map').setView(defaultCenter, 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    donorLayer = L.layerGroup().addTo(map);

    // Attempt to get user's current location on map load
    map.locate({
        setView: true,
        maxZoom: 16,
        timeout: 10000, // 10 second timeout
        enableHighAccuracy: true
    });

    // Handle successful location detection
    map.on('locationfound', (e) => {
        const { lat, lng, accuracy } = e.latlng;
        const radius = accuracy;

        // Remove existing user location marker if any
        if (userLocationMarker) {
            userLocationMarker.remove();
        }

        // Create user location marker with popup
        userLocationMarker = L.marker([lat, lng], {
            icon: L.divIcon({
                className: 'marker-pop',
                html: '<div class="bg-blue-600 text-white p-2 rounded-full shadow-lg border-2 border-white"><i class="fas fa-user text-sm"></i></div>',
                iconSize: [32, 32],
                iconAnchor: [16, 16]
            })
        }).addTo(map).bindPopup('You are here').openPopup();

        // Add accuracy circle
        L.circle([lat, lng], radius, {
            color: '#3b82f6',
            fillColor: '#3b82f6',
            fillOpacity: 0.2,
            weight: 2
        }).addTo(map);

        console.log('User location found:', { lat, lng, accuracy });
        toast('Location detected! Map centered to your position.', 'success');
    });

    // Handle location error (permission denied or unavailable)
    map.on('locationerror', (e) => {
        console.warn('Location access denied or unavailable:', e.message);
        toast('Location access denied. Using default map view.', 'warning');
        // Keep default India map view - no action needed
    });

    // Map click handler for hospital location with reverse geocoding
    map.on('click', async (e) => {
        const { lat, lng } = e.latlng;

        // Remove existing hospital marker if any
        if (hospitalMarker) {
            hospitalMarker.remove();
        }

        // Save coordinates to hidden input
        document.getElementById('hospital-coords').value = `${lng},${lat}`;

        try {
            // Reverse geocoding to get readable address
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`);
            const data = await response.json();

            if (data && data.display_name) {
                // Auto-fill hospital address input with reverse geocoded address
                document.getElementById('hospital-address').value = data.display_name;

                // Create hospital marker with detailed popup
                hospitalMarker = L.marker([lat, lng], {
                    icon: L.divIcon({
                        className: 'marker-pop',
                        html: '<div class="bg-red-600 text-white p-2 rounded-full shadow-lg border-2 border-white"><i class="fas fa-hospital text-sm"></i></div>',
                        iconSize: [32, 32],
                        iconAnchor: [16, 16]
                    })
                }).addTo(map).bindPopup(`
                    <div class="text-center">
                        <h3 class="font-semibold text-red-600 mb-2">
                            <i class="fas fa-hospital mr-1"></i>
                            Hospital Location
                        </h3>
                        <p class="text-sm text-gray-600">${data.display_name}</p>
                    </div>
                `).openPopup();

                toast('Hospital location set and address auto-filled!', 'success');
                console.log('Hospital location set:', { lat, lng, address: data.display_name });
            } else {
                throw new Error('No address data received');
            }
        } catch (error) {
            console.error('Reverse geocoding failed:', error);

            // Fallback: create marker without address auto-fill
            hospitalMarker = L.marker([lat, lng], {
                icon: L.divIcon({
                    className: 'marker-pop',
                    html: '<div class="bg-red-600 text-white p-2 rounded-full shadow-lg border-2 border-white"><i class="fas fa-hospital text-sm"></i></div>',
                    iconSize: [32, 32],
                    iconAnchor: [16, 16]
                })
            }).addTo(map).bindPopup('Hospital Location').openPopup();

            toast('Hospital location set. Please enter address manually.', 'warning');
        }
    });
}

// Display matched donors in the list
function displayMatchedDonors(donors) {
    const list = document.getElementById('donors-list');
    list.innerHTML = '';

    if (donors.length === 0) {
        list.innerHTML = `
            <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                <i class="fas fa-search text-4xl mb-2"></i>
                <p>No nearby donors found</p>
            </div>
        `;
        return;
    }

    donors.forEach((donor, index) => {
        const donorCard = document.createElement('div');
        donorCard.className = 'donor-card bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow duration-200';

        const bloodTypeClass = donor.bloodType?.startsWith('A') ? 'bg-blood-a' :
            donor.bloodType?.startsWith('B') ? 'bg-blood-b' :
                donor.bloodType?.startsWith('AB') ? 'bg-blood-ab' : 'bg-blood-o';

        donorCard.innerHTML = `
    <div class="flex items-center justify-between">
        <div class="flex items-center space-x-3">
            <div class="w-10 h-10 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
                <i class="fas fa-user text-red-600 dark:text-red-400"></i>
            </div>
            <div>
                <h4 class="font-semibold text-gray-900 dark:text-white">${donor.name}</h4>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                    <i class="fas fa-map-marker-alt mr-1"></i>
                    ${donor.distance ? donor.distance + ' km away' : 'Nearby'}
                </p>
            </div>
        </div>
        <div class="flex items-center space-x-2">
            <span class="px-3 py-1 text-xs font-medium text-white rounded-full ${bloodTypeClass}">
                ${donor.bloodType}
            </span>
        </div>
    </div>
    <div class="mt-2 flex flex-col gap-2">
        <input type="text" class="extra-note-input px-2 py-1 border border-gray-300 rounded text-xs" placeholder="Add extra note (optional)">
        <button class="send-sms-btn bg-gradient-to-r from-red-500 to-red-700 text-white px-3 py-1 rounded shadow hover:from-red-600 hover:to-red-800 transition text-xs" data-donor-name="${donor.name}" data-donor-phone="${donor.phone || ''}" data-donor-bloodtype="${donor.bloodType}">
            <i class="fas fa-sms mr-1"></i>Send SMS
        </button>
    </div>
`;
        // Attach event listener after element is in DOM
        setTimeout(() => {
            const smsBtn = donorCard.querySelector('.send-sms-btn');
            const noteInput = donorCard.querySelector('.extra-note-input');
            if (smsBtn) {
                smsBtn.addEventListener('click', async function () {
                    const donorName = smsBtn.getAttribute('data-donor-name');
                    const donorPhone = smsBtn.getAttribute('data-donor-phone');
                    const donorBloodType = smsBtn.getAttribute('data-donor-bloodtype');
                    const extraNote = noteInput ? noteInput.value : '';
                    // Compose message using request details from global scope if available
                    let reqDetails = window._latestRequestDetails || {};
                    console.log('SMS request details:', reqDetails);
                    let msg = `Urgent Blood Request\nPatient needs ${reqDetails.bloodType || donorBloodType} blood.\nHospital: ${reqDetails.hospitalName || 'N/A'}, ${reqDetails.hospitalAddress || 'N/A'}.\nContact: ${reqDetails.requesterName || reqDetails.patientName || 'N/A'}, ${reqDetails.requesterPhone || reqDetails.patientPhone || 'N/A'}.\nAdditional Note: ${extraNote || ''}\nPlease respond if you can donate. Your help can save a life!`;

                    try {
                        const resp = await fetch('/api/notify/send-sms', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ phone: donorPhone, message: msg })
                        });
                        const data = await resp.json();
                        if (data.success) {
                            toast(`✅ SMS sent to ${donorName} at ${donorPhone}`, 'success');
                        } else {
                            toast(`❌ Failed to send SMS: ${data.error || 'Unknown error'}`, 'error');
                        }
                    } catch (err) {
                        toast(`❌ SMS error: ${err.message}`, 'error');
                    }
                });
            }
        }, 0);


        // Add animation delay for staggered effect
        donorCard.style.animationDelay = `${index * 0.1}s`;
        donorCard.classList.add('animate-fadeInUp');

        list.appendChild(donorCard);
    });
}

// Contact donor function
function contactDonor(name, phone) {
    toast(`Contacting ${name} at ${phone}`, 'info');
    // Here you could add actual contact functionality
}

// Update donor count display
function updateDonorCount(count) {
    const countElement = document.getElementById('donor-count');
    if (countElement) {
        countElement.textContent = count;
        countElement.classList.add('animate-pulse');
        setTimeout(() => countElement.classList.remove('animate-pulse'), 1000);
    }
}

// Form submission handler
document.getElementById('patient-form').addEventListener('submit', async function (e) {
    // --- Store request details for SMS use ---
    // (Do this before async code to ensure it's always set)
    const bloodType = document.getElementById('blood-type').value;
    const urgency = document.getElementById('urgency').value;
    const hospitalName = document.getElementById('hospital-name').value;
    const hospitalAddress = document.getElementById('hospital-address').value;
    const patientPhone = document.getElementById('patient-phone').value;
    const patientName = document.getElementById('patient-name').value || 'Anonymous';
    const notes = document.getElementById('notes').value;
    window._latestRequestDetails = {
        bloodType,
        hospitalName,
        hospitalAddress,
        requesterName: patientName,
        requesterPhone: patientPhone,
        patientName,
        patientPhone
    };

    e.preventDefault();

    let coordsStr = document.getElementById('hospital-coords').value;

    // Validate required fields
    if (!bloodType || !urgency || !hospitalName || !hospitalAddress || !patientPhone) {
        toast('Please fill in all required fields', 'error');
        return;
    }

    let lat, lng;
    try {
        if (coordsStr) {
            const parts = coordsStr.split(',').map(Number);
            lng = parts[0];
            lat = parts[1];
        } else {
            const g = await geocode(`${hospitalName}, ${hospitalAddress}`);
            lat = g.lat;
            lng = g.lng;
        }
    } catch (err) {
        toast('Please select a hospital location on the map or enter a valid address', 'error');
        return;
    }

    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Creating Request...';
    submitBtn.disabled = true;

    toast('Request created. Searching nearby donors...', 'info');

    try {
        // Search for nearby donors
        const params = new URLSearchParams({ bloodType, lat, lng, radius: 20 });
        console.log('Fetching donors with params:', { bloodType, lat, lng, radius: 20 });
        console.log('API URL:', `/api/donors/available?${params.toString()}`);

        const res = await fetch(`/api/donors/available?${params.toString()}`);
        console.log('API Response status:', res.status, res.statusText);

        if (!res.ok) {
            const errorText = await res.text();
            console.error('API Error Response:', errorText);
            throw new Error(`API request failed: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        console.log('API Response data:', data);
        const donors = data.donors || [];

        console.log('Loaded donors:', donors.length);

        updateDonorCount(donors.length);
        displayMatchedDonors(donors);

        // Clear existing donor markers and add new ones
        donorLayer.clearLayers();
        const points = [];

        donors.forEach(donor => {
            if (Array.isArray(donor.location?.coordinates)) {
                const [dlng, dlat] = donor.location.coordinates;
                points.push([dlat, dlng]);

                const bloodTypeClass = donor.bloodType?.startsWith('A') ? 'bg-red-500' :
                    donor.bloodType?.startsWith('B') ? 'bg-blue-500' :
                        donor.bloodType?.startsWith('AB') ? 'bg-purple-500' : 'bg-green-500';

                const marker = L.marker([dlat, dlng], {
                    icon: L.divIcon({
                        className: 'marker-pop',
                        html: `<div class="${bloodTypeClass} text-white p-2 rounded-full shadow-lg border-2 border-white text-xs font-bold">${donor.bloodType}</div>`,
                        iconSize: [28, 28],
                        iconAnchor: [14, 14]
                    })
                }).addTo(donorLayer).bindPopup(`
                    <div class="text-center">
                        <h3 class="font-semibold">${donor.name}</h3>
                        <p class="text-sm text-gray-600">Blood Type: ${donor.bloodType}</p>
                        <p class="text-sm text-gray-600">Distance: ${donor.distance ? donor.distance + ' km' : 'Nearby'}</p>
                    </div>
                `);
            }
        });

        // Add hospital marker to points for fitBounds
        if (hospitalMarker) {
            points.push(hospitalMarker.getLatLng());
        }

        // Fit map to show all markers
        if (points.length > 0) {
            map.fitBounds(L.latLngBounds(points), { padding: [20, 20] });
        }

        // Create backend request if logged in
        try {
            // Use the same key we set on login/register ('jwt')
            const token = localStorage.getItem('jwt');
            if (token) {
                const payload = {
                    bloodType,
                    urgency,
                    hospital: {
                        name: hospitalName,
                        address: { street: hospitalAddress },
                        location: { type: 'Point', coordinates: [lng, lat] }
                    },
                    description: notes
                };
                await fetch('/api/patients/request', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify(payload)
                });
                toast('Nearby donors have been notified via SMS', 'success');
            } else {
                toast('Request created successfully. Log in to send notifications to donors', 'info');
            }
        } catch (err) {
            console.warn('Failed to create request on backend:', err);
            toast('Request created locally. Backend integration requires login', 'warning');
        }

    } catch (err) {
        console.error('Failed to load donors:', err);
        console.error('Error details:', {
            message: err.message,
            stack: err.stack,
            bloodType,
            lat,
            lng
        });
        toast(`Error loading nearby donors: ${err.message}`, 'error');

        // Still display empty state
        updateDonorCount(0);
        displayMatchedDonors([]);
    } finally {
        // Reset button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// Socket.IO integration for real-time updates
let socket;
function initializeSocket() {
    socket = io();

    socket.on('connect', () => {
        console.log('Connected to server');
    });

    socket.on('donor-update', (data) => {
        toast(`Donor responded: ${data.status || 'update'}`, 'info');
    });

    socket.on('request-update', (data) => {
        toast('New blood request in your area', 'info');
    });

    socket.on('disconnect', () => {
        console.log('Disconnected from server');
    });
}

// Mode selector functionality
function initializeModeSelector() {
    const requestBtn = document.getElementById('request-mode-btn');
    const donateBtn = document.getElementById('donate-mode-btn');
    const patientFormPanel = document.getElementById('patient-form-panel');
    const donorCtaPanel = document.getElementById('donor-cta');

    // Set initial mode and ensure proper initial state
    document.body.dataset.mode = 'request';
    patientFormPanel.classList.remove('hide');
    donorCtaPanel.classList.remove('show');

    // Request Blood mode handler
    requestBtn.addEventListener('click', () => {
        // Update button states
        requestBtn.classList.add('active', 'bg-red-600', 'text-white', 'shadow-lg');
        requestBtn.classList.remove('bg-gray-200', 'text-gray-700');
        donateBtn.classList.remove('active', 'bg-green-600', 'text-white', 'shadow-lg');
        donateBtn.classList.add('bg-gray-200', 'text-gray-700');

        // Show/hide panels with animation
        donorCtaPanel.classList.remove('show');
        // Small delay to ensure smooth transition
        setTimeout(() => {
            patientFormPanel.classList.remove('hide');
        }, 150);

        // Set body data attribute
        document.body.dataset.mode = 'request';

        // Show donor/map containers when not in donor mode
        var rightPanel = document.querySelector('.space-y-6');
        if (rightPanel) rightPanel.style.display = '';

        console.log('Switched to Request Blood mode');
    });

    // Donate Blood mode handler
    donateBtn.addEventListener('click', () => {
        // Update button states
        donateBtn.classList.add('active', 'bg-green-600', 'text-white', 'shadow-lg');
        donateBtn.classList.remove('bg-gray-200', 'text-gray-700');
        requestBtn.classList.remove('active', 'bg-red-600', 'text-white', 'shadow-lg');
        requestBtn.classList.add('bg-gray-200', 'text-gray-700');

        // Show/hide panels with animation
        patientFormPanel.classList.add('hide');
        // Small delay to ensure smooth transition
        setTimeout(() => {
            donorCtaPanel.classList.add('show');
        }, 150);

        // Set body data attribute
        document.body.dataset.mode = 'donate';

        // Immediately hide donor/map containers when donor tab is active
        var rightPanel = document.querySelector('.space-y-6');
        if (rightPanel) rightPanel.style.display = 'none';

        console.log('Switched to Donate Blood mode');
    });

    // Donor CTA button handlers
    const donorLoginBtn = document.getElementById('donor-login-btn');
    const donorRegisterBtn = document.getElementById('donor-register-btn');

    donorLoginBtn.addEventListener('click', () => {
        openDonateModal('login');
    });

    donorRegisterBtn.addEventListener('click', () => {
        openDonateModal('register');
    });
}

// Donate Modal functionality
function initializeDonateModal() {
    const modal = document.getElementById('donate-modal');
    const closeBtn = document.getElementById('close-modal');
    const registerTab = document.getElementById('register-tab');
    const loginTab = document.getElementById('login-tab');
    const registerForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    const modalTitle = document.getElementById('modal-title');
    const useLocationBtn = document.getElementById('use-location-btn');
    const regLocation = document.getElementById('reg-location');
    const regCoords = document.getElementById('reg-coords');
    const regLat = document.getElementById('reg-lat');
    const regLng = document.getElementById('reg-lng');
    const regDateOfBirth = document.getElementById('reg-date-of-birth');
    const regAge = document.getElementById('reg-age');
    const regLastDonation = document.getElementById('reg-last-donation');
    const eligibilityWarning = document.getElementById('eligibility-warning');
    const eligibilityMessage = document.getElementById('eligibility-message');

    // Close modal handlers
    closeBtn.addEventListener('click', closeDonateModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeDonateModal();
    });

    // Tab switching
    registerTab.addEventListener('click', () => switchModalTab('register'));
    loginTab.addEventListener('click', () => switchModalTab('login'));

    // Use location button
    useLocationBtn.addEventListener('click', async () => {
        try {
            if (!navigator.geolocation) {
                throw new Error('Geolocation not supported');
            }

            useLocationBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i>Getting Location...';
            useLocationBtn.disabled = true;

            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000
                });
            });

            const { latitude, longitude } = position.coords;
            regCoords.value = `${longitude},${latitude}`;
            regLat.value = latitude.toFixed(6);
            regLng.value = longitude.toFixed(6);

            // Reverse geocode to get address
            try {
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`);
                const data = await response.json();
                if (data && data.display_name) {
                    regLocation.value = data.display_name;
                    toast('Location detected and address filled!', 'success');
                } else {
                    regLocation.value = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
                    toast('Location detected!', 'success');
                }
            } catch (error) {
                regLocation.value = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
                toast('Location detected!', 'success');
            }
        } catch (error) {
            console.error('Location error:', error);
            toast('Could not get your location. Please enter manually.', 'error');
        } finally {
            useLocationBtn.innerHTML = '<i class="fas fa-crosshairs mr-1"></i>Use My Location';
            useLocationBtn.disabled = false;
        }
    });

    // Calculate age from date of birth
    function calculateAge() {
        const dob = regDateOfBirth.value;
        if (!dob) {
            regAge.value = '';
            return;
        }

        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();

        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }

        regAge.value = age;
        checkEligibility();
    }

    // Eligibility check on age/last donation change
    function checkEligibility() {
        const age = parseInt(regAge.value);
        const lastDonation = regLastDonation.value;

        if (!age || age < 18 || age > 65) {
            if (age && (age < 18 || age > 65)) {
                eligibilityMessage.textContent = `You must be between 18 and 65 years old to donate blood. Your current age is ${age}. Your availability will be set to OFF.`;
                eligibilityWarning.classList.remove('hidden');
            } else {
                eligibilityWarning.classList.add('hidden');
            }
            return;
        }
        if (!lastDonation) {
            eligibilityWarning.classList.add('hidden');
            return;
        }

        const lastDonationDate = new Date(lastDonation);
        const today = new Date();
        const daysSinceDonation = Math.floor((today - lastDonationDate) / (1000 * 60 * 60 * 24));

        if (daysSinceDonation < 90) {
            eligibilityMessage.textContent = `You donated ${daysSinceDonation} days ago. You need to wait ${90 - daysSinceDonation} more days before donating again. Your availability will be set to OFF.`;
            eligibilityWarning.classList.remove('hidden');
        } else {
            eligibilityWarning.classList.add('hidden');
        }
    }

    // Set date input attributes for better performance
    regDateOfBirth.setAttribute('max', new Date().toISOString().split('T')[0]); // Max date is today
    regDateOfBirth.setAttribute('min', new Date(new Date().setFullYear(new Date().getFullYear() - 100)).toISOString().split('T')[0]); // Min date is 100 years ago

    // Prevent calendar from opening on focus, only on click
    regDateOfBirth.addEventListener('focus', (e) => {
        e.preventDefault();
        e.target.blur();
    });

    regDateOfBirth.addEventListener('click', (e) => {
        e.preventDefault();
        e.target.showPicker && e.target.showPicker();
    });

    // Make the calendar icon clickable
    const dateInputContainer = regDateOfBirth.parentElement;
    const calendarIcon = dateInputContainer.querySelector('.fa-calendar-alt').parentElement;
    calendarIcon.style.pointerEvents = 'auto';
    calendarIcon.style.cursor = 'pointer';

    calendarIcon.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        regDateOfBirth.showPicker && regDateOfBirth.showPicker();
    });

    // Prevent other form elements from triggering the date picker
    const allInputs = document.querySelectorAll('#donate-modal input:not([type="date"])');
    allInputs.forEach(input => {
        input.addEventListener('focus', (e) => {
            // Ensure date input doesn't interfere
            if (regDateOfBirth === document.activeElement) {
                regDateOfBirth.blur();
            }
        });
    });

    // Manual coordinate input handlers
    regLat.addEventListener('input', updateCoordsFromManual);
    regLng.addEventListener('input', updateCoordsFromManual);

    function updateCoordsFromManual() {
        const lat = parseFloat(regLat.value);
        const lng = parseFloat(regLng.value);

        if (!isNaN(lat) && !isNaN(lng)) {
            regCoords.value = `${lng},${lat}`;
        }
    }

    regDateOfBirth.addEventListener('change', calculateAge);
    regLastDonation.addEventListener('change', checkEligibility);

    // Form submissions
    console.log('Setting up register-form event listener');
    const registerFormElement = document.getElementById('register-form');
    if (registerFormElement) {
        console.log('Register form element found, attaching event listener');
        registerFormElement.addEventListener('submit', handleRegister);
    } else {
        console.error('Register form element not found!');
    }

    const loginFormElement = document.getElementById('login-form');
    if (loginFormElement) {
        console.log('Login form element found, attaching event listener');
        loginFormElement.addEventListener('submit', handleLogin);
    } else {
        console.error('Login form element not found!');
    }

    // Add direct click listener to submit button for debugging
    const submitBtn = registerFormElement ? registerFormElement.querySelector('button[type="submit"]') : null;
    if (submitBtn) {
        console.log('Found submit button, adding click listener for debugging');
        submitBtn.addEventListener('click', function (e) {
            console.log('=== Submit button clicked ===');
            console.log('Button element:', this);
            console.log('Click event:', e);
        });
    } else {
        console.error('Submit button not found in register form!');
    }

    // Initialize mini map for manual donor location selection
    try {
        const miniMapEl = document.getElementById('reg-mini-map');
        if (miniMapEl) {
            // Responsive Leaflet map
            miniMapEl.style.width = '100%';
            miniMapEl.style.height = '200px';
            miniMapEl.style.maxWidth = '100%';
            miniMapEl.style.borderRadius = '0.5rem';
            miniMapEl.style.boxShadow = '0 2px 8px rgba(0,0,0,0.05)';
            miniMap = L.map('reg-mini-map', { zoomControl: false }).setView(defaultCenter, 4);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(miniMap);
            let donorMarker;

            // Location autocomplete below input
            const regLocationInput = document.getElementById('reg-location');
            const suggestionsBox = document.getElementById('location-suggestions');
            let suggestions = [];

            let userLat = null, userLng = null;
            // Try to get user's location from fields or fallback
            function getBiasCoords() {
                if (regLat.value && regLng.value && !isNaN(regLat.value) && !isNaN(regLng.value)) {
                    return { lat: parseFloat(regLat.value), lng: parseFloat(regLng.value) };
                }
                // Fallback to India center
                return { lat: 20.5937, lng: 78.9629 };
            }

            // Debounce logic
            let debounceTimeout = null;
            regLocationInput.addEventListener('input', function () {
                if (debounceTimeout) clearTimeout(debounceTimeout);
                debounceTimeout = setTimeout(async () => {
                    const query = regLocationInput.value.trim();
                    if (query.length < 3) {
                        suggestionsBox.classList.remove('show');
                        suggestionsBox.innerHTML = '';
                        return;
                    }
                    const bias = getBiasCoords();
                    try {
                        // Use Nominatim viewbox to bias results
                        // 0.5 deg box around user
                        const viewbox = `${bias.lng - 0.5},${bias.lat - 0.5},${bias.lng + 0.5},${bias.lat + 0.5}`;
                        const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=8&viewbox=${viewbox}&bounded=1`);
                        let data = await resp.json();
                        let isNearby = true;
                        if (!data || data.length === 0) {
                            // Fallback to global search only if no nearby
                            isNearby = false;
                            const resp2 = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=8`);
                            data = await resp2.json();
                        }
                        // Always sort by distance to bias
                        data = data.map(s => ({ ...s, _dist: Math.sqrt(Math.pow(bias.lat - parseFloat(s.lat), 2) + Math.pow(bias.lng - parseFloat(s.lon), 2)) }));
                        data.sort((a, b) => a._dist - b._dist);
                        suggestions = data;
                        if (suggestions.length > 0) {
                            suggestionsBox.innerHTML = suggestions.map((s, i) =>
                                `<button type="button" class="dropdown-item list-group-item list-group-item-action px-3 py-2" data-lat="${s.lat}" data-lng="${s.lon}" data-idx="${i}" style="border-radius:0.375rem;margin-bottom:2px;">${s.display_name}</button>`
                            ).join('');
                            suggestionsBox.classList.add('show');
                            suggestionsBox.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)';
                            suggestionsBox.style.borderRadius = '0.5rem';
                            suggestionsBox.style.padding = '0.25rem 0';
                        } else {
                            suggestionsBox.innerHTML = '<div class="dropdown-item text-muted px-3 py-2">No results</div>';
                            suggestionsBox.classList.add('show');
                        }
                    } catch (err) {
                        suggestionsBox.innerHTML = '<div class="dropdown-item text-danger px-3 py-2">Error fetching suggestions</div>';
                        suggestionsBox.classList.add('show');
                    }
                }, 350); // 350ms debounce
            });

            // Highlight hovered item
            suggestionsBox.addEventListener('mouseover', function (e) {
                const btn = e.target.closest('button[data-lat][data-lng]');
                if (!btn) return;
                Array.from(suggestionsBox.querySelectorAll('button')).forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                btn.style.background = '#f3f4f6';
                btn.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)';
            });
            suggestionsBox.addEventListener('mouseout', function (e) {
                const btn = e.target.closest('button[data-lat][data-lng]');
                if (!btn) return;
                btn.classList.remove('active');
                btn.style.background = '';
                btn.style.boxShadow = '';
            });

            // Close suggestions on outside click
            document.addEventListener('mousedown', function (e) {
                if (!suggestionsBox.contains(e.target) && e.target !== regLocationInput) {
                    suggestionsBox.classList.remove('show');
                    suggestionsBox.innerHTML = '';
                }
            });

            suggestionsBox.addEventListener('click', function (e) {
                const btn = e.target.closest('button[data-lat][data-lng]');
                if (!btn) return;
                const idx = btn.getAttribute('data-idx');
                const s = suggestions[idx];
                if (s) {
                    regLocationInput.value = s.display_name;
                    regLat.value = parseFloat(s.lat).toFixed(6);
                    regLng.value = parseFloat(s.lon).toFixed(6);
                    regCoords.value = `${parseFloat(s.lon)},${parseFloat(s.lat)}`;
                    setMiniMapLocation(parseFloat(s.lat), parseFloat(s.lon));
                    // Smooth close
                    suggestionsBox.style.transition = 'opacity 0.2s';
                    suggestionsBox.style.opacity = '1';
                    setTimeout(() => {
                        suggestionsBox.style.opacity = '0';
                        setTimeout(() => {
                            suggestionsBox.classList.remove('show');
                            suggestionsBox.innerHTML = '';
                            suggestionsBox.style.opacity = '';
                            suggestionsBox.style.transition = '';
                        }, 200);
                    }, 10);
                }
            });

            // Hide suggestions on blur
            regLocationInput.addEventListener('blur', function () {
                // Only close if not focused on dropdown (prevents flicker)
                setTimeout(() => {
                    if (!document.activeElement || document.activeElement !== suggestionsBox) {
                        suggestionsBox.classList.remove('show');
                        suggestionsBox.innerHTML = '';
                    }
                }, 200);
            });

            async function setMiniMapLocation(lat, lng, zoom = 15) {
                miniMap.setView([lat, lng], zoom);
                regLat.value = lat.toFixed(6);
                regLng.value = lng.toFixed(6);
                regCoords.value = `${lng},${lat}`;
                if (donorMarker) donorMarker.remove();
                donorMarker = L.marker([lat, lng], { draggable: true }).addTo(miniMap).bindPopup('Your location').openPopup();
                // Reverse geocode to show address
                try {
                    const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`);
                    const data = await resp.json();
                    if (data && data.display_name) {
                        regLocationInput.value = data.display_name;
                    } else {
                        regLocationInput.value = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
                    }
                } catch (err) {
                    regLocationInput.value = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
                }
                // Marker drag event
                donorMarker.on('dragend', async function (e) {
                    const pos = donorMarker.getLatLng();
                    regLat.value = pos.lat.toFixed(6);
                    regLng.value = pos.lng.toFixed(6);
                    regCoords.value = `${pos.lng},${pos.lat}`;
                    try {
                        const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${pos.lat}&lon=${pos.lng}&format=json&addressdetails=1`);
                        const data = await resp.json();
                        if (data && data.display_name) {
                            regLocationInput.value = data.display_name;
                        } else {
                            regLocationInput.value = `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`;
                        }
                    } catch (err) {
                        regLocationInput.value = `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`;
                    }
                });
            }

            // Mini map click to set location
            miniMap.on('click', async (e) => {
                const { lat, lng } = e.latlng;
                await setMiniMapLocation(lat, lng);
            });

            // Autofill from manual lat/lng
            regLat.addEventListener('input', () => {
                const lat = parseFloat(regLat.value);
                const lng = parseFloat(regLng.value);
                if (!isNaN(lat) && !isNaN(lng)) {
                    setMiniMapLocation(lat, lng);
                }
            });
            regLng.addEventListener('input', () => {
                const lat = parseFloat(regLat.value);
                const lng = parseFloat(regLng.value);
                if (!isNaN(lat) && !isNaN(lng)) {
                    setMiniMapLocation(lat, lng);
                }
            });

            // Center/zoom on geolocation if available
            if (regCoords.value) {
                const parts = regCoords.value.split(',').map(Number);
                if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                    setMiniMapLocation(parts[1], parts[0]);
                }
            } else if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    async (pos) => {
                        await setMiniMapLocation(pos.coords.latitude, pos.coords.longitude);
                    },
                    () => {
                        miniMap.setView(defaultCenter, 4); // fallback to India
                    },
                    { enableHighAccuracy: true, timeout: 8000 }
                );
            } else {
                miniMap.setView(defaultCenter, 4);
            }
        }
    } catch (err) {
        console.warn('Mini map init failed:', err);
    }
}

// Modal control functions
function openDonateModal(tab = 'register') {
    console.log('=== Opening donate modal with tab:', tab, '===');
    const modal = document.getElementById('donate-modal');
    modal.classList.remove('hidden');

    // Check if event listeners are still attached after modal opens
    setTimeout(() => {
        console.log('Checking event listeners after modal open');
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            console.log('Register form found after modal open');
            console.log('Register form HTML:', registerForm.outerHTML.substring(0, 200) + '...');

            const submitBtn = registerForm.querySelector('button[type="submit"]');
            if (submitBtn) {
                console.log('Submit button found:', submitBtn.outerHTML);
                console.log('Submit button disabled?', submitBtn.disabled);
                console.log('Submit button type:', submitBtn.type);
            }
        }
    }, 100);

    // Add this fix: invalidate map size when modal becomes visible
    if (miniMap) {
        setTimeout(() => miniMap.invalidateSize(), 100);
    }
    switchModalTab(tab);
    // Fix Leaflet mini-map rendering by waiting for the modal's CSS transition to complete.
    const modalContent = modal.querySelector('.bg-white'); // Target the inner element that animates
    const miniMapEl = document.getElementById('reg-mini-map');

    const onTransitionEnd = () => {
        if (miniMapEl && miniMapEl.mapInstance) {
            miniMapEl.mapInstance.invalidateSize(true);
        }
        // Remove the listener so it only fires once per open
        modalContent.removeEventListener('transitionend', onTransitionEnd);
    };

    modalContent.addEventListener('transitionend', onTransitionEnd);
}

function closeDonateModal() {
    const modal = document.getElementById('donate-modal');
    modal.classList.add('hidden');
    // Reset forms
    document.getElementById('register-form').reset();
    document.getElementById('login-form').reset();
    document.getElementById('eligibility-warning').classList.add('hidden');
}

function switchModalTab(tab) {
    const registerTab = document.getElementById('register-tab');
    const loginTab = document.getElementById('login-tab');
    const registerForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    const modalTitle = document.getElementById('modal-title');

    if (tab === 'register') {
        registerTab.classList.add('bg-green-600', 'text-white');
        registerTab.classList.remove('text-gray-600', 'hover:bg-gray-200');
        loginTab.classList.remove('bg-green-600', 'text-white');
        loginTab.classList.add('text-gray-600', 'hover:bg-gray-200');
        registerForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
        modalTitle.textContent = 'Register as Donor';
        // Hide donor/map containers
        var mapBox = document.getElementById('donor-dashboard');
        if (mapBox) mapBox.style.display = 'none';
        var donorsBox = Array.from(document.querySelectorAll('h3')).find(h => h.textContent.includes('Available Donors'));
        if (donorsBox) {
            var donorsContainer = donorsBox.closest('div.bg-white, div.bg-white/95');
            if (donorsContainer) donorsContainer.style.display = 'none';
        }
    } else {
        loginTab.classList.add('bg-green-600', 'text-white');
        loginTab.classList.remove('text-gray-600', 'hover:bg-gray-200');
        registerTab.classList.remove('bg-green-600', 'text-white');
        registerTab.classList.add('text-gray-600', 'hover:bg-gray-200');
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
        modalTitle.textContent = 'Login as Donor';
        // Show donor/map containers
        var mapBox = document.getElementById('donor-dashboard');
        if (mapBox) mapBox.style.display = '';
        var donorsBox = Array.from(document.querySelectorAll('h3')).find(h => h.textContent.includes('Available Donors'));
        if (donorsBox) {
            var donorsContainer = donorsBox.closest('div.bg-white, div.bg-white/95');
            if (donorsContainer) donorsContainer.style.display = '';
        }
    }
}

// API call functions
async function handleRegister(e) {
    console.log('=== handleRegister function called ===');
    console.log('Event object:', e);
    console.log('Event target:', e.target);
    console.log('Register form submitted');
    e.preventDefault();

    console.log('Collecting form data...');
    const formData = {
        name: document.getElementById('reg-name').value,
        phone: document.getElementById('reg-phone').value,
        email: document.getElementById('reg-email').value || undefined,
        password: document.getElementById('reg-password').value,
        age: parseInt(document.getElementById('reg-age').value),
        bloodType: document.getElementById('reg-blood-type').value,
        lastDonationDate: document.getElementById('reg-last-donation').value || undefined,
        location: document.getElementById('reg-location').value,
        coordinates: document.getElementById('reg-coords').value,
        medicalHistory: document.getElementById('reg-medical-history').value || undefined,
        userType: 'donor'
    };

    console.log('Form data collected:', formData);

    console.log('Starting validation...');

    // Validate required fields
    if (!formData.location) {
        console.log('Validation failed: No location provided');
        toast('Please enter your location', 'error');
        return;
    }
    console.log('Location validation passed');

    // Get coordinates from either auto-detection or manual entry
    let coordsArray;
    console.log('Checking coordinates...');
    if (formData.coordinates) {
        console.log('Using coordinates from form:', formData.coordinates);
        coordsArray = formData.coordinates.split(',').map(coord => parseFloat(coord.trim()));
    } else {
        console.log('No coordinates in form, checking manual inputs...');
        const regLat = document.getElementById('reg-lat');
        const regLng = document.getElementById('reg-lng');
        const lat = parseFloat(regLat.value);
        const lng = parseFloat(regLng.value);
        console.log('Manual coordinates - lat:', lat, 'lng:', lng);
        if (isNaN(lat) || isNaN(lng)) {
            console.log('Validation failed: Invalid coordinates');
            toast('Please set your location using "Use My Location" button or enter coordinates manually', 'error');
            return;
        }
        coordsArray = [lng, lat]; // MongoDB expects [longitude, latitude]
    }
    console.log('Coordinates array:', coordsArray);

    // Validate coordinates format
    console.log('Validating coordinates format...');
    if (coordsArray.length !== 2 || isNaN(coordsArray[0]) || isNaN(coordsArray[1])) {
        console.log('Validation failed: Invalid coordinates format');
        toast('Invalid location coordinates. Please use "Use My Location" button or enter valid coordinates', 'error');
        return;
    }
    console.log('Coordinates format validation passed');

    // Client-side validation
    console.log('Validating age...');
    console.log('Age value:', formData.age);
    if (formData.age < 18 || formData.age > 65) {
        console.log('Validation failed: Age out of range');
        toast('Age must be between 18 and 65 years', 'error');
        return;
    }
    console.log('Age validation passed');

    // Check eligibility
    console.log('Checking eligibility...');
    let isEligible = true;
    if (formData.lastDonationDate) {
        console.log('Last donation date provided:', formData.lastDonationDate);
        const lastDonationDate = new Date(formData.lastDonationDate);
        const today = new Date();
        const daysSinceDonation = Math.floor((today - lastDonationDate) / (1000 * 60 * 60 * 24));
        console.log('Days since last donation:', daysSinceDonation);

        if (daysSinceDonation < 90) {
            console.log('User not eligible due to recent donation');
            const eligibilityMessage = document.getElementById('eligibility-message');
            const eligibilityWarning = document.getElementById('eligibility-warning');
            eligibilityMessage.textContent = `You donated ${daysSinceDonation} days ago. You need to wait ${90 - daysSinceDonation} more days before donating again. Your availability will be set to OFF.`;
            eligibilityWarning.classList.remove('hidden');
            isEligible = false;
        } else {
            console.log('User eligible - sufficient time since last donation');
            const eligibilityWarning = document.getElementById('eligibility-warning');
            eligibilityWarning.classList.add('hidden');
        }
    } else {
        console.log('No last donation date - user eligible');
    }

    console.log('Getting submit button...');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (!submitBtn) {
        console.error('Submit button not found!');
        return;
    }
    console.log('Submit button found, updating state...');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Registering...';
    submitBtn.disabled = true;

    console.log('Attempting to register with payload:', formData);

    try {
        // Prepare location data for backend
        const locationData = {
            type: 'Point',
            coordinates: coordsArray // [longitude, latitude] format for MongoDB
        };

        // POST to /api/auth/register
        console.log('Sending fetch request to /api/auth/register');
        const requestPayload = {
            name: formData.name,
            phone: formData.phone,
            email: formData.email || `${formData.phone}@temp.com`, // Backend requires email, use temp if not provided
            password: formData.password,
            age: formData.age,
            bloodGroup: formData.bloodType, // Backend expects 'bloodGroup', not 'bloodType'
            lastDonationDate: formData.lastDonationDate,
            location: locationData,
            medicalHistory: formData.medicalHistory,
            role: 'donor', // Backend expects 'role', not 'userType'
            isAvailable: isEligible,
            isVerified: false
        };
        console.log('Request payload being sent:', JSON.stringify(requestPayload, null, 2));

        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestPayload)
        });

        console.log('Registration response received. Status:', response.status);
        const responseText = await response.text();
        console.log('Raw response body:', responseText);

        let data = {};
        try {
            data = JSON.parse(responseText);
        } catch (jsonErr) {
            console.error('Error parsing registration response JSON:', jsonErr);
            throw new Error('Received an invalid response from the server.');
        }

        if (!response.ok) {
            let errorMsg = `Registration failed: ${response.status} ${response.statusText}`;
            if (data && data.message) {
                errorMsg = data.message;
            } else if (data && data.error) {
                errorMsg = data.error;
            }
            throw new Error(errorMsg);
        }

        // If we get here, registration was successful
        console.log('Registration successful! Response data:', data);
        toast('Registration successful! Logging you in...', 'success');

        // Automatically log the user in
        console.log('Attempting automatic login with identifier:', formData.phone || formData.email);
        await handleLogin(null, { identifier: formData.phone || formData.email, password: formData.password });

    } catch (error) {
        console.error('Registration error:', error);
        toast(error.message || 'Registration failed. Please try again.', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

async function handleLogin(e, credentials) {
    console.log('=== handleLogin called ===');
    console.log('Event:', e);
    console.log('Credentials:', credentials);

    if (e) e.preventDefault();

    const identifier = credentials ? credentials.identifier : document.getElementById('login-identifier').value;
    const password = credentials ? credentials.password : document.getElementById('login-password').value;

    console.log('Login identifier:', identifier);
    console.log('Login password length:', password ? password.length : 0);

    const submitBtn = e ? e.target.querySelector('button[type="submit"]') : document.querySelector('#login-form button[type="submit"]');
    let originalText = '';
    if (submitBtn) {
        originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Logging in...';
        submitBtn.disabled = true;
    } else {
        console.log('No submit button found for login');
    }

    try {
        // POST to /api/auth/login
        // Decide whether the identifier is an email or phone and send the right field
        const isEmail = identifier.includes('@');
        console.log('Sending login request. Is email?', isEmail);

        const loginPayload = isEmail
            ? { email: identifier, password }
            : { phone: identifier, password };
        console.log('Login payload:', loginPayload);

        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginPayload)
        });

        console.log('Login response status:', response.status);
        const data = await response.json();
        console.log('Login response data:', data);

        if (!response.ok) {
            throw new Error(data.message || 'Login failed');
        }

        // Store JWT token
        localStorage.setItem('jwt', data.token);
        console.log('JWT token stored, redirecting to donor dashboard');
        toast('Login successful! Welcome back.', 'success');

        // Close modal and redirect to separate donor dashboard page
        closeDonateModal();

        // Redirect to the separate donor dashboard page
        setTimeout(() => {
            window.location.href = '/donor-dashboard.html';
        }, 500); // Small delay to let modal close

    } catch (error) {
        console.error('Login error:', error);
        toast(error.message || 'Login failed. Please check your credentials.', 'error');
    } finally {
        if (submitBtn) {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    }
}

function showDonorProfile(user) {
    // Deprecated: use showDonorDashboardModern instead
    showDonorDashboardModern();
    // Profile icon click shows donor dashboard
    document.addEventListener('DOMContentLoaded', function () {
        var profileBtns = document.querySelectorAll('.fa-user-circle');
        profileBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                showDonorDashboardModern();
            });
        });
    });
}
// Modern dashboard trigger
function showDonorDashboardModern() {
    var dash = document.getElementById('donor-dashboard');
    if (dash) dash.style.display = '';
    if (typeof renderDonorDashboardModern === 'function') renderDonorDashboardModern();
}

// Initialize application
document.addEventListener('DOMContentLoaded', function () {
    initializeMap();
    initializeSocket();
    initializeModeSelector(); // Added mode selector initialization
    initializeDonateModal(); // Added donate modal initialization

    // Add loading state to form
    const form = document.getElementById('patient-form');
    const inputs = form.querySelectorAll('input, select, textarea');

    inputs.forEach(input => {
        // Skip date inputs to prevent calendar interference
        if (input.type === 'date') return;

        input.addEventListener('focus', function () {
            this.classList.add('ring-2', 'ring-red-500', 'ring-opacity-50');
        });

        input.addEventListener('blur', function () {
            this.classList.remove('ring-2', 'ring-red-500', 'ring-opacity-50');
        });
    });

    // Add focus handlers for modal form inputs
    const modalInputs = document.querySelectorAll('#donate-modal input, #donate-modal select, #donate-modal textarea');
    modalInputs.forEach(input => {
        // Skip date inputs to prevent calendar interference
        if (input.type === 'date') return;

        input.addEventListener('focus', function () {
            this.classList.add('ring-2', 'ring-green-500', 'ring-opacity-50');
        });

        input.addEventListener('blur', function () {
            this.classList.remove('ring-2', 'ring-green-500', 'ring-opacity-50');
        });
    });

    console.log('Blood Donor Matcher initialized');

    // Add event delegation for form submissions as backup
    document.body.addEventListener('submit', function (e) {
        console.log('=== Document body caught submit event ===');
        console.log('Target element:', e.target);
        console.log('Target ID:', e.target.id);

        if (e.target.id === 'register-form') {
            console.log('Register form submission caught by event delegation - skipping to avoid duplicate');
            // Skip this to avoid calling handleRegister twice
            return;
        } else if (e.target.id === 'login-form') {
            console.log('Login form submission caught by event delegation - skipping to avoid duplicate');
            // Skip this to avoid calling handleLogin twice
            return;
        }
    });

    // Add event delegation for button clicks as backup
    document.body.addEventListener('click', function (e) {
        if (e.target.type === 'submit' && e.target.closest('#register-form')) {
            console.log('=== Register submit button clicked (event delegation) ===');
            console.log('Button element:', e.target);
        }
    });
});

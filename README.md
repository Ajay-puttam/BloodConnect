# Blood Donor Matcher

A full-stack web application that connects patients in urgent need of blood with nearby donors using geospatial search, real-time notifications, and a dashboard experience for both donors and patients.

---

## Table of Contents
- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Setup & Installation](#setup--installation)
- [Deployment](#deployment)
- [Contribution Guidelines](#contribution-guidelines)
- [License](#license)

---

## Overview
Blood Donor Matcher is designed to streamline the process of finding blood donors for patients in urgent need. Patients can create blood requests, view available donors on a map, and receive real-time updates. Donors can manage their availability, view requests, and respond directly through the platform.

---

## Features
- **Secure Authentication:** JWT-based login for both donors and patients
- **Patient Portal:** Create/view blood requests, see matching donors on a map
- **Donor Dashboard:** Toggle availability, view/respond to requests, see stats
- **Geospatial Search:** Find donors near a patient using MongoDB geospatial queries and Leaflet.js maps
- **Real-time Notifications:** Updates via socket.io for new requests and responses
- **Modular Codebase:** MVC pattern for scalability and maintainability
- **Extensible Notifications:** Integrate with SMS/Email providers (Twilio, SendGrid)

---

## Architecture
- **Backend:** Node.js/Express REST API, Socket.io for real-time events
- **Frontend:** HTML/CSS/JS (public folder), EJS templates for server-rendered pages
- **Database:** MongoDB Atlas (Mongoose models)
- **Deployment:** Render/Heroku-ready (Procfile, env vars)

---

## Tech Stack
- Node.js, Express.js
- MongoDB Atlas, Mongoose
- EJS, HTML, CSS, JavaScript
- Leaflet.js, geolib
- JWT, bcryptjs, express-validator
- socket.io, axios

---

## Project Structure
```
bdm_workingNN/
├── config/               # Database config
├── controllers/          # Route controllers (auth, donor, patient, map, notification)
├── middleware/           # Custom middleware (auth)
├── models/               # Mongoose models (User, Donor, BloodRequest, etc.)
├── notification_single/  # SMS/email templates and server
├── public/               # Static assets (HTML, CSS, JS)
├── routes/               # Express route definitions
├── scripts/              # Utility scripts (API test)
├── utils/                # Helpers (auth, geolocation, notifications)
├── views/                # EJS templates for web pages
├── create_dummy_donors.js # Populate donor data script
├── print_donors.js        # Print donor data script
├── server.js              # Main Express server
├── package.json           # Dependencies and scripts
├── Procfile               # Deployment process type
├── .env                   # Environment variables (not committed)
└── README.md              # Documentation
```

---

## API Endpoints

### Auth
- `POST /api/auth/register` — Register donor or patient
- `POST /api/auth/login` — Login

### Patient
- `POST /api/patient/requests` — Create blood request (auth: patient)
- `GET /api/patient/requests` — List patient requests (auth: patient)

### Donor
- `GET /api/donor/dashboard` — Donor dashboard (auth: donor)
- `PATCH /api/donor/availability` — Toggle donor availability (auth: donor)
- `POST /api/donor/requests/:requestId/respond` — Respond to a request (auth: donor)

### Map
- `GET /api/map/nearby-donors?lng=&lat=&radius=&bloodGroup=` — Find donors near a location

### Notification
- `POST /api/notify` — Send notification (extend for SMS/Email)

---

## Setup & Installation
1. **Clone the repo:**
   ```bash
   git clone <repo-url>
   cd bdm_workingNN
   ```
2. **Create a `.env` file:**
   ```ini
   MONGO_URI=your-mongodb-atlas-uri
   JWT_SECRET=your-jwt-secret
   PORT=10000
   ```
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Run the server:**
   ```bash
   npm run dev
   # or
   npm start
   ```
5. **Open in browser:**
   [http://localhost:10000](http://localhost:10000)

---

## Deployment
- **Render/Heroku:**
  - Ensure `Procfile` contains: `web: node server.js`
  - Set environment variables (`MONGO_URI`, `JWT_SECRET`, `PORT`)
  - Build: `npm install`, Start: `node server.js`
- **Notifications:**
  - Integrate `utils/notification.js` with Twilio/SendGrid for SMS/Email
- **MongoDB:**
  - Ensure geospatial indexes on donor location fields

---

## Contribution Guidelines
- Fork this repo and create a feature branch
- Write clear commit messages and document your code
- Submit a pull request with a description of your changes
- For major changes, open an issue first to discuss

---

## License
MIT

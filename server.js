// Entry point for Express server
// Loads env, connects to MongoDB, sets up routes, serves static files

const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const socketIo = require('socket.io');
const User = require('./models/User');

dotenv.config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const donorRoutes = require('./routes/donorRoutes');
const patientRoutes = require('./routes/patientRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const mapRoutes = require('./routes/mapRoutes');

// Initialize app and socket server
const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: '*', methods: ['GET', 'POST', 'PUT', 'PATCH'] } });

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors()); // Enable CORS for frontend -> backend requests
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true }));

// Serve static files from public, both with and without /public prefix
app.use(express.static(path.join(__dirname, 'public')));
app.use('/public', express.static(path.join(__dirname, 'public')));

// View engine setup (EJS) for server-rendered pages
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Routes (align with find-done endpoints)
app.use('/api/auth', authRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/map', mapRoutes);
app.use('/api/notify', notificationRoutes);

// Temporary endpoint to verify donors
app.get('/api/verify-donors', async (req, res) => {
  try {
    const result = await User.updateMany(
      { userType: 'donor' },
      { $set: { isVerified: true } }
    );
    res.json({ message: 'Donors verified', result });
  } catch (err) {
    console.error('Error verifying donors:', err);
    res.status(500).json({ error: err.message });
  }
});

// Basic pages
app.get('/', (req, res) => {
  res.render('index');
});

app.get('/login', (req, res) => {
  res.render('login');
});

app.get('/register', (req, res) => {
  res.render('register');
});

app.get('/donor', (req, res) => {
  res.render('donorDashboard');
});

app.get('/patient', (req, res) => {
  res.render('patientDashboard');
});

// Socket handlers
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  socket.on('join-room', (room) => { socket.join(room); });
  socket.on('new-request', (data) => { socket.broadcast.emit('request-update', data); });
  socket.on('donor-response', (data) => { socket.to(data.requestId).emit('donor-update', data); });
  socket.on('disconnect', () => { console.log('User disconnected:', socket.id); });
});

// Serve SPA index for all routes
// Only serve index.html for unknown routes that do not match a file in public
app.get(/^\/dashboard\/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));



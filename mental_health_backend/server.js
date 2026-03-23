const express    = require('express');
const cors       = require('cors');
const bodyParser = require('body-parser');
const dotenv     = require('dotenv');
const db         = require('./db');

dotenv.config();

const app = express();

// ── Middleware — ORDER MATTERS ────────────────────────────────
app.use(cors({
  origin:      'http://localhost:3000',
  credentials: true,
}));

// bodyParser for JSON and URL-encoded (text chat)
// NOTE: do NOT add express.json() or bodyParser before multer routes
// multer handles its own multipart parsing for /api/voice
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logger
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.url}`);
  next();
});

// ── Import routes ─────────────────────────────────────────────
const authRoutes  = require('./routes/auth');
const chatRoutes  = require('./routes/chat');
const adminRoutes = require('./routes/admin');
const voiceRoute  = require('./routes/voice_route');

// ── Apply routes ──────────────────────────────────────────────
app.use('/api/auth',  authRoutes);
app.use('/api/chat',  chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/voice', voiceRoute);   // multer handles multipart internally

// ── Default route ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    message: 'Mental Health Chatbot Backend is Running...',
    routes:  ['/api/auth', '/api/chat', '/api/admin', '/api/voice'],
  });
});

// ── Test route ────────────────────────────────────────────────
app.get('/api/test', (req, res) => {
  res.json({ message: 'Test route working!' });
});

// ── 404 handler ───────────────────────────────────────────────
app.use((req, res) => {
  console.log('❌ 404 - Route not found:', req.url);
  res.status(404).json({
    error:           'Route not found',
    path:            req.url,
    availableRoutes: ['/api/auth', '/api/chat', '/api/admin', '/api/voice'],
  });
});

// ── Error handler ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({ error: err.message });
});

// ── Start ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
});
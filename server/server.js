const path = require('node:path');
const fs = require('node:fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');

const authRoutes = require('./routes/auth');
const listingRoutes = require('./routes/listings');
const savedRoutes = require('./routes/saved');
const bookingRoutes = require('./routes/bookings');
const messageRoutes = require('./routes/messages');
const adminRoutes = require('./routes/admin');
const reviewRoutes = require('./routes/reviews');
const uploadRoutes = require('./routes/uploads');
const { UPLOADS_DIR, IS_VERCEL } = require('./utils/fileCleanup');

const app = express();
const PORT = process.env.PORT || 3000;

const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (configuredOrigins.length > 0) {
      const allowed =
        configuredOrigins.includes(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
        (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`) ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);
      return allowed
        ? callback(null, true)
        : callback(new Error('Origin not allowed by CORS'));
    }
    return callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => {
  if (req.url.startsWith('/api')) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  }
  next();
});

// Ensure MongoDB connection is established and cached before any API route runs
app.use('/api', async (_req, _res, next) => {
  try {
    await connectDB();
    return next();
  } catch (err) {
    return next(err);
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/saved', savedRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/uploads', uploadRoutes);

// Serve uploaded room photos with safe headers (prevent inline SVG script execution).
// Avoid creating directories at startup in Vercel's read-only filesystem; /tmp/uploads is created lazily on upload.
if (!IS_VERCEL) {
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch {
    // Ignore if filesystem is read-only
  }
}
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (path.extname(filePath).toLowerCase() === '.svg') {
        res.setHeader(
          'Content-Security-Policy',
          "default-src 'none'; style-src 'unsafe-inline'; sandbox"
        );
      }
    }
  })
);

// Health check
app.get('/api/health', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
    service: 'RoomieFind MERN Backend API'
  });
});

// Explicit JSON 404 handler for unhandled /api endpoints
app.use('/api', (req, res) => {
  res.status(404).json({
    error: `API endpoint not found: ${req.method} ${req.originalUrl || req.url}`
  });
});

// Serve built React frontend in non-Vercel production (or when client/dist exists locally)
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (!IS_VERCEL && fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      message: 'RoomieFind MERN API is running. Start the React client with "npm run dev" or build it with "npm run build".'
    });
  });
}

// Centralized error handler
app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
    return res.status(400).json({ error: firstMsg || 'Validation failed' });
  }
  return res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

if (!process.env.VERCEL && process.env.NODE_ENV !== 'production') {
  if (require.main === module) {
    connectDB()
      .then(() => {
        app.listen(PORT, () => {
          console.log('===============================================');
          console.log('🚀 RoomieFind MERN Server is running on:');
          console.log(`👉 http://localhost:${PORT}`);
          console.log('===============================================');
        });
      })
      .catch((err) => {
        console.error('❌ Failed to start server:', err.message);
        process.exit(1);
      });
  }
}

module.exports = app;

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
const { UPLOADS_DIR } = require('./utils/fileCleanup');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => {
  if (req.url.startsWith('/api')) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  }
  next();
});

// Ensure MongoDB connection for serverless or lazy contexts
app.use('/api', async (_req, _res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }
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

// Serve uploaded room photos with safe headers (prevent inline SVG script execution)
try {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
} catch {
  // Ignore if read-only in serverless bundle phase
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

// Serve built React frontend in production (or when client/dist exists)
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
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

if (process.env.NODE_ENV !== 'production') {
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

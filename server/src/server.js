
require('dotenv').config();

const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');

const authRoutes = require('./routes/auth');
const reportRoutes = require('./routes/reports');
const intelligenceRoutes = require('./routes/intelligence');
const adminRoutes = require('./routes/admin');

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: {
    policy: 'cross-origin'
  }
}));

app.use(cors({
  origin: process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(',')
    : true
}));

app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300
}));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'CyberShield API',
    demoMode: process.env.DEMO_MODE === 'true'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/intelligence', intelligenceRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    message: err.message || 'Server error'
  });
});

const port = process.env.PORT || 5001;

mongoose.connect(
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cybershield'
)
.then(() => {
  console.log('MongoDB connected');

  app.listen(port, () => {
    console.log(`CyberShield API running at http://localhost:${port}`);
  });
})
.catch(err => {
  console.error('MongoDB connection failed:', err.message);
  process.exit(1);
});


const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Report = require('../models/Report');
const { protect, allow } = require('../middleware/auth');

const uploadDir = path.resolve(__dirname, '../../uploads');

fs.mkdirSync(uploadDir, { recursive: true });

const allowedFiles = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain'
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 3
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (
      allowedFiles[ext] &&
      allowedFiles[ext] === file.mimetype
    ) {
      return cb(null, true);
    }

    cb(new Error('Only JPG, PNG, PDF and TXT files are allowed'));
  }
});

const statuses = [
  'Submitted',
  'Under Review',
  'Investigation',
  'Resolved',
  'Closed'
];

const isAllowedReport = (report, user) => {
  if (user.role === 'admin') return true;

  if (user.role === 'investigator') {
    return String(report.assignedTo) === String(user._id);
  }

  return String(report.reporter) === String(user._id);
};

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const reportAccess = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    if (!isAllowedReport(report, req.user)) {
      return res.status(403).json({ message: 'Not permitted' });
    }

    req.report = report;
    next();
  } catch (e) {
    res.status(400).json({ message: 'Invalid report ID' });
  }
};

// Submit report
router.post(
  '/',
  protect,
  (req, res, next) => {
    upload.array('evidence', 3)(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          message: err.message || 'File upload failed'
        });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      const {
        category,
        title,
        description,
        suspiciousUrl,
        walletAddress,
        city,
        district,
        state,
        lat,
        lng
      } = req.body;

      const categories = [
        'Phishing',
        'Crypto Fraud',
        'Investment Scam',
        'UPI/Payment Fraud',
        'Identity Impersonation',
        'Other'
      ];

      if (
        !category ||
        !categories.includes(category) ||
        !String(title || '').trim() ||
        !String(description || '').trim()
      ) {
        return res.status(400).json({
          message: 'Valid category, title and description are required'
        });
      }

      const latitude = lat === '' || lat === undefined
        ? undefined : Number(lat);

      const longitude = lng === '' || lng === undefined
        ? undefined : Number(lng);

      if (
        (latitude !== undefined &&
          (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
        (longitude !== undefined &&
          (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
      ) {
        return res.status(400).json({
          message: 'Invalid location coordinates'
        });
      }

      const referenceId =
        `CS-${Date.now().toString(36).toUpperCase()}`;

      const report = await Report.create({
        referenceId,
        reporter: req.user._id,
        category,
        title: String(title).trim().slice(0, 120),
        description: String(description).trim().slice(0, 3000),
        suspiciousUrl: String(suspiciousUrl || '').slice(0, 2048),
        walletAddress: String(walletAddress || '').slice(0, 200),

        location: {
          city: String(city || '').slice(0, 100),
          district: String(district || '').slice(0, 100),
          state: String(state || '').slice(0, 100),
          lat: latitude,
          lng: longitude
        },

        evidence: (req.files || []).map(file => ({
          filename: file.filename,
          originalName: path.basename(file.originalname).slice(0, 200),
          mimetype: file.mimetype,
          size: file.size
        })),

        indicators: [suspiciousUrl, walletAddress]
          .filter(Boolean)
      });

      res.status(201).json({ report });

    } catch (e) {
      res.status(500).json({
        message: 'Could not create report'
      });
    }
  }
);

// Get reports with search and filters
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};

    if (req.user.role === 'citizen') {
      filter.reporter = req.user._id;
    }

    if (req.user.role === 'investigator') {
      filter.assignedTo = req.user._id;
    }

    const { status, category, referenceId, q, from, to } = req.query;

    if (status) {
      if (!statuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      filter.status = status;
    }

    if (category) filter.category = category;

    if (referenceId || q) {
      const search = escapeRegex(String(referenceId || q).slice(0, 100));

      filter.$or = [
        { referenceId: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } }
      ];
    }

    if (from || to) {
      filter.createdAt = {};

      if (from) {
        const start = new Date(from);
        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({ message: 'Invalid start date' });
        }
        start.setHours(0, 0, 0, 0);
        filter.createdAt.$gte = start;
      }

      if (to) {
        const end = new Date(to);
        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({ message: 'Invalid end date' });
        }
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const reports = await Report.find(filter)
      .populate('reporter', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({ reports });

  } catch (e) {
    res.status(500).json({ message: 'Could not load reports' });
  }
});

// Citizen notifications
router.get('/notifications', protect, async (req, res) => {
  try {
    const reports = await Report.find({
      reporter: req.user._id,
      'notifications.0': { $exists: true }
    })
      .select('referenceId title notifications')
      .sort({ updatedAt: -1 })
      .limit(100);

    const notifications = reports.flatMap(report =>
      report.notifications.map(item => ({
        _id: item._id,
        referenceId: report.referenceId,
        title: report.title,
        message: item.message,
        type: item.type,
        read: item.read,
        createdAt: item.createdAt
      }))
    ).sort((a, b) =>
      new Date(b.createdAt) - new Date(a.createdAt)
    );

    res.json({
      notifications,
      unreadCount: notifications.filter(n => !n.read).length
    });

  } catch (e) {
    res.status(500).json({ message: 'Could not load notifications' });
  }
});

// Mark citizen notification as read
router.patch(
  '/:id/notifications/:notificationId/read',
  protect,
  reportAccess,
  async (req, res) => {
    try {
      if (req.user.role !== 'citizen') {
        return res.status(403).json({ message: 'Citizen access only' });
      }

      const notification = req.report.notifications.id(
        req.params.notificationId
      );

      if (!notification) {
        return res.status(404).json({
          message: 'Notification not found'
        });
      }

      notification.read = true;
      await req.report.save();

      res.json({ message: 'Notification marked as read' });

    } catch (e) {
      res.status(500).json({ message: 'Could not update notification' });
    }
  }
);

// Get individual report
router.get('/:id', protect, reportAccess, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('reporter', 'name email')
      .populate('assignedTo', 'name email')
      .populate('notes.author', 'name')
      .populate('publicUpdates.author', 'name');

    const result = report.toObject();

    // Citizens cannot access confidential investigation notes
    if (req.user.role === 'citizen') {
      delete result.notes;
    }

    res.json({ report: result });

  } catch (e) {
    res.status(500).json({ message: 'Could not load report' });
  }
});

// Secure evidence preview/download
router.get(
  '/:id/evidence/:filename',
  protect,
  reportAccess,
  async (req, res) => {
    try {
      const filename = path.basename(req.params.filename);

      const evidence = req.report.evidence.find(
        file => file.filename === filename
      );

      if (!evidence) {
        return res.status(404).json({ message: 'Evidence not found' });
      }

      const filePath = path.resolve(uploadDir, filename);

      if (path.dirname(filePath) !== uploadDir || !fs.existsSync(filePath)) {
        return res.status(404).json({ message: 'File not found' });
      }

      res.setHeader('X-Content-Type-Options', 'nosniff');

      const download = req.query.download === 'true';

      res.setHeader(
        'Content-Disposition',
        `${download ? 'attachment' : 'inline'}; filename="${filename}"`
      );

      res.type(evidence.mimetype);
      res.sendFile(filePath);

    } catch (e) {
      res.status(500).json({ message: 'Could not open evidence' });
    }
  }
);

// Update status and notify citizen
router.patch(
  '/:id/status',
  protect,
  allow('admin', 'investigator'),
  reportAccess,
  async (req, res) => {
    try {
      if (!statuses.includes(req.body.status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }

      const report = req.report;
      const oldStatus = report.status;
      const newStatus = req.body.status;

      if (oldStatus !== newStatus) {
        report.status = newStatus;

        report.notifications.push({
          type: 'status',
          message: `Your report ${report.referenceId} status changed from ${oldStatus} to ${newStatus}.`
        });

        await report.save();
      }

      res.json({ report });

    } catch (e) {
      res.status(500).json({ message: 'Could not update status' });
    }
  }
);

// Add confidential investigation note
router.post(
  '/:id/notes',
  protect,
  allow('admin', 'investigator'),
  reportAccess,
  async (req, res) => {
    try {
      const text = String(req.body.text || '').trim();

      if (!text) {
        return res.status(400).json({ message: 'Note is required' });
      }

      req.report.notes.push({
        author: req.user._id,
        text: text.slice(0, 1500)
      });

      await req.report.save();

      res.json({ message: 'Private investigation note saved' });

    } catch (e) {
      res.status(500).json({ message: 'Could not save note' });
    }
  }
);

// Add public update visible to citizen
router.post(
  '/:id/updates',
  protect,
  allow('admin', 'investigator'),
  reportAccess,
  async (req, res) => {
    try {
      const text = String(req.body.text || '').trim();

      if (!text) {
        return res.status(400).json({ message: 'Update is required' });
      }

      req.report.publicUpdates.push({
        author: req.user._id,
        text: text.slice(0, 1000)
      });

      req.report.notifications.push({
        type: 'update',
        message: `New public update added to report ${req.report.referenceId}.`
      });

      await req.report.save();

      res.json({ message: 'Public update published' });

    } catch (e) {
      res.status(500).json({ message: 'Could not publish update' });
    }
  }
);

module.exports = router;
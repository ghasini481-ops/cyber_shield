
const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  referenceId: {
    type: String,
    unique: true,
    index: true
  },

  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  category: {
    type: String,
    enum: [
      'Phishing',
      'Crypto Fraud',
      'Investment Scam',
      'UPI/Payment Fraud',
      'Identity Impersonation',
      'Other'
    ],
    required: true
  },

  title: {
    type: String,
    required: true,
    maxlength: 120
  },

  description: {
    type: String,
    required: true,
    maxlength: 3000
  },

  suspiciousUrl: { type: String, default: '' },
  walletAddress: { type: String, default: '' },

  location: {
    city: String,
    district: String,
    state: String,
    lat: Number,
    lng: Number
  },

  evidence: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number
  }],

  status: {
    type: String,
    enum: [
      'Submitted',
      'Under Review',
      'Investigation',
      'Resolved',
      'Closed'
    ],
    default: 'Submitted'
  },

  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  // Confidential investigator/admin notes
  notes: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    text: {
      type: String,
      maxlength: 1500
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Updates visible to the citizen
  publicUpdates: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    text: {
      type: String,
      maxlength: 1000
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Citizen notifications
  notifications: [{
    message: String,
    type: {
      type: String,
      default: 'status'
    },
    read: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  indicators: [{
    type: String
  }]

}, {
  timestamps: true
});

module.exports = mongoose.model('Report', reportSchema);
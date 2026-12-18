
const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { checkUrl } = require('../services/urlCheck');
const { checkWallet } = require('../services/walletCheck');
const { getCryptoPrices } = require('../services/cryptoPrice');
const Report = require('../models/Report');

router.post('/url-check', protect, async (req, res) => {
  try {
    const result = await checkUrl(String(req.body.url || '').trim());
    res.json(result);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.post('/wallet-check', protect, async (req, res) => {
  try {
    const result = await checkWallet(
      String(req.body.address || '').trim(),
      req.body.chain || 'ethereum'
    );
    res.json(result);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Live Bitcoin and Ethereum prices
router.get('/crypto-prices', protect, async (req, res) => {
  try {
    const prices = await getCryptoPrices('usd');
    res.json(prices);
  } catch (e) {
    console.error('Crypto price error:', e.message);
    res.status(502).json({ message: 'Unable to fetch cryptocurrency prices' });
  }
});

// Cybercrime analytics and report locations
router.get('/analytics', protect, async (req, res) => {
  try {
    const match = req.user.role === 'citizen'
      ? { reporter: req.user._id }
      : {};

    const locationMatch = {
      ...match,
      'location.lat': { $type: 'number' },
      'location.lng': { $type: 'number' }
    };

    const [
      total,
      byCategory,
      byStatus,
      recent,
      locations
    ] = await Promise.all([
      Report.countDocuments(match),

      Report.aggregate([
        { $match: match },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]),

      Report.aggregate([
        { $match: match },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),

      Report.find(match)
        .sort({ createdAt: -1 })
        .limit(5)
        .select('referenceId category status createdAt location'),

      Report.find(locationMatch)
        .select('referenceId category status createdAt location')
        .limit(500)
    ]);

    res.json({
      total,
      byCategory,
      byStatus,
      recent,
      locations
    });

  } catch (e) {
    console.error('Analytics error:', e.message);
    res.status(500).json({ message: 'Analytics unavailable' });
  }
});

module.exports = router;

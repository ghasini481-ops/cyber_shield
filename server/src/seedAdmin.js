require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cybershield');
  const email = 'admin@cybershield.local';
  const passwordHash = await bcrypt.hash('ChangeMe123!', 12);
  await User.findOneAndUpdate({ email }, { name: 'CyberShield Admin', email, passwordHash, role: 'admin', active: true }, { upsert: true, new: true });
  console.log('Admin ready: admin@cybershield.local / ChangeMe123! — change this password after login.');
  await mongoose.disconnect();
})().catch(e => { console.error(e); process.exit(1); });

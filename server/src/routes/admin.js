const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Report = require('../models/Report');
const { protect, allow } = require('../middleware/auth');
router.use(protect, allow('admin'));
router.post('/investigators', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 8) return res.status(400).json({ message: 'Name, email and password (8+ chars) required' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already exists' });
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password,12), role: 'investigator' });
    res.status(201).json({ user: { id:user._id, name:user.name, email:user.email, role:user.role } });
  } catch { res.status(500).json({ message: 'Could not create investigator' }); }
});
router.get('/users', async (req,res) => {
  const users = await User.find().select('name email role active createdAt').sort({createdAt:-1}).limit(300);
  res.json({users});
});
router.patch('/users/:id', async (req,res) => {
  if (typeof req.body.active !== 'boolean') return res.status(400).json({message:'active must be boolean'});
  const user = await User.findByIdAndUpdate(req.params.id,{active:req.body.active},{new:true}).select('name email role active');
  if (!user) return res.status(404).json({message:'User not found'});
  res.json({user});
});
router.patch('/reports/:id/assign', async (req,res) => {
  const investigator = await User.findOne({_id:req.body.investigatorId,role:'investigator',active:true});
  if (!investigator) return res.status(400).json({message:'Active investigator not found'});
  const report = await Report.findByIdAndUpdate(req.params.id,{assignedTo:investigator._id,status:'Under Review'},{new:true}).populate('assignedTo','name email');
  if (!report) return res.status(404).json({message:'Report not found'});
  res.json({report});
});
module.exports = router;

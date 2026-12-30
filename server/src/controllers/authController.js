import { User } from '../models/User.js';
import { signToken } from '../utils/token.js';

const COLORS = ['#2563eb', '#10b981', '#f97316', '#8b5cf6', '#ec4899', '#06b6d4'];

export async function register(req, res) {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  }
  const normalized = String(email).trim().toLowerCase();
  if (await User.findOne({ email: normalized })) {
    return res.status(409).json({ message: 'Email is already registered.' });
  }
  const avatarColor = COLORS[Math.floor(Math.random() * COLORS.length)];
  const user = await User.create({
    name: String(name).trim(),
    email: normalized,
    password,
    avatarColor,
  });
  const token = signToken(user._id.toString());
  res.status(201).json({ token, user });
}

export async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }
  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(String(password)))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  const token = signToken(user._id.toString());
  res.json({
    token,
    user: { id: user._id, name: user.name, email: user.email, avatarColor: user.avatarColor },
  });
}

export async function getMe(req, res) {
  res.json({ user: req.user });
}

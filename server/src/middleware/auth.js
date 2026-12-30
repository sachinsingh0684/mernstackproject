import { User } from '../models/User.js';
import { verifyToken } from '../utils/token.js';

export async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Please sign in to continue.' });
  }
  try {
    const decoded = verifyToken(header.slice(7).trim());
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'Account not found.' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      message: err.name === 'TokenExpiredError' ? 'Session expired.' : 'Invalid token.',
    });
  }
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const decoded = verifyToken(header.slice(7).trim());
      req.user = await User.findById(decoded.id);
    } catch {
      // continue as guest
    }
  }
  next();
}

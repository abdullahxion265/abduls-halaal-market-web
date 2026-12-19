import jwt from 'jsonwebtoken';

// Only the shop owner signs in (admin panel). Customers do not have accounts.
export const signToken = (sub, extra = {}, expiresIn = '8h') =>
  jwt.sign({ role: 'admin', sub, ...extra }, process.env.JWT_SECRET, { expiresIn });

export const requireAdmin = (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET);
    if (p.role !== 'admin') throw new Error('wrong role');
    req.auth = p;
    next();
  } catch {
    res.status(401).json({ error: 'Please sign in.' });
  }
};

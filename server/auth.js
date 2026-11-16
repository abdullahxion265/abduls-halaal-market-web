import jwt from 'jsonwebtoken';

// role: 'admin' | 'customer' | 'rider'. Each role's token is only accepted by that role's routes.
export const signToken = (role, sub, extra = {}, expiresIn = '8h') =>
  jwt.sign({ role, sub, ...extra }, process.env.JWT_SECRET, { expiresIn });

export const requireRole = (role) => (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET);
    if (p.role !== role) throw new Error('wrong role');
    req.auth = p;
    next();
  } catch {
    res.status(401).json({ error: 'Please sign in.' });
  }
};

export const requireAdmin = requireRole('admin');
export const requireCustomer = requireRole('customer');
export const requireRider = requireRole('rider');

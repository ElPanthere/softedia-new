import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false
});

export function sessionMiddleware(cookieSession, secret, prod) {
  return cookieSession({
    name: 'softedia.sid',
    secret,
    httpOnly: true,
    sameSite: 'lax',
    secure: prod,
    maxAge: 1000 * 60 * 60 * 8
  });
}

export function requireAuth(req, res, next) {
  if (!req.session?.user) return res.status(401).json({ error: 'Unauthenticated' });
  next();
}
export function requireAdmin(req, res, next) {
  if (!req.session?.user || req.session.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}

export function authRoutes(app, db) {
  app.post('/api/auth/login', loginLimiter, (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis' });
    const u = db.prepare(`SELECT * FROM users WHERE email=?`).get(email);
    if (!u) return res.status(401).json({ error: 'Identifiants invalides' });
    if (!bcrypt.compareSync(password, u.password_hash)) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }
    db.prepare(`UPDATE users SET lastLogin=? WHERE id=?`).run(Date.now(), u.id);
    req.session.user = { id: u.id, email: u.email, role: u.role };
    res.json({ user: req.session.user });
  });

  app.post('/api/auth/logout', requireAuth, (req, res) => {
    req.session = null;
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ user: req.session?.user ?? null });
  });
}

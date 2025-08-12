import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieSession from 'cookie-session';
import multer from 'multer';
import { nanoid } from 'nanoid';

import { openDB, bootstrapAdmin } from './db.js';
import { sessionMiddleware, authRoutes, requireAdmin, requireAuth } from './auth.js';
import { pageSchema, categorySchema, resourceSchema } from './validate.js';
import { exportWorkbook, importWorkbook } from './xlsx.js';

const PORT = process.env.PORT || 8080;
const PROD = process.env.NODE_ENV === 'production';

const app = express();
app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.set('trust proxy', 1);

const origin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({ origin, credentials: true }));

if (!process.env.SESSION_SECRET) {
  console.warn('⚠️  SESSION_SECRET manquant (dev uniquement).');
}
app.use(sessionMiddleware(cookieSession, process.env.SESSION_SECRET || 'dev-secret', PROD));

const db = openDB(process.env.DB_FILE || './data.sqlite');
bootstrapAdmin(db, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);

// ----------- Auth -----------
authRoutes(app, db);

// ----------- Pages -----------
app.get('/api/pages', (req, res) => {
  const rows = db.prepare(`SELECT * FROM pages ORDER BY sort ASC`).all();
  res.json(rows);
});
app.post('/api/pages', requireAdmin, (req, res) => {
  const p = pageSchema.parse(req.body);
  const id = p.id || nanoid();
  db.prepare(`INSERT INTO pages (id,name,slug,description,sort) VALUES (?,?,?,?,?)`)
    .run(id, p.name, p.slug, p.description ?? null, p.sort ?? 0);
  res.json({ id });
});
app.put('/api/pages/:id', requireAdmin, (req, res) => {
  const p = pageSchema.parse({ ...req.body, id: req.params.id });
  db.prepare(`UPDATE pages SET name=?, slug=?, description=?, sort=? WHERE id=?`)
    .run(p.name, p.slug, p.description ?? null, p.sort ?? 0, p.id);
  res.json({ ok: true });
});
app.delete('/api/pages/:id', requireAdmin, (req, res) => {
  db.prepare(`DELETE FROM pages WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ----------- Categories -----------
app.get('/api/categories', (req, res) => {
  const rows = db.prepare(`SELECT * FROM categories`).all();
  res.json(rows);
});
app.post('/api/categories', requireAdmin, (req, res) => {
  const c = categorySchema.parse(req.body);
  const id = c.id || nanoid();
  db.prepare(`INSERT INTO categories (id,name,pageId,icon,sort,description) VALUES (?,?,?,?,?,?)`)
    .run(id, c.name, c.pageId, c.icon ?? null, c.sort ?? 0, c.description ?? null);
  res.json({ id });
});
app.put('/api/categories/:id', requireAdmin, (req, res) => {
  const c = categorySchema.parse({ ...req.body, id: req.params.id });
  db.prepare(`UPDATE categories SET name=?, pageId=?, icon=?, sort=?, description=? WHERE id=?`)
    .run(c.name, c.pageId, c.icon ?? null, c.sort ?? 0, c.description ?? null, c.id);
  res.json({ ok: true });
});
app.delete('/api/categories/:id', requireAdmin, (req, res) => {
  db.prepare(`DELETE FROM categories WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ----------- Resources -----------
app.get('/api/resources', (req, res) => {
  const rows = db.prepare(`SELECT * FROM resources`).all()
    .map(r => ({ ...r, tags: (r.tags ?? '').split(',').map(s=>s.trim()).filter(Boolean) }));
  res.json(rows);
});
app.post('/api/resources', requireAdmin, (req, res) => {
  const r = resourceSchema.parse(req.body);
  const id = r.id || nanoid();
  const now = Date.now();
  db.prepare(`INSERT INTO resources (id,title,href,description,tags,pageId,categoryId,createdAt,updatedAt)
    VALUES (?,?,?,?,?,?,?,?,?)`)
    .run(id, r.title, r.href, r.description ?? null, (r.tags ?? []).join(','), r.pageId, r.categoryId, now, now);
  res.json({ id });
});
app.put('/api/resources/:id', requireAdmin, (req, res) => {
  const r = resourceSchema.parse({ ...req.body, id: req.params.id });
  db.prepare(`UPDATE resources SET title=?, href=?, description=?, tags=?, pageId=?, categoryId=?, updatedAt=? WHERE id=?`)
    .run(r.title, r.href, r.description ?? null, (r.tags ?? []).join(','), r.pageId, r.categoryId, Date.now(), r.id);
  res.json({ ok: true });
});
app.delete('/api/resources/:id', requireAdmin, (req, res) => {
  db.prepare(`DELETE FROM resources WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ----------- XLSX Import/Export -----------
app.get('/api/export.xlsx', requireAdmin, async (req, res) => {
  const buf = await exportWorkbook(db);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="softedia-export.xlsx"');
  res.send(Buffer.from(buf));
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 }});
app.post('/api/import.xlsx', requireAdmin, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Fichier .xlsx requis' });
  try {
    await importWorkbook(db, req.file.buffer);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(400).json({ error: e.message || 'Import invalide' });
  }
});

// ----------- Health -----------
app.get('/api/health', (req,res)=>res.json({ ok:true }));

app.listen(PORT, () => {
  console.log(`Softedia API up on :${PORT}`);
});

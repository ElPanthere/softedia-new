import Database from 'better-sqlite3';
import { nanoid } from 'nanoid';
import bcrypt from 'bcryptjs';

export function openDB(dbFile) {
  const db = new Database(dbFile);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','editor','viewer')),
      createdAt INTEGER NOT NULL,
      lastLogin INTEGER
    );

    CREATE TABLE IF NOT EXISTS pages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      sort INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      pageId TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
      icon TEXT,
      sort INTEGER DEFAULT 0,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS resources (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      href TEXT NOT NULL,
      description TEXT,
      tags TEXT,
      pageId TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
      categoryId TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );
  `);

  return db;
}

export function bootstrapAdmin(db, email, password) {
  const count = db.prepare(`SELECT COUNT(*) as c FROM users`).get().c;
  if (count > 0) return;

  if (!email || !password) {
    email = `admin+${nanoid(6)}@softedia.local`;
    password = nanoid(10);
  }
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(`INSERT INTO users (id,email,password_hash,role,createdAt)
    VALUES (@id,@email,@hash,'admin',@ts)`).run({
      id: nanoid(), email, hash, ts: Date.now()
    });
  console.log(`✅ Admin created: ${email} / ${password}`);
}

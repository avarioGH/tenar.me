import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "tenar.db");

declare global {
  var __tenarDb: DatabaseSync | undefined;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS links (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
      destination_url TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      tag TEXT NOT NULL DEFAULT 'General',
      is_active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT,
      clicks_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_links_slug ON links(slug COLLATE NOCASE);
    CREATE INDEX IF NOT EXISTS idx_links_created_at ON links(created_at DESC);

    CREATE TABLE IF NOT EXISTS click_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      link_id TEXT NOT NULL,
      clicked_at TEXT NOT NULL,
      referer TEXT NOT NULL DEFAULT 'Direct',
      device TEXT NOT NULL DEFAULT 'Desktop',
      browser TEXT NOT NULL DEFAULT 'Other',
      FOREIGN KEY (link_id) REFERENCES links(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_clicks_link_id ON click_events(link_id);
    CREATE INDEX IF NOT EXISTS idx_clicks_clicked_at ON click_events(clicked_at DESC);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export function getDb(): DatabaseSync {
  if (!global.__tenarDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    global.__tenarDb = db;
  }
  return global.__tenarDb;
}

export interface LinkRecord {
  id: string;
  slug: string;
  destination_url: string;
  title: string;
  tag: string;
  is_active: number;
  expires_at: string | null;
  clicks_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClickEventRecord {
  id: number;
  link_id: string;
  clicked_at: string;
  referer: string;
  device: string;
  browser: string;
}

export const RESERVED_SLUGS = new Set([
  "api",
  "login",
  "logout",
  "admin",
  "dashboard",
  "settings",
  "analytics",
  "link-status",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export function getSetting(key: string): string | null {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(key, value);
}

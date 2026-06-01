#!/usr/bin/env node

/**
 * Простой мигратор для PostgreSQL.
 *
 * Использование:
 *   node migrate.js          — применить все новые миграции
 *   node migrate.js status   — показать текущую версию
 *
 * Миграции хранятся в папке ./migrations/ в формате NNN_name.sql
 * Текущая версия фиксируется в таблице schema_migrations.
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Загружаем .env если есть
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
} catch (_) {}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'msgr',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version     INTEGER     NOT NULL PRIMARY KEY,
      name        VARCHAR(255) NOT NULL,
      applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function getCurrentVersion(client) {
  const res = await client.query(
    'SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations'
  );
  return res.rows[0].version;
}

function loadMigrations() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];

  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort();

  return files.map(f => {
    const match = f.match(/^(\d+)/);
    if (!match) return null;
    return {
      version: parseInt(match[1], 10),
      name: f,
      path: path.join(MIGRATIONS_DIR, f),
    };
  }).filter(Boolean);
}

async function migrate() {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    const currentVersion = await getCurrentVersion(client);
    const migrations = loadMigrations().filter(m => m.version > currentVersion);

    if (migrations.length === 0) {
      console.log(`База данных актуальна (версия ${currentVersion})`);
      return;
    }

    console.log(`Текущая версия: ${currentVersion}`);
    console.log(`Новых миграций: ${migrations.length}\n`);

    for (const migration of migrations) {
      const sql = fs.readFileSync(migration.path, 'utf-8');
      console.log(`Применяю: ${migration.name}...`);

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (version, name) VALUES ($1, $2)',
          [migration.version, migration.name]
        );
        await client.query('COMMIT');
        console.log(`  ✓ Версия ${migration.version} применена`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`  ✗ Ошибка в миграции ${migration.name}:`);
        console.error(`    ${err.message}`);
        process.exit(1);
      }
    }

    const newVersion = await getCurrentVersion(client);
    console.log(`\nГотово. Текущая версия: ${newVersion}`);
  } finally {
    client.release();
    await pool.end();
  }
}

async function status() {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    const currentVersion = await getCurrentVersion(client);
    const migrations = loadMigrations();
    const pending = migrations.filter(m => m.version > currentVersion);

    console.log(`Текущая версия БД: ${currentVersion}`);
    console.log(`Всего миграций:    ${migrations.length}`);
    console.log(`Ожидают:           ${pending.length}`);

    if (pending.length > 0) {
      console.log('\nОжидающие миграции:');
      for (const m of pending) {
        console.log(`  - ${m.name}`);
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}

const command = process.argv[2];
if (command === 'status') {
  status().catch(err => { console.error(err); process.exit(1); });
} else {
  migrate().catch(err => { console.error(err); process.exit(1); });
}

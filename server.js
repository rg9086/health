const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();

// IMPORTANT: set this in Render environment
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.warn('DATABASE_URL is not set. Set it in your environment (Render > Environment).');
}

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false } // works with Supabase/Neon
});

app.use(cors({ origin: '*' })); // tighten later
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// GET /items?offset=0&limit=20
app.get('/items', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
  const offset = parseInt(req.query.offset || '0', 10);
  try {
    const { rows } = await pool.query(
      `SELECT id, title, url, content, scraped_at AS "scrapedAt", created_at AS "createdAt"
       FROM items
       ORDER BY id DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB_ERROR', detail: String(err) });
  }
});

// POST /items  { title, url, content, scrapedAt? }
app.post('/items', async (req, res) => {
  const { title, url, content, scrapedAt } = req.body || {};
  if (!title || !url || !content) {
    return res.status(400).json({ error: 'title, url, content required' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO items (title, url, content, scraped_at)
       VALUES ($1, $2, $3, COALESCE($4::timestamptz, NOW()))
       ON CONFLICT (url) DO UPDATE SET
         title = EXCLUDED.title,
         content = EXCLUDED.content,
         scraped_at = COALESCE(EXCLUDED.scraped_at, items.scraped_at)
       RETURNING id, title, url, content, scraped_at AS "scrapedAt", created_at AS "createdAt"`,
      [title, url, content, scrapedAt || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB_ERROR', detail: String(err) });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`API running on port ${port}`);
});

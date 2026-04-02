const express = require('express');
const Redis = require('ioredis');
const { Pool } = require('pg');

const app = express();
app.set('view engine', 'ejs');
app.set('views', './views');
app.use(express.urlencoded({ extended: true }));

// --- Connections ---
const redis = new Redis({
  host: process.env.REDIS_HOST || 'redis',
  port: 6379,
});

const db = new Pool({
  host: process.env.DB_HOST || 'db',
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  port: 5432,
});

// --- Routes ---

app.get('/', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM incidents ORDER BY created_at DESC'
    );
    res.render('index', { incidents: result.rows });
  } catch (err) {
    console.error('Error fetching incidents:', err.message);
    res.render('index', { incidents: [] });
  }
});

app.get('/incidents', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM incidents ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching incidents:', err.message);
    res.json([]);
  }
});

app.post('/classify/:id', async (req, res) => {
  const { id } = req.params;
  const { severity } = req.body;

  const validSeverities = ['low', 'medium', 'high', 'critical'];
  if (!validSeverities.includes(severity)) return res.redirect('/');

  try {
    await redis.lpush('classify_queue', JSON.stringify({ id, severity }));
    res.redirect('/');
  } catch (err) {
    console.error('Error pushing classification to Redis:', err.message);
    res.redirect('/');
  }
});

const PORT = 5001;
app.listen(PORT, () => {
  console.log(`Dashboard running on port ${PORT}`);
});
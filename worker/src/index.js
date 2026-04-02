const Redis = require('ioredis');
const { Pool } = require('pg');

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

console.log('Worker started — listening to Redis queues...');

// --- Wait for PostgreSQL to be ready ---
async function waitForDB() {
  let retries = 10;
  while (retries > 0) {
    try {
      await db.query('SELECT 1');
      console.log('Connected to PostgreSQL');
      return;
    } catch (err) {
      console.log(`PostgreSQL not ready, retrying... (${retries} left)`);
      retries--;
      await new Promise(res => setTimeout(res, 3000));
    }
  }
  throw new Error('Could not connect to PostgreSQL');
}

// --- Process new incident from submit app ---
async function processIncident(data) {
  const { title, description } = data;
  try {
    await db.query(
      'INSERT INTO incidents (title, description, status, severity) VALUES ($1, $2, $3, $4)',
      [title, description, 'pending', 'unclassified']
    );
    console.log(`New incident saved: ${title}`);
  } catch (err) {
    console.error('Error saving incident:', err.message);
  }
}

// --- Process classification from dashboard ---
async function processClassification(data) {
  const { id, severity } = data;
  try {
    await db.query(
      'UPDATE incidents SET severity = $1, status = $2 WHERE id = $3',
      [severity, 'classified', id]
    );
    console.log(`Incident ${id} classified as: ${severity}`);
  } catch (err) {
    console.error('Error classifying incident:', err.message);
  }
}

// --- Main loop ---
async function main() {
  await waitForDB();

  console.log('Listening to incident_queue and classify_queue...');

  while (true) {
    try {
      const result = await redis.brpop('incident_queue', 'classify_queue', 5);

      if (!result) continue; 

      const [queue, message] = result;
      const data = JSON.parse(message);

      if (queue === 'incident_queue') {
        await processIncident(data);
      } else if (queue === 'classify_queue') {
        await processClassification(data);
      }

    } catch (err) {
      console.error('Worker error:', err.message);
      await new Promise(res => setTimeout(res, 2000));
    }
  }
}

main();
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 4000;
const ROUND_DURATION_SECONDS = 60;
const POINTS_FOR_CORRECT_PREDICTION = 10;
const VALID_COLORS = ['red', 'green', 'violet'];

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'game.db');
const db = new sqlite3.Database(dbPath);

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) {
        reject(err);
        return;
      }
      resolve(this);
    });
  });

const get = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row);
    });
  });

const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });

let gameActive = false;
let currentRound = null;
let roundTimeout = null;

async function initDb() {
  await run(`
    CREATE TABLE IF NOT EXISTS rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      start_time INTEGER NOT NULL,
      end_time INTEGER,
      status TEXT NOT NULL,
      result TEXT
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS predictions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      round_id INTEGER NOT NULL,
      username TEXT NOT NULL,
      color TEXT NOT NULL,
      points_awarded INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL,
      UNIQUE(round_id, username),
      FOREIGN KEY(round_id) REFERENCES rounds(id)
    )
  `);
}

function randomColor() {
  return VALID_COLORS[crypto.randomInt(VALID_COLORS.length)];
}

async function startNewRound() {
  const now = Date.now();
  const endTime = now + ROUND_DURATION_SECONDS * 1000;

  const result = await run(
    'INSERT INTO rounds (start_time, end_time, status) VALUES (?, ?, ?)',
    [now, endTime, 'active']
  );

  currentRound = {
    id: result.lastID,
    start_time: now,
    end_time: endTime,
    status: 'active',
    result: null
  };

  if (roundTimeout) {
    clearTimeout(roundTimeout);
  }

  roundTimeout = setTimeout(async () => {
    await concludeRound();
  }, ROUND_DURATION_SECONDS * 1000);

  return currentRound;
}

async function concludeRound() {
  if (!currentRound || currentRound.status !== 'active') {
    return;
  }

  const winningColor = randomColor();
  const now = Date.now();

  await run(
    'UPDATE rounds SET status = ?, result = ?, end_time = ? WHERE id = ?',
    ['completed', winningColor, now, currentRound.id]
  );

  await run(
    `UPDATE predictions
     SET points_awarded = CASE WHEN color = ? THEN ? ELSE 0 END
     WHERE round_id = ?`,
    [winningColor, POINTS_FOR_CORRECT_PREDICTION, currentRound.id]
  );

  currentRound = {
    ...currentRound,
    status: 'completed',
    result: winningColor,
    end_time: now
  };

  if (gameActive) {
    await startNewRound();
  } else {
    currentRound = null;
  }
}

async function stopRounds() {
  gameActive = false;

  if (roundTimeout) {
    clearTimeout(roundTimeout);
    roundTimeout = null;
  }

  if (currentRound && currentRound.status === 'active') {
    const now = Date.now();
    await run('UPDATE rounds SET status = ?, end_time = ? WHERE id = ?', [
      'cancelled',
      now,
      currentRound.id
    ]);
    currentRound = null;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/state', async (_req, res) => {
  const latestRound = await get('SELECT * FROM rounds ORDER BY id DESC LIMIT 1');
  const remainingSeconds =
    currentRound && currentRound.status === 'active'
      ? Math.max(0, Math.ceil((currentRound.end_time - Date.now()) / 1000))
      : 0;

  res.json({
    gameActive,
    roundDurationSeconds: ROUND_DURATION_SECONDS,
    validColors: VALID_COLORS,
    currentRound,
    latestRound,
    remainingSeconds
  });
});

app.post('/api/predict', async (req, res) => {
  const username = (req.body.username || '').trim();
  const color = (req.body.color || '').trim().toLowerCase();

  if (!username) {
    res.status(400).json({ message: 'Username is required.' });
    return;
  }

  if (!VALID_COLORS.includes(color)) {
    res.status(400).json({ message: 'Invalid color.' });
    return;
  }

  if (!currentRound || currentRound.status !== 'active') {
    res.status(400).json({ message: 'No active round.' });
    return;
  }

  if (Date.now() >= currentRound.end_time) {
    res.status(400).json({ message: 'Round already ended.' });
    return;
  }

  try {
    await run(
      `INSERT INTO predictions (round_id, username, color, created_at)
       VALUES (?, ?, ?, ?)`,
      [currentRound.id, username, color, Date.now()]
    );
    res.json({ message: 'Prediction submitted.', roundId: currentRound.id });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      res.status(400).json({ message: 'You already predicted this round.' });
      return;
    }
    res.status(500).json({ message: 'Unable to submit prediction.' });
  }
});

app.get('/api/leaderboard', async (_req, res) => {
  const rows = await all(
    `SELECT username,
            SUM(points_awarded) AS total_points,
            COUNT(*) AS total_predictions
     FROM predictions
     GROUP BY username
     ORDER BY total_points DESC, total_predictions DESC, username ASC
     LIMIT 50`
  );

  res.json(rows);
});

app.get('/api/rounds', async (_req, res) => {
  const rounds = await all(
    `SELECT r.*, COUNT(p.id) AS predictions_count
     FROM rounds r
     LEFT JOIN predictions p ON p.round_id = r.id
     GROUP BY r.id
     ORDER BY r.id DESC
     LIMIT 20`
  );

  res.json(rounds);
});

app.post('/api/admin/start', async (_req, res) => {
  if (gameActive) {
    res.status(400).json({ message: 'Rounds already running.' });
    return;
  }

  gameActive = true;
  const round = await startNewRound();
  res.json({ message: 'Rounds started.', round });
});

app.post('/api/admin/stop', async (_req, res) => {
  await stopRounds();
  res.json({ message: 'Rounds stopped.' });
});

app.use((error, _req, res, _next) => {
  // eslint-disable-next-line no-console
  console.error(error);
  res.status(500).json({ message: 'Unexpected server error.' });
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Backend running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error('Failed to initialize database', error);
    process.exit(1);
  });

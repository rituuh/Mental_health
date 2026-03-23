/**
 * chat.js — Express route
 * Forwards messages to the Python FastAPI AI backend (port 8000)
 * and saves both user + bot messages to MySQL.
 */

const express = require('express');
const axios   = require('axios');
const db      = require('../db');

const router = express.Router();

// Python FastAPI backend URL
const AI_BASE = process.env.AI_BASE_URL || 'http://localhost:8000';

// ── POST /api/chat ────────────────────────────────────────────
router.post('/', async (req, res) => {
  const { user_id, session_id, message } = req.body;

  if (!user_id || !message)
    return res.status(400).json({ message: 'Missing user_id or message' });

  const sid = session_id || `session_${user_id}_default`;

  try {
    // ── Call Python AI backend ─────────────────────────────
    const aiResponse = await axios.post(`${AI_BASE}/chat`, {
      session_id: sid,
      message:    message,
    }, { timeout: 15000 });

    const botReply    = aiResponse.data.bot          || "I'm here for you. 💚";
    const emotion     = aiResponse.data.emotion      || null;
    const stressLevel = aiResponse.data.stress_level || null;
    const intent      = aiResponse.data.intent       || null;

    // ── Save user message to DB ────────────────────────────
    await dbQuery(
      'INSERT INTO chat_history (user_id, session_id, message, sender, created_at) VALUES (?, ?, ?, ?, NOW())',
      [user_id, sid, message, 'user']
    );

    // ── Save bot reply to DB ───────────────────────────────
    await dbQuery(
      'INSERT INTO chat_history (user_id, session_id, message, sender, created_at) VALUES (?, ?, ?, ?, NOW())',
      [user_id, sid, botReply, 'bot']
    );

    res.json({
      reply:        botReply,
      emotion:      emotion,
      stress_level: stressLevel,
      intent:       intent,
    });

  } catch (error) {
    console.error('[Chat] Error:', error.message);

    // If AI backend is down, return a graceful fallback
    const fallback = "I'm having a little trouble right now — please try again in a moment. 💚";

    // Still try to save the fallback so DB stays consistent
    try {
      await dbQuery(
        'INSERT INTO chat_history (user_id, session_id, message, sender, created_at) VALUES (?, ?, ?, ?, NOW())',
        [user_id, sid, message, 'user']
      );
      await dbQuery(
        'INSERT INTO chat_history (user_id, session_id, message, sender, created_at) VALUES (?, ?, ?, ?, NOW())',
        [user_id, sid, fallback, 'bot']
      );
    } catch (dbErr) {
      console.error('[Chat] DB fallback save error:', dbErr.message);
    }

    res.status(500).json({ reply: fallback });
  }
});

// ── GET /api/chat/history/:userId ─────────────────────────────
router.get('/history/:userId', (req, res) => {
  const { userId } = req.params;
  if (!userId) return res.status(400).json({ message: 'Missing userId' });

  db.query(
    `SELECT id, user_id, session_id, sender, message, created_at
     FROM chat_history
     WHERE user_id = ?
     ORDER BY created_at ASC`,
    [userId],
    (err, results) => {
      if (err) {
        console.error('[History] Fetch error:', err.message);
        return res.status(500).json({ error: err.message });
      }
      res.json(results);
    }
  );
});

// ── GET /api/chat/sessions/:userId ────────────────────────────
router.get('/sessions/:userId', (req, res) => {
  db.query(
    `SELECT session_id,
            MIN(created_at)  AS started_at,
            COUNT(*)         AS message_count
     FROM chat_history
     WHERE user_id = ?
     GROUP BY session_id
     ORDER BY started_at DESC`,
    [req.params.userId],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(results);
    }
  );
});

// ── DELETE /api/chat/history/:userId ──────────────────────────
router.delete('/history/:userId', (req, res) => {
  const { userId } = req.params;
  if (!userId) return res.status(400).json({ message: 'Missing userId' });

  db.query(
    'DELETE FROM chat_history WHERE user_id = ?',
    [userId],
    (err, result) => {
      if (err) {
        console.error('[Clear] Error:', err.message);
        return res.status(500).json({ error: err.message });
      }
      res.json({ message: 'Chat history cleared', deleted: result.affectedRows });
    }
  );
});

// ── Promisified db.query helper ────────────────────────────────
function dbQuery(sql, params) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

module.exports = router;

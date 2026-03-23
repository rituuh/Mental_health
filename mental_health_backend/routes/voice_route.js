/**
 * Add this to your existing chat_route.js (or as a new file voice_route.js)
 * npm install multer form-data axios
 */

const express  = require('express');
const multer   = require('multer');
const FormData = require('form-data');
const axios    = require('axios');
const db       = require('../db');

const router  = express.Router();
const upload  = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB max
const AI_BASE = process.env.AI_BASE_URL || 'http://localhost:8000';

// ── POST /api/voice ───────────────────────────────────────────
// Receives audio blob from React, forwards to Python, returns analysis
router.post('/', upload.single('audio'), async (req, res) => {
  const { user_id, session_id } = req.body;

  if (!req.file) return res.status(400).json({ message: 'No audio file received' });
  if (!user_id)  return res.status(400).json({ message: 'Missing user_id' });

  const sid = session_id || `session_${user_id}_default`;

  try {
    // Forward audio to Python as multipart form
    const form = new FormData();
    form.append('file',       req.file.buffer, {
      filename:    req.file.originalname || 'recording.webm',
      contentType: req.file.mimetype     || 'audio/webm',
    });
    form.append('session_id', sid);
    form.append('user_id',    user_id.toString());

    const aiResponse = await axios.post(`${AI_BASE}/voice-analyze`, form, {
      headers:  form.getHeaders(),
      timeout:  60000,   // Whisper + wav2vec2 can take ~10-20s on CPU
      maxBodyLength: Infinity,
    });

    const data = aiResponse.data;

    // Save transcript and bot reply to DB (if we got them)
    if (data.transcript) {
      await dbQuery(
        'INSERT INTO chat_history (user_id, session_id, message, sender, created_at) VALUES (?, ?, ?, ?, NOW())',
        [user_id, sid, `🎤 ${data.transcript}`, 'user']
      );
    }
    if (data.bot) {
      await dbQuery(
        'INSERT INTO chat_history (user_id, session_id, message, sender, created_at) VALUES (?, ?, ?, ?, NOW())',
        [user_id, sid, data.bot, 'bot']
      );
    }

    res.json(data);

  } catch (error) {
    console.error('[Voice] Error:', error.message);
    res.status(500).json({
      message:    'Voice analysis failed',
      transcript: '',
      bot:        "I couldn't process that audio — could you try again or type your message? 💚",
    });
  }
});

function dbQuery(sql, params) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, result) => {
      if (err) reject(err); else resolve(result);
    });
  });
}

module.exports = router;

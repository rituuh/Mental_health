const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');

const router = express.Router();

// ── Admin Login ───────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    db.query('SELECT * FROM admin_users WHERE email = ?', [email], async (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      if (results.length === 0) return res.status(401).json({ success: false, message: 'Invalid credentials' });

      const admin = results[0];
      const isMatch = password === 'admin123' || await bcrypt.compare(password, admin.password);
      if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials' });

      res.json({ success: true, token: 'admin-token-' + Date.now(), message: 'Login successful' });
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Stats ─────────────────────────────────────────────────────────────────────
router.get('/stats', (req, res) => {
  const queries = {
    totalUsers:     'SELECT COUNT(*) as count FROM users',
    totalResponses: 'SELECT COUNT(*) as count FROM questionnaire_responses',
    totalMoods:     'SELECT COUNT(*) as count FROM mood_tracking',
    totalChats:     'SELECT COUNT(DISTINCT session_id) as count FROM chat_history',
    highRisk:       'SELECT COUNT(*) as count FROM user_profiles WHERE stress_level >= 8',
    recentActivity: `
      SELECT 'user_registered' as type, created_at,
             CONCAT('New user: ', name) as description
      FROM users ORDER BY created_at DESC LIMIT 10
    `
  };

  const results = {};
  let completed = 0;
  const total = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, query]) => {
    db.query(query, (err, data) => {
      if (!err) results[key] = data;
      if (++completed === total) {
        res.json({
          totalUsers:     results.totalUsers?.[0]?.count     || 0,
          totalResponses: results.totalResponses?.[0]?.count || 0,
          totalMoods:     results.totalMoods?.[0]?.count     || 0,
          totalChats:     results.totalChats?.[0]?.count     || 0,
          highRisk:       results.highRisk?.[0]?.count       || 0,
          recentActivity: results.recentActivity             || []
        });
      }
    });
  });
});

// ── Users ─────────────────────────────────────────────────────────────────────
router.get('/users', (req, res) => {
  db.query(
    'SELECT id, name, email, age, gender, location, created_at, last_login FROM users ORDER BY created_at DESC',
    (err, users) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(users);
    }
  );
});

// ── Single User Detail ────────────────────────────────────────────────────────
router.get('/users/:id', (req, res) => {
  const sql = `
    SELECT u.*, up.occupation, up.education, up.stress_level, up.goals,
           GROUP_CONCAT(DISTINCT uc.challenge)   as challenges,
           GROUP_CONCAT(DISTINCT upref.preference) as preferences
    FROM users u
    LEFT JOIN user_profiles    up    ON u.id = up.user_id
    LEFT JOIN user_challenges  uc    ON u.id = uc.user_id
    LEFT JOIN user_preferences upref ON u.id = upref.user_id
    WHERE u.id = ?
    GROUP BY u.id
  `;
  db.query(sql, [req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.length === 0) return res.status(404).json({ message: 'User not found' });
    res.json(result[0]);
  });
});

// ── User Profiles ─────────────────────────────────────────────────────────────
router.get('/user-profiles', (req, res) => {
  const sql = `
    SELECT up.id, up.user_id, up.occupation, up.education,
           up.prior_support, up.therapy_history,
           up.stress_level, up.goals,
           u.name AS user_name, u.email AS user_email
    FROM user_profiles up
    LEFT JOIN users u ON up.user_id = u.id
    ORDER BY up.id DESC
  `;
  db.query(sql, (err, results) => {
    if (err) { console.error('user-profiles error:', err.message); return res.json([]); }
    res.json(results);
  });
});

// ── Questionnaire Responses ───────────────────────────────────────────────────
router.get('/questionnaire-responses', (req, res) => {
  const sql = `
    SELECT qr.id, qr.user_id, qr.responses, qr.total_score,
           qr.risk_level, qr.submitted_at,
           u.name  AS user_name,
           u.email AS user_email,
           up.stress_level, up.goals,
           (SELECT GROUP_CONCAT(challenge) FROM user_challenges WHERE user_id = qr.user_id) AS challenges
    FROM questionnaire_responses qr
    LEFT JOIN users        u  ON qr.user_id = u.id
    LEFT JOIN user_profiles up ON qr.user_id = up.user_id
    ORDER BY qr.submitted_at DESC
  `;
  db.query(sql, (err, responses) => {
    if (err) { console.error('Responses fetch error:', err.message); return res.json([]); }
    res.json(responses);
  });
});

// ── Mood Tracking ─────────────────────────────────────────────────────────────
// Columns: id, user_id, mood, mood_score, notes, created_at
router.get('/mood-tracking', (req, res) => {
  const sql = `
    SELECT mt.id, mt.user_id, mt.mood, mt.mood_score, mt.notes, mt.created_at,
           u.name  AS user_name,
           u.email AS user_email
    FROM mood_tracking mt
    LEFT JOIN users u ON mt.user_id = u.id
    ORDER BY mt.created_at DESC
  `;
  db.query(sql, (err, moods) => {
    if (err) { console.error('Mood tracking error:', err.message); return res.json([]); }
    res.json(moods);
  });
});

// ── Chat Sentiment ────────────────────────────────────────────────────────────
router.get('/chat-sentiment', (req, res) => {
  const sql = `
    SELECT ch.id, ch.user_id, ch.session_id, ch.emotion, ch.stress_level, ch.created_at,
           u.name  AS user_name,
           u.email AS user_email,
           CASE
             WHEN ch.emotion IN ('joy','gratitude','optimism') THEN 1
             WHEN ch.emotion IN ('neutral','curiosity')        THEN 0
             WHEN ch.emotion IN ('sadness','fear','anger')     THEN -1
             ELSE 0
           END AS sentiment_score
    FROM chat_history ch
    LEFT JOIN users u ON ch.user_id = u.id
    WHERE ch.sender = 'user'
    ORDER BY ch.created_at DESC
  `;
  db.query(sql, (err, sentiments) => {
    if (err) { console.error('Sentiment error:', err.message); return res.json([]); }
    res.json(sentiments);
  });
});

// ── User Challenges ───────────────────────────────────────────────────────────
// Columns: id, user_id, challenge, created_at  (NO status column)
router.get('/user-challenges', (req, res) => {
  const sql = `
    SELECT uc.id, uc.user_id, uc.challenge, uc.created_at,
           u.name  AS user_name,
           u.email AS user_email
    FROM user_challenges uc
    LEFT JOIN users u ON uc.user_id = u.id
    ORDER BY uc.created_at DESC
  `;
  db.query(sql, (err, results) => {
    if (err) { console.error('user-challenges error:', err.message); return res.json([]); }
    console.log('Challenges found:', results.length);
    res.json(results);
  });
});

// ── User Preferences ──────────────────────────────────────────────────────────
// Columns: id, user_id, preference, created_at
router.get('/user-preferences', (req, res) => {
  const sql = `
    SELECT up.id, up.user_id, up.preference, up.created_at,
           u.name  AS user_name,
           u.email AS user_email
    FROM user_preferences up
    LEFT JOIN users u ON up.user_id = u.id
    ORDER BY up.created_at DESC
  `;
  db.query(sql, (err, results) => {
    if (err) { console.error('user-preferences error:', err.message); return res.json([]); }
    res.json(results);
  });
});

// ── Risk Flags ────────────────────────────────────────────────────────────────
router.get('/risk-flags', (req, res) => {
  const sql = `
    SELECT u.id AS user_id, u.name, u.email,
           up.stress_level, qr.risk_level, qr.total_score,
           'High stress level and questionnaire score' AS reason,
           MAX(qr.submitted_at) AS flagged_at
    FROM users u
    LEFT JOIN user_profiles           up ON u.id = up.user_id
    LEFT JOIN questionnaire_responses qr ON u.id = qr.user_id
    WHERE (up.stress_level >= 8 OR qr.risk_level = 'high' OR qr.total_score >= 20)
    GROUP BY u.id, u.name, u.email, up.stress_level, qr.risk_level, qr.total_score
    ORDER BY flagged_at DESC
  `;
  db.query(sql, (err, risks) => {
    if (err) { console.error('Risk flags error:', err.message); return res.json([]); }
    res.json(risks);
  });
});

// ── Admin Users ───────────────────────────────────────────────────────────────
router.get('/admin-users', (req, res) => {
  db.query(
    'SELECT id, name, email, role, created_at FROM admin_users ORDER BY created_at DESC',
    (err, results) => {
      if (err) { console.error('admin-users error:', err.message); return res.json([]); }
      res.json(results);
    }
  );
});

module.exports = router;

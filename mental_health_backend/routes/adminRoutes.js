// adminRoutes.js - Complete backend routes for MindCare Admin Dashboard
const express = require('express');
const router = express.Router();
const db = require('./db'); // Your database connection

// Middleware to verify admin token
const verifyAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  // Add your JWT verification logic here
  // For now, we'll just pass through
  next();
};

// ============================================
// DASHBOARD STATISTICS
// ============================================
router.get('/api/admin/stats', verifyAdmin, async (req, res) => {
  try {
    // Get total users
    const totalUsersResult = await db.query('SELECT COUNT(*) as count FROM users');
    const totalUsers = parseInt(totalUsersResult.rows[0].count);

    // Get total chat sessions
    const chatSessionsResult = await db.query('SELECT COUNT(*) as count FROM chat_history');
    const activeChats = parseInt(chatSessionsResult.rows[0].count);

    // Get completed questionnaires
    const questionnairesResult = await db.query('SELECT COUNT(*) as count FROM questionnaire_responses');
    const completedQuestionnaires = parseInt(questionnairesResult.rows[0].count);

    // Get mood entries
    const moodEntriesResult = await db.query('SELECT COUNT(*) as count FROM mood_tracking');
    const moodEntries = parseInt(moodEntriesResult.rows[0].count);

    // Get active challenges
    const challengesResult = await db.query("SELECT COUNT(*) as count FROM user_challenges WHERE status = 'active'");
    const activeChallenges = parseInt(challengesResult.rows[0].count);

    res.json({
      totalUsers,
      activeChats,
      completedQuestionnaires,
      moodEntries,
      activeChallenges
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// ============================================
// USERS MANAGEMENT
// ============================================
router.get('/api/admin/users', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        id, 
        username, 
        email, 
        full_name,
        created_at,
        last_login
      FROM users 
      ORDER BY created_at DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.get('/api/admin/users/:id', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get user details
    const userResult = await db.query('SELECT * FROM users WHERE id = $1', [id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const user = userResult.rows[0];
    
    // Get user's questionnaire response
    const questionnaireResult = await db.query(
      'SELECT * FROM questionnaire_responses WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [id]
    );
    
    // Get user's mood tracking
    const moodResult = await db.query(
      'SELECT * FROM mood_tracking WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10',
      [id]
    );
    
    // Get user's challenges
    const challengesResult = await db.query(
      'SELECT * FROM user_challenges WHERE user_id = $1 ORDER BY created_at DESC',
      [id]
    );
    
    // Get user's chat history
    const chatResult = await db.query(
      'SELECT * FROM chat_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10',
      [id]
    );
    
    res.json({
      ...user,
      questionnaire: questionnaireResult.rows[0] || null,
      moodTracking: moodResult.rows,
      challenges: challengesResult.rows,
      chatHistory: chatResult.rows
    });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ error: 'Failed to fetch user details' });
  }
});

// ============================================
// QUESTIONNAIRE RESPONSES
// ============================================
router.get('/api/admin/questionnaire-responses', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        qr.*,
        u.username,
        u.email as user_email
      FROM questionnaire_responses qr
      LEFT JOIN users u ON qr.user_id = u.id
      ORDER BY qr.created_at DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching questionnaire responses:', error);
    res.status(500).json({ error: 'Failed to fetch responses' });
  }
});

router.get('/api/admin/questionnaire-responses/:id', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT 
        qr.*,
        u.username,
        u.email as user_email,
        u.full_name
      FROM questionnaire_responses qr
      LEFT JOIN users u ON qr.user_id = u.id
      WHERE qr.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Response not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching questionnaire response:', error);
    res.status(500).json({ error: 'Failed to fetch response' });
  }
});

// ============================================
// CHAT HISTORY
// ============================================
router.get('/api/admin/chat-history', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        ch.id,
        ch.user_id,
        ch.message,
        ch.response,
        ch.created_at,
        u.username as user_name,
        u.email
      FROM chat_history ch
      LEFT JOIN users u ON ch.user_id = u.id
      ORDER BY ch.created_at DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

router.get('/api/admin/chat-history/:userId', verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await db.query(`
      SELECT * FROM chat_history 
      WHERE user_id = $1 
      ORDER BY created_at DESC
    `, [userId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching user chat history:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// ============================================
// MOOD TRACKING
// ============================================
router.get('/api/admin/mood-tracking', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        mt.id,
        mt.user_id,
        mt.mood,
        mt.energy_level,
        mt.notes,
        mt.created_at,
        u.username as user_name,
        u.email
      FROM mood_tracking mt
      LEFT JOIN users u ON mt.user_id = u.id
      ORDER BY mt.created_at DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching mood tracking:', error);
    res.status(500).json({ error: 'Failed to fetch mood tracking data' });
  }
});

router.get('/api/admin/mood-tracking/:userId', verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await db.query(`
      SELECT * FROM mood_tracking 
      WHERE user_id = $1 
      ORDER BY created_at DESC
    `, [userId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching user mood tracking:', error);
    res.status(500).json({ error: 'Failed to fetch mood tracking' });
  }
});

// ============================================
// USER CHALLENGES
// ============================================
router.get('/api/admin/user-challenges', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        uc.id,
        uc.user_id,
        uc.challenge_name,
        uc.description,
        uc.status,
        uc.progress,
        uc.created_at,
        uc.completed_at,
        u.username as user_name,
        u.email
      FROM user_challenges uc
      LEFT JOIN users u ON uc.user_id = u.id
      ORDER BY uc.created_at DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching user challenges:', error);
    res.status(500).json({ error: 'Failed to fetch challenges' });
  }
});

router.get('/api/admin/user-challenges/:userId', verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await db.query(`
      SELECT * FROM user_challenges 
      WHERE user_id = $1 
      ORDER BY created_at DESC
    `, [userId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching user challenges:', error);
    res.status(500).json({ error: 'Failed to fetch challenges' });
  }
});

// ============================================
// USER PREFERENCES
// ============================================
router.get('/api/admin/user-preferences', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        up.*,
        u.username,
        u.email
      FROM user_preferences up
      LEFT JOIN users u ON up.user_id = u.id
      ORDER BY up.updated_at DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching user preferences:', error);
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

// ============================================
// SYSTEM LOGS
// ============================================
router.get('/api/admin/system-logs', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        id,
        level,
        message,
        details,
        created_at
      FROM system_logs
      ORDER BY created_at DESC
      LIMIT 100
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching system logs:', error);
    res.status(500).json({ error: 'Failed to fetch system logs' });
  }
});

// ============================================
// ANALYTICS ENDPOINTS
// ============================================

// Get mood trends over time
router.get('/api/admin/analytics/mood-trends', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        DATE(created_at) as date,
        mood,
        COUNT(*) as count
      FROM mood_tracking
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at), mood
      ORDER BY date DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching mood trends:', error);
    res.status(500).json({ error: 'Failed to fetch mood trends' });
  }
});

// Get user registration trends
router.get('/api/admin/analytics/user-growth', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as new_users
      FROM users
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching user growth:', error);
    res.status(500).json({ error: 'Failed to fetch user growth data' });
  }
});

// Get challenge completion stats
router.get('/api/admin/analytics/challenge-stats', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        status,
        COUNT(*) as count,
        AVG(progress) as avg_progress
      FROM user_challenges
      GROUP BY status
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching challenge stats:', error);
    res.status(500).json({ error: 'Failed to fetch challenge statistics' });
  }
});

// ============================================
// ADMIN ACTIONS
// ============================================

// Update user status
router.patch('/api/admin/users/:id/status', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { active } = req.body;
    
    await db.query(
      'UPDATE users SET active = $1, updated_at = NOW() WHERE id = $2',
      [active, id]
    );
    
    res.json({ message: 'User status updated successfully' });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// Delete user (soft delete)
router.delete('/api/admin/users/:id', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Instead of hard delete, mark as deleted
    await db.query(
      'UPDATE users SET deleted_at = NOW() WHERE id = $1',
      [id]
    );
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Export data (for specific user)
router.get('/api/admin/export-user-data/:userId', verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    
    const userData = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
    const questionnaire = await db.query('SELECT * FROM questionnaire_responses WHERE user_id = $1', [userId]);
    const moods = await db.query('SELECT * FROM mood_tracking WHERE user_id = $1', [userId]);
    const challenges = await db.query('SELECT * FROM user_challenges WHERE user_id = $1', [userId]);
    const chats = await db.query('SELECT * FROM chat_history WHERE user_id = $1', [userId]);
    
    const exportData = {
      user: userData.rows[0],
      questionnaire: questionnaire.rows,
      moodTracking: moods.rows,
      challenges: challenges.rows,
      chatHistory: chats.rows,
      exportedAt: new Date().toISOString()
    };
    
    res.json(exportData);
  } catch (error) {
    console.error('Error exporting user data:', error);
    res.status(500).json({ error: 'Failed to export user data' });
  }
});

module.exports = router;
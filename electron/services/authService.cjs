const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { getDatabase } = require('../db/database.cjs');

// In-memory active sessions
const activeSessions = new Map();

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function checkInitialSetup() {
  const db = getDatabase();
  const stmt = db.prepare('SELECT COUNT(*) as count FROM admin_users');
  const count = stmt.get().count;
  return { isSetupRequired: count === 0 };
}

function setupInitialAdmin({ username, password, fullName }) {
  const db = getDatabase();
  const count = db.prepare('SELECT COUNT(*) as count FROM admin_users').get().count;
  if (count > 0) {
    throw new Error('Admin account already exists. Setup is not allowed.');
  }

  if (!username || username.trim().length < 3) {
    throw new Error('Username must be at least 3 characters long.');
  }

  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(password, salt);
  const now = new Date().toISOString();

  const insert = db.prepare(`
    INSERT INTO admin_users (username, password_hash, full_name, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const result = insert.run(username.trim(), passwordHash, fullName?.trim() || 'Administrator', now, now);
  
  // Auto-login upon setup
  const token = crypto.randomBytes(32).toString('hex');
  const session = {
    userId: result.lastInsertRowid,
    username: username.trim(),
    fullName: fullName?.trim() || 'Administrator',
    token,
    expiresAt: Date.now() + SESSION_TTL_MS
  };

  activeSessions.set(token, session);

  return {
    success: true,
    user: {
      id: session.userId,
      username: session.username,
      fullName: session.fullName
    },
    token
  };
}

function login({ username, password }) {
  const db = getDatabase();

  if (!username || !password) {
    throw new Error('Username and password are required.');
  }

  const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username.trim());
  if (!user) {
    throw new Error('Invalid username or password.');
  }

  const isMatch = bcrypt.compareSync(password, user.password_hash);
  if (!isMatch) {
    throw new Error('Invalid username or password.');
  }

  const token = crypto.randomBytes(32).toString('hex');
  const session = {
    userId: user.id,
    username: user.username,
    fullName: user.full_name,
    token,
    expiresAt: Date.now() + SESSION_TTL_MS
  };

  activeSessions.set(token, session);

  return {
    success: true,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.full_name
    },
    token
  };
}

function logout(token) {
  if (token && activeSessions.has(token)) {
    activeSessions.delete(token);
  }
  return { success: true };
}

function validateSession(token) {
  if (!token) return { valid: false };

  const session = activeSessions.get(token);
  if (!session) return { valid: false };

  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return { valid: false };
  }

  return {
    valid: true,
    user: {
      id: session.userId,
      username: session.username,
      fullName: session.fullName
    }
  };
}

function changePassword({ token, currentPassword, newPassword }) {
  const sessionCheck = validateSession(token);
  if (!sessionCheck.valid) {
    throw new Error('Unauthorized. Please log in again.');
  }

  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }

  const db = getDatabase();
  const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(sessionCheck.user.id);
  if (!user) {
    throw new Error('User not found.');
  }

  const isMatch = bcrypt.compareSync(currentPassword, user.password_hash);
  if (!isMatch) {
    throw new Error('Current password does not match.');
  }

  const salt = bcrypt.genSaltSync(10);
  const newHash = bcrypt.hashSync(newPassword, salt);
  const now = new Date().toISOString();

  db.prepare('UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?')
    .run(newHash, now, user.id);

  return { success: true, message: 'Password updated successfully.' };
}

module.exports = {
  checkInitialSetup,
  setupInitialAdmin,
  login,
  logout,
  validateSession,
  changePassword
};

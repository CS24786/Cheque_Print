const { getDatabase } = require('../db/database.cjs');

function getSettings() {
  const db = getDatabase();
  const rows = db.prepare('SELECT key, value FROM app_settings').all();
  const settings = {};
  for (const r of rows) {
    settings[r.key] = r.value;
  }
  return settings;
}

function updateSettings(settingsObj) {
  const db = getDatabase();
  const now = new Date().toISOString();

  const updateStmt = db.prepare(`
    INSERT INTO app_settings (key, value, created_at, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);

  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(settingsObj)) {
      updateStmt.run(key, String(value), now, now);
    }
  });

  tx();

  return getSettings();
}

module.exports = {
  getSettings,
  updateSettings
};

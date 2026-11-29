const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { app } = require('electron');
const { getDatabase, getDatabasePath, closeDatabase, initDatabase } = require('../db/database.cjs');

let isBackingUp = false;

function getBackupDirectory() {
  const baseDir = app ? app.getPath('userData') : path.join(process.cwd(), 'data');
  const backupDir = path.join(baseDir, 'backups');

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  return backupDir;
}

/**
 * Performs a safe SQLite backup using SQLite's online backup API (db.backup())
 * Works safely with active connections and WAL journal mode.
 * @param {string} backupType 'Automatic_Shutdown' | 'Manual' | 'Periodic'
 */
async function createBackup(backupType = 'Manual') {
  if (isBackingUp) {
    console.log('[Backup] A backup is already in progress. Skipping concurrent request.');
    return { success: false, error: 'Backup is already in progress.' };
  }

  isBackingUp = true;
  const db = getDatabase();
  const backupDir = getBackupDirectory();

  const now = new Date();
  const timestamp = now.toISOString()
    .replace(/T/, '_')
    .replace(/:/g, '-')
    .replace(/\..+/, '');

  const backupFilename = `cheque_backup_${timestamp}.db`;
  const backupFilePath = path.join(backupDir, backupFilename);

  console.log(`[Backup] Initiating ${backupType} SQLite backup to:`, backupFilePath);

  try {
    // Execute checkpoint to write WAL back to main database before backup
    try {
      db.pragma('wal_checkpoint(TRUNCATE)');
    } catch (e) {
      console.warn('[Backup] Checkpoint warning:', e.message);
    }

    // Use better-sqlite3 native backup
    await db.backup(backupFilePath);

    // Verify backup integrity
    const verifyDb = new Database(backupFilePath, { readonly: true });
    const integrityCheck = verifyDb.pragma('integrity_check');
    verifyDb.close();

    const isHealthy = integrityCheck && integrityCheck[0] && integrityCheck[0].integrity_check === 'ok';
    if (!isHealthy) {
      throw new Error('Backup integrity verification failed.');
    }

    const stats = fs.statSync(backupFilePath);
    const nowIso = now.toISOString();

    // Record in backup history
    db.prepare(`
      INSERT INTO backup_history (
        filename, file_path, file_size, backup_type, status, error_message, created_at
      ) VALUES (?, ?, ?, ?, 'Success', NULL, ?)
    `).run(backupFilename, backupFilePath, stats.size, backupType, nowIso);

    // Enforce retention policy (keep last 30 backups or 30 days)
    cleanOldBackups(backupDir);

    isBackingUp = false;
    return {
      success: true,
      filename: backupFilename,
      filePath: backupFilePath,
      fileSize: stats.size,
      backupType,
      createdAt: nowIso
    };
  } catch (err) {
    console.error('[Backup] Backup failed:', err);

    try {
      db.prepare(`
        INSERT INTO backup_history (
          filename, file_path, file_size, backup_type, status, error_message, created_at
        ) VALUES (?, ?, 0, ?, 'Failed', ?, ?)
      `).run(backupFilename, backupFilePath, backupType, err.message, new Date().toISOString());
    } catch (dbErr) {
      // Ignore if db error
    }

    isBackingUp = false;
    return {
      success: false,
      error: err.message
    };
  }
}

function cleanOldBackups(backupDir) {
  try {
    const files = fs.readdirSync(backupDir)
      .filter(f => f.startsWith('cheque_backup_') && f.endsWith('.db'))
      .map(f => ({
        name: f,
        path: path.join(backupDir, f),
        time: fs.statSync(path.join(backupDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time); // newest first

    // Keep the most recent 30 backups
    const MAX_BACKUPS = 30;
    if (files.length > MAX_BACKUPS) {
      const toDelete = files.slice(MAX_BACKUPS);
      for (const item of toDelete) {
        fs.unlinkSync(item.path);
        console.log('[Backup] Cleaned up old backup:', item.name);
      }
    }
  } catch (err) {
    console.warn('[Backup] Error cleaning old backups:', err.message);
  }
}

function getBackupHistory() {
  const db = getDatabase();
  return db.prepare('SELECT * FROM backup_history ORDER BY created_at DESC LIMIT 50').all();
}

/**
 * Restores the SQLite database from a specified backup file
 * First validates the backup file and makes a rollback snapshot of current database
 */
async function restoreBackup(backupFilePath) {
  if (!fs.existsSync(backupFilePath)) {
    throw new Error('Selected backup file does not exist.');
  }

  // 1. Verify backup file integrity
  try {
    const testDb = new Database(backupFilePath, { readonly: true });
    const check = testDb.pragma('integrity_check');
    testDb.close();

    if (!check || !check[0] || check[0].integrity_check !== 'ok') {
      throw new Error('Corrupted backup file: SQLite integrity check failed.');
    }
  } catch (err) {
    throw new Error(`Backup file validation failed: ${err.message}`);
  }

  // 2. Create emergency safety snapshot of current DB before replacing
  const safetyBackupResult = await createBackup('Pre_Restore_Safety');
  if (!safetyBackupResult.success) {
    throw new Error(`Could not create safety snapshot before restore: ${safetyBackupResult.error}`);
  }

  // 3. Close active DB cleanly
  closeDatabase();

  const currentDbPath = getDatabasePath();

  // 4. Overwrite main DB with backup
  fs.copyFileSync(backupFilePath, currentDbPath);

  // Remove stale WAL and SHM files
  const walPath = `${currentDbPath}-wal`;
  const shmPath = `${currentDbPath}-shm`;
  if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
  if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);

  // 5. Re-open and verify
  const restoredDb = initDatabase();
  const verifyRestored = restoredDb.pragma('integrity_check');
  if (!verifyRestored || !verifyRestored[0] || verifyRestored[0].integrity_check !== 'ok') {
    throw new Error('Database re-initialization failed after restore.');
  }

  return { success: true, message: 'Database successfully restored from backup.' };
}

/**
 * Deletes a backup file and removes its record from history
 */
function deleteBackup(id) {
  const db = getDatabase();
  const record = db.prepare('SELECT * FROM backup_history WHERE id = ?').get(id);
  if (!record) {
    throw new Error('Backup record not found.');
  }

  if (record.file_path && fs.existsSync(record.file_path)) {
    try {
      fs.unlinkSync(record.file_path);
      console.log('[Backup] Deleted backup file from disk:', record.file_path);
    } catch (e) {
      console.warn('[Backup] Warning deleting physical file:', e.message);
    }
  }

  db.prepare('DELETE FROM backup_history WHERE id = ?').run(id);
  return { success: true, message: 'Backup deleted successfully.' };
}

module.exports = {
  createBackup,
  getBackupHistory,
  restoreBackup,
  deleteBackup,
  getBackupDirectory
};

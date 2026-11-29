const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { initDatabase, closeDatabase } = require('./db/database.cjs');
const { registerIpcHandlers } = require('./ipc/index.cjs');
const { createBackup } = require('./services/backupService.cjs');
const { getSettings } = require('./services/settingsService.cjs');

// Enforce single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

let mainWindow = null;
let isQuitting = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 1100,
    minHeight: 700,
    title: 'Cheque Printing & Management System',
    backgroundColor: '#0f2342',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true
    },
    show: false
  });

  // Load URL
  const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
  const distIndexPath = path.join(__dirname, '../dist/index.html');

  if (process.env.NODE_ENV === 'development' || !fs.existsSync(distIndexPath)) {
    mainWindow.loadURL(devServerUrl);
  } else {
    mainWindow.loadFile(distIndexPath);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle close event with automatic shutdown backup
  mainWindow.on('close', async (e) => {
    if (!isQuitting) {
      e.preventDefault();
      isQuitting = true;

      try {
        const settings = getSettings();
        if (settings.auto_backup_on_exit !== 'false') {
          console.log('[App] Performing automatic shutdown backup before exit...');
          const backupRes = await createBackup('Automatic_Shutdown');
          if (backupRes.success) {
            console.log('[App] Automatic shutdown backup completed successfully:', backupRes.filename);
          } else {
            console.error('[App] Shutdown backup warning:', backupRes.error);
          }
        }
      } catch (err) {
        console.error('[App] Error during shutdown backup:', err);
      } finally {
        closeDatabase();
        if (mainWindow) {
          mainWindow.destroy();
          mainWindow = null;
        }
        app.quit();
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // 1. Initialize SQLite Database
  initDatabase();

  // 2. Create Window
  createWindow();

  // 3. Register IPC Handlers
  registerIpcHandlers(mainWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

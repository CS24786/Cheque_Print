const { ipcMain, shell, BrowserWindow } = require('electron');
const https = require('https');
const authService = require('../services/authService.cjs');
const bankService = require('../services/bankService.cjs');
const supplierService = require('../services/supplierService.cjs');
const templateService = require('../services/templateService.cjs');
const chequeService = require('../services/chequeService.cjs');
const printService = require('../services/printService.cjs');
const dashboardService = require('../services/dashboardService.cjs');
const backupService = require('../services/backupService.cjs');
const settingsService = require('../services/settingsService.cjs');
const { loadSampleFmcgData, resetDatabaseToZero } = require('../db/database.cjs');

function wrapHandler(fn) {
  return async (event, ...args) => {
    try {
      const data = await fn(event, ...args);
      return { success: true, data };
    } catch (err) {
      console.error('[IPC Error]', err);
      return { success: false, error: err.message || 'An unexpected error occurred.' };
    }
  };
}

function checkGithubRelease(repo = 'CS24786/Cheque_Print') {
  return new Promise((resolve) => {
    const targetRepo = repo || 'CS24786/Cheque_Print';
    const options = {
      hostname: 'api.github.com',
      path: `/repos/${targetRepo}/releases/latest`,
      headers: {
        'User-Agent': 'Cheque-Print-Desktop-App/1.3.0'
      },
      timeout: 5000
    };

    const req = https.get(options, (res) => {
      let rawData = '';
      res.on('data', chunk => { rawData += chunk; });
      res.on('end', () => {
        try {
          if (res.statusCode === 200) {
            const release = JSON.parse(rawData);
            const isNewer = release.tag_name && !release.tag_name.includes('1.3.0');
            resolve({
              hasUpdate: isNewer,
              currentVersion: '1.3.0',
              latestVersion: release.tag_name || '1.3.0',
              releaseName: release.name || 'Latest Release',
              releaseNotes: release.body || 'No release notes provided.',
              downloadUrl: release.html_url || `https://github.com/${targetRepo}/releases`,
              publishedAt: release.published_at
            });
          } else {
            resolve({
              hasUpdate: false,
              currentVersion: '1.3.0',
              latestVersion: '1.3.0 (Latest)',
              message: 'Your system is running the latest official build.',
              downloadUrl: `https://github.com/${targetRepo}/releases`
            });
          }
        } catch (e) {
          resolve({
            hasUpdate: false,
            currentVersion: '1.3.0',
            latestVersion: '1.3.0',
            message: 'Checked GitHub repository.'
          });
        }
      });
    });

    req.on('error', () => {
      resolve({
        hasUpdate: false,
        currentVersion: '1.3.0',
        latestVersion: '1.3.0',
        message: 'Could not connect to GitHub (Operating in Offline Mode).'
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        hasUpdate: false,
        currentVersion: '1.3.0',
        latestVersion: '1.3.0',
        message: 'Connection timed out (Operating in Offline Mode).'
      });
    });
  });
}

function registerIpcHandlers(mainWindow) {
  // --- Auth ---
  ipcMain.handle('auth:checkInitialSetup', wrapHandler(() => authService.checkInitialSetup()));
  ipcMain.handle('auth:setupInitialAdmin', wrapHandler((_, payload) => authService.setupInitialAdmin(payload)));
  ipcMain.handle('auth:login', wrapHandler((_, payload) => authService.login(payload)));
  ipcMain.handle('auth:logout', wrapHandler((_, token) => authService.logout(token)));
  ipcMain.handle('auth:validateSession', wrapHandler((_, token) => authService.validateSession(token)));
  ipcMain.handle('auth:changePassword', wrapHandler((_, payload) => authService.changePassword(payload)));

  // --- Dashboard ---
  ipcMain.handle('dashboard:getStats', wrapHandler(() => dashboardService.getDashboardStats()));

  // --- Banks & Accounts ---
  ipcMain.handle('banks:getBanks', wrapHandler(() => bankService.getBanks()));
  ipcMain.handle('banks:addBank', wrapHandler((_, payload) => bankService.addBank(payload)));
  ipcMain.handle('banks:getAccounts', wrapHandler((_, bankId) => bankService.getAccounts(bankId)));
  ipcMain.handle('banks:getAllAccounts', wrapHandler(() => bankService.getAllAccounts()));
  ipcMain.handle('banks:addAccount', wrapHandler((_, payload) => bankService.addAccount(payload)));
  ipcMain.handle('banks:updateAccount', wrapHandler((_, id, payload) => bankService.updateAccount(id, payload)));
  ipcMain.handle('banks:toggleAccountStatus', wrapHandler((_, id) => bankService.toggleAccountStatus(id)));
  ipcMain.handle('banks:deleteAccount', wrapHandler((_, id) => bankService.deleteAccount(id)));

  // --- Suppliers ---
  ipcMain.handle('suppliers:getSuppliers', wrapHandler((_, includeInactive) => supplierService.getSuppliers(includeInactive)));
  ipcMain.handle('suppliers:addSupplier', wrapHandler((_, payload) => supplierService.addSupplier(payload)));
  ipcMain.handle('suppliers:updateSupplier', wrapHandler((_, id, payload) => supplierService.updateSupplier(id, payload)));
  ipcMain.handle('suppliers:toggleSupplierStatus', wrapHandler((_, id) => supplierService.toggleSupplierStatus(id)));
  ipcMain.handle('suppliers:deleteSupplier', wrapHandler((_, id) => supplierService.deleteSupplier(id)));

  // --- Cheque Templates ---
  ipcMain.handle('templates:getTemplates', wrapHandler(() => templateService.getTemplates()));
  ipcMain.handle('templates:getTemplateByAccount', wrapHandler((_, accountId) => templateService.getTemplateByAccount(accountId)));
  ipcMain.handle('templates:saveTemplate', wrapHandler((_, template) => templateService.saveTemplate(template)));
  ipcMain.handle('templates:deleteTemplate', wrapHandler((_, id) => templateService.deleteTemplate(id)));
  ipcMain.handle('templates:testPrint', wrapHandler((_, template) => printService.printCalibrationTest(template)));

  // --- Cheques Management ---
  ipcMain.handle('cheques:validateNumber', wrapHandler((_, accountId, number, excludeId) => chequeService.validateChequeNumber(accountId, number, excludeId)));
  ipcMain.handle('cheques:getCheques', wrapHandler((_, filters) => chequeService.getCheques(filters)));
  ipcMain.handle('cheques:getChequeById', wrapHandler((_, id) => chequeService.getChequeById(id)));
  
  // Create cheque record and print
  ipcMain.handle('cheques:createAndPrint', wrapHandler(async (_, chequeData, options = {}) => {
    // 1. Save Pending record
    const saved = chequeService.saveChequeRecord({ ...chequeData, status: 'Pending' });

    // 2. Perform direct physical printing
    const printResult = await printService.printCheque(saved.id, false, null);

    return {
      cheque: chequeService.getChequeById(saved.id),
      printResult
    };
  }));

  // Reprint existing cheque
  ipcMain.handle('cheques:reprint', wrapHandler(async (_, id, reason) => {
    const printResult = await printService.printCheque(id, true, reason);
    return {
      cheque: chequeService.getChequeById(id),
      printResult
    };
  }));

  // Update status (e.g. Cleared, Bounced)
  ipcMain.handle('cheques:updateStatus', wrapHandler((_, id, newStatus, reason) => chequeService.updateChequeStatus(id, newStatus, reason)));

  // Cancel / void cheque
  ipcMain.handle('cheques:cancel', wrapHandler((_, id, reason) => chequeService.cancelCheque(id, reason)));

  // --- Printers ---
  ipcMain.handle('printers:getPrinters', wrapHandler(async () => {
    if (mainWindow && mainWindow.webContents) {
      return await mainWindow.webContents.getPrintersAsync();
    }
    return [];
  }));

  // --- Settings ---
  ipcMain.handle('settings:getSettings', wrapHandler(() => settingsService.getSettings()));
  ipcMain.handle('settings:updateSettings', wrapHandler((_, payload) => settingsService.updateSettings(payload)));

  // --- Backup & Restore ---
  ipcMain.handle('backup:createManual', wrapHandler(() => backupService.createBackup('Manual')));
  ipcMain.handle('backup:getHistory', wrapHandler(() => backupService.getBackupHistory()));
  ipcMain.handle('backup:restore', wrapHandler((_, filePath) => backupService.restoreBackup(filePath)));
  ipcMain.handle('backup:delete', wrapHandler((_, id) => backupService.deleteBackup(id)));
  ipcMain.handle('backup:openDirectory', wrapHandler(() => {
    const dir = backupService.getBackupDirectory();
    shell.openPath(dir);
    return { success: true, path: dir };
  }));

  // --- System Actions (Sample Data & Reset & GitHub Updates) ---
  ipcMain.handle('system:loadSampleData', wrapHandler(() => loadSampleFmcgData()));
  ipcMain.handle('system:resetDatabase', wrapHandler(() => resetDatabaseToZero()));
  ipcMain.handle('system:checkGithubUpdate', wrapHandler((_, repo) => checkGithubRelease(repo)));

  // --- PDF Report Export Handler (Zero headers, crisp A4 PDF) ---
  ipcMain.handle('reports:savePdf', wrapHandler(async (event) => {
    const { dialog } = require('electron');
    const fs = require('fs');
    const win = BrowserWindow.fromWebContents(event.sender);

    const defaultFileName = `Cheque_Statement_${new Date().toISOString().slice(0, 10)}.pdf`;
    const { filePath, canceled } = await dialog.showSaveDialog(win, {
      title: 'Save Official Cheque Report as PDF',
      defaultPath: defaultFileName,
      filters: [{ name: 'PDF Documents', extensions: ['pdf'] }]
    });

    if (canceled || !filePath) {
      return { canceled: true };
    }

    const pdfBuffer = await event.sender.printToPDF({
      pageSize: 'A4',
      landscape: false,
      printBackground: true,
      margins: {
        marginType: 'none' // Suppress Chrome URL & date headers/footers
      }
    });

    await fs.promises.writeFile(filePath, pdfBuffer);
    return { success: true, filePath, fileName: filePath.split(/[/\\]/).pop() };
  }));

  // --- App Info & Window Controls ---
  ipcMain.handle('app:getInfo', () => ({
    name: 'Cheque Printing & Management System',
    version: '1.3.0',
    platform: process.platform
  }));

  ipcMain.handle('window:minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (mainWindow) {
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    }
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow) mainWindow.close();
  });
}

module.exports = {
  registerIpcHandlers
};

const { ipcMain, shell, BrowserWindow, app } = require('electron');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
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

let APP_VERSION = '1.5.0';
try {
  const pkg = require('../../package.json');
  if (pkg?.version) APP_VERSION = pkg.version;
} catch {}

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

function compareSemver(a = '0.0.0', b = '0.0.0') {
  const cleanA = String(a).replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const cleanB = String(b).replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (cleanA[i] || 0) - (cleanB[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function fetchGithubJson(apiPath) {
  return new Promise((resolve) => {
    const req = https.get(
      {
        hostname: 'api.github.com',
        path: apiPath,
        headers: {
          'User-Agent': `Cheque-Print-Desktop-App/${APP_VERSION}`,
          Accept: 'application/vnd.github+json'
        },
        timeout: 6000
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => { rawData += chunk; });
        res.on('end', () => {
          try {
            const parsed = rawData ? JSON.parse(rawData) : null;
            resolve({ statusCode: res.statusCode, data: parsed });
          } catch {
            resolve({ statusCode: res.statusCode, data: null });
          }
        });
      }
    );
    req.on('error', (err) => resolve({ statusCode: 0, error: err.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ statusCode: 0, error: 'Connection timed out' });
    });
  });
}

function fetchGithubWeb(webPath) {
  return new Promise((resolve) => {
    const req = https.get(
      {
        hostname: 'github.com',
        path: webPath,
        headers: {
          'User-Agent': `Cheque-Print-Desktop-App/${APP_VERSION}`
        },
        timeout: 6000
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body }));
      }
    );
    req.on('error', (err) => resolve({ statusCode: 0, error: err.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ statusCode: 0, error: 'Connection timed out' });
    });
  });
}

async function checkGithubReleaseViaWeb(targetRepo) {
  const redirRes = await fetchGithubWeb(`/${targetRepo}/releases/latest`);
  if (redirRes.statusCode !== 302 && redirRes.statusCode !== 301) {
    return null;
  }
  const loc = redirRes.headers?.location || '';
  const match = loc.match(/\/releases\/tag\/([^/?#]+)/);
  if (!match) return null;
  const tag = decodeURIComponent(match[1]);

  let assetUrl = null;
  let assetName = null;
  const assetsRes = await fetchGithubWeb(`/${targetRepo}/releases/expanded_assets/${encodeURIComponent(tag)}`);
  if (assetsRes.statusCode === 200 && assetsRes.body) {
    const hrefMatch = assetsRes.body.match(/href="([^"]*\/releases\/download\/[^"]+\.exe)"/i);
    if (hrefMatch) {
      const rawHref = hrefMatch[1];
      assetUrl = rawHref.startsWith('http') ? rawHref : `https://github.com${rawHref}`;
      assetName = decodeURIComponent(rawHref.split('/').pop());
    }
  }

  const isNewer = compareSemver(tag, APP_VERSION) > 0;
  return {
    hasUpdate: isNewer,
    currentVersion: APP_VERSION,
    latestVersion: tag,
    releaseName: `Release ${tag}`,
    releaseNotes: `Official GitHub Release ${tag}`,
    downloadUrl: `https://github.com/${targetRepo}/releases/tag/${encodeURIComponent(tag)}`,
    assetUrl,
    assetName,
    assetSize: 0,
    message: isNewer
      ? `New release ${tag} is ready to download and install.`
      : `System is running the latest official release (${tag}).`
  };
}

async function checkGithubRelease(repo = 'CS24786/Cheque_Print') {
  const targetRepo = (repo || 'CS24786/Cheque_Print').trim();
  const latestRes = await fetchGithubJson(`/repos/${targetRepo}/releases/latest`);

  if (latestRes.statusCode === 0) {
    return {
      hasUpdate: false,
      offline: true,
      currentVersion: APP_VERSION,
      latestVersion: `v${APP_VERSION}`,
      message: `Could not reach GitHub (${latestRes.error || 'Offline Mode'}).`,
      downloadUrl: `https://github.com/${targetRepo}/releases`
    };
  }

  let release = latestRes.statusCode === 200 ? latestRes.data : null;

  // Fallback to /releases list in case release was marked as pre-release
  if (!release && latestRes.statusCode === 404) {
    const listRes = await fetchGithubJson(`/repos/${targetRepo}/releases?per_page=5`);
    if (listRes.statusCode === 200 && Array.isArray(listRes.data)) {
      release = listRes.data.find((r) => !r.draft) || null;
    }
  }

  // Fallback to GitHub web releases redirect if API rate-limited (403/429)
  if (!release && (latestRes.statusCode === 403 || latestRes.statusCode === 429)) {
    const webResult = await checkGithubReleaseViaWeb(targetRepo);
    if (webResult) return webResult;
  }

  if (!release) {
    // Try web redirect once in case API failed transiently
    const webResult = await checkGithubReleaseViaWeb(targetRepo);
    if (webResult) return webResult;

    return {
      hasUpdate: false,
      repoInaccessible: true,
      currentVersion: APP_VERSION,
      latestVersion: `v${APP_VERSION}`,
      message:
        'Could not fetch public releases from this GitHub repository (404). Ensure the repository is Public and a Release with an .exe installer is published.',
      downloadUrl: `https://github.com/${targetRepo}/releases`
    };
  }

  const tag = release.tag_name || `v${APP_VERSION}`;
  const isNewer = compareSemver(tag, APP_VERSION) > 0;
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const exeAsset = assets.find((a) => a.name && a.name.toLowerCase().endsWith('.exe')) || null;

  return {
    hasUpdate: isNewer,
    currentVersion: APP_VERSION,
    latestVersion: tag,
    releaseName: release.name || tag,
    releaseNotes: release.body || 'New release build available on GitHub.',
    downloadUrl: release.html_url || `https://github.com/${targetRepo}/releases`,
    assetUrl: exeAsset ? exeAsset.browser_download_url : null,
    assetName: exeAsset ? exeAsset.name : null,
    assetSize: exeAsset ? exeAsset.size : 0,
    publishedAt: release.published_at,
    message: isNewer
      ? `New release ${tag} is ready to download and install.`
      : `System is running the latest official release (${tag}).`
  };
}

function downloadGithubAsset(url, fileName, mainWindow, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (!url || !url.startsWith('https://')) {
      return reject(new Error('Invalid update download URL.'));
    }
    if (redirectCount > 6) {
      return reject(new Error('Too many redirects while downloading update.'));
    }

    const parsed = new URL(url);
    const allowedHosts = ['github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com', 'github-releases.githubusercontent.com'];
    if (!allowedHosts.some((h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`) || parsed.hostname.endsWith('.githubusercontent.com'))) {
      return reject(new Error('Untrusted download host.'));
    }

    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': `Cheque-Print-Desktop-App/${APP_VERSION}`,
          Accept: 'application/octet-stream'
        }
      },
      (res) => {
        if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          return downloadGithubAsset(nextUrl, fileName, mainWindow, redirectCount + 1)
            .then(resolve)
            .catch(reject);
        }

        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`Download failed with HTTP ${res.statusCode}`));
        }

        const safeName = (fileName || 'Cheque_Printing_Setup.exe').replace(/[^a-zA-Z0-9._ -]/g, '_');
        const destPath = path.join(app.getPath('temp'), safeName);
        const totalBytes = parseInt(res.headers['content-length'] || '0', 10);
        let downloadedBytes = 0;

        const outStream = fs.createWriteStream(destPath);
        res.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          if (mainWindow && !mainWindow.isDestroyed()) {
            const percent = totalBytes > 0 ? Math.min(99, Math.round((downloadedBytes / totalBytes) * 100)) : 50;
            mainWindow.webContents.send('system:downloadProgress', {
              percent,
              downloadedBytes,
              totalBytes
            });
          }
        });

        res.pipe(outStream);

        res.on('error', (err) => {
          outStream.destroy();
          fs.unlink(destPath, () => {});
          reject(err);
        });

        outStream.on('finish', () => {
          outStream.close(() => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('system:downloadProgress', {
                percent: 100,
                downloadedBytes,
                totalBytes: totalBytes || downloadedBytes
              });
            }
            resolve({ success: true, filePath: destPath, fileName: safeName });
          });
        });

        outStream.on('error', (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      }
    );

    req.on('error', reject);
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
  ipcMain.handle('system:downloadUpdate', wrapHandler((event, payload) => {
    const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
    return downloadGithubAsset(payload?.url, payload?.fileName, win);
  }));
  ipcMain.handle('system:installUpdate', wrapHandler((_, filePath) => {
    const tempDir = path.resolve(app.getPath('temp'));
    const resolved = path.resolve(filePath || '');
    if (!resolved.startsWith(tempDir) || !resolved.toLowerCase().endsWith('.exe') || !fs.existsSync(resolved)) {
      throw new Error('Downloaded installer file not found.');
    }
    // Wait until current Electron process exits cleanly so SQLite & app.asar locks are released before NSIS setup starts
    const launcherPath = path.join(tempDir, 'cheque_update_launcher.ps1');
    const escapedExe = resolved.replace(/'/g, "''");
    const psScript = [
      `Wait-Process -Id ${process.pid} -Timeout 15 -ErrorAction SilentlyContinue`,
      'Start-Sleep -Milliseconds 500',
      `Start-Process -FilePath '${escapedExe}'`
    ].join('\r\n');
    fs.writeFileSync(launcherPath, psScript, 'utf8');
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', launcherPath],
      { detached: true, stdio: 'ignore', windowsHide: true }
    );
    child.unref();
    setTimeout(() => app.quit(), 250);
    return { launched: true };
  }));

  // --- PDF Report Export Handler (Zero headers, crisp A4 PDF) ---
  ipcMain.handle('reports:savePdf', wrapHandler(async (event) => {
    const { dialog } = require('electron');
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
    version: APP_VERSION,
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

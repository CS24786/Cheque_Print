const { contextBridge, ipcRenderer } = require('electron');

// Expose safe, structured API methods to the React renderer via contextBridge
contextBridge.exposeInMainWorld('api', {
  // Auth
  auth: {
    checkInitialSetup: () => ipcRenderer.invoke('auth:checkInitialSetup'),
    setupInitialAdmin: (payload) => ipcRenderer.invoke('auth:setupInitialAdmin', payload),
    login: (payload) => ipcRenderer.invoke('auth:login', payload),
    logout: (token) => ipcRenderer.invoke('auth:logout', token),
    validateSession: (token) => ipcRenderer.invoke('auth:validateSession', token),
    changePassword: (payload) => ipcRenderer.invoke('auth:changePassword', payload)
  },

  // Dashboard
  dashboard: {
    getStats: () => ipcRenderer.invoke('dashboard:getStats')
  },

  // Banks & Accounts
  banks: {
    getBanks: () => ipcRenderer.invoke('banks:getBanks'),
    addBank: (payload) => ipcRenderer.invoke('banks:addBank', payload),
    getAccounts: (bankId) => ipcRenderer.invoke('banks:getAccounts', bankId),
    getAllAccounts: () => ipcRenderer.invoke('banks:getAllAccounts'),
    addAccount: (payload) => ipcRenderer.invoke('banks:addAccount', payload),
    updateAccount: (id, payload) => ipcRenderer.invoke('banks:updateAccount', id, payload),
    toggleAccountStatus: (id) => ipcRenderer.invoke('banks:toggleAccountStatus', id),
    deleteAccount: (id) => ipcRenderer.invoke('banks:deleteAccount', id)
  },

  // Suppliers
  suppliers: {
    getSuppliers: (includeInactive) => ipcRenderer.invoke('suppliers:getSuppliers', includeInactive),
    addSupplier: (payload) => ipcRenderer.invoke('suppliers:addSupplier', payload),
    updateSupplier: (id, payload) => ipcRenderer.invoke('suppliers:updateSupplier', id, payload),
    toggleSupplierStatus: (id) => ipcRenderer.invoke('suppliers:toggleSupplierStatus', id),
    deleteSupplier: (id) => ipcRenderer.invoke('suppliers:deleteSupplier', id)
  },

  // Templates & Printing Calibration
  templates: {
    getTemplates: () => ipcRenderer.invoke('templates:getTemplates'),
    getTemplateByAccount: (accountId) => ipcRenderer.invoke('templates:getTemplateByAccount', accountId),
    saveTemplate: (template) => ipcRenderer.invoke('templates:saveTemplate', template),
    deleteTemplate: (id) => ipcRenderer.invoke('templates:deleteTemplate', id),
    testPrint: (template) => ipcRenderer.invoke('templates:testPrint', template)
  },

  // Cheque Processing & Printing
  cheques: {
    validateNumber: (accountId, number, excludeId) => ipcRenderer.invoke('cheques:validateNumber', accountId, number, excludeId),
    getCheques: (filters) => ipcRenderer.invoke('cheques:getCheques', filters),
    getChequeById: (id) => ipcRenderer.invoke('cheques:getChequeById', id),
    createAndPrint: (chequeData, options) => ipcRenderer.invoke('cheques:createAndPrint', chequeData, options),
    reprint: (id, reason) => ipcRenderer.invoke('cheques:reprint', id, reason),
    updateStatus: (id, newStatus, reason) => ipcRenderer.invoke('cheques:updateStatus', id, newStatus, reason),
    cancel: (id, reason) => ipcRenderer.invoke('cheques:cancel', id, reason)
  },

  // Printers
  printers: {
    getPrinters: () => ipcRenderer.invoke('printers:getPrinters')
  },

  // Settings
  settings: {
    getSettings: () => ipcRenderer.invoke('settings:getSettings'),
    updateSettings: (payload) => ipcRenderer.invoke('settings:updateSettings', payload)
  },

  // Reports & PDF Export
  reports: {
    savePdf: () => ipcRenderer.invoke('reports:savePdf')
  },

  // Backup & Restore
  backup: {
    createManual: () => ipcRenderer.invoke('backup:createManual'),
    getHistory: () => ipcRenderer.invoke('backup:getHistory'),
    restore: (filePath) => ipcRenderer.invoke('backup:restore', filePath),
    delete: (id) => ipcRenderer.invoke('backup:delete', id),
    openDirectory: () => ipcRenderer.invoke('backup:openDirectory')
  },

  // System Administration
  system: {
    loadSampleData: () => ipcRenderer.invoke('system:loadSampleData'),
    resetDatabase: () => ipcRenderer.invoke('system:resetDatabase'),
    checkGithubUpdate: (repo) => ipcRenderer.invoke('system:checkGithubUpdate', repo),
    downloadUpdate: (payload) => ipcRenderer.invoke('system:downloadUpdate', payload),
    installUpdate: (filePath) => ipcRenderer.invoke('system:installUpdate', filePath),
    onDownloadProgress: (cb) => {
      const handler = (_event, data) => cb(data);
      ipcRenderer.on('system:downloadProgress', handler);
      return () => ipcRenderer.removeListener('system:downloadProgress', handler);
    }
  },

  // App & Window Management
  app: {
    getInfo: () => ipcRenderer.invoke('app:getInfo'),
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close')
  }
});

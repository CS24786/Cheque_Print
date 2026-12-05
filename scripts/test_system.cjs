const path = require('path');
const fs = require('fs');
const assert = require('assert');

// Point app path for test
const { initDatabase, getDatabase, closeDatabase, loadSampleFmcgData, resetDatabaseToZero } = require('../electron/db/database.cjs');
const authService = require('../electron/services/authService.cjs');
const bankService = require('../electron/services/bankService.cjs');
const supplierService = require('../electron/services/supplierService.cjs');
const templateService = require('../electron/services/templateService.cjs');
const chequeService = require('../electron/services/chequeService.cjs');
const printService = require('../electron/services/printService.cjs');
const dashboardService = require('../electron/services/dashboardService.cjs');
const backupService = require('../electron/services/backupService.cjs');
const { amountToPakistaniWords } = require('../src/utils/pakistaniNumberToWords.js');

async function runTests() {
  console.log('====================================================');
  console.log('CHEQUE PRINTING & MANAGEMENT SYSTEM - VERIFICATION');
  console.log('====================================================');

  // 1. Initialize SQLite Database
  console.log('\n[TEST 1] Initializing SQLite database...');
  const db = initDatabase();
  assert(db, 'Database instance should exist');

  const pragmaWal = db.pragma('journal_mode');
  console.log(' Journal Mode:', pragmaWal[0].journal_mode);
  assert.strictEqual(pragmaWal[0].journal_mode.toLowerCase(), 'wal', 'Journal mode must be WAL');

  const pragmaFk = db.pragma('foreign_keys');
  console.log(' Foreign Keys Enabled:', pragmaFk[0].foreign_keys);
  assert.strictEqual(pragmaFk[0].foreign_keys, 1, 'Foreign keys must be 1');

  // 2. Test Zero-Data Reset & Clean Initial State
  console.log('\n[TEST 2] Testing Database Reset to Zero...');
  resetDatabaseToZero(db);
  const zeroBanks = bankService.getBanks();
  const zeroAccounts = bankService.getAllAccounts();
  const zeroSuppliers = supplierService.getSuppliers(true);
  console.log(` Banks after reset: ${zeroBanks.length}, Accounts: ${zeroAccounts.length}, Suppliers: ${zeroSuppliers.length}`);
  assert.strictEqual(zeroBanks.length, 0, 'Zero banks after reset');
  assert.strictEqual(zeroAccounts.length, 0, 'Zero accounts after reset');
  assert.strictEqual(zeroSuppliers.length, 0, 'Zero suppliers after reset');

  // 3. Test Load Sample Distribution Data (BOP Taqwa Islamic, etc.)
  console.log('\n[TEST 3] Testing Loading Sample Distribution Data...');
  const loadRes = loadSampleFmcgData(db);
  assert(loadRes.success, 'Sample data loading must succeed');

  const loadedBanks = bankService.getBanks();
  console.log(` Found ${loadedBanks.length} banks:`, loadedBanks.map(b => b.name).join(', '));
  assert(loadedBanks.length >= 4, 'Must have at least 4 banks');
  assert(loadedBanks.some(b => b.name.includes('Bank of Punjab')), 'The Bank of Punjab must exist');
  assert(loadedBanks.some(b => b.name === 'Bank Alfalah'), 'Bank Alfalah must exist');
  assert(loadedBanks.some(b => b.name === 'Meezan Bank'), 'Meezan Bank must exist');

  const loadedAccounts = bankService.getAllAccounts();
  console.log(` Found ${loadedAccounts.length} bank accounts`);
  assert(loadedAccounts.length >= 4, 'Must have at least 4 accounts');
  const bopAcc = loadedAccounts.find(a => a.account_number.includes('BPUN'));
  assert(bopAcc, 'Bank of Punjab account must exist');
  console.log(` BOP Account: "${bopAcc.account_title}", IBAN: "${bopAcc.account_number}", Branch: "${bopAcc.branch_name}"`);

  const loadedSuppliers = supplierService.getSuppliers(true);
  console.log(` Found ${loadedSuppliers.length} wholesale suppliers:`, loadedSuppliers.map(s => s.name).slice(0, 4).join(', '), '...');
  assert(loadedSuppliers.length >= 8, 'Must have at least 8 wholesale suppliers');
  assert(loadedSuppliers.some(s => s.name.includes('Dalda')), 'Dalda Foods must exist');

  // 4. Pakistani Number to Words Conversion Accuracy
  console.log('\n[TEST 4] Testing Pakistani English number to words converter...');
  const testCases = [
    { num: 275000, expected: 'Two Hundred Seventy Five Thousand Rupees Only' },
    { num: 100, expected: 'One Hundred Rupees Only' },
    { num: 100000, expected: 'One Hundred Thousand Rupees Only' },
    { num: 1500000, expected: 'Fifteen Lakh Rupees Only' },
    { num: 10000000, expected: 'One Crore Rupees Only' },
    { num: 25.50, expected: 'Twenty Five Rupees and Fifty Paisa Only' },
    { num: 52575320, expected: 'Five Crore Twenty Five Lakh Seventy Five Thousand Three Hundred Twenty Rupees Only' }
  ];

  for (const tc of testCases) {
    const result = amountToPakistaniWords(tc.num);
    console.log(` ${tc.num} -> "${result}"`);
    assert.strictEqual(result, tc.expected, `Number conversion failed for ${tc.num}`);
  }

  // 5. Initial Admin Setup & Authentication
  console.log('\n[TEST 5] Testing Admin User Setup & Login...');
  const initialSetupCheck = authService.checkInitialSetup();
  console.log(' Initial setup required:', initialSetupCheck.isSetupRequired);

  let loginToken = null;
  if (initialSetupCheck.isSetupRequired) {
    const setupRes = authService.setupInitialAdmin({
      username: 'admin',
      password: 'MasterPassword123!',
      fullName: 'Master Administrator'
    });
    assert(setupRes.success, 'Initial setup must succeed');
    console.log(' Created Master Admin user:', setupRes.user.username);
    loginToken = setupRes.token;
  } else {
    const loginRes = authService.login({
      username: 'admin',
      password: 'MasterPassword123!'
    });
    assert(loginRes.success, 'Login must succeed');
    console.log(' Logged in Admin user:', loginRes.user.username);
    loginToken = loginRes.token;
  }

  // 6. Cheque Leaf Validation & Direct Printing Simulation
  console.log('\n[TEST 6] Testing Cheque Leaf Creation & Print Pipeline...');
  const bopAccount = loadedAccounts.find(a => a.account_number.includes('BPUN'));
  const testChequeNumber = '99001122';

  // Check duplicate validation
  const dupCheck1 = chequeService.validateChequeNumber(bopAccount.id, testChequeNumber);
  assert.strictEqual(dupCheck1.isDuplicate, false, 'Cheque number should be unique initially');

  const daldaSupplier = loadedSuppliers.find(s => s.name.includes('Dalda'));
  const savedCheque = chequeService.saveChequeRecord({
    account_id: bopAccount.id,
    cheque_number: testChequeNumber,
    cheque_date: new Date().toISOString().split('T')[0],
    payment_type: 'Party',
    payee_name: 'Dalda Foods Limited',
    supplier_id: daldaSupplier ? daldaSupplier.id : null,
    amount_paisa: 125000000,
    amount_in_words: 'Twelve Lakh Fifty Thousand Rupees Only',
    description: 'Bulk Ghee procurement for wholesale distribution',
    remarks: 'Pre-printed leaf verification test',
    status: 'Pending'
  });

  assert(savedCheque && savedCheque.id, 'Cheque record must be saved in SQLite');
  console.log(` Saved test cheque ID #${savedCheque.id}, Leaf #${savedCheque.cheque_number}`);

  // Simulate physical print execution
  const printRes = await printService.printCheque(savedCheque.id, false, null);
  console.log(' Physical Print Pipeline Simulation Result:', printRes.success ? 'SUCCESS (Raw coordinates formatted)' : printRes.error);
  assert(printRes.success !== undefined, 'Print result must return status');

  // Verify status is now Issued
  const updatedCheque = chequeService.getChequeById(savedCheque.id);
  console.log(` Cheque status after print: ${updatedCheque.status}`);
  assert.strictEqual(updatedCheque.status, 'Issued', 'Cheque status should be Issued after print');

  // Check duplicate validation triggers now
  const dupCheck2 = chequeService.validateChequeNumber(bopAccount.id, testChequeNumber);
  assert.strictEqual(dupCheck2.isDuplicate, true, 'Cheque number must now be detected as duplicate');
  console.log(' Duplicate prevention verified for account and cheque leaf number');

  // Verify automatic system-generated number when cheque_number is blank
  const autoCheque = chequeService.saveChequeRecord({
    account_id: bopAccount.id,
    cheque_number: '',
    cheque_date: new Date().toISOString().split('T')[0],
    payment_type: 'Cash',
    payee_name: 'Cash',
    amount_paisa: 5000000,
    amount_in_words: 'Fifty Thousand Rupees Only',
    status: 'Pending'
  });
  assert(autoCheque && /^CHQ-\d{4,}$/.test(autoCheque.cheque_number), 'Auto-generated Ref # must follow CHQ-xxxx format');
  console.log(` Auto-generated Ref # verified: ${autoCheque.cheque_number}`);

  // 7. Dashboard Aggregation & Monthly/Bank Analytics
  console.log('\n[TEST 7] Testing Dashboard SQLite Analytics Queries...');
  const dashboardStats = dashboardService.getDashboardStats();
  console.log(' Total Valid Cheques Issued:', dashboardStats.totalIssuedCount);
  console.log(' Total Paisa Disbursed:', dashboardStats.totalIssuedPaisa);
  console.log(' Monthly Analytics Groups:', dashboardStats.monthlyAnalytics.length);
  console.log(' Bank Distribution Groups:', dashboardStats.bankDistribution.length);
  assert(dashboardStats.totalIssuedCount > 0, 'Total issued count must be > 0');
  assert(Array.isArray(dashboardStats.monthlyAnalytics), 'Monthly analytics must be an array');
  assert(Array.isArray(dashboardStats.bankDistribution), 'Bank distribution must be an array');

  // 8. Safe Online SQLite Backup & Delete Test
  console.log('\n[TEST 8] Testing SQLite Backup, History & Delete...');
  const backupRes = await backupService.createBackup('Manual');
  assert(backupRes.success, 'Backup creation must succeed');
  console.log(` Backup created: ${backupRes.filename} (${backupRes.fileSize} bytes)`);

  const history = backupService.getBackupHistory();
  assert(history.length > 0, 'Backup history must not be empty');
  const latestBackup = history[0];
  console.log(` Latest backup in ledger: ${latestBackup.filename}, Type: ${latestBackup.backup_type}`);

  // Test Delete Backup
  const deleteRes = backupService.deleteBackup(latestBackup.id);
  assert(deleteRes.success, 'Delete backup must succeed');
  console.log(` Deleted backup #${latestBackup.id} from disk and ledger`);

  // 9. Test Template Background Leaf Image & Opacity Persistence
  console.log('\n[TEST 9] Testing Template Leaf Picture & Opacity Persistence...');
  const tpl = templateService.getTemplateByAccount(bopAccount.id);
  assert(tpl, 'BOP template must exist');
  console.log(` Loaded template for account #${bopAccount.id}: "${tpl.name}"`);

  const sampleLeafDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP...mockLeafImage...';
  const updatedTpl = templateService.saveTemplate({
    ...tpl,
    background_image: sampleLeafDataUrl,
    background_opacity: 0.90
  });

  assert(updatedTpl, 'Updated template must be returned');
  assert.strictEqual(updatedTpl.background_image, sampleLeafDataUrl, 'Background leaf data URL must match');
  assert.strictEqual(updatedTpl.background_opacity, 0.90, 'Background opacity must match');
  console.log(' Verified background_image and background_opacity persisted correctly in SQLite!');

  // 10. Test Delete Template
  console.log('\n[TEST 10] Testing Template Deletion...');
  const newTpl = templateService.saveTemplate({
    account_id: bopAccount.id,
    name: 'Temporary Cheque Template To Delete',
    width_mm: 195,
    height_mm: 90,
    date_x: 144,
    date_y: 11,
    payee_x: 32,
    payee_y: 24,
    amount_words_x: 40,
    amount_words_y: 35,
    amount_digits_x: 144,
    amount_digits_y: 42
  });
  assert(newTpl && newTpl.id, 'New template should be created');
  const delTplRes = templateService.deleteTemplate(newTpl.id);
  assert(delTplRes.success, 'Template deletion must succeed');
  console.log(` Successfully deleted template #${newTpl.id}`);

  console.log('\n====================================================');
  console.log('ALL VERIFICATION TESTS COMPLETED WITH 100% SUCCESS!');
  console.log('====================================================');

  closeDatabase();
}

runTests().catch(err => {
  console.error('\n[FATAL TEST FAILURE]:', err);
  process.exit(1);
});

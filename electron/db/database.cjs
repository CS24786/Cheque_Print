const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { app } = require('electron');
const { CREATE_TABLES_SQL } = require('./schema.cjs');

let dbInstance = null;
let dbFilePath = null;

function getDatabasePath() {
  if (dbFilePath) return dbFilePath;

  // Store in userData directory or workspace during dev
  const baseDir = app ? app.getPath('userData') : path.join(process.cwd(), 'data');
  const dbDir = path.join(baseDir, 'database');

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  dbFilePath = path.join(dbDir, 'cheque_management.db');
  return dbFilePath;
}

function initDatabase() {
  if (dbInstance) return dbInstance;

  const dbPath = getDatabasePath();
  console.log('[Database] Initializing SQLite database at:', dbPath);

  dbInstance = new Database(dbPath, {
    verbose: process.env.NODE_ENV === 'development' ? console.log : null,
    fileMustExist: false
  });

  // Enable WAL mode and foreign keys
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');
  dbInstance.pragma('synchronous = NORMAL');

  // Execute schema definitions
  dbInstance.exec(CREATE_TABLES_SQL);

  // Safe migration for cheque_templates new columns
  try {
    const tableInfo = dbInstance.prepare("PRAGMA table_info(cheque_templates)").all();
    const hasBgImage = tableInfo.some(c => c.name === 'background_image');
    if (!hasBgImage) {
      dbInstance.exec("ALTER TABLE cheque_templates ADD COLUMN background_image TEXT;");
    }
    const hasBgOpacity = tableInfo.some(c => c.name === 'background_opacity');
    if (!hasBgOpacity) {
      dbInstance.exec("ALTER TABLE cheque_templates ADD COLUMN background_opacity REAL DEFAULT 0.85;");
    }
    const hasDateBoxWidth = tableInfo.some(c => c.name === 'date_box_width');
    if (!hasDateBoxWidth) {
      dbInstance.exec("ALTER TABLE cheque_templates ADD COLUMN date_box_width REAL DEFAULT 5.15;");
    }
  } catch (err) {
    console.warn('[Database] Migration warning for cheque_templates:', err.message);
  }

  // Seed default initial settings ONLY (No banks or suppliers by default - start at 0)
  seedInitialSettings(dbInstance);

  return dbInstance;
}

function seedInitialSettings(db) {
  const now = new Date().toISOString();

  // Initial App Settings only (clean zero-data start)
  const checkSettings = db.prepare('SELECT COUNT(*) as count FROM app_settings');
  if (checkSettings.get().count === 0) {
    const insertSetting = db.prepare(`
      INSERT INTO app_settings (key, value, created_at, updated_at)
      VALUES (@key, @value, @created_at, @updated_at)
    `);

    const defaultSettings = [
      { key: 'currency_code', value: 'PKR' },
      { key: 'currency_symbol', value: 'Rs.' },
      { key: 'date_format', value: 'DD-MM-YYYY' },
      { key: 'auto_backup_on_exit', value: 'true' },
      { key: 'backup_retention_days', value: '30' },
      { key: 'default_printer', value: '' },
      { key: 'silent_print', value: 'false' },
      { key: 'business_name', value: 'Al-Madina Traders Wholesale Distribution' },
      { key: 'github_repo', value: 'CS24786/Cheque_Print' },
      { key: 'app_version', value: '1.1.0' }
    ];

    const insertSettingsTx = db.transaction(() => {
      for (const s of defaultSettings) {
        insertSetting.run({ ...s, created_at: now, updated_at: now });
      }
    });

    insertSettingsTx();
  }
}

/**
 * Loads realistic Pakistani distributor sample data on user demand from Settings.
 * Includes The Bank of Punjab (BOP Taqwa Islamic) from actual physical cheque leaf reference,
 * Bank Alfalah, Meezan Bank, Allied Bank, wholesale suppliers, and historical cheques.
 */
function loadSampleFmcgData(db = getDatabase()) {
  const now = new Date().toISOString();

  const insertBank = db.prepare(`
    INSERT INTO banks (name, code, is_active, created_at, updated_at)
    VALUES (@name, @code, 1, @created_at, @updated_at)
  `);

  const insertAccount = db.prepare(`
    INSERT INTO bank_accounts (bank_id, account_title, account_number, branch_name, branch_code, self_payee_text, is_active, created_at, updated_at)
    VALUES (@bank_id, @account_title, @account_number, @branch_name, @branch_code, @self_payee_text, 1, @created_at, @updated_at)
  `);

  const insertTemplate = db.prepare(`
    INSERT INTO cheque_templates (
      account_id, name, width_mm, height_mm, orientation,
      date_x, date_y, date_letter_spacing, date_font_size, date_format,
      payee_x, payee_y, payee_font_size, payee_max_width,
      amount_words_x, amount_words_y, amount_words_line2_x, amount_words_line2_y,
      amount_words_font_size, amount_words_max_width,
      amount_digits_x, amount_digits_y, amount_digits_font_size,
      font_family, print_scale, offset_x_mm, offset_y_mm,
      is_ac_payee_enabled, ac_payee_x, ac_payee_y,
      is_bearer_strike_enabled, bearer_strike_x, bearer_strike_y,
      is_default, created_at, updated_at
    ) VALUES (
      @account_id, @name, @width_mm, @height_mm, @orientation,
      @date_x, @date_y, @date_letter_spacing, @date_font_size, @date_format,
      @payee_x, @payee_y, @payee_font_size, @payee_max_width,
      @amount_words_x, @amount_words_y, @amount_words_line2_x, @amount_words_line2_y,
      @amount_words_font_size, @amount_words_max_width,
      @amount_digits_x, @amount_digits_y, @amount_digits_font_size,
      @font_family, @print_scale, @offset_x_mm, @offset_y_mm,
      @is_ac_payee_enabled, @ac_payee_x, @ac_payee_y,
      @is_bearer_strike_enabled, @bearer_strike_x, @bearer_strike_y,
      1, @created_at, @updated_at
    )
  `);

  const insertSupplier = db.prepare(`
    INSERT INTO suppliers (name, contact_person, phone, address, is_active, created_at, updated_at)
    VALUES (@name, @contact_person, @phone, @address, 1, @created_at, @updated_at)
  `);

  const insertCheque = db.prepare(`
    INSERT INTO cheques (
      account_id, cheque_number, cheque_date, payment_type, payee_name, supplier_id,
      amount_paisa, amount_in_words, description, remarks, status, template_id, created_at, updated_at
    ) VALUES (
      @account_id, @cheque_number, @cheque_date, @payment_type, @payee_name, @supplier_id,
      @amount_paisa, @amount_in_words, @description, @remarks, @status, @template_id, @created_at, @updated_at
    )
  `);

  const tx = db.transaction(() => {
    // 1. Bank of Punjab (BOP - From physical cheque photograph reference)
    const bop = insertBank.run({ name: 'The Bank of Punjab', code: 'BOP', created_at: now, updated_at: now });
    const bopAcc = insertAccount.run({
      bank_id: bop.lastInsertRowid,
      account_title: 'TALHA NAWAZ AND MUHAMMAD NAWAZ',
      account_number: 'PK37 BPUN 5530 3242 3930 0016',
      branch_name: 'Chak Jhumra (IBW0133)',
      branch_code: '0133',
      self_payee_text: 'TALHA NAWAZ AND MUHAMMAD NAWAZ',
      created_at: now,
      updated_at: now
    });
    insertTemplate.run({
      account_id: bopAcc.lastInsertRowid,
      name: 'BOP Taqwa Islamic Banking Cheque Leaf',
      width_mm: 195.0,
      height_mm: 90.0,
      orientation: 'landscape',
      date_x: 132.0,
      date_y: 16.0,
      date_letter_spacing: 3.5,
      date_font_size: 13.0,
      date_format: 'DD-MM-YYYY',
      payee_x: 32.0,
      payee_y: 24.5,
      payee_font_size: 13.5,
      payee_max_width: 135.0,
      amount_words_x: 40.0,
      amount_words_y: 35.0,
      amount_words_line2_x: 20.0,
      amount_words_line2_y: 43.0,
      amount_words_font_size: 12.5,
      amount_words_max_width: 145.0,
      amount_digits_x: 144.0,
      amount_digits_y: 42.0,
      amount_digits_font_size: 14.5,
      font_family: 'Arial',
      print_scale: 1.0,
      offset_x_mm: 0.0,
      offset_y_mm: 0.0,
      is_ac_payee_enabled: 0,
      ac_payee_x: 14.0,
      ac_payee_y: 9.0,
      is_bearer_strike_enabled: 0,
      bearer_strike_x: 175.0,
      bearer_strike_y: 24.5,
      created_at: now,
      updated_at: now
    });

    // 2. Bank Alfalah
    const bafl = insertBank.run({ name: 'Bank Alfalah', code: 'BAFL', created_at: now, updated_at: now });
    const baflAcc = insertAccount.run({
      bank_id: bafl.lastInsertRowid,
      account_title: 'Al-Madina Traders Main A/C',
      account_number: '5501-1002345678',
      branch_name: 'Grain Market Branch',
      branch_code: '0124',
      self_payee_text: 'Al-Madina Traders',
      created_at: now,
      updated_at: now
    });
    insertTemplate.run({
      account_id: baflAcc.lastInsertRowid,
      name: 'Bank Alfalah Standard Cheque Leaf',
      width_mm: 202.0,
      height_mm: 92.0,
      orientation: 'landscape',
      date_x: 154.0,
      date_y: 11.5,
      date_letter_spacing: 3.2,
      date_font_size: 13.0,
      date_format: 'DD-MM-YYYY',
      payee_x: 34.0,
      payee_y: 25.5,
      payee_font_size: 13.5,
      payee_max_width: 140.0,
      amount_words_x: 42.0,
      amount_words_y: 35.5,
      amount_words_line2_x: 20.0,
      amount_words_line2_y: 43.5,
      amount_words_font_size: 12.5,
      amount_words_max_width: 146.0,
      amount_digits_x: 147.0,
      amount_digits_y: 42.0,
      amount_digits_font_size: 14.5,
      font_family: 'Arial',
      print_scale: 1.0,
      offset_x_mm: 0.0,
      offset_y_mm: 0.0,
      is_ac_payee_enabled: 0,
      ac_payee_x: 15.0,
      ac_payee_y: 9.0,
      is_bearer_strike_enabled: 0,
      bearer_strike_x: 184.0,
      bearer_strike_y: 25.5,
      created_at: now,
      updated_at: now
    });

    // 3. Meezan Bank
    const mezn = insertBank.run({ name: 'Meezan Bank', code: 'MEZN', created_at: now, updated_at: now });
    const meznAcc = insertAccount.run({
      bank_id: mezn.lastInsertRowid,
      account_title: 'Al-Madina Wholesale Distribution',
      account_number: '0101-0105829182',
      branch_name: 'Islamic Banking Islamic Hub',
      branch_code: '0512',
      self_payee_text: 'Al-Madina Wholesale Distribution',
      created_at: now,
      updated_at: now
    });
    insertTemplate.run({
      account_id: meznAcc.lastInsertRowid,
      name: 'Meezan Bank Standard Cheque Leaf',
      width_mm: 204.0,
      height_mm: 92.0,
      orientation: 'landscape',
      date_x: 155.0,
      date_y: 12.0,
      date_letter_spacing: 3.2,
      date_font_size: 13.0,
      date_format: 'DD-MM-YYYY',
      payee_x: 35.0,
      payee_y: 26.0,
      payee_font_size: 13.5,
      payee_max_width: 142.0,
      amount_words_x: 43.0,
      amount_words_y: 36.0,
      amount_words_line2_x: 21.0,
      amount_words_line2_y: 44.0,
      amount_words_font_size: 12.5,
      amount_words_max_width: 148.0,
      amount_digits_x: 148.0,
      amount_digits_y: 42.5,
      amount_digits_font_size: 14.5,
      font_family: 'Arial',
      print_scale: 1.0,
      offset_x_mm: 0.0,
      offset_y_mm: 0.0,
      is_ac_payee_enabled: 0,
      ac_payee_x: 15.0,
      ac_payee_y: 9.0,
      is_bearer_strike_enabled: 0,
      bearer_strike_x: 185.0,
      bearer_strike_y: 26.0,
      created_at: now,
      updated_at: now
    });

    // 4. Allied Bank
    const abl = insertBank.run({ name: 'Allied Bank', code: 'ABL', created_at: now, updated_at: now });
    const ablAcc = insertAccount.run({
      bank_id: abl.lastInsertRowid,
      account_title: 'Al-Madina Traders Operations',
      account_number: '0010-0239485721',
      branch_name: 'Wholesale Market Branch',
      branch_code: '0342',
      self_payee_text: 'Al-Madina Traders',
      created_at: now,
      updated_at: now
    });
    insertTemplate.run({
      account_id: ablAcc.lastInsertRowid,
      name: 'Allied Bank Standard Cheque Leaf',
      width_mm: 200.0,
      height_mm: 90.0,
      orientation: 'landscape',
      date_x: 152.0,
      date_y: 11.0,
      date_letter_spacing: 3.0,
      date_font_size: 13.0,
      date_format: 'DD-MM-YYYY',
      payee_x: 32.0,
      payee_y: 24.5,
      payee_font_size: 13.5,
      payee_max_width: 140.0,
      amount_words_x: 40.0,
      amount_words_y: 35.0,
      amount_words_line2_x: 20.0,
      amount_words_line2_y: 43.0,
      amount_words_font_size: 12.5,
      amount_words_max_width: 145.0,
      amount_digits_x: 145.0,
      amount_digits_y: 41.5,
      amount_digits_font_size: 14.5,
      font_family: 'Arial',
      print_scale: 1.0,
      offset_x_mm: 0.0,
      offset_y_mm: 0.0,
      is_ac_payee_enabled: 0,
      ac_payee_x: 15.0,
      ac_payee_y: 9.0,
      is_bearer_strike_enabled: 0,
      bearer_strike_x: 182.0,
      bearer_strike_y: 24.5,
      created_at: now,
      updated_at: now
    });

    // 5. Wholesale Suppliers
    const s1 = insertSupplier.run({ name: 'Dalda Foods Limited', contact_person: 'Mr. Tariq Mehmood', phone: '021-35687410', address: 'Plot 7, Sector 15, Korangi Industrial Area, Karachi', created_at: now, updated_at: now });
    const s2 = insertSupplier.run({ name: 'Mehran Foods & Spices Pvt Ltd', contact_person: 'Haji Aslam', phone: '021-35061234', address: 'S.I.T.E Industrial Area, Karachi', created_at: now, updated_at: now });
    const s3 = insertSupplier.run({ name: 'National Foods Limited', contact_person: 'Sheikh Rizwan', phone: '042-35889900', address: 'Gulberg III, Lahore', created_at: now, updated_at: now });
    const s4 = insertSupplier.run({ name: 'Kisan Ghee Industries', contact_person: 'Malik Farooq', phone: '041-8765432', address: 'Sargodha Road, Faisalabad', created_at: now, updated_at: now });
    const s5 = insertSupplier.run({ name: 'Tapal Tea Private Limited', contact_person: 'Mr. Imran Siddiqui', phone: '021-35071111', address: 'Korangi Creek, Karachi', created_at: now, updated_at: now });
    const s6 = insertSupplier.run({ name: 'Vital Tea (Eastern Products)', contact_person: 'Chaudhry Nadeem', phone: '068-5872100', address: 'Haroonabad Road, Rahim Yar Khan', created_at: now, updated_at: now });
    const s7 = insertSupplier.run({ name: 'Al-Karam Flour Mills', contact_person: 'Hafiz Zubair', phone: '051-4433221', address: 'I-9 Industrial Area, Islamabad', created_at: now, updated_at: now });
    const s8 = insertSupplier.run({ name: 'Mughal Rice Mills & Processing', contact_person: 'Mian Shahid Mughal', phone: '055-3859012', address: 'Kamoke, GT Road, Gujranwala', created_at: now, updated_at: now });

    // 6. Sample Cheques across multiple recent months for rich dashboard analytics
    const sampleCheques = [
      {
        account_id: bopAcc.lastInsertRowid,
        cheque_number: '8056728111',
        cheque_date: '2026-11-20',
        payment_type: 'Party',
        payee_name: 'Dalda Foods Limited',
        supplier_id: s1.lastInsertRowid,
        amount_paisa: 27500000,
        amount_in_words: 'Two Hundred Seventy Five Thousand Rupees Only',
        description: 'Payment for 500 cartons Dalda Cooking Oil Inv #4410',
        remarks: 'Direct bank leaf Chak Jhumra',
        status: 'Issued'
      },
      {
        account_id: bopAcc.lastInsertRowid,
        cheque_number: '8056728112',
        cheque_date: '2026-11-24',
        payment_type: 'Party',
        payee_name: 'National Foods Limited',
        supplier_id: s3.lastInsertRowid,
        amount_paisa: 18500000,
        amount_in_words: 'One Lakh Eighty Five Thousand Rupees Only',
        description: 'Monthly spices batch delivery',
        remarks: 'Order Ref NF-992',
        status: 'Issued'
      },
      {
        account_id: baflAcc.lastInsertRowid,
        cheque_number: '55010021',
        cheque_date: '2026-11-10',
        payment_type: 'Party',
        payee_name: 'Kisan Ghee Industries',
        supplier_id: s4.lastInsertRowid,
        amount_paisa: 35000000,
        amount_in_words: 'Three Lakh Fifty Thousand Rupees Only',
        description: 'Bulk Vanaspati supply dispatch',
        remarks: 'Handed over to representative',
        status: 'Cleared'
      },
      {
        account_id: baflAcc.lastInsertRowid,
        cheque_number: '55010022',
        cheque_date: '2026-10-15',
        payment_type: 'Party',
        payee_name: 'Tapal Tea Private Limited',
        supplier_id: s5.lastInsertRowid,
        amount_paisa: 42000000,
        amount_in_words: 'Four Lakh Twenty Thousand Rupees Only',
        description: 'Danedar Tea cartons supply',
        remarks: 'Cleared in statement',
        status: 'Cleared'
      },
      {
        account_id: meznAcc.lastInsertRowid,
        cheque_number: '01018890',
        cheque_date: '2026-10-28',
        payment_type: 'Party',
        payee_name: 'Mughal Rice Mills & Processing',
        supplier_id: s8.lastInsertRowid,
        amount_paisa: 65000000,
        amount_in_words: 'Six Lakh Fifty Thousand Rupees Only',
        description: 'Super Basmati Rice 200 bags',
        remarks: 'Direct warehouse delivery',
        status: 'Cleared'
      },
      {
        account_id: meznAcc.lastInsertRowid,
        cheque_number: '01018891',
        cheque_date: '2026-09-18',
        payment_type: 'Party',
        payee_name: 'Al-Karam Flour Mills',
        supplier_id: s7.lastInsertRowid,
        amount_paisa: 52000000,
        amount_in_words: 'Five Lakh Twenty Thousand Rupees Only',
        description: 'Fine Maida & Wheat Flour 300 bags',
        remarks: 'Cleared via NIFT',
        status: 'Cleared'
      },
      {
        account_id: ablAcc.lastInsertRowid,
        cheque_number: '00109401',
        cheque_date: '2026-09-05',
        payment_type: 'Party',
        payee_name: 'Vital Tea (Eastern Products)',
        supplier_id: s6.lastInsertRowid,
        amount_paisa: 28000000,
        amount_in_words: 'Two Lakh Eighty Thousand Rupees Only',
        description: 'Tea leaves distribution stock',
        remarks: 'Cleared in bank statement',
        status: 'Cleared'
      },
      {
        account_id: bopAcc.lastInsertRowid,
        cheque_number: '8056728113',
        cheque_date: '2026-11-28',
        payment_type: 'Self',
        payee_name: 'TALHA NAWAZ AND MUHAMMAD NAWAZ',
        supplier_id: null,
        amount_paisa: 15000000,
        amount_in_words: 'One Lakh Fifty Thousand Rupees Only',
        description: 'Wholesale petty cash replenishment',
        remarks: 'Cash counter withdrawal',
        status: 'Issued'
      }
    ];

    for (const c of sampleCheques) {
      insertCheque.run({
        ...c,
        template_id: null,
        created_at: new Date(c.cheque_date + 'T10:00:00.000Z').toISOString(),
        updated_at: new Date(c.cheque_date + 'T10:00:00.000Z').toISOString()
      });
    }
  });

  tx();
  return { success: true, message: 'Sample Distribution data loaded successfully.' };
}

/**
 * Resets database back to complete zero (clears all banks, accounts, suppliers, cheques)
 */
function resetDatabaseToZero(db = getDatabase()) {
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM cheque_print_attempts').run();
    db.prepare('DELETE FROM cheque_status_history').run();
    db.prepare('DELETE FROM cheques').run();
    db.prepare('DELETE FROM cheque_templates').run();
    db.prepare('DELETE FROM bank_accounts').run();
    db.prepare('DELETE FROM banks').run();
    db.prepare('DELETE FROM suppliers').run();
  });

  tx();
  return { success: true, message: 'Database reset to zero data successfully.' };
}

function getDatabase() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

function closeDatabase() {
  if (dbInstance) {
    try {
      console.log('[Database] Closing SQLite database cleanly...');
      dbInstance.close();
      dbInstance = null;
    } catch (err) {
      console.error('[Database] Error closing database:', err);
    }
  }
}

module.exports = {
  getDatabase,
  initDatabase,
  closeDatabase,
  getDatabasePath,
  loadSampleFmcgData,
  resetDatabaseToZero
};

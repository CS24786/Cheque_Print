const { getDatabase } = require('../db/database.cjs');

function getBanks() {
  const db = getDatabase();
  const banks = db.prepare(`
    SELECT b.*, COUNT(a.id) as account_count
    FROM banks b
    LEFT JOIN bank_accounts a ON b.id = a.bank_id AND a.is_active = 1
    WHERE b.is_active = 1
    GROUP BY b.id
    ORDER BY b.name ASC
  `).all();
  return banks;
}

function getAllBanks() {
  const db = getDatabase();
  return db.prepare('SELECT * FROM banks ORDER BY name ASC').all();
}

function addBank({ name, code }) {
  if (!name || !name.trim()) {
    throw new Error('Bank name is required.');
  }

  const db = getDatabase();
  const trimmedName = name.trim();

  const existing = db.prepare('SELECT id FROM banks WHERE LOWER(name) = LOWER(?)').get(trimmedName);
  if (existing) {
    throw new Error('A bank with this name already exists.');
  }

  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO banks (name, code, is_active, created_at, updated_at)
    VALUES (?, ?, 1, ?, ?)
  `);

  const result = stmt.run(trimmedName, code?.trim() || null, now, now);
  return db.prepare('SELECT * FROM banks WHERE id = ?').get(result.lastInsertRowid);
}

function getAccounts(bankId = null) {
  const db = getDatabase();
  let query = `
    SELECT 
      a.*, 
      b.name as bank_name, 
      b.code as bank_code,
      t.id as default_template_id,
      t.name as template_name
    FROM bank_accounts a
    JOIN banks b ON a.bank_id = b.id
    LEFT JOIN cheque_templates t ON a.id = t.account_id AND t.is_default = 1
    WHERE a.is_active = 1
  `;

  const params = [];
  if (bankId) {
    query += ' AND a.bank_id = ?';
    params.push(bankId);
  }

  query += ' ORDER BY b.name ASC, a.account_title ASC';

  return db.prepare(query).all(...params);
}

function getAllAccounts() {
  const db = getDatabase();
  return db.prepare(`
    SELECT a.*, b.name as bank_name
    FROM bank_accounts a
    JOIN banks b ON a.bank_id = b.id
    ORDER BY b.name ASC, a.account_title ASC
  `).all();
}

function addAccount({ bank_id, account_title, account_number, branch_name, branch_code, self_payee_text }) {
  if (!bank_id) throw new Error('Bank selection is required.');
  if (!account_title?.trim()) throw new Error('Account title is required.');
  if (!account_number?.trim()) throw new Error('Account number is required.');

  const db = getDatabase();
  const now = new Date().toISOString();

  // Check unique account number per bank
  const existing = db.prepare(`
    SELECT id FROM bank_accounts WHERE bank_id = ? AND account_number = ?
  `).get(bank_id, account_number.trim());

  if (existing) {
    throw new Error('This account number already exists for the selected bank.');
  }

  let newAccountId = null;

  const insertAccountTx = db.transaction(() => {
    const stmt = db.prepare(`
      INSERT INTO bank_accounts (
        bank_id, account_title, account_number, branch_name, branch_code, self_payee_text, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    const result = stmt.run(
      bank_id,
      account_title.trim(),
      account_number.trim(),
      branch_name?.trim() || null,
      branch_code?.trim() || null,
      self_payee_text?.trim() || account_title.trim(),
      now,
      now
    );

    newAccountId = result.lastInsertRowid;

    // Create a default cheque template for this account automatically
    const bank = db.prepare('SELECT name FROM banks WHERE id = ?').get(bank_id);
    const templateName = `${bank?.name || 'Bank'} Default Cheque Template`;

    db.prepare(`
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
        ?, ?, 200.0, 90.0, 'landscape',
        152.0, 11.5, 3.0, 13.0, 'DD-MM-YYYY',
        34.0, 25.0, 13.5, 140.0,
        42.0, 35.5, 20.0, 43.5,
        12.5, 146.0,
        146.0, 42.0, 14.5,
        'Arial', 1.0, 0.0, 0.0,
        0, 15.0, 9.0,
        0, 184.0, 25.0,
        1, ?, ?
      )
    `).run(newAccountId, templateName, now, now);
  });

  insertAccountTx();

  return db.prepare(`
    SELECT a.*, b.name as bank_name, b.code as bank_code
    FROM bank_accounts a
    JOIN banks b ON a.bank_id = b.id
    WHERE a.id = ?
  `).get(newAccountId);
}

function updateAccount(id, { account_title, account_number, branch_name, branch_code, self_payee_text }) {
  const db = getDatabase();
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE bank_accounts
    SET account_title = ?, account_number = ?, branch_name = ?, branch_code = ?, self_payee_text = ?, updated_at = ?
    WHERE id = ?
  `).run(
    account_title.trim(),
    account_number.trim(),
    branch_name?.trim() || null,
    branch_code?.trim() || null,
    self_payee_text?.trim() || null,
    now,
    id
  );

  return db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(id);
}

function toggleAccountStatus(id) {
  const db = getDatabase();
  const acc = db.prepare('SELECT is_active FROM bank_accounts WHERE id = ?').get(id);
  if (!acc) throw new Error('Account not found.');

  const newStatus = acc.is_active === 1 ? 0 : 1;
  const now = new Date().toISOString();

  db.prepare('UPDATE bank_accounts SET is_active = ?, updated_at = ? WHERE id = ?')
    .run(newStatus, now, id);

  return { success: true, is_active: newStatus };
}

function deleteAccount(id) {
  const db = getDatabase();
  const chequesCount = db.prepare('SELECT COUNT(*) as cnt FROM cheques WHERE account_id = ?').get(id).cnt;
  if (chequesCount > 0) {
    throw new Error(`Cannot delete bank account with ${chequesCount} recorded cheques. Deactivate it instead.`);
  }

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM cheque_templates WHERE account_id = ?').run(id);
    db.prepare('DELETE FROM bank_accounts WHERE id = ?').run(id);
  });

  tx();
  return { success: true };
}

module.exports = {
  getBanks,
  getAllBanks,
  addBank,
  getAccounts,
  getAllAccounts,
  addAccount,
  updateAccount,
  toggleAccountStatus,
  deleteAccount
};

const { getDatabase } = require('../db/database.cjs');

function validateChequeNumber(accountId, chequeNumber, excludeChequeId = null) {
  if (!accountId || !chequeNumber) return { isDuplicate: false };

  const db = getDatabase();
  let query = 'SELECT id, cheque_number, status, cheque_date, payee_name FROM cheques WHERE account_id = ? AND cheque_number = ?';
  const params = [accountId, chequeNumber.trim()];

  if (excludeChequeId) {
    query += ' AND id != ?';
    params.push(excludeChequeId);
  }

  const existing = db.prepare(query).get(...params);
  return {
    isDuplicate: !!existing,
    existingCheque: existing || null
  };
}

function getCheques(filters = {}) {
  const db = getDatabase();
  let query = `
    SELECT 
      c.*,
      a.account_title,
      a.account_number,
      b.name as bank_name,
      b.code as bank_code,
      s.name as supplier_name,
      (SELECT COUNT(*) FROM cheque_print_attempts WHERE cheque_id = c.id) as print_count
    FROM cheques c
    JOIN bank_accounts a ON c.account_id = a.id
    JOIN banks b ON a.bank_id = b.id
    LEFT JOIN suppliers s ON c.supplier_id = s.id
    WHERE 1=1
  `;

  const params = [];

  if (filters.search && filters.search.trim()) {
    const s = `%${filters.search.trim()}%`;
    query += ' AND (c.cheque_number LIKE ? OR c.payee_name LIKE ? OR s.name LIKE ? OR c.description LIKE ?)';
    params.push(s, s, s, s);
  }

  if (filters.bank_id) {
    query += ' AND a.bank_id = ?';
    params.push(filters.bank_id);
  }

  if (filters.account_id) {
    query += ' AND c.account_id = ?';
    params.push(filters.account_id);
  }

  if (filters.payment_type) {
    query += ' AND c.payment_type = ?';
    params.push(filters.payment_type);
  }

  if (filters.status) {
    query += ' AND c.status = ?';
    params.push(filters.status);
  }

  if (filters.start_date) {
    query += ' AND c.cheque_date >= ?';
    params.push(filters.start_date);
  }

  if (filters.end_date) {
    query += ' AND c.cheque_date <= ?';
    params.push(filters.end_date);
  }

  query += ' ORDER BY c.cheque_date DESC, c.id DESC';

  return db.prepare(query).all(...params);
}

function getChequeById(id) {
  const db = getDatabase();
  const cheque = db.prepare(`
    SELECT 
      c.*,
      a.account_title,
      a.account_number,
      a.branch_name,
      a.branch_code,
      b.name as bank_name,
      b.code as bank_code,
      s.name as supplier_name,
      s.contact_person as supplier_contact,
      s.phone as supplier_phone,
      t.name as template_name
    FROM cheques c
    JOIN bank_accounts a ON c.account_id = a.id
    JOIN banks b ON a.bank_id = b.id
    LEFT JOIN suppliers s ON c.supplier_id = s.id
    LEFT JOIN cheque_templates t ON c.template_id = t.id
    WHERE c.id = ?
  `).get(id);

  if (!cheque) return null;

  const printAttempts = db.prepare(`
    SELECT * FROM cheque_print_attempts WHERE cheque_id = ? ORDER BY created_at DESC
  `).all(id);

  const statusHistory = db.prepare(`
    SELECT * FROM cheque_status_history WHERE cheque_id = ? ORDER BY created_at DESC
  `).all(id);

  return {
    ...cheque,
    printAttempts,
    statusHistory
  };
}

function saveChequeRecord(chequeData) {
  const db = getDatabase();
  const now = new Date().toISOString();

  // If cheque number is not provided, auto-generate sequential or next number
  let finalChequeNumber = (chequeData.cheque_number || '').trim();
  if (!finalChequeNumber) {
    const last = db.prepare('SELECT cheque_number FROM cheques WHERE account_id = ? ORDER BY id DESC LIMIT 1').get(chequeData.account_id);
    if (last && /^\d+$/.test(last.cheque_number)) {
      try {
        finalChequeNumber = (BigInt(last.cheque_number) + 1n).toString();
      } catch {
        finalChequeNumber = String(Date.now()).slice(-8);
      }
    } else {
      finalChequeNumber = '100001';
    }
  }

  // Validate duplicate
  const dupCheck = validateChequeNumber(chequeData.account_id, finalChequeNumber);
  if (dupCheck.isDuplicate) {
    throw new Error(`Cheque number ${finalChequeNumber} already exists for this bank account.`);
  }

  if (!chequeData.amount_paisa || chequeData.amount_paisa <= 0) {
    throw new Error('Cheque amount must be greater than zero.');
  }

  if (!chequeData.payee_name || !chequeData.payee_name.trim()) {
    throw new Error('Payee name is required.');
  }

  let createdId = null;

  const tx = db.transaction(() => {
    const stmt = db.prepare(`
      INSERT INTO cheques (
        account_id, cheque_number, cheque_date, payment_type, payee_name, supplier_id,
        amount_paisa, amount_in_words, description, remarks, status, template_id,
        created_at, updated_at
      ) VALUES (
        @account_id, @cheque_number, @cheque_date, @payment_type, @payee_name, @supplier_id,
        @amount_paisa, @amount_in_words, @description, @remarks, @status, @template_id,
        @created_at, @updated_at
      )
    `);

    const result = stmt.run({
      account_id: chequeData.account_id,
      cheque_number: finalChequeNumber,
      cheque_date: chequeData.cheque_date,
      payment_type: chequeData.payment_type,
      payee_name: chequeData.payee_name.trim(),
      supplier_id: chequeData.supplier_id || null,
      amount_paisa: chequeData.amount_paisa,
      amount_in_words: chequeData.amount_in_words.trim(),
      description: chequeData.description?.trim() || null,
      remarks: chequeData.remarks?.trim() || null,
      status: chequeData.status || 'Pending',
      template_id: chequeData.template_id || null,
      created_at: now,
      updated_at: now
    });

    createdId = result.lastInsertRowid;

    // Record initial status in history
    db.prepare(`
      INSERT INTO cheque_status_history (
        cheque_id, from_status, to_status, reason, changed_by, created_at
      ) VALUES (?, 'None', ?, 'Initial Cheque Creation', 'Admin', ?)
    `).run(createdId, chequeData.status || 'Pending', now);
  });

  tx();

  return getChequeById(createdId);
}

function updateChequeStatus(id, newStatus, reason, changedBy = 'Admin') {
  const db = getDatabase();
  const current = db.prepare('SELECT status FROM cheques WHERE id = ?').get(id);
  if (!current) throw new Error('Cheque not found.');

  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    db.prepare('UPDATE cheques SET status = ?, updated_at = ? WHERE id = ?')
      .run(newStatus, now, id);

    db.prepare(`
      INSERT INTO cheque_status_history (
        cheque_id, from_status, to_status, reason, changed_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, current.status, newStatus, reason?.trim() || 'Status Update', changedBy, now);
  });

  tx();

  return getChequeById(id);
}

function cancelCheque(id, reason, changedBy = 'Admin') {
  if (!reason || !reason.trim()) {
    throw new Error('Cancellation reason is required.');
  }

  const db = getDatabase();
  const current = db.prepare('SELECT status FROM cheques WHERE id = ?').get(id);
  if (!current) throw new Error('Cheque not found.');

  if (current.status === 'Cancelled') {
    throw new Error('This cheque is already cancelled.');
  }

  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    db.prepare('UPDATE cheques SET status = ?, updated_at = ? WHERE id = ?')
      .run('Cancelled', now, id);

    db.prepare(`
      INSERT INTO cheque_status_history (
        cheque_id, from_status, to_status, reason, changed_by, created_at
      ) VALUES (?, ?, 'Cancelled', ?, ?, ?)
    `).run(id, current.status, reason.trim(), changedBy, now);
  });

  tx();

  return getChequeById(id);
}

function recordPrintAttempt({ cheque_id, printed_by = 'Admin', printer_name, status, error_message, is_reprint = 0, reprint_reason = null }) {
  const db = getDatabase();
  const now = new Date().toISOString();

  // Get current attempt count
  const countRow = db.prepare('SELECT COUNT(*) as count FROM cheque_print_attempts WHERE cheque_id = ?').get(cheque_id);
  const attemptNumber = (countRow?.count || 0) + 1;

  db.prepare(`
    INSERT INTO cheque_print_attempts (
      cheque_id, printed_by, printer_name, status, error_message, is_reprint, reprint_reason, attempt_number, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    cheque_id,
    printed_by,
    printer_name || null,
    status,
    error_message || null,
    is_reprint ? 1 : 0,
    reprint_reason || null,
    attemptNumber,
    now
  );

  return { success: true, attemptNumber };
}

module.exports = {
  validateChequeNumber,
  getCheques,
  getChequeById,
  saveChequeRecord,
  updateChequeStatus,
  cancelCheque,
  recordPrintAttempt
};

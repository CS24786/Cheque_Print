const { getDatabase } = require('../db/database.cjs');

function getSuppliers(includeInactive = false) {
  const db = getDatabase();
  let query = 'SELECT * FROM suppliers';
  if (!includeInactive) {
    query += ' WHERE is_active = 1';
  }
  query += ' ORDER BY name ASC';
  return db.prepare(query).all();
}

function addSupplier({ name, contact_person, phone, address }) {
  if (!name || !name.trim()) {
    throw new Error('Supplier name is required.');
  }

  const db = getDatabase();
  const trimmedName = name.trim();

  const existing = db.prepare('SELECT id FROM suppliers WHERE LOWER(name) = LOWER(?)').get(trimmedName);
  if (existing) {
    throw new Error('A supplier with this name already exists.');
  }

  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO suppliers (name, contact_person, phone, address, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, 1, ?, ?)
  `);

  const result = stmt.run(
    trimmedName,
    contact_person?.trim() || null,
    phone?.trim() || null,
    address?.trim() || null,
    now,
    now
  );

  return db.prepare('SELECT * FROM suppliers WHERE id = ?').get(result.lastInsertRowid);
}

function updateSupplier(id, { name, contact_person, phone, address }) {
  if (!name || !name.trim()) {
    throw new Error('Supplier name is required.');
  }

  const db = getDatabase();
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE suppliers
    SET name = ?, contact_person = ?, phone = ?, address = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name.trim(),
    contact_person?.trim() || null,
    phone?.trim() || null,
    address?.trim() || null,
    now,
    id
  );

  return db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
}

function toggleSupplierStatus(id) {
  const db = getDatabase();
  const sup = db.prepare('SELECT is_active FROM suppliers WHERE id = ?').get(id);
  if (!sup) throw new Error('Supplier not found.');

  const newStatus = sup.is_active === 1 ? 0 : 1;
  const now = new Date().toISOString();

  db.prepare('UPDATE suppliers SET is_active = ?, updated_at = ? WHERE id = ?')
    .run(newStatus, now, id);

  return { success: true, is_active: newStatus };
}

function deleteSupplier(id) {
  const db = getDatabase();
  const chequesCount = db.prepare('SELECT COUNT(*) as cnt FROM cheques WHERE supplier_id = ?').get(id).cnt;
  if (chequesCount > 0) {
    throw new Error(`Cannot delete supplier with ${chequesCount} associated cheques. Deactivate it instead.`);
  }

  db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
  return { success: true };
}

module.exports = {
  getSuppliers,
  addSupplier,
  updateSupplier,
  toggleSupplierStatus,
  deleteSupplier
};

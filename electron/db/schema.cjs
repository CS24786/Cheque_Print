// Database schema definitions and SQL statements for Cheque Printing & Management System
// Uses SQLite with better-sqlite3 and Drizzle ORM

const CREATE_TABLES_SQL = `
-- Enable Foreign Keys and WAL Mode
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- 1. Admin Users Table
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT DEFAULT 'Administrator',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 2. Banks Table
CREATE TABLE IF NOT EXISTS banks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  code TEXT,
  is_active INTEGER DEFAULT 1 NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 3. Bank Accounts Table
CREATE TABLE IF NOT EXISTS bank_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bank_id INTEGER NOT NULL REFERENCES banks(id) ON DELETE RESTRICT,
  account_title TEXT NOT NULL,
  account_number TEXT NOT NULL,
  branch_name TEXT,
  branch_code TEXT,
  self_payee_text TEXT DEFAULT 'Self',
  is_active INTEGER DEFAULT 1 NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(bank_id, account_number)
);

-- 4. Suppliers / Parties Table
CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  contact_person TEXT,
  phone TEXT,
  address TEXT,
  is_active INTEGER DEFAULT 1 NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 5. Cheque Printing Templates Table
CREATE TABLE IF NOT EXISTS cheque_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER REFERENCES bank_accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  width_mm REAL DEFAULT 200.0 NOT NULL,
  height_mm REAL DEFAULT 90.0 NOT NULL,
  orientation TEXT DEFAULT 'landscape' NOT NULL,
  date_x REAL DEFAULT 152.0 NOT NULL,
  date_y REAL DEFAULT 11.0 NOT NULL,
  date_letter_spacing REAL DEFAULT 3.0 NOT NULL,
  date_font_size REAL DEFAULT 14.0 NOT NULL,
  date_format TEXT DEFAULT 'DD-MM-YYYY' NOT NULL,
  payee_x REAL DEFAULT 34.0 NOT NULL,
  payee_y REAL DEFAULT 25.0 NOT NULL,
  payee_font_size REAL DEFAULT 13.5 NOT NULL,
  payee_max_width REAL DEFAULT 138.0 NOT NULL,
  amount_words_x REAL DEFAULT 42.0 NOT NULL,
  amount_words_y REAL DEFAULT 35.5 NOT NULL,
  amount_words_line2_x REAL DEFAULT 22.0 NOT NULL,
  amount_words_line2_y REAL DEFAULT 43.5 NOT NULL,
  amount_words_font_size REAL DEFAULT 12.5 NOT NULL,
  amount_words_max_width REAL DEFAULT 145.0 NOT NULL,
  amount_digits_x REAL DEFAULT 146.0 NOT NULL,
  amount_digits_y REAL DEFAULT 42.0 NOT NULL,
  amount_digits_font_size REAL DEFAULT 15.0 NOT NULL,
  font_family TEXT DEFAULT 'Arial' NOT NULL,
  print_scale REAL DEFAULT 1.0 NOT NULL,
  offset_x_mm REAL DEFAULT 0.0 NOT NULL,
  offset_y_mm REAL DEFAULT 0.0 NOT NULL,
  is_ac_payee_enabled INTEGER DEFAULT 0 NOT NULL,
  ac_payee_x REAL DEFAULT 14.0 NOT NULL,
  ac_payee_y REAL DEFAULT 8.0 NOT NULL,
  is_bearer_strike_enabled INTEGER DEFAULT 0 NOT NULL,
  bearer_strike_x REAL DEFAULT 185.0 NOT NULL,
  bearer_strike_y REAL DEFAULT 25.0 NOT NULL,
  background_image TEXT,
  background_opacity REAL DEFAULT 0.85,
  printer_name TEXT,
  is_default INTEGER DEFAULT 1 NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 6. Cheques Table
CREATE TABLE IF NOT EXISTS cheques (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL REFERENCES bank_accounts(id) ON DELETE RESTRICT,
  cheque_number TEXT NOT NULL,
  cheque_date TEXT NOT NULL,
  payment_type TEXT NOT NULL, -- 'Cash', 'Self', 'Party'
  payee_name TEXT NOT NULL,
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  amount_paisa INTEGER NOT NULL,
  amount_in_words TEXT NOT NULL,
  description TEXT,
  remarks TEXT,
  status TEXT DEFAULT 'Issued' NOT NULL, -- 'Issued', 'Cancelled', 'Cleared', 'Bounced', 'Print Failed', 'Pending'
  template_id INTEGER REFERENCES cheque_templates(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(account_id, cheque_number)
);

-- 7. Cheque Print Attempts Table
CREATE TABLE IF NOT EXISTS cheque_print_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cheque_id INTEGER NOT NULL REFERENCES cheques(id) ON DELETE CASCADE,
  printed_by TEXT DEFAULT 'Admin',
  printer_name TEXT,
  status TEXT NOT NULL, -- 'Success', 'Failed'
  error_message TEXT,
  is_reprint INTEGER DEFAULT 0 NOT NULL,
  reprint_reason TEXT,
  attempt_number INTEGER DEFAULT 1 NOT NULL,
  created_at TEXT NOT NULL
);

-- 8. Cheque Status History Table
CREATE TABLE IF NOT EXISTS cheque_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cheque_id INTEGER NOT NULL REFERENCES cheques(id) ON DELETE CASCADE,
  from_status TEXT NOT NULL,
  to_status TEXT NOT NULL,
  reason TEXT,
  changed_by TEXT DEFAULT 'Admin',
  created_at TEXT NOT NULL
);

-- 9. App Settings Table
CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 10. Backup History Table
CREATE TABLE IF NOT EXISTS backup_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  backup_type TEXT NOT NULL, -- 'Automatic_Shutdown', 'Manual', 'Periodic'
  status TEXT NOT NULL, -- 'Success', 'Failed'
  error_message TEXT,
  created_at TEXT NOT NULL
);

-- Indexes for high performance
CREATE INDEX IF NOT EXISTS idx_cheques_account_id ON cheques(account_id);
CREATE INDEX IF NOT EXISTS idx_cheques_date ON cheques(cheque_date);
CREATE INDEX IF NOT EXISTS idx_cheques_status ON cheques(status);
CREATE INDEX IF NOT EXISTS idx_cheques_number ON cheques(cheque_number);
CREATE INDEX IF NOT EXISTS idx_cheques_supplier ON cheques(supplier_id);
CREATE INDEX IF NOT EXISTS idx_accounts_bank ON bank_accounts(bank_id);
`;

module.exports = {
  CREATE_TABLES_SQL
};

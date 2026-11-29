# Cheque Printing & Management System
## Production Windows Desktop Application for Pakistani Wholesale Distribution

A complete, professional, reliable Windows desktop application built with **Electron.js**, **React.js**, **Vite**, **Tailwind CSS v4**, and **SQLite (better-sqlite3)**.

Designed specifically for FMCG wholesale distributors (Ghee & cooking oil, rice, beverages, sugar, tea, flour) to automate physical cheque leaf printing, maintain immutable audit ledgers, and securely store local relational financial data offline.

---

### Key Capabilities & Architecture

1. **Physical Pre-Printed Cheque Leaf Printing**:
   - Prints **strictly variable information** (Payee Name, Date, Amount in Words, Amount in Digits, optional A/C Payee cross stamp, optional Bearer strike).
   - Never prints background designs, bank logos, or pre-printed cheque numbers.
   - Per-account template engine: each bank account has its own independent millimeter-accurate coordinates (`width_mm`, `height_mm`, `date_x`, `date_y`, `payee_x`, `payee_y`, `words_x`, `words_y`, `digits_x`, `digits_y`).
   - Interactive visual calibration designer with plain-sheet test print capability to hold against a physical leaf.

2. **Pakistani Banking Words Conversion**:
   - Converts numeric digits into English cheque words in real-time.
   - Adheres to Pakistani numbering conventions: Thousand, Lakh, Crore.
   - Handles decimal paisa and PKR currency formatting.
   - Example: `275000` ➔ `Two Hundred Seventy Five Thousand Rupees Only`.

3. **Secure Admin Authentication**:
   - Master Admin login system using salted `bcryptjs` password hashing.
   - First-run initial setup screen to initialize administrator credentials.
   - Styled around the distributor warehouse identity (`public/login-bg.webp`).

4. **In-Place Dynamic Workflow**:
   - **+ Add Bank Account** modal directly inside the *New Cheque* form.
   - **+ Add Supplier** modal directly inside the *New Cheque* form.
   - Real-time duplicate leaf validation preventing reuse of physical cheque numbers per bank account.

5. **Cheque History & Reconciliation**:
   - Search by cheque number, payee, and notes.
   - Filters by Bank, Payment Type (Party, Cash, Self), Status (Issued, Cleared, Cancelled, Bounced, Print Failed), and Date range.
   - Manual admin status updates for Cleared and Bounced.
   - Void / Cancel cheque with mandatory audit reason.
   - Physical print attempt history and status lifecycle timeline tracking.

6. **SQLite Relational Engine & Disaster Recovery**:
   - Local relational database with `PRAGMA foreign_keys = ON;` and `PRAGMA journal_mode = WAL;`.
   - Precise financial storage in integer paisa.
   - **Automatic shutdown backup**: intercepts window close event, checkpoints WAL mode, verifies backup file integrity, and enforces retention.
   - Instant manual backup & safe restore with pre-restore safety snapshots.

---

### Executables & Installers

- **Production Windows Installer (NSIS)**:
  `release/Cheque Printing & Management System Setup 1.0.0.exe` (~84.4 MB)
- **Standalone Unpacked Desktop App**:
  `release/win-unpacked/Cheque Printing & Management System.exe`
- **One-Click Windows Launcher**:
  `Cheque Management System.vbs`

---

### Development Commands

```bash
# Start frontend Vite dev server
npm run dev

# Run Electron main application
npm run electron

# Build React production bundle
npm run build

# Package standalone Windows desktop app
npm run build:exe

# Package Windows NSIS installer
npm run dist
```

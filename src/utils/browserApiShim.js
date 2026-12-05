/**
 * Browser API Shim
 * Provides an automatic offline fallback when the application is viewed
 * in a web browser (e.g. Chrome/Edge at http://localhost:5173/) rather than inside Electron.
 * This ensures the user NEVER gets "API not available" and can test all modules in browser preview.
 */

import { amountToPakistaniWords } from './pakistaniNumberToWords.js';

export function setupBrowserApiShim() {
  if (typeof window === 'undefined' || window.api) {
    return; // Inside Electron, native preload API is already present
  }

  console.info('[BrowserApiShim] Running in Browser Mode. Initializing localStorage fallback.');

  // Helper for localStorage
  const getItem = (key, defaultVal) => {
    try {
      const v = localStorage.getItem(`cheque_${key}`);
      return v ? JSON.parse(v) : defaultVal;
    } catch {
      return defaultVal;
    }
  };

  const setItem = (key, val) => {
    try {
      localStorage.setItem(`cheque_${key}`, JSON.stringify(val));
    } catch (e) {
      console.warn('Storage set error:', e);
    }
  };

  // Seed default admin and app state (Clean zero-data start: 0 banks, 0 suppliers, 0 cheques)
  if (!getItem('seeded_clean_v2', false)) {
    setItem('admin_users', [
      { id: 1, username: 'admin', password: 'MasterPassword123!', full_name: 'Master Administrator' }
    ]);
    setItem('banks', []);
    setItem('bank_accounts', []);
    setItem('suppliers', []);
    setItem('cheques', []);
    setItem('cheque_templates', []);
    setItem('backup_history', [
      {
        id: 1,
        filename: 'cheque_backup_initial_zero.db',
        file_path: 'backups/cheque_backup_initial_zero.db',
        file_size: 49152,
        backup_type: 'Manual',
        status: 'Success',
        created_at: new Date().toISOString()
      }
    ]);
    setItem('seeded_clean_v2', true);
  }

  function getFmcgSampleData() {
    const banks = [
      { id: 1, name: 'The Bank of Punjab', code: 'BOP', is_active: 1 },
      { id: 2, name: 'Bank Alfalah', code: 'BAFL', is_active: 1 },
      { id: 3, name: 'Meezan Bank', code: 'MEZN', is_active: 1 },
      { id: 4, name: 'Allied Bank', code: 'ABL', is_active: 1 }
    ];

    const bank_accounts = [
      {
        id: 1,
        bank_id: 1,
        bank_name: 'The Bank of Punjab',
        account_title: 'TALHA NAWAZ AND MUHAMMAD NAWAZ',
        account_number: 'PK37 BPUN 5530 3242 3930 0016',
        branch_name: 'Chak Jhumra (IBW0133)',
        branch_code: '0133',
        self_payee_text: 'TALHA NAWAZ AND MUHAMMAD NAWAZ',
        is_active: 1
      },
      {
        id: 2,
        bank_id: 2,
        bank_name: 'Bank Alfalah',
        account_title: 'Al-Madina Traders Main A/C',
        account_number: '5501-1002345678',
        branch_name: 'Grain Market Branch',
        branch_code: '0124',
        self_payee_text: 'Al-Madina Traders',
        is_active: 1
      },
      {
        id: 3,
        bank_id: 3,
        bank_name: 'Meezan Bank',
        account_title: 'Al-Madina Wholesale Distribution',
        account_number: '0101-0105829182',
        branch_name: 'Islamic Banking Islamic Hub',
        branch_code: '0512',
        self_payee_text: 'Al-Madina Wholesale Distribution',
        is_active: 1
      },
      {
        id: 4,
        bank_id: 4,
        bank_name: 'Allied Bank',
        account_title: 'Al-Madina Traders Operations',
        account_number: '0010-0239485721',
        branch_name: 'Wholesale Market Branch',
        branch_code: '0342',
        self_payee_text: 'Al-Madina Traders',
        is_active: 1
      }
    ];

    const suppliers = [
      { id: 1, name: 'Dalda Foods Limited', contact_person: 'Mr. Tariq Mehmood', phone: '021-35687410', address: 'Plot 7, Sector 15, Korangi Industrial Area, Karachi', is_active: 1 },
      { id: 2, name: 'Mehran Foods & Spices Pvt Ltd', contact_person: 'Haji Aslam', phone: '021-35061234', address: 'S.I.T.E Industrial Area, Karachi', is_active: 1 },
      { id: 3, name: 'National Foods Limited', contact_person: 'Sheikh Rizwan', phone: '042-35889900', address: 'Gulberg III, Lahore', is_active: 1 },
      { id: 4, name: 'Kisan Ghee Industries', contact_person: 'Malik Farooq', phone: '041-8765432', address: 'Sargodha Road, Faisalabad', is_active: 1 },
      { id: 5, name: 'Tapal Tea Private Limited', contact_person: 'Mr. Imran Siddiqui', phone: '021-35071111', address: 'Korangi Creek, Karachi', is_active: 1 },
      { id: 6, name: 'Vital Tea (Eastern Products)', contact_person: 'Chaudhry Nadeem', phone: '068-5872100', address: 'Haroonabad Road, Rahim Yar Khan', is_active: 1 },
      { id: 7, name: 'Al-Karam Flour Mills', contact_person: 'Hafiz Zubair', phone: '051-4433221', address: 'I-9 Industrial Area, Islamabad', is_active: 1 },
      { id: 8, name: 'Mughal Rice Mills & Processing', contact_person: 'Mian Shahid Mughal', phone: '055-3859012', address: 'Kamoke, GT Road, Gujranwala', is_active: 1 }
    ];

    const cheque_templates = [
      {
        id: 1,
        account_id: 1,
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
        is_default: 1
      },
      {
        id: 2,
        account_id: 2,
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
        is_default: 1
      }
    ];

    const today = new Date().toISOString().split('T')[0];
    const cheques = [
      {
        id: 1,
        account_id: 1,
        cheque_number: '8056728111',
        cheque_date: today,
        payment_type: 'Party',
        payee_name: 'Dalda Foods Limited',
        supplier_id: 1,
        amount_paisa: 125000000,
        amount_in_words: 'Twelve Lakh Fifty Thousand Rupees Only',
        description: 'Payment against Ghee delivery invoice #DF-9921',
        remarks: 'Urgent clearing',
        status: 'Issued',
        created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
        updated_at: new Date(Date.now() - 3600000 * 2).toISOString()
      },
      {
        id: 2,
        account_id: 1,
        cheque_number: '8056728112',
        cheque_date: today,
        payment_type: 'Party',
        payee_name: 'National Foods Limited',
        supplier_id: 3,
        amount_paisa: 48000000,
        amount_in_words: 'Four Lakh Eighty Thousand Rupees Only',
        description: 'Spices supply invoice #NF-552',
        remarks: '',
        status: 'Issued',
        created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
        updated_at: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: 3,
        account_id: 2,
        cheque_number: '44810291',
        cheque_date: '2026-11-20',
        payment_type: 'Cash',
        payee_name: 'Cash',
        supplier_id: null,
        amount_paisa: 15000000,
        amount_in_words: 'One Lakh Fifty Thousand Rupees Only',
        description: 'Office wholesale warehouse petty cash',
        remarks: 'Cash bearer',
        status: 'Cleared',
        created_at: '2026-11-20T10:00:00.000Z',
        updated_at: '2026-11-20T10:00:00.000Z'
      },
      {
        id: 4,
        account_id: 3,
        cheque_number: '91823741',
        cheque_date: '2026-10-15',
        payment_type: 'Party',
        payee_name: 'Kisan Ghee Industries',
        supplier_id: 4,
        amount_paisa: 285000000,
        amount_in_words: 'Twenty Eight Lakh Fifty Thousand Rupees Only',
        description: 'Bulk cooking oil consignment',
        remarks: '',
        status: 'Cleared',
        created_at: '2026-10-15T11:00:00.000Z',
        updated_at: '2026-10-15T11:00:00.000Z'
      },
      {
        id: 5,
        account_id: 2,
        cheque_number: '44810292',
        cheque_date: '2026-09-10',
        payment_type: 'Party',
        payee_name: 'Mughal Rice Mills & Processing',
        supplier_id: 8,
        amount_paisa: 195000000,
        amount_in_words: 'Nineteen Lakh Fifty Thousand Rupees Only',
        description: 'Super Kernel Basmati Rice 200 bags',
        remarks: '',
        status: 'Cleared',
        created_at: '2026-09-10T09:30:00.000Z',
        updated_at: '2026-09-10T09:30:00.000Z'
      }
    ];

    return { banks, bank_accounts, suppliers, cheque_templates, cheques };
  }

  window.api = {
    auth: {
      checkInitialSetup: async () => ({
        success: true,
        data: { hasAdmin: getItem('admin_users', []).length > 0 }
      }),
      setupInitialAdmin: async ({ username, password, fullName }) => {
        const users = getItem('admin_users', []);
        users.push({ id: 1, username, password, full_name: fullName });
        setItem('admin_users', users);
        return { success: true, data: { username, fullName } };
      },
      login: async ({ username, password }) => {
        const users = getItem('admin_users', []);
        const u = users.find((x) => x.username === username && x.password === password);
        if (!u) {
          return { success: false, error: 'Invalid username or password' };
        }
        const sessionToken = 'browser-session-' + Date.now();
        return {
          success: true,
          data: {
            token: sessionToken,
            user: { id: u.id, username: u.username, fullName: u.full_name || 'Administrator' }
          }
        };
      },
      logout: async () => ({ success: true }),
      validateSession: async (token) => {
        if (!token) return { success: true, data: { valid: false } };
        const users = getItem('admin_users', []);
        const u = users[0] || { id: 1, username: 'admin', full_name: 'Administrator' };
        return {
          success: true,
          data: { valid: true, user: { id: u.id, username: u.username, fullName: u.full_name } }
        };
      },
      changePassword: async ({ currentPassword, newPassword }) => {
        const users = getItem('admin_users', []);
        if (users[0] && users[0].password !== currentPassword) {
          return { success: false, error: 'Current password does not match' };
        }
        if (users[0]) users[0].password = newPassword;
        setItem('admin_users', users);
        return { success: true, data: { message: 'Password updated successfully' } };
      }
    },

    dashboard: {
      getStats: async () => {
        const cheques = getItem('cheques', []);
        const today = new Date().toISOString().split('T')[0];

        const validIssued = cheques.filter((c) => c.status === 'Issued' || c.status === 'Cleared');
        const totalPaisa = validIssued.reduce((sum, c) => sum + (c.amount_paisa || 0), 0);

        const todayCheques = cheques.filter((c) => c.cheque_date === today && c.status !== 'Cancelled');
        const todayPaisa = todayCheques.reduce((sum, c) => sum + (c.amount_paisa || 0), 0);

        const backupHist = getItem('backup_history', []);
        const accounts = getItem('bank_accounts', []);
        const banks = getItem('banks', []);

        const enrichedCheques = cheques.slice(0, 8).map((c) => {
          const acc = accounts.find((a) => a.id === c.account_id);
          const bank = acc ? banks.find((b) => b.id === acc.bank_id) : null;
          return {
            ...c,
            account_title: acc?.account_title || 'Account',
            bank_name: bank?.name || 'Bank'
          };
        });

        // Compute Monthly Analytics
        const monthlyMap = {};
        cheques.filter(c => c.status !== 'Cancelled').forEach(c => {
          const m = (c.cheque_date || '').substring(0, 7);
          if (!m) return;
          if (!monthlyMap[m]) monthlyMap[m] = { count: 0, amount: 0 };
          monthlyMap[m].count++;
          monthlyMap[m].amount += Math.round((c.amount_paisa || 0) / 100);
        });

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthlyAnalytics = Object.keys(monthlyMap).sort().map(m => {
          const parts = m.split('-');
          const year = parts[0];
          const monthNum = parseInt(parts[1], 10);
          const label = monthNum && !isNaN(monthNum) ? `${monthNames[monthNum - 1]} ${year}` : m;
          return {
            monthKey: m,
            month: label,
            amount: monthlyMap[m].amount,
            count: monthlyMap[m].count
          };
        });

        // Compute Bank Distribution
        const bankMap = {};
        banks.forEach(b => {
          bankMap[b.id] = { name: b.name, amount: 0, count: 0 };
        });
        cheques.filter(c => c.status !== 'Cancelled').forEach(c => {
          const acc = accounts.find(a => a.id === c.account_id);
          if (acc && bankMap[acc.bank_id]) {
            bankMap[acc.bank_id].amount += Math.round((c.amount_paisa || 0) / 100);
            bankMap[acc.bank_id].count++;
          }
        });
        const bankDistribution = Object.values(bankMap).filter(b => b.amount > 0 || b.count > 0);

        return {
          success: true,
          data: {
            totalIssuedCount: validIssued.length,
            totalIssuedPaisa: totalPaisa,
            todayChequeCount: todayCheques.length,
            todayPaymentPaisa: todayPaisa,
            recentCheques: enrichedCheques,
            latestBackup: backupHist[backupHist.length - 1] || null,
            monthlyAnalytics,
            bankDistribution
          }
        };
      }
    },

    banks: {
      getBanks: async () => ({ success: true, data: getItem('banks', []) }),
      getAllBanks: async () => ({ success: true, data: getItem('banks', []) }),
      addBank: async ({ name, code }) => {
        const banks = getItem('banks', []);
        const newBank = { id: banks.length + 1, name, code, is_active: 1 };
        banks.push(newBank);
        setItem('banks', banks);
        return { success: true, data: newBank };
      },
      getAccounts: async (bankId) => {
        const accs = getItem('bank_accounts', []);
        const filtered = bankId ? accs.filter((a) => a.bank_id === parseInt(bankId, 10)) : accs;
        return { success: true, data: filtered };
      },
      getAllAccounts: async () => ({ success: true, data: getItem('bank_accounts', []) }),
      addAccount: async ({ bank_id, account_title, account_number, branch_name, branch_code, self_payee_text }) => {
        const accs = getItem('bank_accounts', []);
        const banks = getItem('banks', []);
        const bank = banks.find((b) => b.id === parseInt(bank_id, 10));

        const newAcc = {
          id: accs.length + 1,
          bank_id: parseInt(bank_id, 10),
          bank_name: bank?.name || 'Bank',
          account_title,
          account_number,
          branch_name,
          branch_code,
          self_payee_text: self_payee_text || account_title,
          is_active: 1
        };
        accs.push(newAcc);
        setItem('bank_accounts', accs);

        // Add template for new account
        const templates = getItem('cheque_templates', []);
        templates.push({
          id: templates.length + 1,
          account_id: newAcc.id,
          name: `${bank?.name || 'Bank'} Cheque Leaf`,
          width_mm: 195.0,
          height_mm: 90.0,
          orientation: 'landscape',
          date_x: 144,
          date_y: 11.5,
          date_letter_spacing: 3.5,
          date_font_size: 13,
          date_format: 'DD-MM-YYYY',
          payee_x: 32,
          payee_y: 24.5,
          payee_font_size: 13.5,
          payee_max_width: 135,
          amount_words_x: 40,
          amount_words_y: 35,
          amount_words_line2_x: 20,
          amount_words_line2_y: 43,
          amount_words_font_size: 12.5,
          amount_words_max_width: 145,
          amount_digits_x: 144,
          amount_digits_y: 42,
          amount_digits_font_size: 14.5,
          font_family: 'Arial',
          print_scale: 1,
          offset_x_mm: 0,
          offset_y_mm: 0,
          is_ac_payee_enabled: 0,
          ac_payee_x: 14,
          ac_payee_y: 9,
          is_bearer_strike_enabled: 0,
          bearer_strike_x: 175,
          bearer_strike_y: 24.5,
          is_default: 1
        });
        setItem('cheque_templates', templates);

        return { success: true, data: newAcc };
      },
      updateAccount: async (id, payload) => {
        const accs = getItem('bank_accounts', []);
        const idx = accs.findIndex((a) => a.id === parseInt(id, 10));
        if (idx !== -1) {
          accs[idx] = { ...accs[idx], ...payload };
          setItem('bank_accounts', accs);
          return { success: true, data: accs[idx] };
        }
        return { success: false, error: 'Account not found' };
      },
      toggleAccountStatus: async (id) => {
        const accs = getItem('bank_accounts', []);
        const a = accs.find((acc) => acc.id === id);
        if (a) a.is_active = a.is_active === 1 ? 0 : 1;
        setItem('bank_accounts', accs);
        return { success: true, data: a };
      },
      deleteAccount: async (id) => {
        let accs = getItem('bank_accounts', []);
        accs = accs.filter((a) => a.id !== parseInt(id, 10));
        setItem('bank_accounts', accs);
        return { success: true };
      }
    },

    suppliers: {
      getSuppliers: async () => ({ success: true, data: getItem('suppliers', []) }),
      addSupplier: async ({ name, contact_person, phone, address }) => {
        const suppliers = getItem('suppliers', []);
        const newSup = {
          id: suppliers.length + 1,
          name,
          contact_person,
          phone,
          address,
          is_active: 1
        };
        suppliers.push(newSup);
        setItem('suppliers', suppliers);
        return { success: true, data: newSup };
      },
      updateSupplier: async (id, payload) => {
        const suppliers = getItem('suppliers', []);
        const idx = suppliers.findIndex((s) => s.id === parseInt(id, 10));
        if (idx !== -1) {
          suppliers[idx] = { ...suppliers[idx], ...payload };
          setItem('suppliers', suppliers);
          return { success: true, data: suppliers[idx] };
        }
        return { success: false, error: 'Supplier not found' };
      },
      toggleSupplierStatus: async (id) => {
        const suppliers = getItem('suppliers', []);
        const s = suppliers.find((sup) => sup.id === id);
        if (s) s.is_active = s.is_active === 1 ? 0 : 1;
        setItem('suppliers', suppliers);
        return { success: true, data: s };
      },
      deleteSupplier: async (id) => {
        let suppliers = getItem('suppliers', []);
        suppliers = suppliers.filter((s) => s.id !== parseInt(id, 10));
        setItem('suppliers', suppliers);
        return { success: true };
      }
    },

    templates: {
      getTemplates: async () => ({ success: true, data: getItem('cheque_templates', []) }),
      getTemplateByAccount: async (accountId) => {
        const templates = getItem('cheque_templates', []);
        const t = templates.find((tpl) => tpl.account_id === parseInt(accountId, 10)) || templates[0];
        return { success: true, data: t };
      },
      saveTemplate: async (template) => {
        const templates = getItem('cheque_templates', []);
        const idx = templates.findIndex((tpl) => tpl.id === template.id);
        if (idx !== -1) {
          templates[idx] = template;
        } else {
          template.id = templates.length + 1;
          templates.push(template);
        }
        setItem('cheque_templates', templates);
        return { success: true, data: template };
      },
      deleteTemplate: async (id) => {
        let templates = getItem('cheque_templates', []);
        templates = templates.filter((tpl) => tpl.id !== parseInt(id, 10));
        setItem('cheque_templates', templates);
        return { success: true };
      },
      testPrint: async () => {
        window.print();
        return { success: true };
      }
    },

    cheques: {
      validateNumber: async (accountId, number) => {
        const cheques = getItem('cheques', []);
        const exists = cheques.some(
          (c) => c.account_id === parseInt(accountId, 10) && c.cheque_number.trim() === number.trim()
        );
        return { success: true, data: { isDuplicate: exists } };
      },
      getCheques: async (filters = {}) => {
        const cheques = getItem('cheques', []);
        const accounts = getItem('bank_accounts', []);
        const banks = getItem('banks', []);
        const suppliers = getItem('suppliers', []);

        let result = cheques.map((c) => {
          const acc = accounts.find((a) => a.id === c.account_id);
          const bank = acc ? banks.find((b) => b.id === acc.bank_id) : null;
          const sup = c.supplier_id ? suppliers.find((s) => s.id === c.supplier_id) : null;
          return {
            ...c,
            bank_id: acc?.bank_id,
            bank_name: bank?.name || 'Bank',
            account_title: acc?.account_title || 'Account',
            account_number: acc?.account_number || '',
            supplier_name: sup?.name || ''
          };
        });

        if (filters.search) {
          const s = filters.search.toLowerCase();
          result = result.filter(
            (c) =>
              c.cheque_number.toLowerCase().includes(s) ||
              c.payee_name.toLowerCase().includes(s) ||
              (c.description && c.description.toLowerCase().includes(s))
          );
        }

        if (filters.bank_id) {
          result = result.filter((c) => c.bank_id === parseInt(filters.bank_id, 10));
        }

        if (filters.payment_type) {
          result = result.filter((c) => c.payment_type === filters.payment_type);
        }

        if (filters.status) {
          result = result.filter((c) => c.status === filters.status);
        }

        return { success: true, data: result };
      },
      getChequeById: async (id) => {
        const cheques = getItem('cheques', []);
        const c = cheques.find((item) => item.id === parseInt(id, 10));
        if (!c) return { success: false, error: 'Cheque not found' };

        const accounts = getItem('bank_accounts', []);
        const banks = getItem('banks', []);
        const acc = accounts.find((a) => a.id === c.account_id);
        const bank = acc ? banks.find((b) => b.id === acc.bank_id) : null;

        return {
          success: true,
          data: {
            ...c,
            bank_name: bank?.name || 'Bank',
            account_title: acc?.account_title || 'Account',
            account_number: acc?.account_number || '',
            branch_name: acc?.branch_name,
            branch_code: acc?.branch_code,
            printAttempts: [
              {
                id: 1,
                attempt_number: 1,
                status: 'Success',
                printer_name: 'Default Browser / Office Printer',
                created_at: c.created_at,
                is_reprint: 0
              }
            ],
            statusHistory: [
              {
                id: 1,
                from_status: 'None',
                to_status: c.status,
                reason: 'Initial Print & Creation',
                created_at: c.created_at
              }
            ]
          }
        };
      },
      createAndPrint: async (chequeData) => {
        const cheques = getItem('cheques', []);
        const accounts = getItem('bank_accounts', []);
        const banks = getItem('banks', []);
        const acc = accounts.find((a) => a.id === parseInt(chequeData.account_id, 10));
        const bank = acc ? banks.find((b) => b.id === acc.bank_id) : null;
        const nextId = cheques.reduce((max, c) => Math.max(max, c.id || 0), 0) + 1;
        const autoNum = (chequeData.cheque_number || '').trim() || `CHQ-${String(nextId).padStart(4, '0')}`;
        const newCheque = {
          ...chequeData,
          id: nextId,
          cheque_number: autoNum,
          bank_name: bank?.name || 'Bank',
          account_title: acc?.account_title || 'Account',
          account_number: acc?.account_number || '',
          status: 'Issued',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        cheques.unshift(newCheque);
        setItem('cheques', cheques);

        return {
          success: true,
          data: {
            cheque: newCheque,
            printResult: { success: true }
          }
        };
      },
      reprint: async (id, reason) => {
        const cheques = getItem('cheques', []);
        const c = cheques.find((item) => item.id === parseInt(id, 10));
        return {
          success: true,
          data: {
            cheque: c,
            printResult: { success: true }
          }
        };
      },
      updateStatus: async (id, newStatus) => {
        const cheques = getItem('cheques', []);
        const c = cheques.find((item) => item.id === parseInt(id, 10));
        if (c) c.status = newStatus;
        setItem('cheques', cheques);
        return { success: true, data: c };
      },
      cancel: async (id) => {
        const cheques = getItem('cheques', []);
        const c = cheques.find((item) => item.id === parseInt(id, 10));
        if (c) c.status = 'Cancelled';
        setItem('cheques', cheques);
        return { success: true, data: c };
      }
    },

    printers: {
      getPrinters: async () => ({
        success: true,
        data: [
          { name: 'HP LaserJet Pro P1102 (Recommended for Cheques)', isDefault: true },
          { name: 'Canon LBP2900 Series', isDefault: false },
          { name: 'Microsoft Print to PDF', isDefault: false }
        ]
      })
    },

    settings: {
      getSettings: async () => ({
        success: true,
        data: {
          currency_code: 'PKR',
          currency_symbol: 'Rs.',
          date_format: 'DD-MM-YYYY',
          auto_backup_on_exit: 'true',
          backup_retention_days: '30',
          business_name: 'Al-Madina Traders Wholesale Distribution',
          github_repo: 'CS24786/Cheque_Print',
          app_version: '1.4.0'
        }
      }),
      updateSettings: async (payload) => ({ success: true, data: payload })
    },

    backup: {
      createManual: async () => {
        const hist = getItem('backup_history', []);
        const timestamp = new Date().toISOString().replace(/T/, '_').replace(/:/g, '-').slice(0, 19);
        const newBackup = {
          id: hist.length + 1,
          filename: `cheque_backup_${timestamp}.db`,
          file_path: `backups/cheque_backup_${timestamp}.db`,
          file_size: 110592,
          backup_type: 'Manual',
          status: 'Success',
          created_at: new Date().toISOString()
        };
        hist.unshift(newBackup);
        setItem('backup_history', hist);
        return { success: true, data: newBackup };
      },
      getHistory: async () => ({ success: true, data: getItem('backup_history', []) }),
      restore: async () => ({ success: true, data: { message: 'Restored' } }),
      delete: async (id) => {
        let hist = getItem('backup_history', []);
        hist = hist.filter(b => b.id !== parseInt(id, 10));
        setItem('backup_history', hist);
        return { success: true, message: 'Backup deleted successfully.' };
      },
      openDirectory: async () => ({ success: true })
    },

    system: {
      loadSampleData: async () => {
        const sample = getFmcgSampleData();
        setItem('banks', sample.banks);
        setItem('bank_accounts', sample.bank_accounts);
        setItem('suppliers', sample.suppliers);
        setItem('cheque_templates', sample.cheque_templates);
        setItem('cheques', sample.cheques);
        return { success: true, message: 'Sample Distribution data loaded successfully.' };
      },
      resetDatabase: async () => {
        setItem('banks', []);
        setItem('bank_accounts', []);
        setItem('suppliers', []);
        setItem('cheques', []);
        setItem('cheque_templates', []);
        return { success: true, message: 'Database reset to zero data successfully.' };
      },
      checkGithubUpdate: async (repo = 'CS24786/Cheque_Print') => {
        const targetRepo = (repo || 'CS24786/Cheque_Print').trim();
        const compareVer = (a = '0.0.0', b = '0.0.0') => {
          const pa = String(a).replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
          const pb = String(b).replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
          for (let i = 0; i < 3; i++) {
            const d = (pa[i] || 0) - (pb[i] || 0);
            if (d !== 0) return d;
          }
          return 0;
        };
        try {
          let res = await fetch(`https://api.github.com/repos/${targetRepo}/releases/latest`, {
            headers: { Accept: 'application/vnd.github+json' }
          });
          let release = res.ok ? await res.json() : null;
          if (!release && res.status === 404) {
            const listRes = await fetch(`https://api.github.com/repos/${targetRepo}/releases?per_page=5`, {
              headers: { Accept: 'application/vnd.github+json' }
            });
            if (listRes.ok) {
              const list = await listRes.json();
              if (Array.isArray(list)) release = list.find((r) => !r.draft) || null;
            }
          }
          if (release) {
            const tag = release.tag_name || 'v1.4.0';
            const isNewer = compareVer(tag, '1.4.0') > 0;
            const exeAsset = Array.isArray(release.assets)
              ? release.assets.find((a) => a.name && a.name.toLowerCase().endsWith('.exe'))
              : null;
            return {
              success: true,
              data: {
                hasUpdate: isNewer,
                currentVersion: '1.4.0',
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
              }
            };
          }
          return {
            success: true,
            data: {
              hasUpdate: false,
              repoInaccessible: true,
              currentVersion: '1.4.0',
              latestVersion: 'v1.4.0',
              message:
                'Could not fetch public releases from this GitHub repository (404). Ensure the repository is Public and a Release with an .exe installer is published.',
              downloadUrl: `https://github.com/${targetRepo}/releases`
            }
          };
        } catch (e) {
          return {
            success: true,
            data: {
              hasUpdate: false,
              offline: true,
              currentVersion: '1.4.0',
              latestVersion: 'v1.4.0',
              message: 'Could not connect to GitHub (Offline Mode).',
              downloadUrl: `https://github.com/${targetRepo}/releases`
            }
          };
        }
      }
    },

    reports: {
      savePdf: async () => {
        window.print();
        return { success: true };
      }
    },

    app: {
      getInfo: async () => ({ name: 'Cheque Printing & Management System', version: '1.4.0' }),
      minimize: () => {},
      maximize: () => {},
      close: () => {}
    }
  };
}

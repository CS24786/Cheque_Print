const { getDatabase } = require('../db/database.cjs');

function getDashboardStats() {
  const db = getDatabase();
  const today = new Date().toISOString().split('T')[0];

  // 1. Total Cheques Issued
  const totalIssuedRow = db.prepare(`
    SELECT COUNT(*) as count, COALESCE(SUM(amount_paisa), 0) as total_paisa
    FROM cheques
    WHERE status IN ('Issued', 'Cleared')
  `).get();

  // 2. Today's Cheques
  const todayRow = db.prepare(`
    SELECT COUNT(*) as count, COALESCE(SUM(amount_paisa), 0) as total_paisa
    FROM cheques
    WHERE cheque_date = ? AND status != 'Cancelled'
  `).get(today);

  // 3. Status breakdown
  const statusCounts = db.prepare(`
    SELECT status, COUNT(*) as count, COALESCE(SUM(amount_paisa), 0) as total_paisa
    FROM cheques
    GROUP BY status
  `).all();

  // 4. Recent Cheque Activity (last 8 cheques)
  const recentCheques = db.prepare(`
    SELECT 
      c.id, c.cheque_number, c.cheque_date, c.payment_type, c.payee_name,
      c.amount_paisa, c.status, c.created_at,
      a.account_title, b.name as bank_name
    FROM cheques c
    JOIN bank_accounts a ON c.account_id = a.id
    JOIN banks b ON a.bank_id = b.id
    ORDER BY c.created_at DESC
    LIMIT 8
  `).all();

  // 5. Latest Backup Status
  const latestBackup = db.prepare(`
    SELECT * FROM backup_history ORDER BY created_at DESC LIMIT 1
  `).get();

  // 6. Monthly Analytics (Sum of amounts and count of cheques grouped by month)
  const monthlyRows = db.prepare(`
    SELECT 
      substr(cheque_date, 1, 7) as month_key,
      COUNT(*) as count,
      COALESCE(SUM(amount_paisa), 0) as total_paisa
    FROM cheques
    WHERE status != 'Cancelled'
    GROUP BY substr(cheque_date, 1, 7)
    ORDER BY month_key ASC
    LIMIT 12
  `).all();

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyAnalytics = monthlyRows.map((row) => {
    const parts = (row.month_key || '').split('-');
    const year = parts[0];
    const monthNum = parseInt(parts[1], 10);
    const label = monthNum && !isNaN(monthNum) ? `${monthNames[monthNum - 1]} ${year}` : row.month_key;
    return {
      monthKey: row.month_key,
      month: label,
      amount: Math.round(row.total_paisa / 100),
      count: row.count
    };
  });

  // 7. Bank-wise Payment Distribution
  const bankDistributionRows = db.prepare(`
    SELECT 
      b.name as bank_name,
      COUNT(c.id) as count,
      COALESCE(SUM(c.amount_paisa), 0) as total_paisa
    FROM banks b
    LEFT JOIN bank_accounts a ON a.bank_id = b.id
    LEFT JOIN cheques c ON c.account_id = a.id AND c.status != 'Cancelled'
    GROUP BY b.id, b.name
    HAVING total_paisa > 0 OR count > 0
    ORDER BY total_paisa DESC
  `).all();

  const bankDistribution = bankDistributionRows.map((row) => ({
    name: row.bank_name,
    amount: Math.round(row.total_paisa / 100),
    count: row.count
  }));

  return {
    totalIssuedCount: totalIssuedRow?.count || 0,
    totalIssuedPaisa: totalIssuedRow?.total_paisa || 0,
    todayChequeCount: todayRow?.count || 0,
    todayPaymentPaisa: todayRow?.total_paisa || 0,
    statusCounts,
    recentCheques,
    latestBackup: latestBackup || null,
    monthlyAnalytics,
    bankDistribution
  };
}

module.exports = {
  getDashboardStats
};

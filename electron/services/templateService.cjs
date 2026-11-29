const { getDatabase } = require('../db/database.cjs');

function getTemplates() {
  const db = getDatabase();
  return db.prepare(`
    SELECT t.*, a.account_title, a.account_number, b.name as bank_name
    FROM cheque_templates t
    LEFT JOIN bank_accounts a ON t.account_id = a.id
    LEFT JOIN banks b ON a.bank_id = b.id
    ORDER BY t.name ASC
  `).all();
}

function getTemplateByAccount(accountId) {
  const db = getDatabase();
  let template = db.prepare(`
    SELECT t.*, a.account_title, a.account_number, b.name as bank_name
    FROM cheque_templates t
    JOIN bank_accounts a ON t.account_id = a.id
    JOIN banks b ON a.bank_id = b.id
    WHERE t.account_id = ? AND t.is_default = 1
  `).get(accountId);

  if (!template) {
    // Fallback to any template for this account
    template = db.prepare(`
      SELECT t.*, a.account_title, a.account_number, b.name as bank_name
      FROM cheque_templates t
      JOIN bank_accounts a ON t.account_id = a.id
      JOIN banks b ON a.bank_id = b.id
      WHERE t.account_id = ?
      LIMIT 1
    `).get(accountId);
  }

  return template;
}

function saveTemplate(template) {
  const db = getDatabase();
  const now = new Date().toISOString();

  const defaults = {
    account_id: null,
    name: 'Standard Cheque Leaf Template',
    width_mm: 195.0,
    height_mm: 90.0,
    orientation: 'landscape',
    date_x: 144.0,
    date_y: 11.5,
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
    ac_payee_y: 8.0,
    is_bearer_strike_enabled: 0,
    bearer_strike_x: 185.0,
    bearer_strike_y: 25.0,
    background_image: null,
    background_opacity: 0.85,
    printer_name: null
  };

  const payload = { ...defaults, ...template };

  if (template.id) {
    // Update existing template
    const stmt = db.prepare(`
      UPDATE cheque_templates SET
        name = @name,
        width_mm = @width_mm,
        height_mm = @height_mm,
        orientation = @orientation,
        date_x = @date_x,
        date_y = @date_y,
        date_letter_spacing = @date_letter_spacing,
        date_font_size = @date_font_size,
        date_format = @date_format,
        payee_x = @payee_x,
        payee_y = @payee_y,
        payee_font_size = @payee_font_size,
        payee_max_width = @payee_max_width,
        amount_words_x = @amount_words_x,
        amount_words_y = @amount_words_y,
        amount_words_line2_x = @amount_words_line2_x,
        amount_words_line2_y = @amount_words_line2_y,
        amount_words_font_size = @amount_words_font_size,
        amount_words_max_width = @amount_words_max_width,
        amount_digits_x = @amount_digits_x,
        amount_digits_y = @amount_digits_y,
        amount_digits_font_size = @amount_digits_font_size,
        font_family = @font_family,
        print_scale = @print_scale,
        offset_x_mm = @offset_x_mm,
        offset_y_mm = @offset_y_mm,
        is_ac_payee_enabled = @is_ac_payee_enabled,
        ac_payee_x = @ac_payee_x,
        ac_payee_y = @ac_payee_y,
        is_bearer_strike_enabled = @is_bearer_strike_enabled,
        bearer_strike_x = @bearer_strike_x,
        bearer_strike_y = @bearer_strike_y,
        background_image = @background_image,
        background_opacity = @background_opacity,
        printer_name = @printer_name,
        updated_at = @updated_at
      WHERE id = @id
    `);

    stmt.run({
      ...payload,
      updated_at: now
    });

    return db.prepare('SELECT * FROM cheque_templates WHERE id = ?').get(template.id);
  } else {
    // Insert new template
    const stmt = db.prepare(`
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
        background_image, background_opacity,
        printer_name, is_default, created_at, updated_at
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
        @background_image, @background_opacity,
        @printer_name, 1, @created_at, @updated_at
      )
    `);

    const result = stmt.run({
      ...payload,
      created_at: now,
      updated_at: now
    });

    return db.prepare('SELECT * FROM cheque_templates WHERE id = ?').get(result.lastInsertRowid);
  }
}

function deleteTemplate(id) {
  const db = getDatabase();
  const res = db.prepare('DELETE FROM cheque_templates WHERE id = ?').run(id);
  return { success: true, changes: res.changes };
}

module.exports = {
  getTemplates,
  getTemplateByAccount,
  saveTemplate,
  deleteTemplate
};

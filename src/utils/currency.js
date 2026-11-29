/**
 * Currency and Number Formatting Utilities for Pakistani Rupee (PKR)
 */

/**
 * Formats a number or string in Pakistani / South Asian comma separation
 * (e.g., 12,34,567.00)
 * @param {number|string} amount 
 * @param {boolean} includeDecimals 
 * @returns {string}
 */
export function formatPKR(amount, includeDecimals = true) {
  if (amount === null || amount === undefined || amount === '') return '0.00';
  
  const num = typeof amount === 'number' ? amount : parseFloat(String(amount).replace(/,/g, ''));
  if (isNaN(num)) return '0.00';

  const parts = num.toFixed(2).split('.');
  let intPart = parts[0];
  const decPart = parts[1];

  const isNegative = intPart.startsWith('-');
  if (isNegative) {
    intPart = intPart.substring(1);
  }

  // Last 3 digits
  let lastThree = intPart.slice(-3);
  const otherNumbers = intPart.slice(0, -3);

  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }

  const res = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;
  const formatted = (isNegative ? '-' : '') + res;

  return includeDecimals ? `${formatted}.${decPart}` : formatted;
}

/**
 * Converts rupees (e.g. 275000.50) into integer paisa (e.g. 27500050)
 * to avoid floating-point inaccuracies in financial storage
 * @param {number|string} rupees 
 * @returns {number}
 */
export function rupeesToPaisa(rupees) {
  if (!rupees) return 0;
  const num = typeof rupees === 'number' ? rupees : parseFloat(String(rupees).replace(/,/g, ''));
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}

/**
 * Converts integer paisa into rupees float
 * @param {number} paisa 
 * @returns {number}
 */
export function paisaToRupees(paisa) {
  if (!paisa) return 0;
  return Number((paisa / 100).toFixed(2));
}

/**
 * Formats paisa directly into PKR display string
 * @param {number} paisa 
 * @returns {string}
 */
export function formatPaisa(paisa) {
  return formatPKR(paisaToRupees(paisa));
}

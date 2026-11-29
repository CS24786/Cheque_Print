/**
 * Pakistani Number to Words Converter for Bank Cheques
 * Converts numeric amounts into English words using Pakistani / South Asian naming conventions.
 * Strictly adheres to the example in project scope:
 * 275000 -> "Two Hundred Seventy Five Thousand Rupees Only"
 * Also supports Lakh and Crore for large distribution transactions.
 */

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'
];

const TENS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
];

function convertTwoDigits(num) {
  if (num === 0) return '';
  if (num < 20) return ONES[num];
  const ten = Math.floor(num / 10);
  const one = num % 10;
  return `${TENS[ten]}${one > 0 ? ' ' + ONES[one] : ''}`;
}

function convertThreeDigits(num) {
  let str = '';
  const hundred = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundred > 0) {
    str += `${ONES[hundred]} Hundred`;
    if (remainder > 0) {
      str += ' ';
    }
  }

  if (remainder > 0) {
    str += convertTwoDigits(remainder);
  }

  return str;
}

/**
 * Converts an integer amount into words according to Pakistani banking cheque convention.
 * Example requested: 275000 -> Two Hundred Seventy Five Thousand Rupees Only
 * @param {number|bigint} amount 
 * @returns {string}
 */
export function convertIntegerToPakistaniWords(amount) {
  const num = Math.floor(Math.abs(Number(amount)));
  if (num === 0) return 'Zero';

  const parts = [];

  const arab = Math.floor(num / 1000000000);
  const crore = Math.floor((num % 1000000000) / 10000000);
  const remainderUnderCrore = num % 10000000;

  if (arab > 0) {
    parts.push(`${convertTwoDigits(arab % 100) || convertThreeDigits(arab)} Arab`);
  }

  if (crore > 0) {
    parts.push(`${convertTwoDigits(crore) || convertThreeDigits(crore)} Crore`);
  }

  // Under Crore:
  // For amounts like 275,000, Pakistani cheques commonly write "Two Hundred Seventy Five Thousand"
  // If > 999,999 (e.g. 25,00,000 = 25 Lakh), format as Lakhs
  if (remainderUnderCrore >= 1000000) {
    const lakh = Math.floor(remainderUnderCrore / 100000);
    const thousand = Math.floor((remainderUnderCrore % 100000) / 1000);
    const rem = remainderUnderCrore % 1000;

    if (lakh > 0) parts.push(`${convertTwoDigits(lakh)} Lakh`);
    if (thousand > 0) parts.push(`${convertTwoDigits(thousand)} Thousand`);
    if (rem > 0) parts.push(convertThreeDigits(rem));
  } else {
    // Under 1 Million (e.g. 275,000):
    const thousand = Math.floor(remainderUnderCrore / 1000);
    const rem = remainderUnderCrore % 1000;

    if (thousand > 0) {
      parts.push(`${convertThreeDigits(thousand)} Thousand`);
    }

    if (rem > 0) {
      parts.push(convertThreeDigits(rem));
    }
  }

  return parts.filter(Boolean).join(' ');
}

/**
 * Converts any numeric or string amount to Cheque Words format with Rupees and Paisa
 * @param {number|string} amount 
 * @returns {string}
 */
export function amountToPakistaniWords(amount) {
  if (amount === undefined || amount === null || amount === '') {
    return '';
  }

  const cleanStr = String(amount).replace(/,/g, '').trim();
  const num = parseFloat(cleanStr);

  if (isNaN(num) || num <= 0) {
    return '';
  }

  // Split integer and fraction
  const parts = cleanStr.split('.');
  const intVal = parseInt(parts[0], 10) || 0;
  let paisaVal = 0;

  if (parts.length > 1) {
    const fracStr = (parts[1] + '00').substring(0, 2);
    paisaVal = parseInt(fracStr, 10);
  }

  let words = '';

  if (intVal > 0) {
    const intWords = convertIntegerToPakistaniWords(intVal);
    const rupeeUnit = intVal === 1 ? 'Rupee' : 'Rupees';
    words += `${intWords} ${rupeeUnit}`;
  }

  if (paisaVal > 0) {
    const paisaWords = convertTwoDigits(paisaVal);
    if (words.length > 0) {
      words += ` and ${paisaWords} Paisa`;
    } else {
      words += `${paisaWords} Paisa`;
    }
  }

  if (words.length > 0) {
    words += ' Only';
  }

  return words;
}

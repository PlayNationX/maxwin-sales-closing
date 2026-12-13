/**
 * Date utilities adhering to UAE Local Time (Asia/Dubai, UTC+4)
 */

export function getTodayUAEDateString(): string {
  // Returns YYYY-MM-DD
  const now = new Date();
  const dtf = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return dtf.format(now);
}

/**
 * Converts an Excel serial date number (e.g. 46036) to standard YYYY-MM-DD format.
 * Correctly accounts for Excel's 1900 date system and historical leap year bug.
 */
export function excelSerialToISODate(v: number): string | null {
  if (typeof v !== 'number' || isNaN(v) || v <= 0 || v > 2958465) return null;
  let date = Math.floor(v);
  if (date === 60) {
    return '1900-02-29';
  }
  if (date > 60) {
    date--;
  }
  const d = new Date(1900, 0, 1);
  d.setDate(d.getDate() + date - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Normalizes any date input (Excel serial number, Date object, ISO string, DD/MM/YYYY, etc.)
 * into canonical standard YYYY-MM-DD format.
 */
export function normalizeDateToISO(raw: any, fallbackDate?: string): string {
  if (raw === null || raw === undefined) return fallbackDate || '';

  if (raw instanceof Date && !isNaN(raw.getTime())) {
    const yr = raw.getFullYear();
    const mo = String(raw.getMonth() + 1).padStart(2, '0');
    const da = String(raw.getDate()).padStart(2, '0');
    return `${yr}-${mo}-${da}`;
  }

  if (typeof raw === 'number') {
    const fromSerial = excelSerialToISODate(raw);
    if (fromSerial) return fromSerial;
  }

  const s = String(raw).trim();
  if (!s) return fallbackDate || '';

  // Check if string is a numeric Excel serial (e.g. "46036" or "46041.5")
  if (/^\d{4,5}(\.\d+)?$/.test(s)) {
    const num = parseFloat(s);
    if (num >= 1000 && num <= 2958465) {
      const fromSerial = excelSerialToISODate(num);
      if (fromSerial) return fromSerial;
    }
  }

  // Already standard ISO YYYY-MM-DD or ISO timestamp YYYY-MM-DDTHH:mm:ss
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    return s.substring(0, 10);
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const delimiterMatch = s.match(/^(\d{1,2})[-/\.](\d{1,2})[-/\.](\d{4})$/);
  if (delimiterMatch) {
    const p1 = parseInt(delimiterMatch[1], 10);
    const p2 = parseInt(delimiterMatch[2], 10);
    const yr = delimiterMatch[3];
    let day = p1;
    let mo = p2;
    if (p1 <= 12 && p2 > 12) {
      // MM/DD/YYYY format
      day = p2;
      mo = p1;
    }
    return `${yr}-${String(mo).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  // Handle YYYY/MM/DD or YYYY.MM.DD
  const yrFirstMatch = s.match(/^(\d{4})[-/\.](\d{1,2})[-/\.](\d{1,2})$/);
  if (yrFirstMatch) {
    const yr = yrFirstMatch[1];
    const mo = String(parseInt(yrFirstMatch[2], 10)).padStart(2, '0');
    const day = String(parseInt(yrFirstMatch[3], 10)).padStart(2, '0');
    return `${yr}-${mo}-${day}`;
  }

  // Try standard Date.parse (handles '14 Jan 2026', etc.)
  const parsed = Date.parse(s);
  if (!isNaN(parsed)) {
    const d = new Date(parsed);
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const da = String(d.getDate()).padStart(2, '0');
    return `${yr}-${mo}-${da}`;
  }

  return fallbackDate || s;
}

export function formatDisplayDate(dateString: string): string {
  if (!dateString) return '';
  const normalized = normalizeDateToISO(dateString);
  const parts = normalized.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${year}`;
  }
  return dateString;
}

export function formatReadableDate(dateString: string): string {
  return formatDisplayDate(dateString);
}

export function formatFullDate(dateString: string): string {
  return formatDisplayDate(dateString);
}

export function formatTime(isoString: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Dubai',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

export function formatDateTime(isoString: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const time = date.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Dubai',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  return `${day}-${month}-${year} ${time}`;
}

export function getYesterdayUAEDateString(): string {
  const [y, m, d] = getTodayUAEDateString().split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekStartAndEnd(): { start: string; end: string } {
  const [y, m, d] = getTodayUAEDateString().split('-').map(Number);
  const now = new Date(y, m - 1, d);
  const dayOfWeek = now.getDay(); // 0 is Sunday
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const format = (dt: Date) => {
    const yr = dt.getFullYear();
    const mo = String(dt.getMonth() + 1).padStart(2, '0');
    const da = String(dt.getDate()).padStart(2, '0');
    return `${yr}-${mo}-${da}`;
  };

  return { start: format(monday), end: format(sunday) };
}

export function getMonthStartAndEnd(): { start: string; end: string } {
  const [y, m] = getTodayUAEDateString().split('-').map(Number);
  const start = `${y}-${String(m).padStart(2, '0')}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const end = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

export function getLastMonthStartAndEnd(): { start: string; end: string } {
  const [y, m] = getTodayUAEDateString().split('-').map(Number);
  const prevMonth = m === 1 ? 12 : m - 1;
  const prevYear = m === 1 ? y - 1 : y;
  const start = `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`;
  const lastDay = new Date(prevYear, prevMonth, 0).getDate();
  const end = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

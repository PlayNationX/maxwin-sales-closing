import { describe, it, expect, beforeEach } from 'vitest';
import {
  excelSerialToISODate,
  normalizeDateToISO,
  formatDisplayDate,
  formatReadableDate
} from './date';
import { storageService } from '../services/storage';
import { DailyClosing, PendingCustomerEntry } from '../types';

describe('Excel Date Normalization and Display Formatting', () => {
  describe('excelSerialToISODate', () => {
    it('accurately converts user reported Excel serial dates', () => {
      // 46036, 46041, 46048, 46084, 46117 from user screenshot
      expect(excelSerialToISODate(46036)).toBe('2026-01-14');
      expect(excelSerialToISODate(46041)).toBe('2026-01-19');
      expect(excelSerialToISODate(46048)).toBe('2026-01-26');
      expect(excelSerialToISODate(46084)).toBe('2026-03-03');
      expect(excelSerialToISODate(46117)).toBe('2026-04-05');
    });

    it('correctly handles Excel 1900 leap year bug edge cases', () => {
      expect(excelSerialToISODate(1)).toBe('1900-01-01');
      expect(excelSerialToISODate(59)).toBe('1900-02-28');
      expect(excelSerialToISODate(60)).toBe('1900-02-29');
      expect(excelSerialToISODate(61)).toBe('1900-03-01');
    });

    it('returns null for invalid serial numbers', () => {
      expect(excelSerialToISODate(0)).toBeNull();
      expect(excelSerialToISODate(-5)).toBeNull();
      expect(excelSerialToISODate(NaN)).toBeNull();
    });
  });

  describe('normalizeDateToISO', () => {
    it('normalizes numeric Excel serial numbers to ISO format', () => {
      expect(normalizeDateToISO(46036)).toBe('2026-01-14');
      expect(normalizeDateToISO(46041.5)).toBe('2026-01-19');
    });

    it('normalizes string Excel serial numbers to ISO format', () => {
      expect(normalizeDateToISO('46036')).toBe('2026-01-14');
      expect(normalizeDateToISO(' 46041 ')).toBe('2026-01-19');
      expect(normalizeDateToISO('46048')).toBe('2026-01-26');
      expect(normalizeDateToISO('46084')).toBe('2026-03-03');
      expect(normalizeDateToISO('46117')).toBe('2026-04-05');
    });

    it('handles JavaScript Date objects', () => {
      const dt = new Date(2026, 0, 14); // 14 Jan 2026
      expect(normalizeDateToISO(dt)).toBe('2026-01-14');
    });

    it('handles standard ISO dates and timestamps', () => {
      expect(normalizeDateToISO('2026-01-14')).toBe('2026-01-14');
      expect(normalizeDateToISO('2026-01-14T10:30:00.000Z')).toBe('2026-01-14');
    });

    it('handles regional DD/MM/YYYY and DD-MM-YYYY formats', () => {
      expect(normalizeDateToISO('14/01/2026')).toBe('2026-01-14');
      expect(normalizeDateToISO('14-01-2026')).toBe('2026-01-14');
      expect(normalizeDateToISO('14.01.2026')).toBe('2026-01-14');
    });

    it('falls back when empty', () => {
      expect(normalizeDateToISO('', '2026-09-30')).toBe('2026-09-30');
      expect(normalizeDateToISO(null, '2026-09-30')).toBe('2026-09-30');
    });
  });

  describe('formatDisplayDate', () => {
    it('formats Excel serial dates directly to DD-MM-YYYY', () => {
      expect(formatDisplayDate('46036')).toBe('14-01-2026');
      expect(formatDisplayDate('46041')).toBe('19-01-2026');
      expect(formatDisplayDate('46048')).toBe('26-01-2026');
      expect(formatDisplayDate('46084')).toBe('03-03-2026');
      expect(formatDisplayDate('46117')).toBe('05-04-2026');
      expect(formatReadableDate('46036')).toBe('14-01-2026');
    });

    it('formats ISO dates to DD-MM-YYYY', () => {
      expect(formatDisplayDate('2026-01-14')).toBe('14-01-2026');
      expect(formatDisplayDate('2026-03-03')).toBe('03-03-2026');
    });
  });

  describe('Storage Automatic Migration for Excel Serial Dates', () => {
    it('automatically migrates pending customers with serial dates when loading closings', () => {
      const base = storageService.getOrCreateDraftClosing('2026-09-30', 'branch-a-m7');
      const mockClosingWithSerialDates: DailyClosing = {
        ...base,
        pending_customer_entries: [
          { id: 'p1', date: '46036', invoice_no: '24489', customer: 'BLACK COYTE', amount: 13.70 },
          { id: 'p2', date: '46041', invoice_no: '24805', customer: 'BLACK COYTE', amount: 310.80 },
          { id: 'p3', date: '46048', invoice_no: '25226', customer: 'NAHAR AUTO', amount: 66.15 },
          { id: 'p4', date: '46084', invoice_no: '27639', customer: 'FOUR PLUS AUTO', amount: 1747.12 },
          { id: 'p5', date: '46117', invoice_no: '29735', customer: 'BIJU SPORTAGE', amount: 294.00 }
        ],
        pending_settled_entries: [
          { id: 's1', date: '46036', invoice_no: '24489', customer: 'BLACK COYTE', amount: 13.70 }
        ]
      };

      const { sanitized, changed } = storageService.sanitizeClosing(mockClosingWithSerialDates);
      expect(changed).toBe(true);
      expect(sanitized.pending_customer_entries[0].date).toBe('2026-01-14');
      expect(sanitized.pending_customer_entries[1].date).toBe('2026-01-19');
      expect(sanitized.pending_customer_entries[2].date).toBe('2026-01-26');
      expect(sanitized.pending_customer_entries[3].date).toBe('2026-03-03');
      expect(sanitized.pending_customer_entries[4].date).toBe('2026-04-05');
      expect(sanitized.pending_settled_entries[0].date).toBe('2026-01-14');

      // Check formatted output for table display
      expect(formatDisplayDate(sanitized.pending_customer_entries[0].date)).toBe('14-01-2026');
      expect(formatDisplayDate(sanitized.pending_customer_entries[1].date)).toBe('19-01-2026');
      expect(formatDisplayDate(sanitized.pending_customer_entries[2].date)).toBe('26-01-2026');
      expect(formatDisplayDate(sanitized.pending_customer_entries[3].date)).toBe('03-03-2026');
      expect(formatDisplayDate(sanitized.pending_customer_entries[4].date)).toBe('05-04-2026');
    });
  });
});

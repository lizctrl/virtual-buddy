import { describe, expect, it } from 'vitest';
import { ownerMetricWindows } from '@/app/lib/owner-metric-windows';
import { parseServicePrice, formatServiceMoney } from '@/app/lib/service-pricing';
describe('owner calendar periods and service prices',()=>{
 it('uses Costa Rica midnight and Monday weeks even when the UTC month has already changed',()=>{
  const w=ownerMetricWindows(new Date('2026-12-01T05:59:59Z'));
  expect(w.today.from).toBe('2026-11-30'); expect(w.month.from).toBe('2026-11-01');
  expect(w.week.from).toBe('2026-11-30'); expect(w.week.to).toBe('2026-12-07');
  expect(w.today.range.gte.toISOString()).toBe('2026-11-30T06:00:00.000Z');
 });
 it('includes the entire calendar month and keeps a Sunday in the previous Monday week',()=>{
  const w=ownerMetricWindows(new Date('2027-01-03T18:00:00Z'));
  expect(w.week.from).toBe('2026-12-28'); expect(w.week.to).toBe('2027-01-04');
  expect(w.month.from).toBe('2027-01-01'); expect(w.month.to).toBe('2027-02-01');
 });
 it('distinguishes missing, cleared and free prices and validates the currency minor units',()=>{
  expect(parseServicePrice({})).toEqual({ok:true});
  expect(parseServicePrice({priceAmount:null,currency:null})).toEqual({ok:true,data:{priceAmount:null,currency:null}});
  expect(parseServicePrice({priceAmount:'0',currency:'CRC'}).ok).toBe(true);
  expect(parseServicePrice({priceAmount:'15.125',currency:'KWD'}).ok).toBe(true);
  for(const input of [{priceAmount:'1.1',currency:'JPY'},{priceAmount:'-5',currency:'USD'},{priceAmount:'1.005',currency:'USD'},{priceAmount:12,currency:'CRC'},{priceAmount:'12',currency:'ZZZ'},{priceAmount:null,currency:'CRC'},{priceAmount:'NaN',currency:'USD'}])expect(parseServicePrice(input).ok).toBe(false);
 });
 it('formats large money values as exact text rather than rounding through Number',()=>{
  expect(formatServiceMoney('99999999999999.9999','CLF')).toContain('9999');
  expect(formatServiceMoney('25.5','USD')).toMatch(/^USD /);
 });
});

// Rules of src/domain.ts against the numbers seen on the screenshots (examples/quotation/screenshots, synthetic).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lineAmount, quotationTotal, validUntil, checkDiscount, checkTransition, priceOf, assertEditable, RuleError, MSG } from '../src/domain.ts';

const refuses = (fn: () => unknown, rule: string, message?: string) => assert.throws(fn, (e: unknown) => e instanceof RuleError && e.rule === rule && (!message || e.message === message));

test('AT-1 (domain): valid until defaults to quote date + 15 days and may not be before it', () => {
  assert.equal(validUntil('2026-12-01'), '2026-12-16');
  assert.equal(validUntil('2026-11-28'), '2026-12-13'); // row BG-0002 of 01-danh-sach-bao-gia.png
  assert.equal(validUntil('2026-11-20'), '2026-12-05'); // row BG-0003
  assert.equal(validUntil('2026-12-01', '2026-12-31'), '2026-12-31');
  refuses(() => validUntil('2026-12-01', '2026-11-30'), 'BR-1', MSG.validUntil);
});

test('AT-2 (domain): total = sum of the line amounts (03-chi-tiet-bao-gia-nhap.png: 8.190.000)', () => {
  assert.equal(quotationTotal(['2700000', '3400000', '2090000']), '8190000');
  assert.equal(quotationTotal(['2700000', '2090000']), '4790000');
  assert.equal(quotationTotal([]), '0');
});

test('AT-3 (domain): amount = qty × price × (1 − discount%), rounded to whole đồng, half up', () => {
  assert.equal(lineAmount(2, '1500000', 10), '2700000'); // the three rows on the screenshot
  assert.equal(lineAmount(4, '850000', 0), '3400000');
  assert.equal(lineAmount(1, '2200000', 5), '2090000');
  assert.equal(lineAmount(3, '333333', 5), '949999'); // 949999.05
  assert.equal(lineAmount('0.5', '3', 0), '2'); // 1.5 → 2 (the example of AT-3)
  assert.equal(lineAmount(1, '1001', 30), '701'); // 700.7 → 701
});

test('AT-4 (domain): discount 0 to 30 is accepted, above 30 refused with the screenshot message', () => {
  checkDiscount(0); checkDiscount(30); checkDiscount('29.99');
  refuses(() => checkDiscount(35), 'BR-4', 'Chiết khấu không được vượt quá 30%.');
  refuses(() => checkDiscount('30.01'), 'BR-4');
  refuses(() => checkDiscount(-1), 'BR-4');
});

test('AT-5 (domain): only a draft can change', () => {
  assertEditable('nhap');
  for (const s of ['da-gui', 'thang', 'thua'] as const) refuses(() => assertEditable(s), 'BR-5', 'Báo giá đã gửi khách hàng. Không sửa được nội dung.');
});

test('AT-8 (domain): a quotation without lines cannot be sent', () => {
  refuses(() => checkTransition('send', 'nhap', 0), 'BR-8');
  assert.equal(checkTransition('send', 'nhap', 1), 'da-gui');
});

test('AT-9 (domain): an item without a price is refused', () => {
  refuses(() => priceOf('00999', undefined), 'BR-9');
  refuses(() => priceOf('00999', '0'), 'BR-9');
  assert.equal(priceOf('00123', '1500000'), '1500000');
});

test('AT-11 (domain): won / lost only from sent', () => {
  refuses(() => checkTransition('win', 'nhap', 3), 'BR-11');
  refuses(() => checkTransition('lose', 'thang', 3), 'BR-11');
  assert.equal(checkTransition('win', 'da-gui', 3), 'thang');
  assert.equal(checkTransition('lose', 'da-gui', 3), 'thua');
});

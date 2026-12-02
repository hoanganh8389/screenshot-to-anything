// Rules of src/domain.ts against the numbers seen on the screenshots (examples/inventory/screenshots, synthetic).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { balances, checkIssue, checkQty, assertDraft, assertHasLines, RuleError } from '../src/domain.ts';

const refuses = (fn: () => unknown, rule: string, message?: string) => assert.throws(fn, (e: unknown) => e instanceof RuleError && e.rule === rule && (!message || e.message === message));

test('AT-1 (domain): stock card balances of 05-stock-card.png are 10, 2, 12, 32', () => {
  assert.deepEqual(balances([{ qtyIn: 10, qtyOut: 0 }, { qtyIn: 0, qtyOut: 8 }, { qtyIn: 10, qtyOut: 0 }, { qtyIn: 20, qtyOut: 0 }]), [10, 2, 12, 32]);
});

test('AT-3 (domain): issuing 8 of P-200 with 5 on hand is refused with the screenshot message; 5 is allowed', () => {
  const onHand = new Map([['item_p200', 5]]);
  refuses(() => checkIssue([{ itemId: 'item_p200', code: 'P-200', qty: 8 }], onHand), 'BR-3', 'Quantity exceeds stock on hand (5) for P-200.');
  checkIssue([{ itemId: 'item_p200', code: 'P-200', qty: 5 }], onHand);
  // two lines of the same item are added up first
  refuses(() => checkIssue([{ itemId: 'item_p200', code: 'P-200', qty: 3 }, { itemId: 'item_p200', code: 'P-200', qty: 3 }], onHand), 'BR-3');
  refuses(() => checkIssue([{ itemId: 'item_p300', code: 'P-300', qty: 1 }], new Map()), 'BR-3', 'Quantity exceeds stock on hand (0) for P-300.');
});

test('AT-8 (domain): quantity is a whole number greater than 0', () => {
  assert.equal(checkQty('20'), 20); assert.equal(checkQty(1), 1);
  for (const bad of [0, '0', '2.5', -1, 'abc', '', null]) refuses(() => checkQty(bad), 'BR-8');
});

test('AT-2 (domain): a posted document is locked, and posting needs a line', () => {
  assertDraft('draft');
  refuses(() => assertDraft('posted'), 'BR-2', 'Posted receipts and issues cannot be edited.');
  refuses(() => assertHasLines(0), 'BR-2');
});

// End-to-end: a store clerk uses the rebuilt app in a browser. Test names start with the AT id they prove (s2a verify).
import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/** The Status value on the core's detail screen (not the "Posted by" label next to it). */
const status = (page: Page) => page.locator('.bz-info > div').filter({ has: page.locator('dt', { hasText: /^Status$/ }) }).locator('dd');

// unique within a run even when Playwright restarts the worker after a failure (module state resets)
const base = Number(String(Date.now()).slice(-6)) * 10;
let n = 0;
async function newDoc(page: Page, kind: 'receipt' | 'issue') {
  const code = `${kind === 'receipt' ? 'GR' : 'GI'}-${base + ++n}`;
  await page.goto(`/#/stock.${kind}/list`);
  // core 0.7.8 wording: the list button is the create action ("Thêm goods receipt"), the form button the screen label ("Thêm receipts")
  await page.getByRole('button', { name: kind === 'receipt' ? /Thêm goods receipt/ : /Thêm goods issue/ }).click();
  await page.locator('#bz-f-code').fill(code);
  await page.locator('#bz-f-doc_date').fill('2026-12-02');
  await page.locator('#bz-f-warehouse').selectOption('main');
  await page.getByRole('dialog').getByRole('button', { name: kind === 'receipt' ? /Thêm receipts/ : /Thêm issues/ }).click();
  await expect(page.getByRole('heading', { name: code })).toBeVisible();
  return code;
}
async function addLine(page: Page, item: string, qty: string) {
  const form = page.getByRole('form', { name: 'Add line' });
  await form.getByLabel('Item code').selectOption(item);
  await form.getByLabel('Quantity').fill(qty);
  await form.getByRole('button', { name: '+ Add line' }).click();
  await expect(form.getByLabel('Item code')).toHaveValue('');
}
const onHand = async (page: Page, code: string) => {
  await page.goto('/#/stock.item/list');
  const row = page.getByRole('row').filter({ has: page.getByRole('cell', { name: code, exact: true }) });
  return (await row.getByRole('cell').nth(4).textContent())?.trim();
};

test('AT-2 (UI): posting a receipt adds to on hand and locks the receipt', async ({ page }) => {
  await newDoc(page, 'receipt');
  await addLine(page, 'P-100', '20');
  await page.getByRole('button', { name: 'Post receipt' }).click();
  await expect(status(page)).toHaveText('Posted');
  await expect(page.getByRole('form', { name: 'Add line' })).toHaveCount(0);
  await expect(page.getByText('Posted receipts and issues cannot be edited.')).toBeVisible();
  expect(await onHand(page, 'P-100')).toBe('20');
});

test('AT-3 (UI): an issue above stock on hand is refused with the screenshot message', async ({ page }) => {
  await newDoc(page, 'receipt'); await addLine(page, 'P-200', '5');
  await page.getByRole('button', { name: 'Post receipt' }).click();
  await expect(status(page)).toHaveText('Posted');
  await newDoc(page, 'issue'); await addLine(page, 'P-200', '8');
  await page.getByRole('button', { name: 'Post issue' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Quantity exceeds stock on hand (5) for P-200.' })).toBeVisible();
  await expect(status(page)).toHaveText('Draft');
});

test('AT-1 (UI): the stock card shows the running balance', async ({ page }) => {
  for (const q of ['3', '4']) { await newDoc(page, 'receipt'); await addLine(page, 'P-300', q); await page.getByRole('button', { name: 'Post receipt' }).click(); await expect(status(page)).toHaveText('Posted'); }
  await page.goto('/#/stock.card/list');
  const rows = page.getByRole('row').filter({ has: page.getByRole('cell', { name: 'P-300', exact: true }) });
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1).getByRole('cell').nth(5)).toHaveText('7');
  await page.screenshot({ path: 'screens/stock-card.png' });
});

test('screens (UI): a posted receipt, for the README', async ({ page }) => {
  await newDoc(page, 'receipt'); await addLine(page, 'P-100', '20'); await addLine(page, 'P-200', '2');
  await page.getByRole('button', { name: 'Post receipt' }).click();
  await expect(status(page)).toHaveText('Posted');
  await page.screenshot({ path: 'screens/receipt.png' });
});

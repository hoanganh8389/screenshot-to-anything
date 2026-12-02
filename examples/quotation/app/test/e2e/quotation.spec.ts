// End-to-end: a person uses the rebuilt app in a browser. Test names start with the AT id they prove (s2a verify).
import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

// unique within a run even when Playwright restarts the worker after a failure (module state resets)
const base = Number(String(Date.now()).slice(-6)) * 10;
let n = 0;
async function newQuotation(page: Page, customer = 'Công ty Mẫu An Bình') {
  const code = `BG-${base + ++n}`;
  await page.goto('/#/quote.quotation/list');
  await page.getByRole('button', { name: /Thêm báo giá/ }).click();
  await page.locator('#bz-f-code').fill(code);
  await page.locator('#bz-f-customer').fill(customer);
  await page.locator('#bz-f-quote_date').fill('2026-12-01');
  await page.getByRole('button', { name: 'Thêm báo giá' }).last().click();
  // the core opens the new record's detail page after saving
  await expect(page.getByRole('heading', { name: code })).toBeVisible();
  return code;
}
async function addLine(page: Page, item: string, qty: string, discount = '0', ok = true) {
  const form = page.getByRole('form', { name: 'Thêm dòng' });
  await form.getByLabel('Mặt hàng').selectOption(item);
  await form.getByLabel('Số lượng').fill(qty);
  await form.getByLabel('Chiết khấu %').fill(discount);
  await form.getByRole('button', { name: '+ Thêm dòng' }).click();
  if (ok) await expect(form.getByLabel('Mặt hàng')).toHaveValue(''); // the form clears once the server accepted the line
}
const asUser = async (page: Page, i: number) => { await page.evaluate((x) => sessionStorage.setItem('qa.user', String(x)), i); };

test('AT-2 / AT-3 (UI): lines are computed by the server and the total follows them', async ({ page }) => {
  await newQuotation(page);
  await addLine(page, '00123', '2', '10');
  await expect(page.getByRole('cell', { name: '2.700.000' }).first()).toBeVisible();
  await addLine(page, '00456', '4');
  await addLine(page, '00789', '1', '5');
  await expect(page.getByTestId('quote-total')).toHaveText('8.190.000');
  await page.getByRole('button', { name: 'Bỏ dòng 2' }).click();
  await expect(page.getByTestId('quote-total')).toHaveText('4.790.000');
  await expect(page.locator('.bz-info')).toContainText('4.790.000'); // header total refreshed too
});

test('AT-4 (UI): a discount above 30 is refused with the message seen on the screenshot', async ({ page }) => {
  await newQuotation(page);
  await addLine(page, '00123', '2', '35', false);
  await expect(page.getByRole('alert').filter({ hasText: 'Chiết khấu không được vượt quá 30%.' })).toBeVisible();
  await expect(page.getByText('Chưa có dòng nào.')).toBeVisible();
});

test('AT-5 / AT-11 (UI): after Gửi khách hàng the quotation is locked; it can then be marked won', async ({ page }) => {
  await newQuotation(page);
  await addLine(page, '00123', '1');
  await expect(page.getByTestId('quote-total')).toHaveText('1.500.000');
  await page.getByRole('button', { name: 'Gửi khách hàng' }).click();
  await expect(page.locator('.bz-info')).toContainText('Đã gửi');
  await expect(page.getByRole('form', { name: 'Thêm dòng' })).toHaveCount(0);
  await expect(page.getByText('Báo giá đã gửi khách hàng. Không sửa được nội dung.')).toBeVisible();
  await page.getByRole('button', { name: 'Đánh dấu thắng' }).click();
  await expect(page.locator('.bz-info')).toContainText('Thắng');
});

test('AT-12 (UI): the salesperson does not get a create button on the price list', async ({ page }) => {
  await page.goto('/#/quote.price-item/list');
  await expect(page.getByRole('cell', { name: '00123' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Thêm mặt hàng/ })).toHaveCount(0);
  await asUser(page, 1); // the sales manager
  await page.reload();
  await expect(page.getByLabel('Người dùng thử')).toHaveValue('1');
  await expect(page.getByRole('button', { name: /Thêm mặt hàng/ })).toBeVisible();
  await asUser(page, 0);
});

test('usability (UI): a line can be added with the keyboard only', async ({ page }) => {
  await newQuotation(page);
  const form = page.getByRole('form', { name: 'Thêm dòng' });
  await form.getByLabel('Mặt hàng').focus();
  await page.keyboard.press('ArrowDown'); // first item of the price list
  await page.keyboard.press('Tab'); await page.keyboard.type('3');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('quote-total')).not.toHaveText('0');
});

test('screens (UI): list, detail with lines, for the README', async ({ page }) => {
  const code = await newQuotation(page);
  await addLine(page, '00123', '2', '10'); await addLine(page, '00456', '4'); await addLine(page, '00789', '1', '5');
  await expect(page.getByTestId('quote-total')).toHaveText('8.190.000');
  await page.screenshot({ path: 'screens/detail.png' });
  await page.goto('/#/quote.quotation/list');
  await expect(page.getByRole('cell', { name: code })).toBeVisible();
  await page.screenshot({ path: 'screens/list.png' });
});

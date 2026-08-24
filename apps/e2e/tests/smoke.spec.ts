import { expect, test } from '@playwright/test';

const LIFF_URL = process.env['LIFF_URL'] ?? 'http://localhost:5174';
const API_URL = process.env['API_URL'] ?? 'http://localhost:8787';

test('API health reports a live database', async ({ request }) => {
  const res = await request.get(`${API_URL}/health`);
  expect(res.status()).toBe(200);
  expect(await res.json()).toMatchObject({ ok: true, db: 'up' });
});

test('admin shell renders in Thai', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('เรือนจำ');
});

test('LIFF shell renders in Thai', async ({ page }) => {
  await page.goto(LIFF_URL);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('เรือนจำ');
});

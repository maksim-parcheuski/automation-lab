import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Star pin' }).click();
});

test('cart contains the selected product', async ({ page }) => {
  const cart = page.getByRole('region', { name: 'Cart' });
  await expect(cart.getByRole('listitem')).toContainText('Star pin × 1');
});

// TODO: add tests for repeated additions, removal, coupons and checkout.

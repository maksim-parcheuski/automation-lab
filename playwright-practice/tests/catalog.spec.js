import { test, expect } from '@playwright/test';

test('adding a Moon mug updates the total', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Moon mug' }).click();
  await expect(page.getByTestId('total')).toHaveText('$20.00');
});

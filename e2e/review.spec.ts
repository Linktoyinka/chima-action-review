import { expect, test } from '@playwright/test';

test('a reviewer clears a held refund, tightens policy and sees the baseline', async ({ page }) => {
  await page.goto('/');

  const waiting = page.getByRole('region', { name: 'Waiting for review' });
  await expect(waiting.getByRole('listitem')).toHaveCount(7);
  await expect(page.getByRole('heading', { level: 2, name: /First Interstate/ })).toBeVisible();

  // Edit the amount on a held refund and approve it.
  await waiting.getByRole('button', { name: /Tidewater Brewing/ }).click();
  await expect(page.getByText('Refund of $512.80 is over the $150.00 limit')).toBeVisible();
  await page.getByLabel('Amount to refund').fill('500');
  await page.getByRole('button', { name: /Approve and run/ }).click();
  await expect(waiting.getByRole('listitem')).toHaveCount(6);

  // Tighten policy: hold actions on new accounts too.
  await page.getByRole('tab', { name: 'Policy' }).click();
  await page.getByLabel('Account under 60 days old').check();
  await expect(page.getByText(/more held than the live policy/)).toBeVisible();
  await page.getByRole('button', { name: 'Apply to live agents' }).click();
  await expect(page.getByText('This is the live policy.')).toBeVisible();

  await page.getByRole('tab', { name: 'Baseline' }).click();
  await expect(page.getByRole('table')).toContainText('Refund');
  await expect(page.getByText(/hold on "account under 60 days old"/)).toBeVisible();
});

test('the layout has no sideways scroll', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

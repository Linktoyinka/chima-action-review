import { expect, test } from '@playwright/test';

test('a reviewer clears a held refund, tightens policy and sees the baseline', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');

  const waiting = page.getByRole('region', { name: 'Waiting for review' });
  await expect(waiting.getByRole('listitem')).toHaveCount(7);
  // Desktop opens on the first held action; a phone opens on the list.
  if (!isMobile) {
    await expect(page.getByRole('heading', { level: 2, name: /First Interstate/ })).toBeVisible();
  }

  // Edit the amount on a held refund and approve it.
  await waiting.getByRole('button', { name: /Tidewater Brewing/ }).click();
  await expect(page.getByText('Refund of $512.80 is over the $150.00 limit')).toBeVisible();
  await page.getByLabel('Amount to refund').fill('500');
  await page.getByRole('button', { name: /Approve and run/ }).click();
  if (isMobile) await page.getByRole('button', { name: /All actions/ }).click();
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

test('on a phone the detail replaces the list and Back returns to it', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'phone layout only');
  await page.goto('/');
  const list = page.getByRole('navigation', { name: 'Agent actions' });
  await list.getByRole('button', { name: /Tidewater Brewing/ }).click();
  await expect(list).toBeHidden();
  await expect(page.getByRole('heading', { level: 2, name: /September refund/ })).toBeVisible();
  await page.getByRole('button', { name: /All actions/ }).click();
  await expect(list).toBeVisible();
});

test('on a desktop the list scrolls on its own, not the page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop layout only');
  await page.goto('/');
  const list = page.getByRole('navigation', { name: 'Agent actions' });
  await list.hover();
  await page.mouse.wheel(0, 600);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('the next action opens at its top', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) {
    await page.getByRole('button', { name: /Fernhill Coffee/ }).click();
  }
  const scrolled = () =>
    page.evaluate(() =>
      Math.max(window.scrollY, document.querySelector('[class*="Queue_main"]')?.scrollTop ?? 0),
    );
  const approve = page.getByRole('button', { name: /Approve and run/ });
  await approve.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 2000);
  await approve.click();
  await expect.poll(scrolled).toBeGreaterThan(0);
  await page.getByRole('button', { name: /Next waiting: Kaimana Surf School/ }).click();
  await expect(page.getByRole('heading', { level: 2, name: /6 missing hours/ })).toBeVisible();
  await expect.poll(scrolled).toBe(0);
});

test('the layout has no sideways scroll', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

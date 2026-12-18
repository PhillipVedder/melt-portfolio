import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';

const file = pathToFileURL('index.html');

test('opening the project file reaches the running practice sandbox', async ({ page }) => {
  await page.goto(file.href + '?practice=1', { waitUntil: 'commit' });
  await expect(page).toHaveURL('http://127.0.0.1:4317/?practice=1');
  await expect(page.getByRole('heading', { name: 'Allocation map' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review transfer' })).toBeEnabled();
});

test('the project file explains how to start Melt if the server is stopped', async ({ page }) => {
  await page.route('http://127.0.0.1:4317/**', (route) => route.abort());
  await page.goto(file.href);
  await expect(page.getByText('Open Melt.command')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Melt in your browser' })).toHaveAttribute(
    'href',
    'http://127.0.0.1:4317/',
  );
});

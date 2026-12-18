import { expect, test } from '@playwright/test';
import express from 'express';
import { once } from 'node:events';

test('the public build works under its project path without a data service', async ({ page }) => {
  const app = express();
  app.use('/melt-portfolio', express.static('dist-demo'));
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No local test port');
    const url = 'http://127.0.0.1:' + address.port + '/melt-portfolio/';
    const unexpected: string[] = [];
    page.on('request', (request) => {
      if (!request.url().startsWith(url)) unexpected.push(request.url());
    });
    page.on('response', (response) => {
      if (response.status() >= 400) unexpected.push(response.url());
    });
    await page.goto(url);
    await expect(page.getByRole('button', { name: 'Practice prices' })).toBeVisible();
    await expect(page.locator('.brand img')).toHaveJSProperty('complete', true);
    await expect(page.locator('.asset-legend button')).toHaveCount(6);
    await page.getByRole('button', { name: 'Review transfer' }).click();
    await page.getByRole('button', { name: 'Confirm transfer' }).click();
    await page.reload();
    await expect(page.locator('.asset-legend')).toContainText('26.0%');
    await page.getByRole('button', { name: 'Practice prices' }).click();
    await expect(page.getByRole('link', { name: 'Local setup' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Return to Finnhub' })).toHaveCount(0);
    expect(unexpected).toEqual([]);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

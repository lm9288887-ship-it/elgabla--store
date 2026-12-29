const { test, expect } = require('@playwright/test');

test('GitHub Pages routes, media, interactions, console/network and responsive layout', async ({ page }, testInfo) => {
  const errors = { page: [], console: [], failedRequests: [], badResponses: [], externalFailures: [] };
  const base = new URL('http://127.0.0.1:4173/elgabla--store/');
  const isFirstParty = value => {
    try { return new URL(value).origin === base.origin; } catch { return false; }
  };

  page.on('pageerror', error => errors.page.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.console.push(message.text());
  });
  page.on('requestfailed', request => {
    const item = { url: request.url(), error: request.failure()?.errorText || 'request failed' };
    (isFirstParty(request.url()) ? errors.failedRequests : errors.externalFailures).push(item);
  });
  page.on('response', response => {
    if (response.status() < 400) return;
    const item = { status: response.status(), url: response.url() };
    (isFirstParty(response.url()) ? errors.badResponses : errors.externalFailures).push(item);
  });

  await page.goto('./#categories', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/الجبلاوي/);
  await expect(page.locator('#categories')).toBeVisible();
  await expect(page.locator('.rack-card')).toHaveCount(4);
  await expect(page.locator('#categories .filter')).toHaveCount(5);

  // Every literal in-page link must point to a real element.
  const brokenAnchors = await page.locator('a[href^="#"]').evaluateAll(links =>
    links.map(link => link.getAttribute('href'))
      .filter(href => href && href !== '#' && !document.getElementById(decodeURIComponent(href.slice(1))))
  );
  expect(brokenAnchors).toEqual([]);

  // The category filters remain visible and actually filter the available products.
  await page.locator('#categories [data-cat="حريمي"]').click();
  await expect(page.locator('#products .empty')).toBeVisible();
  await page.locator('#categories [data-cat="all"]').click();
  await expect(page.locator('#products .product')).toHaveCount(4);

  // Rack front/back switch and product quick view.
  await page.locator('#viewBack').click();
  await expect(page.locator('.rack-view-switch')).toHaveAttribute('data-active', 'back');
  await page.locator('#viewFront').click();
  await expect(page.locator('.rack-view-switch')).toHaveAttribute('data-active', 'front');
  await page.locator('.rack-card').first().click();
  await expect(page.locator('#quickView')).toHaveClass(/open/);
  await page.locator('#quickBack').click();
  await expect(page.locator('.quick-view-switch')).toHaveAttribute('data-active', 'back');
  await page.locator('#quickClose').click();
  await expect(page.locator('#quickView')).not.toHaveClass(/open/);

  // Theme control must change once per click and retain the existing light/dark feature.
  await page.locator('#themeToggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#themeToggle')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#themeToggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('#themeToggle')).toHaveAttribute('aria-pressed', 'false');

  // Cart drawer and its touch fields remain available.
  await page.locator('#openCart').click();
  await expect(page.locator('#drawer')).toHaveClass(/open/);
  await expect(page.locator('#customerName')).toBeVisible();
  await expect(page.locator('#customerPhone')).toBeVisible();
  await expect(page.locator('#customerAddress')).toBeVisible();
  await page.locator('#closeCart').click();
  await expect(page.locator('#drawer')).not.toHaveClass(/open/);

  // Mobile navigation opens and closes after selecting an in-page section.
  const menuButton = page.locator('#menuToggle');
  if (await menuButton.isVisible()) {
    await menuButton.click();
    await expect(page.locator('#mainNav')).toHaveClass(/is-open/);
    await page.locator('#mainNav a[href="#categories"]').click();
    await expect(page.locator('#mainNav')).not.toHaveClass(/is-open/);
  }

  // Load all local hoodie faces, including lazy-loaded back views, and verify the GH Pages base path.
  await page.locator('.rack-product-image').evaluateAll(images => images.forEach(image => { image.loading = 'eager'; }));
  await page.waitForFunction(() => [...document.querySelectorAll('.rack-product-image')].every(image => image.complete), null, { timeout: 20000 });
  const localImages = await page.locator('.rack-product-image').evaluateAll(images => images.map(image => ({
    src: image.currentSrc || image.src,
    width: image.naturalWidth,
    height: image.naturalHeight
  })));
  expect(localImages).toHaveLength(8);
  expect(localImages.every(image => image.width > 0 && image.height > 0)).toBe(true);
  expect(localImages.every(image => new URL(image.src).pathname.startsWith('/elgabla--store/assets/hoodies/'))).toBe(true);

  // Sticky header remains at the viewport top while scrolling.
  await page.evaluate(() => window.scrollTo(0, 500));
  const headerTop = await page.locator('.header').evaluate(element => element.getBoundingClientRect().top);
  expect(Math.abs(headerTop)).toBeLessThanOrEqual(1);

  // The document itself must not overflow horizontally at common phone/tablet/desktop widths.
  const original = page.viewportSize() || { width: 390, height: 844 };
  for (const width of [320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(40);
    const metrics = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth
    }));
    expect(metrics.document, 'Horizontal document overflow at ' + width + 'px: ' + JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.viewport + 1);
    expect(metrics.body, 'Body horizontal overflow at ' + width + 'px: ' + JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.viewport + 1);
  }
  await page.setViewportSize(original);

  // Attach the actual console/network audit for later inspection in Actions artifacts.
  await testInfo.attach('browser-network-console-diagnostics.json', {
    body: Buffer.from(JSON.stringify(errors, null, 2)),
    contentType: 'application/json'
  });
  expect(errors.page, 'Uncaught page errors').toEqual([]);
  expect(errors.failedRequests, 'Failed first-party requests').toEqual([]);
  expect(errors.badResponses, 'First-party HTTP errors').toEqual([]);
  const jsConsoleErrors = errors.console.filter(message => !/Failed to load resource|net::ERR_/i.test(message));
  expect(jsConsoleErrors, 'JavaScript console errors').toEqual([]);
});

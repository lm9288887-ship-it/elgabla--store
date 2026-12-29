const { test, expect } = require('@playwright/test');

test('GitHub Pages routes, media, interactions, console/network and responsive layout', async ({ page }, testInfo) => {
  const errors = { page: [], console: [], warnings: [], failedRequests: [], badResponses: [], externalFailures: [], imageFailures: [] };
  const base = new URL('http://127.0.0.1:4173/elgabla--store/');
  const isFirstParty = value => {
    try { return new URL(value).origin === base.origin; } catch { return false; }
  };

  page.on('pageerror', error => errors.page.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.console.push(message.text());
    if (message.type() === 'warning') errors.warnings.push(message.text());
  });
  page.on('requestfailed', request => {
    const item = { url: request.url(), resourceType: request.resourceType(), error: request.failure()?.errorText || 'request failed' };
    (isFirstParty(request.url()) ? errors.failedRequests : errors.externalFailures).push(item);
  });
  page.on('response', response => {
    if (response.request().resourceType() === 'image' && response.status() >= 400) {
      errors.imageFailures.push({ status: response.status(), url: response.url() });
    }
    if (response.status() < 400) return;
    const item = { status: response.status(), url: response.url(), resourceType: response.request().resourceType() };
    (isFirstParty(response.url()) ? errors.badResponses : errors.externalFailures).push(item);
  });
  page.on('requestfailed', request => {
    if (request.resourceType() === 'image' && isFirstParty(request.url())) {
      errors.imageFailures.push({ status: 'request-failed', url: request.url(), resourceType: request.resourceType(), error: request.failure()?.errorText || 'request failed' });
    }
  });

  await page.goto('./#categories', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/الجبلاوي/);
  await expect(page.locator('#categories')).toBeVisible();
  await expect(page.locator('.rack-card')).toHaveCount(4);
  await expect(page.locator('.quick-strip__item')).toHaveCount(4);
  await expect(page.locator('.editorial-hero')).toBeVisible();
  await expect(page.locator('.editorial-hero__actions a')).toHaveCount(2);
  const watermarkOpacity = await page.locator('.editorial-hero').evaluate(el => Number(getComputedStyle(el, '::before').opacity));
  expect(watermarkOpacity, 'Light editorial watermark opacity').toBeGreaterThanOrEqual(0.03);
  expect(watermarkOpacity, 'Light editorial watermark opacity').toBeLessThanOrEqual(0.05);



  // One shared tooltip morphs between product progress and compact control labels.
  const morphTip = page.locator('#morphTooltip');
  await page.locator('.rack-card').first().focus();
  await expect(morphTip).toHaveAttribute('aria-hidden', 'false');
  await expect(morphTip.locator('.morph-tooltip__title')).toContainText('Heather Grey Oversized Hoodie');
  await expect(morphTip).toHaveAttribute('data-variant', 'progress');
  await page.locator('#viewBack').focus();
  await expect(morphTip.locator('.morph-tooltip__title')).toContainText('الواجهة الخلفية');
  await expect(morphTip).toHaveAttribute('data-variant', 'label');
  const morphTransition = await morphTip.evaluate(el => getComputedStyle(el).transitionProperty);
  expect(morphTransition).toContain('width');
  await page.locator('#rackTrack').focus();
  await expect(morphTip).toHaveAttribute('aria-hidden', 'true');

  // Quick strip opens the selected product after the shared tooltip interaction checks.
  await page.locator('.quick-strip__item').nth(1).click();
  await expect(page.locator('#quickView')).toHaveClass(/open/);
  await expect(page.locator('#quickName')).toContainText('Royal Blue Oversized Hoodie');
  const overlayStack = await page.evaluate(() => ({
    header: Number(getComputedStyle(document.querySelector('.header')).zIndex),
    quickView: Number(getComputedStyle(document.querySelector('#quickView')).zIndex),
    drawer: Number(getComputedStyle(document.querySelector('#drawer')).zIndex)
  }));
  expect(overlayStack.quickView).toBeGreaterThan(overlayStack.header);
  expect(overlayStack.drawer).toBeGreaterThan(overlayStack.header);
  await page.locator('#quickClose').click();
  await expect(page.locator('#quickView')).not.toHaveClass(/open/);


  await expect(page.locator('#categories .filter')).toHaveCount(5);

  // Search must narrow the actual product cards and restore the full collection when cleared.
  await page.locator('#searchOpen').click();
  await page.locator('#search').fill('Heather Grey');
  await expect(page.locator('#products .product')).toHaveCount(1);
  await expect(page.locator('#products .product h3').first()).toContainText('Heather Grey');
  await page.locator('#search').fill('');
  await expect(page.locator('#products .product')).toHaveCount(4);
  await page.locator('#searchClose').click();


  // Search overlay matches Arabic color aliases and numeric product codes.
  await page.locator('#searchOpen').click();
  await expect(page.locator('#searchOverlay')).toHaveClass(/open/);
  await page.locator('#search').fill('102');
  await expect(page.locator('#searchResults .search-result')).toHaveCount(1);
  await expect(page.locator('#searchResults')).toContainText('Royal Blue');
  await page.locator('#search').fill('رمادي');
  await expect(page.locator('#searchResults .search-result')).toHaveCount(1);
  await page.locator('#searchResults .search-result').click();
  await expect(page.locator('#quickView')).toHaveClass(/open/);
  await expect(page.locator('#quickName')).toContainText('Heather Grey');
  await page.locator('#quickClose').click();
  await expect(page.locator('#categories')).toHaveCSS('overflow-x', 'auto');
  await expect(page.locator('#collectionSeason')).toContainText('شتاء 2027 · 4 قطع');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://lm9288887-ship-it.github.io/elgabla--store/assets/hoodies/heather-grey-front.webp');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  await page.evaluate(() => addToCart(101, 'M'));
  await expect(page.locator('#toast')).toHaveClass(/show/);
  await page.locator('#toastCart').click();
  await expect(page.locator('#drawer')).toHaveClass(/open/);
  await expect(page.locator('#cartItems .cart-line')).toHaveCount(1);
  await page.locator('#closeCart').click();
  await page.locator('#products .product-image img').evaluateAll(images => images.forEach(img => { img.loading='eager'; }));
  await expect.poll(() => page.locator('#products .product-image.is-loaded').count()).toBe(4);


  // Product-specific share pages expose crawler-readable OG/Twitter metadata and deep links.
  for (const id of [101, 102, 103, 104]) {
    const response = await page.request.get(new URL('share/' + id + '/', base).href);
    expect(response.ok(), 'Product share page ' + id).toBeTruthy();
    const shareHtml = await response.text();
    expect(shareHtml).toContain('property="og:title"');
    expect(shareHtml).toContain('property="og:image"');
    expect(shareHtml).toContain('?product=' + id);
  }
  await page.goto('./?product=103', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#quickView')).toHaveClass(/open/);
  await expect(page.locator('#quickName')).toContainText('Mauve');
  await page.locator('#quickClose').click();
  await page.goto('./#categories', { waitUntil: 'domcontentloaded' });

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

  // Film-peel save button: peel on save, reverse on unsave, and keep the favorite state persisted.
  const filmSave = page.locator('#products .film-save').first();
  const savedProductId = Number(await filmSave.getAttribute('data-product-id'));
  await expect(filmSave).toHaveAttribute('aria-pressed', 'false');
  await filmSave.click();
  await expect.poll(() => page.locator('#products .film-save').first().getAttribute('aria-pressed')).toBe('true');
  await expect(page.locator('#products .film-save').first()).toHaveClass(/active/);
  const savedFavorites = await page.evaluate(() => JSON.parse(localStorage.getItem('elgablawy-favorites') || '[]'));
  expect(savedFavorites).toContain(savedProductId);
  await page.locator('#products .film-save').first().click();
  await expect.poll(() => page.locator('#products .film-save').first().getAttribute('aria-pressed')).toBe('false');
  const unsavedFavorites = await page.evaluate(() => JSON.parse(localStorage.getItem('elgablawy-favorites') || '[]'));
  expect(unsavedFavorites).not.toContain(savedProductId);

  // Header remains balanced and single-row at the requested mobile and desktop widths.
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: width===390?844:800 });
    const layout = await page.evaluate(() => {
      const box = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,centerX:(r.left+r.right)/2}; };
      const rowCenters = selector => [...document.querySelector(selector).children].filter(el => getComputedStyle(el).display !== 'none').map(el => {
        const r = el.getBoundingClientRect(); return (r.top + r.bottom) / 2;
      });
      return {header:box('.header'),logo:box('.header>.logo'),actions:box('.header>.actions'),menu:box('.header>.menu-toggle'),links:box('.header>.links'),actionRows:rowCenters('.header>.actions'),linkRows:rowCenters('.header>.links')};
    });
    expect(Math.abs(layout.logo.centerX - width/2), 'Centered logo at '+width+'px').toBeLessThanOrEqual(2);
    expect(layout.actions.left).toBeGreaterThanOrEqual(layout.header.left);
    expect(layout.actions.right).toBeLessThanOrEqual(layout.header.right);
    expect(layout.actionRows.every(y => Math.abs(y-layout.actionRows[0]) <= 1), 'Search/cart must not wrap at '+width+'px').toBe(true);
    if(width===390){
      expect(layout.menu.left).toBeGreaterThan(layout.logo.right);
      expect(layout.actions.right).toBeLessThan(layout.logo.left);
      expect(Math.abs(layout.actions.top + layout.actions.bottom - layout.logo.top - layout.logo.bottom), 'Search/cart and logo must share one header row').toBeLessThanOrEqual(4);
      expect(layout.links.bottom-layout.links.top).toBeLessThanOrEqual(1);
    }else{
      expect(layout.actions.right).toBeLessThan(layout.logo.left);
      expect(layout.links.left).toBeGreaterThan(layout.logo.right);
      expect(layout.links.left-layout.logo.right).toBeGreaterThanOrEqual(16);
      expect(layout.logo.left-layout.actions.right).toBeGreaterThanOrEqual(16);
      expect(layout.links.right).toBeLessThanOrEqual(layout.header.right);
      expect(layout.linkRows.every(y => Math.abs(y-layout.linkRows[0]) <= 1), 'Desktop nav must stay on one row').toBe(true);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator('.rack-track').evaluate(el => getComputedStyle(el).touchAction)).toMatch(/pan-y/);
  const previewPlacement = await page.locator('.rack-view-switch').evaluate(el => {
    const rail = document.getElementById('rackTrack').getBoundingClientRect(), toggle = el.getBoundingClientRect();
    return { parent: el.parentElement.className, top: toggle.top, bottom: toggle.bottom, railBottom: rail.bottom };
  });
  expect(previewPlacement.parent).toBe('rack-preview-bar');
  expect(previewPlacement.top).toBeGreaterThanOrEqual(previewPlacement.railBottom - 1);
  const rackUiBounds = await page.evaluate(() => {
    const rect = selector => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
    };
    const buttonRects = [...document.querySelectorAll('#viewFront,#viewBack')].map(el => {
      const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width};
    });
    const meta = document.querySelector('.rack-meta').getBoundingClientRect();
    const guide = document.querySelector('.rack-meta-guide').getBoundingClientRect();
    return {
      section:rect('.editorial-rack.closet-layout'),
      meta:{left:meta.left,right:meta.right},guide:{left:guide.left,right:guide.right},
      preview:rect('.rack-preview-bar'),bottom:rect('.rack-bottom'),buttonRects,
      viewport:document.documentElement.clientWidth
    };
  });
  expect(rackUiBounds.section.left).toBeGreaterThanOrEqual(0);
  expect(rackUiBounds.section.right).toBeLessThanOrEqual(rackUiBounds.viewport);
  expect(rackUiBounds.meta.left).toBeGreaterThanOrEqual(0);
  expect(rackUiBounds.meta.right).toBeLessThanOrEqual(rackUiBounds.viewport);
  expect(rackUiBounds.guide.left).toBeGreaterThanOrEqual(rackUiBounds.meta.left);
  expect(rackUiBounds.guide.right).toBeLessThanOrEqual(rackUiBounds.meta.right);
  expect(rackUiBounds.preview.left).toBeGreaterThanOrEqual(0);
  expect(rackUiBounds.preview.right).toBeLessThanOrEqual(rackUiBounds.viewport);
  expect(rackUiBounds.buttonRects.every(r => r.width >= 42 && r.left >= rackUiBounds.preview.left && r.right <= rackUiBounds.preview.right)).toBe(true);
  expect(rackUiBounds.bottom.left).toBeGreaterThanOrEqual(0);
  expect(rackUiBounds.bottom.right).toBeLessThanOrEqual(rackUiBounds.viewport);
  expect(rackUiBounds.bottom.height).toBeGreaterThan(40);


  // Rack front/back switch and product quick view.
  await page.locator('#viewBack').click();
  await expect(page.locator('.rack-view-switch')).toHaveAttribute('data-active', 'back');
  await page.locator('#viewFront').click();
  await expect(page.locator('.rack-view-switch')).toHaveAttribute('data-active', 'front');
  const firstRackCard = page.locator('.rack-card').first();
  if (!testInfo.project.use.isMobile) {
    await firstRackCard.scrollIntoViewIfNeeded();
    const dragBox = await firstRackCard.boundingBox();
    await page.locator('.rack-track').evaluate(el => {
      let dragOrigin = 0;
      el.dataset.testDragExceeded = 'false';
      el.addEventListener('pointerdown', event => { dragOrigin = event.clientX; }, true);
      el.addEventListener('pointermove', event => {
        if (event.buttons && Math.abs(event.clientX - dragOrigin) > 10) el.dataset.testDragExceeded = 'true';
      }, true);
    });
    await page.mouse.move(dragBox.x + dragBox.width / 2, dragBox.y + dragBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(dragBox.x + dragBox.width / 2 - 26, dragBox.y + dragBox.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator('.rack-track')).toHaveAttribute('data-test-drag-exceeded', 'true');
    await expect(page.locator('#quickView'), 'Dragging across a rack item must not open product details').not.toHaveClass(/open/);
  }
  if (testInfo.project.use.isMobile) {
    await firstRackCard.scrollIntoViewIfNeeded();
    const cardBox = await firstRackCard.boundingBox();
    await page.touchscreen.tap(cardBox.x + cardBox.width / 2, cardBox.y + Math.min(150, cardBox.height / 2));
  } else {
    await firstRackCard.click();
  }
  await expect(page.locator('#quickView')).toHaveClass(/open/);
  await page.locator('#quickBack').click();
  await expect(page.locator('.quick-view-switch')).toHaveAttribute('data-active', 'back');
  await expect(page.locator('.quick-view-switch').locator('xpath=..')).toHaveClass(/quick-image-wrap/);
  await page.locator('#quickClose').click();
  await expect(page.locator('#quickView')).not.toHaveClass(/open/);

  // Theme control now lives with the navigation; open the mobile menu before using it.
  const themeToggle = page.locator('#themeToggle');
  if (!(await themeToggle.isVisible())) await page.locator('#menuToggle').click();
  await themeToggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'true');
  const darkImagePaint = await page.locator('.rack-product-image').first().evaluate(img => {
    const image = getComputedStyle(img), stage = getComputedStyle(img.closest('.rack-visual'));
    return {filter:image.filter,blend:image.mixBlendMode,background:stage.backgroundColor,before:getComputedStyle(document.querySelector('#themeToggle'),'::before').content,after:getComputedStyle(document.querySelector('#themeToggle'),'::after').content};
  });
  expect(darkImagePaint.filter).not.toContain('invert(');
  expect(darkImagePaint.blend).toBe('normal');
  expect(darkImagePaint.before).toBe('none');
  expect(darkImagePaint.after).toBe('none');
  await expect(themeToggle).toHaveAttribute('data-state', 'dark');
  await expect(themeToggle.locator('.theme-thumb')).toBeVisible();
  await expect(themeToggle.locator('.theme-pixel-icon--moon span')).toHaveCount(49);
  await expect(themeToggle.locator('.theme-pixel-icon--sun span')).toHaveCount(49);
  await expect(themeToggle).toBeVisible();
  await page.waitForTimeout(620);
  const darkThumbLeft = await themeToggle.locator('.theme-thumb').evaluate(el => el.getBoundingClientRect().left - el.closest('#themeToggle').getBoundingClientRect().left);
  await expect(page.locator('#mainNav')).toHaveClass(/is-open/);
  await themeToggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
  const lightImagePaint = await page.locator('.rack-product-image').first().evaluate(img => {
    const image = getComputedStyle(img), stage = getComputedStyle(img.closest('.rack-visual'));
    const channels = stage.backgroundColor.match(/[\d.]+/g)?.map(Number) || [];
    return {filter:image.filter,blend:image.mixBlendMode,background:stage.backgroundColor,channels};
  });
  expect(lightImagePaint.filter).not.toContain('invert(');
  expect(lightImagePaint.blend).toBe('normal');
  expect(lightImagePaint.background).toBe('rgb(250, 249, 246)');
  const heroImageWidth = await page.locator('.editorial-hero__image').evaluate(img => img.naturalWidth);
  expect(heroImageWidth).toBeGreaterThan(0);

  await expect(themeToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(themeToggle).toHaveAttribute('data-state', 'light');
  await page.waitForTimeout(620);
  const lightThumbLeft = await themeToggle.locator('.theme-thumb').evaluate(el => el.getBoundingClientRect().left - el.closest('#themeToggle').getBoundingClientRect().left);
  expect(lightThumbLeft).toBeGreaterThan(darkThumbLeft + 24);
  if (await page.locator('#mainNav').evaluate(el => el.classList.contains('is-open'))) await page.locator('#menuToggle').click();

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


  // ALLAQA-inspired Lookbook editions switch the actual preview and content without reload.
  await expect(page.locator('#lookbook')).toBeVisible();
  await expect(page.locator('.lookbook-product-tab')).toHaveCount(4);
  await page.locator('[data-edition="cool"]').click();
  await expect(page.locator('.lookbook-product-tab')).toHaveCount(2);
  await page.locator('[data-look-product="102"]').click();
  await expect(page.locator('#lookbookImage')).toHaveAttribute('src', /royal-blue-front/);
  await page.locator('#lookbookBack').click();
  await expect(page.locator('#lookbookBack')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#lookbookImage')).toHaveAttribute('src', /royal-blue-back/);
  await page.locator('[data-look-size="L"]').click();
  await expect(page.locator('[data-look-size="L"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#lookbookAvailability')).toContainText('قيد التأكيد');
  await page.locator('[data-edition="earth"]').click();
  await expect(page.locator('.lookbook-product-tab')).toHaveCount(2);
  await expect(page.locator('#lookbookName')).toContainText('Mauve');
  await page.locator('[data-edition="core"]').click();
  await expect(page.locator('.lookbook-product-tab')).toHaveCount(4);

  // The Bundle Drawer combines multiple colour/size selections into the existing cart.
  await page.locator('#bundleOpen').click();
  await expect(page.locator('#bundleDrawer')).toHaveClass(/open/);
  await page.locator('#bundleGrid [data-bundle-id="101"] .bundle-choice').check();
  await page.locator('#bundleGrid [data-bundle-id="104"] .bundle-choice').check();
  await page.locator('#bundleGrid [data-bundle-id="101"] .bundle-size').selectOption('L');
  await expect(page.locator('#bundleCount')).toHaveText('2');
  await expect(page.locator('#bundleTotal')).toContainText('بعد اعتماد الأسعار');
  await page.locator('#bundleAdd').click();
  await expect(page.locator('#drawer')).toHaveClass(/open/);
  await expect(page.locator('#cartItems .cart-line')).toHaveCount(2);
  await expect(page.locator('#cartItems')).toContainText('Forest Green');
  await page.locator('#closeCart').click();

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
    await page.setViewportSize({ width, height: width===390?844:width===1280?800:900 });
    await page.waitForTimeout(40);
    const metrics = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      bodyViewport: document.body.clientWidth,
      body: document.body.scrollWidth
}));
    expect(metrics.document, 'Horizontal document overflow at ' + width + 'px: ' + JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.viewport);
    expect(metrics.body, 'Body horizontal overflow at ' + width + 'px: ' + JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.bodyViewport);
  }
  await page.setViewportSize(original);

  // The custom GitHub Pages 404 keeps project-base links and section anchors intact.
  await page.goto('./404.html', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/الصفحة مش موجودة/);
  await page.locator('[data-return-home]').click();
  await expect(page).toHaveURL(url => url.pathname === '/elgabla--store/' && url.hash === '#home');
  await expect(page.locator('#home')).toBeVisible();
  await page.goto('./404.html', { waitUntil: 'domcontentloaded' });
  await page.locator('a[href="./#categories"]').click();
  await expect(page).toHaveURL(url => url.pathname === '/elgabla--store/' && url.hash === '#categories');
  await expect(page.locator('#categories')).toBeVisible();

  // Attach the actual console/network audit for later inspection in Actions artifacts.
  await testInfo.attach('browser-network-console-diagnostics.json', {
    body: Buffer.from(JSON.stringify(errors, null, 2)),
    contentType: 'application/json'
  });
  expect(errors.page, 'Uncaught page errors').toEqual([]);
  expect(errors.failedRequests, 'Failed first-party requests').toEqual([]);
  expect(errors.badResponses, 'First-party HTTP errors').toEqual([]);
  expect(errors.imageFailures, 'Image 404/HTTP failures').toEqual([]);
  const failedExternalAssets = errors.externalFailures.filter(item => ['image', 'font', 'stylesheet', 'script'].includes(item.resourceType));
  expect(failedExternalAssets, 'External image/font/style/script HTTP or network failures').toEqual([]);
  expect(errors.warnings, 'Browser console warnings').toEqual([]);
  expect(errors.console, 'Browser console errors').toEqual([]);
});

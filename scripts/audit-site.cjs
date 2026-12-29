'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const count = (pattern, value) => [...value.matchAll(pattern)].length;

check(/^<!doctype html>/i.test(html.trimStart()), 'index.html must start with an HTML5 doctype.');
check(count(/<html\b/gi, html) === 1 && count(/<\/html>/gi, html) === 1, 'Expected exactly one html root.');
check(count(/<head\b/gi, html) === 1 && count(/<\/head>/gi, html) === 1, 'Expected exactly one head element.');
check(count(/<body\b/gi, html) === 1 && count(/<\/body>/gi, html) === 1, 'Expected exactly one body element.');
check(count(/<main\b/gi, html) === 1 && count(/<\/main>/gi, html) === 1, 'Expected exactly one semantic main element.');

const htmlEnd = html.toLowerCase().lastIndexOf('</html>');
check(htmlEnd >= 0 && html.slice(htmlEnd + 7).trim() === '', 'No content may appear after </html>.');
const headEnd = html.toLowerCase().indexOf('</head>');
const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)];
check(styles.every(style => style.index < headEnd), 'All stylesheet blocks must be in the document head.');
for (const [i, match] of styles.entries()) {
  const css = match[1].replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0, minDepth = 0;
  for (const char of css) {
    if (char === '{') depth++;
    if (char === '}') { depth--; minDepth = Math.min(minDepth, depth); }
  }
  check(depth === 0 && minDepth === 0, 'Unbalanced CSS braces in style block ' + (i + 1) + '.');
}

const ids = [...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]);
const duplicatedIds = ids.filter((id, index) => ids.indexOf(id) !== index);
check(duplicatedIds.length === 0, 'Duplicate IDs: ' + [...new Set(duplicatedIds)].join(', '));
const idSet = new Set(ids);
const anchors = [...html.matchAll(/\bhref\s*=\s*["']#([^"']*)["']/gi)].map(m => m[1]).filter(Boolean);
const missingAnchors = [...new Set(anchors.filter(anchor => !idSet.has(anchor)))];
check(missingAnchors.length === 0, 'Broken in-page anchors: ' + missingAnchors.join(', '));

check(/id=["']categories["'][^>]*>/.test(html), 'The category filter target #categories is missing.');
check(!/\.legacy-hero[^}]*#categories[^}]*display\s*:\s*none/i.test(html), '#categories must not be hidden with the legacy sections.');
check(/<meta name="theme-color" content="#ffffff">/.test(html), 'Light theme-color must stay white.');
const watermarkStart = html.indexOf('.editorial-hero::before{');
const watermarkEnd = html.indexOf('}', watermarkStart);
const watermarkRule = watermarkStart >= 0 && watermarkEnd > watermarkStart ? html.slice(watermarkStart, watermarkEnd) : '';
check(watermarkRule.includes('opacity:.04;') && watermarkRule.includes('rgba(50,54,45,.9)') && html.includes('html[data-theme="dark"] .editorial-hero::before{opacity:.04}'), 'The editorial watermark must stay subtle (4%) in both themes.');
check(fs.readFileSync(path.join(root, '404.html'), 'utf8').includes('<base href="/elgabla--store/">'), 'The 404 page must preserve the GitHub Pages project base path.');
check(/id="home"/.test(html) && /class="editorial-hero"/.test(html), 'The editorial hero and home anchor must exist.');
check(/class="quick-strip"/.test(html) && count(/data-open-product="/g, html) === 4, 'The quick strip must expose all four real hoodie previews.');
check(html.includes('href="./#home"'), 'The brand mark must return to the project home anchor.');
check(/themeKey='elgablawy-theme-v4'/.test(html), 'The storefront must start with the new light-default theme preference key.');
check(/mix-blend-mode:normal!important/.test(html) && !/\.rack-product-image[^}]*filter:\s*invert/i.test(html), 'Hoodie images must not inherit inverse color filters.');
check(/touch-action:pan-y pinch-zoom!important/.test(html), 'The horizontal rack must preserve native vertical touch and pinch gestures.');
check(html.includes('if(hasMoved)suppressClickUntil=Date.now()+500'), 'A drag past the movement threshold must suppress the synthetic click that follows pointer release.');
check(/searchInput\\.addEventListener\\(["']input["'],\\s*\\(\\)\\s*=>\\s*\\{\\s*render\\(\\)/.test(html) || html.includes('document.getElementById("search").addEventListener("input",render)'), 'The product search input must be connected to the catalogue renderer.');
check(!/<link[^>]+href=["']https?:[^"']+\.css/i.test(html), 'No missing or remote external stylesheet dependency may be introduced.');
check(html.includes('data-open-product') && html.includes('OVERSIZED SERIES'), 'Rack product metadata must stay compact and use the current product records.');
check(/class="favorite film-save /.test(html) && /function toggleFavorite\(id,button\)/.test(html), 'Product favorites must use the film-peel save control and preserve the existing favorite state.');
check(html.includes('@keyframes filmPeel') && html.includes('@keyframes filmReturn') && html.includes('.film-save__tab'), 'The film-peel save interaction must include peel, return, and pull-tab treatments.');
check(html.includes('aria-pressed="') && html.includes('prefers-reduced-motion:reduce'), 'The film-peel save control must remain accessible and respect reduced-motion preferences.');
const notFoundHtml = fs.readFileSync(path.join(root, '404.html'), 'utf8');
check(/<meta name="theme-color" content="#ffffff">/.test(notFoundHtml), 'The 404 theme-color must match the light default.');
check(/data-return-home/.test(notFoundHtml) && /#collection-rack/.test(notFoundHtml), 'The 404 page must provide working home and collection links.');
check(notFoundHtml.includes('href="./#categories"'), 'The 404 page must preserve a direct route to #categories.');
check(html.includes('.quick-view,.drawer{z-index:80!important}') && html.includes('.header{'), 'Dialog overlays must remain above the sticky storefront header.');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
check(workflow.includes('needs: quality'), 'GitHub Pages build must depend on successful quality checks.');
check(workflow.includes('needs: build'), 'GitHub Pages deployment must depend on a successful build.');

check(html.includes('#themeToggle::before,#themeToggle::after{content:none!important;display:none!important}'), 'The current theme switch must not inherit legacy pseudo-elements.');
check(html.includes('mix-blend-mode:normal!important') && html.includes('.rack-product-image'), 'Hoodie photography must keep normal color blending.');
check(html.includes('background:#faf9f6!important') && html.includes('.editorial-rack.closet-layout .rack-visual'), 'Light-mode hoodie stage must remain a neutral light surface.');
check(html.includes('.rack-meta-guide') && html.includes('grid-template-columns:minmax(0,1fr) 112px'), 'Rack instructions and view controls must have separated responsive layout.');
check(html.includes('.rack-meta{width:min(1320px,calc(100% - 10vw))!important;margin:0 auto 12px!important;box-sizing:border-box}'), 'Rack meta instructions must remain within the page width.');
check(html.includes('max-width:100vw!important;min-width:0!important') && html.includes('overflow-x:clip!important;overflow-y:visible!important'), 'The wardrobe section must stay within the viewport without clipping its lower rail.');
check(html.includes('.editorial-rack.closet-layout .rack-track{') && html.includes('overflow-x:auto!important;overflow-y:hidden!important'), 'The hoodie rail must scroll internally inside the contained section.');
check(html.includes('grid-template-areas:"counter progress drop products"') && html.includes('grid-template-areas:"counter progress products" "drop drop drop"'), 'The lower rack rail must wrap into a defined mobile grid.');
check(html.includes('left:10px!important;right:auto!important') && html.includes('.header>.logo'), 'Mobile header must keep search/cart opposite the centered brand mark.');
check(html.includes('id="themeToggle"') && html.includes('aria-pressed="false"') && html.includes('data-state="light"'), 'The dark/light toggle must expose its initial accessible switch state.');
check(html.includes('theme-pixel-icon--moon') && html.includes('theme-pixel-icon--sun'), 'The toggle must include pixel moon and sun icons.');
check(html.includes('pixel-reform') && html.includes('prefers-reduced-motion:reduce'), 'Pixel toggle animation must respect reduced motion settings.');
check(html.includes('translateX(40px)') && html.includes('theme-thumb'), 'The 3D toggle thumb must slide between light and dark positions.');
check(/class="rack-preview-bar"[\s\S]*class="rack-view-switch"/.test(html), 'The rack Front/Back switch must live in the preview bar below the rail.');
check(/touch-action\s*:\s*pan-y pinch-zoom/i.test(html), 'The product rail must preserve vertical touch scrolling and pinch zoom.');

check(/id=["']morphTooltip["'][^>]*role=["']tooltip["']/.test(html), 'The shared accessible morphing tooltip is missing.');
check(/morphing-tooltip-styles/.test(html) && /transition:width[^;]*height/i.test(html), 'The morphing tooltip must animate its shape between content variants.');
check(/variant='progress'/.test(html) && /morph-tooltip__progress/.test(html), 'The tooltip progress variant is missing.');
check(/aria-describedby.*morphTooltip/.test(html), 'Tooltip focus descriptions must be announced accessibly.');
check(/\.header\s*>\.logo\s*\{[^}]*grid-column:\s*2/s.test(html), 'Desktop header logo must occupy the centered grid column.');
check(/\.header\s*>\.actions\s*\{[^}]*grid-column:\s*1/s.test(html), 'Header search/cart group must sit opposite the navigation.');



check(html.includes('class="category-chip-viewport"') && html.includes('class="controls category-chips" id="categories"'), 'Category chips must use an internal horizontal scroll viewport.');
check(/id="searchOverlay"/.test(html) && /id="searchOpen"/.test(html) && /id="searchResults"/.test(html), 'Command search overlay and result surface are required.');
check(html.includes('String(p.id).includes(q)') && html.includes('رمادي grey heather'), 'Search must match product names, colors, and product codes.');
check(/@keyframes hoodieShimmer/.test(html) && /\.product-image::after/.test(html) && /is-loaded/.test(html), 'Product image skeleton shimmer and loaded state are required.');
check(/property="og:url"/.test(html) && /property="og:image"/.test(html) && /name="twitter:card"/.test(html), 'Homepage social sharing metadata must include canonical URL and local product image.');
check(/id="collectionSeason"/.test(html) && /شتاء 2027 · 4 قطع/.test(html), 'Collection season and product counter must be present below the rack.');
check(/id="toastCart"/.test(html) && /function toast\(s\)/.test(html), 'Add-to-cart toast must expose a direct cart action.');
check(/id="quickFront"/.test(html) && /id="quickBack"/.test(html) && /id="quickSize"/.test(html) && /id="quickAdd"/.test(html), 'Front/back, size, and add controls must remain in product details.');


const shareIds = [101, 102, 103, 104];
for (const id of shareIds) {
  const sharePath = path.join(root, 'share', String(id), 'index.html');
  check(fs.existsSync(sharePath), 'Missing product share page for product ' + id + '.');
  if (fs.existsSync(sharePath)) {
    const shareHtml = fs.readFileSync(sharePath, 'utf8');
    check(shareHtml.includes('property="og:title"') && shareHtml.includes('property="og:image"') && shareHtml.includes('name="twitter:card"'), 'Product share metadata is incomplete for ' + id + '.');
    check(shareHtml.includes('?product=' + id), 'Product share page must deep-link to product ' + id + '.');
  }
}

const experienceScriptPath = path.join(root, 'assets', 'storefront-experience.js');
const experienceCssPath = path.join(root, 'assets', 'storefront-allaqa.css');
check(html.includes('href="./assets/storefront-allaqa.css"') && fs.existsSync(experienceCssPath), 'The separated ALLAQA-inspired visual layer must be linked locally.');
check(html.includes('src="./assets/storefront-experience.js"') && fs.existsSync(experienceScriptPath), 'The separated lookbook and bundle interaction layer must be linked locally.');
check(/id="lookbook"/.test(html) && /data-edition="cool"/.test(html) && /data-edition="earth"/.test(html), 'Lookbook edition tabs and the colour preview section must exist.');
check(/id="lookbookFront"/.test(html) && /id="lookbookBack"/.test(html) && /id="lookbookAvailability"/.test(html), 'The Lookbook must expose front/back, size and availability details.');
check(/id="bundleDrawer"/.test(html) && /id="bundleGrid"/.test(html) && /id="bundleAdd"/.test(html), 'The multi-product bundle drawer must be present.');
if (fs.existsSync(experienceScriptPath)) {
  try { new Function(fs.readFileSync(experienceScriptPath, 'utf8')); }
  catch (error) { failures.push('JavaScript syntax error in storefront-experience.js: ' + error.message); }
}
if (fs.existsSync(experienceCssPath)) {
  const css = fs.readFileSync(experienceCssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0, minDepth = 0;
  for (const char of css) { if (char === '{') depth++; if (char === '}') { depth--; minDepth = Math.min(minDepth, depth); } }
  check(depth === 0 && minDepth === 0, 'Unbalanced CSS braces in storefront-allaqa.css.');
  check(css.includes('prefers-reduced-motion:reduce'), 'The separated motion layer must respect reduced-motion settings.');
}

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)];
for (const [i, match] of scripts.entries()) {
  try { new Function(match[1]); }
  catch (error) { failures.push('JavaScript syntax error in inline script ' + (i + 1) + ': ' + error.message); }
}

const assetStrings = [...html.matchAll(/["']((?:\.\/)?(?:assets\/[^"'?#]+|favicon\.svg))["']/gi)].map(m => m[1]);
const missingFiles = [...new Set(assetStrings)].filter(value => {
  const clean = value.replace(/^\.\//, '');
  const full = path.resolve(root, clean);
  return !full.startsWith(root + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile();
});
check(missingFiles.length === 0, 'Missing local asset files: ' + missingFiles.join(', '));
check(assetStrings.filter(value => value.endsWith('.webp')).length >= 8, 'Expected eight local hoodie WebP references.');

const report = {
  htmlBytes: Buffer.byteLength(html),
  inlineStyleBlocks: styles.length,
  inlineScripts: scripts.length,
  uniqueIds: idSet.size,
  inPageAnchors: anchors.length,
  localAssetReferences: [...new Set(assetStrings)],
  javascriptSyntax: failures.filter(item => item.startsWith('JavaScript syntax error')).length ? 'failed' : 'passed'
};
if (failures.length) {
  process.stderr.write(JSON.stringify({ report, failures }, null, 2) + '\n');
  process.exit(1);
}
process.stdout.write(JSON.stringify({ report, status: 'passed' }, null, 2) + '\n');

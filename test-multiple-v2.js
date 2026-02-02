// Test TitlePro247 workflow v2 - Click Transaction History in left panel
const { chromium } = require('playwright');

const CREDENTIALS = {
  username: 'Matthew.Sullivan',
  password: 'Today@2025!!'
};

const PROPERTIES = [
  { address: '6300 S SYRACUSE WAY', county: 'Arapahoe County, CO', name: 'arapahoe-commercial' },
  { address: '1234 MAIN ST', county: 'Denver County, CO', name: 'denver-test' },
  { address: '100 JEFFERSON COUNTY PKWY', county: 'Jefferson County, CO', name: 'jefferson-test' }
];

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 200 });
  const page = await browser.newPage();
  const results = [];

  try {
    // === LOGIN ===
    console.log('\n=== LOGGING IN ===');
    await page.goto('https://www.titlepro247.com/');
    await page.waitForLoadState('networkidle');

    try {
      await page.click('#onetrust-reject-all-handler', { timeout: 3000 });
      console.log('  Dismissed cookie popup');
    } catch {}

    await page.fill('input[type="text"]', CREDENTIALS.username);
    await page.fill('input[type="password"]', CREDENTIALS.password);
    await page.click('button[type="submit"]');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    console.log('  ✓ Logged in');

    // === TEST EACH PROPERTY ===
    for (const prop of PROPERTIES) {
      console.log(`\n=== TESTING: ${prop.address}, ${prop.county} ===`);
      const result = {
        property: prop,
        found: false,
        owner: null,
        foreclosure: null,
        transactionCount: 0,
        screenshots: [],
        error: null
      };

      try {
        // Navigate to search page
        await page.goto('https://www.titlepro247.com/PDV');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1000);

        // Fill search fields
        await page.fill('#CityStateZip', '');
        await page.fill('#CityStateZip', prop.county);
        await page.waitForTimeout(500);
        await page.fill('#Address', prop.address);
        console.log(`  Searching: ${prop.address} in ${prop.county}`);

        // Search
        await page.click('button:has-text("SEARCH")');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(3000);

        // Check for no results
        const pageText = await page.textContent('body');
        if (pageText.includes('No results') || pageText.includes('No records') || pageText.includes('0 results')) {
          console.log('  ✗ No results found');
          result.error = 'No results found';
          await page.screenshot({ path: `/tmp/${prop.name}-no-results.png`, timeout: 10000 });
          results.push(result);
          continue;
        }

        // Check for Get Now button
        const getNow = await page.$('#buyNow');
        if (!getNow) {
          console.log('  ✗ No Get Now button');
          result.error = 'No Get Now button';
          await page.screenshot({ path: `/tmp/${prop.name}-no-button.png`, timeout: 10000 });
          results.push(result);
          continue;
        }

        result.found = true;
        console.log('  ✓ Property found, clicking Get Now');

        // Click Get Now
        await page.click('#buyNow');
        await page.waitForTimeout(2000);

        // Handle Comparables modal
        const compText = await page.textContent('body');
        if (compText.includes('Comparables Properties')) {
          console.log('  Dismissing Comparables modal...');
          await page.click('button:has-text("CONTINUE")');
          await page.waitForTimeout(1500);
        }

        // Handle Recently Ordered modal
        const recentText = await page.textContent('body');
        if (recentText.includes('Recently Ordered Reports')) {
          console.log('  Recently Ordered modal - clicking Continue with Order');
          await page.click('button:has-text("CONTINUE WITH ORDER")');
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(2000);
        }

        // Dismiss any "No Reports added to Cart" modal
        try {
          const closeBtn = await page.$('button.close, .modal button:has-text("×"), button:has-text("Close")');
          if (closeBtn) {
            await closeBtn.click();
            await page.waitForTimeout(500);
          }
        } catch {}

        // Press Escape to close any remaining modals
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);

        await page.screenshot({ path: `/tmp/${prop.name}-v2-01-after-modals.png`, timeout: 10000 });

        // KEY: Click "Transaction History" in the left panel
        console.log('  Looking for Transaction History link...');

        // Try multiple selectors for Transaction History
        const txHistorySelectors = [
          'text=Transaction History',
          'a:has-text("Transaction History")',
          'li:has-text("Transaction History")',
          '[class*="transaction"]',
          'text=Transaction Summary'
        ];

        let foundTxHistory = false;
        for (const sel of txHistorySelectors) {
          try {
            const el = await page.$(sel);
            if (el) {
              await el.click();
              console.log(`  ✓ Clicked: ${sel}`);
              foundTxHistory = true;
              await page.waitForTimeout(2000);
              break;
            }
          } catch {}
        }

        if (!foundTxHistory) {
          // Try scrolling left panel and looking again
          console.log('  Scrolling to find Transaction History...');
          await page.evaluate(() => {
            const leftPanel = document.querySelector('.sidebar, [class*="panel"], [class*="menu"]');
            if (leftPanel) leftPanel.scrollTop = 500;
          });
          await page.waitForTimeout(500);

          // Try clicking by coordinates on left panel items
          const allLinks = await page.$$('a, li, span');
          for (const link of allLinks) {
            const text = await link.textContent().catch(() => '');
            if (text.includes('Transaction')) {
              await link.click();
              console.log('  ✓ Found and clicked Transaction link');
              foundTxHistory = true;
              await page.waitForTimeout(2000);
              break;
            }
          }
        }

        await page.screenshot({ path: `/tmp/${prop.name}-v2-02-transaction.png`, timeout: 10000 });

        // Now look for the actual Transaction Summary table
        await page.waitForTimeout(1000);

        // Extract data from page
        const bodyText = await page.textContent('body');

        // Check for foreclosure indicators
        if (bodyText.includes('Pre-Foreclosure') || bodyText.includes('Notice of Default')) {
          result.foreclosure = 'Pre-Foreclosure/NOD';
        } else if (bodyText.includes('Notice of Sale')) {
          result.foreclosure = 'Notice of Sale';
        } else if (bodyText.includes('Foreclosure Sale') || bodyText.includes('Foreclosure')) {
          result.foreclosure = 'Foreclosure';
        } else {
          result.foreclosure = 'None detected';
        }

        // Try to extract owner
        const ownerMatch = bodyText.match(/Owner[:\s]+([A-Z][A-Z\s&,\.]+(?:LLC|INC|CORP|TRUST)?)/i);
        if (ownerMatch) result.owner = ownerMatch[1].trim();

        // Count table rows (transactions)
        const rows = await page.$$('table tbody tr, table tr:not(:first-child)');
        result.transactionCount = rows.length;

        console.log(`  Owner: ${result.owner || 'Unknown'}`);
        console.log(`  Foreclosure: ${result.foreclosure}`);
        console.log(`  Transaction rows: ${result.transactionCount}`);

        // Take full page screenshot
        await page.screenshot({ path: `/tmp/${prop.name}-v2-03-final.png`, fullPage: true, timeout: 15000 });

      } catch (err) {
        console.log(`  ✗ Error: ${err.message.substring(0, 100)}`);
        result.error = err.message;
        await page.screenshot({ path: `/tmp/${prop.name}-v2-error.png`, timeout: 10000 }).catch(() => {});
      }

      results.push(result);
    }

  } catch (err) {
    console.error('Fatal error:', err.message);
  }

  // === SUMMARY ===
  console.log('\n\n' + '='.repeat(50));
  console.log('RESULTS SUMMARY');
  console.log('='.repeat(50));

  for (const r of results) {
    console.log(`\n📍 ${r.property.address}, ${r.property.county}`);
    console.log(`   Found: ${r.found ? '✓ Yes' : '✗ No'}`);
    console.log(`   Owner: ${r.owner || 'N/A'}`);
    console.log(`   Foreclosure: ${r.foreclosure || 'N/A'}`);
    console.log(`   Transactions: ${r.transactionCount}`);
    if (r.error) console.log(`   Error: ${r.error}`);
  }

  // Save results
  const fs = require('fs');
  fs.writeFileSync('/tmp/titlepro-test-results-v2.json', JSON.stringify(results, null, 2));
  console.log('\n\nResults: /tmp/titlepro-test-results-v2.json');
  console.log('Screenshots: /tmp/*-v2-*.png');

  console.log('\nBrowser open 20s for inspection...');
  await page.waitForTimeout(20000);
  await browser.close();
})();

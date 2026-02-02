// Test TitlePro247 workflow on multiple properties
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

    // Dismiss cookie popup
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
        error: null
      };

      try {
        // Navigate to search page
        await page.goto('https://www.titlepro247.com/PDV');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1000);

        // Clear and fill location
        await page.fill('#CityStateZip', '');
        await page.fill('#CityStateZip', prop.county);
        await page.waitForTimeout(500);

        // Fill address
        await page.fill('#Address', prop.address);
        console.log(`  Filled: ${prop.address} in ${prop.county}`);

        // Click search
        await page.click('button:has-text("SEARCH")');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(3000);

        await page.screenshot({ path: `/tmp/${prop.name}-01-search.png`, timeout: 10000 });

        // Check for "No results" or similar
        const noResults = await page.$('text=No results');
        const noRecords = await page.$('text=No records');

        if (noResults || noRecords) {
          console.log('  ✗ No results found');
          result.error = 'No results found';
          results.push(result);
          continue;
        }

        // Check if property appeared (look for map popup or results)
        const hasResults = await page.$('#buyNow');
        if (!hasResults) {
          console.log('  ✗ No Get Now button found - property may not exist');
          result.error = 'No Get Now button';
          results.push(result);
          continue;
        }

        result.found = true;
        console.log('  ✓ Property found');

        // Click Get Now
        await page.click('#buyNow');
        console.log('  Clicked Get Now');
        await page.waitForTimeout(2000);

        await page.screenshot({ path: `/tmp/${prop.name}-02-after-getnow.png`, timeout: 10000 });

        // Handle Comparables modal
        try {
          const compModal = await page.$('text=Comparables Properties', { timeout: 2000 });
          if (compModal) {
            await page.click('button:has-text("CONTINUE")');
            console.log('  Dismissed Comparables modal');
            await page.waitForTimeout(1500);
          }
        } catch {}

        // Handle Recently Ordered modal
        try {
          const recentModal = await page.$('text=Recently Ordered Reports');
          if (recentModal) {
            console.log('  Recently Ordered modal detected');
            await page.screenshot({ path: `/tmp/${prop.name}-03-recent-modal.png`, timeout: 10000 });

            // Try to click View Order link
            const viewOrderLink = await page.$('a:has-text("View Order")');
            if (viewOrderLink) {
              await viewOrderLink.click();
              console.log('  Clicked View Order');
              await page.waitForLoadState('networkidle');
              await page.waitForTimeout(2000);
            } else {
              // Click Continue with Order
              await page.click('button:has-text("CONTINUE WITH ORDER")');
              console.log('  Clicked Continue with Order');
              await page.waitForLoadState('networkidle');
              await page.waitForTimeout(2000);
            }
          }
        } catch {}

        await page.screenshot({ path: `/tmp/${prop.name}-04-report.png`, timeout: 10000 });

        // Look for Transaction Summary
        try {
          await page.waitForSelector('text=Transaction Summary', { timeout: 10000 });
          console.log('  ✓ Transaction Summary found');

          // Scroll to it
          await page.evaluate(() => {
            const el = document.querySelector('text=Transaction Summary') ||
                       Array.from(document.querySelectorAll('*')).find(e => e.textContent.includes('Transaction Summary'));
            if (el) el.scrollIntoView();
          });
          await page.waitForTimeout(1000);

          await page.screenshot({ path: `/tmp/${prop.name}-05-transaction-summary.png`, fullPage: true, timeout: 15000 });

          // Try to extract owner from page
          const ownerText = await page.evaluate(() => {
            const ownerEl = document.querySelector('[class*="owner"], td:has-text("Owner")');
            return ownerEl ? ownerEl.textContent : null;
          });
          if (ownerText) result.owner = ownerText.trim();

          // Check for foreclosure-related text
          const pageText = await page.textContent('body');
          if (pageText.includes('Pre-Foreclosure') || pageText.includes('Notice of Default')) {
            result.foreclosure = 'Pre-Foreclosure/NOD detected';
          } else if (pageText.includes('Notice of Sale')) {
            result.foreclosure = 'Notice of Sale detected';
          } else if (pageText.includes('Foreclosure Sale')) {
            result.foreclosure = 'Foreclosure Sale detected';
          } else {
            result.foreclosure = 'No foreclosure activity';
          }

          // Count transactions
          const rows = await page.$$('table tr');
          result.transactionCount = Math.max(0, rows.length - 1);

          console.log(`  Owner: ${result.owner || 'Unknown'}`);
          console.log(`  Foreclosure: ${result.foreclosure}`);
          console.log(`  Transactions: ${result.transactionCount}`);

        } catch (e) {
          console.log(`  ✗ Could not find Transaction Summary: ${e.message.substring(0, 50)}`);
          result.error = 'Transaction Summary not found';
        }

      } catch (err) {
        console.log(`  ✗ Error: ${err.message.substring(0, 80)}`);
        result.error = err.message;
        await page.screenshot({ path: `/tmp/${prop.name}-error.png`, timeout: 10000 }).catch(() => {});
      }

      results.push(result);
    }

  } catch (err) {
    console.error('Fatal error:', err.message);
  }

  // === SUMMARY ===
  console.log('\n\n========================================');
  console.log('RESULTS SUMMARY');
  console.log('========================================');

  for (const r of results) {
    console.log(`\n${r.property.address}, ${r.property.county}`);
    console.log(`  Found: ${r.found}`);
    console.log(`  Owner: ${r.owner || 'N/A'}`);
    console.log(`  Foreclosure: ${r.foreclosure || 'N/A'}`);
    console.log(`  Transactions: ${r.transactionCount}`);
    if (r.error) console.log(`  Error: ${r.error}`);
  }

  // Save results to JSON
  const fs = require('fs');
  fs.writeFileSync('/tmp/titlepro-test-results.json', JSON.stringify(results, null, 2));
  console.log('\n\nResults saved to /tmp/titlepro-test-results.json');
  console.log('Screenshots saved to /tmp/*.png');

  console.log('\nBrowser stays open for 30s for inspection...');
  await page.waitForTimeout(30000);
  await browser.close();
})();

/**
 * TitlePro247 Automation Script
 * 
 * Based on actual UI screenshots - handles the real workflow:
 * 1. Login
 * 2. Search by address + county
 * 3. Select property from results (yellow row)
 * 4. Handle "Get Now" popup or "Recently Ordered" modal
 * 5. Extract Transaction Summary
 * 6. Order specific documents
 * 7. Download PDFs
 * 
 * Usage:
 *   node titlepro.js "6300 S SYRACUSE WAY" "Arapahoe" "CO"
 * 
 * Environment:
 *   TITLEPRO_USER=Matthew.Sullivan
 *   TITLEPRO_PASS=Today@2025!!
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// =============================================================================
// CONFIGURATION
// =============================================================================

const CONFIG = {
  url: 'https://www.titlepro247.com/',
  username: process.env.TITLEPRO_USER || 'Matthew.Sullivan',
  password: process.env.TITLEPRO_PASS || 'Today@2025!!',
  downloadPath: process.env.DOWNLOAD_PATH || './downloads',
  screenshotPath: process.env.SCREENSHOT_PATH || './screenshots',
  headless: process.env.HEADLESS === 'true',
  slowMo: parseInt(process.env.SLOW_MO) || 150
};

// =============================================================================
// SELECTORS (learned from screenshots)
// =============================================================================

const SEL = {
  // Login (discovered selectors)
  usernameInput: 'input[type="text"]',
  passwordInput: 'input[type="password"]',
  loginButton: 'button[type="submit"]',
  cookieReject: '#onetrust-reject-all-handler',

  // Search page (discovered selectors)
  searchHeader: 'text=Find your Subject Property',
  searchTypeDropdown: '#PDVSearchType',
  addressInput: '#Address',
  locationInput: '#CityStateZip',
  searchButton: 'button:has-text("SEARCH")',

  // Results
  searchResults: 'text=Search Results',
  resultRow: 'table tr:has(input[type="radio"])',
  resultRadio: 'input[type="radio"]',

  // Property popup (on map) - DEBUGGED SELECTORS
  propertyPopup: '.leaflet-popup, [class*="popup"]:has-text("Owner")',
  getNowButton: '#buyNow',  // CORRECT: id=buyNow, text is "Get Now"
  batchButton: '#purchaseReport',  // CORRECT: id=purchaseReport
  subjectPropertyLink: 'text=Subject Property',

  // Recently ordered modal - DEBUGGED SELECTORS
  recentlyOrderedModal: 'text=Recently Ordered Reports',
  viewOrderLink: 'a:has-text("View Order")',
  continueOrderButton: 'button:has-text("CONTINUE WITH ORDER")',
  cancelOrderButton: 'button:has-text("CANCEL ORDER")',

  // Comparables modal
  comparablesModal: 'text=Comparables Properties',
  comparablesContinue: 'button:has-text("CONTINUE")',

  // Document order modal
  docOrderModal: 'text=New document image order',
  docGetNowButton: 'button:has-text("GET NOW")',
  docBatchButton: 'button:has-text("BATCH")',
  closeModalX: 'button:has-text("×"), [aria-label="Close"], .close',

  // Property report page
  transactionSummary: 'text=Transaction Summary',
  transactionTable: 'table:below(:text("Transaction Summary"))',
  propertyInfo: 'text=Subject Property Location',

  // Navigation
  homeLink: 'a:has-text("Home")',
  reportsLink: 'a:has-text("Reports")',
  documentsLink: 'a:has-text("Documents")',
  historyLink: 'a:has-text("History")'
};

// =============================================================================
// MAIN CLASS
// =============================================================================

class TitleProAutomation {
  constructor(config = CONFIG) {
    this.config = config;
    this.browser = null;
    this.page = null;
    this.results = {
      property: {},
      transactions: [],
      documents: [],
      underwriting: {},
      errors: []
    };
  }

  // ---------------------------------------------------------------------------
  // INITIALIZATION
  // ---------------------------------------------------------------------------

  async init() {
    fs.mkdirSync(this.config.downloadPath, { recursive: true });
    fs.mkdirSync(this.config.screenshotPath, { recursive: true });

    this.browser = await chromium.launch({
      headless: this.config.headless,
      slowMo: this.config.slowMo
    });

    const context = await this.browser.newContext({
      acceptDownloads: true,
      viewport: { width: 1400, height: 900 }
    });

    this.page = await context.newPage();
    
    // Handle downloads
    this.page.on('download', async (download) => {
      const filename = download.suggestedFilename();
      const filepath = path.join(this.config.downloadPath, filename);
      await download.saveAs(filepath);
      this.results.documents.push({ filename, filepath });
      console.log(`  📄 Downloaded: ${filename}`);
    });

    console.log('✓ Browser initialized');
  }

  async screenshot(name) {
    const filepath = path.join(this.config.screenshotPath, `${name}.png`);
    try {
      await this.page.screenshot({ path: filepath, fullPage: false, timeout: 10000 });
    } catch (e) {
      console.log(`  (screenshot ${name} failed)`);
    }
    return filepath;
  }

  async log(message) {
    console.log(`  ${message}`);
  }

  // ---------------------------------------------------------------------------
  // STEP 1: LOGIN
  // ---------------------------------------------------------------------------

  async login() {
    console.log('\n📍 Step 1: Login');
    
    await this.page.goto(this.config.url);
    await this.page.waitForLoadState('networkidle');

    // Dismiss cookie consent
    try {
      const cookie = await this.page.$(SEL.cookieReject);
      if (cookie && await cookie.isVisible()) {
        await cookie.click();
        await this.page.waitForTimeout(500);
      }
    } catch {}

    // Fill credentials
    await this.page.fill(SEL.usernameInput, this.config.username);
    await this.page.fill(SEL.passwordInput, this.config.password);
    
    await this.screenshot('01-login');
    
    await this.page.click(SEL.loginButton);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2000);

    // Verify login succeeded
    try {
      await this.page.waitForSelector(SEL.searchHeader, { timeout: 10000 });
      console.log('  ✓ Logged in successfully');
      await this.screenshot('02-after-login');
    } catch {
      throw new Error('Login failed - search page not found');
    }
  }

  // ---------------------------------------------------------------------------
  // STEP 2: SEARCH PROPERTY
  // ---------------------------------------------------------------------------

  async search(address, county, state) {
    console.log(`\n📍 Step 2: Search for "${address}" in ${county} County, ${state}`);

    // Set location (county, state) using discovered #CityStateZip selector
    await this.page.fill(SEL.locationInput, '');
    await this.page.fill(SEL.locationInput, `${county} County, ${state}`);
    await this.page.waitForTimeout(500);
    this.log(`Set location: ${county} County, ${state}`);

    // Enter address using discovered #Address selector
    await this.page.fill(SEL.addressInput, address);
    this.log(`Entered address: ${address}`);

    await this.screenshot('03-before-search');

    // Click search
    await this.page.click(SEL.searchButton);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(3000);

    await this.screenshot('04-after-search');
    console.log('  ✓ Search completed');
  }

  // ---------------------------------------------------------------------------
  // STEP 3: SELECT PROPERTY
  // ---------------------------------------------------------------------------

  async selectProperty(ownerHint = null) {
    console.log('\n📍 Step 3: Select property from results');

    // Wait for results or property popup
    let found = false;

    // Try multiple ways to detect results
    try {
      // Check for "Get Now" button (property popup on map)
      const getNow = await this.page.waitForSelector('button:has-text("Get Now"), a:has-text("Get Now")', { timeout: 5000 });
      if (getNow) {
        this.log('Found property popup with Get Now button');
        found = true;
      }
    } catch {
      // Try search results table
      try {
        const results = await this.page.waitForSelector('.search-results, [class*="result"], table:has(input[type="radio"])', { timeout: 5000 });
        if (results) {
          this.log('Found search results');
          found = true;
        }
      } catch {}
    }

    if (!found) {
      // Final check - look for any radio buttons or property info
      const radios = await this.page.$$('input[type="radio"]');
      if (radios.length > 0) {
        this.log(`Found ${radios.length} radio options`);
        found = true;
      }
    }

    if (!found) {
      this.log('No results found');
      this.results.property.exists = false;
      return false;
    }

    // Try to click a radio button if present
    const rows = await this.page.$$('tr:has(input[type="radio"])');
    if (rows.length > 0) {
      this.log(`Found ${rows.length} results`);

      if (ownerHint) {
        try {
          await this.page.click(`tr:has-text("${ownerHint}") input[type="radio"]`);
          this.log(`Selected property matching: ${ownerHint}`);
        } catch {
          const radio = await rows[0].$('input[type="radio"]');
          if (radio) await radio.click();
          this.log('Owner hint not found, selected first result');
        }
      } else {
        const radio = await rows[0].$('input[type="radio"]');
        if (radio) await radio.click();
        this.log('Selected first result');
      }
    }

    await this.page.waitForTimeout(1500);
    await this.screenshot('05-selected-property');

    this.results.property.exists = true;
    console.log('  ✓ Property selected');
    return true;
  }

  // ---------------------------------------------------------------------------
  // STEP 4: GET PROPERTY REPORT
  // ---------------------------------------------------------------------------

  async getReport() {
    console.log('\n📍 Step 4: Get property report');

    // Click the Get Now button (#buyNow) in the left panel
    try {
      await this.page.waitForSelector(SEL.getNowButton, { timeout: 5000 });
      await this.page.click(SEL.getNowButton);
      this.log('Clicked Get Now (#buyNow)');
      await this.page.waitForLoadState('networkidle');
      await this.page.waitForTimeout(2000);
    } catch {
      // Fallback: try text-based selector
      try {
        await this.page.click('button:has-text("Get Now")');
        this.log('Clicked Get Now (text selector)');
        await this.page.waitForLoadState('networkidle');
        await this.page.waitForTimeout(2000);
      } catch {
        this.log('No Get Now button found');
      }
    }

    await this.screenshot('06a-after-get-now');

    // Handle modals in sequence
    await this.handleModals();

    await this.screenshot('06-report-page');
    console.log('  ✓ Report loaded');
    return true;
  }

  async handleModals() {
    // Handle "Comparables Properties" modal
    try {
      const compText = await this.page.$('text=Comparables Properties');
      if (compText) {
        this.log('Comparables modal detected');
        await this.page.click('button:has-text("CONTINUE")');
        this.log('Clicked CONTINUE');
        await this.page.waitForLoadState('networkidle');
        await this.page.waitForTimeout(1500);
      }
    } catch {}

    // Handle "Recently Ordered" modal - Navigate to Orders page to view report
    try {
      const recentText = await this.page.$('text=Recently Ordered Reports');
      if (recentText) {
        this.log('Recently Ordered modal detected');
        await this.screenshot('06b-recently-ordered-modal');

        // Click CANCEL ORDER first to dismiss modal
        try {
          await this.page.click('button:has-text("CANCEL ORDER")', { timeout: 3000 });
          this.log('Dismissed modal');
          await this.page.waitForTimeout(500);
        } catch {}

        // Navigate to Orders/History page to view report
        this.log('Navigating to Orders page...');
        await this.page.goto('https://www.titlepro247.com/Orders');
        await this.page.waitForLoadState('networkidle');
        await this.page.waitForTimeout(2000);
        await this.screenshot('06c-orders-page');

        // Find and click "View Report" for our property
        try {
          // Wait for table to load
          await this.page.waitForSelector('table', { timeout: 5000 });

          // Find all View Report links
          const viewReportLinks = await this.page.$$('a:text("View Report")');
          this.log(`Found ${viewReportLinks.length} View Report links`);

          if (viewReportLinks.length > 0) {
            // Click the first one (most recent order)
            await viewReportLinks[0].click();
            this.log('Clicked View Report');
            await this.page.waitForLoadState('networkidle');
            await this.page.waitForTimeout(3000);
            await this.screenshot('06d-property-profile');
            return;
          }
        } catch (e) {
          this.log(`View Report click failed: ${e.message}`);
        }
      }
    } catch {}

    // Escape any remaining modals
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(500);
  }

  // ---------------------------------------------------------------------------
  // STEP 5: EXTRACT TRANSACTION SUMMARY
  // ---------------------------------------------------------------------------

  async extractTransactions() {
    console.log('\n📍 Step 5: Extract Transaction Summary');

    try {
      await this.page.waitForSelector(SEL.transactionSummary, { timeout: 10000 });
    } catch {
      this.log('No Transaction Summary found');
      return [];
    }

    // Extract table data
    const transactions = await this.page.evaluate(() => {
      const tables = document.querySelectorAll('table');
      let transactionTable = null;
      
      // Find the table after "Transaction Summary"
      for (const table of tables) {
        const prevText = table.previousElementSibling?.textContent || '';
        const headerText = table.querySelector('th, td')?.textContent || '';
        if (prevText.includes('Transaction') || headerText.includes('Date') || table.textContent.includes('Deed')) {
          transactionTable = table;
          break;
        }
      }

      if (!transactionTable) return [];

      const rows = transactionTable.querySelectorAll('tr');
      const data = [];

      rows.forEach((row, idx) => {
        if (idx === 0) return; // Skip header
        const cells = row.querySelectorAll('td');
        if (cells.length >= 3) {
          const docLink = cells[3]?.querySelector('a')?.href || '';
          data.push({
            index: cells[0]?.innerText?.trim(),
            date: cells[1]?.innerText?.trim(),
            type: cells[2]?.innerText?.trim(),
            description: cells[3]?.innerText?.trim(),
            amount: cells[4]?.innerText?.trim(),
            docNumber: cells[5]?.innerText?.trim() || cells[3]?.innerText?.match(/[A-Z]\d+/)?.[0],
            owner: cells[6]?.innerText?.trim(),
            grantee: cells[7]?.innerText?.trim(),
            docLink
          });
        }
      });

      return data;
    });

    this.results.transactions = transactions;
    
    // Log key findings
    const keyDocs = transactions.filter(t => 
      t.type?.includes('Pre-Foreclosure') ||
      t.type?.includes('Foreclosure') ||
      t.description?.includes('Notice of Default') ||
      t.description?.includes('Notice of Sale') ||
      t.description?.includes('Assignment')
    );

    this.log(`Found ${transactions.length} transactions`);
    if (keyDocs.length > 0) {
      this.log(`🔴 Key documents found:`);
      keyDocs.forEach(d => this.log(`   - ${d.date} ${d.type}: ${d.description} [${d.docNumber}]`));
    }

    await this.screenshot('07-transaction-summary');
    console.log('  ✓ Transactions extracted');
    return transactions;
  }

  // ---------------------------------------------------------------------------
  // STEP 6: ORDER SPECIFIC DOCUMENTS
  // ---------------------------------------------------------------------------

  async orderDocument(docNumber) {
    console.log(`\n📍 Ordering document: ${docNumber}`);

    try {
      // Click on document number link
      await this.page.click(`a:has-text("${docNumber}"), td:has-text("${docNumber}") a`);
      await this.page.waitForTimeout(1000);

      // Wait for order modal
      await this.page.waitForSelector(SEL.docOrderModal, { timeout: 5000 });
      await this.screenshot(`08-order-modal-${docNumber}`);

      // Click GET NOW
      await this.page.click(SEL.docGetNowButton);
      await this.page.waitForLoadState('networkidle');
      await this.page.waitForTimeout(2000);

      this.log(`✓ Ordered: ${docNumber}`);
      return true;
    } catch (error) {
      this.log(`✗ Failed to order ${docNumber}: ${error.message}`);
      this.results.errors.push(`Order failed: ${docNumber}`);
      return false;
    }
  }

  async orderKeyDocuments() {
    console.log('\n📍 Step 6: Order key documents');

    // Prioritize these document types
    const priorities = [
      'Notice of Default',
      'Notice of Sale',
      'Pre-Foreclosure',
      'Assignment',
      'Deed'
    ];

    const toOrder = [];

    for (const priority of priorities) {
      const matches = this.results.transactions.filter(t =>
        (t.type && t.type.includes(priority)) ||
        (t.description && t.description.includes(priority))
      );
      toOrder.push(...matches);
    }

    // Dedupe and limit
    const uniqueDocs = [...new Map(toOrder.map(d => [d.docNumber, d])).values()];
    const limited = uniqueDocs.slice(0, 5); // Max 5 documents

    this.log(`Ordering ${limited.length} documents`);

    for (const doc of limited) {
      if (doc.docNumber) {
        await this.orderDocument(doc.docNumber);
        await this.page.waitForTimeout(1000);
      }
    }

    console.log('  ✓ Document ordering complete');
  }

  // ---------------------------------------------------------------------------
  // STEP 7: EXTRACT PROPERTY INFO
  // ---------------------------------------------------------------------------

  async extractPropertyInfo() {
    console.log('\n📍 Step 7: Extract property info');

    const info = await this.page.evaluate(() => {
      const getText = (label) => {
        const el = document.evaluate(
          `//*[contains(text(), '${label}')]/following-sibling::*[1]`,
          document,
          null,
          XPathResult.FIRST_ORDERED_NODE_TYPE,
          null
        ).singleNodeValue;
        return el?.textContent?.trim() || '';
      };

      return {
        address: getText('Property Address') || getText('Address'),
        city: getText('City'),
        state: getText('State'),
        zip: getText('Zip'),
        county: getText('County'),
        apn: getText('APN') || getText('Parcel Number'),
        owner: getText('Owner'),
        mailingAddress: getText('Mailing Address'),
        propertyUse: getText('Property Use') || getText('Use'),
        lotSize: getText('Lot Size'),
        livingArea: getText('Living Area'),
        yearBuilt: getText('Year Built')
      };
    });

    this.results.property = { ...this.results.property, ...info };
    
    // Note if mailing address differs (likely investor)
    if (info.mailingAddress && info.address && 
        !info.mailingAddress.includes(info.address.split(' ')[0])) {
      this.results.underwriting.mailingDifferent = true;
      this.results.underwriting.likelyInvestor = true;
    }

    await this.screenshot('09-property-info');
    console.log('  ✓ Property info extracted');
  }

  // ---------------------------------------------------------------------------
  // MAIN WORKFLOW
  // ---------------------------------------------------------------------------

  async run(address, county, state, ownerHint = null) {
    console.log('═══════════════════════════════════════════════════');
    console.log(`TitlePro247 Search: ${address}`);
    console.log(`Location: ${county} County, ${state}`);
    console.log('═══════════════════════════════════════════════════');

    try {
      await this.init();
      await this.login();
      await this.search(address, county, state);
      
      const found = await this.selectProperty(ownerHint);
      if (!found) {
        return this.saveResults();
      }

      await this.getReport();
      await this.extractPropertyInfo();
      await this.extractTransactions();
      await this.orderKeyDocuments();

      return this.saveResults();

    } catch (error) {
      console.error('\n❌ Error:', error.message);
      this.results.errors.push(error.message);
      await this.screenshot('error');
      return this.saveResults();

    } finally {
      if (this.browser) {
        await this.browser.close();
      }
    }
  }

  saveResults() {
    const filename = `results-${Date.now()}.json`;
    const filepath = path.join(this.config.downloadPath, filename);
    fs.writeFileSync(filepath, JSON.stringify(this.results, null, 2));
    console.log(`\n📁 Results saved: ${filepath}`);
    console.log('\n═══════════════════════════════════════════════════');
    console.log('SUMMARY');
    console.log('═══════════════════════════════════════════════════');
    console.log(`Property: ${this.results.property.address || 'Not found'}`);
    console.log(`Owner: ${this.results.property.owner || 'Unknown'}`);
    console.log(`Transactions: ${this.results.transactions.length}`);
    console.log(`Documents downloaded: ${this.results.documents.length}`);
    console.log(`Errors: ${this.results.errors.length}`);
    return this.results;
  }
}

// =============================================================================
// CLI
// =============================================================================

if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length < 3) {
    console.log(`
Usage: node titlepro.js <ADDRESS> <COUNTY> <STATE> [OWNER_HINT]

Examples:
  node titlepro.js "6300 S SYRACUSE WAY" "Arapahoe" "CO"
  node titlepro.js "347 JESSUP ST APT 1" "Adams" "CO" "SINGH"

Environment:
  TITLEPRO_USER - Username (default: Matthew.Sullivan)
  TITLEPRO_PASS - Password
  DOWNLOAD_PATH - Where to save files (default: ./downloads)
  HEADLESS      - Run headless (default: false)
`);
    process.exit(1);
  }

  const [address, county, state, ownerHint] = args;
  
  const automation = new TitleProAutomation();
  automation.run(address, county, state, ownerHint)
    .then(results => {
      process.exit(results.errors.length > 0 ? 1 : 0);
    })
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { TitleProAutomation, CONFIG, SEL };

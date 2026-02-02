# CLAUDE.md - TitlePro247 Foreclosure Research Automation

## Overview

Automate property title searches on TitlePro247.com for foreclosure research. Uses Playwright for deterministic navigation, LLM for document analysis and underwriting notes.

## Credentials

```bash
TITLEPRO_URL=https://www.titlepro247.com/
TITLEPRO_USER=Matthew.Sullivan
TITLEPRO_PASS=Today@2025!!
```

## Architecture

```
PLAYWRIGHT (deterministic, zero LLM tokens)
├── Login
├── Search by APN or Address
├── Select property from results
├── Click through to Transaction Summary
├── Order documents (GET NOW)
├── Download PDFs

LLM/VISION (reasoning, pay tokens here)
├── If no county: websearch to find county from city
├── Read Transaction Summary - note relevant items
├── Analyze downloaded docs with vision
├── Extract key underwriting info
├── Research LLC ownership if needed
```

---

## UI FLOW (from screenshots)

### Screen 1: Home/Search Page
```
┌─────────────────────────────────────────────────────────┐
│ Find your Subject Property                              │
│ ┌──────────────┐ ┌─────────────────┐ ┌───────────────┐ │
│ │Property Addr▼│ │Enter House #... │ │Los Angeles CA▼│ │
│ └──────────────┘ └─────────────────┘ └───────────────┘ │
│                                        [🔍 SEARCH]      │
└─────────────────────────────────────────────────────────┘

Elements:
- Search type dropdown (left): "Property Address" or can change
- Address input (middle): placeholder "Enter House #, Street Name, Unit #"
- Location field (right): "Los Angeles County, CA" - CHANGE THIS
- Search button: black button "SEARCH"
```

### Screen 2: Search Results with Property Selected
```
┌─────────────────────────────────────────────────────────┐
│ Search Results                              [Hide]      │
│ ┌─┬────────────────────┬─────────────┬──────┬─────────┐│
│ │●│OCONEE REAL ESTATE  │6300 S SYRA..│CO    │Office..  ││
│ │○│WEBOLUTIONS         │6300 S SYRA..│CO    │Misc..    ││
│ │○│KIKER & CO LLC      │6300 S SYRA..│CO    │Misc..    ││
│ └─┴────────────────────┴─────────────┴──────┴─────────┘│
└─────────────────────────────────────────────────────────┘

Action: Click radio button for correct property (yellow highlighted row)
```

### Screen 3: Property Info Popup on Map
```
┌─────────────────────────────────────┐
│              ✕                      │
│ 6300 S SYRACUSE WAY                │
│ CENTENNIAL, CO 80111               │
│ Owner: OCONEE REAL ESTATE HOLDINGS │
│ APN: 2075-21-3-18-001             │
│ Use: Office Bldg (General)         │
│                                    │
│ [Subject Property]                 │
│ [Get Now]  [Batch]                │
└─────────────────────────────────────┘

Action: Click "Get Now" or "Subject Property" to load full report
```

### Screen 4: Property Profile Cover Page
```
┌─────────────────────────────────────────────────────────┐
│ [Email Report]  [Convert to...]                        │
│                                                        │
│         CHICAGO TITLE ADVANTAGE                        │
│              PROPERTY PROFILE                          │
│                                                        │
│         Shauna Smith                                   │
│         VP, National Accounts                          │
│         949-836-2417                                   │
└─────────────────────────────────────────────────────────┘

This is the PDF report cover - scroll down for Transaction Summary
```

### Screen 5: Transaction Summary (KEY DATA!)
```
┌─────────────────────────────────────────────────────────────────┐
│ Transaction Summary                                             │
├───┬───────────┬────────────────┬─────────────────┬─────────────┤
│ 1 │09/27/2024 │Deed           │PTD              │E4063032     │
│ 2 │04/19/2024 │Pre-Foreclosure│Notice of Default│E4023548     │◄─ NOD!
│ 3 │03/03/2017 │Mortgage       │Building/Constr. │D7025453     │
│ 4 │03/03/2017 │Deed           │Special Warranty │D7025452     │
│ 5 │02/28/2017 │Deed           │                 │             │
│ 6 │05/18/2016 │Deed           │Special Warranty │D6051505     │
│...│           │               │                 │             │
└───┴───────────┴────────────────┴─────────────────┴─────────────┘

IMPORTANT: Document links (like E4063032) are clickable!
Click to order/download specific documents.
```

### Screen 6: Document Order Modal
```
┌─────────────────────────────────────────────────────────┐
│ New document image order                          ✕    │
│                                                        │
│ If you would like to order Document Number E4063032,  │
│ click Get Now or Batch.                               │
│                                                        │
│ Please note, this results in a new order to get this  │
│ document image.                                       │
│                                                        │
│        [GET NOW]        [BATCH]                       │
│                                                        │
│ Note: If this document does not display in History    │
│ immediately, you should refresh the page.             │
└─────────────────────────────────────────────────────────┘

Action: Click "GET NOW" to order the document
```

### Screen 7: Property Details Page
```
┌─────────────────────────────────────────────────────────┐
│ Subject Property Location           Report Date: 02/02/2026
│ Property Address: 6300 S SYRACUSE WAY                   │
│ City, State & Zip: CENTENNIAL, CO 80111-6720           │
│ County: ARAPAHOE COUNTY                                │
│ Mailing Address: 5780 POWERS FERRY RD #300, ATLANTA GA │
│                                                        │
│ Subject Property                                       │
│ Address: 6300 S SYRACUSE WAY, CENTENNIAL, CO 80111    │
│ Owner: OCONEE REAL ESTATE HOLDINGS V                  │
│ APN: 2075-21-3-18-001                                 │
│ Lot Size: 383,764 SF (8.81 AC)                        │
│ Living Area: 324,454 SF                               │
│ Year Built: 1984                                      │
└─────────────────────────────────────────────────────────┘

UNDERWRITING INFO TO CAPTURE:
- Owner name (may be LLC)
- Mailing address (different from property = investor)
- Property type, size, year built
- Lot size vs living area
```

### Screen 8: Recently Ordered Reports Modal
```
┌─────────────────────────────────────────────────────────┐
│ Recently Ordered Reports and/or Document Images        │
│                                                        │
│ The Reports shown below were ordered within 24 hours.  │
│ To view the order, select "View Order" link.          │
│                                                        │
│ ┌─────────┬──────────────┬─────────────┬─────────────┐│
│ │Reorder  │Product Name  │Full Address │Order #      ││
│ │○Yes ●No │Property Prof.│6300 S SYRA..│U208157844   ││
│ │         │              │             │[View Order] ││
│ └─────────┴──────────────┴─────────────┴─────────────┘│
│                                                        │
│    [CONTINUE WITH ORDER]    [CANCEL ORDER]            │
└─────────────────────────────────────────────────────────┘

If property was recently searched: Click "View Order" to get existing report
Otherwise: Click "CANCEL ORDER" and order fresh
```

---

## PLAYWRIGHT SCRIPT SCAFFOLD

```javascript
const { chromium } = require('playwright');

class TitleProAutomation {
  constructor(credentials) {
    this.credentials = credentials;
    this.browser = null;
    this.page = null;
  }

  async init() {
    this.browser = await chromium.launch({ headless: false, slowMo: 100 });
    this.page = await this.browser.newPage();
  }

  // ============================================
  // STEP 1: LOGIN
  // ============================================
  async login() {
    await this.page.goto('https://www.titlepro247.com/');
    
    // Dismiss cookie consent if present
    try {
      await this.page.click('button:has-text("Accept")', { timeout: 3000 });
    } catch {}
    
    // Fill credentials
    await this.page.fill('input[type="text"], input[name="username"]', this.credentials.username);
    await this.page.fill('input[type="password"]', this.credentials.password);
    await this.page.click('button[type="submit"], button:has-text("Log")');
    
    await this.page.waitForLoadState('networkidle');
    console.log('✓ Logged in');
  }

  // ============================================
  // STEP 2: SEARCH PROPERTY
  // ============================================
  async searchProperty(address, county, state) {
    // Wait for search form
    await this.page.waitForSelector('text=Find your Subject Property', { timeout: 10000 });
    
    // Clear and set location field (right side dropdown)
    const locationField = await this.page.$('input[value*="County"], input[placeholder*="County"]');
    if (locationField) {
      await locationField.click({ clickCount: 3 });
      await this.page.keyboard.type(`${county} County, ${state}`);
      await this.page.waitForTimeout(1500); // Wait for autocomplete
      await this.page.keyboard.press('ArrowDown');
      await this.page.keyboard.press('Enter');
    }
    
    // Enter address in middle input
    const addressInput = await this.page.$('input[placeholder*="House"], input[placeholder*="Street"]');
    if (addressInput) {
      await addressInput.fill(address);
    }
    
    // Click search
    await this.page.click('button:has-text("SEARCH")');
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2000);
    
    console.log(`✓ Searched for: ${address}, ${county} County, ${state}`);
  }

  // ============================================
  // STEP 3: SELECT PROPERTY FROM RESULTS
  // ============================================
  async selectProperty(ownerNameHint = null) {
    // Wait for search results table
    await this.page.waitForSelector('text=Search Results', { timeout: 10000 });
    
    // Click first radio button (or match owner name if provided)
    if (ownerNameHint) {
      await this.page.click(`tr:has-text("${ownerNameHint}") input[type="radio"]`);
    } else {
      // Click first result
      await this.page.click('table tr:nth-child(2) input[type="radio"], .search-result:first-child');
    }
    
    await this.page.waitForTimeout(1000);
    console.log('✓ Selected property from results');
  }

  // ============================================
  // STEP 4: GET PROPERTY REPORT
  // ============================================
  async getPropertyReport() {
    // Look for popup with "Get Now" button
    try {
      await this.page.waitForSelector('text=Get Now', { timeout: 5000 });
      await this.page.click('button:has-text("Get Now"), a:has-text("Get Now")');
      await this.page.waitForLoadState('networkidle');
    } catch {
      // Maybe already on property page, try Subject Property link
      await this.page.click('text=Subject Property');
    }
    
    // Handle "Recently Ordered" modal if it appears
    try {
      const recentModal = await this.page.waitForSelector('text=Recently Ordered Reports', { timeout: 3000 });
      if (recentModal) {
        // Check if we should view existing order
        const viewOrderLink = await this.page.$('a:has-text("View Order")');
        if (viewOrderLink) {
          await viewOrderLink.click();
          await this.page.waitForLoadState('networkidle');
          console.log('✓ Viewing existing order');
          return;
        }
      }
    } catch {}
    
    console.log('✓ Got property report');
  }

  // ============================================
  // STEP 5: EXTRACT TRANSACTION SUMMARY
  // ============================================
  async getTransactionSummary() {
    // Scroll to Transaction Summary section
    await this.page.waitForSelector('text=Transaction Summary', { timeout: 10000 });
    
    // Extract table data
    const transactions = await this.page.evaluate(() => {
      const rows = document.querySelectorAll('table tr');
      const data = [];
      rows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 4) {
          data.push({
            date: cells[0]?.innerText?.trim(),
            type: cells[1]?.innerText?.trim(),
            description: cells[2]?.innerText?.trim(),
            docNumber: cells[3]?.innerText?.trim(),
            owner: cells[4]?.innerText?.trim()
          });
        }
      });
      return data;
    });
    
    console.log('✓ Extracted transaction summary:', transactions.length, 'records');
    return transactions;
  }

  // ============================================
  // STEP 6: ORDER SPECIFIC DOCUMENT
  // ============================================
  async orderDocument(docNumber) {
    // Click on document link
    await this.page.click(`a:has-text("${docNumber}"), td:has-text("${docNumber}")`);
    
    // Wait for modal
    await this.page.waitForSelector('text=New document image order', { timeout: 5000 });
    
    // Click GET NOW
    await this.page.click('button:has-text("GET NOW")');
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2000);
    
    console.log(`✓ Ordered document: ${docNumber}`);
  }

  // ============================================
  // STEP 7: DOWNLOAD DOCUMENTS
  // ============================================
  async downloadDocuments(downloadPath) {
    // Navigate to History or Documents section
    await this.page.click('a:has-text("History"), a:has-text("Documents")');
    await this.page.waitForTimeout(2000);
    
    // Find and click download links
    const downloadLinks = await this.page.$$('a[href*=".pdf"], a:has-text("Download"), a:has-text("View")');
    
    for (const link of downloadLinks) {
      try {
        const [download] = await Promise.all([
          this.page.waitForEvent('download'),
          link.click()
        ]);
        await download.saveAs(`${downloadPath}/${download.suggestedFilename()}`);
        console.log(`✓ Downloaded: ${download.suggestedFilename()}`);
      } catch (e) {
        console.log('  Download failed for one document');
      }
    }
  }

  // ============================================
  // MAIN WORKFLOW
  // ============================================
  async run(property) {
    await this.init();
    
    try {
      await this.login();
      await this.searchProperty(property.address, property.county, property.state);
      await this.selectProperty(property.ownerHint);
      await this.getPropertyReport();
      
      const transactions = await this.getTransactionSummary();
      
      // Find and order key documents
      const keyDocs = transactions.filter(t => 
        t.type?.includes('Pre-Foreclosure') ||
        t.type?.includes('Deed') ||
        t.description?.includes('Notice of Default') ||
        t.description?.includes('Notice of Sale') ||
        t.description?.includes('Assignment')
      );
      
      for (const doc of keyDocs.slice(0, 5)) { // Limit to 5 most recent
        if (doc.docNumber) {
          await this.orderDocument(doc.docNumber);
        }
      }
      
      await this.downloadDocuments('./downloads');
      
      return {
        success: true,
        transactions,
        documentsOrdered: keyDocs.map(d => d.docNumber)
      };
      
    } catch (error) {
      console.error('Error:', error.message);
      await this.page.screenshot({ path: './error-screenshot.png' });
      return { success: false, error: error.message };
    } finally {
      await this.browser?.close();
    }
  }
}

module.exports = { TitleProAutomation };
```

---

## WORKFLOW DECISION TREE

```
START
  │
  ▼
┌─────────────────────────────────────┐
│ Do we have County?                  │
├──────────────┬──────────────────────┤
│     NO       │         YES          │
│     ▼        │          ▼           │
│ WebSearch:   │    Continue to       │
│ "What county │    Playwright        │
│ is [city] in │    login             │
│ [state]?"    │                      │
└──────────────┴──────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────┐
│ PLAYWRIGHT: Login + Search          │
│ (deterministic, no LLM)             │
└─────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────┐
│ Property found?                     │
├──────────────┬──────────────────────┤
│     NO       │         YES          │
│     ▼        │          ▼           │
│ Return:      │    Select property   │
│ {exists:     │    Get report        │
│  false}      │                      │
└──────────────┴──────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────┐
│ Recently ordered modal?             │
├──────────────┬──────────────────────┤
│    YES       │         NO           │
│     ▼        │          ▼           │
│ Click        │    Order new         │
│ "View Order" │    report            │
└──────────────┴──────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────┐
│ LLM: Analyze Transaction Summary    │
│ - Identify NOD, NOS, Assignments    │
│ - Note recent deeds                 │
│ - Flag anything interesting         │
└─────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────┐
│ PLAYWRIGHT: Order key documents     │
│ - Click doc number links            │
│ - Click GET NOW                     │
│ - Download PDFs                     │
└─────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────┐
│ VISION: Read downloaded PDFs        │
│ - Extract auction date if present   │
│ - Note signer names on deeds        │
│ - Identify servicer/trustee         │
│ - Skip old/irrelevant docs          │
└─────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────┐
│ LLM: Compile underwriting notes     │
│ - Owner type (individual/LLC)       │
│ - Mailing vs property address       │
│ - Loan amount, servicer             │
│ - Foreclosure status                │
│ - Any red flags                     │
└─────────────────────────────────────┘
                    │
                    ▼
                 OUTPUT
```

---

## KEY DOCUMENTS TO PRIORITIZE

| Document Type | Priority | What to Extract |
|---------------|----------|-----------------|
| Notice of Default (NOD) | 🔴 HIGH | Trustee, loan servicer, default amount |
| Notice of Sale (NOS) | 🔴 HIGH | Auction date, time, location |
| Recent Deed (< 2 years) | 🔴 HIGH | Current owner, purchase price |
| Assignment of Mortgage | 🟡 MEDIUM | Current loan servicer |
| Pre-Foreclosure | 🟡 MEDIUM | Status of foreclosure |
| Old Deeds (> 5 years) | 🟢 LOW | Just note in chain of title |
| Old Mortgages | 🟢 LOW | Skip unless relevant |

---

## UNDERWRITING NOTES TO CAPTURE

```json
{
  "property": {
    "address": "6300 S SYRACUSE WAY",
    "city": "CENTENNIAL",
    "state": "CO",
    "zip": "80111",
    "county": "ARAPAHOE",
    "apn": "2075-21-3-18-001"
  },
  "owner": {
    "name": "OCONEE REAL ESTATE HOLDINGS V",
    "type": "LLC",
    "mailing_address": "5780 POWERS FERRY RD #300, ATLANTA, GA 30327",
    "mailing_different_from_property": true,
    "likely_investor": true
  },
  "property_details": {
    "use": "Office Bldg (General)",
    "lot_size_sf": 383764,
    "living_area_sf": 324454,
    "year_built": 1984
  },
  "foreclosure": {
    "status": "Pre-Foreclosure",
    "nod_date": "2024-04-19",
    "nod_amount": "$35,720,000",
    "nod_doc": "E4023548"
  },
  "loan": {
    "type": "Building or Construction Loan",
    "amount": "$35,720,000",
    "date": "2017-03-03",
    "lender": "CASCADES OWNER LLC"
  },
  "chain_of_title": [
    {"date": "2024-09-27", "type": "Deed", "from": "?", "to": "?"},
    {"date": "2017-03-03", "type": "Special Warranty Deed", "amount": "$63,000,000"},
    {"date": "2016-05-18", "type": "Special Warranty Deed", "amount": "$41,000,000"}
  ],
  "red_flags": [
    "Large commercial property in foreclosure",
    "Out-of-state owner (GA mailing address)",
    "Recent deed activity during foreclosure"
  ]
}
```

---

## USAGE

### Quick Test
```
Search TitlePro247 for 6300 S SYRACUSE WAY in Arapahoe County, CO.
Get the Property Profile report.
Note the Transaction Summary - especially any NOD or recent deeds.
```

### Full Workflow
```
1. Use Playwright script to login and search for [ADDRESS] in [COUNTY], [STATE]
2. If multiple results, select the one matching [OWNER_HINT]
3. Get Property Profile report
4. Analyze Transaction Summary with LLM:
   - Identify NOD, NOS, recent deeds, assignments
   - Note anything unusual
5. Order key documents (click doc number → GET NOW)
6. Download PDFs
7. Use vision to extract:
   - Auction date from NOS
   - Signer names from deeds
   - Servicer from assignment
8. Compile underwriting notes
9. Save results to JSON
```

---

## ERROR RECOVERY

| Error | Detection | Recovery |
|-------|-----------|----------|
| Login failed | No search form after 10s | Retry login once |
| No results | "No results" text | Return {exists: false} |
| Modal blocks action | Unexpected modal | Try clicking ✕ or outside |
| Download fails | No download event | Note doc number, continue |
| Session timeout | Login form reappears | Re-login and continue |
| Rate limit | "Too many requests" | Wait 30s, retry |

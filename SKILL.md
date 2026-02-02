---
name: title-pro-research
description: Automate property title searches on TitlePro247.com for foreclosure research. Searches by address or APN, extracts Transaction Summary, orders NOD/NOS/Deed documents, downloads PDFs, and compiles underwriting notes. Use when researching foreclosure properties, finding auction dates, or tracing ownership chains.
---

# TitlePro247 Research Automation

## Quick Start

For deterministic navigation, use the Playwright script:
```bash
node scripts/titlepro.js "6300 S SYRACUSE WAY" "Arapahoe" "CO"
```

For LLM-assisted analysis, follow the workflow below.

## Credentials
```
URL: https://www.titlepro247.com/
Username: Matthew.Sullivan
Password: Today@2025!!
```

## UI Navigation (Learned Patterns)

### Search Page Layout
```
┌─────────────────────────────────────────────────────────────┐
│ Find your Subject Property                                  │
│ ┌────────────────┐ ┌──────────────────┐ ┌────────────────┐ │
│ │Property Address│ │Enter House #...  │ │County, State   │ │
│ │      ▼         │ │                  │ │      ▼        │ │
│ └────────────────┘ └──────────────────┘ └────────────────┘ │
│                                              [🔍 SEARCH]    │
└─────────────────────────────────────────────────────────────┘

- Left dropdown: Search type (Property Address, APN, Owner)
- Middle input: Address or APN number
- Right field: County, State (has autocomplete)
- Search button: Black, says "SEARCH"
```

### Results Table
```
┌──────────────────────────────────────────────────────────┐
│ Search Results                                    [Hide] │
├──┬──────────────────┬─────────────┬───────┬─────────────┤
│◉ │OCONEE REAL ESTATE│6300 S SYRA..│CO     │Office Bldg  │ ← Selected (yellow)
│○ │WEBOLUTIONS       │6300 S SYRA..│CO     │Misc         │
│○ │KIKER & CO LLC    │6300 S SYRA..│CO     │Misc         │
└──┴──────────────────┴─────────────┴───────┴─────────────┘

- Radio buttons on left to select property
- Selected row highlights yellow
- Click row or radio to select
```

### Property Popup (on map)
```
┌─────────────────────────────────┐
│              ✕                  │
│ 6300 S SYRACUSE WAY            │
│ CENTENNIAL, CO 80111           │
│ Owner: OCONEE REAL ESTATE      │
│ APN: 2075-21-3-18-001          │
│                                │
│ [Subject Property]             │
│ [Get Now]     [Batch]          │
└─────────────────────────────────┘

- Click "Get Now" to order immediate report
- Click "Subject Property" to set as subject
```

### Transaction Summary (KEY!)
```
┌───────────────────────────────────────────────────────────────────────────┐
│ Transaction Summary                                                       │
├───┬───────────┬────────────────┬─────────────────────┬──────────┬────────┤
│ 1 │09/27/2024 │Deed            │PTD                  │E4063032  │        │
│ 2 │04/19/2024 │Pre-Foreclosure │Notice of Default    │E4023548  │CASCADES│ ← NOD!
│ 3 │03/03/2017 │Mortgage        │Building/Constr Loan │D7025453  │CASCADES│
│ 4 │03/03/2017 │Deed            │Special Warranty     │D7025452  │        │
└───┴───────────┴────────────────┴─────────────────────┴──────────┴────────┘

- Document numbers (like E4063032) are clickable links
- Click to order that specific document
- Look for: Pre-Foreclosure, Notice of Default, Notice of Sale, Assignment
```

### Document Order Modal
```
┌─────────────────────────────────────────────────────────┐
│ New document image order                          ✕     │
│                                                         │
│ If you would like to order Document Number E4063032,   │
│ click Get Now or Batch.                                │
│                                                         │
│        [GET NOW]        [BATCH]                        │
└─────────────────────────────────────────────────────────┘

- Click "GET NOW" for immediate download
- "BATCH" queues for later
```

### Recently Ordered Modal
```
┌─────────────────────────────────────────────────────────┐
│ Recently Ordered Reports and/or Document Images        │
│                                                         │
│ ┌─────────┬──────────────┬─────────────┬──────────────┐│
│ │○Yes ●No │Property Prof.│6300 S SYRA..│[View Order]  ││
│ └─────────┴──────────────┴─────────────┴──────────────┘│
│                                                         │
│    [CONTINUE WITH ORDER]    [CANCEL ORDER]             │
└─────────────────────────────────────────────────────────┘

- If property was searched recently, this appears
- Click "View Order" to access existing report
- Select "No" for Reorder to avoid duplicate charges
```

## Workflow

### Step 1: Check for County
If user provides city but no county:
```
Use websearch: "What county is [CITY], [STATE] in?"
```

### Step 2: Login & Search (Playwright)
```javascript
// Login
await page.fill('input[type="text"]', username);
await page.fill('input[type="password"]', password);
await page.click('button[type="submit"]');

// Set location
const locationField = await page.$('input[value*="County"]');
await locationField.click({ clickCount: 3 });
await page.keyboard.type('Adams County, CO');
await page.waitForTimeout(1500);
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');

// Enter address
await page.fill('input[placeholder*="House"]', '347 JESSUP ST APT 1');

// Search
await page.click('button:has-text("SEARCH")');
```

### Step 3: Select Property
```javascript
// Wait for results
await page.waitForSelector('text=Search Results');

// Click first radio button
await page.click('table tr:nth-child(2) input[type="radio"]');
```

### Step 4: Get Report
```javascript
// Click Get Now on popup
await page.click('button:has-text("Get Now")');

// Handle "Recently Ordered" modal if it appears
const modal = await page.$('text=Recently Ordered Reports');
if (modal) {
  await page.click('a:has-text("View Order")');
}
```

### Step 5: Analyze Transaction Summary (LLM)
Look for these document types and prioritize:
- 🔴 **Notice of Default (NOD)** - Foreclosure started
- 🔴 **Notice of Sale (NOS)** - Auction scheduled  
- 🔴 **Pre-Foreclosure** - Default status
- 🟡 **Assignment of Mortgage** - Current servicer
- 🟡 **Recent Deed** (< 2 years) - Ownership changes
- 🟢 **Old documents** - Note but don't order

### Step 6: Order Key Documents
```javascript
// Click document number link
await page.click('a:has-text("E4023548")');

// Wait for modal
await page.waitForSelector('text=New document image order');

// Click GET NOW
await page.click('button:has-text("GET NOW")');
```

### Step 7: Download & Analyze (Vision)
Use vision to read downloaded PDFs:
- Check last pages first (auction dates often at end)
- Look for signer names on deeds
- Note trustee/servicer info
- Extract auction date, time, location

### Step 8: Compile Underwriting Notes
```json
{
  "property": {
    "address": "6300 S SYRACUSE WAY",
    "owner": "OCONEE REAL ESTATE HOLDINGS V",
    "owner_type": "LLC",
    "apn": "2075-21-3-18-001"
  },
  "foreclosure": {
    "status": "Pre-Foreclosure",
    "nod_date": "2024-04-19",
    "nod_amount": "$35,720,000"
  },
  "red_flags": [
    "Large commercial property",
    "Out-of-state mailing address",
    "Recent deed activity during foreclosure"
  ]
}
```

## Key Selectors Reference

| Element | Selector |
|---------|----------|
| Search type dropdown | `select:left-of(:text("SEARCH"))` |
| Address input | `input[placeholder*="House"]` |
| Location field | `input[value*="County"]` |
| Search button | `button:has-text("SEARCH")` |
| Result radio | `table tr input[type="radio"]` |
| Get Now button | `button:has-text("Get Now")` |
| View Order link | `a:has-text("View Order")` |
| Document link | `a:has-text("E4063032")` (doc number) |
| GET NOW (modal) | `button:has-text("GET NOW")` |

## Error Handling

| Error | Detection | Action |
|-------|-----------|--------|
| Login failed | No search form | Retry once |
| No results | "No results" text | Return exists: false |
| Recently Ordered modal | Modal appears | Click View Order |
| Document order fails | No modal | Note error, continue |
| Rate limited | "Too many requests" | Wait 30s, retry |

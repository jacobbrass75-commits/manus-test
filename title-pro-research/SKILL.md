---
name: title-pro-research
description: Automate property title searches on TitlePro247.com. Use when searching for property records, foreclosure documents, trustee sale info, or downloading deeds/NODs/NOS documents. Handles login, property lookup by APN or address, document retrieval, and auction date extraction.
---

# Title Pro Research

Automated workflow for searching properties and retrieving foreclosure documents from TitlePro247.

## Credentials

Load from environment or user input:
- URL: https://www.titlepro247.com/
- Username: (provided by user)
- Password: (provided by user)

## Workflow Overview

```
1. LOGIN ─► 2. SEARCH PROPERTY ─► 3. CHECK EXISTS ─► 4. GET DOCUMENTS ─► 5. EXTRACT AUCTION INFO
   (deterministic)  (deterministic)     (simple check)    (deterministic)     (may need reasoning)
```

## Step 1: Login

1. Navigate to https://www.titlepro247.com/
2. Enter username in login field
3. Enter password in password field
4. Click login/submit button
5. If state selection appears: select the target state (e.g., CO)
6. If county selection appears: select the target county (e.g., Adams)

**Success indicator**: Dashboard or search page loads

## Step 2: Search Property

**By APN (preferred):**
1. Find search type selector, choose "APN"
2. Enter the APN number (e.g., R0004249)
3. Select county if prompted
4. Click search

**By Address (fallback):**
1. Find search type selector, choose "Address"
2. Enter street address
3. Enter city
4. Select county/state if prompted
5. Click search

## Step 3: Verify Property Exists

**Property found indicators:**
- Property details display (address, owner name, APN)
- Results list shows matching record
- Property card/row appears

**Property NOT found indicators:**
- "No results" message
- Empty results area
- "Property not found" error

If not found: Log result and stop. Return `{"exists": false}`

## Step 4: Retrieve Documents

Target document types (download ALL available):
- **Deed** - Ownership transfer records
- **Notice of Default (NOD)** - Foreclosure initiation
- **Notice of Sale (NOS)** - Scheduled trustee sale
- **Assignment of Mortgage** - Loan transfers
- **Lis Pendens** - Pending lawsuit notices
- **Foreclosure Sale Deed** - Post-auction transfer

For each document:
1. Click to view/open
2. Download as PDF
3. Record: document type, recording date, document number

**Navigation tips:**
- Check multiple tabs/sections (Documents, Liens, Foreclosure, etc.)
- Look for "Document History" or "Recorded Documents" sections
- May need to expand collapsed sections

## Step 5: Extract Trustee/Auction Info

**From TitlePro247:**
- Look for trustee name in NOD/NOS documents
- Check for scheduled sale date
- Note lender/servicer name

**If auction date not found in TitlePro247:**
1. Check county public trustee website
2. For Colorado: https://adamscountyco.gov/public-trustee-division/
3. Search by property address or case number

**Auction date extraction from PDFs (use vision):**
- Check LAST page first (dates often at end)
- Then second-to-last page
- Then first page
- Look for: "Sale Date:", "Auction Date:", "Trustee Sale:"

## Output Format

Return structured JSON:

```json
{
  "property_apn": "R0004249",
  "property_address": "347 JESSUP ST APT 1, BRIGHTON, CO",
  "search_successful": true,
  "property_exists": true,
  "current_owner": "...",
  "documents_found": [
    {
      "type": "NOD|NOS|Deed|Assignment|LisPendens|ForeclosureDeed",
      "document_number": "2025000063350",
      "recording_date": "2025-10-28",
      "file_path": "/path/to/downloaded.pdf"
    }
  ],
  "trustee_info": {
    "name": "Adams County Public Trustee",
    "phone": "720-523-6250",
    "website": "https://..."
  },
  "trustee_sale": {
    "status": "scheduled|completed|cancelled|none",
    "date": "2025-10-28",
    "time": "10:00 AM",
    "location": "...",
    "purchaser": "...(if completed)"
  },
  "notes": "any additional observations"
}
```

## Error Handling

| Error | Action |
|-------|--------|
| Login fails | Check credentials, retry once |
| Search timeout | Refresh page, retry search |
| Document won't download | Note in output, continue with others |
| Auction site unreachable | Log error, return partial results |

## County-Specific Resources

### Colorado - Adams County
- Public Trustee: https://adamscountyco.gov/public-trustee-division/
- Phone: 720-523-6250 (foreclosure), 720-523-6160 (general)
- Clerk & Recorder: https://recording.adcogov.org/landmarkweb
- Sale schedule: Wednesdays at 10:00 AM

See `references/colorado-counties.md` for other Colorado counties.

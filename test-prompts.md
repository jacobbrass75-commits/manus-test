# Title Pro Research - Test Prompts

Use these prompts to test the workflow. Copy/paste into Claude Code or Manus.

---

## Basic Property Lookup

```
Search TitlePro247 for this property and download all available documents:

CREDENTIALS:
- Website: https://www.titlepro247.com/
- Username: [YOUR_USERNAME]
- Password: [YOUR_PASSWORD]

PROPERTY:
- APN: R0004249
- Address: 347 JESSUP ST APT 1
- City: BRIGHTON
- County: Adams
- State: CO

Download all deeds, NODs, NOS, assignments, and lis pendens documents.
Return results as JSON.
```

---

## With Auction Date Search

```
Search TitlePro247 for property and find the auction date:

CREDENTIALS:
- Website: https://www.titlepro247.com/
- Username: [YOUR_USERNAME]
- Password: [YOUR_PASSWORD]

PROPERTY:
- APN: [APN_NUMBER]
- Address: [STREET_ADDRESS]
- City: [CITY]
- County: [COUNTY]
- State: CO

TASKS:
1. Login and search for property
2. Download all foreclosure-related documents (NOD, NOS, deeds)
3. Check documents for auction/trustee sale date (look at last pages first)
4. If no date in docs, check Adams County Public Trustee website
5. Return structured JSON with all findings
```

---

## Batch Processing Template

```
Process these properties through TitlePro247:

CREDENTIALS:
- Website: https://www.titlepro247.com/
- Username: [YOUR_USERNAME]
- Password: [YOUR_PASSWORD]

PROPERTIES:
1. APN: R0004249, Address: 347 JESSUP ST APT 1, BRIGHTON, Adams County
2. APN: [SECOND_APN], Address: [SECOND_ADDRESS], [CITY], [COUNTY]
3. APN: [THIRD_APN], Address: [THIRD_ADDRESS], [CITY], [COUNTY]

For EACH property:
1. Search by APN first, fallback to address
2. If found: download all available documents
3. Extract any auction dates from documents
4. Save results to separate JSON files

Output: One JSON file per property with all findings.
```

---

## Minimal Test (Just Check If Property Exists)

```
Quick check: Does this property exist in TitlePro247?

Login: https://www.titlepro247.com/
User: [YOUR_USERNAME]  
Pass: [YOUR_PASSWORD]

Property: APN R0004249, Adams County, CO

Just tell me:
- Does it exist? (yes/no)
- Current owner name
- Any foreclosure activity? (yes/no)
```

---

## Debug Mode (Verbose Logging)

```
DEBUG MODE - Log every step:

Login to TitlePro247 and search for property. 
Log each click, each page load, each element found.

CREDENTIALS:
- URL: https://www.titlepro247.com/
- Username: [YOUR_USERNAME]
- Password: [YOUR_PASSWORD]

PROPERTY:
- APN: R0004249
- County: Adams, CO

For each action, log:
- What you're looking for
- What selector/text you used
- Whether it succeeded
- Screenshot if helpful

This helps me understand the navigation flow for future automation.
```

---

## Notes for Testing

### What to Watch For:
1. **Login flow** - Does it handle state/county selection?
2. **Search type** - Does APN search work? Address fallback?
3. **Document downloads** - Are PDFs actually saved?
4. **Auction date extraction** - Does it check last pages first?
5. **External site navigation** - Can it reach county trustee sites?

### Common Issues:
- Timeouts on slow page loads
- Modal dialogs blocking actions
- Dynamic content not loading
- Session expiration mid-task

### Iteration Loop:
1. Run a test prompt
2. Note where it struggles
3. Update SKILL.md with better instructions
4. Re-test
5. Repeat until smooth
